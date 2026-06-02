import { useEffect, useState } from 'react';
import { Edit, Plus, RefreshCw, Settings2, Trash2 } from 'lucide-react';
import { KpiTarget, api } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { useToastContext } from '../contexts/ToastContext';
import { GlassCard } from '../components/GlassCard';
import { EnhancedButton } from '../components/EnhancedButton';
import { Pagination } from '../components/Pagination';
import { KPI_DEFINITIONS } from '../lib/kpi';

const ITEMS_PER_PAGE = 10;

function formatTargetValue(value: number | string, unit: string) {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (Number.isNaN(num)) return '—';
  if (unit === '₽' || unit === 'RUB') return `${Math.round(num).toLocaleString('ru-RU')} ₽`;
  if (unit === 'USD' || unit === '$') return `$${Math.round(num).toLocaleString('en-US')}`;
  if (unit === 'EUR' || unit === '€') return `€${Math.round(num).toLocaleString('de-DE')}`;
  if (unit === 'часы') return `${num.toFixed(1)} ч`;
  if (unit === '%') return `${num.toFixed(1)}%`;
  if (unit === 'балла') return num.toFixed(1);
  return `${Math.round(num).toLocaleString('ru-RU')}`;
}

export function KpiSettingsPage() {
  const { isAdmin } = useAuth();
  const { success, error: showError } = useToastContext();
  const [targets, setTargets] = useState<KpiTarget[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [editTarget, setEditTarget] = useState<KpiTarget | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    metric_key: '',
    name: '',
    description: '',
    target_value: '',
    unit: '',
    warning_threshold: '0.9',
    critical_threshold: '0.55',
    inverse: false,
  });

  useEffect(() => {
    void loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await api.getKpiTargets();
      setTargets(data || []);
    } catch (err) {
      console.error('Error loading KPI targets:', err);
    } finally {
      setLoading(false);
    }
  };

  const [showPicker, setShowPicker] = useState(false);
  const configuredKeys = new Set(targets.map((t) => t.metric_key));
  const availableDefinitions = KPI_DEFINITIONS.filter((d) => !configuredKeys.has(d.key));

  const openCreate = () => {
    setEditTarget(null);
    setShowPicker(true);
  };

  const selectDefinition = (def: (typeof KPI_DEFINITIONS)[number]) => {
    setFormData({
      metric_key: def.key,
      name: def.name,
      description: def.description,
      target_value: String(def.target),
      unit: def.unit,
      warning_threshold: '0.9',
      critical_threshold: '0.55',
      inverse: def.inverse ?? false,
    });
    setShowPicker(false);
    setIsModalOpen(true);
  };

  const openCustom = () => {
    setFormData({
      metric_key: '',
      name: '',
      description: '',
      target_value: '',
      unit: '',
      warning_threshold: '0.9',
      critical_threshold: '0.55',
      inverse: false,
    });
    setShowPicker(false);
    setIsModalOpen(true);
  };

  const openEdit = (target: KpiTarget) => {
    setEditTarget(target);
    setFormData({
      metric_key: target.metric_key,
      name: target.name,
      description: target.description,
      target_value: String(target.target_value),
      unit: target.unit,
      warning_threshold: String(target.warning_threshold),
      critical_threshold: String(target.critical_threshold),
      inverse: target.inverse,
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditTarget(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.metric_key || !formData.name || formData.target_value === '') {
      showError('Заполните ключ, название и целевое значение');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        metric_key: formData.metric_key,
        name: formData.name,
        description: formData.description,
        target_value: Number(formData.target_value),
        unit: formData.unit,
        warning_threshold: Number(formData.warning_threshold),
        critical_threshold: Number(formData.critical_threshold),
        inverse: formData.inverse,
      };

      if (editTarget) {
        await api.updateKpiTarget(editTarget.id, payload);
        success('Цель KPI обновлена');
      } else {
        await api.createKpiTarget(payload);
        success('Цель KPI создана');
      }
      closeModal();
      await loadData();
    } catch (err: any) {
      showError('Ошибка: ' + (err.message || 'Неизвестная ошибка'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (target: KpiTarget) => {
    if (!confirm(`Удалить цель «${target.name}»?`)) return;
    try {
      await api.deleteKpiTarget(target.id);
      success('Цель KPI удалена');
      await loadData();
    } catch (err: any) {
      showError('Ошибка при удалении: ' + (err.message || 'Неизвестная ошибка'));
    }
  };

  const totalPages = Math.max(1, Math.ceil(targets.length / ITEMS_PER_PAGE));
  const paginatedTargets = targets.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  if (loading) {
    return (
      <div className="flex min-h-[24rem] items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-[color:var(--accent)]/30 border-t-[color:var(--accent)]" />
      </div>
    );
  }

  return (
    <>
    <div className="space-y-8 p-6">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="ui-page-title">Настройки KPI</h1>
          <p className="ui-page-subtitle">
            Управление целевыми значениями, порогами и параметрами ключевых показателей.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <EnhancedButton
            type="button"
            variant="secondary"
            size="sm"
            icon={RefreshCw}
            onClick={loadData}
          >
            Обновить
          </EnhancedButton>
          {isAdmin && (
            <EnhancedButton icon={Plus} onClick={openCreate}>
              Новая цель
            </EnhancedButton>
          )}
        </div>
      </section>

      <GlassCard className="p-6">
        <div className="overflow-x-auto rounded-[18px] border border-[color:var(--border-soft)]">
          <table className="min-w-full divide-y divide-[color:var(--border-soft)] text-sm">
            <thead className="bg-[color:var(--bg-muted)] text-left text-[color:var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3 font-medium">Ключ</th>
                <th className="px-4 py-3 font-medium">Название</th>
                <th className="px-4 py-3 font-medium">Цель</th>
                <th className="px-4 py-3 font-medium" title="Порог, при котором статус становится «Риск»">Норма</th>
                <th className="px-4 py-3 font-medium" title="Порог, при котором статус становится «Критично»">Риск</th>
                <th className="px-4 py-3 font-medium">Обратный</th>
                <th className="px-4 py-3 font-medium text-right">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] text-[color:var(--text-primary)]">
              {paginatedTargets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[color:var(--text-secondary)]">
                    Нет настроенных целей KPI.
                  </td>
                </tr>
              ) : (
                paginatedTargets.map((target) => (
                  <tr key={target.id}>
                    <td className="px-4 py-3 font-mono text-xs">{target.metric_key}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{target.name}</p>
                      {target.description && (
                        <p className="mt-1 text-xs text-[color:var(--text-secondary)] line-clamp-1">
                          {target.description}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {formatTargetValue(target.target_value, target.unit)}
                    </td>
                    <td className="px-4 py-3">{(Number(target.warning_threshold) * 100).toFixed(0)}%</td>
                    <td className="px-4 py-3">{(Number(target.critical_threshold) * 100).toFixed(0)}%</td>
                    <td className="px-4 py-3">
                      {target.inverse ? (
                        <span className="ui-chip border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                          Да
                        </span>
                      ) : (
                        <span className="ui-chip">Нет</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isAdmin && (
                        <div className="flex items-center justify-end gap-1">
                          <EnhancedButton
                            type="button"
                            variant="secondary"
                            size="sm"
                            icon={Edit}
                            onClick={() => openEdit(target)}
                          />
                          <EnhancedButton
                            type="button"
                            variant="danger"
                            size="sm"
                            icon={Trash2}
                            onClick={() => handleDelete(target)}
                          />
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="mt-4">
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
              itemsPerPage={ITEMS_PER_PAGE}
              totalItems={targets.length}
            />
          </div>
        )}
      </GlassCard>
    </div>

    {showPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
          <div className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-[28px] border border-[color:var(--border-soft)] bg-[color:var(--bg-surface)] shadow-[var(--shadow-panel)]">
            <div className="flex items-start justify-between gap-4 border-b border-[color:var(--border-soft)] px-6 py-5">
              <div>
                <h2 className="text-lg font-semibold text-[color:var(--text-primary)]">
                  Выберите метрику
                </h2>
                <p className="mt-1 text-sm text-[color:var(--text-secondary)]">
                  Начните с одной из предустановленных метрик или создайте свою
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPicker(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[12px] text-[color:var(--text-secondary)] transition hover:bg-[color:var(--bg-muted)] hover:text-[color:var(--text-primary)]"
              >
                <Settings2 className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 p-4">
              {availableDefinitions.length === 0 && (
                <p className="py-8 text-center text-sm text-[color:var(--text-secondary)]">
                  Все предустановленные метрики уже настроены
                </p>
              )}
              {availableDefinitions.map((def) => (
                <button
                  key={def.key}
                  type="button"
                  onClick={() => selectDefinition(def)}
                  className="w-full rounded-[16px] border border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] p-4 text-left transition hover:border-[color:var(--accent)] hover:shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[color:var(--text-primary)]">{def.name}</p>
                      <p className="mt-0.5 text-xs text-[color:var(--text-secondary)]">{def.description}</p>
                      <p className="mt-1 text-xs text-[color:var(--text-muted)]">{def.formula}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="text-sm font-medium text-[color:var(--text-primary)]">
                        {def.target > 0
                          ? def.unit === '₽'
                            ? `${Math.round(def.target).toLocaleString('ru-RU')} ₽`
                            : def.unit === '%'
                              ? `${def.target}%`
                              : def.target
                          : '—'}
                      </span>
                      <p className="text-xs text-[color:var(--text-muted)]">по умолчанию</p>
                    </div>
                  </div>
                </button>
              ))}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={openCustom}
                  className="w-full rounded-[16px] border border-dashed border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] p-4 text-left text-[color:var(--text-secondary)] transition hover:border-[color:var(--accent)] hover:text-[color:var(--accent)]"
                >
                  <span className="font-medium">Создать свою метрику</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end border-t border-[color:var(--border-soft)] px-6 py-4">
              <EnhancedButton
                type="button"
                variant="secondary"
                onClick={() => setShowPicker(false)}
              >
                Отмена
              </EnhancedButton>
            </div>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-[28px] border border-[color:var(--border-soft)] bg-[color:var(--bg-surface)] shadow-[var(--shadow-panel)]">
            <div className="flex items-start justify-between gap-4 border-b border-[color:var(--border-soft)] px-6 py-5">
              <div>
                <h2 className="text-lg font-semibold text-[color:var(--text-primary)]">
                  {editTarget ? 'Редактировать цель' : 'Новая цель KPI'}
                </h2>
                <p className="mt-1 text-sm text-[color:var(--text-secondary)]">
                  {editTarget
                    ? 'Измените параметры целевого показателя.'
                    : 'Задайте новый целевой показатель и его пороговые значения.'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[12px] text-[color:var(--text-secondary)] transition hover:bg-[color:var(--bg-muted)] hover:text-[color:var(--text-primary)]"
              >
                <Settings2 className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-[color:var(--text-primary)] mb-1">
                  Ключ метрики
                </label>
                <input
                  type="text"
                  value={formData.metric_key}
                  onChange={(e) => setFormData((prev) => ({ ...prev, metric_key: e.target.value }))}
                  placeholder="sla_compliance"
                  className="w-full rounded-[14px] border border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] px-4 py-2.5 text-sm text-[color:var(--text-primary)] placeholder:text-[color:var(--text-muted)] focus:border-[color:var(--accent)] focus:outline-none"
                  disabled={!!editTarget}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[color:var(--text-primary)] mb-1">
                  Название
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Соблюдение SLA"
                  className="w-full rounded-[14px] border border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] px-4 py-2.5 text-sm text-[color:var(--text-primary)] placeholder:text-[color:var(--text-muted)] focus:border-[color:var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[color:var(--text-primary)] mb-1">
                  Описание
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                  rows={2}
                  className="w-full rounded-[14px] border border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] px-4 py-2.5 text-sm text-[color:var(--text-primary)] placeholder:text-[color:var(--text-muted)] focus:border-[color:var(--accent)] focus:outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[color:var(--text-primary)] mb-1">
                    Целевое значение
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={formData.target_value}
                    onChange={(e) => setFormData((prev) => ({ ...prev, target_value: e.target.value }))}
                    className="w-full rounded-[14px] border border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] px-4 py-2.5 text-sm text-[color:var(--text-primary)] focus:border-[color:var(--accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[color:var(--text-primary)] mb-1">
                    Ед. измерения
                  </label>
                  <select
                    value={formData.unit}
                    onChange={(e) => setFormData((prev) => ({ ...prev, unit: e.target.value }))}
                    className="w-full rounded-[14px] border border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] px-4 py-2.5 text-sm text-[color:var(--text-primary)] focus:border-[color:var(--accent)] focus:outline-none"
                  >
                    <option value="">—</option>
                    <option value="RUB">₽ Рубль</option>
                    <option value="USD">$ Доллар</option>
                    <option value="EUR">€ Евро</option>
                    <option value="%">%</option>
                    <option value="часы">часы</option>
                    <option value="балла">балла</option>
                    <option value="заказов">заказов</option>
                    <option value="штук">штук</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[color:var(--text-primary)] mb-1">
                    Граница нормы
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.warning_threshold}
                    onChange={(e) => setFormData((prev) => ({ ...prev, warning_threshold: e.target.value }))}
                    className="w-full rounded-[14px] border border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] px-4 py-2.5 text-sm text-[color:var(--text-primary)] focus:border-[color:var(--accent)] focus:outline-none"
                  />
                  <p className="mt-1 text-xs text-[color:var(--text-muted)]">
                    {formData.inverse ? 'Выше' : 'Ниже'} {(Number(formData.warning_threshold) * 100).toFixed(0)}% от цели → статус «Риск»
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[color:var(--text-primary)] mb-1">
                    Граница риска
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.critical_threshold}
                    onChange={(e) => setFormData((prev) => ({ ...prev, critical_threshold: e.target.value }))}
                    className="w-full rounded-[14px] border border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] px-4 py-2.5 text-sm text-[color:var(--text-primary)] focus:border-[color:var(--accent)] focus:outline-none"
                  />
                  <p className="mt-1 text-xs text-[color:var(--text-muted)]">
                    {formData.inverse ? 'Выше' : 'Ниже'} {(Number(formData.critical_threshold) * 100).toFixed(0)}% от цели → статус «Критично»
                  </p>
                </div>
              </div>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.inverse}
                  onChange={(e) => setFormData((prev) => ({ ...prev, inverse: e.target.checked }))}
                  className="h-4 w-4 rounded border-[color:var(--border-soft)] text-[color:var(--accent)] focus:ring-[color:var(--accent)]"
                />
                <span className="text-sm text-[color:var(--text-primary)]">
                  Обратный показатель (чем меньше — тем лучше)
                </span>
              </label>
            </form>

            <div className="flex items-center gap-3 border-t border-[color:var(--border-soft)] px-6 py-4">
              <EnhancedButton
                type="button"
                variant="secondary"
                onClick={closeModal}
              >
                Отмена
              </EnhancedButton>
              <EnhancedButton
                type="submit"
                variant="primary"
                disabled={saving}
                onClick={handleSave}
              >
                {saving ? 'Сохранение...' : editTarget ? 'Сохранить' : 'Создать'}
              </EnhancedButton>
            </div>
          </div>
        </div>
      )}
    </>
  );
}