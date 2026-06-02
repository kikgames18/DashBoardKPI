import { useMemo } from 'react';
import Chart from 'react-apexcharts';

interface TechData {
  name: string;
  revenue: number;
  completed: number;
  slaPct: number;
  completionRate: number;
  avgRating: number;
}

interface ApexTechnicianRadarProps {
  technicians: TechData[];
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#a855f7', '#ef4444', '#06b6d4'];

export function ApexTechnicianRadar({ technicians }: ApexTechnicianRadarProps) {
  const maxRevenue = Math.max(...technicians.map((t) => t.revenue), 1);
  const maxOrders = Math.max(...technicians.map((t) => t.completed), 1);

  const series = useMemo(
    () =>
      technicians.map((t) => ({
        name: t.name,
        data: [
          Math.round((t.revenue / maxRevenue) * 100),
          Math.round((t.completed / maxOrders) * 100),
          Math.round(t.slaPct),
          Math.round(t.completionRate),
          Math.round((t.avgRating / 5) * 100),
        ],
      })),
    [technicians, maxRevenue, maxOrders],
  );

  const options = useMemo(
    () => ({
      chart: { type: 'radar' as const, toolbar: { show: false }, zoom: { enabled: false } },
      xaxis: {
        categories: ['Выручка', 'Заказы', 'SLA', 'Выполнение', 'Рейтинг'],
        labels: { style: { colors: '#9ca3af', fontSize: '11px' } },
      },
      yaxis: { show: false, max: 100, min: 0, tickAmount: 4 },
      stroke: { width: 2 },
      fill: { opacity: 0.15 },
      markers: { size: 4 },
      legend: {
        position: 'bottom' as const,
        horizontalAlign: 'center' as const,
        fontSize: '12px',
        labels: { colors: '#9ca3af' },
        itemMargin: { horizontal: 12 },
      },
      colors: COLORS.slice(0, technicians.length),
      plotOptions: {
        radar: {
          polygons: {
            strokeColors: 'var(--border-soft)',
            fill: { colors: ['var(--bg-elevated)', 'var(--bg-muted)'] },
          },
        },
      },
      tooltip: {
        y: {
          formatter: (v: number) => `${v}%`,
        },
      },
    }),
    [technicians.length],
  );

  if (technicians.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-sm text-[color:var(--text-muted)]">
        Нет данных по сотрудникам за период
      </div>
    );
  }

  return (
    <div className="flex justify-center">
      <Chart options={options} series={series} type="radar" height={300} width="100%" />
    </div>
  );
}
