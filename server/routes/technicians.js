import express from 'express';
import pool from '../db.js';

const router = express.Router();

/**
 * @swagger
 * /technicians:
 *   get:
 *     summary: Получить список техников
 *     tags: [Technicians]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Список техников
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Technician'
 *       500:
 *         description: Internal server error
 */
router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM technicians ORDER BY full_name');
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching technicians:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const { full_name, specialization, hire_date, is_active } = req.body;

    if (!full_name || !specialization) {
      return res.status(400).json({ error: 'Full name and specialization are required' });
    }

    const result = await pool.query(
      `INSERT INTO technicians (full_name, specialization, hire_date, is_active)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [full_name, specialization, hire_date || new Date(), is_active ?? true],
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating technician:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const { id } = req.params;
    const { full_name, specialization, hire_date, is_active } = req.body;

    const result = await pool.query(
      `UPDATE technicians
       SET full_name = COALESCE($1, full_name),
           specialization = COALESCE($2, specialization),
           hire_date = COALESCE($3, hire_date),
           is_active = COALESCE($4, is_active),
           updated_at = now()
       WHERE id = $5
       RETURNING *`,
      [full_name, specialization, hire_date, is_active, id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Technician not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating technician:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const { id } = req.params;

    await pool.query('BEGIN');

    const orderCheck = await pool.query(
      'SELECT COUNT(*) FROM service_orders WHERE assigned_to = $1',
      [id],
    );

    if (parseInt(orderCheck.rows[0].count) > 0) {
      await pool.query('ROLLBACK');
      return res.status(400).json({ error: 'Cannot delete technician with assigned orders' });
    }

    const result = await pool.query('DELETE FROM technicians WHERE id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      await pool.query('ROLLBACK');
      return res.status(404).json({ error: 'Technician not found' });
    }

    await pool.query('COMMIT');
    res.json({ message: 'Technician deleted successfully' });
  } catch (error) {
    await pool.query('ROLLBACK');
    console.error('Error deleting technician:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
