import { LucideIcon, X } from 'lucide-react';
import { useState } from 'react';
import { Sparkline } from './Sparkline';
import { CountUp } from './CountUp';

interface MetricCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: { value: number; isPositive: boolean };
  sparklineData?: number[];
  color?: string;
}

const palette: Record<string, { shell: string; badge: string }> = {
  blue: { shell: 'bg-[color:var(--bg-elevated)] border-[color:var(--border-soft)]', badge: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-200' },
  green: { shell: 'bg-[color:var(--bg-elevated)] border-[color:var(--border-soft)]', badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200' },
  orange: { shell: 'bg-[color:var(--bg-elevated)] border-[color:var(--border-soft)]', badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-200' },
  red: { shell: 'bg-[color:var(--bg-elevated)] border-[color:var(--border-soft)]', badge: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-200' },
  purple: { shell: 'bg-[color:var(--bg-elevated)] border-[color:var(--border-soft)]', badge: 'bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-200' },
  teal: { shell: 'bg-[color:var(--bg-elevated)] border-[color:var(--border-soft)]', badge: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/50 dark:text-cyan-200' },
};

export function MetricCard({ title, value, icon: Icon, trend, sparklineData, color = 'blue' }: MetricCardProps) {
  const colors = palette[color] || palette.blue;
  const [modalOpen, setModalOpen] = useState(false);
  return (
    <>
      <div className={`rounded-[20px] border p-4 sm:p-6 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 ${colors.shell}`}>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-[color:var(--text-secondary)]">{title}</p>
            <p className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-[color:var(--text-primary)]">
              {typeof value === 'number' ? <CountUp end={value} /> : value}
            </p>
            {trend && (
              <div className="mt-3 flex items-center gap-2 text-sm">
                <span className={trend.isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                  {trend.isPositive ? '\u2191' : '\u2193'} {Math.abs(trend.value).toFixed(1)}%
                </span>
                <span className="text-[color:var(--text-muted)]">к пред. периоду</span>
              </div>
            )}
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className={`rounded-[16px] p-3 ${colors.badge}`}>
              <Icon className="h-5 w-5" />
            </div>
            {sparklineData && sparklineData.length >= 2 && (
              <button type="button" onClick={() => setModalOpen(true)} className="cursor-pointer">
                <Sparkline data={sparklineData} width={72} height={22} />
              </button>
            )}
          </div>
        </div>
      </div>

      {modalOpen && sparklineData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm" onClick={() => setModalOpen(false)}>
          <div className="w-full max-w-lg max-h-[90vh] overflow-auto rounded-[28px] border border-[color:var(--border-soft)] bg-[color:var(--bg-surface)] p-4 sm:p-6 shadow-[var(--shadow-panel)]" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold">{title} — тренд за 14 дней</h3>
              <button onClick={() => setModalOpen(false)} className="rounded-[12px] p-2 hover:bg-[color:var(--bg-muted)]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <Sparkline data={sparklineData} width={360} height={120} />
          </div>
        </div>
      )}
    </>
  );
}