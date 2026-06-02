import type { DragEventHandler, ReactNode } from 'react';

export type WidgetSize = 'small' | 'medium' | 'large';

export function widgetColClass(size: WidgetSize): string {
  switch (size) {
    case 'large':
      return 'col-span-1 md:col-span-2 lg:col-span-3';
    case 'medium':
      return 'col-span-1 md:col-span-2';
    default:
      return 'col-span-1';
  }
}

interface WidgetChromeProps {
  id: string;
  title: string;
  size: WidgetSize;
  onSizeChange: (s: WidgetSize) => void;
  onDragStart: DragEventHandler;
  onDragOver: DragEventHandler;
  onDrop: DragEventHandler;
  isDragging: boolean;
  children: ReactNode;
  /** Доп. контент в шапке справа */
  headerExtra?: ReactNode;
}

const sizes: WidgetSize[] = ['small', 'medium', 'large'];

export function WidgetChrome({
  id,
  title,
  size,
  onSizeChange,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging,
  children,
  headerExtra,
}: WidgetChromeProps) {
  return (
    <div
      data-widget-id={id}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`${widgetColClass(size)} rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-sm flex flex-col min-h-0 transition-opacity ${
        isDragging ? 'opacity-60 ring-2 ring-blue-500' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-gray-200 dark:border-gray-700 shrink-0 cursor-grab active:cursor-grabbing">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white truncate">{title}</h3>
        <div className="flex items-center gap-2 shrink-0">
          {headerExtra}
          <select
            value={size}
            onChange={(e) => onSizeChange(e.target.value as WidgetSize)}
            onClick={(e) => e.stopPropagation()}
            className="text-xs border border-gray-300 dark:border-gray-600 rounded-lg px-2 py-1 bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200"
            title="Размер виджета"
          >
            {sizes.map((s) => (
              <option key={s} value={s}>
                {s === 'small' ? 'Мал.' : s === 'medium' ? 'Сред.' : 'Больш.'}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="p-4 flex-1 min-h-0 overflow-auto">{children}</div>
    </div>
  );
}
