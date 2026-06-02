import type { DragEventHandler } from 'react';
import { AlertCircle, AlertTriangle, Info } from 'lucide-react';
import { WidgetChrome } from './Widget';
import type { WidgetSize } from './Widget';

export interface DashboardAlert {
  id: string;
  type: 'error' | 'warning' | 'info';
  message: string;
  count: number;
}

export interface AlertWidgetProps {
  id: string;
  title: string;
  alerts: DashboardAlert[];
  size: WidgetSize;
  onSizeChange: (s: WidgetSize) => void;
  onDragStart: DragEventHandler;
  onDragOver: DragEventHandler;
  onDrop: DragEventHandler;
  isDragging: boolean;
}

const styles: Record<DashboardAlert['type'], { bg: string; Icon: typeof AlertCircle }> = {
  error: {
    bg: 'border-rose-200 bg-rose-50 dark:border-rose-900/40 dark:bg-rose-950/20',
    Icon: AlertCircle,
  },
  warning: {
    bg: 'border-amber-200 bg-amber-50 dark:border-amber-900/40 dark:bg-amber-950/20',
    Icon: AlertTriangle,
  },
  info: { bg: 'border-sky-200 bg-sky-50 dark:border-sky-900/40 dark:bg-sky-950/20', Icon: Info },
};

export function AlertWidget({
  id,
  title,
  alerts,
  size,
  onSizeChange,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging,
}: AlertWidgetProps) {
  return (
    <WidgetChrome
      id={id}
      title={title}
      size={size}
      onSizeChange={onSizeChange}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      isDragging={isDragging}
    >
      <ul className="space-y-2">
        {alerts.map((alert) => {
          const { bg, Icon } = styles[alert.type];
          return (
            <li
              key={alert.id}
              className={`flex items-center justify-between gap-3 rounded-[14px] border px-3 py-2 text-sm ${bg}`}
            >
              <span className="flex items-center gap-2 text-[color:var(--text-primary)]">
                <Icon className="h-4 w-4 shrink-0" />
                {alert.message}
              </span>
              <span className="tabular-nums font-semibold text-[color:var(--text-primary)]">
                {alert.count}
              </span>
            </li>
          );
        })}
      </ul>
    </WidgetChrome>
  );
}
