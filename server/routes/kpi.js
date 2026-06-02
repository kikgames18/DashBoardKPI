import express from 'express';
import pool from '../db.js';

const router = express.Router();

/**
 * @swagger
 * /kpi-metrics:
 *   get:
 *     summary: Получить KPI метрики
 *     tags: [KPI]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         description: Количество записей
 *     responses:
 *       200:
 *         description: Массив KPI метрик
 */
router.get('/', async (req, res) => {
  try {
    const { limit = 7 } = req.query;
    const result = await pool.query(
      `SELECT * FROM kpi_metrics 
       WHERE metric_date >= CURRENT_DATE - INTERVAL '${limit} days'
       ORDER BY metric_date DESC`,
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching KPI metrics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /kpi-metrics/trend:
 *   get:
 *     summary: Получить тренд KPI для спарклайнов
 *     tags: [KPI]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: metric
 *         schema:
 *           type: string
 *           enum: [revenue, completed_orders, sla_compliance, avg_completion_time_hours, avg_rating]
 *       - in: query
 *         name: days
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Массив значений для спарклайна
 */
router.get('/trend', async (req, res) => {
  try {
    const { metric = 'revenue', days = 14 } = req.query;
    const allowedMetrics = [
      'revenue',
      'completed_orders',
      'sla_compliance',
      'avg_completion_time_hours',
      'avg_rating',
    ];
    const col = allowedMetrics.includes(metric) ? metric : 'revenue';

    const result = await pool.query(
      `SELECT metric_date, ${col} as value FROM kpi_metrics 
       WHERE metric_date >= CURRENT_DATE - INTERVAL '${Math.min(Number(days), 90)} days'
       ORDER BY metric_date ASC`,
    );
    res.json(result.rows.map((r) => ({ date: r.metric_date, value: Number(r.value || 0) })));
  } catch (error) {
    console.error('Error fetching KPI trend:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /kpi-metrics/collect:
 *   post:
 *     summary: Собрать и сохранить текущие KPI метрики
 *     tags: [KPI]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Метрики собраны и сохранены
 */
router.post('/collect', async (req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);

    const completedResult = await pool.query(
      `SELECT COUNT(*)::int as count,
              COALESCE(SUM(COALESCE(final_cost, estimated_cost, 0)), 0) as revenue
       FROM service_orders
       WHERE status = 'completed'`,
    );
    const completedCount = completedResult.rows[0].count;
    const revenue = Number(completedResult.rows[0].revenue);

    const slaResult = await pool.query(
      `SELECT COUNT(*)::int as total,
              COUNT(*) FILTER (WHERE sla_status != 'overdue')::int as compliant
       FROM service_orders WHERE sla_status IS NOT NULL`,
    );
    const slaTotal = slaResult.rows[0].total;
    const slaCompliance = slaTotal > 0 ? (slaResult.rows[0].compliant / slaTotal) * 100 : 100;

    const timeResult = await pool.query(
      `SELECT COALESCE(AVG(EXTRACT(EPOCH FROM (completed_date - received_date)) / 3600), 0) as avg_hours
       FROM service_orders WHERE status = 'completed' AND completed_date IS NOT NULL`,
    );
    const avgCompletionHours = Number(timeResult.rows[0].avg_hours);

    const ratingResult = await pool.query(
      `SELECT COALESCE(AVG(rating), 0) as avg_rating FROM customer_feedback`,
    );
    const avgRating = Number(ratingResult.rows[0].avg_rating);

    await pool.query(
      `INSERT INTO kpi_metrics (metric_date, revenue, completed_orders, sla_compliance, avg_completion_time_hours, avg_rating)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (metric_date) DO UPDATE SET
         revenue = EXCLUDED.revenue,
         completed_orders = EXCLUDED.completed_orders,
         sla_compliance = EXCLUDED.sla_compliance,
         avg_completion_time_hours = EXCLUDED.avg_completion_time_hours,
         avg_rating = EXCLUDED.avg_rating`,
      [today, revenue, completedCount, slaCompliance, avgCompletionHours, avgRating],
    );

    // Проверка KPI против порогов и создание уведомлений при отклонениях
    try {
      const targetsResult = await pool.query('SELECT * FROM kpi_targets');
      const targets = targetsResult.rows;
      const adminIds = await pool.query("SELECT id FROM profiles WHERE role = 'admin'");
      const adminUsers = adminIds.rows;

      if (targets.length > 0 && adminUsers.length > 0) {
        const metricMap = {
          revenue: { value: revenue, name: 'Выручка', unit: '₽' },
          completed_orders: { value: completedCount, name: 'Завершённые заказы', unit: 'заказов' },
          sla_compliance: { value: slaCompliance, name: 'Соблюдение SLA', unit: '%' },
          avg_completion_time_hours: { value: avgCompletionHours, name: 'Среднее время выполнения', unit: 'ч' },
          avg_rating: { value: avgRating, name: 'Средний рейтинг', unit: 'балла' },
        };

        for (const target of targets) {
          const metricData = metricMap[target.metric_key];
          if (!metricData) continue;

          const fact = metricData.value;
          const plan = Number(target.target_value) || 0;
          const inverse = target.inverse;
          const wThreshold = Number(target.warning_threshold) || (inverse ? 1.0 : 0.9);
          const cThreshold = Number(target.critical_threshold) || (inverse ? 1.15 : 0.9);

          let isWarning = false;
          let isCritical = false;
          if (inverse) {
            if (fact > plan * cThreshold) isCritical = true;
            else if (fact > plan * wThreshold) isWarning = true;
          } else {
            if (fact < plan * cThreshold) isCritical = true;
            else if (fact < plan * wThreshold) isWarning = true;
          }

          if (isWarning || isCritical) {
            const deviation = plan ? Math.round(((fact - plan) / plan) * 100) : 0;
            const title = isCritical
              ? `Критическое отклонение KPI: ${target.name}`
              : `Внимание: отклонение KPI ${target.name}`;
            const message = isCritical
              ? `Показатель "${target.name}" (${fact} ${metricData.unit}) критически ниже плана (${plan} ${metricData.unit}). Отклонение: ${deviation}%.`
              : `Показатель "${target.name}" (${fact} ${metricData.unit}) ниже плана (${plan} ${metricData.unit}). Отклонение: ${deviation}%.`;

            const notifType = isCritical ? 'error' : 'warning';

            for (const admin of adminUsers) {
              await pool.query(
                `INSERT INTO notifications (user_id, type, title, message, link)
                 VALUES ($1, $2, $3, $4, $5)
                 ON CONFLICT DO NOTHING`,
                [admin.id, notifType, title, message, '/'],
              );
            }
          }
        }
      }
    } catch (notifError) {
      console.error('Error creating KPI notifications:', notifError);
    }

    res.status(201).json({
      metric_date: today,
      revenue,
      completed_orders: completedCount,
      sla_compliance: Math.round(slaCompliance * 10) / 10,
      avg_completion_time_hours: Math.round(avgCompletionHours * 10) / 10,
      avg_rating: Math.round(avgRating * 100) / 100,
    });
  } catch (error) {
    console.error('Error collecting KPI metrics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Экспортируем функцию для проверки KPI и создания уведомлений (используется также в server.js)
export async function checkKpiThresholdsAndNotify(pool) {
  try {
    const targetsResult = await pool.query('SELECT * FROM kpi_targets');
    const targets = targetsResult.rows;
    const adminIds = await pool.query("SELECT id FROM profiles WHERE role = 'admin'");
    const adminUsers = adminIds.rows;

    if (targets.length === 0 || adminUsers.length === 0) return;

    const metricsResult = await pool.query(
      `SELECT revenue, completed_orders, sla_compliance, avg_completion_time_hours, avg_rating
       FROM kpi_metrics ORDER BY metric_date DESC LIMIT 1`,
    );
    if (metricsResult.rows.length === 0) return;
    const m = metricsResult.rows[0];

    const metricMap = {
      revenue: { value: Number(m.revenue) || 0, name: 'Выручка', unit: '₽' },
      completed_orders: { value: Number(m.completed_orders) || 0, name: 'Завершённые заказы', unit: 'заказов' },
      sla_compliance: { value: Number(m.sla_compliance) || 0, name: 'Соблюдение SLA', unit: '%' },
      avg_completion_time_hours: { value: Number(m.avg_completion_time_hours) || 0, name: 'Среднее время выполнения', unit: 'ч' },
      avg_rating: { value: Number(m.avg_rating) || 0, name: 'Средний рейтинг', unit: 'балла' },
    };

    for (const target of targets) {
      const metricData = metricMap[target.metric_key];
      if (!metricData) continue;

      const fact = metricData.value;
      const plan = Number(target.target_value) || 0;
      const inverse = target.inverse;
      const wThreshold = Number(target.warning_threshold) || (inverse ? 1.0 : 0.9);
      const cThreshold = Number(target.critical_threshold) || (inverse ? 1.15 : 0.9);

      let isWarning = false;
      let isCritical = false;
      if (inverse) {
        if (fact > plan * cThreshold) isCritical = true;
        else if (fact > plan * wThreshold) isWarning = true;
      } else {
        if (fact < plan * cThreshold) isCritical = true;
        else if (fact < plan * wThreshold) isWarning = true;
      }

      if (isWarning || isCritical) {
        const deviation = plan ? Math.round(((fact - plan) / plan) * 100) : 0;
        const title = isCritical
          ? `Критическое отклонение KPI: ${target.name}`
          : `Внимание: отклонение KPI ${target.name}`;
        const message = isCritical
          ? `Показатель "${target.name}" (${fact} ${metricData.unit}) критически ниже плана (${plan} ${metricData.unit}). Отклонение: ${deviation}%.`
          : `Показатель "${target.name}" (${fact} ${metricData.unit}) ниже плана (${plan} ${metricData.unit}). Отклонение: ${deviation}%.`;

        const notifType = isCritical ? 'error' : 'warning';

        for (const admin of adminUsers) {
          await pool.query(
            `INSERT INTO notifications (user_id, type, title, message, link)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT DO NOTHING`,
            [admin.id, notifType, title, message, '/'],
          );
        }
      }
    }
  } catch (error) {
    console.error('Error checking KPI thresholds:', error);
  }
}

export default router;
