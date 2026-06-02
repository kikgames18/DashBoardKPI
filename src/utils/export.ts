// Утилиты для экспорта данных

import { DashboardPeriod, KpiMetric, TechnicianKpi, TechnicianPlanFact, getPeriodLabel } from '../lib/kpi';

export interface KpiDashboardSnapshot {
  kpis: KpiMetric[];
  currentRevenue: number;
  currentCompletedCount: number;
  slaOnTrack: number;
  slaAtRisk: number;
  slaOverdue: number;
  insights: string[];
  comparisons: Record<string, { delta: number; percent: number; isPositive: boolean }>;
}

export interface ExportableOrder {
  order_number: string;
  customer_name: string;
  customer_phone: string;
  device_type: string;
  device_brand: string | null;
  device_model: string | null;
  issue_description: string;
  status: string;
  priority: string;
  received_date: string;
  completed_date: string | null;
  estimated_cost: number | null;
  final_cost: number | null;
  technician_name?: string | null;
}

// Экспорт в CSV
export function exportToCSV(data: ExportableOrder[], filename: string = 'orders') {
  if (data.length === 0) {
    alert('Нет данных для экспорта');
    return;
  }

  const statusLabels: Record<string, string> = {
    pending: 'Ожидает',
    in_progress: 'В работе',
    completed: 'Завершено',
    cancelled: 'Отменено',
  };

  const priorityLabels: Record<string, string> = {
    low: 'Низкий',
    normal: 'Обычный',
    high: 'Высокий',
    urgent: 'Срочный',
  };

  const deviceTypeLabels: Record<string, string> = {
    computer: 'Компьютер',
    laptop: 'Ноутбук',
    household_appliance: 'Бытовая техника',
    phone: 'Телефон',
    other: 'Прочее',
  };

  // Заголовки CSV
  const headers = [
    'Номер заказа',
    'Клиент',
    'Телефон',
    'Тип устройства',
    'Бренд',
    'Модель',
    'Описание проблемы',
    'Статус',
    'Приоритет',
    'Дата получения',
    'Дата завершения',
    'Предварительная стоимость',
    'Финальная стоимость',
    'Техник',
  ];

  // Преобразование данных в строки CSV
  const rows = data.map((order) => [
    order.order_number,
    order.customer_name,
    order.customer_phone,
    deviceTypeLabels[order.device_type] || order.device_type,
    order.device_brand || '',
    order.device_model || '',
    order.issue_description,
    statusLabels[order.status] || order.status,
    priorityLabels[order.priority] || order.priority,
    new Date(order.received_date).toLocaleDateString('ru-RU'),
    order.completed_date ? new Date(order.completed_date).toLocaleDateString('ru-RU') : '',
    order.estimated_cost ? `${order.estimated_cost.toLocaleString('ru-RU')} ₽` : '',
    order.final_cost ? `${order.final_cost.toLocaleString('ru-RU')} ₽` : '',
    order.technician_name || '',
  ]);

  // Объединение заголовков и данных
  const csvContent = [
    headers.join(','),
    ...rows.map((row) =>
      row
        .map((cell) => {
          // Экранирование кавычек и запятых
          const cellStr = String(cell || '');
          if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
            return `"${cellStr.replace(/"/g, '""')}"`;
          }
          return cellStr;
        })
        .join(','),
    ),
  ].join('\n');

  // Добавление BOM для корректного отображения кириллицы в Excel
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Экспорт в Excel (через CSV с расширением .xlsx, который откроется в Excel)
export function exportToExcel(data: ExportableOrder[], filename: string = 'orders') {
  // Используем CSV формат, но с расширением .xlsx
  // Excel откроет CSV файл корректно
  exportToCSV(data, filename);

  // Альтернативно можно использовать библиотеку xlsx, но для простоты используем CSV
  // Если нужна более сложная функциональность, можно добавить: npm install xlsx
}

// Экспорт в PDF (простой вариант через window.print)
export function exportToPDF(data: ExportableOrder[], filename: string = 'orders') {
  // Создаем временное окно с таблицей для печати
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Пожалуйста, разрешите всплывающие окна для экспорта в PDF');
    return;
  }

  const statusLabels: Record<string, string> = {
    pending: 'Ожидает',
    in_progress: 'В работе',
    completed: 'Завершено',
    cancelled: 'Отменено',
  };

  const priorityLabels: Record<string, string> = {
    low: 'Низкий',
    normal: 'Обычный',
    high: 'Высокий',
    urgent: 'Срочный',
  };

  const deviceTypeLabels: Record<string, string> = {
    computer: 'Компьютер',
    laptop: 'Ноутбук',
    household_appliance: 'Бытовая техника',
    phone: 'Телефон',
    other: 'Прочее',
  };

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>${filename}</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          padding: 20px;
          font-size: 12px;
        }
        h1 {
          text-align: center;
          margin-bottom: 20px;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
        }
        th, td {
          border: 1px solid #ddd;
          padding: 8px;
          text-align: left;
        }
        th {
          background-color: #f2f2f2;
          font-weight: bold;
        }
        tr:nth-child(even) {
          background-color: #f9f9f9;
        }
        @media print {
          body { margin: 0; }
          @page { margin: 1cm; }
        }
      </style>
    </head>
    <body>
      <h1>${filename}</h1>
      <p>Дата формирования: ${new Date().toLocaleString('ru-RU')}</p>
      <p>Всего записей: ${data.length}</p>
      <table>
        <thead>
          <tr>
            <th>Номер</th>
            <th>Клиент</th>
            <th>Телефон</th>
            <th>Устройство</th>
            <th>Статус</th>
            <th>Приоритет</th>
            <th>Дата получения</th>
            <th>Стоимость</th>
          </tr>
        </thead>
        <tbody>
          ${data
            .map(
              (order) => `
            <tr>
              <td>${order.order_number}</td>
              <td>${order.customer_name}</td>
              <td>${order.customer_phone}</td>
              <td>${deviceTypeLabels[order.device_type] || order.device_type}</td>
              <td>${statusLabels[order.status] || order.status}</td>
              <td>${priorityLabels[order.priority] || order.priority}</td>
              <td>${new Date(order.received_date).toLocaleDateString('ru-RU')}</td>
              <td>${order.final_cost ? `${order.final_cost.toLocaleString('ru-RU')} ₽` : order.estimated_cost ? `~${order.estimated_cost.toLocaleString('ru-RU')} ₽` : '-'}</td>
            </tr>
          `,
            )
            .join('')}
        </tbody>
      </table>
    </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();

  // Ждем загрузки и открываем диалог печати
  setTimeout(() => {
    printWindow.print();
  }, 250);
}

// Экспорт в 1С (XML формат обмена данными)
export function exportTo1C(data: ExportableOrder[], filename: string = 'orders') {
  if (data.length === 0) {
    alert('Нет данных для экспорта');
    return;
  }

  const statusLabels: Record<string, string> = {
    pending: 'Ожидает',
    in_progress: 'В работе',
    completed: 'Завершено',
    cancelled: 'Отменено',
  };

  const deviceTypeLabels: Record<string, string> = {
    computer: 'Компьютер',
    laptop: 'Ноутбук',
    household_appliance: 'Бытовая техника',
    phone: 'Телефон',
    other: 'Прочее',
  };

  // XML формат для обмена с 1С
  const xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<ОбменДанными>
  <ВерсияФормата>1.0</ВерсияФормата>
  <ДатаФормирования>${new Date().toISOString()}</ДатаФормирования>
  <Заказы>
    ${data
      .map(
        (order) => `
    <Заказ>
      <Номер>${escapeXML(order.order_number)}</Номер>
      <Клиент>
        <Наименование>${escapeXML(order.customer_name)}</Наименование>
        <Телефон>${escapeXML(order.customer_phone)}</Телефон>
      </Клиент>
      <Устройство>
        <Тип>${escapeXML(deviceTypeLabels[order.device_type] || order.device_type)}</Тип>
        <Бренд>${escapeXML(order.device_brand || '')}</Бренд>
        <Модель>${escapeXML(order.device_model || '')}</Модель>
      </Устройство>
      <ОписаниеПроблемы>${escapeXML(order.issue_description)}</ОписаниеПроблемы>
      <Статус>${escapeXML(statusLabels[order.status] || order.status)}</Статус>
      <Приоритет>${escapeXML(order.priority)}</Приоритет>
      <ДатаПолучения>${new Date(order.received_date).toISOString()}</ДатаПолучения>
      ${order.completed_date ? `<ДатаЗавершения>${new Date(order.completed_date).toISOString()}</ДатаЗавершения>` : ''}
      ${order.estimated_cost ? `<ПредварительнаяСтоимость>${order.estimated_cost}</ПредварительнаяСтоимость>` : ''}
      ${order.final_cost ? `<ФинальнаяСтоимость>${order.final_cost}</ФинальнаяСтоимость>` : ''}
      ${order.technician_name ? `<Техник>${escapeXML(order.technician_name)}</Техник>` : ''}
    </Заказ>`,
      )
      .join('')}
  </Заказы>
</ОбменДанными>`;

  const blob = new Blob([xmlContent], { type: 'application/xml;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}_1C_${new Date().toISOString().split('T')[0]}.xml`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// --- Generic helpers ---

function downloadFile(content: string, filename: string, extension: string, mimeType: string): void {
  const BOM = '\uFEFF';
  const blob = new Blob(
    mimeType === 'text/csv' || mimeType === 'application/xml' ? [BOM + content] : [content],
    { type: `${mimeType};charset=utf-8;` },
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}_${new Date().toISOString().split('T')[0]}.${extension}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

type CellValue<T> = (item: T) => string;

function escapeCSV(val: string): string {
  if (val.includes(',') || val.includes('"') || val.includes('\n')) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

function renderHtmlTable<T>(data: T[], columns: { header: string; value: CellValue<T> }[], totalLabel?: string): string {
  const rows = data.map(
    (item) =>
      `<tr>${columns.map((c) => `<td>${escapeXML(c.value(item))}</td>`).join('')}</tr>`,
  ).join('\n');
  return `<table>
    <thead><tr>${columns.map((c) => `<th>${c.header}</th>`).join('')}</tr></thead>
    <tbody>${rows}</tbody>
    ${totalLabel ? `<tfoot><tr><td colspan="${columns.length}" style="padding:8px;font-weight:700;text-align:right;border-top:2px solid #ddd;">${totalLabel}</td></tr></tfoot>` : ''}
  </table>`;
}

function openPrintWindow(html: string): void {
  const w = window.open('', '_blank');
  if (!w) { alert('Пожалуйста, разрешите всплывающие окна для экспорта в PDF'); return; }
  w.document.write(html);
  w.document.close();
  setTimeout(() => w.print(), 250);
}

// --- Technician exports ---

export interface ExportableTechnician {
  full_name: string;
  specialization: string | null;
  hire_date: string;
  is_active: boolean;
}

export function exportTechniciansToCSV(data: ExportableTechnician[], filename = 'technicians'): void {
  if (data.length === 0) { alert('Нет данных для экспорта'); return; }
  const columns = [
    { header: 'ФИО', value: (t: ExportableTechnician) => t.full_name },
    { header: 'Специализация', value: (t: ExportableTechnician) => t.specialization || '' },
    { header: 'Дата приёма', value: (t: ExportableTechnician) => new Date(t.hire_date).toLocaleDateString('ru-RU') },
    { header: 'Статус', value: (t: ExportableTechnician) => t.is_active ? 'Активен' : 'Неактивен' },
  ];
  const csv = [columns.map((c) => c.header).join(',')].concat(
    data.map((item) => columns.map((c) => escapeCSV(c.value(item))).join(',')),
  ).join('\n');
  downloadFile(csv, filename, 'csv', 'text/csv');
}

export function exportTechniciansToPDF(data: ExportableTechnician[], filename = 'technicians'): void {
  if (data.length === 0) { alert('Нет данных для экспорта'); return; }
  const columns = [
    { header: 'ФИО', value: (t: ExportableTechnician) => t.full_name },
    { header: 'Специализация', value: (t: ExportableTechnician) => t.specialization || '—' },
    { header: 'Дата приёма', value: (t: ExportableTechnician) => new Date(t.hire_date).toLocaleDateString('ru-RU') },
    { header: 'Статус', value: (t: ExportableTechnician) => t.is_active ? 'Активен' : 'Неактивен' },
  ];
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${filename}</title>
    <style>body{font-family:Arial,sans-serif;padding:20px;font-size:12px;}
    h1{text-align:center;}table{width:100%;border-collapse:collapse;margin-top:16px;}
    th,td{border:1px solid #ddd;padding:8px;text-align:left;}
    th{background:#f2f2f2;font-weight:700;}
    @media print{@page{margin:1cm}}</style></head><body>
    <h1>Сотрудники</h1>
    <p>Дата: ${new Date().toLocaleString('ru-RU')} • Всего: ${data.length}</p>
    ${renderHtmlTable(data, columns)}</body></html>`;
  openPrintWindow(html);
}

export function exportTechniciansTo1C(data: ExportableTechnician[], filename = 'technicians'): void {
  if (data.length === 0) { alert('Нет данных для экспорта'); return; }
  const items = data.map(
    (t) => `    <Сотрудник>
      <ФИО>${escapeXML(t.full_name)}</ФИО>
      <Специализация>${escapeXML(t.specialization || '')}</Специализация>
      <ДатаПриёма>${new Date(t.hire_date).toISOString()}</ДатаПриёма>
      <Активен>${t.is_active ? 'Да' : 'Нет'}</Активен>
    </Сотрудник>`,
  ).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<ОбменДанными>\n  <ВерсияФормата>1.0</ВерсияФормата>\n  <Сотрудники>\n${items}\n  </Сотрудники>\n</ОбменДанными>`;
  downloadFile(xml, `${filename}_1C`, 'xml', 'application/xml');
}

// --- Customer exports ---

export interface ExportableCustomer {
  full_name: string;
  phone: string;
  email: string | null;
  customer_type: string;
  orders_count: number;
  completed_orders_count: number;
  total_revenue: number | string | null;
  last_order_date: string | null;
}

const customerTypeLabels: Record<string, string> = {
  individual: 'Физ. лицо',
  business: 'Юр. лицо',
  vip: 'VIP',
};

export function exportCustomersToCSV(data: ExportableCustomer[], filename = 'customers'): void {
  if (data.length === 0) { alert('Нет данных для экспорта'); return; }
  const columns = [
    { header: 'ФИО', value: (c: ExportableCustomer) => c.full_name },
    { header: 'Телефон', value: (c: ExportableCustomer) => c.phone },
    { header: 'Email', value: (c: ExportableCustomer) => c.email || '' },
    { header: 'Тип', value: (c: ExportableCustomer) => customerTypeLabels[c.customer_type] || c.customer_type },
    { header: 'Заказов', value: (c: ExportableCustomer) => String(c.orders_count) },
    { header: 'Завершено', value: (c: ExportableCustomer) => String(c.completed_orders_count) },
    { header: 'Выручка', value: (c: ExportableCustomer) => `${Number(c.total_revenue || 0).toLocaleString('ru-RU')} ₽` },
    { header: 'Последний заказ', value: (c: ExportableCustomer) => c.last_order_date ? new Date(c.last_order_date).toLocaleDateString('ru-RU') : '—' },
  ];
  const csv = [columns.map((c) => c.header).join(',')].concat(
    data.map((item) => columns.map((c) => escapeCSV(c.value(item))).join(',')),
  ).join('\n');
  downloadFile(csv, filename, 'csv', 'text/csv');
}

export function exportCustomersToPDF(data: ExportableCustomer[], filename = 'customers'): void {
  if (data.length === 0) { alert('Нет данных для экспорта'); return; }
  const columns = [
    { header: 'ФИО', value: (c: ExportableCustomer) => c.full_name },
    { header: 'Телефон', value: (c: ExportableCustomer) => c.phone },
    { header: 'Email', value: (c: ExportableCustomer) => c.email || '—' },
    { header: 'Тип', value: (c: ExportableCustomer) => customerTypeLabels[c.customer_type] || c.customer_type },
    { header: 'Заказов', value: (c: ExportableCustomer) => String(c.orders_count) },
    { header: 'Выручка', value: (c: ExportableCustomer) => `${Number(c.total_revenue || 0).toLocaleString('ru-RU')} ₽` },
    { header: 'Последний заказ', value: (c: ExportableCustomer) => c.last_order_date ? new Date(c.last_order_date).toLocaleDateString('ru-RU') : '—' },
  ];
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${filename}</title>
    <style>body{font-family:Arial,sans-serif;padding:20px;font-size:12px;}
    h1{text-align:center;}table{width:100%;border-collapse:collapse;margin-top:16px;}
    th,td{border:1px solid #ddd;padding:8px;text-align:left;}
    th{background:#f2f2f2;font-weight:700;}
    @media print{@page{margin:1cm}}</style></head><body>
    <h1>CRM клиентов</h1>
    <p>Дата: ${new Date().toLocaleString('ru-RU')} • Всего: ${data.length}</p>
    ${renderHtmlTable(data, columns)}</body></html>`;
  openPrintWindow(html);
}

export function exportCustomersTo1C(data: ExportableCustomer[], filename = 'customers'): void {
  if (data.length === 0) { alert('Нет данных для экспорта'); return; }
  const items = data.map(
    (c) => `    <Клиент>
      <ФИО>${escapeXML(c.full_name)}</ФИО>
      <Телефон>${escapeXML(c.phone)}</Телефон>
      <Email>${escapeXML(c.email || '')}</Email>
      <Тип>${escapeXML(customerTypeLabels[c.customer_type] || c.customer_type)}</Тип>
      <Заказов>${c.orders_count}</Заказов>
      <Завершено>${c.completed_orders_count}</Завершено>
      <Выручка>${Number(c.total_revenue || 0)}</Выручка>
      <ПоследнийЗаказ>${c.last_order_date ? new Date(c.last_order_date).toISOString() : ''}</ПоследнийЗаказ>
    </Клиент>`,
  ).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<ОбменДанными>\n  <ВерсияФормата>1.0</ВерсияФормата>\n  <Клиенты>\n${items}\n  </Клиенты>\n</ОбменДанными>`;
  downloadFile(xml, `${filename}_1C`, 'xml', 'application/xml');
}

// --- Inventory part exports ---

export interface ExportablePart {
  sku: string;
  name: string;
  category: string | null;
  manufacturer: string | null;
  unit: string;
  quantity: number | string;
  available_quantity: number | string;
  min_quantity: number | string;
  cost_price: number | string | null;
  sell_price: number | string | null;
  location: string | null;
}

export function exportPartsToCSV(data: ExportablePart[], filename = 'parts'): void {
  if (data.length === 0) { alert('Нет данных для экспорта'); return; }
  const columns = [
    { header: 'Артикул', value: (p: ExportablePart) => p.sku },
    { header: 'Наименование', value: (p: ExportablePart) => p.name },
    { header: 'Категория', value: (p: ExportablePart) => p.category || '' },
    { header: 'Производитель', value: (p: ExportablePart) => p.manufacturer || '' },
    { header: 'Ед. изм.', value: (p: ExportablePart) => p.unit },
    { header: 'Количество', value: (p: ExportablePart) => String(p.quantity) },
    { header: 'Доступно', value: (p: ExportablePart) => String(p.available_quantity) },
    { header: 'Мин. запас', value: (p: ExportablePart) => String(p.min_quantity) },
    { header: 'Цена закупа', value: (p: ExportablePart) => p.cost_price ? `${Number(p.cost_price).toLocaleString('ru-RU')} ₽` : '' },
    { header: 'Цена продажи', value: (p: ExportablePart) => p.sell_price ? `${Number(p.sell_price).toLocaleString('ru-RU')} ₽` : '' },
    { header: 'Расположение', value: (p: ExportablePart) => p.location || '' },
  ];
  const csv = [columns.map((c) => c.header).join(',')].concat(
    data.map((item) => columns.map((c) => escapeCSV(c.value(item))).join(',')),
  ).join('\n');
  downloadFile(csv, filename, 'csv', 'text/csv');
}

export function exportPartsToPDF(data: ExportablePart[], filename = 'parts'): void {
  if (data.length === 0) { alert('Нет данных для экспорта'); return; }
  const columns = [
    { header: 'Артикул', value: (p: ExportablePart) => p.sku },
    { header: 'Наименование', value: (p: ExportablePart) => p.name },
    { header: 'Категория', value: (p: ExportablePart) => p.category || '—' },
    { header: 'Кол-во', value: (p: ExportablePart) => String(p.quantity) },
    { header: 'Доступно', value: (p: ExportablePart) => String(p.available_quantity) },
    { header: 'Мин. запас', value: (p: ExportablePart) => String(p.min_quantity) },
    { header: 'Цена закупа', value: (p: ExportablePart) => p.cost_price ? `${Number(p.cost_price).toLocaleString('ru-RU')} ₽` : '—' },
    { header: 'Цена продажи', value: (p: ExportablePart) => p.sell_price ? `${Number(p.sell_price).toLocaleString('ru-RU')} ₽` : '—' },
  ];
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${filename}</title>
    <style>body{font-family:Arial,sans-serif;padding:20px;font-size:12px;}
    h1{text-align:center;}table{width:100%;border-collapse:collapse;margin-top:16px;}
    th,td{border:1px solid #ddd;padding:8px;text-align:left;}
    th{background:#f2f2f2;font-weight:700;}
    @media print{@page{margin:1cm}}</style></head><body>
    <h1>Склад и запчасти</h1>
    <p>Дата: ${new Date().toLocaleString('ru-RU')} • Всего позиций: ${data.length}</p>
    ${renderHtmlTable(data, columns)}</body></html>`;
  openPrintWindow(html);
}

export function exportPartsTo1C(data: ExportablePart[], filename = 'parts'): void {
  if (data.length === 0) { alert('Нет данных для экспорта'); return; }
  const items = data.map(
    (p) => `    <Запчасть>
      <Артикул>${escapeXML(p.sku)}</Артикул>
      <Наименование>${escapeXML(p.name)}</Наименование>
      <Категория>${escapeXML(p.category || '')}</Категория>
      <Производитель>${escapeXML(p.manufacturer || '')}</Производитель>
      <ЕдиницаИзмерения>${escapeXML(p.unit)}</ЕдиницаИзмерения>
      <Количество>${p.quantity}</Количество>
      <Доступно>${p.available_quantity}</Доступно>
      <МинимальныйЗапас>${p.min_quantity}</МинимальныйЗапас>
      <ЦенаЗакупа>${Number(p.cost_price || 0)}</ЦенаЗакупа>
      <ЦенаПродажи>${Number(p.sell_price || 0)}</ЦенаПродажи>
      <Расположение>${escapeXML(p.location || '')}</Расположение>
    </Запчасть>`,
  ).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<ОбменДанными>\n  <ВерсияФормата>1.0</ВерсияФормата>\n  <Запчасти>\n${items}\n  </Запчасти>\n</ОбменДанными>`;
  downloadFile(xml, `${filename}_1C`, 'xml', 'application/xml');
}

function escapeXML(str: string): string {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function formatCurrency(value: number) {
  return `${Math.round(value).toLocaleString('ru-RU')} ₽`;
}

function formatMetricValue(value: number, unit: string) {
  if (unit === '₽') return formatCurrency(value);
  if (unit === 'часы') return `${value.toFixed(1)} ч`;
  if (unit === '%') return `${value.toFixed(1)}%`;
  if (unit === 'балла') return value.toFixed(1);
  return `${Math.round(value).toLocaleString('ru-RU')}`;
}

function statusText(status: string) {
  if (status === 'good') return '✓ Норма';
  if (status === 'warning') return '! Риск';
  return '✗ Критично';
}

function statusColor(status: string) {
  if (status === 'good') return '#10b981';
  if (status === 'warning') return '#f59e0b';
  return '#ef4444';
}

export function exportToKpiPDF(
  data: KpiDashboardSnapshot,
  period: DashboardPeriod,
) {
  const periodLabel = getPeriodLabel(period);
  const now = new Date().toLocaleString('ru-RU');

  const kpiRows = data.kpis.map(
    (kpi) => `
    <tr>
      <td style="padding: 8px 12px; border: 1px solid #e2e8f0; font-weight: 600; font-size: 13px;">${kpi.name}</td>
      <td style="padding: 8px 12px; border: 1px solid #e2e8f0; text-align: center; font-size: 13px;">${formatMetricValue(kpi.fact, kpi.unit)}</td>
      <td style="padding: 8px 12px; border: 1px solid #e2e8f0; text-align: center; font-size: 13px;">${formatMetricValue(kpi.plan, kpi.unit)}</td>
      <td style="padding: 8px 12px; border: 1px solid #e2e8f0; text-align: center; font-size: 13px; color: ${kpi.deviationPercent >= 0 ? '#10b981' : '#ef4444'}">${kpi.deviationPercent >= 0 ? '+' : ''}${kpi.deviationPercent.toFixed(1)}%</td>
      <td style="padding: 8px 12px; border: 1px solid #e2e8f0; text-align: center; font-size: 13px; color: ${statusColor(kpi.status)}; font-weight: 600;">${statusText(kpi.status)}</td>
    </tr>`,
  ).join('');

  const comparisonRows = data.comparisons
    ? Object.entries(data.comparisons)
        .map(
          ([key, comp]) => `
    <tr>
      <td style="padding: 6px 12px; border: 1px solid #e2e8f0; font-size: 13px;">${key === 'orders' ? 'Всего заказов' : key === 'completed' ? 'Завершено' : key === 'revenue' ? 'Выручка' : key === 'avgTime' ? 'Ср. время выполнения' : key}</td>
      <td style="padding: 6px 12px; border: 1px solid #e2e8f0; text-align: center; font-size: 13px; color: ${comp.isPositive ? '#10b981' : '#ef4444'}">${comp.isPositive ? '↑' : '↓'} ${Math.abs(comp.percent).toFixed(1)}%</td>
      <td style="padding: 6px 12px; border: 1px solid #e2e8f0; text-align: center; font-size: 13px;">${comp.delta >= 0 ? '+' : ''}${Math.round(comp.delta).toLocaleString('ru-RU')}</td>
    </tr>`,
        )
        .join('')
    : '';

  const slaRows = `
    <tr>
      <td style="padding: 6px 12px; border: 1px solid #e2e8f0; font-size: 13px;">В срок</td>
      <td style="padding: 6px 12px; border: 1px solid #e2e8f0; text-align: center; font-size: 13px; color: #10b981; font-weight: 600;">${data.slaOnTrack}</td>
    </tr>
    <tr>
      <td style="padding: 6px 12px; border: 1px solid #e2e8f0; font-size: 13px;">Под риском</td>
      <td style="padding: 6px 12px; border: 1px solid #e2e8f0; text-align: center; font-size: 13px; color: #f59e0b; font-weight: 600;">${data.slaAtRisk}</td>
    </tr>
    <tr>
      <td style="padding: 6px 12px; border: 1px solid #e2e8f0; font-size: 13px;">Просрочено</td>
      <td style="padding: 6px 12px; border: 1px solid #e2e8f0; text-align: center; font-size: 13px; color: #ef4444; font-weight: 600;">${data.slaOverdue}</td>
    </tr>
  `;

  const insightItems = data.insights
    .map((insight) => `<li style="margin-bottom: 8px; font-size: 13px; line-height: 1.5;">${insight}</li>`)
    .join('');

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>KPI-отчёт</title>
      <style>
        body { font-family: 'DejaVu Sans', Arial, sans-serif; padding: 30px; font-size: 12px; color: #1e293b; }
        h1 { text-align: center; font-size: 22px; margin-bottom: 4px; }
        .subtitle { text-align: center; color: #64748b; font-size: 14px; margin-bottom: 24px; }
        h2 { font-size: 16px; margin-top: 24px; margin-bottom: 12px; padding-bottom: 6px; border-bottom: 2px solid #3b82f6; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
        th { background: #f1f5f9; font-weight: 700; font-size: 13px; padding: 8px 12px; border: 1px solid #e2e8f0; text-align: left; }
        .summary { display: flex; justify-content: space-between; gap: 16px; margin-bottom: 16px; }
        .summary-item { flex: 1; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; text-align: center; }
        .summary-value { font-size: 20px; font-weight: 700; color: #1e293b; }
        .summary-label { font-size: 12px; color: #64748b; margin-top: 4px; }
        ul { padding-left: 20px; }
        .footer { text-align: center; color: #94a3b8; font-size: 11px; margin-top: 32px; border-top: 1px solid #e2e8f0; padding-top: 12px; }
        @media print { body { margin: 0; } @page { margin: 1.5cm; } }
      </style>
    </head>
    <body>
      <h1>KPI-отчёт сервисного центра</h1>
      <p class="subtitle">Период: ${periodLabel} • Сформирован: ${now}</p>

      <div class="summary">
        <div class="summary-item">
          <div class="summary-value">${formatCurrency(data.currentRevenue)}</div>
          <div class="summary-label">Выручка</div>
        </div>
        <div class="summary-item">
          <div class="summary-value">${data.currentCompletedCount}</div>
          <div class="summary-label">Завершённые заказы</div>
        </div>
        <div class="summary-item">
          <div class="summary-value">${data.slaOnTrack + data.slaAtRisk}</div>
          <div class="summary-label">Всего заказов с SLA</div>
        </div>
        <div class="summary-item">
          <div class="summary-value">${data.insights.length}</div>
          <div class="summary-label">Отклонений</div>
        </div>
      </div>

      <h2>Ключевые показатели KPI</h2>
      <table>
        <thead>
          <tr>
            <th>Показатель</th>
            <th style="text-align: center;">Факт</th>
            <th style="text-align: center;">План</th>
            <th style="text-align: center;">Отклонение</th>
            <th style="text-align: center;">Статус</th>
          </tr>
        </thead>
        <tbody>${kpiRows}</tbody>
      </table>

      ${comparisonRows ? `
      <h2>Сравнение с предыдущим периодом</h2>
      <table>
        <thead>
          <tr>
            <th>Показатель</th>
            <th style="text-align: center;">Изменение</th>
            <th style="text-align: center;">Абсолютное</th>
          </tr>
        </thead>
        <tbody>${comparisonRows}</tbody>
      </table>` : ''}

      <h2>SLA-статистика</h2>
      <table>
        <thead>
          <tr>
            <th>Статус SLA</th>
            <th style="text-align: center;">Количество</th>
          </tr>
        </thead>
        <tbody>${slaRows}</tbody>
      </table>

      ${data.insights.length > 0 ? `
      <h2>Управленческие выводы</h2>
      <ul>${insightItems}</ul>` : ''}

      <div class="footer">
        KPI-дашборд — сервисный центр • Отчёт сгенерирован автоматически
      </div>
    </body>
    </html>
  `;

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Пожалуйста, разрешите всплывающие окна для экспорта в PDF');
    return;
  }

  printWindow.document.write(html);
  printWindow.document.close();

  setTimeout(() => {
    printWindow.print();
  }, 300);
}

function comparisonLabel(key: string): string {
  switch (key) {
    case 'orders': return 'Всего заказов';
    case 'completed': return 'Завершено';
    case 'revenue': return 'Выручка';
    case 'avgTime': return 'Ср. время выполнения';
    default: return key;
  }
}

export function exportToKpiCSV(data: KpiDashboardSnapshot, filename = 'kpi-dashboard'): void {
  const now = new Date().toLocaleString('ru-RU');
  const lines: string[] = [];

  // Header
  lines.push(`KPI-отчёт сервисного центра,${escapeCSV(now)}`);
  lines.push('');

  // Summary
  lines.push('=== Сводка ===');
  lines.push(`Выручка,${escapeCSV(formatCurrency(data.currentRevenue))}`);
  lines.push(`Завершённые заказы,${data.currentCompletedCount}`);
  lines.push(`SLA в срок,${data.slaOnTrack}`);
  lines.push(`SLA под риском,${data.slaAtRisk}`);
  lines.push(`SLA просрочено,${data.slaOverdue}`);
  lines.push('');

  // KPI Metrics
  lines.push('=== Ключевые показатели KPI ===');
  lines.push('Показатель,Факт,План,Отклонение,Статус');
  for (const kpi of data.kpis) {
    lines.push([
      escapeCSV(kpi.name),
      escapeCSV(formatMetricValue(kpi.fact, kpi.unit)),
      escapeCSV(formatMetricValue(kpi.plan, kpi.unit)),
      `${kpi.deviationPercent >= 0 ? '+' : ''}${kpi.deviationPercent.toFixed(1)}%`,
      escapeCSV(statusText(kpi.status)),
    ].join(','));
  }
  lines.push('');

  // Comparison
  if (data.comparisons && Object.keys(data.comparisons).length > 0) {
    lines.push('=== Сравнение с предыдущим периодом ===');
    lines.push('Показатель,Изменение,Абсолютное');
    for (const [key, comp] of Object.entries(data.comparisons)) {
      lines.push([
        escapeCSV(comparisonLabel(key)),
        `${comp.isPositive ? '+' : ''}${comp.percent.toFixed(1)}%`,
        `${comp.delta >= 0 ? '+' : ''}${Math.round(comp.delta).toLocaleString('ru-RU')}`,
      ].join(','));
    }
    lines.push('');
  }

  // Insights
  if (data.insights.length > 0) {
    lines.push('=== Управленческие выводы ===');
    for (const insight of data.insights) {
      lines.push(escapeCSV(insight));
    }
    lines.push('');
  }

  downloadFile(lines.join('\n'), filename, 'csv', 'text/csv');
}

export function exportToKpi1C(data: KpiDashboardSnapshot, filename = 'kpi-dashboard'): void {
  const kpiItems = data.kpis.map(
    (kpi) => `    <Показатель>
      <Наименование>${escapeXML(kpi.name)}</Наименование>
      <Ключ>${escapeXML(kpi.key)}</Ключ>
      <Факт>${kpi.fact}</Факт>
      <План>${kpi.plan}</План>
      <ОтклонениеПроцент>${kpi.deviationPercent.toFixed(1)}</ОтклонениеПроцент>
      <Статус>${kpi.status}</Статус>
      <Единица>${escapeXML(kpi.unit)}</Единица>
      <Инверсный>${kpi.inverse ? 'Да' : 'Нет'}</Инверсный>
    </Показатель>`,
  ).join('\n');

  const compItems = data.comparisons && Object.keys(data.comparisons).length > 0
    ? Object.entries(data.comparisons).map(
        ([key, comp]) => `    <Сравнение>
      <Показатель>${escapeXML(comparisonLabel(key))}</Показатель>
      <ИзменениеПроцент>${comp.percent.toFixed(1)}</ИзменениеПроцент>
      <Абсолютное>${Math.round(comp.delta)}</Абсолютное>
      <Положительное>${comp.isPositive ? 'Да' : 'Нет'}</Положительное>
    </Сравнение>`,
      ).join('\n')
    : '';

  const insightItems = data.insights.length > 0
    ? data.insights.map((i) => `    <Вывод>${escapeXML(i)}</Вывод>`).join('\n')
    : '';

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<ОбменДанными>
  <ВерсияФормата>1.1</ВерсияФормата>
  <Тип>KPI-отчёт</Тип>
  <ДатаФормирования>${new Date().toISOString()}</ДатаФормирования>
  <Сводка>
    <Выручка>${data.currentRevenue}</Выручка>
    <ЗавершённыеЗаказы>${data.currentCompletedCount}</ЗавершённыеЗаказы>
    <SLAВСрок>${data.slaOnTrack}</SLAВСрок>
    <SLAПодРиском>${data.slaAtRisk}</SLAПодРиском>
    <SLAПросрочено>${data.slaOverdue}</SLAПросрочено>
  </Сводка>
  <КлючевыеПоказатели>
${kpiItems}
  </КлючевыеПоказатели>
  ${compItems ? `<СравнениеСПредыдущимПериодом>\n${compItems}\n  </СравнениеСПредыдущимПериодом>` : ''}
  ${insightItems ? `<УправленческиеВыводы>\n${insightItems}\n  </УправленческиеВыводы>` : ''}
</ОбменДанными>`;

  downloadFile(xml, `${filename}_1C`, 'xml', 'application/xml');
}

// --- Analytics exports ---

export interface AnalyticsSnapshot {
  kpis: KpiMetric[];
  comparisons: Record<string, { delta: number; percent: number; isPositive: boolean }>;
  currentRevenue: number;
  currentAvgTime: number;
  technicianKpis: TechnicianKpi[];
  technicianPlanFact: TechnicianPlanFact[];
  deviceStats: { label: string; total: number; completed: number; revenue: number }[];
  customerStats: { name: string; ordersCount: number; revenue: number }[];
}

export function exportAnalyticsToCSV(data: AnalyticsSnapshot, filename = 'kpi-analytics'): void {
  const now = new Date().toLocaleString('ru-RU');
  const lines: string[] = [];

  lines.push(`Детальная аналитика сервисного центра,${escapeCSV(now)}`);
  lines.push('');

  // Summary
  lines.push('=== Сводка ===');
  lines.push(`Выручка,${escapeCSV(formatCurrency(data.currentRevenue))}`);
  lines.push(`Среднее время выполнения,${data.currentAvgTime.toFixed(1)} ч`);
  if (data.comparisons) {
    for (const [key, comp] of Object.entries(data.comparisons)) {
      lines.push([
        escapeCSV(comparisonLabel(key)),
        `${comp.isPositive ? '+' : ''}${comp.percent.toFixed(1)}%`,
        `${comp.delta >= 0 ? '+' : ''}${Math.round(comp.delta).toLocaleString('ru-RU')}`,
      ].join(','));
    }
  }
  lines.push('');

  // KPI Metrics
  if (data.kpis.length > 0) {
    lines.push('=== Ключевые показатели KPI ===');
    lines.push('Показатель,Факт,План,Отклонение,Статус');
    for (const kpi of data.kpis) {
      lines.push([
        escapeCSV(kpi.name),
        escapeCSV(formatMetricValue(kpi.fact, kpi.unit)),
        escapeCSV(formatMetricValue(kpi.plan, kpi.unit)),
        `${kpi.deviationPercent >= 0 ? '+' : ''}${kpi.deviationPercent.toFixed(1)}%`,
        escapeCSV(statusText(kpi.status)),
      ].join(','));
    }
    lines.push('');
  }

  // Technician plan/fact
  if (data.technicianPlanFact.length > 0) {
    lines.push('=== План/факт по сотрудникам ===');
    lines.push('Сотрудник,План выручка,Факт выручка,Выполнение %,План заказы,Факт заказы,Выполнение %');
    for (const t of data.technicianPlanFact) {
      lines.push([
        escapeCSV(t.technicianName),
        escapeCSV(formatCurrency(t.plannedRevenue)),
        escapeCSV(formatCurrency(t.actualRevenue)),
        `${t.revenueExecution.toFixed(1)}%`,
        String(t.plannedCompletedOrders),
        String(t.actualCompletedOrders),
        `${t.ordersExecution.toFixed(1)}%`,
      ].join(','));
    }
    lines.push('');
  }

  // Device breakdown
  if (data.deviceStats.length > 0) {
    lines.push('=== Распределение по типам устройств ===');
    lines.push('Тип устройства,Всего,Завершено,Выручка');
    for (const d of data.deviceStats) {
      lines.push([
        escapeCSV(d.label),
        String(d.total),
        String(d.completed),
        escapeCSV(formatCurrency(d.revenue)),
      ].join(','));
    }
    lines.push('');
  }

  // Top customers
  if (data.customerStats.length > 0) {
    lines.push('=== Топ клиентов ===');
    lines.push('Клиент,Заказов,Выручка');
    for (const c of data.customerStats) {
      lines.push([
        escapeCSV(c.name),
        String(c.ordersCount),
        escapeCSV(formatCurrency(c.revenue)),
      ].join(','));
    }
    lines.push('');
  }

  downloadFile(lines.join('\n'), filename, 'csv', 'text/csv');
}

export function exportAnalyticsToPDF(data: AnalyticsSnapshot, period: DashboardPeriod): void {
  const periodLabel = getPeriodLabel(period);
  const now = new Date().toLocaleString('ru-RU');

  const compRows = data.comparisons
    ? Object.entries(data.comparisons).map(
        ([key, comp]) => `<tr>
      <td style="padding:6px 12px;border:1px solid #e2e8f0;font-size:13px;">${comparisonLabel(key)}</td>
      <td style="padding:6px 12px;border:1px solid #e2e8f0;text-align:center;font-size:13px;color:${comp.isPositive ? '#10b981' : '#ef4444'}">${comp.isPositive ? '↑' : '↓'} ${Math.abs(comp.percent).toFixed(1)}%</td>
      <td style="padding:6px 12px;border:1px solid #e2e8f0;text-align:center;font-size:13px;">${comp.delta >= 0 ? '+' : ''}${Math.round(comp.delta).toLocaleString('ru-RU')}</td>
    </tr>`,
      ).join('')
    : '';

  const kpiRows = data.kpis.map(
    (kpi) => `<tr>
      <td style="padding:8px 12px;border:1px solid #e2e8f0;font-weight:600;font-size:13px;">${kpi.name}</td>
      <td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:center;font-size:13px;">${formatMetricValue(kpi.fact, kpi.unit)}</td>
      <td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:center;font-size:13px;">${formatMetricValue(kpi.plan, kpi.unit)}</td>
      <td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:center;font-size:13px;color:${kpi.deviationPercent >= 0 ? '#10b981' : '#ef4444'}">${kpi.deviationPercent >= 0 ? '+' : ''}${kpi.deviationPercent.toFixed(1)}%</td>
      <td style="padding:8px 12px;border:1px solid #e2e8f0;text-align:center;font-size:13px;color:${statusColor(kpi.status)};font-weight:600;">${statusText(kpi.status)}</td>
    </tr>`,
  ).join('');

  const techRows = data.technicianPlanFact.map(
    (t) => `<tr>
      <td style="padding:6px 12px;border:1px solid #e2e8f0;font-size:13px;">${escapeXML(t.technicianName)}</td>
      <td style="padding:6px 12px;border:1px solid #e2e8f0;text-align:center;font-size:13px;">${formatCurrency(t.plannedRevenue)}</td>
      <td style="padding:6px 12px;border:1px solid #e2e8f0;text-align:center;font-size:13px;">${formatCurrency(t.actualRevenue)}</td>
      <td style="padding:6px 12px;border:1px solid #e2e8f0;text-align:center;font-size:13px;">${t.revenueExecution.toFixed(1)}%</td>
      <td style="padding:6px 12px;border:1px solid #e2e8f0;text-align:center;font-size:13px;">${t.actualCompletedOrders}/${t.plannedCompletedOrders}</td>
      <td style="padding:6px 12px;border:1px solid #e2e8f0;text-align:center;font-size:13px;">${t.ordersExecution.toFixed(1)}%</td>
    </tr>`,
  ).join('');

  const deviceRows = data.deviceStats.map(
    (d) => `<tr>
      <td style="padding:6px 12px;border:1px solid #e2e8f0;font-size:13px;">${escapeXML(d.label)}</td>
      <td style="padding:6px 12px;border:1px solid #e2e8f0;text-align:center;font-size:13px;">${d.total}</td>
      <td style="padding:6px 12px;border:1px solid #e2e8f0;text-align:center;font-size:13px;">${d.completed}</td>
      <td style="padding:6px 12px;border:1px solid #e2e8f0;text-align:center;font-size:13px;">${formatCurrency(d.revenue)}</td>
    </tr>`,
  ).join('');

  const customerRows = data.customerStats.map(
    (c) => `<tr>
      <td style="padding:6px 12px;border:1px solid #e2e8f0;font-size:13px;">${escapeXML(c.name)}</td>
      <td style="padding:6px 12px;border:1px solid #e2e8f0;text-align:center;font-size:13px;">${c.ordersCount}</td>
      <td style="padding:6px 12px;border:1px solid #e2e8f0;text-align:center;font-size:13px;">${formatCurrency(c.revenue)}</td>
    </tr>`,
  ).join('');

  const html = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>Детальная аналитика</title>
<style>
body{font-family:'DejaVu Sans',Arial,sans-serif;padding:30px;font-size:12px;color:#1e293b;}
h1{text-align:center;font-size:22px;margin-bottom:4px;}
.subtitle{text-align:center;color:#64748b;font-size:14px;margin-bottom:24px;}
h2{font-size:16px;margin-top:24px;margin-bottom:12px;padding-bottom:6px;border-bottom:2px solid #3b82f6;}
table{width:100%;border-collapse:collapse;margin-bottom:16px;}
th{background:#f1f5f9;font-weight:700;font-size:13px;padding:8px 12px;border:1px solid #e2e8f0;text-align:left;}
.summary{display:flex;justify-content:space-between;gap:16px;margin-bottom:16px;}
.summary-item{flex:1;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px;text-align:center;}
.summary-value{font-size:20px;font-weight:700;color:#1e293b;}
.summary-label{font-size:12px;color:#64748b;margin-top:4px;}
@media print{body{margin:0;}@page{margin:1.5cm;}}
</style></head>
<body>
  <h1>Детальная аналитика сервисного центра</h1>
  <p class="subtitle">Период: ${periodLabel} • Сформирован: ${now}</p>

  <div class="summary">
    <div class="summary-item">
      <div class="summary-value">${formatCurrency(data.currentRevenue)}</div>
      <div class="summary-label">Выручка</div>
    </div>
    <div class="summary-item">
      <div class="summary-value">${data.currentAvgTime.toFixed(1)} ч</div>
      <div class="summary-label">Ср. время выполнения</div>
    </div>
  </div>

  ${compRows ? `<h2>Сравнение с предыдущим периодом</h2>
  <table><thead><tr><th>Показатель</th><th style="text-align:center;">Изменение</th><th style="text-align:center;">Абсолютное</th></tr></thead>
  <tbody>${compRows}</tbody></table>` : ''}

  ${data.kpis.length ? `<h2>Ключевые показатели KPI</h2>
  <table><thead><tr><th>Показатель</th><th style="text-align:center;">Факт</th><th style="text-align:center;">План</th><th style="text-align:center;">Отклонение</th><th style="text-align:center;">Статус</th></tr></thead>
  <tbody>${kpiRows}</tbody></table>` : ''}

  ${data.technicianPlanFact.length ? `<h2>План/факт по сотрудникам</h2>
  <table><thead><tr><th>Сотрудник</th><th style="text-align:center;">План выручка</th><th style="text-align:center;">Факт выручка</th><th style="text-align:center;">Выполнение</th><th style="text-align:center;">Заказы</th><th style="text-align:center;">Выполнение</th></tr></thead>
  <tbody>${techRows}</tbody></table>` : ''}

  ${data.deviceStats.length ? `<h2>Распределение по типам устройств</h2>
  <table><thead><tr><th>Тип</th><th style="text-align:center;">Всего</th><th style="text-align:center;">Завершено</th><th style="text-align:center;">Выручка</th></tr></thead>
  <tbody>${deviceRows}</tbody></table>` : ''}

  ${data.customerStats.length ? `<h2>Топ клиентов</h2>
  <table><thead><tr><th>Клиент</th><th style="text-align:center;">Заказов</th><th style="text-align:center;">Выручка</th></tr></thead>
  <tbody>${customerRows}</tbody></table>` : ''}

  <div style="text-align:center;color:#94a3b8;font-size:11px;margin-top:32px;border-top:1px solid #e2e8f0;padding-top:12px;">
    Детальная аналитика — сервисный центр • Отчёт сгенерирован автоматически
  </div>
</body></html>`;

  openPrintWindow(html);
}

export function exportAnalyticsTo1C(data: AnalyticsSnapshot, filename = 'kpi-analytics'): void {
  const techItems = data.technicianPlanFact.map(
    (t) => `    <Сотрудник>
      <ФИО>${escapeXML(t.technicianName)}</ФИО>
      <ПланВыручка>${t.plannedRevenue}</ПланВыручка>
      <ФактВыручка>${t.actualRevenue}</ФактВыручка>
      <ВыполнениеВыручка>${t.revenueExecution.toFixed(1)}</ВыполнениеВыручка>
      <ПланЗаказы>${t.plannedCompletedOrders}</ПланЗаказы>
      <ФактЗаказы>${t.actualCompletedOrders}</ФактЗаказы>
      <ВыполнениеЗаказы>${t.ordersExecution.toFixed(1)}</ВыполнениеЗаказы>
    </Сотрудник>`,
  ).join('\n');

  const deviceItems = data.deviceStats.map(
    (d) => `    <ТипУстройства>
      <Наименование>${escapeXML(d.label)}</Наименование>
      <Всего>${d.total}</Всего>
      <Завершено>${d.completed}</Завершено>
      <Выручка>${d.revenue}</Выручка>
    </ТипУстройства>`,
  ).join('\n');

  const customerItems = data.customerStats.map(
    (c) => `    <Клиент>
      <Наименование>${escapeXML(c.name)}</Наименование>
      <Заказов>${c.ordersCount}</Заказов>
      <Выручка>${c.revenue}</Выручка>
    </Клиент>`,
  ).join('\n');

  const kpiItems = data.kpis.map(
    (kpi) => `    <Показатель>
      <Наименование>${escapeXML(kpi.name)}</Наименование>
      <Факт>${kpi.fact}</Факт>
      <План>${kpi.plan}</План>
      <ОтклонениеПроцент>${kpi.deviationPercent.toFixed(1)}</ОтклонениеПроцент>
      <Статус>${kpi.status}</Статус>
    </Показатель>`,
  ).join('\n');

  const compItems = data.comparisons && Object.keys(data.comparisons).length > 0
    ? Object.entries(data.comparisons).map(
        ([key, comp]) => `    <Сравнение>
      <Показатель>${escapeXML(comparisonLabel(key))}</Показатель>
      <ИзменениеПроцент>${comp.percent.toFixed(1)}</ИзменениеПроцент>
      <Абсолютное>${Math.round(comp.delta)}</Абсолютное>
      <Положительное>${comp.isPositive ? 'Да' : 'Нет'}</Положительное>
    </Сравнение>`,
      ).join('\n')
    : '';

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<ОбменДанными>
  <ВерсияФормата>1.1</ВерсияФормата>
  <Тип>ДетальнаяАналитика</Тип>
  <ДатаФормирования>${new Date().toISOString()}</ДатаФормирования>
  <Сводка>
    <Выручка>${data.currentRevenue}</Выручка>
    <СреднееВремяВыполнения>${data.currentAvgTime.toFixed(1)}</СреднееВремяВыполнения>
  </Сводка>
  ${compItems ? `<СравнениеСПредыдущимПериодом>\n${compItems}\n  </СравнениеСПредыдущимПериодом>` : ''}
  ${kpiItems ? `<КлючевыеПоказатели>\n${kpiItems}\n  </КлючевыеПоказатели>` : ''}
  ${techItems ? `<Сотрудники>\n${techItems}\n  </Сотрудники>` : ''}
  ${deviceItems ? `<ТипыУстройств>\n${deviceItems}\n  </ТипыУстройств>` : ''}
  ${customerItems ? `<Клиенты>\n${customerItems}\n  </Клиенты>` : ''}
</ОбменДанными>`;

  downloadFile(xml, `${filename}_1C`, 'xml', 'application/xml');
}
