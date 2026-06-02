import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import type { WidgetSize } from './Widget';

export interface WidgetConfig {
  id: string;
  title: string;
  visible: boolean;
  size: WidgetSize;
  order: number;
}

interface WidgetSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  widgets: WidgetConfig[];
  onSave: (widgets: WidgetConfig[]) => void;
}

export function WidgetSettingsModal({
  isOpen,
  onClose,
  widgets,
  onSave,
}: WidgetSettingsModalProps) {
  const [draft, setDraft] = useState<WidgetConfig[]>(widgets);

  useEffect(() => {
    if (isOpen) setDraft(widgets);
  }, [isOpen, widgets]);

  if (!isOpen) return null;

  const toggle = (id: string) => {
    setDraft((d) => d.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w)));
  };

  const handleSave = () => {
    onSave(draft);
    onClose();
  };

  const sorted = [...draft].sort((a, b) => a.order - b.order);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-[28px] border border-[color:var(--border-soft)] bg-[color:var(--bg-surface)] shadow-[var(--shadow-panel)]">
        <div className="flex items-start justify-between gap-4 border-b border-[color:var(--border-soft)] px-6 py-5">
          <div>
            <p className="ui-label">Дашборд</p>
            <h2 className="mt-2 text-lg font-semibold tracking-tight text-[color:var(--text-primary)]">
              Виджеты дашборда
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[14px] text-[color:var(--text-secondary)] transition hover:bg-[color:var(--bg-muted)] hover:text-[color:var(--text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {sorted.map((w) => (
            <label
              key={w.id}
              className="flex items-center gap-3 rounded-[14px] border border-[color:var(--border-soft)] bg-[color:var(--bg-muted)] px-4 py-3 cursor-pointer hover:bg-[color:var(--bg-accent-soft)] transition-colors"
            >
              <input
                type="checkbox"
                checked={w.visible}
                onChange={() => toggle(w.id)}
                className="h-5 w-5 rounded border-[color:var(--border-strong)] text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-[color:var(--text-primary)]">{w.title}</span>
            </label>
          ))}
        </div>
        <div className="flex flex-col-reverse gap-3 border-t border-[color:var(--border-soft)] px-6 py-4 md:flex-row md:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-[14px] border border-[color:var(--border-soft)] px-5 py-2.5 text-sm font-medium text-[color:var(--text-secondary)] transition hover:bg-[color:var(--bg-muted)] hover:text-[color:var(--text-primary)]"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center justify-center rounded-[14px] bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            Сохранить
          </button>
        </div>
      </div>
    </div>
  );
}
