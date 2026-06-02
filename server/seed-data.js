import pg from 'pg';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'service_kpi',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '123',
});

async function ensureAdminUser() {
  const existing = await pool.query("SELECT id FROM profiles WHERE email = 'admin@service.ru'");
  if (existing.rows.length > 0) {
    console.log('Admin user already exists');
    return;
  }

  const userIdResult = await pool.query('SELECT gen_random_uuid() as id');
  const userId = userIdResult.rows[0].id;
  const passwordHash = await bcrypt.hash('admin123', 10);

  await pool.query(
    `INSERT INTO profiles (id, email, full_name, role, password_hash)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, 'admin@service.ru', 'Администратор', 'admin', passwordHash],
  );
  console.log('Created admin user: admin@service.ru / admin123');
}

const technicianTemplates = [
  { full_name: 'Иванов Иван', specialization: 'computer', hire_offset_days: 420 },
  { full_name: 'Петров Пётр', specialization: 'household', hire_offset_days: 380 },
  { full_name: 'Сидоров Сидор', specialization: 'mobile', hire_offset_days: 340 },
  { full_name: 'Кузнецов Алексей', specialization: 'universal', hire_offset_days: 300 },
  { full_name: 'Смирнов Дмитрий', specialization: 'computer', hire_offset_days: 260 },
  { full_name: 'Волков Сергей', specialization: 'household', hire_offset_days: 220 },
  { full_name: 'Морозов Николай', specialization: 'mobile', hire_offset_days: 180 },
  { full_name: 'Лебедев Максим', specialization: 'universal', hire_offset_days: 140 },
];

const customerTemplates = [
  { customer_name: 'Волкова Анна', customer_phone: '+7 (999) 111-11-11' },
  { customer_name: 'Соколов Михаил', customer_phone: '+7 (999) 222-22-22' },
  { customer_name: 'Новикова Елена', customer_phone: '+7 (999) 333-33-33' },
  { customer_name: 'Лебедев Дмитрий', customer_phone: '+7 (999) 444-44-44' },
  { customer_name: 'Морозова Ольга', customer_phone: '+7 (999) 555-55-55' },
  { customer_name: 'Антонов Сергей', customer_phone: '+7 (999) 666-66-66' },
  { customer_name: 'Фёдорова Наталья', customer_phone: '+7 (999) 777-77-77' },
  { customer_name: 'Егоров Кирилл', customer_phone: '+7 (999) 888-88-88' },
  { customer_name: 'Павлова Ирина', customer_phone: '+7 (999) 101-01-01' },
  { customer_name: 'Козлов Роман', customer_phone: '+7 (999) 202-02-02' },
];

const deviceTemplates = [
  {
    device_type: 'laptop',
    device_brand: 'Lenovo',
    device_model: 'ThinkPad X1',
    issue_description: 'Не включается после скачка напряжения в сети',
  },
  {
    device_type: 'computer',
    device_brand: 'HP',
    device_model: 'Pavilion',
    issue_description: 'Перегревается процессор, требуется замена термопасты',
  },
  {
    device_type: 'household_appliance',
    device_brand: 'Samsung',
    device_model: 'WW80J52E0HW',
    issue_description: 'Стиральная машина не отжимает, ошибка E4',
  },
  {
    device_type: 'phone',
    device_brand: 'Apple',
    device_model: 'iPhone 12',
    issue_description: 'Разбит экран и слабо держит батарея',
  },
  {
    device_type: 'laptop',
    device_brand: 'ASUS',
    device_model: 'VivoBook 15',
    issue_description: 'Клавиши клавиатуры срабатывают через раз',
  },
  {
    device_type: 'computer',
    device_brand: 'Acer',
    device_model: 'Nitro 50',
    issue_description: 'Синий экран под нагрузкой и самопроизвольные перезагрузки',
  },
  {
    device_type: 'phone',
    device_brand: 'Samsung',
    device_model: 'Galaxy S22',
    issue_description: 'Разъём зарядки разболтан, заряжается только под определённым углом',
  },
  {
    device_type: 'household_appliance',
    device_brand: 'LG',
    device_model: 'DoorCooling+',
    issue_description: 'Холодильник перестал морозить в верхней камере',
  },
  {
    device_type: 'other',
    device_brand: 'Canon',
    device_model: 'PIXMA G3411',
    issue_description: 'Принтер зажевывает бумагу и оставляет полосы на печати',
  },
  {
    device_type: 'laptop',
    device_brand: 'Dell',
    device_model: 'Inspiron 14',
    issue_description: 'Система сильно тормозит, требуется диагностика SSD',
  },
];

const partTemplates = [
  {
    sku: 'BAT-IPH12',
    name: 'Аккумулятор iPhone 12',
    category: 'battery',
    manufacturer: 'Apple Compatible',
    compatible_devices: 'iPhone 12',
    quantity: 12,
    reserved_quantity: 2,
    min_quantity: 4,
    cost_price: 1800,
    sell_price: 3200,
    location: 'A-01-03',
  },
  {
    sku: 'DSP-IPH12',
    name: 'Дисплей iPhone 12 OLED',
    category: 'display',
    manufacturer: 'OEM',
    compatible_devices: 'iPhone 12',
    quantity: 2,
    reserved_quantity: 0,
    min_quantity: 2,
    cost_price: 6200,
    sell_price: 8900,
    location: 'A-02-01',
  },
  {
    sku: 'KB-ASUS-15',
    name: 'Клавиатура ASUS VivoBook 15',
    category: 'keyboard',
    manufacturer: 'ASUS',
    compatible_devices: 'ASUS VivoBook 15',
    quantity: 0,
    reserved_quantity: 0,
    min_quantity: 2,
    cost_price: 2100,
    sell_price: 3900,
    location: 'B-01-02',
  },
  {
    sku: 'PSU-ATX-650',
    name: 'Блок питания ATX 650W',
    category: 'power',
    manufacturer: 'DeepCool',
    compatible_devices: 'Desktop PC',
    quantity: 5,
    reserved_quantity: 0,
    min_quantity: 2,
    cost_price: 3400,
    sell_price: 5200,
    location: 'C-03-01',
  },
  {
    sku: 'PUMP-WM-SAM',
    name: 'Сливной насос Samsung',
    category: 'pump',
    manufacturer: 'Samsung',
    compatible_devices: 'Samsung WW series',
    quantity: 2,
    reserved_quantity: 0,
    min_quantity: 2,
    cost_price: 1500,
    sell_price: 2900,
    location: 'D-02-04',
  },
  {
    sku: 'SSD-1TB-NVME',
    name: 'SSD NVMe 1TB',
    category: 'storage',
    manufacturer: 'Kingston',
    compatible_devices: 'Laptop / PC',
    quantity: 9,
    reserved_quantity: 0,
    min_quantity: 3,
    cost_price: 4200,
    sell_price: 6100,
    location: 'C-01-01',
  },
  {
    sku: 'FAN-NB-120',
    name: 'Вентилятор ноутбука 120мм',
    category: 'fan',
    manufacturer: 'Noctua',
    compatible_devices: 'Universal notebook',
    quantity: 4,
    reserved_quantity: 1,
    min_quantity: 3,
    cost_price: 1100,
    sell_price: 2100,
    location: 'B-03-02',
  },
  {
    sku: 'THERMAL-GR',
    name: 'Термопаста Arctic MX-4',
    category: 'consumable',
    manufacturer: 'Arctic',
    compatible_devices: 'Universal',
    quantity: 48,
    reserved_quantity: 2,
    min_quantity: 10,
    cost_price: 350,
    sell_price: 790,
    location: 'E-01-01',
  },
  {
    sku: 'BAT-SAM-S22',
    name: 'Аккумулятор Samsung Galaxy S22',
    category: 'battery',
    manufacturer: 'Samsung',
    compatible_devices: 'Galaxy S22',
    quantity: 0,
    reserved_quantity: 0,
    min_quantity: 3,
    cost_price: 1600,
    sell_price: 3100,
    location: 'A-01-05',
  },
  {
    sku: 'CHG-USB-C',
    name: 'Зарядное устройство USB-C 65W',
    category: 'charger',
    manufacturer: 'UGREEN',
    compatible_devices: 'Universal',
    quantity: 20,
    reserved_quantity: 5,
    min_quantity: 5,
    cost_price: 800,
    sell_price: 1490,
    location: 'F-02-01',
  },
];

const feedbackComments = {
  5: [
    'Быстро починили, всё работает отлично.',
    'Очень доволен сервисом и общением с мастером.',
    'Мастер всё понятно объяснил и устранил проблему быстро.',
  ],
  4: [
    'Хороший результат, хотя ремонт занял чуть больше времени, чем ожидалось.',
    'В целом доволен, обращусь ещё при необходимости.',
    'Поломку устранили, общение было вежливым и понятным.',
  ],
  3: [
    'Проблему решили, но статусы обновляли нерегулярно.',
    'Средний уровень, результат приемлемый, но могли бы быстрее.',
  ],
  2: [
    'Делали дольше обещанного, пришлось несколько раз звонить самому.',
    'Качество ремонта так себе — через неделю проблема вернулась.',
  ],
  1: [
    'Ужасный сервис, сломали ещё и кнопку включения.',
    'Не советую, потратил кучу времени и нервов.',
  ],
};

function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function formatDateOnly(date) {
  return date.toISOString().split('T')[0];
}

function orderNumberFromDate(date, index) {
  return `ORD-${formatDateOnly(date).replace(/-/g, '')}-${String(index).padStart(4, '0')}`;
}

async function tableExists(tableName) {
  const result = await pool.query(
    `SELECT EXISTS (
      SELECT 1
      FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = $1
    ) AS exists`,
    [tableName],
  );
  return result.rows[0].exists;
}

async function ensureTechnicians(targetCount = 8) {
  const existing = await pool.query(
    'SELECT id, full_name FROM technicians ORDER BY created_at ASC',
  );
  const technicians = [...existing.rows];

  for (let i = technicians.length; i < targetCount; i++) {
    const template = technicianTemplates[i % technicianTemplates.length];
    const hireDate = formatDateOnly(daysAgo(template.hire_offset_days));
    const result = await pool.query(
      `INSERT INTO technicians (full_name, specialization, hire_date, is_active)
       VALUES ($1, $2, $3, true)
       RETURNING id, full_name`,
      [template.full_name, template.specialization, hireDate],
    );
    technicians.push(result.rows[0]);
  }

  return technicians;
}

async function ensureCustomers() {
  if (!(await tableExists('customers'))) {
    return [];
  }

  const customers = [];
  for (const template of customerTemplates) {
    const existing = await pool.query(
      `SELECT id, full_name, phone
       FROM customers
       WHERE lower(trim(full_name)) = lower(trim($1))
         AND regexp_replace(phone, '\D', '', 'g') = regexp_replace($2, '\D', '', 'g')
       LIMIT 1`,
      [template.customer_name, template.customer_phone],
    );

    if (existing.rows.length > 0) {
      customers.push(existing.rows[0]);
      continue;
    }

    const result = await pool.query(
      `INSERT INTO customers (full_name, phone)
       VALUES ($1, $2)
       RETURNING id, full_name, phone`,
      [template.customer_name, template.customer_phone],
    );
    customers.push(result.rows[0]);
  }

  return customers;
}

async function ensureInventory(orders) {
  if (!(await tableExists('parts'))) {
    return { parts: [] };
  }

  const parts = [];
  for (const template of partTemplates) {
    const existing = await pool.query('SELECT id FROM parts WHERE sku = $1 LIMIT 1', [
      template.sku,
    ]);
    let partId = existing.rows[0]?.id;

    if (!partId) {
      const result = await pool.query(
        `INSERT INTO parts (
          sku, name, category, manufacturer, compatible_devices, quantity, reserved_quantity,
          min_quantity, cost_price, sell_price, location
        )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING id`,
        [
          template.sku,
          template.name,
          template.category,
          template.manufacturer,
          template.compatible_devices,
          template.quantity,
          template.reserved_quantity,
          template.min_quantity,
          template.cost_price,
          template.sell_price,
          template.location,
        ],
      );
      partId = result.rows[0].id;

      if (template.quantity > 0) {
        await pool.query(
          `INSERT INTO stock_movements (part_id, movement_type, quantity, unit_cost, comment)
           VALUES ($1, 'incoming', $2, $3, $4)`,
          [partId, template.quantity, template.cost_price, 'Начальный складской запас'],
        );
      }
    }

    parts.push({ id: partId, ...template });
  }

  const existingOrderParts = await pool.query('SELECT COUNT(*)::int AS count FROM order_parts');
  if (existingOrderParts.rows[0].count === 0 && orders.length > 0 && parts.length > 0) {
    const reservableOrders = orders.filter((order) => order.status !== 'cancelled').slice(0, 6);
    for (let i = 0; i < reservableOrders.length; i++) {
      const order = reservableOrders[i];
      const part = parts[i % parts.length];
      const quantity = i % 2 === 0 ? 1 : 2;
      const totalCost = quantity * Number(part.cost_price);
      const status = i % 3 === 0 ? 'used' : 'reserved';

      await pool.query(
        `INSERT INTO order_parts (order_id, part_id, quantity, unit_cost, total_cost, status)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [order.id, part.id, quantity, part.cost_price, totalCost, status],
      );

      await pool.query(
        `INSERT INTO stock_movements (part_id, movement_type, quantity, unit_cost, order_id, comment)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          part.id,
          status === 'used' ? 'outgoing' : 'reserve',
          quantity,
          part.cost_price,
          order.id,
          status === 'used'
            ? `Запчасть использована в заказе ${order.order_number}`
            : `Запчасть зарезервирована для заказа ${order.order_number}`,
        ],
      );
    }
  }

  return { parts };
}

async function ensureOrders(technicians, customers) {
  // Генерируем ~280 заказов с разной плотностью:
  // последние 7 дней — густо, дальше — реже
  const batches = [
    { count: 25, spreadDays: 7 },    // ~3.5/день — последняя неделя
    { count: 50, spreadDays: 23 },   // ~2/день — дни 8–30
    { count: 80, spreadDays: 60 },   // ~1.3/день — дни 31–90
    { count: 125, spreadDays: 275 }, // ~0.45/день — дни 91–365
  ];

  const existing = await pool.query('SELECT COUNT(*)::int AS count FROM service_orders');
  let existingCount = existing.rows[0].count;
  let orderIndex = existingCount;

  for (const batch of batches) {
    const batchStartDay = orderIndex === existingCount
      ? 2
      : [...batches].reduce((sum, b, idx) => {
          if (idx >= batches.indexOf(batch)) return sum;
          return sum + b.spreadDays;
        }, 2);

    for (let i = 0; i < batch.count; i++) {
      const dayOffset = Math.floor((i / batch.count) * batch.spreadDays);
      const receivedDate = daysAgo(batchStartDay + dayOffset);
      const customer = customerTemplates[orderIndex % customerTemplates.length];
      const crmCustomer = customers.length > 0 ? customers[orderIndex % customers.length] : null;
      const device = deviceTemplates[Math.floor(orderIndex / 3) % deviceTemplates.length];
      const technician = technicians[orderIndex % technicians.length];
      const cycle = orderIndex % 10;

      let status = 'pending';
      let priority = 'normal';
      let completedDate = null;
      let finalCost = null;
      let slaStatus = 'on_track';

      if (cycle === 0 || cycle === 1 || cycle === 2) {
        status = 'completed'; priority = 'normal';
        completedDate = addDays(receivedDate, 1 + (orderIndex % 2));
        finalCost = 2000 + orderIndex * 30 + (orderIndex % 5) * 200;
        slaStatus = 'on_track';
      } else if (cycle === 3 || cycle === 4) {
        status = 'completed'; priority = 'high';
        completedDate = addDays(receivedDate, 2 + (orderIndex % 3));
        finalCost = 1800 + orderIndex * 28 + (orderIndex % 4) * 250;
        slaStatus = orderIndex % 2 === 0 ? 'at_risk' : 'on_track';
      } else if (cycle === 5) {
        status = 'in_progress'; priority = 'normal'; slaStatus = 'on_track';
      } else if (cycle === 6) {
        status = 'in_progress'; priority = 'high'; slaStatus = 'at_risk';
      } else if (cycle === 7) {
        status = 'pending'; priority = 'urgent'; slaStatus = 'on_track';
      } else if (cycle === 8) {
        status = 'cancelled'; priority = 'low'; slaStatus = 'overdue';
      } else {
        status = 'pending'; priority = 'high'; slaStatus = 'at_risk';
      }

      const estimatedCost = 1500 + orderIndex * 30 + (orderIndex % 4) * 400;
      const slaHours = cycle === 0 || cycle === 7 ? 24 + (orderIndex % 3) * 8 : 48 + (orderIndex % 5) * 12;
      const dueDate = formatDateOnly(addDays(receivedDate, Math.max(1, Math.floor(slaHours / 24))));
      const orderNumber = orderNumberFromDate(receivedDate, orderIndex + 1);

      await pool.query(
        `INSERT INTO service_orders (
          order_number, customer_id, customer_name, customer_phone,
          device_type, device_brand, device_model, issue_description,
          status, priority, assigned_to, received_date, completed_date,
          estimated_cost, final_cost, due_date, sla_hours, sla_status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
        ON CONFLICT (order_number) DO NOTHING`,
        [
          orderNumber, crmCustomer?.id || null,
          customer.customer_name, customer.customer_phone,
          device.device_type, device.device_brand, device.device_model, device.issue_description,
          status, priority, technician.id,
          receivedDate.toISOString(), completedDate ? completedDate.toISOString() : null,
          estimatedCost, finalCost, dueDate, slaHours, slaStatus,
        ],
      );
      orderIndex++;
    }
  }

  // Возвращаем все заказы (нужны для инвентаря и отзывов)
  const allOrders = await pool.query(
    `SELECT id, order_number, assigned_to, customer_name, received_date, completed_date, status
     FROM service_orders ORDER BY received_date ASC`,
  );
  return allOrders.rows;
}

async function ensureKpiMetrics(targetDays = 365) {
  for (let i = 0; i < targetDays; i++) {
    const metricDate = formatDateOnly(daysAgo(i));
    // i=0 = сегодня, i=364 = год назад
    let totalOrders, completedOrders, cancelledOrders, revenue, avgCompletionTime, customerSatisfaction;

    if (i <= 6) {
      // Последние 7 дней: почти всё идеально, 1 крит + 2 риска
      if (i === 0) {
        // 1 критический день
        totalOrders = 4; completedOrders = 1; cancelledOrders = 2;
        revenue = 2000; avgCompletionTime = 58; customerSatisfaction = 2.1;
      } else if (i === 2 || i === 5) {
        // 2 рискованных дня
        totalOrders = 6; completedOrders = 3; cancelledOrders = 1;
        revenue = 7500; avgCompletionTime = 36; customerSatisfaction = 3.4;
      } else {
        // Идеальные дни
        totalOrders = 12 + (i % 3); completedOrders = 10 + (i % 2); cancelledOrders = 0;
        revenue = 32000 + i * 1000; avgCompletionTime = 16 + (i % 3); customerSatisfaction = 4.7 + (i % 3) * 0.1;
      }
    } else if (i <= 29) {
      // Дни 8–30: все идеально, 2 рискованных
      if (i === 10 || i === 22) {
        totalOrders = 7; completedOrders = 4; cancelledOrders = 1;
        revenue = 10000; avgCompletionTime = 34; customerSatisfaction = 3.5;
      } else {
        totalOrders = 11 + ((i * 3) % 5); completedOrders = 9 + ((i * 2) % 4); cancelledOrders = 0;
        revenue = 30000 + ((i * 7) % 5) * 2000; avgCompletionTime = 14 + (i % 4); customerSatisfaction = 4.5 + (i % 4) * 0.1;
      }
    } else if (i <= 89) {
      // Дни 31–90: 1 рискованный, остальные идеальные
      if (i === 50) {
        totalOrders = 8; completedOrders = 5; cancelledOrders = 1;
        revenue = 12000; avgCompletionTime = 33; customerSatisfaction = 3.6;
      } else {
        totalOrders = 10 + ((i * 2) % 6); completedOrders = 8 + ((i * 3) % 5); cancelledOrders = 0;
        revenue = 28000 + ((i * 5) % 7) * 1500; avgCompletionTime = 15 + (i % 5); customerSatisfaction = 4.4 + (i % 4) * 0.1;
      }
    } else {
      // Дни 91–365: все идеально
      totalOrders = 10 + ((i * 3) % 6); completedOrders = 8 + ((i * 2) % 5); cancelledOrders = 0;
      revenue = 28000 + ((i * 7) % 8) * 2000; avgCompletionTime = 14 + (i % 4); customerSatisfaction = 4.5 + (i % 3) * 0.1;
    }

    // Защита от отрицательных значений
    completedOrders = Math.max(0, Math.min(completedOrders, totalOrders));
    cancelledOrders = Math.max(0, Math.min(cancelledOrders, totalOrders - completedOrders));

    await pool.query(
      `INSERT INTO kpi_metrics (
        metric_date,
        total_orders,
        completed_orders,
        cancelled_orders,
        revenue,
        avg_completion_time_hours,
        customer_satisfaction
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (metric_date) DO UPDATE SET
        total_orders = EXCLUDED.total_orders,
        completed_orders = EXCLUDED.completed_orders,
        cancelled_orders = EXCLUDED.cancelled_orders,
        revenue = EXCLUDED.revenue,
        avg_completion_time_hours = EXCLUDED.avg_completion_time_hours,
        customer_satisfaction = EXCLUDED.customer_satisfaction`,
      [
        metricDate,
        totalOrders,
        completedOrders,
        cancelledOrders,
        revenue,
        Number(avgCompletionTime.toFixed(1)),
        Number(customerSatisfaction.toFixed(2)),
      ],
    );
  }
}

async function ensureFeedback(allOrders) {
  const completedOrders = allOrders.filter((order) => order.status === 'completed');
  const existingFeedback = await pool.query('SELECT order_id FROM customer_feedback');
  const feedbackOrderIds = new Set(existingFeedback.rows.map((row) => row.order_id));

  let createdCount = 0;
  for (let i = 0; i < completedOrders.length; i++) {
    if (createdCount >= 80) break; // Не больше 80 отзывов
    const order = completedOrders[i];
    if (feedbackOrderIds.has(order.id)) {
      continue;
    }

    const ratingRoll = i % 8;
    let rating;
    if (ratingRoll === 0) rating = 1;
    else if (ratingRoll === 1) rating = 2;
    else if (ratingRoll === 2 || ratingRoll === 3) rating = 3;
    else if (ratingRoll === 4 || ratingRoll === 5) rating = 4;
    else rating = 5;
    const comments = feedbackComments[rating] || feedbackComments[3];
    const comment = comments ? comments[i % comments.length] : 'Нормально';
    const createdAt = order.completed_date
      ? addDays(new Date(order.completed_date), 1 + (i % 3))
      : addDays(new Date(order.received_date), 3);

    await pool.query(
      `INSERT INTO customer_feedback (order_id, technician_id, customer_name, rating, comment, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [order.id, order.assigned_to, order.customer_name, rating, comment, createdAt.toISOString()],
    );
    createdCount++;
  }

  return createdCount;
}

async function ensureRevenuePlan(targetMonths = 12) {
  const now = new Date();
  // Start from 12 months ago
  const startMonth = new Date(now.getFullYear(), now.getMonth() - targetMonths + 1, 1);
  for (let i = 0; i < targetMonths; i++) {
    const monthDate = new Date(startMonth.getFullYear(), startMonth.getMonth() + i, 1);
    // Gradual growth: 150k → 270k over 12 months
    const baseRevenue = 150000 + i * 10000;
    const baseOrders = 36 + i * 2;
    // Some months have slightly lower plan to create achievable targets
    const plannedRevenue = i % 4 === 2 ? baseRevenue - 15000 : baseRevenue;
    const plannedOrders = i % 5 === 0 ? baseOrders - 4 : baseOrders;

    await pool.query(
      `INSERT INTO revenue_plan (period_month, planned_revenue, planned_orders)
       VALUES ($1, $2, $3)
       ON CONFLICT (period_month) DO UPDATE SET
         planned_revenue = EXCLUDED.planned_revenue,
         planned_orders = EXCLUDED.planned_orders`,
      [formatDateOnly(monthDate), plannedRevenue, plannedOrders],
    );
  }
}

async function ensureNotifications() {
  const adminUsers = await pool.query(
    `SELECT id FROM profiles WHERE role = 'admin' ORDER BY created_at ASC`,
  );
  const unreadCountResult = await pool.query(
    `SELECT COUNT(*)::int AS count FROM notifications WHERE is_read = false`,
  );

  if (unreadCountResult.rows[0].count >= 6) {
    return 0;
  }

  const messages = [
    ['warning', 'Внимание SLA', 'Несколько активных заказов приближаются к критическому сроку.', '/orders'],
    [
      'info',
      'План на неделю',
      'План по выручке на текущий месяц загружен в систему.',
      '/analytics',
    ],
    [
      'success',
      'Демо-данные готовы',
      'Сотрудники, заказы и отзывы успешно добавлены.',
      '/dashboard',
    ],
  ];

  let createdCount = 0;
  for (const admin of adminUsers.rows) {
    for (const [type, title, message, link] of messages) {
      await pool.query(
        `INSERT INTO notifications (user_id, type, title, message, link, is_read)
         VALUES ($1, $2, $3, $4, $5, false)`,
        [admin.id, type, title, message, link],
      );
      createdCount++;
    }
  }

  return createdCount;
}

async function printCounts() {
  const tables = [
    'profiles',
    'technicians',
    'service_orders',
    'kpi_metrics',
    'customer_feedback',
    'revenue_plan',
    'notifications',
  ];

  for (const table of tables) {
    if (!(await tableExists(table))) {
      console.log(`${table}: missing`);
      continue;
    }

    const result = await pool.query(`SELECT COUNT(*)::int AS count FROM ${table}`);
    console.log(`${table}: ${result.rows[0].count}`);
  }
}

async function seedData() {
  try {
    console.log('Starting database demo data seed...');
    await pool.query('SELECT 1');

    await ensureAdminUser();
    const technicians = await ensureTechnicians();
    const customers = await ensureCustomers();
    const orders = await ensureOrders(technicians, customers);
    await ensureInventory(orders);
    await ensureKpiMetrics();
    const feedbackCreated = await ensureFeedback(orders);
    await ensureRevenuePlan();
    const notificationsCreated = await ensureNotifications();

    console.log(`Technicians available: ${technicians.length}`);
    console.log(`Orders available: ${orders.length}`);
    console.log(`New feedback entries added: ${feedbackCreated}`);
    console.log(`New notifications added: ${notificationsCreated}`);

    console.log('\nFinal table counts:');
    await printCounts();
    console.log('\nDatabase demo data seed completed successfully.');
  } catch (error) {
    console.error('Error while seeding demo data:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

seedData();
