import express from 'express';
import pool from '../db.js';
import { normalizeText, upsertCustomer } from './utils.js';

const router = express.Router();

/**
 * @swagger
 * /customers:
 *   get:
 *     summary: Получить список клиентов
 *     tags: [Customers]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Список клиентов
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Customer'
 *       500:
 *         description: Internal server error
 */
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.*,
        (SELECT COUNT(*) FROM service_orders WHERE customer_id = c.id) as orders_count,
        (SELECT COUNT(*) FROM service_orders WHERE customer_id = c.id AND status = 'completed') as completed_orders_count,
        (SELECT COALESCE(SUM(final_cost), 0) FROM service_orders WHERE customer_id = c.id AND status = 'completed') as total_revenue,
        (SELECT MAX(received_date) FROM service_orders WHERE customer_id = c.id) as last_order_date
       FROM customers c
       ORDER BY c.created_at DESC`,
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching customers:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const customerResult = await pool.query(
      `SELECT c.*,
        (SELECT COUNT(*) FROM service_orders WHERE customer_id = c.id) as orders_count,
        (SELECT COUNT(*) FROM service_orders WHERE customer_id = c.id AND status = 'completed') as completed_orders_count,
        (SELECT COALESCE(SUM(final_cost), 0) FROM service_orders WHERE customer_id = c.id AND status = 'completed') as total_revenue,
        (SELECT MAX(received_date) FROM service_orders WHERE customer_id = c.id) as last_order_date
       FROM customers c
       WHERE c.id = $1`,
      [id],
    );

    if (customerResult.rows.length === 0) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    const ordersResult = await pool.query(
      `SELECT so.*, t.full_name as technician_name
       FROM service_orders so
       LEFT JOIN technicians t ON so.assigned_to = t.id
       WHERE so.customer_id = $1
       ORDER BY so.received_date DESC`,
      [id],
    );

    res.json({
      customer: customerResult.rows[0],
      orders: ordersResult.rows,
    });
  } catch (error) {
    console.error('Error fetching customer:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const fullName = normalizeText(req.body.full_name);
    const phone = normalizeText(req.body.phone);

    if (!fullName || !phone) {
      return res.status(400).json({ error: 'Full name and phone are required' });
    }

    const customer = await upsertCustomer(pool, {
      fullName,
      phone,
      email: req.body.email,
      customerType: req.body.customer_type,
      notes: req.body.notes,
    });

    res.status(201).json(customer);
  } catch (error) {
    console.error('Error creating customer:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const { id } = req.params;
    const oldResult = await pool.query('SELECT * FROM customers WHERE id = $1', [id]);

    if (oldResult.rows.length === 0) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    const customer = await upsertCustomer(pool, {
      customerId: id,
      fullName: req.body.full_name,
      phone: req.body.phone,
      email: req.body.email,
      customerType: req.body.customer_type,
      notes: req.body.notes,
    });

    res.json(customer);
  } catch (error) {
    console.error('Error updating customer:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', async (req, res) => {
  const client = await pool.connect();
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const { id } = req.params;

    await client.query('BEGIN');

    const orderCheck = await client.query(
      'SELECT COUNT(*) FROM service_orders WHERE customer_id = $1',
      [id],
    );

    if (parseInt(orderCheck.rows[0].count) > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Cannot delete customer with orders' });
    }

    const result = await client.query('DELETE FROM customers WHERE id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Customer not found' });
    }

    await client.query('COMMIT');
    res.json({ message: 'Customer deleted successfully' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error deleting customer:', error);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
  }
});

export default router;
