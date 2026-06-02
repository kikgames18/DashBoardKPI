import { describe, it, expect } from 'vitest';
import {
  getPeriodStart,
  getPeriodLabel,
  filterOrdersByPeriod,
  filterFeedbackByPeriod,
  aggregateOrdersByPeriod,
  calculateComparison,
  buildKpiMetrics,
  buildKpiInsights,
  buildTechnicianKpis,
  buildTechnicianPlanFact,
  buildRevenuePlanMap,
  calculatePlannedValue,
  getDeviceTypeLabel,
  getStatusLabel,
  getPriorityLabel,
  KPI_DEFINITIONS,
  type DashboardPeriod,
} from './kpi';
import type { ServiceOrder, Feedback, Technician, RevenuePlanRecord } from './api';

const DAY_MS = 24 * 60 * 60 * 1000;

function makeDate(daysAgo: number): string {
  const d = new Date();
  d.setTime(d.getTime() - daysAgo * DAY_MS);
  d.setHours(10, 0, 0, 0);
  return d.toISOString();
}

function makeOrder(overrides: Partial<ServiceOrder> = {}): ServiceOrder {
  return {
    id: 'order-' + Math.random().toString(36).slice(2),
    order_number: 'ORD-001',
    customer_name: 'Иванов',
    customer_phone: '79001234567',
    device_type: 'computer',
    device_brand: 'Dell',
    device_model: 'XPS',
    issue_description: 'Не включается',
    status: 'completed',
    priority: 'normal',
    received_date: makeDate(1),
    completed_date: makeDate(0.5),
    estimated_cost: 1000,
    final_cost: 1500,
    technician_name: 'Петров',
    assigned_to: 'tech-1',
    ...overrides,
  };
}

function makeFeedback(overrides: Partial<Feedback> = {}): Feedback {
  return {
    id: 'fb-' + Math.random().toString(36).slice(2),
    order_id: 'order-1',
    technician_id: 'tech-1',
    technician_name: null,
    rating: 5,
    comment: 'Отлично',
    created_at: makeDate(1),
    ...overrides,
  };
}

function makeTechnician(overrides: Partial<Technician> = {}): Technician {
  return {
    id: 'tech-' + Math.random().toString(36).slice(2),
    full_name: 'Петров А.В.',
    specialization: 'computer',
    hire_date: '2024-01-15',
    is_active: true,
    ...overrides,
  };
}

describe('KPI definitions', () => {
  it('contains 5 metric definitions', () => {
    expect(KPI_DEFINITIONS).toHaveLength(5);
    const keys = KPI_DEFINITIONS.map((d) => d.key);
    expect(keys).toEqual([
      'revenue',
      'completed_orders',
      'sla_compliance',
      'avg_completion_hours',
      'avg_rating',
    ]);
  });

  it('revenue definition has correct unit and target', () => {
    const rev = KPI_DEFINITIONS.find((d) => d.key === 'revenue');
    expect(rev).toBeDefined();
    expect(rev!.unit).toBe('₽');
    expect(rev!.target).toBe(0);
  });

  it('avg_completion_hours is inverse metric', () => {
    const avg = KPI_DEFINITIONS.find((d) => d.key === 'avg_completion_hours');
    expect(avg!.inverse).toBe(true);
  });
});

describe('getPeriodLabel', () => {
  it.each([
    ['7', '7 дней'],
    ['30', '30 дней'],
    ['90', '90 дней'],
    ['365', '12 месяцев'],
  ] as [DashboardPeriod, string][])('returns correct label for %s', (period, expected) => {
    expect(getPeriodLabel(period)).toBe(expected);
  });
});

describe('getPeriodStart', () => {
  it('returns date 6 days ago for 7-day period', () => {
    const now = new Date('2025-06-15T12:00:00');
    const start = getPeriodStart('7', now);
    expect(start.getDate()).toBe(9); // 15 - 6 = 9
  });

  it('returns date 29 days ago for 30-day period', () => {
    const now = new Date('2025-06-30T12:00:00');
    const start = getPeriodStart('30', now);
    expect(start.getDate()).toBe(1); // 30 - 29 = 1
  });

  it('returns date 1 year ago for 365-day period', () => {
    const now = new Date('2025-06-15T12:00:00');
    const start = getPeriodStart('365', now);
    expect(start.getFullYear()).toBe(2024);
    expect(start.getMonth()).toBe(5);
    expect(start.getDate()).toBe(15);
  });

  it('resets hours to midnight', () => {
    const now = new Date('2025-06-15T23:59:59');
    const start = getPeriodStart('7', now);
    expect(start.getHours()).toBe(0);
    expect(start.getMinutes()).toBe(0);
    expect(start.getSeconds()).toBe(0);
  });
});

describe('filterOrdersByPeriod', () => {
  it('includes orders within the period', () => {
    const orders = [
      makeOrder({ received_date: makeDate(1) }),
      makeOrder({ received_date: makeDate(10) }),
    ];
    const filtered = filterOrdersByPeriod(orders, '7');
    expect(filtered).toHaveLength(1);
  });

  it('excludes orders in the future', () => {
    const orders = [makeOrder({ received_date: new Date(Date.now() + DAY_MS).toISOString() })];
    const filtered = filterOrdersByPeriod(orders, '7');
    expect(filtered).toHaveLength(0);
  });

  it('returns all orders for 365-day period', () => {
    const orders = [
      makeOrder({ received_date: makeDate(100) }),
      makeOrder({ received_date: makeDate(200) }),
      makeOrder({ received_date: makeDate(400) }),
    ];
    const filtered = filterOrdersByPeriod(orders, '365');
    expect(filtered).toHaveLength(2);
  });
});

describe('filterFeedbackByPeriod', () => {
  it('filters feedbacks by created_at date', () => {
    const feedbacks = [
      makeFeedback({ created_at: makeDate(1) }),
      makeFeedback({ created_at: makeDate(20) }),
    ];
    const filtered = filterFeedbackByPeriod(feedbacks, '7');
    expect(filtered).toHaveLength(1);
  });
});

describe('aggregateOrdersByPeriod', () => {
  it('aggregates by day for 7-day period', () => {
    const orders = [
      makeOrder({ received_date: makeDate(1), estimated_cost: 100 }),
      makeOrder({ received_date: makeDate(1), estimated_cost: 200 }),
      makeOrder({ received_date: makeDate(2), estimated_cost: 300 }),
    ];
    const result = aggregateOrdersByPeriod(orders, '7', (o) => Number(o.estimated_cost || 0));
    expect(result).toHaveLength(2);
    expect(result[0].value).toBe(300); // day 2
    expect(result[1].value).toBe(300); // day 1
  });

  it('aggregates by month for 365-day period', () => {
    const now = new Date();
    const d1 = new Date(now.getFullYear(), now.getMonth(), 5);
    const d2 = new Date(now.getFullYear(), now.getMonth() - 1, 10);
    const orders = [
      makeOrder({ received_date: d1.toISOString(), estimated_cost: 100 }),
      makeOrder({ received_date: d2.toISOString(), estimated_cost: 200 }),
    ];
    const result = aggregateOrdersByPeriod(orders, '365', (o) => Number(o.estimated_cost || 0));
    expect(result).toHaveLength(2);
    expect(result[0].value).toBe(200);
    expect(result[1].value).toBe(100);
  });

  it('returns empty array for no orders', () => {
    const result = aggregateOrdersByPeriod([], '30', () => 1);
    expect(result).toEqual([]);
  });
});

describe('calculateComparison', () => {
  it('calculates positive growth', () => {
    const result = calculateComparison(150, 100);
    expect(result.delta).toBe(50);
    expect(result.percent).toBe(50);
    expect(result.isPositive).toBe(true);
  });

  it('calculates negative decline', () => {
    const result = calculateComparison(80, 100);
    expect(result.delta).toBe(-20);
    expect(result.percent).toBe(-20);
    expect(result.isPositive).toBe(false);
  });

  it('handles zero previous value', () => {
    const result = calculateComparison(100, 0);
    expect(result.delta).toBe(100);
    expect(result.percent).toBe(100);
  });

  it('handles zero current value with zero previous', () => {
    const result = calculateComparison(0, 0);
    expect(result.delta).toBe(0);
    expect(result.percent).toBe(0);
  });

  it('inverts positivity for inverse metrics', () => {
    const result = calculateComparison(50, 100, true);
    expect(result.isPositive).toBe(true); // decrease is positive for inverse
  });
});

describe('buildKpiMetrics', () => {
  it('returns all 5 metrics', () => {
    const orders = [
      makeOrder({ status: 'completed', final_cost: 5000, sla_status: 'on_track' }),
      makeOrder({ status: 'completed', final_cost: 3000, sla_status: 'on_track' }),
    ];
    const metrics = buildKpiMetrics({
      orders,
      feedbacks: [makeFeedback({ rating: 4 })],
      period: '7',
      revenuePlan: [],
    });
    expect(metrics).toHaveLength(5);
  });

  it('calculates revenue correctly', () => {
    const orders = [
      makeOrder({ status: 'completed', final_cost: 2000 }),
      makeOrder({ status: 'completed', final_cost: 3000 }),
      makeOrder({ status: 'pending', final_cost: 1000 }),
    ];
    const metrics = buildKpiMetrics({
      orders,
      feedbacks: [],
      period: '7',
      revenuePlan: [],
    });
    const revenue = metrics.find((m) => m.key === 'revenue');
    expect(revenue!.fact).toBe(5000);
  });

  it('counts completed orders', () => {
    const orders = [
      makeOrder({ status: 'completed' }),
      makeOrder({ status: 'completed' }),
      makeOrder({ status: 'in_progress' }),
    ];
    const metrics = buildKpiMetrics({
      orders,
      feedbacks: [],
      period: '7',
      revenuePlan: [],
    });
    const completed = metrics.find((m) => m.key === 'completed_orders');
    expect(completed!.fact).toBe(2);
  });

  it('calculates SLA compliance percentage', () => {
    const orders = [
      makeOrder({ sla_status: 'on_track' }),
      makeOrder({ sla_status: 'overdue' }),
      makeOrder({ sla_status: 'at_risk' }),
    ];
    const metrics = buildKpiMetrics({
      orders,
      feedbacks: [],
      period: '7',
      revenuePlan: [],
    });
    const sla = metrics.find((m) => m.key === 'sla_compliance');
    expect(sla!.fact).toBeCloseTo(66.666, 1);
  });

  it('returns 100% SLA when no orders have SLA', () => {
    const orders = [makeOrder({ sla_status: null })];
    const metrics = buildKpiMetrics({
      orders,
      feedbacks: [],
      period: '7',
      revenuePlan: [],
    });
    const sla = metrics.find((m) => m.key === 'sla_compliance');
    expect(sla!.fact).toBe(100);
  });

  it('marks revenue as critical when far below plan', () => {
    const orders = [makeOrder({ status: 'completed', final_cost: 100 })];
    const revenuePlan: RevenuePlanRecord[] = [
      {
        id: 'rp-1',
        period_month: new Date().toISOString().slice(0, 7),
        planned_revenue: 10000,
        planned_orders: 10,
      },
    ];
    const metrics = buildKpiMetrics({
      orders,
      feedbacks: [],
      period: '7',
      revenuePlan,
    });
    const revenue = metrics.find((m) => m.key === 'revenue');
    expect(revenue!.status).toBe('critical');
  });

  it('marks inverse metric as critical when far above plan', () => {
    const orders = [
      makeOrder({
        status: 'completed',
        received_date: makeDate(3),
        completed_date: makeDate(0.1),
      }),
    ];
    const metrics = buildKpiMetrics({
      orders,
      feedbacks: [],
      period: '7',
      revenuePlan: [],
    });
    const time = metrics.find((m) => m.key === 'avg_completion_hours');
    // 3 days ago = 72h, completed 0.1 days ago = 2.4h. Time = 69.6h.
    // Plan = 48. 48 * 1.15 = 55.2. 69.6 > 55.2 => critical for inverse metric.
    expect(time!.fact).toBeGreaterThan(55);
    expect(time!.status).toBe('critical');
  });
});

describe('buildKpiInsights', () => {
  it('returns insight for critical revenue', () => {
    const metrics = buildKpiMetrics({
      orders: [makeOrder({ status: 'completed', final_cost: 100 })],
      feedbacks: [],
      period: '7',
      revenuePlan: [
        {
          id: 'rp-1',
          period_month: new Date().toISOString().slice(0, 7),
          planned_revenue: 10000,
          planned_orders: 10,
        },
      ],
    });
    const insights = buildKpiInsights(metrics);
    expect(insights.length).toBeGreaterThan(0);
    expect(insights[0]).toContain('Выручка существенно ниже');
  });

  it('returns positive insight when revenue is good', () => {
    const orders = [
      makeOrder({ status: 'completed', final_cost: 100000 }),
      makeOrder({ status: 'completed', final_cost: 50000 }),
    ];
    const metrics = buildKpiMetrics({
      orders,
      feedbacks: [makeFeedback({ rating: 5 })],
      period: '7',
      revenuePlan: [],
    });
    const insights = buildKpiInsights(metrics);
    expect(insights.length).toBeGreaterThan(0);
    expect(insights[0]).toContain('Выручка держится на плановом уровне или выше');
  });
});

describe('buildTechnicianKpis', () => {
  it('calculates KPI for each technician', () => {
    const tech1 = makeTechnician({ id: 't1', full_name: 'Иванов' });
    const tech2 = makeTechnician({ id: 't2', full_name: 'Петров' });
    const orders = [
      makeOrder({ assigned_to: 't1', status: 'completed', final_cost: 3000 }),
      makeOrder({ assigned_to: 't1', status: 'completed', final_cost: 2000 }),
      makeOrder({ assigned_to: 't2', status: 'in_progress' }),
    ];
    const result = buildTechnicianKpis({
      orders,
      technicians: [tech1, tech2],
      feedbacks: [],
      period: '7',
    });
    expect(result).toHaveLength(2);
    const ivanov = result.find((r) => r.name === 'Иванов');
    expect(ivanov!.totalOrders).toBe(2);
    expect(ivanov!.completedOrders).toBe(2);
    expect(ivanov!.revenue).toBe(5000);
    expect(ivanov!.completionRate).toBe(100);
  });

  it('filters out technicians with no activity', () => {
    const tech = makeTechnician({ id: 't1' });
    const result = buildTechnicianKpis({
      orders: [],
      technicians: [tech],
      feedbacks: [],
      period: '7',
    });
    expect(result).toHaveLength(0);
  });

  it('sorts by revenue descending', () => {
    const t1 = makeTechnician({ id: 't1' });
    const t2 = makeTechnician({ id: 't2' });
    const orders = [
      makeOrder({ assigned_to: 't2', status: 'completed', final_cost: 10000 }),
      makeOrder({ assigned_to: 't1', status: 'completed', final_cost: 5000 }),
    ];
    const result = buildTechnicianKpis({
      orders,
      technicians: [t1, t2],
      feedbacks: [],
      period: '7',
    });
    expect(result[0].name).toBe('Петров А.В.'); // t2 gets default name
    expect(result[0].revenue).toBe(10000);
  });
});

describe('buildTechnicianPlanFact', () => {
  it('calculates execution percentage', () => {
    const techKpis = [
      {
        id: 't1',
        name: 'Иванов',
        totalOrders: 10,
        completedOrders: 8,
        revenue: 80000,
        avgCompletionHours: 24,
        slaCompliance: 90,
        avgRating: 4.5,
        feedbackCount: 5,
        completionRate: 80,
      },
    ];
    const revenuePlan: RevenuePlanRecord[] = [
      {
        id: 'rp-1',
        period_month: new Date().toISOString().slice(0, 7),
        planned_revenue: 100000,
        planned_orders: 10,
      },
    ];
    const result = buildTechnicianPlanFact({
      technicianKpis: techKpis,
      revenuePlan,
      period: '7',
    });
    expect(result).toHaveLength(1);
    expect(result[0].revenueExecution).toBe(80); // 80000 / 100000 * 100
    expect(result[0].ordersExecution).toBe(80); // 8 / 10 * 100
  });

  it('returns empty array when no active technicians', () => {
    const result = buildTechnicianPlanFact({
      technicianKpis: [],
      revenuePlan: [],
      period: '7',
    });
    expect(result).toEqual([]);
  });
});

describe('buildRevenuePlanMap', () => {
  it('creates a map keyed by period_month', () => {
    const records: RevenuePlanRecord[] = [
      {
        id: '1',
        period_month: '2025-06',
        planned_revenue: 100000,
        planned_orders: 50,
      },
      {
        id: '2',
        period_month: '2025-07',
        planned_revenue: 120000,
        planned_orders: 60,
      },
    ];
    const map = buildRevenuePlanMap(records);
    expect(map['2025-06'].planned_revenue).toBe(100000);
    expect(map['2025-07'].planned_orders).toBe(60);
  });
});

describe('calculatePlannedValue', () => {
  it('sums planned revenue for months overlapping the period', () => {
    const now = new Date();
    const monthStr = now.toISOString().slice(0, 7);
    const records: RevenuePlanRecord[] = [
      {
        id: '1',
        period_month: monthStr,
        planned_revenue: 50000,
        planned_orders: 10,
      },
    ];
    const value = calculatePlannedValue('30', records, 'planned_revenue');
    expect(value).toBe(50000);
  });

  it('returns 0 for empty records', () => {
    expect(calculatePlannedValue('30', [], 'planned_revenue')).toBe(0);
  });
});

describe('label helpers', () => {
  it('getDeviceTypeLabel returns Russian names', () => {
    expect(getDeviceTypeLabel('computer')).toBe('Компьютеры');
    expect(getDeviceTypeLabel('laptop')).toBe('Ноутбуки');
    expect(getDeviceTypeLabel('unknown')).toBe('unknown');
  });

  it('getStatusLabel returns Russian names', () => {
    expect(getStatusLabel('completed')).toBe('Завершено');
    expect(getStatusLabel('pending')).toBe('Ожидает');
    expect(getStatusLabel('unknown')).toBe('unknown');
  });

  it('getPriorityLabel returns Russian names', () => {
    expect(getPriorityLabel('low')).toBe('Низкий');
    expect(getPriorityLabel('urgent')).toBe('Срочный');
    expect(getPriorityLabel('unknown')).toBe('unknown');
  });
});
