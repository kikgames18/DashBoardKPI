import express from 'express';
import pool from '../db.js';

const router = express.Router();

/**
 * @swagger
 * /backup/create:
 *   post:
 *     summary: Создать резервную копию данных
 *     tags: [Backup]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Бэкап создан
 */
router.post('/create', async (req, res) => {
  try {
    console.log('Creating backup...');

    const [orders, technicians, auditLog, notifications] = await Promise.all([
      pool.query('SELECT * FROM service_orders'),
      pool.query('SELECT * FROM technicians'),
      pool.query('SELECT * FROM audit_log'),
      pool.query('SELECT * FROM notifications'),
    ]);

    const backup = {
      version: '1.0',
      created_at: new Date().toISOString(),
      data: {
        orders: orders.rows,
        technicians: technicians.rows,
        audit_log: auditLog.rows,
        notifications: notifications.rows,
      },
    };

    res.json({
      backup,
      stats: {
        orders_count: orders.rows.length,
        technicians_count: technicians.rows.length,
        audit_entries: auditLog.rows.length,
        notifications_count: notifications.rows.length,
      },
    });
  } catch (error) {
    console.error('Error creating backup:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/restore', async (req, res) => {
  try {
    const { backup } = req.body;

    if (!backup || !backup.data) {
      return res.status(400).json({ error: 'Invalid backup data' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      if (backup.data.orders && backup.data.orders.length > 0) {
        for (const order of backup.data.orders) {
          await client.query(
            `INSERT INTO service_orders (id, order_number, customer_name, customer_phone, device_type, device_brand, device_model, issue_description, status, priority, assigned_to, received_date, completed_date, estimated_cost, final_cost)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
             ON CONFLICT (id) DO NOTHING`,
            [
              order.id,
              order.order_number,
              order.customer_name,
              order.customer_phone,
              order.device_type,
              order.device_brand,
              order.device_model,
              order.issue_description,
              order.status,
              order.priority,
              order.assigned_to,
              order.received_date,
              order.completed_date,
              order.estimated_cost,
              order.final_cost,
            ],
          );
        }
      }

      await client.query('COMMIT');
      res.json({ message: 'Backup restored successfully' });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error restoring backup:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
