-- Migration: Add KPI targets table for editable KPI settings

CREATE TABLE IF NOT EXISTS kpi_targets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_key text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  target_value numeric NOT NULL DEFAULT 0,
  unit text NOT NULL DEFAULT '',
  warning_threshold numeric NOT NULL DEFAULT 0.9,
  critical_threshold numeric NOT NULL DEFAULT 0.55,
  inverse boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Insert default values from KPI_DEFINITIONS
INSERT INTO kpi_targets (metric_key, name, description, target_value, unit, warning_threshold, critical_threshold, inverse)
VALUES
  ('revenue', 'Выручка', 'Сумма фактической выручки по завершённым заказам за выбранный период.', 300000, '₽', 0.9, 0.55, false),
  ('completed_orders', 'Завершённые заказы', 'Количество заказов, завершённых за выбранный период.', 60, 'заказов', 0.9, 0.55, false),
  ('sla_compliance', 'Соблюдение SLA', 'Доля заказов, выполненных без критического нарушения SLA.', 90, '%', 0.9, 0.55, false),
  ('avg_completion_hours', 'Среднее время выполнения', 'Среднее время между поступлением и завершением заказа.', 48, 'часы', 1.1, 1.45, true),
  ('avg_rating', 'Средний рейтинг', 'Средняя оценка качества обслуживания по отзывам клиентов.', 4.5, 'балла', 0.9, 0.55, false),
  ('technician_utilization', 'Загрузка персонала', 'Максимальное количество активных заявок на одного мастера.', 5, 'заказов', 0.55, 0.9, true)
ON CONFLICT (metric_key) DO NOTHING;
