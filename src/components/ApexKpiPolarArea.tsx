import { useMemo } from 'react';
import Chart from 'react-apexcharts';

interface PolarItem {
  label: string;
  value: number;
  status: 'good' | 'warning' | 'critical';
}

const STATUS_COLORS: Record<string, string> = {
  good: '#10b981',
  warning: '#f59e0b',
  critical: '#ef4444',
};

export function ApexKpiPolarArea({ data }: { data: PolarItem[] }) {
  const series = useMemo(() => data.map((d) => Math.max(Math.round(d.value), 1)), [data]);
  const labels = useMemo(() => data.map((d) => d.label), [data]);
  const fillColors = useMemo(() => data.map((d) => STATUS_COLORS[d.status]), [data]);

  const options = useMemo(
    () => ({
      chart: { type: 'polarArea' as const, toolbar: { show: false }, zoom: { enabled: false } },
      labels,
      fill: { opacity: 0.75, colors: fillColors },
      stroke: { colors: ['var(--bg-card)'], width: 2 },
      colors: fillColors,
      plotOptions: {
        polarArea: {
          rings: { strokeColor: 'var(--border-soft)', strokeWidth: 1 },
        } as any,
      },
      dataLabels: {
        enabled: true,
        style: { fontSize: '12px', fontWeight: 600, colors: ['var(--text-primary)'] },
        background: { enabled: false },
        dropShadow: { enabled: false },
        formatter: (_: number, opts: any) => `${Math.round(data[opts.seriesIndex]?.value || 0)}%`,
      },
      legend: {
        position: 'bottom' as const,
        horizontalAlign: 'center' as const,
        fontSize: '12px',
        labels: { colors: 'var(--text-muted)' },
        itemMargin: { horizontal: 8 },
      },
      tooltip: {
        y: { formatter: (v: number) => `${Math.round(v)}% выполнения` },
      },
      states: { hover: { filter: { type: 'darken', value: 0.1 } } },
    }) as any,
    [labels, fillColors, data],
  );

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-sm text-[color:var(--text-muted)]">
        Нет данных
      </div>
    );
  }

  return (
    <Chart options={options} series={series} type="polarArea" height={300} width="100%" />
  );
}
