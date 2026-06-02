import { useCallback, useEffect, useRef, useState } from 'react';
import type { WidgetConfig } from '../components/widgets/WidgetSettingsModal';

const STORAGE_KEY = 'dashboard-widget-config-v1';

function mergeWithDefaults(defaults: WidgetConfig[], saved: unknown): WidgetConfig[] {
  if (!Array.isArray(saved)) return defaults.map((d) => ({ ...d }));
  const map = new Map((saved as WidgetConfig[]).map((w) => [w.id, w]));
  return defaults.map((d) => {
    const s = map.get(d.id);
    if (!s) return { ...d };
    return {
      ...d,
      visible: typeof s.visible === 'boolean' ? s.visible : d.visible,
      size: s.size === 'small' || s.size === 'medium' || s.size === 'large' ? s.size : d.size,
      order: typeof s.order === 'number' ? s.order : d.order,
    };
  });
}

export function useWidgetConfig(defaultWidgets: WidgetConfig[]) {
  const [widgets, setWidgets] = useState<WidgetConfig[]>(() =>
    defaultWidgets.map((d) => ({ ...d })),
  );
  const [isLoaded, setIsLoaded] = useState(false);
  const defaultsRef = useRef(defaultWidgets);
  defaultsRef.current = defaultWidgets;

  useEffect(() => {
    const defs = defaultsRef.current;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setWidgets(mergeWithDefaults(defs, parsed));
      } else {
        setWidgets(defs.map((d) => ({ ...d })));
      }
    } catch {
      setWidgets(defs.map((d) => ({ ...d })));
    }
    setIsLoaded(true);
  }, []);

  const saveConfig = useCallback((next: WidgetConfig[]) => {
    setWidgets(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }, []);

  return { widgets, isLoaded, saveConfig };
}
