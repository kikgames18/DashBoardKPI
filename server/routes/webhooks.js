import pool from '../db.js';

export async function triggerWebhooksForEvent(eventType, payload) {
  try {
    const webhooksResult = await pool.query(
      `SELECT id, config FROM integrations
       WHERE type = 'webhook' AND is_active = true AND status = 'connected'`,
    );

    webhooksResult.rows.forEach((webhook) => {
      const config =
        typeof webhook.config === 'string' ? JSON.parse(webhook.config) : webhook.config;

      const events = config.events || [];
      if (events.length === 0 || events.includes(eventType)) {
        executeWebhook(webhook.id, eventType, payload).catch((err) => {
          console.error(`Error executing webhook ${webhook.id}:`, err);
        });
      }
    });
  } catch (error) {
    console.error('Error triggering webhooks:', error);
  }
}

export async function executeWebhook(webhookId, eventType, payload) {
  try {
    const result = await pool.query(
      `SELECT * FROM integrations
       WHERE id = $1 AND type = 'webhook' AND is_active = true`,
      [webhookId],
    );

    if (result.rows.length === 0) {
      return { success: false, message: 'Webhook not found or inactive' };
    }

    const webhook = result.rows[0];
    const config = typeof webhook.config === 'string' ? JSON.parse(webhook.config) : webhook.config;

    if (!config.url) {
      return { success: false, message: 'Webhook URL is not configured' };
    }

    const eventResult = await pool.query(
      `INSERT INTO webhook_events (webhook_id, event_type, payload, status)
       VALUES ($1, $2, $3, 'pending')
       RETURNING id`,
      [webhookId, eventType, JSON.stringify(payload)],
    );

    const eventId = eventResult.rows[0].id;

    try {
      const response = await fetch(config.url, {
        method: config.method || 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(config.headers || {}),
        },
        body: JSON.stringify({
          event: eventType,
          timestamp: new Date().toISOString(),
          source: 'service-kpi-dashboard',
          data: payload,
        }),
        signal: AbortSignal.timeout(10000),
      });

      const responseBody = await response.text();

      await pool.query(
        `UPDATE webhook_events
         SET status = $1, response_code = $2, response_body = $3, sent_at = now(), attempts = attempts + 1
         WHERE id = $4`,
        [response.ok ? 'sent' : 'failed', response.status, responseBody, eventId],
      );

      await pool.query(
        `UPDATE integrations
         SET last_sync = now(), status = $1
         WHERE id = $2`,
        [response.ok ? 'connected' : 'error', webhookId],
      );

      await pool.query(
        `INSERT INTO integration_logs (integration_id, integration_type, status, message, request_data, response_data)
         VALUES ($1, 'webhook', $2, $3, $4, $5)`,
        [
          webhookId,
          response.ok ? 'success' : 'error',
          response.ok
            ? `Webhook executed successfully (${response.status})`
            : `Webhook execution failed (${response.status})`,
          JSON.stringify(payload),
          JSON.stringify({ status: response.status, body: responseBody.substring(0, 500) }),
        ],
      );

      return {
        success: response.ok,
        message: response.ok
          ? `Webhook executed successfully (${response.status})`
          : `Webhook execution failed (${response.status})`,
        status: response.status,
      };
    } catch (error) {
      await pool.query(
        `UPDATE webhook_events
         SET status = 'failed', error_message = $1, attempts = attempts + 1
         WHERE id = $2`,
        [error.message, eventId],
      );

      await pool.query(
        `INSERT INTO integration_logs (integration_id, integration_type, status, message, error_details)
         VALUES ($1, 'webhook', 'error', $2, $3)`,
        [webhookId, `Webhook execution error: ${error.message}`, error.message],
      );

      return { success: false, message: `Webhook execution error: ${error.message}` };
    }
  } catch (error) {
    console.error('Error executing webhook:', error);
    return { success: false, message: `Error: ${error.message}` };
  }
}
