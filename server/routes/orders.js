import express from 'express';
import pool from '../db.js';
import { upload } from '../middleware/upload.js';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { normalizeText, getCustomerById, upsertCustomer } from './utils.js';
import { triggerWebhooksForEvent } from './webhooks.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

/**
 * @swagger
 * /orders:
 *   get:
 *     summary: Получить список заказов
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Список заказов
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/ServiceOrder'
 *       500:
 *         description: Internal server error
 */
router.get('/', async (req, res) => {
  try {
    let queryStr = `SELECT so.*,
              c.email as customer_email,
              c.customer_type,
              c.notes as customer_notes,
              t.full_name as technician_name,
              t.profile_id as technician_profile_id,
              (SELECT COUNT(*) > 0 FROM customer_feedback cf2 WHERE cf2.order_id = so.id) as has_feedback
       FROM service_orders so 
       LEFT JOIN customers c ON so.customer_id = c.id
       LEFT JOIN technicians t ON so.assigned_to = t.id `;
    const params = [];

    if (req.user.role === 'user') {
      const customerResult = await pool.query(
        'SELECT id FROM customers WHERE profile_id = $1',
        [req.user.id],
      );
      if (customerResult.rows.length > 0) {
        queryStr += `WHERE so.customer_id = $1 `;
        params.push(customerResult.rows[0].id);
      } else {
        queryStr += `WHERE so.customer_phone = $1 `;
        params.push(req.user.phone);
      }
    }

    queryStr += `ORDER BY so.received_date DESC`;

    const result = await pool.query(queryStr, params);
    const orders = result.rows.map((order) => ({
      ...order,
      due_date: order.due_date || null,
      sla_hours: order.sla_hours || null,
      sla_status: order.sla_status || null,
      has_feedback: order.has_feedback === true || order.has_feedback === 't',
    }));
    res.json(orders);
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', async (req, res) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden' });
  }
  let client;
  try {
    const {
      customer_id,
      customer_name,
      customer_phone,
      customer_email,
      customer_type,
      customer_notes,
      device_type,
      device_brand,
      device_model,
      issue_description,
      status,
      priority,
      estimated_cost,
      assigned_to,
      due_date,
      sla_hours,
    } = req.body;

    if (!customer_name || !customer_phone || !device_type || !issue_description) {
      return res
        .status(400)
        .json({
          error: 'Required fields: customer_name, customer_phone, device_type, issue_description',
        });
    }

    let assignedToValue = null;
    if (
      assigned_to &&
      assigned_to !== '' &&
      assigned_to !== 'undefined' &&
      assigned_to !== 'null'
    ) {
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (uuidRegex.test(String(assigned_to))) {
        assignedToValue = String(assigned_to);
      } else {
        assignedToValue = null;
      }
    }

    const today = new Date().toISOString().split('T')[0].replace(/-/g, '');
    const orderNumberResult = await pool.query(
      'SELECT COUNT(*) as count FROM service_orders WHERE order_number LIKE $1',
      [`ORD-${today}-%`],
    );
    let count = parseInt(orderNumberResult.rows[0].count) + 1;
    let orderNumber = `ORD-${today}-${String(count).padStart(4, '0')}`;

    let existingOrder = await pool.query('SELECT id FROM service_orders WHERE order_number = $1', [
      orderNumber,
    ]);
    if (existingOrder.rows.length > 0) {
      const timestamp = Date.now().toString().slice(-6);
      orderNumber = `ORD-${today}-${String(count).padStart(4, '0')}-${timestamp}`;
    }

    const estimatedCostValue = estimated_cost ? parseFloat(estimated_cost) : null;
    const slaHoursValue = sla_hours ? parseInt(sla_hours) : null;

    let dueDateValue = null;
    if (due_date) {
      dueDateValue = new Date(due_date);
    } else if (slaHoursValue && slaHoursValue > 0) {
      dueDateValue = new Date(Date.now() + slaHoursValue * 60 * 60 * 1000);
    }

    client = await pool.connect();
    await client.query('BEGIN');

    const customer = await upsertCustomer(client, {
      customerId: customer_id,
      fullName: customer_name,
      phone: customer_phone,
      email: customer_email,
      customerType: customer_type,
      notes: customer_notes,
    });

    const result = await client.query(
      `INSERT INTO service_orders (
        order_number, customer_id, customer_name, customer_phone, device_type, device_brand,
        device_model, issue_description, status, priority, estimated_cost, assigned_to,
        due_date, sla_hours
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING *`,
      [
        orderNumber,
        customer.id,
        customer.full_name,
        customer.phone,
        device_type,
        device_brand || null,
        device_model || null,
        issue_description,
        status || 'pending',
        priority || 'normal',
        estimatedCostValue,
        assignedToValue,
        dueDateValue,
        slaHoursValue,
      ],
    );

    const newOrder = result.rows[0];

    triggerWebhooksForEvent('order.created', {
      order_id: newOrder.id,
      order_number: newOrder.order_number,
      customer_name: newOrder.customer_name,
      status: newOrder.status,
      priority: newOrder.priority,
      device_type: newOrder.device_type,
    }).catch((err) => console.error('Error triggering webhooks for order.created:', err));

    try {
      if (req.user && req.user.id) {
        await client.query(
          `INSERT INTO audit_log (entity_type, entity_id, action, changed_by, old_values, new_values)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          ['order', newOrder.id, 'create', req.user.id, null, JSON.stringify(newOrder)],
        );
      }
    } catch (auditError) {
      console.error('Error creating audit log:', auditError);
    }

    await client.query('COMMIT');
    client.release();
    client = null;

    // Notifications
    try {
      if (assignedToValue) {
        const techProfile = await pool.query('SELECT profile_id FROM technicians WHERE id = $1', [
          assignedToValue,
        ]);
        if (techProfile.rows.length > 0 && techProfile.rows[0].profile_id) {
          await pool.query(
            `INSERT INTO notifications (user_id, type, title, message, link)
             VALUES ($1, $2, $3, $4, $5)`,
            [
              techProfile.rows[0].profile_id,
              'info',
              'Новый заказ назначен',
              `Вам назначен новый заказ ${orderNumber}`,
              `/orders`,
            ],
          );
        }
      }
      const admins = await pool.query('SELECT id FROM profiles WHERE role = $1', ['admin']);
      for (const admin of admins.rows) {
        await pool.query(
          `INSERT INTO notifications (user_id, type, title, message, link)
           VALUES ($1, $2, $3, $4, $5)`,
          [admin.id, 'info', 'Новый заказ', `Создан новый заказ ${orderNumber}`, `/orders`],
        );
      }
    } catch (notificationError) {
      console.error('Error creating notification:', notificationError);
    }

    res.status(201).json(newOrder);
  } catch (error) {
    if (client) {
      try {
        await client.query('ROLLBACK');
      } catch (e) {}
      client.release();
    }
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', async (req, res) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden' });
  }
  let client;
  try {
    const { id } = req.params;
    const {
      customer_id,
      customer_name,
      customer_phone,
      customer_email,
      customer_type,
      customer_notes,
      device_type,
      device_brand,
      device_model,
      issue_description,
      status,
      priority,
      estimated_cost,
      final_cost,
      assigned_to,
      completed_date,
      due_date,
      sla_hours,
    } = req.body;

    client = await pool.connect();
    await client.query('BEGIN');

    const oldResult = await client.query('SELECT * FROM service_orders WHERE id = $1', [id]);
    if (oldResult.rows.length === 0) {
      await client.query('ROLLBACK');
      client.release();
      client = null;
      return res.status(404).json({ error: 'Order not found' });
    }
    const oldValues = oldResult.rows[0];
    const linkedCustomer = oldValues.customer_id
      ? await getCustomerById(client, oldValues.customer_id)
      : null;

    let dueDateValue = null;
    let slaHoursValue = null;
    let updateDueDate = false;
    let updateSlaHours = false;

    if (sla_hours !== undefined && sla_hours !== null && sla_hours !== '') {
      slaHoursValue = parseInt(sla_hours, 10);
      if (!isNaN(slaHoursValue) && slaHoursValue > 0) {
        updateSlaHours = true;
      } else {
        slaHoursValue = null;
        updateSlaHours = true;
      }
    }

    if (due_date !== undefined && due_date !== null && due_date !== '') {
      const parsedDate = new Date(due_date);
      if (!isNaN(parsedDate.getTime())) {
        dueDateValue = parsedDate;
        updateDueDate = true;
      } else {
        dueDateValue = null;
        updateDueDate = true;
      }
    } else if (slaHoursValue !== null && slaHoursValue > 0) {
      const receivedDate = oldValues.received_date ? new Date(oldValues.received_date) : new Date();
      dueDateValue = new Date(receivedDate.getTime() + slaHoursValue * 60 * 60 * 1000);
      updateDueDate = true;
    }

    const customerPayloadPassed =
      customer_id !== undefined ||
      customer_name !== undefined ||
      customer_phone !== undefined ||
      customer_email !== undefined ||
      customer_type !== undefined ||
      customer_notes !== undefined;

    let customer = linkedCustomer;
    if (customerPayloadPassed) {
      customer = await upsertCustomer(client, {
        customerId: customer_id !== undefined ? customer_id : linkedCustomer?.id,
        fullName:
          customer_name !== undefined
            ? customer_name
            : linkedCustomer?.full_name || oldValues.customer_name,
        phone:
          customer_phone !== undefined
            ? customer_phone
            : linkedCustomer?.phone || oldValues.customer_phone,
        email: customer_email !== undefined ? customer_email : linkedCustomer?.email,
        customerType: customer_type !== undefined ? customer_type : linkedCustomer?.customer_type,
        notes: customer_notes !== undefined ? customer_notes : linkedCustomer?.notes,
      });
    }

    const updateFields = [];
    const updateValues = [];
    let paramIndex = 1;

    if (customerPayloadPassed && customer) {
      updateFields.push(`customer_id = $${paramIndex++}`);
      updateValues.push(customer.id);
      updateFields.push(`customer_name = $${paramIndex++}`);
      updateValues.push(customer.full_name);
      updateFields.push(`customer_phone = $${paramIndex++}`);
      updateValues.push(customer.phone);
    } else {
      if (customer_name !== undefined) {
        updateFields.push(`customer_name = $${paramIndex++}`);
        updateValues.push(customer_name);
      }
      if (customer_phone !== undefined) {
        updateFields.push(`customer_phone = $${paramIndex++}`);
        updateValues.push(customer_phone);
      }
    }
    if (device_type !== undefined) {
      updateFields.push(`device_type = $${paramIndex++}`);
      updateValues.push(device_type);
    }
    if (device_brand !== undefined) {
      updateFields.push(`device_brand = $${paramIndex++}`);
      updateValues.push(device_brand || null);
    }
    if (device_model !== undefined) {
      updateFields.push(`device_model = $${paramIndex++}`);
      updateValues.push(device_model || null);
    }
    if (issue_description !== undefined) {
      updateFields.push(`issue_description = $${paramIndex++}`);
      updateValues.push(issue_description);
    }
    if (status !== undefined) {
      updateFields.push(`status = $${paramIndex++}`);
      updateValues.push(status);
    }
    if (priority !== undefined) {
      updateFields.push(`priority = $${paramIndex++}`);
      updateValues.push(priority);
    }
    if (estimated_cost !== undefined) {
      updateFields.push(`estimated_cost = $${paramIndex++}`);
      updateValues.push(estimated_cost ? parseFloat(estimated_cost) : null);
    }
    if (final_cost !== undefined) {
      updateFields.push(`final_cost = $${paramIndex++}`);
      updateValues.push(final_cost ? parseFloat(final_cost) : null);
    }
    if (assigned_to !== undefined) {
      updateFields.push(`assigned_to = $${paramIndex++}`);
      updateValues.push(assigned_to && assigned_to !== '' ? assigned_to : null);
    }
    if (completed_date !== undefined) {
      updateFields.push(`completed_date = $${paramIndex++}`);
      updateValues.push(completed_date ? new Date(completed_date) : null);
    }
    if (updateDueDate) {
      updateFields.push(`due_date = $${paramIndex++}`);
      updateValues.push(dueDateValue);
    }
    if (updateSlaHours) {
      updateFields.push(`sla_hours = $${paramIndex++}`);
      updateValues.push(slaHoursValue);
    }

    updateFields.push(`updated_at = now()`);
    updateValues.push(id);

    if (updateFields.length === 1) {
      await client.query('ROLLBACK');
      client.release();
      client = null;
      return res.status(400).json({ error: 'No fields to update' });
    }

    const sqlQuery = `UPDATE service_orders SET ${updateFields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
    const result = await client.query(sqlQuery, updateValues);

    if (result.rows.length === 0) {
      await client.query('ROLLBACK');
      client.release();
      client = null;
      return res.status(404).json({ error: 'Order not found' });
    }

    const newValues = result.rows[0];

    let oldTechnicianName = null;
    let newTechnicianName = null;
    if (oldValues.assigned_to) {
      const oldTech = await client.query('SELECT full_name FROM technicians WHERE id = $1', [
        oldValues.assigned_to,
      ]);
      if (oldTech.rows.length > 0) oldTechnicianName = oldTech.rows[0].full_name;
    }
    if (newValues.assigned_to) {
      const newTech = await client.query('SELECT full_name FROM technicians WHERE id = $1', [
        newValues.assigned_to,
      ]);
      if (newTech.rows.length > 0) newTechnicianName = newTech.rows[0].full_name;
    }

    const oldValuesForLog = { ...oldValues, technician_name: oldTechnicianName };
    const newValuesForLog = { ...newValues, technician_name: newTechnicianName };

    try {
      await pool.query(
        `INSERT INTO audit_log (entity_type, entity_id, action, changed_by, old_values, new_values)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          'order',
          id,
          'update',
          req.user.id,
          JSON.stringify(oldValuesForLog),
          JSON.stringify(newValuesForLog),
        ],
      );

      triggerWebhooksForEvent('order.updated', {
        order_id: newValues.id,
        order_number: newValues.order_number,
        customer_name: newValues.customer_name,
        status: newValues.status,
        priority: newValues.priority,
        changes: Object.keys(req.body).filter((key) => req.body[key] !== undefined),
      }).catch((err) => console.error('Error triggering webhooks for order.updated:', err));

      if (status === 'completed' && oldValues.status !== 'completed') {
        triggerWebhooksForEvent('order.completed', {
          order_id: newValues.id,
          order_number: newValues.order_number,
          customer_name: newValues.customer_name,
          final_cost: newValues.final_cost,
          completed_date: newValues.completed_date,
        }).catch((err) => console.error('Error triggering webhooks for order.completed:', err));

        if (newValues.assigned_to) {
          const techProfile = await client.query(
            'SELECT profile_id FROM technicians WHERE id = $1',
            [newValues.assigned_to],
          );
          if (techProfile.rows.length > 0 && techProfile.rows[0].profile_id) {
            await client.query(
              `INSERT INTO notifications (user_id, type, title, message, link)
               VALUES ($1, $2, $3, $4, $5)`,
              [
                techProfile.rows[0].profile_id,
                'success',
                'Заказ завершен',
                `Заказ ${newValues.order_number} успешно завершен`,
                `/orders`,
              ],
            );
          }
        }
      }

      if (assigned_to && oldValues.assigned_to !== assigned_to) {
        const techProfile = await client.query('SELECT profile_id FROM technicians WHERE id = $1', [
          assigned_to,
        ]);
        if (techProfile.rows.length > 0 && techProfile.rows[0].profile_id) {
          await client.query(
            `INSERT INTO notifications (user_id, type, title, message, link)
             VALUES ($1, $2, $3, $4, $5)`,
            [
              techProfile.rows[0].profile_id,
              'info',
              'Новый заказ назначен',
              `Вам назначен заказ ${newValues.order_number}`,
              `/orders`,
            ],
          );
        }
      }
    } catch (auditError) {
      console.error('Error creating audit log or notification:', auditError);
    }

    await client.query('COMMIT');
    client.release();
    client = null;

    triggerWebhooksForEvent('order.updated', {
      order_id: newValues.id,
      order_number: newValues.order_number,
      customer_name: newValues.customer_name,
      status: newValues.status,
      priority: newValues.priority,
      changes: Object.keys(req.body).filter((key) => req.body[key] !== undefined),
    }).catch((err) => console.error('Error triggering webhooks for order.updated:', err));

    res.json(newValues);
  } catch (error) {
    if (client) {
      try {
        await client.query('ROLLBACK');
      } catch (e) {}
      client.release();
    }
    console.error('Error updating order:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', async (req, res) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden' });
  }
  try {
    const { id } = req.params;
    const oldResult = await pool.query('SELECT * FROM service_orders WHERE id = $1', [id]);
    if (oldResult.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    const oldValues = oldResult.rows[0];

    const result = await pool.query('DELETE FROM service_orders WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    try {
      await pool.query(
        `INSERT INTO audit_log (entity_type, entity_id, action, changed_by, old_values, new_values)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        ['order', id, 'delete', req.user.id, JSON.stringify(oldValues), null],
      );
    } catch (auditError) {
      console.error('Error creating audit log:', auditError);
    }

    res.json({ message: 'Order deleted successfully' });
  } catch (error) {
    console.error('Error deleting order:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Attachments
router.get('/:id/attachments', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, file_name, file_size, file_type, created_at, uploaded_by
       FROM order_attachments
       WHERE order_id = $1
       ORDER BY created_at DESC`,
      [req.params.id],
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching attachments:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /orders/{id}/attachments:
 *   post:
 *     summary: Добавить вложение к заказу
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *           format: uuid
 *         required: true
 *         description: ID заказа
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file: { type: string, format: binary }
 *     responses:
 *       201:
 *         description: Вложение добавлено
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Attachment'
 *       404:
 *         description: Заказ не найден
 *       500:
 *         description: Internal server error
 */
router.post('/:id/attachments', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    const result = await pool.query(
      `INSERT INTO order_attachments (order_id, file_name, file_path, file_size, file_type, uploaded_by)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        req.params.id,
        Buffer.from(req.file.originalname, 'latin1').toString('utf8'),
        req.file.filename,
        req.file.size,
        req.file.mimetype,
        req.user.id,
      ],
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error uploading file:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Download / Delete attachment (mounted at root level via data.js)
// We'll export these separately or handle in data.js

// SLA recalculate
router.post('/sla/recalculate', async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const activeOrdersResult = await pool.query(
      `SELECT id, order_number, customer_name, status, due_date, sla_status
       FROM service_orders
       WHERE status IN ('pending', 'in_progress') AND due_date IS NOT NULL`,
    );

    const now = new Date();
    const updates = [];

    for (const order of activeOrdersResult.rows) {
      if (!order.due_date) continue;
      const due = new Date(order.due_date);
      due.setHours(23, 59, 59, 999);
      const diffHours = (due.getTime() - now.getTime()) / (1000 * 60 * 60);
      let newStatus = 'on_track';
      if (diffHours < 0) newStatus = 'overdue';
      else if (diffHours <= 24) newStatus = 'at_risk';

      if (newStatus !== order.sla_status) {
        updates.push({
          id: order.id,
          order_number: order.order_number,
          customer_name: order.customer_name,
          oldStatus: order.sla_status,
          newStatus,
        });
      }
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (const upd of updates) {
        await client.query('UPDATE service_orders SET sla_status = $1 WHERE id = $2', [
          upd.newStatus,
          upd.id,
        ]);
        if (upd.newStatus === 'at_risk' || upd.newStatus === 'overdue') {
          const type = upd.newStatus === 'overdue' ? 'danger' : 'warning';
          const title =
            upd.newStatus === 'overdue' ? 'Просроченный заказ по SLA' : 'Заказ под риском по SLA';
          const message =
            upd.newStatus === 'overdue'
              ? `Заказ ${upd.order_number} просрочен по сроку выполнения`
              : `Срок выполнения заказа ${upd.order_number} истекает менее чем через 24 часа`;
          const admins = await client.query('SELECT id FROM profiles WHERE role = $1', ['admin']);
          for (const admin of admins.rows) {
            await client.query(
              `INSERT INTO notifications (user_id, type, title, message, link) VALUES ($1, $2, $3, $4, $5)`,
              [admin.id, type, title, message, '/orders'],
            );
          }
        }
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    res.json({ message: 'SLA statuses recalculated', updated: updates.length });
  } catch (error) {
    console.error('Error recalculating SLA statuses:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Feedback for order
router.get('/:id/feedback', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT cf.*, t.full_name as technician_name
       FROM customer_feedback cf
       LEFT JOIN technicians t ON cf.technician_id = t.id
       WHERE cf.order_id = $1
       ORDER BY cf.created_at DESC`,
      [req.params.id],
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching order feedback:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:id/feedback', async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const ratingNum = Number(rating);
    if (!rating || isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ error: 'Rating must be a number between 1 and 5' });
    }

    const orderResult = await pool.query(
      'SELECT id, assigned_to, status, customer_phone, customer_id, customer_name FROM service_orders WHERE id = $1',
      [req.params.id],
    );
    if (orderResult.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    const order = orderResult.rows[0];
    if (order.status !== 'completed') {
      return res.status(400).json({ error: 'Feedback can only be added for completed orders' });
    }

    if (req.user.role !== 'admin') {
      const orderPhone = (order.customer_phone || '').replace(/\D/g, '');
      const userPhone = (req.user.phone || '').replace(/\D/g, '');
      const phoneMatch = orderPhone && userPhone && orderPhone === userPhone;

      const customerResult = await pool.query(
        'SELECT id FROM customers WHERE profile_id = $1',
        [req.user.id],
      );
      const customerLinked = customerResult.rows.length > 0
        && customerResult.rows[0].id === order.customer_id;

      if (!phoneMatch && !customerLinked) {
        return res.status(403).json({ error: 'You can only leave feedback on your own orders' });
      }
    }

    const technicianId = order.assigned_to || null;
    const result = await pool.query(
      `INSERT INTO customer_feedback (order_id, technician_id, customer_name, rating, comment)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [order.id, technicianId, order.customer_name, ratingNum, comment || null],
    );

    try {
      await pool.query(
        `INSERT INTO audit_log (entity_type, entity_id, action, changed_by, old_values, new_values)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          'feedback',
          result.rows[0].id,
          'create',
          req.user.id,
          null,
          JSON.stringify({
            order_id: order.id,
            technician_id: technicianId,
            rating: ratingNum,
            comment: comment || null,
          }),
        ],
      );
    } catch (auditError) {
      console.error('Error creating audit log for feedback:', auditError);
    }

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating feedback:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
