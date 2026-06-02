import { useEffect, useState } from 'react';
import { AuditLogEntry, api } from '../lib/api';
import {
  History,
  FileText,
  Users,
  UserRound,
  MessageSquareText,
  UserCog,
  SearchX,
} from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { EnhancedButton } from '../components/EnhancedButton';

export function AuditLogPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<{ entityType?: string; entityId?: string }>({});

  useEffect(() => {
    loadLogs();
  }, [filter]);

  const loadLogs = async () => {
    try {
      const data = await api.getAuditLog(filter.entityType, filter.entityId, 100);
      setLogs(data || []);
    } catch (error) {
      console.error('Error loading audit log:', error);
    } finally {
      setLoading(false);
    }
  };

  const ENTITY_CONFIG: Record<string, { label: string; icon: React.ElementType }> = {
    order: { label: 'Заказ', icon: FileText },
    technician: { label: 'Сотрудник', icon: Users },
    profile: { label: 'Профиль', icon: UserCog },
    customer: { label: 'Клиент', icon: UserRound },
    feedback: { label: 'Отзыв', icon: MessageSquareText },
  };

  const getEntityConfig = (type: string) =>
    ENTITY_CONFIG[type] || { label: type, icon: FileText };

  const ACTION_CONFIG: Record<string, { label: string; cls: string }> = {
    create: {
      label: 'Создание',
      cls: 'bg-emerald-100 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300',
    },
    update: {
      label: 'Обновление',
      cls: 'bg-sky-100 dark:bg-sky-900/20 text-sky-700 dark:text-sky-300',
    },
    delete: {
      label: 'Удаление',
      cls: 'bg-rose-100 dark:bg-rose-900/20 text-rose-700 dark:text-rose-300',
    },
  };

  const formatFieldValue = (value: unknown): string => {
    if (value === null || value === undefined) return '—';
    if (typeof value === 'boolean') return value ? 'Да' : 'Нет';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  };

  const LABEL_MAPS: Record<string, Record<string, string>> = {
    status: { pending: 'Ожидает', in_progress: 'В работе', completed: 'Завершено', cancelled: 'Отменено' },
    priority: { low: 'Низкий', normal: 'Обычный', high: 'Высокий', urgent: 'Срочный' },
    device_type: { computer: 'Компьютер', laptop: 'Ноутбук', printer: 'Принтер', scanner: 'Сканер', other: 'Прочее' },
    specialization: { computer: 'Компьютеры', household: 'Бытовая техника', mobile: 'Мобильные', universal: 'Универсал' },
  };

  const mapLabel = (field: string, value: string) => LABEL_MAPS[field]?.[value] ?? value;

  const FIELD_LABELS: Record<string, string> = {
    status: 'Статус', priority: 'Приоритет', customer_name: 'Клиент',
    device_type: 'Устройство', full_name: 'Полное имя', specialization: 'Специализация',
    is_active: 'Активен', issue_description: 'Описание проблемы', assigned_to: 'Техник',
    email: 'Email', phone: 'Телефон', rating: 'Оценка', comment: 'Комментарий',
  };

  const formatChanges = (log: AuditLogEntry): string => {
    const oldVals = log.old_values
      ? (typeof log.old_values === 'string' ? JSON.parse(log.old_values) : log.old_values)
      : {};
    const newVals = log.new_values
      ? (typeof log.new_values === 'string' ? JSON.parse(log.new_values) : log.new_values)
      : {};

    if (log.action === 'create') {
      const parts: string[] = [];
      if (newVals.customer_name) parts.push(`Клиент: ${newVals.customer_name}`);
      if (newVals.device_type) {
        parts.push(`Устройство: ${mapLabel('device_type', newVals.device_type)}${newVals.device_brand ? ' ' + newVals.device_brand : ''}${newVals.device_model ? ' ' + newVals.device_model : ''}`);
      }
      if (newVals.full_name) parts.push(`ФИО: ${newVals.full_name}`);
      if (newVals.rating !== undefined) parts.push(`Оценка: ${newVals.rating}`);
      if (newVals.email) parts.push(`Email: ${newVals.email}`);
      return parts.length > 0 ? parts.join(', ') : '—';
    }

    const changes: string[] = [];

    if (log.entity_type === 'profile' && (oldVals.password_changed || newVals.password_changed)) {
      changes.push('Смена пароля');
    }

    const checkFields = [
      'status', 'priority', 'customer_name', 'device_type', 'full_name',
      'specialization', 'is_active', 'issue_description', 'assigned_to',
      'email', 'phone', 'rating', 'comment',
    ];

    for (const field of checkFields) {
      const oldVal = oldVals[field];
      const newVal = newVals[field];
      if (oldVal === newVal && (oldVal === null || oldVal === undefined)) continue;
      if (oldVal === newVal) continue;

      let oldLabel = formatFieldValue(oldVal);
      let newLabel = formatFieldValue(newVal);

      if (field === 'status' || field === 'priority' || field === 'device_type' || field === 'specialization') {
        oldLabel = mapLabel(field, oldLabel);
        newLabel = mapLabel(field, newLabel);
      } else if (field === 'is_active') {
        oldLabel = oldVal ? 'Активен' : 'Неактивен';
        newLabel = newVal ? 'Активен' : 'Неактивен';
      } else if (field === 'assigned_to') {
        if (oldVal) {
          oldLabel = oldVals.technician_name || 'Назначен';
        } else {
          oldLabel = 'Не назначен';
        }
        if (newVal) {
          newLabel = newVals.technician_name || 'Назначен';
        } else {
          newLabel = 'Не назначен';
        }
        if (oldLabel === 'Не назначен' && newLabel === 'Назначен') {
          changes.push(`Назначен техник: ${newVals.technician_name || ''}`);
          continue;
        }
        if (oldLabel === 'Назначен' && newLabel === 'Не назначен') continue;
        if (oldLabel === newLabel) continue;
        changes.push(`Техник: ${oldLabel} → ${newLabel}`);
        continue;
      }

      changes.push(`${FIELD_LABELS[field] || field}: ${oldLabel} → ${newLabel}`);
    }

    return changes.length > 0 ? changes.join(', ') : '—';
  };

  const getEntityInfo = (log: AuditLogEntry): { label: string; value: string }[] => {
    const values = (() => {
      const src = log.new_values || log.old_values;
      return src ? (typeof src === 'string' ? JSON.parse(src) : src) : {};
    })();

    if (log.entity_type === 'order') {
      const info: { label: string; value: string }[] = [];
      if (values.customer_name) info.push({ label: 'Клиент', value: values.customer_name });
      if (values.device_type) {
        const device = mapLabel('device_type', values.device_type);
        const brand = values.device_brand ? ` ${values.device_brand}` : '';
        const model = values.device_model ? ` ${values.device_model}` : '';
        info.push({ label: 'Устройство', value: `${device}${brand}${model}`.trim() });
      }
      return info;
    }

    if (log.entity_type === 'technician') {
      const info: { label: string; value: string }[] = [];
      if (values.full_name) info.push({ label: 'ФИО', value: values.full_name });
      if (values.hire_date) {
        info.push({
          label: 'Дата найма',
          value: new Date(values.hire_date).toLocaleDateString('ru-RU'),
        });
      }
      if (values.specialization) info.push({ label: 'Специализация', value: mapLabel('specialization', values.specialization) });
      return info;
    }

    if (log.entity_type === 'feedback') {
      const info: { label: string; value: string }[] = [];
      if (values.rating !== undefined) info.push({ label: 'Оценка', value: `${values.rating}/5` });
      if (values.comment) info.push({ label: 'Комментарий', value: values.comment });
      return info;
    }

    if (log.entity_type === 'customer') {
      const info: { label: string; value: string }[] = [];
      if (values.full_name) info.push({ label: 'ФИО', value: values.full_name });
      if (values.phone) info.push({ label: 'Телефон', value: values.phone });
      return info;
    }

    return [];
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
      <section>
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[color:var(--bg-accent-soft)] text-[color:var(--accent)]">
            <History className="h-6 w-6" />
          </div>
          <div>
            <h1 className="ui-page-title">История изменений</h1>
            <p className="ui-page-subtitle">Лог всех изменений в системе</p>
          </div>
        </div>
      </section>

      <GlassCard className="p-4">
        <div className="flex flex-col gap-4 md:flex-row">
          <div className="flex-1">
            <label className="ui-label mb-1">Тип сущности</label>
            <select
              value={filter.entityType || ''}
              onChange={(e) => setFilter({ ...filter, entityType: e.target.value || undefined })}
              className="ui-input"
            >
              <option value="">Все типы</option>
              {Object.entries(ENTITY_CONFIG).map(([key, cfg]) => (
                <option key={key} value={key}>{cfg.label}</option>
              ))}
            </select>
          </div>
          <div className="flex-1">
            <label className="ui-label mb-1">ID сущности</label>
            <input
              type="text"
              value={filter.entityId || ''}
              onChange={(e) => setFilter({ ...filter, entityId: e.target.value || undefined })}
              placeholder="Введите ID..."
              className="ui-input"
            />
          </div>
          <div className="flex items-end">
            <EnhancedButton
              variant="secondary"
              icon={SearchX}
              onClick={() => setFilter({})}
            >
              Сбросить
            </EnhancedButton>
          </div>
        </div>
      </GlassCard>

      <GlassCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[color:var(--bg-muted)] text-left text-[color:var(--text-secondary)]">
              <tr className="border-b border-[color:var(--border-soft)]">
                <th className="px-4 py-3 font-medium md:px-6">Дата</th>
                <th className="px-4 py-3 font-medium md:px-6">Тип</th>
                <th className="px-4 py-3 font-medium md:px-6">Действие</th>
                <th className="px-4 py-3 font-medium md:px-6">Изменил</th>
                <th className="px-4 py-3 font-medium md:px-6">Изменения</th>
                <th className="px-4 py-3 font-medium md:px-6">Информация</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--border-soft)]">
              {logs.map((log) => {
                const Icon = getEntityConfig(log.entity_type).icon;
                const actionCfg = ACTION_CONFIG[log.action] || { label: log.action, cls: '' };
                return (
                  <tr key={log.id} className="hover:bg-[color:var(--bg-muted)]">
                    <td className="whitespace-nowrap px-4 py-4 text-xs text-[color:var(--text-secondary)] md:px-6">
                      {new Date(log.created_at).toLocaleString('ru-RU')}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 md:px-6">
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-[color:var(--text-muted)]" />
                        <span className="font-medium text-[color:var(--text-primary)]">
                          {getEntityConfig(log.entity_type).label}
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 md:px-6">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${actionCfg.cls}`}>
                        {actionCfg.label}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-sm text-[color:var(--text-primary)] md:px-6">
                      {log.changed_by_name || log.changed_by_email || 'Система'}
                    </td>
                    <td className="px-4 py-4 text-sm text-[color:var(--text-secondary)] md:px-6">
                      <div className="max-w-md leading-relaxed">{formatChanges(log)}</div>
                    </td>
                    <td className="px-4 py-4 text-sm md:px-6">
                      {getEntityInfo(log).length > 0 ? (
                        <div className="space-y-0.5">
                          {getEntityInfo(log).map((info, idx) => (
                            <div key={idx} className="text-xs">
                              <span className="text-[color:var(--text-muted)]">{info.label}:</span>{' '}
                              <span className="font-medium text-[color:var(--text-primary)]">
                                {info.value}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[color:var(--text-muted)]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {logs.length === 0 && (
          <div className="px-6 py-12 text-center text-[color:var(--text-secondary)]">
            История изменений пуста
          </div>
        )}
      </GlassCard>
    </div>
  );
}
