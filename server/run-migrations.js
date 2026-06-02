import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'service_kpi',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '123',
});

async function runMigration(filePath, description) {
  try {
    console.log(`\nRunning migration: ${description}`);
    const sql = fs.readFileSync(filePath, 'utf8');
    await pool.query(sql);
    console.log(`OK: ${description}`);
    return true;
  } catch (error) {
    if (
      error.message.includes('already exists') ||
      error.code === '42P07' ||
      error.code === '42710' ||
      error.code === '42701'
    ) {
      console.log(`Skip existing objects: ${error.message}`);
      return true;
    }

    console.error(`Failed migration "${description}": ${error.message}`);
    throw error;
  }
}

async function main() {
  try {
    console.log('Starting database migrations...\n');
    await pool.query('SELECT 1');
    console.log(`Connected to database: ${process.env.DB_NAME || 'service_kpi'}\n`);

    const migrations = [
      {
        path: path.join(__dirname, 'migrations', 'final_schema.sql'),
        description: 'Consolidated final schema (all tables, indexes, triggers, defaults)',
      },
      {
        path: path.join(__dirname, 'migrations', 'add_phone_to_profiles.sql'),
        description: 'Add phone column to profiles (incremental patch)',
      },
      {
        path: path.join(__dirname, 'migrations', 'add_profile_id_to_customers.sql'),
        description: 'Add profile_id to customers table (incremental patch)',
      },
      {
        path: path.join(__dirname, 'migrations', 'consolidate_reviews.sql'),
        description: 'Consolidate customer_reviews into customer_feedback (incremental patch)',
      },
      {
        path: path.join(__dirname, 'migrations', 'add_kpi_targets.sql'),
        description: 'Create kpi_targets table for editable KPI settings',
      },
      {
        path: path.join(__dirname, 'migrations', 'update_kpi_thresholds.sql'),
        description: 'Widen warning/critical gap in kpi_targets thresholds',
      },
      {
        path: path.join(__dirname, 'migrations', 'update_integration_types.sql'),
        description: 'Update integration types — remove sms/telegram, add google_sheets',
      },
    ];

    for (const migration of migrations) {
      if (fs.existsSync(migration.path)) {
        await runMigration(migration.path, migration.description);
      } else {
        console.log(`Missing migration file: ${migration.path}`);
      }
    }

    console.log('\nAll migrations completed successfully.');
    console.log('Default admin: admin@service.ru / admin123');
  } catch (error) {
    console.error('\nCritical migration error:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();
