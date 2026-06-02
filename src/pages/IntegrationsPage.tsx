import { useState, useEffect, useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clipboard,
  Plug,
  Plus,
  RefreshCw,
  Trash2,
  ToggleLeft,
  ToggleRight,
  WifiOff,
} from 'lucide-react';
import { api, type Integration, type IntegrationType } from '../lib/api';
import { EnhancedButton } from '../components/EnhancedButton';
import { GlassCard } from '../components/GlassCard';

const TYPE_LABELS: Record<IntegrationType, string> = {
  '1c': '1С',
  email: 'Email',
  webhook: 'Webhook',
  google_sheets: 'Google Sheets',
};

const DEFAULT_CONFIGS: Record<IntegrationType, string> = {
  '1c': JSON.stringify({ url: '', exchange_type: 'orders', interval_minutes: 60 }, null, 2),
  email: JSON.stringify({ smtp_host: '', smtp_port: 587, username: '', password: '', from: '' }, null, 2),
  webhook: JSON.stringify({ url: 'https://example.com/webhook', method: 'POST', headers: {} }, null, 2),
  google_sheets: JSON.stringify({
    field_mapping: {
      customer_name: 'Имя',
      customer_phone: 'Телефон',
      device_type: 'Тип устройства',
      device_brand: 'Бренд',
      device_model: 'Модель',
      issue_description: 'Описание проблемы',
    },
    default_values: {
      status: 'pending',
      priority: 'normal',
    },
  }, null, 2),
};

const STATUS_LABELS: Record<Integration['status'], string> = {
  connected: 'Подключено',
  disconnected: 'Не подключено',
  error: 'Ошибка',
};

function formatDateTime(value: string | null) {
  if (!value) {
    return 'Нет синхронизации';
  }

  return new Date(value).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getStatusClass(status: Integration['status']) {
  switch (status) {
    case 'connected':
      return 'ui-status ui-status-success';
    case 'error':
      return 'ui-status ui-status-danger';
    default:
      return 'ui-status ui-status-muted';
  }
}

export function IntegrationsPage() {
  const [items, setItems] = useState<Integration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<{
    type: IntegrationType;
    name: string;
    configJson: string;
  }>({
    type: 'webhook',
    name: '',
    configJson: DEFAULT_CONFIGS.webhook,
  });

  const load = async () => {
    setError('');

    try {
      const data = await api.getIntegrations();
      setItems(Array.isArray(data) ? data : []);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Не удалось загрузить интеграции';
      setError(message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const stats = useMemo(() => {
    const connected = items.filter((item) => item.status === 'connected').length;
    const active = items.filter((item) => item.is_active).length;
    const failed = items.filter((item) => item.status === 'error').length;

    return {
      total: items.length,
      connected,
      active,
      failed,
    };
  }, [items]);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();

    let config: Record<string, unknown> = {};

    try {
      config = JSON.parse(form.configJson || '{}') as Record<string, unknown>;
    } catch {
      setError('В поле конфигурации указан некорректный JSON.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      await api.createIntegration({
        type: form.type,
        name: form.name.trim(),
        config,
      });

      setForm({
        type: 'webhook',
        name: '',
        configJson: DEFAULT_CONFIGS.webhook,
      });
      setShowForm(false);
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Не удалось сохранить интеграцию');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (item: Integration) => {
    setError('');

    try {
      await api.updateIntegration(item.id, { is_active: !item.is_active });
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Не удалось обновить состояние интеграции');
    }
  };

  const remove = async (id: string) => {
    if (!confirm('Удалить эту интеграцию?')) {
      return;
    }

    setError('');

    try {
      await api.deleteIntegration(id);
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Не удалось удалить интеграцию');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[24rem] items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-[color:var(--accent)]/30 border-t-[color:var(--accent)]" />
      </div>
    );
  }

  return (
    <div className="space-y-8 p-6">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="ui-page-title">Интеграции</h1>
          <p className="ui-page-subtitle max-w-3xl">
            Подключения к внешним системам, уведомлениям и webhooks. Экран показывает текущее
            состояние обменов и позволяет быстро включать или отключать рабочие каналы.
          </p>
        </div>

        <div className="ui-actions">
          <EnhancedButton variant="secondary" icon={RefreshCw} onClick={() => void load()}>
            Обновить
          </EnhancedButton>
          <EnhancedButton icon={Plus} onClick={() => setShowForm((current) => !current)}>
            {showForm ? 'Скрыть форму' : 'Добавить интеграцию'}
          </EnhancedButton>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <GlassCard className="p-5">
          <p className="text-sm text-[color:var(--text-secondary)]">Всего интеграций</p>
          <p className="mt-3 text-3xl font-semibold text-[color:var(--text-primary)]">
            {stats.total}
          </p>
          <p className="mt-2 text-sm text-[color:var(--text-secondary)]">
            Все зарегистрированные каналы обмена.
          </p>
        </GlassCard>
        <GlassCard className="p-5">
          <p className="text-sm text-[color:var(--text-secondary)]">Активные</p>
          <p className="mt-3 text-3xl font-semibold text-[color:var(--success)]">{stats.active}</p>
          <p className="mt-2 text-sm text-[color:var(--text-secondary)]">
            Интеграции, включенные для работы прямо сейчас.
          </p>
        </GlassCard>
        <GlassCard className="p-5">
          <p className="text-sm text-[color:var(--text-secondary)]">Подключено</p>
          <p className="mt-3 text-3xl font-semibold text-[color:var(--accent)]">
            {stats.connected}
          </p>
          <p className="mt-2 text-sm text-[color:var(--text-secondary)]">
            Каналы со стабильным соединением и ответом.
          </p>
        </GlassCard>
        <GlassCard className="p-5">
          <p className="text-sm text-[color:var(--text-secondary)]">Требуют внимания</p>
          <p className="mt-3 text-3xl font-semibold text-[color:var(--danger)]">{stats.failed}</p>
          <p className="mt-2 text-sm text-[color:var(--text-secondary)]">
            Интеграции со статусом ошибки или сбоя.
          </p>
        </GlassCard>
      </section>

      {error && (
        <GlassCard className="border border-rose-200 bg-rose-50/80 p-4 dark:border-rose-900/40 dark:bg-rose-950/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[color:var(--danger)]" />
            <div>
              <p className="text-sm font-medium text-[color:var(--text-primary)]">
                Не удалось выполнить операцию
              </p>
              <p className="mt-1 text-sm text-[color:var(--text-secondary)]">{error}</p>
            </div>
          </div>
        </GlassCard>
      )}

      {showForm && (
        <GlassCard className="p-6">
          <div className="mb-6">
            <h2 className="ui-section-title">Новая интеграция</h2>
            <p className="mt-1 text-sm text-[color:var(--text-secondary)]">
              {form.type === 'google_sheets'
                ? 'После создания вы получите уникальный URL для Google Apps Script.'
                : 'Добавьте новый канал обмена и задайте базовую конфигурацию в JSON.'}
            </p>
          </div>

          <form onSubmit={handleCreate} className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="ui-label" htmlFor="integration-type">
                  Тип
                </label>
                <select
                  id="integration-type"
                  value={form.type}
                  onChange={(event) => {
                    const newType = event.target.value as IntegrationType;
                    setForm((current) => ({
                      ...current,
                      type: newType,
                      configJson: DEFAULT_CONFIGS[newType],
                    }));
                  }}
                  className="ui-input"
                >
                  {(Object.keys(TYPE_LABELS) as IntegrationType[]).map((type) => (
                    <option key={type} value={type}>
                      {TYPE_LABELS[type]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="ui-label" htmlFor="integration-name">
                  Название
                </label>
                <input
                  id="integration-name"
                  required
                  value={form.name}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, name: event.target.value }))
                  }
                  placeholder="Например: Обмен с 1С"
                  className="ui-input"
                />
              </div>
            </div>

            {form.type === 'google_sheets' && (
              <div className="rounded-[14px] border border-sky-200 bg-sky-50 p-4 text-sm dark:border-sky-900/40 dark:bg-sky-950/20">
                <p className="font-medium text-sky-800 dark:text-sky-300">
                  Как подключить Google Sheets
                </p>
                <ol className="mt-2 list-inside list-decimal space-y-1 text-sky-700 dark:text-sky-400">
                  <li>Создайте таблицу с колонками: Имя, Телефон, Тип устройства, Бренд, Модель, Описание проблемы</li>
                  <li>Создайте интеграцию, сохраните — появится URL вебхука</li>
                  <li>Откройте Google Sheets → Расширения → Apps Script</li>
                  <li>Вставьте код из инструкции (появится после сохранения)</li>
                  <li>Настройте триггер: При изменении → onChange</li>
                </ol>
                <p className="mt-2 text-sky-600 dark:text-sky-500">
                  При добавлении новой строки в таблицу автоматически создаётся заказ.
                </p>
              </div>
            )}

            <div>
              <label className="ui-label" htmlFor="integration-config">
                Конфигурация (JSON)
              </label>
              <textarea
                id="integration-config"
                rows={form.type === 'google_sheets' ? 14 : 7}
                value={form.configJson}
                onChange={(event) =>
                  setForm((current) => ({ ...current, configJson: event.target.value }))
                }
                className="ui-input font-mono text-[13px] leading-6"
                placeholder={form.type === 'google_sheets' ? '{"field_mapping":{...}}' : '{"url":"https://example.com/webhook"}'}
              />
            </div>

            <div className="ui-actions">
              <EnhancedButton type="submit" disabled={saving} icon={Plus}>
                {saving ? 'Сохранение...' : 'Создать интеграцию'}
              </EnhancedButton>
              <EnhancedButton variant="secondary" onClick={() => setShowForm(false)}>
                Отмена
              </EnhancedButton>
            </div>
          </form>
        </GlassCard>
      )}

      <GlassCard className="overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-[color:var(--border-soft)] px-6 py-5 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="ui-section-title">Список подключений</h2>
            <p className="mt-1 text-sm text-[color:var(--text-secondary)]">
              Управление статусами, активностью и составом подключенных сервисов.
            </p>
          </div>
          <div className="text-sm text-[color:var(--text-secondary)]">
            Активно:{' '}
            <span className="font-medium text-[color:var(--text-primary)]">{stats.active}</span> из{' '}
            <span className="font-medium text-[color:var(--text-primary)]">{stats.total}</span>
          </div>
        </div>

        {items.length > 0 ? (
          <div className="ui-table-wrap">
            <table className="min-w-full md:min-w-[760px] w-full text-sm">
              <thead className="text-left text-[color:var(--text-secondary)]">
                <tr className="border-b border-[color:var(--border-soft)] bg-[color:var(--bg-muted)]">
                  <th className="px-6 py-3 font-medium">Интеграция</th>
                  <th className="px-6 py-3 font-medium">Тип</th>
                  <th className="px-6 py-3 font-medium">Статус</th>
                  <th className="px-6 py-3 font-medium">Активность</th>
                  <th className="px-6 py-3 text-right font-medium">Действия</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-[color:var(--border-soft)] last:border-b-0 hover:bg-[color:var(--bg-muted)]"
                  >
                    <td className="px-6 py-4 align-top">
                      <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[color:var(--bg-accent-soft)] text-[color:var(--accent)]">
                          <Plug className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-medium text-[color:var(--text-primary)]">
                            {item.name}
                          </div>
                          <div className="mt-1 text-xs text-[color:var(--text-secondary)]">
                            Последняя синхронизация: {formatDateTime(item.last_sync)}
                          </div>
                          {item.type === 'google_sheets' && (
                            <div className="mt-2 flex items-center gap-2">
                              <code className="truncate rounded-md bg-[color:var(--bg-muted)] px-2 py-1 font-mono text-[11px] text-[color:var(--text-secondary)]">
                                {`${window.location.origin}/api/data/integrations/${item.id}/google-sheets-webhook`}
                              </code>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(
                                    `${window.location.origin}/api/data/integrations/${item.id}/google-sheets-webhook`,
                                  );
                                }}
                                className="shrink-0 rounded-lg p-1.5 text-[color:var(--text-muted)] transition hover:bg-[color:var(--bg-muted)] hover:text-[color:var(--text-primary)]"
                                title="Скопировать URL"
                              >
                                <Clipboard className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 align-top text-[color:var(--text-secondary)]">
                      <span className="ui-status ui-status-info">
                        {TYPE_LABELS[item.type] || item.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 align-top">
                      <span className={getStatusClass(item.status)}>
                        {STATUS_LABELS[item.status]}
                      </span>
                    </td>
                    <td className="px-6 py-4 align-top">
                      <button
                        type="button"
                        onClick={() => void toggleActive(item)}
                        className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium text-[color:var(--text-primary)] transition hover:bg-[color:var(--bg-muted)]"
                        title={item.is_active ? 'Отключить интеграцию' : 'Включить интеграцию'}
                      >
                        {item.is_active ? (
                          <>
                            <ToggleRight className="h-7 w-7 text-[color:var(--success)]" />
                            Включена
                          </>
                        ) : (
                          <>
                            <ToggleLeft className="h-7 w-7 text-[color:var(--text-muted)]" />
                            Выключена
                          </>
                        )}
                      </button>
                    </td>
                    <td className="px-6 py-4 align-top">
                      <div className="ui-actions-compact">
                        <button
                          type="button"
                          onClick={() => void remove(item.id)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-[14px] text-[color:var(--danger)] transition hover:bg-rose-50 dark:hover:bg-rose-950/20"
                          title="Удалить интеграцию"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-10">
            <div className="ui-empty-state">
              Пока нет настроенных интеграций. Добавьте первый канал обмена, чтобы подключить
              уведомления, webhooks или внешние сервисы.
            </div>
          </div>
        )}
      </GlassCard>

      {items.length > 0 && (
        <section className="grid gap-4 md:grid-cols-3">
          <GlassCard className="p-5">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-[color:var(--success)]" />
              <div>
                <p className="text-sm font-medium text-[color:var(--text-primary)]">
                  Стабильные каналы
                </p>
                <p className="mt-1 text-sm text-[color:var(--text-secondary)]">
                  Используются для рабочих уведомлений и обмена без ошибок.
                </p>
              </div>
            </div>
          </GlassCard>
          <GlassCard className="p-5">
            <div className="flex items-center gap-3">
              <WifiOff className="h-5 w-5 text-[color:var(--text-secondary)]" />
              <div>
                <p className="text-sm font-medium text-[color:var(--text-primary)]">
                  Неактивные каналы
                </p>
                <p className="mt-1 text-sm text-[color:var(--text-secondary)]">
                  Отключены вручную и не участвуют в отправке или синхронизации.
                </p>
              </div>
            </div>
          </GlassCard>
          <GlassCard className="p-5">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-[color:var(--warning)]" />
              <div>
                <p className="text-sm font-medium text-[color:var(--text-primary)]">
                  Сбои требуют внимания
                </p>
                <p className="mt-1 text-sm text-[color:var(--text-secondary)]">
                  Если статус ошибки растет, стоит проверить конфигурацию и доступность внешнего
                  сервиса.
                </p>
              </div>
            </div>
          </GlassCard>
        </section>
      )}
    </div>
  );
}
