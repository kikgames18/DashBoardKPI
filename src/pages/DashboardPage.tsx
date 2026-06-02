import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  Download,
  RefreshCw,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Feedback, KpiTarget, RevenuePlanRecord, ServiceOrder, Technician, api } from '../lib/api';
import { DonutChart } from '../components/charts/DonutChart';
import { GlassCard } from '../components/GlassCard';
import { ApexTechnicianRadar } from '../components/ApexTechnicianRadar';
import { ApexKpiPolarArea } from '../components/ApexKpiPolarArea';
import { EnhancedButton } from '../components/EnhancedButton';
import {
  DashboardPeriod,
  buildKpiInsights,
  buildKpiMetrics,
  calculateComparison,
  filterOrdersByPeriod,
  getPeriodLabel,
  getPeriodStart,
} from '../lib/kpi';
import { exportToKpiCSV, exportToKpi1C, exportToKpiPDF } from '../utils/export';
import { useToastContext } from '../contexts/ToastContext';

const PERIODS: DashboardPeriod[] = ['7', '30', '90', '365'];

function formatCurrency(value: number) {
  return `${Math.round(value).toLocaleString('ru-RU')} ₽`;
}

function formatHours(value: number) {
  return `${value.toFixed(1)} ч`;
}

function formatMetricValue(value: number, unit: string) {
  if (unit === '₽' || unit === 'RUB') return formatCurrency(value);
  if (unit === 'USD' || unit === '$') return `$${Math.round(value).toLocaleString('en-US')}`;
  if (unit === 'EUR' || unit === '€') return `€${Math.round(value).toLocaleString('de-DE')}`;
  if (unit === 'часы') return formatHours(value);
  if (unit === '%') return `${value.toFixed(1)}%`;
  if (unit === 'балла') return value.toFixed(1);
  return `${Math.round(value).toLocaleString('ru-RU')}`;
}

function getKpiStatusBadge(status: 'good' | 'warning' | 'critical') {
  if (status === 'good')
    return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300';
  if (status === 'warning')
    return 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300';
  return 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300';
}

export function DashboardPage() {
  const { success } = useToastContext();
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [revenuePlan, setRevenuePlan] = useState<RevenuePlanRecord[]>([]);
  const [kpiTargets, setKpiTargets] = useState<KpiTarget[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<DashboardPeriod>(() => {
    const saved = localStorage.getItem('dashboardPeriod');
    return (saved && ['7','30','90','365'].includes(saved)) ? (saved as DashboardPeriod) : '30';
  });

  useEffect(() => {
    void loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const currentYear = new Date().getFullYear();
      const [ordersData, feedbackData, revenuePlanData, targetsData, techniciansData] = await Promise.all([
        api.getOrders(),
        api.getAllFeedbacks().catch(() => []),
        api.getRevenuePlan(currentYear).catch(() => []),
        api.getKpiTargets().catch(() => []),
        api.getTechnicians().catch(() => []),
      ]);

      setOrders(ordersData || []);
      setFeedbacks(feedbackData || []);
      setRevenuePlan(revenuePlanData || []);
      setKpiTargets(targetsData || []);
      setTechnicians(techniciansData || []);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const dashboardData = useMemo(() => {
    const currentOrders = filterOrdersByPeriod(orders, period);

    const previousEnd = new Date(getPeriodStart(period, new Date()).getTime() - 1);
    const previousBase = new Date(previousEnd);
    const previousStart = getPeriodStart(period, previousBase);
    const previousOrders = orders.filter((order) => {
      const date = new Date(order.received_date);
      return date >= previousStart && date <= previousEnd;
    });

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

    const inProgress = currentOrders.filter((o) => o.status === 'in_progress').length;
    const pendingOrders = currentOrders.filter((o) => o.status === 'pending').length;

    const avgCompletionHours =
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

    const kpis = buildKpiMetrics({ orders, feedbacks, period, revenuePlan, kpiTargets, technicians });
    const insights = buildKpiInsights(kpis);

    const slaOrders = currentOrders.filter((order) => order.sla_status);
    const slaOnTrack = slaOrders.filter((order) => order.sla_status === 'on_track').length;
    const slaAtRisk = slaOrders.filter((order) => order.sla_status === 'at_risk').length;
    const slaOverdue = slaOrders.filter((order) => order.sla_status === 'overdue').length;

    const technicianMap = currentOrders.reduce<
      Record<string, {
        name: string;
        total: number;
        completed: number;
        revenue: number;
        slaCompliant: number;
        slaTotal: number;
        sumHours: number;
      }>
    >((acc, order) => {
      const key = order.assigned_to || 'unassigned';
      if (!acc[key]) {
        acc[key] = {
          name: order.technician_name || 'Не назначен',
          total: 0, completed: 0, revenue: 0,
          slaCompliant: 0, slaTotal: 0, sumHours: 0,
        };
      }
      acc[key].total += 1;
      if (order.status === 'completed') {
        acc[key].completed += 1;
        acc[key].revenue += Number(order.final_cost || order.estimated_cost || 0);
        if (order.completed_date) {
          acc[key].sumHours +=
            (new Date(order.completed_date).getTime() - new Date(order.received_date).getTime()) /
            (1000 * 60 * 60);
        }
      }
      if (order.sla_status) {
        acc[key].slaTotal += 1;
        if (order.sla_status !== 'overdue') acc[key].slaCompliant += 1;
      }
      return acc;
    }, {});

    const techFeedbacksMap: Record<string, { sum: number; count: number }> = {};
    feedbacks.forEach((f) => {
      const id = f.technician_id || 'unassigned';
      if (!techFeedbacksMap[id]) techFeedbacksMap[id] = { sum: 0, count: 0 };
      techFeedbacksMap[id].sum += Number(f.rating || 0);
      techFeedbacksMap[id].count += 1;
    });

    const topTechnicians = Object.entries(technicianMap)
      .filter(([, t]) => t.name !== 'Не назначен')
      .map(([id, t]) => {
        const fb = techFeedbacksMap[id];
        return {
          ...t,
          slaPct: t.slaTotal > 0 ? (t.slaCompliant / t.slaTotal) * 100 : 100,
          avgHours: t.completed > 0 ? t.sumHours / t.completed : 0,
          completionRate: t.total > 0 ? (t.completed / t.total) * 100 : 0,
          avgRating: fb ? fb.sum / fb.count : 0,
        };
      })
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    const statusDonutData = [
      { label: 'Завершено', value: currentOrders.filter((o) => o.status === 'completed').length, color: '#10b981' },
      { label: 'В работе', value: inProgress, color: '#0ea5e9' },
      { label: 'Ожидает', value: pendingOrders, color: '#f59e0b' },
      { label: 'Отменено', value: currentOrders.filter((o) => o.status === 'cancelled').length, color: '#ef4444' },
    ].filter((item) => item.value > 0);

    const healthScore = kpis.length > 0
      ? Math.round(kpis.reduce((s, k) => s + (k.status === 'good' ? 100 : k.status === 'warning' ? 55 : 15), 0) / kpis.length)
      : 0;

    const techCount = Object.keys(technicianMap).length;

    return {
      currentOrders,
      currentCompleted,
      currentRevenue,
      inProgress,
      pendingOrders,
      avgCompletionHours,
      kpis,
      insights,
      slaOnTrack, slaAtRisk, slaOverdue,
      topTechnicians,
      statusDonutData,
      healthScore,
      techCount,
      heatmapData: (() => {
        const map: Record<string, number> = {};
        currentCompleted.forEach((o) => {
          const d = new Date(o.completed_date || o.received_date).toISOString().slice(0, 10);
          map[d] = (map[d] || 0) + Number(o.final_cost || o.estimated_cost || 0);
        });
        return Object.entries(map).map(([date, value]) => ({ date, value: Math.round(value) }));
      })(),
      comparisons: {
        orders: calculateComparison(currentOrders.length, previousOrders.length),
        revenue: calculateComparison(currentRevenue, previousRevenue),
        completed: calculateComparison(currentCompleted.length, previousCompleted.length),
      },
      polarData: kpis.map((m) => ({
        label: m.name,
        value: m.plan > 0 ? Math.min(Math.abs((m.fact / m.plan) * 100), 100) : 0,
        status: m.status,
      })),
    };
  }, [orders, feedbacks, revenuePlan, period, kpiTargets, technicians]);

  if (loading) {
    return (
      <div className="flex min-h-[24rem] items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-[color:var(--accent)]/30 border-t-[color:var(--accent)]" />
      </div>
    );
  }

  return (
    <div className="space-y-8 p-6">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="ui-page-title">Дашборд KPI</h1>
          <p className="ui-page-subtitle max-w-3xl">
            Исполнительная панель ключевых показателей сервисного центра
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PERIODS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => { setPeriod(item); localStorage.setItem('dashboardPeriod', item); }}
              className={period === item ? 'ui-chip-active' : 'ui-chip'}
            >
              {getPeriodLabel(item)}
            </button>
          ))}
          <EnhancedButton type="button" variant="secondary" icon={RefreshCw} onClick={() => void loadData()}>Обновить</EnhancedButton>
          <EnhancedButton type="button" variant="success" icon={Download} onClick={() => { exportToKpiCSV({ kpis: dashboardData.kpis, currentRevenue: dashboardData.currentRevenue, currentCompletedCount: dashboardData.currentCompleted.length, slaOnTrack: dashboardData.slaOnTrack, slaAtRisk: dashboardData.slaAtRisk, slaOverdue: dashboardData.slaOverdue, insights: dashboardData.insights, comparisons: dashboardData.comparisons, }); success('Экспорт CSV выполнен.'); }}>CSV</EnhancedButton>
          <EnhancedButton type="button" variant="danger" icon={Download} onClick={() => { exportToKpiPDF({ kpis: dashboardData.kpis, currentRevenue: dashboardData.currentRevenue, currentCompletedCount: dashboardData.currentCompleted.length, slaOnTrack: dashboardData.slaOnTrack, slaAtRisk: dashboardData.slaAtRisk, slaOverdue: dashboardData.slaOverdue, insights: dashboardData.insights, comparisons: dashboardData.comparisons, }, period); success('Экспорт PDF выполнен.'); }}>PDF</EnhancedButton>
          <EnhancedButton type="button" variant="primary" icon={Download} onClick={() => { exportToKpi1C({ kpis: dashboardData.kpis, currentRevenue: dashboardData.currentRevenue, currentCompletedCount: dashboardData.currentCompleted.length, slaOnTrack: dashboardData.slaOnTrack, slaAtRisk: dashboardData.slaAtRisk, slaOverdue: dashboardData.slaOverdue, insights: dashboardData.insights, comparisons: dashboardData.comparisons, }); success('Экспорт 1С выполнен.'); }}>1С</EnhancedButton>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[0.8fr_1.2fr]">
        <GlassCard className="p-6 flex flex-col">
          <div className="mb-4 flex items-center gap-2">
            <Users className="h-5 w-5 text-[color:var(--accent)]" />
            <h2 className="ui-section-title">Радар KPI сотрудников</h2>
          </div>
          <div className="flex-1 flex items-center justify-center">
            {dashboardData.topTechnicians.length > 0 ? (
              <ApexTechnicianRadar technicians={dashboardData.topTechnicians} />
            ) : (
              <div className="ui-empty-state">Нет данных по сотрудникам за период.</div>
            )}
          </div>
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="ui-label">План и факт</p>
              <h2 className="ui-section-title mt-2">5 ключевых KPI периода</h2>
              <p className="ui-helper mt-2">
                Для каждого показателя показаны целевое значение, фактический результат и отклонение от плана.
              </p>
            </div>
            <TrendingUp className="h-5 w-5 text-[color:var(--accent)]" />
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {dashboardData.kpis.map((kpi) => {
              const progress = kpi.plan > 0 ? Math.min(Math.abs((kpi.fact / kpi.plan) * 100), 140) : 0;
              return (
                <motion.div
                  key={kpi.key}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3 }}
                  className="rounded-[20px] border border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-[color:var(--text-secondary)]">{kpi.name}</p>
                      <p className="mt-2 text-2xl font-semibold text-[color:var(--text-primary)]">
                        {kpi.unit === '₽'
                          ? formatCurrency(kpi.fact)
                          : kpi.unit === 'часы'
                            ? formatHours(kpi.fact)
                            : kpi.unit === '%'
                              ? `${kpi.fact.toFixed(1)}%`
                              : kpi.unit === 'балла'
                                ? kpi.fact.toFixed(1)
                                : `${Math.round(kpi.fact).toLocaleString('ru-RU')}`}
                      </p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${getKpiStatusBadge(kpi.status)}`}>
                      {kpi.status === 'good' ? 'Норма' : kpi.status === 'warning' ? 'Риск' : 'Критично'}
                    </span>
                  </div>
                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-[color:var(--bg-muted)]">
                    <div
                      className={`h-full rounded-full ${kpi.status === 'good' ? 'bg-emerald-500' : kpi.status === 'warning' ? 'bg-amber-500' : 'bg-rose-500'}`}
                      style={{ width: `${Math.min(progress, 100)}%` }}
                    />
                  </div>
                  <div className="mt-4 space-y-2 text-sm">
                    <div className="flex items-center justify-between text-[color:var(--text-secondary)]">
                      <span>Цель</span>
                      <span className="font-medium text-[color:var(--text-primary)]">{formatMetricValue(kpi.plan, kpi.unit)}</span>
                    </div>
                    <div className="flex items-center justify-between text-[color:var(--text-secondary)]">
                      <span>Отклонение</span>
                      <span className={kpi.status === 'good' ? 'text-emerald-600 dark:text-emerald-400' : kpi.status === 'warning' ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'}>
                        {kpi.deviationPercent >= 0 ? '+' : ''}{kpi.deviationPercent.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </GlassCard>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <GlassCard className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-5 w-5 text-[color:var(--accent)]" />
            <h2 className="ui-section-title">Распределение заказов по статусам</h2>
          </div>
          {dashboardData.statusDonutData.length > 0 ? (
            <DonutChart
              data={dashboardData.statusDonutData}
              centerValue={String(dashboardData.currentOrders.length)}
              centerLabel="заказов"
              size={220}
            />
          ) : (
            <div className="ui-empty-state">В выбранном периоде нет заказов для анализа структуры.</div>
          )}
        </GlassCard>

        <GlassCard className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <Target className="h-5 w-5 text-[color:var(--accent)]" />
            <h2 className="ui-section-title">KPI метрики</h2>
          </div>
          {dashboardData.polarData.length > 0 ? (
            <ApexKpiPolarArea data={dashboardData.polarData} />
          ) : (
            <div className="ui-empty-state">Нет данных для построения.</div>
          )}
        </GlassCard>
      </section>
    </div>
  );
}
