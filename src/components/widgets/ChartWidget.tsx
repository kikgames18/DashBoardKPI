import type { DragEventHandler, ReactNode } from 'react';
import { WidgetChrome } from './Widget';
import type { WidgetSize } from './Widget';

export interface ChartWidgetProps {
  id: string;
  title: string;
  size: WidgetSize;
  onSizeChange: (s: WidgetSize) => void;
  onDragStart: DragEventHandler;
  onDragOver: DragEventHandler;
  onDrop: DragEventHandler;
  isDragging: boolean;
  children: ReactNode;
}

export function ChartWidget({
  id,
  title,
  size,
  onSizeChange,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging,
  children,
}: ChartWidgetProps) {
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
      {children}
    </WidgetChrome>
  );
}
