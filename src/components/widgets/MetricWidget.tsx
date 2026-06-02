import type { DragEventHandler } from 'react';
import type { LucideIcon } from 'lucide-react';
import { WidgetChrome } from './Widget';
import type { WidgetSize } from './Widget';

const GRADIENT: Record<string, string> = {
  blue: 'from-blue-500 to-blue-600',
  green: 'from-green-500 to-green-600',
  teal: 'from-teal-500 to-teal-600',
  orange: 'from-orange-500 to-orange-600',
  purple: 'from-purple-500 to-purple-600',
  red: 'from-red-500 to-red-600',
  yellow: 'from-yellow-500 to-amber-600',
};

export interface MetricWidgetProps {
  id: string;
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: { value: number; isPositive: boolean };
  color: string;
  size: WidgetSize;
  onSizeChange: (s: WidgetSize) => void;
  onDragStart: DragEventHandler;
  onDragOver: DragEventHandler;
  onDrop: DragEventHandler;
  isDragging: boolean;
}

export function MetricWidget({
  id,
  title,
  value,
  icon: Icon,
  trend,
  color,
  size,
  onSizeChange,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging,
}: MetricWidgetProps) {
  const grad = GRADIENT[color] || GRADIENT.blue;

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
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white tabular-nums break-words">
            {value}
          </p>
          {trend && (
            <p
              className={`text-sm mt-2 font-medium ${
                trend.isPositive
                  ? 'text-green-600 dark:text-green-400'
                  : 'text-red-600 dark:text-red-400'
              }`}
            >
              {trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value).toFixed(1)}% к пред. периоду
            </p>
          )}
        </div>
        <div className={`p-3 rounded-xl bg-gradient-to-br ${grad} text-white shadow-md shrink-0`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </WidgetChrome>
  );
}
