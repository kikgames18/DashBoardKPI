import type { DragEventHandler } from 'react';
import { WidgetChrome } from './Widget';
import type { WidgetSize } from './Widget';

export interface TableWidgetProps {
  id: string;
  title: string;
  headers: string[];
  rows: string[][];
  size: WidgetSize;
  onSizeChange: (s: WidgetSize) => void;
  onDragStart: DragEventHandler;
  onDragOver: DragEventHandler;
  onDrop: DragEventHandler;
  isDragging: boolean;
}

export function TableWidget({
  id,
  title,
  headers,
  rows,
  size,
  onSizeChange,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging,
}: TableWidgetProps) {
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
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[color:var(--border-soft)]">
              {headers.map((header) => (
                <th
                  key={header}
                  className="whitespace-nowrap py-2 pr-4 text-left font-medium text-[color:var(--text-secondary)]"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[color:var(--border-soft)]">
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="text-[color:var(--text-primary)]">
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex} className="whitespace-nowrap py-2 pr-4">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className="py-4 text-center text-sm text-[color:var(--text-secondary)]">Нет данных</p>
        )}
      </div>
    </WidgetChrome>
  );
}
