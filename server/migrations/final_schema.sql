-- ============================================================
-- FINAL SCHEMA: Веб-дашборд KPI сервисного центра «Сервис всем»
-- Консолидированная схема базы данных service_kpi
-- ============================================================

-- ==================== 1. ПРОФИЛИ (АУТЕНТИФИКАЦИЯ) ====================
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  full_name text,
  phone text,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  password_hash text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_phone ON profiles(phone);

-- ==================== 2. ТЕХНИКИ ====================
CREATE TABLE IF NOT EXISTS technicians (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  specialization text CHECK (specialization IN ('computer', 'household', 'mobile', 'universal')),
  hire_date date DEFAULT CURRENT_DATE,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- ==================== 3. КЛИЕНТЫ (CRM) ====================
CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  phone text NOT NULL,
  email text,
  profile_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  customer_type text NOT NULL DEFAULT 'individual' CHECK (customer_type IN ('individual', 'business', 'vip')),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_customers_full_name ON customers(full_name);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
CREATE INDEX IF NOT EXISTS idx_customers_profile_id ON customers(profile_id);

-- ==================== 4. ЗАКАЗЫ ====================
CREATE TABLE IF NOT EXISTS service_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text UNIQUE NOT NULL,
  customer_id uuid REFERENCES customers(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  device_type text NOT NULL CHECK (device_type IN ('computer', 'laptop', 'household_appliance', 'phone', 'other')),
  device_brand text,
  device_model text,
  issue_description text NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
  priority text DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  assigned_to uuid REFERENCES technicians(id) ON DELETE SET NULL,
  received_date timestamptz DEFAULT now(),
  completed_date timestamptz,
  estimated_cost decimal(10, 2),
  final_cost decimal(10, 2),
  due_date date,
  sla_hours integer,
  sla_status text CHECK (sla_status IN ('on_track', 'at_risk', 'overdue')) DEFAULT 'on_track',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_service_orders_status ON service_orders(status);
CREATE INDEX IF NOT EXISTS idx_service_orders_received_date ON service_orders(received_date);
CREATE INDEX IF NOT EXISTS idx_service_orders_assigned_to ON service_orders(assigned_to);
CREATE INDEX IF NOT EXISTS idx_service_orders_due_date ON service_orders(due_date);
CREATE INDEX IF NOT EXISTS idx_service_orders_sla_status ON service_orders(sla_status);
CREATE INDEX IF NOT EXISTS idx_service_orders_customer_id ON service_orders(customer_id);

-- ==================== 5. KPI МЕТРИКИ ====================
CREATE TABLE IF NOT EXISTS kpi_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_date date NOT NULL UNIQUE,
  total_orders integer DEFAULT 0,
  completed_orders integer DEFAULT 0,
  cancelled_orders integer DEFAULT 0,
  revenue decimal(10, 2) DEFAULT 0,
  avg_completion_time_hours decimal(10, 2),
  customer_satisfaction decimal(3, 2),
  sla_compliance decimal(5, 2),
  avg_rating decimal(3, 2),
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_kpi_metrics_date ON kpi_metrics(metric_date);

-- ==================== 6. ЦЕЛИ KPI ====================
CREATE TABLE IF NOT EXISTS kpi_targets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_key text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  target_value numeric NOT NULL DEFAULT 0,
  unit text NOT NULL DEFAULT '',
  warning_threshold numeric NOT NULL DEFAULT 0.9,
  critical_threshold numeric NOT NULL DEFAULT 0.85,
  inverse boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- ==================== 7. ОТЗЫВЫ КЛИЕНТОВ ====================
CREATE TABLE IF NOT EXISTS customer_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES service_orders(id) ON DELETE CASCADE,
  technician_id uuid REFERENCES technicians(id) ON DELETE SET NULL,
  customer_name text,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_customer_feedback_order_id ON customer_feedback(order_id);
CREATE INDEX IF NOT EXISTS idx_customer_feedback_technician_id ON customer_feedback(technician_id);

-- ==================== 8. ПЛАН ВЫРУЧКИ ====================
CREATE TABLE IF NOT EXISTS revenue_plan (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period_month date NOT NULL,
  planned_revenue numeric(12,2) NOT NULL,
  planned_orders integer NOT NULL,
  created_at timestamptz DEFAULT now(),
  CONSTRAINT revenue_plan_period_unique UNIQUE (period_month)
);

CREATE INDEX IF NOT EXISTS idx_revenue_plan_period_month ON revenue_plan(period_month);

-- ==================== 9. СКЛАД (ЗАПЧАСТИ) ====================
CREATE TABLE IF NOT EXISTS parts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sku text NOT NULL UNIQUE,
  name text NOT NULL,
  category text,
  manufacturer text,
  compatible_devices text,
  unit text NOT NULL DEFAULT 'pcs',
  quantity numeric(12, 2) NOT NULL DEFAULT 0,
  reserved_quantity numeric(12, 2) NOT NULL DEFAULT 0,
  min_quantity numeric(12, 2) NOT NULL DEFAULT 0,
  cost_price numeric(12, 2),
  sell_price numeric(12, 2),
  location text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_parts_category ON parts(category);
CREATE INDEX IF NOT EXISTS idx_parts_sku ON parts(sku);

-- ==================== 10. ДВИЖЕНИЯ СКЛАДА ====================
CREATE TABLE IF NOT EXISTS stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  part_id uuid NOT NULL REFERENCES parts(id) ON DELETE CASCADE,
  movement_type text NOT NULL CHECK (movement_type IN ('incoming', 'outgoing', 'reserve', 'release', 'writeoff', 'adjustment')),
  quantity numeric(12, 2) NOT NULL CHECK (quantity > 0),
  unit_cost numeric(12, 2),
  order_id uuid REFERENCES service_orders(id) ON DELETE SET NULL,
  comment text,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_stock_movements_part_id ON stock_movements(part_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_order_id ON stock_movements(order_id);

-- ==================== 11. ЗАПЧАСТИ В ЗАКАЗАХ ====================
CREATE TABLE IF NOT EXISTS order_parts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES service_orders(id) ON DELETE CASCADE,
  part_id uuid NOT NULL REFERENCES parts(id) ON DELETE RESTRICT,
  quantity numeric(12, 2) NOT NULL CHECK (quantity > 0),
  unit_cost numeric(12, 2),
  total_cost numeric(12, 2),
  status text NOT NULL DEFAULT 'reserved' CHECK (status IN ('reserved', 'used')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_parts_order_id ON order_parts(order_id);
CREATE INDEX IF NOT EXISTS idx_order_parts_part_id ON order_parts(part_id);

-- ==================== 12. АУДИТ ====================
CREATE TABLE IF NOT EXISTS audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  action text NOT NULL,
  changed_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  old_values jsonb,
  new_values jsonb,
  changed_fields text[],
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_log_entity ON audit_log(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON audit_log(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_log_changed_by ON audit_log(changed_by);

-- ==================== 13. УВЕДОМЛЕНИЯ ====================
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  link text,
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at);

-- ==================== 14. ВЛОЖЕНИЯ ЗАКАЗОВ ====================
CREATE TABLE IF NOT EXISTS order_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES service_orders(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  file_path text NOT NULL,
  file_size integer,
  file_type text,
  uploaded_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_attachments_order_id ON order_attachments(order_id);

-- ==================== 15. API КЛЮЧИ ====================
CREATE TABLE IF NOT EXISTS api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(255) NOT NULL,
  key_hash varchar(255) NOT NULL UNIQUE,
  key_prefix varchar(50) NOT NULL,
  created_by uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  last_used timestamptz,
  is_active boolean DEFAULT true,
  expires_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_api_keys_created_by ON api_keys(created_by);
CREATE INDEX IF NOT EXISTS idx_api_keys_key_hash ON api_keys(key_hash);
CREATE INDEX IF NOT EXISTS idx_api_keys_is_active ON api_keys(is_active);

-- ==================== 16. ИНТЕГРАЦИИ ====================
CREATE TABLE IF NOT EXISTS integrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type varchar(50) NOT NULL CHECK (type IN ('1c', 'email', 'webhook', 'google_sheets')),
  name varchar(255) NOT NULL,
  config jsonb NOT NULL DEFAULT '{}',
  is_active boolean DEFAULT true,
  last_sync timestamptz,
  status varchar(50) DEFAULT 'disconnected' CHECK (status IN ('connected', 'disconnected', 'error')),
  created_by uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_integrations_type ON integrations(type);
CREATE INDEX IF NOT EXISTS idx_integrations_is_active ON integrations(is_active);
CREATE INDEX IF NOT EXISTS idx_integrations_status ON integrations(status);

-- ==================== 17. ЛОГИ ИНТЕГРАЦИЙ ====================
CREATE TABLE IF NOT EXISTS integration_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_id uuid REFERENCES integrations(id) ON DELETE CASCADE,
  integration_type varchar(50) NOT NULL,
  status varchar(50) NOT NULL CHECK (status IN ('success', 'error')),
  message text NOT NULL,
  request_data jsonb,
  response_data jsonb,
  error_details text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_integration_logs_integration_id ON integration_logs(integration_id);
CREATE INDEX IF NOT EXISTS idx_integration_logs_type ON integration_logs(integration_type);
CREATE INDEX IF NOT EXISTS idx_integration_logs_status ON integration_logs(status);
CREATE INDEX IF NOT EXISTS idx_integration_logs_created_at ON integration_logs(created_at DESC);

-- ==================== 18. WEBHOOK СОБЫТИЯ ====================
CREATE TABLE IF NOT EXISTS webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  webhook_id uuid NOT NULL REFERENCES integrations(id) ON DELETE CASCADE,
  event_type varchar(100) NOT NULL,
  payload jsonb NOT NULL,
  status varchar(50) DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  response_code integer,
  response_body text,
  error_message text,
  attempts integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  sent_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_webhook_events_webhook_id ON webhook_events(webhook_id);
CREATE INDEX IF NOT EXISTS idx_webhook_events_status ON webhook_events(status);
CREATE INDEX IF NOT EXISTS idx_webhook_events_event_type ON webhook_events(event_type);

-- ==================== 19. СПРАВОЧНИКИ ====================
CREATE TABLE IF NOT EXISTS reference_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  item_label text NOT NULL DEFAULT 'Элемент',
  icon text,
  dependency_group_id uuid REFERENCES reference_groups(id) ON DELETE SET NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_system boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reference_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES reference_groups(id) ON DELETE CASCADE,
  parent_item_id uuid REFERENCES reference_items(id) ON DELETE SET NULL,
  code text NOT NULL,
  name text NOT NULL,
  description text,
  color text,
  icon text,
  sort_order integer NOT NULL DEFAULT 0,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_system boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (group_id, code)
);

CREATE INDEX IF NOT EXISTS idx_reference_items_group_id ON reference_items(group_id);
CREATE INDEX IF NOT EXISTS idx_reference_items_parent_item_id ON reference_items(parent_item_id);

-- ==================== 20. БИЗНЕС-ПРАВИЛА ====================
CREATE TABLE IF NOT EXISTS business_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  name text NOT NULL,
  description text,
  scope_key text,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  sort_order integer NOT NULL DEFAULT 0,
  is_system boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (category, name)
);

CREATE INDEX IF NOT EXISTS idx_business_rules_category ON business_rules(category);

-- ==================== 21. ФУНКЦИЯ ОБНОВЛЕНИЯ updated_at ====================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ==================== 22. ТРИГГЕРЫ ====================
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_service_orders_updated_at ON service_orders;
CREATE TRIGGER update_service_orders_updated_at
  BEFORE UPDATE ON service_orders
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_customers_updated_at ON customers;
CREATE TRIGGER update_customers_updated_at
  BEFORE UPDATE ON customers
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_parts_updated_at ON parts;
CREATE TRIGGER update_parts_updated_at
  BEFORE UPDATE ON parts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_order_parts_updated_at ON order_parts;
CREATE TRIGGER update_order_parts_updated_at
  BEFORE UPDATE ON order_parts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_reference_groups_updated_at ON reference_groups;
CREATE TRIGGER update_reference_groups_updated_at
  BEFORE UPDATE ON reference_groups
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_reference_items_updated_at ON reference_items;
CREATE TRIGGER update_reference_items_updated_at
  BEFORE UPDATE ON reference_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_business_rules_updated_at ON business_rules;
CREATE TRIGGER update_business_rules_updated_at
  BEFORE UPDATE ON business_rules
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ==================== 23. ФУНКЦИЯ АУДИТА ====================
CREATE OR REPLACE FUNCTION create_audit_log(
  p_entity_type text,
  p_entity_id uuid,
  p_action text,
  p_changed_by uuid,
  p_old_values jsonb DEFAULT NULL,
  p_new_values jsonb DEFAULT NULL
)
RETURNS void AS $$
DECLARE
  v_changed_fields text[];
BEGIN
  IF p_old_values IS NOT NULL AND p_new_values IS NOT NULL THEN
    SELECT array_agg(key) INTO v_changed_fields
    FROM jsonb_each(p_new_values)
    WHERE p_old_values->>key IS DISTINCT FROM p_new_values->>key;
  END IF;

  INSERT INTO audit_log (
    entity_type, entity_id, action, changed_by, old_values, new_values, changed_fields
  ) VALUES (
    p_entity_type, p_entity_id, p_action, p_changed_by,
    p_old_values, p_new_values, v_changed_fields
  );
END;
$$ LANGUAGE plpgsql;

-- ==================== 24. НАЧАЛЬНЫЕ ДАННЫЕ ====================

-- 24.1. Цели KPI по умолчанию
INSERT INTO kpi_targets (metric_key, name, description, target_value, unit, warning_threshold, critical_threshold, inverse)
VALUES
  ('sla_compliance', 'Соблюдение SLA', 'Доля заказов, выполненных без критического нарушения SLA.', 90, '%', 0.9, 0.85, false),
  ('avg_completion_hours', 'Среднее время выполнения', 'Среднее время между поступлением и завершением заказа.', 48, 'часы', 0.9, 0.85, true),
  ('avg_rating', 'Средний рейтинг', 'Средняя оценка качества обслуживания по отзывам клиентов.', 4.5, 'балла', 0.9, 0.85, false)
ON CONFLICT (metric_key) DO NOTHING;

-- 24.2. Справочные группы
INSERT INTO reference_groups (code, name, description, item_label, icon, sort_order)
VALUES
  ('device_type', 'Типы устройств', 'Базовые категории устройств для заказов и аналитики.', 'Тип устройства', 'Laptop', 10),
  ('device_brand', 'Бренды устройств', 'Бренды и производители с привязкой к типу устройства.', 'Бренд', 'BadgeInfo', 20),
  ('order_status', 'Статусы заказов', 'Статусы верхнего уровня для жизненного цикла заказа.', 'Статус', 'ListChecks', 30),
  ('order_priority', 'Приоритеты заказов', 'Приоритеты обслуживания и очередности обработки.', 'Приоритет', 'Flag', 40),
  ('repair_stage', 'Этапы ремонта', 'Детальные этапы выполнения работ внутри заказа.', 'Этап', 'Workflow', 50),
  ('inventory_category', 'Категории запчастей', 'Справочник категорий склада и расходников.', 'Категория', 'Package', 60),
  ('writeoff_reason', 'Причины списания', 'Причины складских списаний и потерь.', 'Причина', 'Trash2', 70),
  ('employee_role', 'Роли сотрудников', 'Роли и зоны ответственности сотрудников.', 'Роль', 'UserCog', 80),
  ('notification_template', 'Шаблоны уведомлений', 'Сообщения и сценарии клиентских уведомлений.', 'Шаблон', 'BellRing', 90)
ON CONFLICT (code) DO UPDATE
SET name = EXCLUDED.name, description = EXCLUDED.description,
    item_label = EXCLUDED.item_label, icon = EXCLUDED.icon,
    sort_order = EXCLUDED.sort_order, is_active = true;

-- 24.3. Зависимость брендов от типов устройств
UPDATE reference_groups brand_group
SET dependency_group_id = type_group.id
FROM reference_groups type_group
WHERE brand_group.code = 'device_brand'
  AND type_group.code = 'device_type'
  AND brand_group.dependency_group_id IS DISTINCT FROM type_group.id;

-- 24.4. Элементы справочников
WITH groups AS (SELECT code, id FROM reference_groups)
INSERT INTO reference_items (group_id, code, name, description, color, sort_order, is_system)
SELECT g.id, v.code, v.name, v.description, v.color, v.sort_order, true
FROM groups g
JOIN (VALUES
    ('device_type', 'computer', 'Компьютеры', 'Стационарные компьютеры и системные блоки.', '#2563eb', 10),
    ('device_type', 'laptop', 'Ноутбуки', 'Ноутбуки, ультрабуки и мобильные рабочие станции.', '#0ea5e9', 20),
    ('device_type', 'household_appliance', 'Бытовая техника', 'Стиральные машины, холодильники и мелкая техника.', '#10b981', 30),
    ('device_type', 'phone', 'Телефоны', 'Смартфоны и мобильные устройства.', '#f59e0b', 40),
    ('device_type', 'other', 'Прочее', 'Принтеры, аксессуары и нестандартные устройства.', '#64748b', 50),
    ('order_status', 'pending', 'Ожидает', 'Заказ принят и ожидает начала работ.', '#94a3b8', 10),
    ('order_status', 'in_progress', 'В работе', 'Диагностика или ремонт уже выполняются.', '#0ea5e9', 20),
    ('order_status', 'completed', 'Завершено', 'Работы выполнены и заказ закрыт.', '#10b981', 30),
    ('order_status', 'cancelled', 'Отменено', 'Заказ отменён или закрыт без ремонта.', '#ef4444', 40),
    ('order_priority', 'low', 'Низкий', 'Можно выполнять в стандартном порядке.', '#94a3b8', 10),
    ('order_priority', 'normal', 'Обычный', 'Стандартный приоритет обслуживания.', '#2563eb', 20),
    ('order_priority', 'high', 'Высокий', 'Требует повышенного внимания команды.', '#f59e0b', 30),
    ('order_priority', 'urgent', 'Срочный', 'Максимальный приоритет и быстрый отклик.', '#ef4444', 40),
    ('repair_stage', 'accepted', 'Принят', 'Устройство принято в сервисный центр.', '#94a3b8', 10),
    ('repair_stage', 'diagnostics', 'Диагностика', 'Проводится первичная диагностика.', '#2563eb', 20),
    ('repair_stage', 'approval', 'Согласование', 'Ожидание согласования стоимости или работ.', '#f59e0b', 30),
    ('repair_stage', 'parts_waiting', 'Ожидание запчасти', 'Ремонт ждёт поставку детали.', '#8b5cf6', 40),
    ('repair_stage', 'repair', 'Ремонт', 'Технические работы в процессе.', '#0ea5e9', 50),
    ('repair_stage', 'testing', 'Тестирование', 'Контроль качества после ремонта.', '#10b981', 60),
    ('repair_stage', 'ready_for_pickup', 'Готов к выдаче', 'Заказ завершён и ожидает клиента.', '#22c55e', 70),
    ('inventory_category', 'battery', 'Аккумуляторы', 'Батареи и аккумуляторные модули.', '#f59e0b', 10),
    ('inventory_category', 'display', 'Дисплеи', 'Матрицы, экраны и тач-модули.', '#0ea5e9', 20),
    ('inventory_category', 'keyboard', 'Клавиатуры', 'Клавиатурные модули и шлейфы.', '#2563eb', 30),
    ('inventory_category', 'storage', 'Накопители', 'SSD, HDD и карты памяти.', '#10b981', 40),
    ('inventory_category', 'power', 'Питание', 'Блоки питания, адаптеры и контроллеры.', '#64748b', 50),
    ('inventory_category', 'pump', 'Насосы', 'Запчасти для бытовой техники и насосные узлы.', '#8b5cf6', 60),
    ('writeoff_reason', 'damage', 'Повреждение', 'Запчасть повреждена и не пригодна к использованию.', '#ef4444', 10),
    ('writeoff_reason', 'defect', 'Брак', 'Выявлен производственный брак.', '#dc2626', 20),
    ('writeoff_reason', 'inventory_adjustment', 'Инвентаризация', 'Корректировка по итогам инвентаризации.', '#64748b', 30),
    ('employee_role', 'administrator', 'Администратор', 'Управляет системой и настройками.', '#2563eb', 10),
    ('employee_role', 'manager', 'Менеджер', 'Работает с клиентами и заказами.', '#0ea5e9', 20),
    ('employee_role', 'technician', 'Техник', 'Выполняет диагностику и ремонт.', '#10b981', 30),
    ('employee_role', 'storekeeper', 'Кладовщик', 'Отвечает за склад и движение запчастей.', '#f59e0b', 40),
    ('notification_template', 'ready_for_pickup', 'Готов к выдаче', 'Сообщение клиенту о готовности заказа.', '#22c55e', 10),
    ('notification_template', 'sla_risk', 'Риск по SLA', 'Внутреннее предупреждение о риске просрочки.', '#f59e0b', 20),
    ('notification_template', 'review_request', 'Запрос отзыва', 'Сообщение клиенту после завершения заказа.', '#8b5cf6', 30)
) AS v(group_code, code, name, description, color, sort_order)
ON g.code = v.group_code
ON CONFLICT (group_id, code) DO UPDATE
SET name = EXCLUDED.name, description = EXCLUDED.description,
    color = EXCLUDED.color, sort_order = EXCLUDED.sort_order, is_active = true;

-- 24.5. Бренды устройств (зависимые от типа)
WITH type_group AS (SELECT id FROM reference_groups WHERE code = 'device_type'),
     brand_group AS (SELECT id FROM reference_groups WHERE code = 'device_brand'),
     type_items AS (SELECT code, id FROM reference_items WHERE group_id = (SELECT id FROM type_group))
INSERT INTO reference_items (group_id, parent_item_id, code, name, description, color, sort_order, is_system)
SELECT (SELECT id FROM brand_group), type_items.id,
       v.code, v.name, v.description, v.color, v.sort_order, true
FROM (VALUES
    ('laptop', 'lenovo', 'Lenovo', 'Ноутбуки Lenovo и ThinkPad.', '#2563eb', 10),
    ('laptop', 'asus', 'ASUS', 'Ноутбуки ASUS и VivoBook.', '#0ea5e9', 20),
    ('laptop', 'dell', 'Dell', 'Линейки Inspiron и Latitude.', '#64748b', 30),
    ('computer', 'hp', 'HP', 'Стационарные ПК HP.', '#2563eb', 40),
    ('computer', 'acer', 'Acer', 'Игровые и офисные ПК Acer.', '#0ea5e9', 50),
    ('phone', 'apple', 'Apple', 'iPhone и сопутствующие устройства.', '#111827', 60),
    ('phone', 'samsung_mobile', 'Samsung Mobile', 'Смартфоны Samsung.', '#1d4ed8', 70),
    ('household_appliance', 'samsung_home', 'Samsung Home', 'Бытовая техника Samsung.', '#0284c7', 80),
    ('household_appliance', 'lg', 'LG', 'Бытовая техника LG.', '#dc2626', 90),
    ('other', 'canon', 'Canon', 'Принтеры и периферия Canon.', '#7c3aed', 100)
) AS v(parent_code, code, name, description, color, sort_order)
JOIN type_items ON type_items.code = v.parent_code
ON CONFLICT (group_id, code) DO UPDATE
SET parent_item_id = EXCLUDED.parent_item_id, name = EXCLUDED.name,
    description = EXCLUDED.description, color = EXCLUDED.color,
    sort_order = EXCLUDED.sort_order, is_active = true;

-- 24.6. Бизнес-правила
INSERT INTO business_rules (category, name, description, scope_key, config, sort_order, is_system)
VALUES
  ('sla', 'Стандартные SLA по типам устройств', 'Типовые SLA для первичного расчёта дедлайна заказа.', 'device_type', '{"computer": 48, "laptop": 48, "household_appliance": 72, "phone": 24, "other": 48}'::jsonb, 10, true),
  ('workflow', 'Статусы и этапы по умолчанию', 'Последовательность перехода этапов внутри ремонта.', 'repair_stage', '{"sequence": ["accepted", "diagnostics", "approval", "parts_waiting", "repair", "testing", "ready_for_pickup"]}'::jsonb, 20, true),
  ('notifications', 'Шаблон готовности заказа', 'Текст уведомления клиенту, когда заказ завершён.', 'ready_for_pickup', '{"channel": "sms", "template": "Ваш заказ готов к выдаче. Спасибо, что выбрали наш сервис."}'::jsonb, 30, true),
  ('notifications', 'Шаблон запроса отзыва', 'Сообщение клиенту с просьбой оставить обратную связь.', 'review_request', '{"channel": "telegram", "template": "Спасибо за визит. Оцените, пожалуйста, качество ремонта и обслуживания."}'::jsonb, 40, true)
ON CONFLICT (category, name) DO UPDATE
SET description = EXCLUDED.description, scope_key = EXCLUDED.scope_key,
    config = EXCLUDED.config, sort_order = EXCLUDED.sort_order, is_active = true;

-- ==================== 25. МИГРАЦИЯ СУЩЕСТВУЮЩИХ ДАННЫХ ====================
-- Перенос клиентов из service_orders в customers (если customers пуста)
WITH source_customers AS (
  SELECT DISTINCT ON (
    lower(trim(customer_name)),
    regexp_replace(customer_phone, '\D', '', 'g')
  )
    trim(customer_name) AS full_name,
    trim(customer_phone) AS phone,
    min(created_at) OVER (
      PARTITION BY lower(trim(customer_name)), regexp_replace(customer_phone, '\D', '', 'g')
    ) AS created_at
  FROM service_orders
  WHERE customer_name IS NOT NULL AND trim(customer_name) <> ''
    AND customer_phone IS NOT NULL AND trim(customer_phone) <> ''
)
INSERT INTO customers (full_name, phone, created_at, updated_at)
SELECT source_customers.full_name, source_customers.phone,
       source_customers.created_at, now()
FROM source_customers
WHERE NOT EXISTS (
  SELECT 1 FROM customers c
  WHERE lower(trim(c.full_name)) = lower(trim(source_customers.full_name))
    AND regexp_replace(c.phone, '\D', '', 'g') = regexp_replace(source_customers.phone, '\D', '', 'g')
);

-- Привязка заказов к клиентам
UPDATE service_orders so
SET customer_id = c.id
FROM customers c
WHERE so.customer_id IS NULL
  AND lower(trim(so.customer_name)) = lower(trim(c.full_name))
  AND regexp_replace(so.customer_phone, '\D', '', 'g') = regexp_replace(c.phone, '\D', '', 'g');
