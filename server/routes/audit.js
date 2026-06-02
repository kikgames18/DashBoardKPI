import express from 'express';
import pool from '../db.js';

const router = express.Router();

/**
 * @swagger
 * /audit-log:
 *   get:
 *     summary: Получить журнал аудита
 *     tags: [Audit]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: entity_type
 *         schema:
 *           type: string
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Записи аудита
 */
router.get('/', async (req, res) => {
  try {
    const { entity_type, entity_id, limit = 50 } = req.query;
    let query =
      'SELECT al.*, p.email as changed_by_email, p.full_name as changed_by_name FROM audit_log al LEFT JOIN profiles p ON al.changed_by = p.id WHERE 1=1';
    const params = [];

    if (entity_type) {
      params.push(entity_type);
      query += ` AND al.entity_type = $${params.length}`;
    }

    if (entity_id) {
      params.push(entity_id);
      query += ` AND al.entity_id = $${params.length}`;
    }

    query += ` ORDER BY al.created_at DESC LIMIT $${params.length + 1}`;
    params.push(parseInt(limit));

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching audit log:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
