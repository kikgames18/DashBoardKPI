import express from 'express';
import pool from '../db.js';
import { executeWebhook, triggerWebhooksForEvent } from './webhooks.js';

const router = express.Router();

// ===== API Keys =====
router.get('/api-keys', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, key_prefix, created_at, last_used, is_active, expires_at
       FROM api_keys
       WHERE created_by = $1
       ORDER BY created_at DESC`,
      [req.user.id],
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching API keys:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/api-keys', async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Name is required' });
    }

    const prefix = 'sk_live_';
    const randomPart = Array.from({ length: 48 }, () => Math.random().toString(36).charAt(2)).join(
      '',
    );
    const fullKey = prefix + randomPart;

    const crypto = await import('crypto');
    const keyHash = crypto.createHash('sha256').update(fullKey).digest('hex');

    const result = await pool.query(
      `INSERT INTO api_keys (name, key_hash, key_prefix, created_by)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, key_prefix, created_at, last_used, is_active`,
      [name.trim(), keyHash, prefix, req.user.id],
    );

    res.status(201).json({ ...result.rows[0], key: fullKey });
  } catch (error) {
    console.error('Error creating API key:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/api-keys/:id', async (req, res) => {
  try {
    const result = await pool.query(
      `DELETE FROM api_keys WHERE id = $1 AND created_by = $2 RETURNING id`,
      [req.params.id, req.user.id],
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'API key not found' });
    }
    res.json({ message: 'API key deleted successfully' });
  } catch (error) {
    console.error('Error deleting API key:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.patch('/api-keys/:id/toggle', async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE api_keys SET is_active = NOT is_active WHERE id = $1 AND created_by = $2 RETURNING id, is_active`,
      [req.params.id, req.user.id],
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'API key not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error toggling API key:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /integrations:
 *   get:
 *     summary: Получить список интеграций
 *     tags: [Integrations]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Список интеграций
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Integration'
 *       500:
 *         description: Internal server error
 */
router.get('/integrations', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, type, name, config, is_active, last_sync, status, created_at, updated_at
       FROM integrations
       WHERE created_by = $1
       ORDER BY created_at DESC`,
      [req.user.id],
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching integrations:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/integrations', async (req, res) => {
  try {
    const { type, name, config } = req.body;
    if (!type || !name || !config) {
      return res.status(400).json({ error: 'Type, name, and config are required' });
    }

    const validTypes = ['1c', 'email', 'webhook', 'google_sheets'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({ error: 'Invalid integration type' });
    }

    const result = await pool.query(
      `INSERT INTO integrations (type, name, config, created_by, status)
       VALUES ($1, $2, $3, $4, 'disconnected')
       RETURNING *`,
      [type, name, JSON.stringify(config), req.user.id],
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating integration:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/integrations/:id', async (req, res) => {
  try {
    const { name, config, is_active, status } = req.body;
    const updates = [];
    const values = [];
    let paramCount = 1;

    if (name !== undefined) {
      updates.push(`name = $${paramCount++}`);
      values.push(name);
    }
    if (config !== undefined) {
      updates.push(`config = $${paramCount++}`);
      values.push(JSON.stringify(config));
    }
    if (is_active !== undefined) {
      updates.push(`is_active = $${paramCount++}`);
      values.push(is_active);
    }
    if (status !== undefined) {
      updates.push(`status = $${paramCount++}`);
      values.push(status);
    }

    updates.push(`updated_at = now()`);
    values.push(req.params.id, req.user.id);

    const result = await pool.query(
      `UPDATE integrations SET ${updates.join(', ')} WHERE id = $${paramCount} AND created_by = $${paramCount + 1} RETURNING *`,
      values,
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Integration not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating integration:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/integrations/:id', async (req, res) => {
  try {
    const result = await pool.query(
      `DELETE FROM integrations WHERE id = $1 AND created_by = $2 RETURNING id`,
      [req.params.id, req.user.id],
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Integration not found' });
    }
    res.json({ message: 'Integration deleted successfully' });
  } catch (error) {
    console.error('Error deleting integration:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/integrations/:id/test', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM integrations WHERE id = $1 AND created_by = $2`,
      [req.params.id, req.user.id],
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Integration not found' });
    }

    const integration = result.rows[0];
    let testResult = { success: false, message: '' };

    switch (integration.type) {
      case 'webhook':
        testResult = await testWebhook(integration);
        break;
      case 'email':
        testResult = await testEmail(integration);
        break;
      case 'google_sheets':
        testResult = await testGoogleSheets(integration);
        break;
      default:
        testResult = { success: false, message: 'Test not implemented for this integration type' };
    }

    await pool.query(`UPDATE integrations SET status = $1, last_sync = now() WHERE id = $2`, [
      testResult.success ? 'connected' : 'error',
      integration.id,
    ]);

    await pool.query(
      `INSERT INTO integration_logs (integration_id, integration_type, status, message)
       VALUES ($1, $2, $3, $4)`,
      [
        integration.id,
        integration.type,
        testResult.success ? 'success' : 'error',
        testResult.message,
      ],
    );

    res.json(testResult);
  } catch (error) {
    console.error('Error testing integration:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

async function testWebhook(integration) {
  try {
    const config =
      typeof integration.config === 'string' ? JSON.parse(integration.config) : integration.config;

    if (!config.url) {
      return { success: false, message: 'Webhook URL is not configured' };
    }

    const response = await fetch(config.url, {
      method: config.method || 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(config.headers || {}),
      },
      body: JSON.stringify({
        event: 'test',
        timestamp: new Date().toISOString(),
        source: 'service-kpi-dashboard',
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (response.ok) {
      return { success: true, message: `Webhook test successful (${response.status})` };
    } else {
      return { success: false, message: `Webhook test failed (${response.status})` };
    }
  } catch (error) {
    return { success: false, message: `Webhook test error: ${error.message}` };
  }
}

async function testEmail(integration) {
  return { success: false, message: 'Email test not yet implemented' };
}

async function testGoogleSheets(integration) {
  const config =
    typeof integration.config === 'string' ? JSON.parse(integration.config) : integration.config;

  if (!config.field_mapping || Object.keys(config.field_mapping).length === 0) {
    return { success: false, message: 'Не настроено сопоставление полей (field_mapping).' };
  }

  const webhookUrl = `${process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 3001}`}/api/data/integrations/${integration.id}/google-sheets-webhook`;

  return {
    success: true,
    message: `Webhook URL: ${webhookUrl}\nСопоставление полей: ${JSON.stringify(config.field_mapping)}`,
  };
}

// ===== Integration Logs =====
router.get('/integration-logs', async (req, res) => {
  try {
    const { integration_id, limit = 100 } = req.query;
    let query = `
      SELECT il.*, i.name as integration_name
      FROM integration_logs il
      LEFT JOIN integrations i ON il.integration_id = i.id
      WHERE i.created_by = $1
    `;
    const params = [req.user.id];

    if (integration_id) {
      query += ` AND il.integration_id = $${params.length + 1}`;
      params.push(integration_id);
    }

    query += ` ORDER BY il.created_at DESC LIMIT $${params.length + 1}`;
    params.push(parseInt(limit));

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching integration logs:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ===== Webhook Routes =====
router.post('/webhooks/:id/trigger', async (req, res) => {
  try {
    const { event_type, payload } = req.body;
    const result = await pool.query(
      `SELECT * FROM integrations WHERE id = $1 AND created_by = $2 AND type = 'webhook'`,
      [req.params.id, req.user.id],
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Webhook not found' });
    }
    const webhookResult = await executeWebhook(
      req.params.id,
      event_type || 'manual_trigger',
      payload || { test: true },
    );
    res.json(webhookResult);
  } catch (error) {
    console.error('Error triggering webhook:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

router.get('/webhooks/:id/events', async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    const result = await pool.query(
      `SELECT we.*
       FROM webhook_events we
       JOIN integrations i ON we.webhook_id = i.id
       WHERE we.webhook_id = $1 AND i.created_by = $2
       ORDER BY we.created_at DESC
       LIMIT $3`,
      [req.params.id, req.user.id, parseInt(limit)],
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching webhook events:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ===== Google Sheets Webhook =====
router.post('/integrations/:id/google-sheets-webhook', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM integrations WHERE id = $1 AND type = 'google_sheets' AND is_active = true`,
      [req.params.id],
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Google Sheets integration not found or inactive' });
    }

    const integration = result.rows[0];
    const config =
      typeof integration.config === 'string' ? JSON.parse(integration.config) : integration.config;
    const mapping = config.field_mapping || {};
    const defaults = config.default_values || {};
    const data = req.body;

    const customerName = data[mapping.customer_name] || 'Из Google Sheets';
    const customerPhone = data[mapping.customer_phone] || '';

    let customerId = null;
    if (customerPhone) {
      const existing = await pool.query(
        'SELECT id FROM customers WHERE phone = $1 LIMIT 1',
        [customerPhone],
      );
      if (existing.rows.length > 0) {
        customerId = existing.rows[0].id;
      } else {
        const newCustomer = await pool.query(
          'INSERT INTO customers (full_name, phone) VALUES ($1, $2) RETURNING id',
          [customerName, customerPhone],
        );
        customerId = newCustomer.rows[0].id;
      }
    }

    const orderResult = await pool.query(
      `INSERT INTO service_orders
       (customer_id, customer_name, customer_phone, device_type, device_brand, device_model,
        issue_description, status, priority, estimated_cost)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, order_number`,
      [
        customerId,
        customerName,
        customerPhone,
        data[mapping.device_type] || defaults.device_type || 'other',
        data[mapping.device_brand] || defaults.device_brand || '',
        data[mapping.device_model] || defaults.device_model || '',
        data[mapping.issue_description] || 'Заявка из Google Sheets',
        defaults.status || 'pending',
        defaults.priority || 'normal',
        defaults.estimated_cost ? Number(defaults.estimated_cost) : null,
      ],
    );

    await pool.query(
      `INSERT INTO integration_logs (integration_id, integration_type, status, message, request_data)
       VALUES ($1, 'google_sheets', 'success', $2, $3)`,
      [
        integration.id,
        `Заказ ${orderResult.rows[0].order_number} создан из Google Sheets`,
        JSON.stringify(data),
      ],
    );

    await pool.query(
      'UPDATE integrations SET last_sync = now(), status = $1 WHERE id = $2',
      ['connected', integration.id],
    );

    res.status(201).json({
      success: true,
      order_id: orderResult.rows[0].id,
      order_number: orderResult.rows[0].order_number,
    });
  } catch (error) {
    console.error('Error processing Google Sheets webhook:', error);

    await pool.query(
      `INSERT INTO integration_logs (integration_id, integration_type, status, message, error_details)
       VALUES ($1, 'google_sheets', 'error', $2, $3)`,
      [req.params.id, 'Ошибка обработки Google Sheets', error.message],
    );

    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
