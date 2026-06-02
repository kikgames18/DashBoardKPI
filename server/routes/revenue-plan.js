import express from 'express';
import pool from '../db.js';

const router = express.Router();

/**
 * @swagger
 * /revenue-plan:
 *   get:
 *     summary: Получить план по выручке
 *     tags: [Revenue]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Данные плана выручки
 */
router.get('/', async (req, res) => {
  try {
    const { year } = req.query;
    let query = 'SELECT * FROM revenue_plan';
    const params = [];

    if (year) {
      query += ' WHERE EXTRACT(YEAR FROM period_month) = $1';
      params.push(year);
    }

    query += ' ORDER BY period_month ASC';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching revenue plan:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { period_month, planned_revenue, planned_orders } = req.body;

    if (!period_month) {
      return res.status(400).json({ error: 'Period month is required' });
    }

    const result = await pool.query(
      `INSERT INTO revenue_plan (period_month, planned_revenue, planned_orders)
       VALUES ($1, $2, $3)
       ON CONFLICT (period_month) DO UPDATE SET
         planned_revenue = EXCLUDED.planned_revenue,
         planned_orders = EXCLUDED.planned_orders
       RETURNING *`,
      [period_month, planned_revenue || 0, planned_orders || 0],
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating revenue plan:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { id } = req.params;
    const { period_month, planned_revenue, planned_orders } = req.body;

    const revenue =
      planned_revenue !== undefined && planned_revenue !== null ? Number(planned_revenue) : null;
    const orders =
      planned_orders !== undefined && planned_orders !== null ? Number(planned_orders) : null;

    if (revenue !== null && (isNaN(revenue) || revenue < 0)) {
      return res.status(400).json({ error: 'planned_revenue must be a positive number' });
    }

    if (orders !== null && (isNaN(orders) || orders < 0 || !Number.isInteger(orders))) {
      return res.status(400).json({ error: 'planned_orders must be a positive integer' });
    }

    const result = await pool.query(
      `UPDATE revenue_plan
       SET period_month = COALESCE($1, period_month),
           planned_revenue = COALESCE($2, planned_revenue),
           planned_orders = COALESCE($3, planned_orders)
       WHERE id = $4
       RETURNING *`,
      [period_month, revenue, orders, id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Revenue plan record not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating revenue plan:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const result = await pool.query('DELETE FROM revenue_plan WHERE id = $1 RETURNING id', [
      req.params.id,
    ]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Revenue plan record not found' });
    }

    res.json({ message: 'Revenue plan record deleted' });
  } catch (error) {
    console.error('Error deleting revenue plan:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
