import { Feedback, KpiTarget, RevenuePlanRecord, ServiceOrder, Technician } from './api';

export type DashboardPeriod = '7' | '30' | '90' | '365';
export type KpiStatus = 'good' | 'warning' | 'critical';

export interface KpiDefinition {
  key: 'revenue' | 'completed_orders' | 'sla_compliance' | 'avg_completion_hours' | 'avg_rating' | 'technician_utilization';
  category: 'financial' | 'operational' | 'service';
  name: string;
  description: string;
  formula: string;
  unit: string;
  target: number;
  inverse?: boolean;
  source: string;
}

export interface KpiMetric extends KpiDefinition {
  fact: number;
  plan: number;
  deviation: number;
  deviationPercent: number;
  status: KpiStatus;
}

export interface TechnicianKpi {
  id: string;
  name: string;
  totalOrders: number;
  completedOrders: number;
  revenue: number;
  avgCompletionHours: number;
  slaCompliance: number;
  avgRating: number;
  feedbackCount: number;
  completionRate: number;
}

export interface TechnicianPlanFact {
  technicianId: string;
  technicianName: string;
  plannedRevenue: number;
  actualRevenue: number;
  plannedCompletedOrders: number;
  actualCompletedOrders: number;
  revenueExecution: number;
  ordersExecution: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function getDaysInPeriod(period: DashboardPeriod): number {
  return period === '7' ? 7 : period === '30' ? 30 : period === '90' ? 90 : 365;
}

export const KPI_DEFINITIONS: KpiDefinition[] = [
  {
    key: 'revenue',
    category: 'financial',
    name: 'Выручка',
    description: 'Сумма фактической выручки по завершённым заказам за выбранный период.',
    formula: 'Сумма стоимости всех завершённых заказов за выбранный период.',
    unit: '₽',
    target: 300000,
    source: 'Заказы со статусом «Завершено», поля итоговой и предварительной стоимости.',
  },
  {
    key: 'completed_orders',
    category: 'operational',
    name: 'Завершённые заказы',
    description: 'Количество заказов, завершённых за выбранный период.',
    formula: 'Подсчёт всех заказов со статусом «Завершено».',
    unit: 'заказов',
    target: 60,
    source: 'Статус заказа в журнале сервисных работ.',
  },
  {
    key: 'sla_compliance',
    category: 'operational',
    name: 'Соблюдение SLA',
    description: 'Доля заказов, выполненных без критического нарушения SLA.',
    formula: 'Доля заказов со статусом SLA «В срок» или «Под риском» от всех заказов с SLA.',
    unit: '%',
    target: 90,
    source: 'Статус SLA в карточке заказа.',
  },
  {
    key: 'avg_completion_hours',
    category: 'operational',
    name: 'Среднее время выполнения',
    description: 'Среднее время между поступлением и завершением заказа.',
    formula: 'Среднее время между датой поступления и датой завершения заказа.',
    unit: 'часы',
    target: 48,
    inverse: true,
    source: 'Даты поступления и завершения заказа.',
  },
  {
    key: 'avg_rating',
    category: 'service',
    name: 'Средний рейтинг',
    description: 'Средняя оценка качества обслуживания по отзывам клиентов.',
    formula: 'Среднее значение всех клиентских оценок за выбранный период.',
    unit: 'балла',
    target: 4.5,
    source: 'Отзывы клиентов и оценки качества обслуживания.',
  },
  {
    key: 'technician_utilization',
    category: 'operational',
    name: 'Загрузка персонала',
    description: 'Отношение текущих заказов в работе к максимальной вместимости активных мастеров.',
    formula: 'Заказы в работе / (Активные мастера × Макс. заявок на мастера) × 100%',
    unit: '%',
    target: 5,
    inverse: true,
    source: 'Заказы со статусом «В работе» и активные сотрудники.',
  },
];

export function getPeriodLabel(period: DashboardPeriod) {
  return {
    '7': '7 дней',
    '30': '30 дней',
    '90': '90 дней',
    '365': '12 месяцев',
  }[period];
}

export function getPeriodStart(period: DashboardPeriod, baseDate = new Date()) {
  const start = new Date(baseDate);
  start.setHours(0, 0, 0, 0);

  if (period === '7') start.setTime(start.getTime() - DAY_MS * 6);
  if (period === '30') start.setTime(start.getTime() - DAY_MS * 29);
  if (period === '90') start.setTime(start.getTime() - DAY_MS * 89);
  if (period === '365') start.setFullYear(start.getFullYear() - 1);

  return start;
}

export function filterOrdersByPeriod(orders: ServiceOrder[], period: DashboardPeriod) {
  const now = new Date();
  const start = getPeriodStart(period, now);
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);

  return orders.filter((order) => {
    const date = new Date(order.received_date);
    return date >= start && date <= end;
  });
}

export function filterFeedbackByPeriod(feedbacks: Feedback[], period: DashboardPeriod) {
  const now = new Date();
  const start = getPeriodStart(period, now);
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);

  return feedbacks.filter((feedback) => {
    const date = new Date(feedback.created_at);
    return date >= start && date <= end;
  });
}

export function aggregateOrdersByPeriod(
  orders: ServiceOrder[],
  period: DashboardPeriod,
  valueSelector: (order: ServiceOrder) => number,
) {
  const map: Record<string, { label: string; value: number; sortKey: number }> = {};

  orders.forEach((order) => {
    const date = new Date(order.received_date);
    let bucketDate = new Date(date);

    if (period === '365') {
      bucketDate = new Date(date.getFullYear(), date.getMonth(), 1);
    } else if (period === '90') {
      const day = bucketDate.getDay();
      const diff = day === 0 ? -6 : 1 - day;
      bucketDate.setDate(bucketDate.getDate() + diff);
      bucketDate.setHours(0, 0, 0, 0);
    } else {
      bucketDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    }

    const key = bucketDate.toISOString();
    const label =
      period === '365'
        ? bucketDate.toLocaleDateString('ru-RU', { month: 'short', year: '2-digit' })
        : bucketDate.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });

    if (!map[key]) {
      map[key] = { label, value: 0, sortKey: bucketDate.getTime() };
    }

    map[key].value += valueSelector(order);
  });

  return Object.values(map)
    .sort((a, b) => a.sortKey - b.sortKey)
    .map(({ label, value }) => ({ label, value }));
}

export function getDeviceTypeLabel(type: string) {
  return (
    {
      computer: 'Компьютеры',
      laptop: 'Ноутбуки',
      household_appliance: 'Бытовая техника',
      phone: 'Телефоны',
      other: 'Прочее',
    }[type] || type
  );
}

export function getStatusLabel(status: string) {
  return (
    {
      completed: 'Завершено',
      in_progress: 'В работе',
      pending: 'Ожидает',
      cancelled: 'Отменено',
    }[status] || status
  );
}

export function calculateComparison(current: number, previous: number, inverse = false) {
  if (!previous) {
    return {
      delta: current,
      percent: current ? 100 : 0,
      isPositive: inverse ? current <= 0 : current >= 0,
    };
  }

  const delta = current - previous;
  const percent = (delta / previous) * 100;

  return {
    delta,
    percent,
    isPositive: inverse ? percent <= 0 : percent >= 0,
  };
}

export function buildRevenuePlanMap(records: RevenuePlanRecord[]) {
  return records.reduce<Record<string, RevenuePlanRecord>>((acc, item) => {
    acc[item.period_month] = item;
    return acc;
  }, {});
}

export function calculatePlannedValue(
  period: DashboardPeriod,
  records: RevenuePlanRecord[],
  field: 'planned_revenue' | 'planned_orders',
) {
  const now = new Date();
  const start = getPeriodStart(period, now);
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);

  return records.reduce((sum, item) => {
    const monthStart = new Date(`${item.period_month}-01T00:00:00`);
    const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0, 23, 59, 59);

    if (monthEnd < start || monthStart > end) {
      return sum;
    }

    return sum + Number(item[field] || 0);
  }, 0);
}

export function buildKpiMetrics(params: {
  orders: ServiceOrder[];
  feedbacks: Feedback[];
  period: DashboardPeriod;
  revenuePlan: RevenuePlanRecord[];
  kpiTargets?: KpiTarget[];
  technicians?: Technician[];
}) {
  const { orders, feedbacks, period, revenuePlan, kpiTargets, technicians } = params;
  const periodOrders = filterOrdersByPeriod(orders, period);
  const periodFeedbacks = filterFeedbackByPeriod(feedbacks, period);

  const completedOrders = periodOrders.filter((order) => order.status === 'completed');
  const revenue = completedOrders.reduce(
    (sum, order) => sum + Number(order.final_cost || order.estimated_cost || 0),
    0,
  );
  const completedCount = completedOrders.length;

  const slaOrders = periodOrders.filter((order) => order.sla_status);
  const slaCompliance =
    slaOrders.length > 0
      ? (slaOrders.filter((order) => order.sla_status !== 'overdue').length / slaOrders.length) *
        100
      : 100;

  const avgCompletionHours =
    completedOrders.length > 0
      ? completedOrders.reduce((sum, order) => {
          if (!order.completed_date) return sum;
          return (
            sum +
            (new Date(order.completed_date).getTime() - new Date(order.received_date).getTime()) /
              (1000 * 60 * 60)
          );
        }, 0) / completedOrders.length
      : 0;

  const avgRating =
    periodFeedbacks.length > 0
      ? periodFeedbacks.reduce((sum, feedback) => sum + Number(feedback.rating || 0), 0) /
        periodFeedbacks.length
      : 0;

  const activeTechs = technicians?.filter((t) => t.is_active).length || 1;
  const ordersInProgress = orders.filter((o) => o.status === 'in_progress').length;
  const utilTarget = kpiTargets?.find((t) => t.metric_key === 'technician_utilization');
  const maxPerTech = utilTarget ? Number(utilTarget.target_value) : 5;
  const technicianUtilization =
    activeTechs > 0 ? (ordersInProgress / (activeTechs * maxPerTech)) * 100 : 0;

  const days = getDaysInPeriod(period);

  const metricPlans: Record<string, number> = {};

  for (const def of KPI_DEFINITIONS) {
    const sumBased = new Set(['revenue', 'completed_orders']);
    if (def.key === 'technician_utilization') {
      metricPlans[def.key] = 100;
      continue;
    }
    if (!sumBased.has(def.key)) {
      metricPlans[def.key] = def.target;
      continue;
    }

    const field = def.key === 'revenue' ? 'planned_revenue' as const : 'planned_orders' as const;

    if (revenuePlan.length > 0) {
      const total = revenuePlan.reduce((s, r) => s + Number(r[field] || 0), 0);
      metricPlans[def.key] = Math.round(total / revenuePlan.length);
    } else {
      metricPlans[def.key] = def.target;
    }
  }

  const metricValues = {
    revenue: { fact: revenue, plan: metricPlans.revenue },
    completed_orders: { fact: completedCount, plan: metricPlans.completed_orders },
    sla_compliance: { fact: slaCompliance, plan: 90 },
    avg_completion_hours: { fact: avgCompletionHours, plan: 48 },
    avg_rating: { fact: avgRating, plan: 4.5 },
    technician_utilization: { fact: technicianUtilization, plan: 100 },
  };

  const targetMap = kpiTargets
    ? new Map(kpiTargets.map((t) => [t.metric_key, t]))
    : new Map();

  const sumBasedMetrics = new Set(['revenue', 'completed_orders']);

  return KPI_DEFINITIONS.map((definition) => {
    const fact = metricValues[definition.key].fact;
    const plan = metricValues[definition.key].plan;
    const targetRecord = targetMap.get(definition.key);
    const basePlan = targetRecord ? Number(targetRecord.target_value) : null;
    const effectivePlan = definition.key === 'technician_utilization'
      ? 100
      : sumBasedMetrics.has(definition.key)
        ? Math.round(((basePlan ?? plan) / 30) * days)
        : (basePlan ?? plan);
    const deviation = fact - effectivePlan;
    const deviationPercent = effectivePlan ? (deviation / effectivePlan) * 100 : 0;
    const inverse = Boolean(definition.inverse);

    let status: KpiStatus = 'good';
    const target = kpiTargets?.find((t) => t.metric_key === definition.key);
    if (target) {
      if (inverse) {
        const wThreshold = target.warning_threshold > 0 ? target.warning_threshold : 1.1;
        const cThreshold = target.critical_threshold > 0 ? target.critical_threshold : 1.5;
        if (fact >= effectivePlan * cThreshold) status = 'critical';
        else if (fact >= effectivePlan * wThreshold) status = 'warning';
      } else {
        const wThreshold = target.warning_threshold > 0 ? target.warning_threshold : 0.9;
        const cThreshold = target.critical_threshold > 0 ? target.critical_threshold : 0.55;
        if (fact < effectivePlan * cThreshold) status = 'critical';
        else if (fact < effectivePlan * wThreshold) status = 'warning';
      }
    } else {
      if (inverse) {
        if (fact >= effectivePlan * 1.5) status = 'critical';
        else if (fact >= effectivePlan * 1.1) status = 'warning';
      } else {
        if (fact < effectivePlan * 0.55) status = 'critical';
        else if (fact < effectivePlan * 0.9) status = 'warning';
      }
    }

    return {
      ...definition,
      target: effectivePlan,
      fact,
      plan: effectivePlan,
      deviation,
      deviationPercent,
      status,
    } satisfies KpiMetric;
  });
}

export function buildKpiInsights(metrics: KpiMetric[]) {
  const insights: string[] = [];

  const revenue = metrics.find((metric) => metric.key === 'revenue');
  const sla = metrics.find((metric) => metric.key === 'sla_compliance');
  const time = metrics.find((metric) => metric.key === 'avg_completion_hours');
  const rating = metrics.find((metric) => metric.key === 'avg_rating');

  if (revenue) {
    if (revenue.status === 'critical') {
      insights.push(
        'Выручка существенно ниже планового значения и требует пересмотра воронки завершения заказов.',
      );
    } else if (revenue.status === 'good') {
      insights.push(
        'Выручка держится на плановом уровне или выше и подтверждает устойчивый поток завершённых заказов.',
      );
    }
  }

  if (sla && sla.status !== 'good') {
    insights.push(
      'Показатель SLA просел относительно целевого уровня, стоит проверить просроченные и рисковые заказы.',
    );
  }

  if (time && time.status !== 'good') {
    insights.push(
      'Среднее время выполнения выше цели, это может быть признаком перегрузки исполнителей или задержек по запчастям.',
    );
  }

  if (rating && rating.fact > 0 && rating.status !== 'good') {
    insights.push(
      'Средний рейтинг клиентов ниже желаемого уровня, нужно проверить проблемные заказы и сотрудников с низкой оценкой.',
    );
  }

  return insights.slice(0, 4);
}

export function buildTechnicianKpis(params: {
  orders: ServiceOrder[];
  technicians: Technician[];
  feedbacks: Feedback[];
  period: DashboardPeriod;
}) {
  const { orders, technicians, feedbacks, period } = params;
  const periodOrders = filterOrdersByPeriod(orders, period);
  const periodFeedbacks = filterFeedbackByPeriod(feedbacks, period);

  return technicians
    .map((technician) => {
      const techOrders = periodOrders.filter((order) => order.assigned_to === technician.id);
      const completedOrders = techOrders.filter((order) => order.status === 'completed');
      const revenue = completedOrders.reduce(
        (sum, order) => sum + Number(order.final_cost || order.estimated_cost || 0),
        0,
      );
      const avgCompletionHours =
        completedOrders.length > 0
          ? completedOrders.reduce((sum, order) => {
              if (!order.completed_date) return sum;
              return (
                sum +
                (new Date(order.completed_date).getTime() -
                  new Date(order.received_date).getTime()) /
                  (1000 * 60 * 60)
              );
            }, 0) / completedOrders.length
          : 0;

      const techSlaOrders = techOrders.filter((order) => order.sla_status);
      const slaCompliance =
        techSlaOrders.length > 0
          ? (techSlaOrders.filter((order) => order.sla_status !== 'overdue').length /
              techSlaOrders.length) *
            100
          : 100;

      const techFeedbacks = periodFeedbacks.filter(
        (feedback) => feedback.technician_id === technician.id,
      );
      const avgRating =
        techFeedbacks.length > 0
          ? techFeedbacks.reduce((sum, feedback) => sum + Number(feedback.rating || 0), 0) /
            techFeedbacks.length
          : 0;

      return {
        id: technician.id,
        name: technician.full_name,
        totalOrders: techOrders.length,
        completedOrders: completedOrders.length,
        revenue,
        avgCompletionHours,
        slaCompliance,
        avgRating,
        feedbackCount: techFeedbacks.length,
        completionRate:
          techOrders.length > 0 ? (completedOrders.length / techOrders.length) * 100 : 0,
      } satisfies TechnicianKpi;
    })
    .filter((item) => item.totalOrders > 0 || item.feedbackCount > 0)
    .sort((a, b) => b.revenue - a.revenue);
}

export function buildTechnicianPlanFact(params: {
  technicianKpis: TechnicianKpi[];
  revenuePlan: RevenuePlanRecord[];
  period: DashboardPeriod;
}) {
  const { technicianKpis, revenuePlan, period } = params;
  const activeTechnicians = technicianKpis.filter(
    (item) => item.totalOrders > 0 || item.feedbackCount > 0,
  );

  if (activeTechnicians.length === 0) {
    return [] as TechnicianPlanFact[];
  }

  const days = getDaysInPeriod(period);
  let avgMonthlyRevenue = 0;
  let avgMonthlyOrders = 0;

  if (revenuePlan.length > 0) {
    const totalRev = revenuePlan.reduce((s, r) => s + Number(r.planned_revenue || 0), 0);
    const totalOrd = revenuePlan.reduce((s, r) => s + Number(r.planned_orders || 0), 0);
    avgMonthlyRevenue = totalRev / revenuePlan.length;
    avgMonthlyOrders = totalOrd / revenuePlan.length;
  } else {
    const def = KPI_DEFINITIONS.find((d) => d.key === 'revenue');
    const defOrders = KPI_DEFINITIONS.find((d) => d.key === 'completed_orders');
    avgMonthlyRevenue = def?.target || 300000;
    avgMonthlyOrders = defOrders?.target || 60;
  }

  const periodRevenue = Math.round((avgMonthlyRevenue / 30) * days);
  const periodOrders = Math.round((avgMonthlyOrders / 30) * days);
  const revenuePerTechnician = periodRevenue > 0 ? periodRevenue / activeTechnicians.length : 0;
  const ordersPerTechnician = periodOrders > 0 ? periodOrders / activeTechnicians.length : 0;

  return activeTechnicians
    .map((item) => {
      const revenueExecution =
        revenuePerTechnician > 0 ? (item.revenue / revenuePerTechnician) * 100 : 0;
      const ordersExecution =
        ordersPerTechnician > 0 ? (item.completedOrders / ordersPerTechnician) * 100 : 0;

      return {
        technicianId: item.id,
        technicianName: item.name,
        plannedRevenue: revenuePerTechnician,
        actualRevenue: item.revenue,
        plannedCompletedOrders: ordersPerTechnician,
        actualCompletedOrders: item.completedOrders,
        revenueExecution,
        ordersExecution,
      } satisfies TechnicianPlanFact;
    })
    .sort((a, b) => b.actualRevenue - a.actualRevenue);
}
export function getPriorityLabel(priority: string) {
  return (
    {
      low: 'Низкий',
      normal: 'Обычный',
      high: 'Высокий',
      urgent: 'Срочный',
    }[priority] || priority
  );
}
