import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pino from 'pino';
import dotenv from 'dotenv';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import path from 'path';
import authRoutes from './routes/auth.js';
import dataRoutes from './routes/data.js';
import { checkKpiThresholdsAndNotify } from './routes/kpi.js';
import pool from './db.js';
import { hashPassword } from './auth.js';
import { swaggerSpec, swaggerUi } from './swagger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport:
    process.env.NODE_ENV !== 'production'
      ? { target: 'pino-pretty', options: { colorize: true } }
      : undefined,
});

const app = express();
const PORT = process.env.PORT || 3001;

// Security
app.use(helmet());
app.use(cors());

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    logger.error({ err: error }, 'Health check failed');
    res.status(500).json({ status: 'error', database: 'disconnected', error: error.message });
  }
});

// Swagger Docs
app.get('/api/docs/swagger.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/data', dataRoutes);

// Initialize database with test user if needed
async function initializeDatabase() {
  try {
    // Check if admin user exists
    const adminCheck = await pool.query("SELECT id FROM profiles WHERE email = 'admin@service.ru'");

    if (adminCheck.rows.length === 0) {
      logger.info('Creating test admin user...');
      const userIdResult = await pool.query('SELECT gen_random_uuid() as id');
      const userId = userIdResult.rows[0].id;
      const passwordHash = await hashPassword('admin123');

      await pool.query(
        `INSERT INTO profiles (id, email, full_name, role, password_hash) 
         VALUES ($1, $2, $3, $4, $5)`,
        [userId, 'admin@service.ru', 'Администратор', 'admin', passwordHash],
      );
      logger.info('Test admin user created: admin@service.ru / admin123');
    } else {
      const needPwd = await pool.query(
        `SELECT id FROM profiles WHERE email = 'admin@service.ru' AND (password_hash IS NULL OR password_hash = '')`,
      );
      if (needPwd.rows.length > 0) {
        const passwordHash = await hashPassword('admin123');
        await pool.query('UPDATE profiles SET password_hash = $1 WHERE id = $2', [
          passwordHash,
          needPwd.rows[0].id,
        ]);
        logger.info('У администратора не было пароля — установлен admin123');
      }
      logger.info('Test admin user already exists: admin@service.ru / admin123');
    }

    // Auto-seed demo data if tables are empty
    const ordersCheck = await pool.query('SELECT COUNT(*) FROM service_orders');
    if (parseInt(ordersCheck.rows[0].count) === 0) {
      logger.info('Database is empty. Running seed-data.js...');
      const seedPath = path.join(__dirname, 'seed-data.js');
      const seedProcess = spawn('node', [seedPath], {
        cwd: __dirname,
        stdio: ['ignore', 'inherit', 'inherit'],
      });
      await new Promise((resolve) => seedProcess.on('close', resolve));
      logger.info('Demo data seeded successfully.');
    }
  } catch (error) {
    logger.error({ err: error }, 'Database initialization error');
    logger.error('Make sure the database is set up correctly and migrations are applied.');
  }
}

// Auto-collect KPI metrics
async function collectKpiMetrics() {
  try {
    const today = new Date().toISOString().slice(0, 10);

    const completedResult = await pool.query(
      `SELECT COUNT(*)::int as count,
              COALESCE(SUM(COALESCE(final_cost, estimated_cost, 0)), 0) as revenue
       FROM service_orders WHERE status = 'completed'`,
    );
    const completedCount = completedResult.rows[0].count;
    const revenue = Number(completedResult.rows[0].revenue);

    const slaResult = await pool.query(
      `SELECT COUNT(*)::int as total,
              COUNT(*) FILTER (WHERE sla_status != 'overdue')::int as compliant
       FROM service_orders WHERE sla_status IS NOT NULL`,
    );
    const slaTotal = slaResult.rows[0].total;
    const slaCompliance = slaTotal > 0 ? (slaResult.rows[0].compliant / slaTotal) * 100 : 100;

    const timeResult = await pool.query(
      `SELECT COALESCE(AVG(EXTRACT(EPOCH FROM (completed_date - received_date)) / 3600), 0) as avg_hours
       FROM service_orders WHERE status = 'completed' AND completed_date IS NOT NULL`,
    );
    const avgCompletionHours = Number(timeResult.rows[0].avg_hours);

    const ratingResult = await pool.query(
      `SELECT COALESCE(AVG(rating), 0) as avg_rating FROM customer_feedback`,
    );
    const avgRating = Number(ratingResult.rows[0].avg_rating);

    await pool.query(
      `INSERT INTO kpi_metrics (metric_date, revenue, completed_orders, sla_compliance, avg_completion_time_hours, avg_rating)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (metric_date) DO UPDATE SET
         revenue = EXCLUDED.revenue,
         completed_orders = EXCLUDED.completed_orders,
         sla_compliance = EXCLUDED.sla_compliance,
         avg_completion_time_hours = EXCLUDED.avg_completion_time_hours,
         avg_rating = EXCLUDED.avg_rating`,
      [today, revenue, completedCount, slaCompliance, avgCompletionHours, avgRating],
    );

    await checkKpiThresholdsAndNotify(pool);
    logger.info({ revenue, completedCount, slaCompliance: Math.round(slaCompliance) }, 'KPI metrics collected');
  } catch (error) {
    logger.error({ err: error }, 'Failed to collect KPI metrics');
  }
}

// Start server
const server = app.listen(PORT, async () => {
  logger.info(`Server running on http://localhost:${PORT}`);
  await initializeDatabase();
  await collectKpiMetrics();
  setInterval(collectKpiMetrics, 24 * 60 * 60 * 1000);
});

// Graceful shutdown
function gracefulShutdown(signal) {
  logger.info(`${signal} received. Shutting down gracefully...`);
  server.close(async () => {
    try {
      await pool.end();
      logger.info('Database pool closed');
    } catch (err) {
      logger.error({ err }, 'Error closing database pool');
    }
    process.exit(0);
  });
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Global error handler
app.use((err, req, res, next) => {
  logger.error({ err, req: { method: req.method, url: req.url } }, 'Unhandled error');
  res.status(500).json({ error: 'Internal server error' });
});
