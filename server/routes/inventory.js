import express from 'express';
import pool from '../db.js';
import { normalizeText, toNullableNumber, toPositiveNumber } from './utils.js';

const router = express.Router();

async function getPartById(client, partId) {
  const result = await client.query('SELECT * FROM parts WHERE id = $1', [partId]);
  return result.rows[0] || null;
}

/**
 * @swagger
 * /parts:
 *   get:
 *     summary: Получить список запчастей
 *     tags: [Inventory]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Список запчастей с остатками
 */
router.get('/parts', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.*,
              (p.quantity - p.reserved_quantity) AS available_quantity,
              COUNT(op.id)::int AS linked_orders_count
       FROM parts p
       LEFT JOIN order_parts op ON op.part_id = p.id
       GROUP BY p.id
       ORDER BY p.name ASC`,
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching parts:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/parts', async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const sku = normalizeText(req.body.sku);
    const name = normalizeText(req.body.name);

    if (!sku || !name) {
      return res.status(400).json({ error: 'SKU and name are required' });
    }

    const result = await pool.query(
      `INSERT INTO parts (
        sku, name, category, manufacturer, compatible_devices, unit, quantity,
        reserved_quantity, min_quantity, cost_price, sell_price, location
      )
       VALUES ($1, $2, $3, $4, $5, $6, $7, 0, $8, $9, $10, $11)
       RETURNING *`,
      [
        sku,
        name,
        normalizeText(req.body.category),
        normalizeText(req.body.manufacturer),
        normalizeText(req.body.compatible_devices),
        normalizeText(req.body.unit) || 'pcs',
        toNullableNumber(req.body.quantity) || 0,
        toNullableNumber(req.body.min_quantity) || 0,
        toNullableNumber(req.body.cost_price),
        toNullableNumber(req.body.sell_price),
        normalizeText(req.body.location),
      ],
    );

    if (Number(result.rows[0].quantity) > 0) {
      await pool.query(
        `INSERT INTO stock_movements (part_id, movement_type, quantity, unit_cost, comment, created_by)
         VALUES ($1, 'incoming', $2, $3, $4, $5)`,
        [
          result.rows[0].id,
          result.rows[0].quantity,
          result.rows[0].cost_price,
          'Initial stock balance',
          req.user.id,
        ],
      );
    }

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating part:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/parts/:id', async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const { id } = req.params;
    const result = await pool.query(
      `UPDATE parts
       SET sku = $1,
           name = $2,
           category = $3,
           manufacturer = $4,
           compatible_devices = $5,
           unit = $6,
           min_quantity = $7,
           cost_price = $8,
           sell_price = $9,
           location = $10,
           updated_at = now()
       WHERE id = $11
       RETURNING *`,
      [
        normalizeText(req.body.sku),
        normalizeText(req.body.name),
        normalizeText(req.body.category),
        normalizeText(req.body.manufacturer),
        normalizeText(req.body.compatible_devices),
        normalizeText(req.body.unit) || 'pcs',
        toNullableNumber(req.body.min_quantity) || 0,
        toNullableNumber(req.body.cost_price),
        toNullableNumber(req.body.sell_price),
        normalizeText(req.body.location),
        id,
      ],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Part not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating part:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/movements', async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 100, 200);
    const result = await pool.query(
      `SELECT sm.*,
              p.sku,
              p.name AS part_name,
              so.order_number,
              pr.email AS created_by_email
       FROM stock_movements sm
       JOIN parts p ON p.id = sm.part_id
       LEFT JOIN service_orders so ON so.id = sm.order_id
       LEFT JOIN profiles pr ON pr.id = sm.created_by
       ORDER BY sm.created_at DESC
       LIMIT $1`,
      [limit],
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching stock movements:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/parts/:id/movements', async (req, res) => {
  const client = await pool.connect();
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const { id } = req.params;
    const movementType = normalizeText(req.body.movement_type);
    const quantity = toPositiveNumber(req.body.quantity);
    const unitCost = toNullableNumber(req.body.unit_cost);
    const comment = normalizeText(req.body.comment);
    const allowedTypes = new Set(['incoming', 'outgoing', 'adjustment', 'writeoff']);

    if (!movementType || !allowedTypes.has(movementType)) {
      return res.status(400).json({ error: 'Unsupported movement type' });
    }
    if (!quantity) {
      return res.status(400).json({ error: 'Quantity must be positive' });
    }

    await client.query('BEGIN');
    const part = await getPartById(client, id);
    if (!part) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Part not found' });
    }

    let nextQuantity = Number(part.quantity);
    if (movementType === 'incoming') {
      nextQuantity += quantity;
    } else {
      const available = Number(part.quantity) - Number(part.reserved_quantity);
      if (available < quantity) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'Not enough available stock' });
      }
      nextQuantity -= quantity;
    }

    const updatedPart = await client.query(
      `UPDATE parts
       SET quantity = $1,
           updated_at = now()
       WHERE id = $2
       RETURNING *`,
      [nextQuantity, id],
    );

    await client.query(
      `INSERT INTO stock_movements (part_id, movement_type, quantity, unit_cost, comment, created_by)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [id, movementType, quantity, unitCost, comment, req.user.id],
    );

    await client.query('COMMIT');
    res.json(updatedPart.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating stock movement:', error);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
  }
});

router.get('/order-parts', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT op.*,
              so.order_number,
              p.sku,
              p.name AS part_name
       FROM order_parts op
       JOIN service_orders so ON so.id = op.order_id
       JOIN parts p ON p.id = op.part_id
       ORDER BY op.created_at DESC`,
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching order parts:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/orders/:orderId/parts', async (req, res) => {
  const client = await pool.connect();
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const { orderId } = req.params;
    const partId = normalizeText(req.body.part_id);
    const quantity = toPositiveNumber(req.body.quantity);

    if (!partId || !quantity) {
      return res.status(400).json({ error: 'part_id and positive quantity are required' });
    }

    await client.query('BEGIN');

    const orderResult = await client.query(
      'SELECT id, order_number FROM service_orders WHERE id = $1',
      [orderId],
    );
    if (orderResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Order not found' });
    }

    const part = await getPartById(client, partId);
    if (!part) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Part not found' });
    }

    const availableQuantity = Number(part.quantity) - Number(part.reserved_quantity);
    if (availableQuantity < quantity) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Not enough available stock for reservation' });
    }

    await client.query(
      `UPDATE parts
       SET reserved_quantity = reserved_quantity + $1,
           updated_at = now()
       WHERE id = $2`,
      [quantity, partId],
    );

    const totalCost = quantity * Number(part.cost_price || 0);
    const reservation = await client.query(
      `INSERT INTO order_parts (order_id, part_id, quantity, unit_cost, total_cost, status)
       VALUES ($1, $2, $3, $4, $5, 'reserved')
       RETURNING *`,
      [orderId, partId, quantity, part.cost_price, totalCost],
    );

    await client.query(
      `INSERT INTO stock_movements (part_id, movement_type, quantity, unit_cost, order_id, comment, created_by)
       VALUES ($1, 'reserve', $2, $3, $4, $5, $6)`,
      [
        partId,
        quantity,
        part.cost_price,
        orderId,
        `Reserved for order ${orderResult.rows[0].order_number}`,
        req.user.id,
      ],
    );

    await client.query('COMMIT');
    res.status(201).json(reservation.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error reserving part for order:', error);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
  }
});

router.patch('/order-parts/:id/use', async (req, res) => {
  const client = await pool.connect();
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const { id } = req.params;
    await client.query('BEGIN');

    const orderPartResult = await client.query(
      `SELECT op.*, so.order_number
       FROM order_parts op
       JOIN service_orders so ON so.id = op.order_id
       WHERE op.id = $1`,
      [id],
    );

    if (orderPartResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Reserved part not found' });
    }

    const orderPart = orderPartResult.rows[0];
    if (orderPart.status === 'used') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Part is already marked as used' });
    }

    const part = await getPartById(client, orderPart.part_id);
    if (
      !part ||
      Number(part.quantity) < Number(orderPart.quantity) ||
      Number(part.reserved_quantity) < Number(orderPart.quantity)
    ) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Invalid stock balance for usage' });
    }

    await client.query(
      `UPDATE parts
       SET quantity = quantity - $1,
           reserved_quantity = reserved_quantity - $1,
           updated_at = now()
       WHERE id = $2`,
      [orderPart.quantity, orderPart.part_id],
    );

    const updatedOrderPart = await client.query(
      `UPDATE order_parts
       SET status = 'used',
           updated_at = now()
       WHERE id = $1
       RETURNING *`,
      [id],
    );

    await client.query(
      `INSERT INTO stock_movements (part_id, movement_type, quantity, unit_cost, order_id, comment, created_by)
       VALUES ($1, 'outgoing', $2, $3, $4, $5, $6)`,
      [
        orderPart.part_id,
        orderPart.quantity,
        orderPart.unit_cost,
        orderPart.order_id,
        `Used for order ${orderPart.order_number}`,
        req.user.id,
      ],
    );

    await client.query('COMMIT');
    res.json(updatedOrderPart.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error marking reserved part as used:', error);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
  }
});

router.delete('/order-parts/:id', async (req, res) => {
  const client = await pool.connect();
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const { id } = req.params;
    await client.query('BEGIN');

    const orderPartResult = await client.query(
      `SELECT op.*, so.order_number
       FROM order_parts op
       JOIN service_orders so ON so.id = op.order_id
       WHERE op.id = $1`,
      [id],
    );

    if (orderPartResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Order part not found' });
    }

    const orderPart = orderPartResult.rows[0];
    if (orderPart.status !== 'reserved') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Only reserved parts can be released' });
    }

    await client.query(
      `UPDATE parts
       SET reserved_quantity = GREATEST(reserved_quantity - $1, 0),
           updated_at = now()
       WHERE id = $2`,
      [orderPart.quantity, orderPart.part_id],
    );

    await client.query('DELETE FROM order_parts WHERE id = $1', [id]);

    await client.query(
      `INSERT INTO stock_movements (part_id, movement_type, quantity, unit_cost, order_id, comment, created_by)
       VALUES ($1, 'release', $2, $3, $4, $5, $6)`,
      [
        orderPart.part_id,
        orderPart.quantity,
        orderPart.unit_cost,
        orderPart.order_id,
        `Released from order ${orderPart.order_number}`,
        req.user.id,
      ],
    );

    await client.query('COMMIT');
    res.json({ message: 'Reservation released successfully' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error releasing reserved part:', error);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
  }
});

export default router;
