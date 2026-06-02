import express from 'express';
import pool from '../db.js';

const router = express.Router();

/**
 * @swagger
 * /feedback:
 *   get:
 *     summary: Получить отзывы клиентов
 *     tags: [Feedback]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Список отзывов
 */
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT cf.*, so.order_number, t.full_name as technician_name
       FROM customer_feedback cf
       LEFT JOIN service_orders so ON cf.order_id = so.id
       LEFT JOIN technicians t ON cf.technician_id = t.id
       ORDER BY cf.created_at DESC`,
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching feedback:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
