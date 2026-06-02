import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Download,
  Package,
  RefreshCw,
  Users,
  X,
} from 'lucide-react';
import { Feedback, InventoryPart, RevenuePlanRecord, ServiceOrder, Technician, api } from '../lib/api';
import {
  DashboardPeriod,
  aggregateOrdersByPeriod,
  buildKpiMetrics,
  buildTechnicianKpis,
  buildTechnicianPlanFact,
  calculateComparison,
  filterOrdersByPeriod,
  getDeviceTypeLabel,
  getPriorityLabel,
  getStatusLabel,
} from '../lib/kpi';
import { BarChart } from '../components/charts/BarChart';
import { DonutChart } from '../components/charts/DonutChart';
import { PieChart } from '../components/charts/PieChart';

import { GlassCard } from '../components/GlassCard';
import { EnhancedButton } from '../components/EnhancedButton';
import { useToastContext } from '../contexts/ToastContext';
import { exportAnalyticsToCSV, exportAnalyticsToPDF, exportAnalyticsTo1C } from '../utils/export';

const PERIODS: DashboardPeriod[] = ['7', '30', '90', '365'];

type DrillDownType = 'technician' | 'device' | 'customer';

interface DrillDownState {
  type: DrillDownType;
  title: string;
  subtitle: string;
  orders: ServiceOrder[];
}

function formatCurrency(value: number) {
  return `${Math.round(value).toLocaleString('ru-RU')} ₽`;
}

function getPeriodLabel(period: DashboardPeriod) {
  return { '7': '7 дней', '30': '30 дней', '90': '90 дней', '365': '12 месяцев', 'custom': 'Произвольно' }[period] || 'Произвольно';
}

function getRange(period: DashboardPeriod, offset = 0) {
  const now = new Date();
  const days = Number(period);
  const end = new Date(now);
  end.setDate(end.getDate() - offset * days);
  end.setHours(23, 59, 59, 999);
  const start = new Date(end);
  start.setDate(start.getDate() - days + 1);
  start.setHours(0, 0, 0, 0);
  return { start, end };
}

function filterOrdersByRange(orders: ServiceOrder[], start: Date, end: Date) {
  return orders.filter((order) => {
    const date = new Date(order.received_date);
    return date >= start && date <= end;
  });
}

function ActivityHeatmap({ orders, period }: { orders: ServiceOrder[]; period: DashboardPeriod }) {
  const heatmapRef = useRef<HTMLDivElement>(null);
  const [cellSize, setCellSize] = useState(14);

  const range = getRange(period, 0);
  const start = range.start;
  const end = range.end;

  const dayCounts = new Map<string, number>();
  for (const order of orders) {
    const key = new Date(order.received_date).toISOString().split('T')[0];
    dayCounts.set(key, (dayCounts.get(key) || 0) + 1);
  }

  const allDays: Date[] = [];
  const cur = new Date(start);
  while (cur <= end) {
    allDays.push(new Date(cur));
    cur.setDate(cur.getDate() + 1);
  }

  const maxCount = Math.max(...Array.from(dayCounts.values()), 1);

  const getColor = (count: number) => {
    if (count === 0) return 'var(--bg-muted)';
    const ratio = count / maxCount;
    if (ratio <= 0.25) return '#9be9a8';
    if (ratio <= 0.5) return '#40c463';
    if (ratio <= 0.75) return '#30a14e';
    return '#216e39';
  };

  const getCountLabel = (count: number) => {
    if (count === 0) return 'Нет заказов';
    return `${count} ${count === 1 ? 'заказ' : count < 5 ? 'заказа' : 'заказов'}`;
  };

  const firstDow = allDays[0].getDay();
  const padBefore = firstDow === 0 ? 6 : firstDow - 1;
  const padded: (Date | null)[] = Array.from({ length: padBefore }, () => null);
  for (const d of allDays) padded.push(d);

  const lastDow = allDays[allDays.length - 1].getDay();
  const padAfter = lastDow === 0 ? 0 : 7 - lastDow;
  for (let i = 0; i < padAfter; i++) padded.push(null);

  const weeks: (Date | null)[][] = [];
  for (let i = 0; i < padded.length; i += 7) {
    weeks.push(padded.slice(i, i + 7));
  }

  const monthLabels: { label: string; col: number }[] = [];
  let lastMonth = -1;
  weeks.forEach((week, wi) => {
    for (const day of week) {
      if (!day) continue;
      const m = day.getMonth();
      if (m !== lastMonth) {
        monthLabels.push({ label: ['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'][m], col: wi });
        lastMonth = m;
      }
      break;
    }
  });

  const GAP = 4;
  const padRight = 20;

  useEffect(() => {
    const el = heatmapRef.current;
    if (!el || weeks.length === 0) return;
    const observer = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width ?? 600;
      const avail = w - 50;
      const cols = weeks.length;
      const cell = Math.max(10, Math.min(24, Math.floor((avail - (cols - 1) * GAP) / cols)));
      setCellSize(cell);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [weeks.length]);

  const colW = cellSize + GAP;
  const rowH = cellSize + GAP;
  const svgW = weeks.length * colW + 40 + padRight;
  const svgH = 7 * rowH + 24;

  return (
    <GlassCard className="min-w-0 overflow-x-auto p-4">
      <div className="mb-3 flex items-center gap-2">
        <Activity className="h-4 w-4 text-[color:var(--accent)]" />
        <h2 className="text-sm font-semibold text-[color:var(--text-primary)]">Активность по дням</h2>
      </div>
      {orders.length > 0 ? (
        <div ref={heatmapRef}>
          <div className="overflow-x-auto overflow-y-hidden">
            <svg width={svgW} height={svgH} className="min-w-0">
              {monthLabels.map((ml) => (
                <text
                  key={ml.col}
                  x={ml.col * colW + 40}
                  y={12}
                  fontSize={Math.max(9, Math.min(12, cellSize * 0.7))}
                  fill="var(--text-muted)"
                >
                  {ml.label}
                </text>
              ))}
              {['Пн','','Ср','','Пт','',''].map((label, ri) => (
                <text
                  key={ri}
                  x={0}
                  y={ri * rowH + 32}
                  fontSize={Math.max(8, Math.min(11, cellSize * 0.65))}
                  fill="var(--text-muted)"
                  textAnchor="end"
                >
                  {label}
                </text>
              ))}
              {weeks.map((week, wi) =>
                week.map((day, ri) => {
                  const key = day ? day.toISOString().split('T')[0] : '';
                  const count = key ? dayCounts.get(key) || 0 : 0;
                  const color = day ? getColor(count) : 'transparent';
                  const title = day
                    ? `${day.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })} — ${getCountLabel(count)}`
                    : '';
                  return (
                    <rect
                      key={`${wi}-${ri}`}
                      x={wi * colW + 40}
                      y={ri * rowH + 20}
                      width={cellSize}
                      height={cellSize}
                      rx={3}
                      fill={color}
                    >
                      <title>{title}</title>
                    </rect>
                  );
                }),
              )}
            </svg>
          </div>
        </div>
      ) : (
        <div className="py-8 text-center text-xs text-[color:var(--text-secondary)]">Нет данных за выбранный период.</div>
      )}
      <div className="mt-2 flex items-center justify-end gap-1 text-xs text-[color:var(--text-muted)]">
        <span>Меньше</span>
        {['var(--bg-muted)', '#9be9a8', '#40c463', '#30a14e', '#216e39'].map((c) => (
          <span key={c} className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: c }} />
        ))}
        <span>Больше</span>
      </div>
    </GlassCard>
  );
}

export function AnalyticsPage() {
  const { success } = useToastContext();
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [revenuePlan, setRevenuePlan] = useState<RevenuePlanRecord[]>([]);
  const [inventoryParts, setInventoryParts] = useState<InventoryPart[]>([]);
  const [loading, setLoading] = useState(true);
  const [comparisonPeriod, setComparisonPeriod] = useState<DashboardPeriod>(() => {
    const saved = localStorage.getItem('analyticsPeriod');
    return (saved && ['7','30','90','365'].includes(saved)) ? (saved as DashboardPeriod) : '30';
  });
  const [drillDown, setDrillDown] = useState<DrillDownState | null>(null);

  useEffect(() => {
    void loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const currentYear = new Date().getFullYear();
      const [ordersData, techniciansData, feedbackData, revenuePlanData, partsData] = await Promise.all([
        api.getOrders(),
        api.getTechnicians(),
        api.getAllFeedbacks().catch(() => []),
        api.getRevenuePlan(currentYear).catch(() => []),
        api.getInventoryParts().catch(() => []),
      ]);

      setOrders(ordersData || []);
      setTechnicians(techniciansData || []);
      setFeedbacks(feedbackData || []);
      setRevenuePlan(revenuePlanData || []);
      setInventoryParts(partsData || []);
    } catch (error) {
      console.error('Error loading analytics data:', error);
    } finally {
      setLoading(false);
    }
  };

  const analyticsData = useMemo(() => {
    const currentRange = getRange(comparisonPeriod, 0);
    const previousRange = getRange(comparisonPeriod, -1);
    const currentOrders = filterOrdersByRange(orders, currentRange.start, currentRange.end);
    const previousOrders = filterOrdersByRange(orders, previousRange.start, previousRange.end);
    const currentCompleted = currentOrders.filter((order) => order.status === 'completed');
    const previousCompleted = previousOrders.filter((order) => order.status === 'completed');

    const currentRevenue = currentCompleted.reduce(
      (sum, order) => sum + Number(order.final_cost || order.estimated_cost || 0),
      0,
    );
    const previousRevenue = previousCompleted.reduce(
      (sum, order) => sum + Number(order.final_cost || order.estimated_cost || 0),
      0,
    );

    const currentAvgTime =
      currentCompleted.length > 0
        ? currentCompleted.reduce((sum, order) => {
            if (!order.completed_date) return sum;
            return (
              sum +
              (new Date(order.completed_date).getTime() - new Date(order.received_date).getTime()) /
                (1000 * 60 * 60)
            );
          }, 0) / currentCompleted.length
        : 0;

    const previousAvgTime =
      previousCompleted.length > 0
        ? previousCompleted.reduce((sum, order) => {
            if (!order.completed_date) return sum;
            return (
              sum +
              (new Date(order.completed_date).getTime() - new Date(order.received_date).getTime()) /
                (1000 * 60 * 60)
            );
          }, 0) / previousCompleted.length
        : 0;

    const kpis = buildKpiMetrics({ orders, feedbacks, period: comparisonPeriod, revenuePlan, technicians });
    const technicianKpis = buildTechnicianKpis({
      orders,
      technicians,
      feedbacks,
      period: comparisonPeriod,
    });
    const technicianPlanFact = buildTechnicianPlanFact({
      technicianKpis,
      revenuePlan,
      period: comparisonPeriod,
    });

    const monthlyOrders = aggregateOrdersByPeriod(
      filterOrdersByPeriod(orders, '365'),
      '365',
      () => 1,
    );
    const monthlyRevenue = aggregateOrdersByPeriod(
      filterOrdersByPeriod(orders, '365').filter((order) => order.status === 'completed'),
      '365',
      (order) => Number(order.final_cost || order.estimated_cost || 0),
    );

    const deviceStats = Object.values(
      currentOrders.reduce<
        Record<
          string,
          {
            label: string;
            total: number;
            completed: number;
            revenue: number;
            orders: ServiceOrder[];
          }
        >
      >((acc, order) => {
        const key = order.device_type || 'other';
        if (!acc[key]) {
          acc[key] = {
            label: getDeviceTypeLabel(key),
            total: 0,
            completed: 0,
            revenue: 0,
            orders: [],
          };
        }
        acc[key].total += 1;
        acc[key].orders.push(order);
        if (order.status === 'completed') {
          acc[key].completed += 1;
          acc[key].revenue += Number(order.final_cost || order.estimated_cost || 0);
        }
        return acc;
      }, {}),
    ).sort((a, b) => b.revenue - a.revenue);

    const customerStats = Object.values(
      currentOrders.reduce<
        Record<
          string,
          { name: string; ordersCount: number; revenue: number; orders: ServiceOrder[] }
        >
      >((acc, order) => {
        const key = order.customer_name || 'Клиент без имени';
        if (!acc[key]) {
          acc[key] = { name: key, ordersCount: 0, revenue: 0, orders: [] };
        }
        acc[key].ordersCount += 1;
        acc[key].orders.push(order);
        if (order.status === 'completed') {
          acc[key].revenue += Number(order.final_cost || order.estimated_cost || 0);
        }
        return acc;
      }, {}),
    )
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    return {
      currentOrders,
      currentCompleted,
      comparisons: {
        orders: calculateComparison(currentOrders.length, previousOrders.length),
        revenue: calculateComparison(currentRevenue, previousRevenue),
        avgTime: calculateComparison(currentAvgTime, previousAvgTime, true),
      },
      currentRevenue,
      currentAvgTime,
      kpis,
      technicianKpis,
      technicianPlanFact,
      monthlyOrders,
      monthlyRevenue,
      deviceStats,
      customerStats,
    };
  }, [orders, technicians, feedbacks, revenuePlan, comparisonPeriod]);

  if (loading) {
    return (
      <div className="flex min-h-[24rem] items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-[color:var(--accent)]/30 border-t-[color:var(--accent)]" />
      </div>
    );
  }

  return (
    <>
    <div className="space-y-8 p-6">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="ui-page-title">Детальная аналитика</h1>
          <p className="ui-page-subtitle max-w-3xl">
            Страница для сравнения периодов, поиска причин отклонений и анализа факторов, влияющих
            на KPI. Здесь собрана не витрина метрик, а их детальная расшифровка.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PERIODS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => { setComparisonPeriod(item); localStorage.setItem('analyticsPeriod', item); }}
              className={comparisonPeriod === item ? 'ui-chip-active' : 'ui-chip'}
            >
              {getPeriodLabel(item)}
            </button>
          ))}
          <EnhancedButton
            type="button"
            variant="secondary"
            size="sm"
            icon={RefreshCw}
            onClick={loadData}
          >
            Обновить
          </EnhancedButton>
          <EnhancedButton
            type="button"
            variant="success"
            icon={Download}
            onClick={() => {
              exportAnalyticsToCSV({ kpis: analyticsData.kpis, comparisons: analyticsData.comparisons, currentRevenue: analyticsData.currentRevenue, currentAvgTime: analyticsData.currentAvgTime, technicianKpis: analyticsData.technicianKpis, technicianPlanFact: analyticsData.technicianPlanFact, deviceStats: analyticsData.deviceStats, customerStats: analyticsData.customerStats });
              success('Экспорт CSV выполнен.');
            }}
          >
            CSV
          </EnhancedButton>
          <EnhancedButton
            type="button"
            variant="danger"
            icon={Download}
            onClick={() => {
              exportAnalyticsToPDF({ kpis: analyticsData.kpis, comparisons: analyticsData.comparisons, currentRevenue: analyticsData.currentRevenue, currentAvgTime: analyticsData.currentAvgTime, technicianKpis: analyticsData.technicianKpis, technicianPlanFact: analyticsData.technicianPlanFact, deviceStats: analyticsData.deviceStats, customerStats: analyticsData.customerStats }, comparisonPeriod);
              success('Экспорт PDF выполнен.');
            }}
          >
            PDF
          </EnhancedButton>
          <EnhancedButton
            type="button"
            variant="primary"
            icon={Download}
            onClick={() => {
              exportAnalyticsTo1C({ kpis: analyticsData.kpis, comparisons: analyticsData.comparisons, currentRevenue: analyticsData.currentRevenue, currentAvgTime: analyticsData.currentAvgTime, technicianKpis: analyticsData.technicianKpis, technicianPlanFact: analyticsData.technicianPlanFact, deviceStats: analyticsData.deviceStats, customerStats: analyticsData.customerStats });
              success('Экспорт 1С выполнен.');
            }}
          >
            1С
          </EnhancedButton>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <GlassCard className="flex h-[30rem] flex-col p-6 min-w-0 overflow-x-auto">
          <div className="mb-4 flex items-center gap-2">
            <Users className="h-5 w-5 text-[color:var(--accent)]" />
            <h2 className="ui-section-title">План / факт по сотрудникам</h2>
          </div>
          <div className="mb-3 flex items-center gap-4 text-xs text-[color:var(--text-secondary)]">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500" />
              Выручка
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-blue-500" />
              Заказы
            </span>
          </div>
          {analyticsData.technicianPlanFact.length > 0 ? (
            <div className="flex-1 space-y-3 overflow-y-auto pr-1">
              {analyticsData.technicianPlanFact.map((item) => {
                const revPct = Math.min(item.revenueExecution, 100);
                const ordPct = Math.min(item.ordersExecution, 100);
                return (
                  <div key={item.technicianId} className="flex items-center gap-3">
                    <span className="w-36 shrink-0 truncate text-sm font-medium text-[color:var(--text-primary)]">
                      {item.technicianName}
                    </span>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 rounded-full bg-[color:var(--bg-muted)] overflow-hidden">
                          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${revPct}%` }} />
                        </div>
                        <span className="w-12 text-right text-xs tabular-nums text-emerald-600 dark:text-emerald-400">{revPct.toFixed(1)}%</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 rounded-full bg-[color:var(--bg-muted)] overflow-hidden">
                          <div className="h-full rounded-full bg-blue-500" style={{ width: `${ordPct}%` }} />
                        </div>
                        <span className="w-12 text-right text-xs tabular-nums text-blue-500">{ordPct.toFixed(1)}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="ui-empty-state">Для выбранного периода пока нет данных по сотрудникам.</div>
          )}
        </GlassCard>

        <GlassCard className="p-6 min-w-0 overflow-x-auto">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-5 w-5 text-[color:var(--warning)]" />
            <h2 className="ui-section-title">Факторы выручки по типам устройств</h2>
          </div>
          {analyticsData.deviceStats.length > 0 ? (
            <PieChart
              data={analyticsData.deviceStats.map((item, i) => ({
                label: item.label,
                value: Math.round(item.revenue),
                color: ['#f59e0b', '#10b981', '#3b82f6', '#a855f7', '#ef4444'][i % 5],
              }))}
              size={240}
            />
          ) : (
            <div className="ui-empty-state">Недостаточно данных для анализа структуры выручки.</div>
          )}
        </GlassCard>
      </section>

      <section>
        <GlassCard className="p-6 min-w-0 overflow-x-auto">
          <div className="mb-5 flex items-center gap-2">
            <Package className="h-5 w-5 text-[color:var(--accent)]" />
            <h2 className="ui-section-title">Состояние склада и запчастей</h2>
            <span className="ml-auto text-xs text-[color:var(--text-muted)]">актуальные остатки</span>
          </div>

          {inventoryParts.length > 0 ? (() => {
            const totalParts = inventoryParts.length;
            const zeroStockParts = inventoryParts.filter((p) => Number(p.available_quantity || 0) === 0);
            const atMinParts = inventoryParts.filter((p) => Number(p.available_quantity || 0) === Number(p.min_quantity));
            const totalReserved = inventoryParts.reduce((s, p) => s + Number(p.reserved_quantity || 0), 0);
            const totalValue = inventoryParts.reduce((s, p) => s + Number(p.cost_price || 0) * Math.max(0, Number(p.available_quantity || 0)), 0);

            return (
              <>
                <div className="grid grid-cols-3 md:grid-cols-5 gap-3 mb-5">
                  <div className="rounded-xl bg-[color:var(--bg-muted)] p-3 text-center">
                    <p className="text-xs text-[color:var(--text-secondary)]">Номенклатура</p>
                    <p className="text-2xl font-bold text-[color:var(--text-primary)] mt-1">{totalParts}</p>
                  </div>
                  <div className="rounded-xl bg-red-50 dark:bg-red-950/30 p-3 text-center">
                    <p className="text-xs text-red-600 dark:text-red-400">Нулевой остаток</p>
                    <p className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">{zeroStockParts.length}</p>
                  </div>
                  <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 p-3 text-center">
                    <p className="text-xs text-amber-600 dark:text-amber-400">Минимум</p>
                    <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">{atMinParts.length}</p>
                  </div>
                  <div className="rounded-xl bg-blue-50 dark:bg-blue-950/30 p-3 text-center">
                    <p className="text-xs text-blue-600 dark:text-blue-400">В резерве</p>
                    <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">{totalReserved}</p>
                  </div>
                  <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 p-3 text-center">
                    <p className="text-xs text-emerald-600 dark:text-emerald-400">Стоимость склада</p>
                    <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-1">{formatCurrency(totalValue)}</p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="text-left text-[color:var(--text-secondary)]">
                        <th className="pb-2 pr-3 font-medium">Наименование</th>
                        <th className="pb-2 pr-3 font-medium">SKU</th>
                        <th className="pb-2 pr-3 font-medium text-right">Доступно</th>
                        <th className="pb-2 pr-3 font-medium text-right">Резерв</th>
                        <th className="pb-2 pr-3 font-medium text-right">Минимум</th>
                        <th className="pb-2 pr-3 font-medium text-right">Статус</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[color:var(--border-soft)]">
                      {[...inventoryParts]
                        .sort((a, b) => Number(a.available_quantity || 0) - Number(b.available_quantity || 0))
                        .map((part) => {
                        const available = Number(part.available_quantity || 0);
                        const minQty = Number(part.min_quantity || 0);
                        const isZero = available === 0;
                        const isLow = available > 0 && available < minQty;
                        const isWarning = available === minQty;
                        return (
                          <tr key={part.id} className="hover:bg-[color:var(--bg-muted)] transition-colors">
                            <td className="py-2 pr-3 text-[color:var(--text-primary)]">{part.name}</td>
                            <td className="py-2 pr-3 text-[color:var(--text-muted)]">{part.sku}</td>
                            <td className={`py-2 pr-3 text-right font-medium tabular-nums ${isZero || isLow ? 'text-red-600 dark:text-red-400' : isWarning ? 'text-amber-600 dark:text-amber-400' : 'text-[color:var(--text-primary)]'}`}>{available}</td>
                            <td className="py-2 pr-3 text-right tabular-nums text-[color:var(--text-muted)]">{Number(part.reserved_quantity || 0)}</td>
                            <td className="py-2 pr-3 text-right tabular-nums text-[color:var(--text-muted)]">{minQty}</td>
                            <td className="py-2 pr-3 text-right">
                              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                isZero ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                                  : isLow ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300'
                                    : isWarning ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                                      : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                              }`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${
                                  isZero || isLow ? 'bg-red-500' : isWarning ? 'bg-amber-500' : 'bg-emerald-500'
                                }`} />
                                {isZero ? 'Нулевой' : isLow ? 'Низкий' : isWarning ? 'Минимум' : 'Норма'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            );
          })() : (
            <div className="ui-empty-state">Данные склада не загружены.</div>
          )}
        </GlassCard>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <ActivityHeatmap orders={analyticsData.currentOrders} period={comparisonPeriod} />

        <GlassCard className="flex flex-col p-4 min-w-0 overflow-x-auto">
          <div className="mb-3 flex items-center gap-2">
            <Users className="h-4 w-4 text-[color:var(--warning)]" />
            <h2 className="text-sm font-semibold text-[color:var(--text-primary)]">Топ клиентов по выручке</h2>
          </div>
          {analyticsData.customerStats.length > 0 ? (
            <div className="space-y-1 overflow-y-auto max-h-[14rem] pr-1">
              {analyticsData.customerStats.map((item, i) => {
                const maxRev = analyticsData.customerStats[0].revenue || 1;
                const pct = (item.revenue / maxRev) * 100;
                return (
                  <div
                    key={item.name}
                    className="flex items-center gap-2 cursor-pointer rounded-lg p-1.5 transition hover:bg-[color:var(--bg-muted)]"
                    onClick={() =>
                      setDrillDown({
                        type: 'customer',
                        title: item.name,
                        subtitle: 'История заказов клиента за выбранный период',
                        orders: item.orders,
                      })
                    }
                  >
                    <span className="w-6 shrink-0 text-xs text-[color:var(--text-muted)]">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-[color:var(--text-primary)] truncate">{item.name}</span>
                        <span className="text-sm font-medium text-[color:var(--text-primary)] tabular-nums">{formatCurrency(item.revenue)}</span>
                      </div>
                      <div className="h-2 rounded-full bg-[color:var(--bg-muted)] overflow-hidden">
                        <div className="h-full rounded-full bg-amber-500" style={{ width: `${Math.max(pct, 2)}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="ui-empty-state">Недостаточно данных.</div>
          )}
        </GlassCard>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        {(() => {
          const priorityLabels: Record<string, string> = { critical: 'Критичный', high: 'Высокий', normal: 'Обычный', low: 'Низкий' };
          const priorityColors = ['#ef4444', '#f59e0b', '#3b82f6', '#8b5cf6'];
          const priorityCounts = analyticsData.currentOrders.reduce((acc, o) => {
            acc[o.priority] = (acc[o.priority] || 0) + 1;
            return acc;
          }, {} as Record<string, number>);
          const priorityData = ['critical', 'high', 'normal', 'low'].filter((k) => priorityCounts[k]).map((k, i) => ({
            label: priorityLabels[k] || k,
            value: priorityCounts[k],
            color: priorityColors[i % priorityColors.length],
          }));
          const highPct = analyticsData.currentOrders.length > 0
            ? Math.round(((priorityCounts.critical || 0) + (priorityCounts.high || 0)) / analyticsData.currentOrders.length * 100)
            : 0;
          return (
            <>
              <GlassCard className="p-6 flex flex-col min-w-0 overflow-x-auto">
                <div className="mb-4 flex items-center gap-2">
                  <Activity className="h-5 w-5 text-[color:var(--accent)]" />
                  <h2 className="ui-section-title">Приоритеты заказов</h2>
                </div>
                {priorityData.length > 0 ? (
                  <div className="flex-1 flex items-center gap-6">
                    <DonutChart data={priorityData} size={180} centerValue={String(analyticsData.currentOrders.length)} centerLabel="Заказов" />
                    <div className="space-y-3">
                      {priorityData.map((item) => (
                        <div key={item.label} className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                          <span className="text-sm text-[color:var(--text-secondary)]">{item.label}</span>
                          <span className="text-sm font-medium text-[color:var(--text-primary)] ml-auto">{item.value}</span>
                        </div>
                      ))}
                      <div className="pt-2 text-xs text-[color:var(--text-muted)]">
                        Доля высоких: <strong className="text-rose-500">{highPct}%</strong>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="ui-empty-state">Нет данных.</div>
                )}
              </GlassCard>
              <GlassCard className="p-6 flex flex-col min-w-0 overflow-x-auto">
                <div className="mb-4 flex items-center gap-2">
                  <Activity className="h-5 w-5 text-[color:var(--warning)]" />
                  <h2 className="ui-section-title">Среднее время по типам устройств</h2>
                </div>
                {analyticsData.deviceStats.length > 0 ? (
                  <div className="flex-1 flex items-center justify-center">
                    {(() => {
                      const avgHoursData = analyticsData.deviceStats.map((item) => {
                        const completedOrders = item.orders.filter((o) => o.status === 'completed' && o.completed_date);
                        const avgHrs =
                          completedOrders.length > 0
                            ? completedOrders.reduce((sum, o) => {
                                const diff =
                                  new Date(o.completed_date!).getTime() - new Date(o.received_date).getTime();
                                return sum + diff / (1000 * 60 * 60);
                              }, 0) / completedOrders.length
                            : 0;
                        return { label: item.label, value: Math.round(avgHrs * 10) / 10 };
                      });
                      return (
                        <BarChart data={avgHoursData} height={240} color="#a855f7" compact />
                      );
                    })()}
                  </div>
                ) : (
                  <div className="ui-empty-state">Нет данных.</div>
                )}
              </GlassCard>
            </>
          );
        })()}
      </section>

      <section className="grid gap-4">
        <GlassCard className="p-6 min-w-0 overflow-x-auto">
          <div className="mb-4 flex items-center gap-2">
            <Users className="h-5 w-5 text-[color:var(--accent)]" />
            <h2 className="ui-section-title">KPI сотрудников по выручке</h2>
          </div>
          {analyticsData.technicianKpis.length > 0 ? (
            <div className="overflow-x-auto rounded-[18px] border border-[color:var(--border-soft)]">
              <table className="min-w-full divide-y divide-[color:var(--border-soft)] text-sm">
                <thead className="bg-[color:var(--bg-muted)] text-left text-[color:var(--text-secondary)]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Сотрудник</th>
                    <th className="px-4 py-3 font-medium">Заказов</th>
                    <th className="px-4 py-3 font-medium">Завершено</th>
                    <th className="px-4 py-3 font-medium">Выручка</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] text-[color:var(--text-primary)]">
                  {analyticsData.technicianKpis.map((tech) => (
                    <tr key={tech.name}>
                      <td className="px-4 py-3 font-medium">{tech.name}</td>
                      <td className="px-4 py-3">{tech.totalOrders}</td>
                      <td className="px-4 py-3">{tech.completedOrders}</td>
                      <td className="px-4 py-3">{formatCurrency(tech.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="ui-empty-state">Нет данных по сотрудникам за период.</div>
          )}
        </GlassCard>
      </section>
    </div>

    {drillDown && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
          onClick={() => setDrillDown(null)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[28px] border border-[color:var(--border-soft)] bg-[color:var(--bg-surface)] shadow-[var(--shadow-panel)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[color:var(--border-soft)] px-6 py-5">
              <div>
                <p className="ui-label">Детализация</p>
                <h3 className="mt-2 text-2xl font-semibold text-[color:var(--text-primary)]">
                  {drillDown.title}
                </h3>
                <p className="ui-helper mt-2">{drillDown.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setDrillDown(null)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-[14px] text-[color:var(--text-secondary)] transition hover:bg-[color:var(--bg-muted)] hover:text-[color:var(--text-primary)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-6">
              {drillDown.orders.length > 0 ? (
                <div className="overflow-x-auto rounded-[18px] border border-[color:var(--border-soft)]">
                  <table className="min-w-full divide-y divide-[color:var(--border-soft)] text-sm">
                    <thead className="bg-[color:var(--bg-muted)] text-left text-[color:var(--text-secondary)]">
                      <tr>
                        <th className="px-4 py-3 font-medium">Заказ</th>
                        <th className="px-4 py-3 font-medium">Клиент</th>
                        <th className="px-4 py-3 font-medium">Статус</th>
                        <th className="px-4 py-3 font-medium">Приоритет</th>
                        <th className="px-4 py-3 font-medium">Выручка</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] text-[color:var(--text-primary)]">
                      {drillDown.orders.map((order) => (
                        <tr key={order.id}>
                          <td className="px-4 py-3 font-medium">{order.order_number}</td>
                          <td className="px-4 py-3">{order.customer_name}</td>
                          <td className="px-4 py-3">{getStatusLabel(order.status)}</td>
                          <td className="px-4 py-3">{getPriorityLabel(order.priority)}</td>
                          <td className="px-4 py-3">
                            {formatCurrency(Number(order.final_cost || order.estimated_cost || 0))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="ui-empty-state">Для этого среза заказов не найдено.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
