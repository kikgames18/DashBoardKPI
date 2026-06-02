import express from 'express';
import pool from '../db.js';
import { normalizeText, parseJsonObject } from './utils.js';

const router = express.Router();

/**
 * @swagger
 * /reference/overview:
 *   get:
 *     summary: Получить обзор справочников
 *     tags: [Reference]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Группы, элементы и бизнес-правила
 */
router.get('/overview', async (req, res) => {
  try {
    const groupsResult = await pool.query(
      `SELECT rg.*, dep.code AS dependency_group_code, dep.name AS dependency_group_name,
              COUNT(ri.id)::int AS total_items_count,
              COUNT(ri.id) FILTER (WHERE ri.is_active = true)::int AS active_items_count,
              COUNT(ri.id) FILTER (WHERE ri.is_active = false)::int AS archived_items_count
       FROM reference_groups rg
       LEFT JOIN reference_groups dep ON dep.id = rg.dependency_group_id
       LEFT JOIN reference_items ri ON ri.group_id = rg.id
       GROUP BY rg.id, dep.code, dep.name
       ORDER BY rg.sort_order ASC, rg.name ASC`,
    );

    const rulesResult = await pool.query(
      `SELECT category,
              COUNT(*)::int AS total_rules_count,
              COUNT(*) FILTER (WHERE is_active = true)::int AS active_rules_count,
              COUNT(*) FILTER (WHERE is_active = false)::int AS archived_rules_count
       FROM business_rules
       GROUP BY category
       ORDER BY category ASC`,
    );

    res.json({ groups: groupsResult.rows, ruleCategories: rulesResult.rows });
  } catch (error) {
    console.error('Error fetching reference center overview:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/groups/:id/items', async (req, res) => {
  try {
    const includeArchived = req.query.include_archived === 'true';
    const groupResult = await pool.query(
      `SELECT rg.*, dep.code AS dependency_group_code, dep.name AS dependency_group_name
       FROM reference_groups rg
       LEFT JOIN reference_groups dep ON dep.id = rg.dependency_group_id
       WHERE rg.id = $1`,
      [req.params.id],
    );

    if (groupResult.rows.length === 0) {
      return res.status(404).json({ error: 'Reference group not found' });
    }

    const group = groupResult.rows[0];

    const itemsResult = await pool.query(
      `SELECT ri.*, parent.name AS parent_item_name, parent.code AS parent_item_code
       FROM reference_items ri
       LEFT JOIN reference_items parent ON parent.id = ri.parent_item_id
       WHERE ri.group_id = $1
         AND ($2::boolean = true OR ri.is_active = true)
       ORDER BY ri.sort_order ASC, ri.name ASC`,
      [req.params.id, includeArchived],
    );

    let dependencyOptions = [];
    if (group.dependency_group_id) {
      const dependencyResult = await pool.query(
        `SELECT id, code, name FROM reference_items
         WHERE group_id = $1 AND is_active = true
         ORDER BY sort_order ASC, name ASC`,
        [group.dependency_group_id],
      );
      dependencyOptions = dependencyResult.rows;
    }

    res.json({ group, items: itemsResult.rows, dependencyOptions });
  } catch (error) {
    console.error('Error fetching reference items:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/groups/:id/items', async (req, res) => {
  try {
    const groupResult = await pool.query('SELECT * FROM reference_groups WHERE id = $1', [
      req.params.id,
    ]);
    if (groupResult.rows.length === 0) {
      return res.status(404).json({ error: 'Reference group not found' });
    }

    const code = normalizeText(req.body.code);
    const name = normalizeText(req.body.name);
    if (!code || !name) {
      return res.status(400).json({ error: 'Code and name are required' });
    }

    const result = await pool.query(
      `INSERT INTO reference_items (group_id, parent_item_id, code, name, description, color, icon, sort_order, metadata, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, COALESCE($10, true))
       RETURNING *`,
      [
        req.params.id,
        normalizeText(req.body.parent_item_id),
        code,
        name,
        normalizeText(req.body.description),
        normalizeText(req.body.color),
        normalizeText(req.body.icon),
        Number(req.body.sort_order || 0),
        JSON.stringify(parseJsonObject(req.body.metadata)),
        req.body.is_active,
      ],
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating reference item:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/items/:id', async (req, res) => {
  try {
    const code = normalizeText(req.body.code);
    const name = normalizeText(req.body.name);
    if (!code || !name) {
      return res.status(400).json({ error: 'Code and name are required' });
    }

    const result = await pool.query(
      `UPDATE reference_items
       SET parent_item_id = $1, code = $2, name = $3, description = $4, color = $5,
           icon = $6, sort_order = $7, metadata = $8, is_active = COALESCE($9, is_active)
       WHERE id = $10
       RETURNING *`,
      [
        normalizeText(req.body.parent_item_id),
        code,
        name,
        normalizeText(req.body.description),
        normalizeText(req.body.color),
        normalizeText(req.body.icon),
        Number(req.body.sort_order || 0),
        JSON.stringify(parseJsonObject(req.body.metadata)),
        req.body.is_active,
        req.params.id,
      ],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Reference item not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating reference item:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.patch('/items/:id/archive', async (req, res) => {
  try {
    const isActive = req.body.is_active !== false;
    const result = await pool.query(
      `UPDATE reference_items SET is_active = $1 WHERE id = $2 RETURNING *`,
      [isActive, req.params.id],
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Reference item not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error archiving reference item:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/rules', async (req, res) => {
  try {
    const includeArchived = req.query.include_archived === 'true';
    const category = normalizeText(req.query.category);

    const result = await pool.query(
      `SELECT * FROM business_rules
       WHERE ($1::text IS NULL OR category = $1)
         AND ($2::boolean = true OR is_active = true)
       ORDER BY sort_order ASC, name ASC`,
      [category, includeArchived],
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching business rules:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/rules', async (req, res) => {
  try {
    const category = normalizeText(req.body.category);
    const name = normalizeText(req.body.name);
    if (!category || !name) {
      return res.status(400).json({ error: 'Category and name are required' });
    }

    const result = await pool.query(
      `INSERT INTO business_rules (category, name, description, scope_key, config, sort_order, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7, true))
       RETURNING *`,
      [
        category,
        name,
        normalizeText(req.body.description),
        normalizeText(req.body.scope_key),
        JSON.stringify(parseJsonObject(req.body.config)),
        Number(req.body.sort_order || 0),
        req.body.is_active,
      ],
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating business rule:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/rules/:id', async (req, res) => {
  try {
    const category = normalizeText(req.body.category);
    const name = normalizeText(req.body.name);
    if (!category || !name) {
      return res.status(400).json({ error: 'Category and name are required' });
    }

    const result = await pool.query(
      `UPDATE business_rules
       SET category = $1, name = $2, description = $3, scope_key = $4,
           config = $5, sort_order = $6, is_active = COALESCE($7, is_active)
       WHERE id = $8
       RETURNING *`,
      [
        category,
        name,
        normalizeText(req.body.description),
        normalizeText(req.body.scope_key),
        JSON.stringify(parseJsonObject(req.body.config)),
        Number(req.body.sort_order || 0),
        req.body.is_active,
        req.params.id,
      ],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Business rule not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating business rule:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.patch('/rules/:id/archive', async (req, res) => {
  try {
    const isActive = req.body.is_active !== false;
    const result = await pool.query(
      `UPDATE business_rules SET is_active = $1 WHERE id = $2 RETURNING *`,
      [isActive, req.params.id],
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Business rule not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error archiving business rule:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
