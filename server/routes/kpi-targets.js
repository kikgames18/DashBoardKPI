import express from 'express';
import pool from '../db.js';

const router = express.Router();

// GET all KPI targets
router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM kpi_targets ORDER BY metric_key');
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching KPI targets:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// GET single KPI target
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM kpi_targets WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'KPI target not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching KPI target:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// CREATE KPI target
router.post('/', async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const { metric_key, name, description, target_value, unit, warning_threshold, critical_threshold, inverse } = req.body;

    if (!metric_key || !name || target_value === undefined) {
      return res.status(400).json({ error: 'metric_key, name and target_value are required' });
    }

    const result = await pool.query(
      `INSERT INTO kpi_targets (metric_key, name, description, target_value, unit, warning_threshold, critical_threshold, inverse)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (metric_key) DO UPDATE SET
         name = EXCLUDED.name,
         description = EXCLUDED.description,
         target_value = EXCLUDED.target_value,
         unit = EXCLUDED.unit,
         warning_threshold = EXCLUDED.warning_threshold,
         critical_threshold = EXCLUDED.critical_threshold,
         inverse = EXCLUDED.inverse,
         updated_at = now()
       RETURNING *`,
      [metric_key, name, description || '', Number(target_value), unit || '', Number(warning_threshold) || 0.9, Number(critical_threshold) || 0.85, Boolean(inverse)],
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating KPI target:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// UPDATE KPI target
router.put('/:id', async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const { metric_key, name, description, target_value, unit, warning_threshold, critical_threshold, inverse } = req.body;

    const result = await pool.query(
      `UPDATE kpi_targets SET
         metric_key = COALESCE($1, metric_key),
         name = COALESCE($2, name),
         description = COALESCE($3, description),
         target_value = COALESCE($4, target_value),
         unit = COALESCE($5, unit),
         warning_threshold = COALESCE($6, warning_threshold),
         critical_threshold = COALESCE($7, critical_threshold),
         inverse = COALESCE($8, inverse),
         updated_at = now()
       WHERE id = $9
       RETURNING *`,
      [metric_key, name, description, target_value !== undefined ? Number(target_value) : undefined, unit, warning_threshold !== undefined ? Number(warning_threshold) : undefined, critical_threshold !== undefined ? Number(critical_threshold) : undefined, inverse !== undefined ? Boolean(inverse) : undefined, req.params.id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'KPI target not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating KPI target:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// DELETE KPI target
router.delete('/:id', async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const result = await pool.query('DELETE FROM kpi_targets WHERE id = $1 RETURNING *', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'KPI target not found' });
    }
    res.json({ message: 'KPI target deleted', deleted: result.rows[0] });
  } catch (error) {
    console.error('Error deleting KPI target:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// PATCH by metric_key — inline edit for target_value (any auth user)
router.patch('/by-key/:metric_key', async (req, res) => {
  try {
    if (!req.user) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const { target_value, name, unit, warning_threshold, critical_threshold, inverse } = req.body;
    if (target_value === undefined) {
      return res.status(400).json({ error: 'target_value is required' });
    }

    const result = await pool.query(
      `INSERT INTO kpi_targets (metric_key, name, target_value, unit, warning_threshold, critical_threshold, inverse)
       VALUES ($1, COALESCE($2, ''), $3, COALESCE($4, ''), COALESCE($5, 0.9), COALESCE($6, 0.85), COALESCE($7, false))
       ON CONFLICT (metric_key) DO UPDATE SET
         target_value = EXCLUDED.target_value,
         name = CASE WHEN EXCLUDED.name = '' THEN kpi_targets.name ELSE EXCLUDED.name END,
         unit = CASE WHEN EXCLUDED.unit = '' THEN kpi_targets.unit ELSE EXCLUDED.unit END,
         warning_threshold = COALESCE($5, kpi_targets.warning_threshold),
         critical_threshold = COALESCE($6, kpi_targets.critical_threshold),
         inverse = COALESCE($7, kpi_targets.inverse),
         updated_at = now()
       RETURNING *`,
      [req.params.metric_key, name || '', Number(target_value), unit || '', warning_threshold !== undefined ? Number(warning_threshold) : null, critical_threshold !== undefined ? Number(critical_threshold) : null, inverse !== undefined ? Boolean(inverse) : null],
    );
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating KPI target value:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

export default router;
