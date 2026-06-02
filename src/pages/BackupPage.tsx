import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../lib/api';
import {
  Download,
  Upload,
  Database,
  AlertCircle,
  CheckCircle,
  Loader,
  FileJson,
  Clock,
} from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { EnhancedButton } from '../components/EnhancedButton';

export function BackupPage() {
  const { isAdmin } = useAuth();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [backupData, setBackupData] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<{
    version: string;
    created_at: string;
    stats: { label: string; count: number }[];
  } | null>(null);

  if (!isAdmin) {
    return (
      <div className="p-6">
        <GlassCard className="flex items-start gap-3 border border-rose-200/50 p-5 dark:border-rose-800/50">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
          <div>
            <p className="font-medium text-[color:var(--text-primary)]">Доступ запрещён</p>
            <p className="mt-1 text-sm text-[color:var(--text-secondary)]">
              Только администраторы могут управлять резервными копиями.
            </p>
          </div>
        </GlassCard>
      </div>
    );
  }

  const handleCreateBackup = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const res: any = await api.createBackup();
      const backup = res.backup;
      setBackupData(res);

      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setMessage({ type: 'success', text: 'Резервная копия успешно создана и загружена' });
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Ошибка при создании резервной копии' });
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setPendingFile(file);
    setMessage(null);
    setShowModal(true);

    try {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const backup = JSON.parse(e.target?.result as string);
          if (!backup.data || !backup.version) {
            setFilePreview(null);
            setMessage({ type: 'error', text: 'Неверный формат файла резервной копии' });
            setShowModal(false);
            return;
          }
          setFilePreview({
            version: backup.version,
            created_at: backup.created_at || '—',
            stats: [
              { label: 'Заказы', count: backup.data.orders?.length || 0 },
              { label: 'Сотрудники', count: backup.data.technicians?.length || 0 },
              { label: 'Записи аудита', count: backup.data.audit_log?.length || 0 },
              { label: 'Уведомления', count: backup.data.notifications?.length || 0 },
            ],
          });
        } catch {
          setFilePreview(null);
          setMessage({ type: 'error', text: 'Не удалось прочитать файл' });
          setShowModal(false);
        }
      };
      reader.readAsText(file);
    } catch {
      setFilePreview(null);
      setMessage({ type: 'error', text: 'Ошибка при чтении файла' });
      setShowModal(false);
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingFile) return;
    setShowModal(false);
    setLoading(true);
    setMessage(null);

    try {
      const text = await pendingFile.text();
      const backup = JSON.parse(text);
      await api.restoreBackup(backup);
      setMessage({ type: 'success', text: 'Резервная копия успешно восстановлена' });
      setTimeout(() => window.location.reload(), 2000);
    } catch (error: any) {
      setMessage({
        type: 'error',
        text: error.message || 'Ошибка при восстановлении резервной копии',
      });
    } finally {
      setLoading(false);
      setPendingFile(null);
      setFilePreview(null);
    }
  };

  const dismissModal = () => {
    setShowModal(false);
    setPendingFile(null);
    setFilePreview(null);
    const input = document.getElementById('backup-file-input') as HTMLInputElement;
    if (input) input.value = '';
  };

  return (
    <div className="space-y-8 p-6">
      <section>
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[color:var(--bg-accent-soft)] text-[color:var(--accent)]">
            <Database className="h-6 w-6" />
          </div>
          <div>
            <h1 className="ui-page-title">Резервное копирование</h1>
            <p className="ui-page-subtitle">Создание и восстановление резервных копий данных</p>
          </div>
        </div>
      </section>

      {message && (
        <GlassCard
          className={`flex items-center gap-3 border p-4 ${
            message.type === 'success'
              ? 'border-emerald-200/50 dark:border-emerald-800/50'
              : 'border-rose-200/50 dark:border-rose-800/50'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle className="h-5 w-5 shrink-0 text-emerald-500" />
          ) : (
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-500" />
          )}
          <p className="text-sm font-medium text-[color:var(--text-primary)]">{message.text}</p>
        </GlassCard>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Создание */}
        <GlassCard className="flex min-h-[28rem] flex-col p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[color:var(--bg-accent-soft)] text-[color:var(--accent)]">
              <Download className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[color:var(--text-primary)]">
                Создать резервную копию
              </h2>
              <p className="text-sm text-[color:var(--text-secondary)]">
                Экспорт всех данных системы
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-1 flex-col">
            <div className="flex-1 rounded-[14px] bg-[color:var(--bg-muted)] p-5">
              <p className="mb-3 text-sm font-medium text-[color:var(--text-primary)]">
                Что будет включено:
              </p>
              <ul className="space-y-2 text-sm text-[color:var(--text-secondary)]">
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[color:var(--accent)]" />
                  <span>Все заказы</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[color:var(--accent)]" />
                  <span>Все сотрудники</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[color:var(--accent)]" />
                  <span>История изменений</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[color:var(--accent)]" />
                  <span>Уведомления</span>
                </li>
                <li className="flex items-start gap-2 text-[color:var(--text-muted)]">
                  <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[color:var(--text-muted)]" />
                  <span>Пользователи <span className="italic">(не включаются)</span></span>
                </li>
              </ul>
            </div>
          </div>

          <EnhancedButton
            variant="primary"
            icon={loading ? Loader : Download}
            fullWidth
            onClick={handleCreateBackup}
            disabled={loading}
            className="mt-6"
          >
            {loading ? 'Создание...' : 'Создать резервную копию'}
          </EnhancedButton>
        </GlassCard>

        {/* Восстановление */}
        <GlassCard className="flex min-h-[28rem] flex-col p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[color:var(--text-primary)]">
                Восстановить из копии
              </h2>
              <p className="text-sm text-[color:var(--text-secondary)]">
                Импорт данных из файла
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-1 flex-col">
            <GlassCard className="flex-1 border border-amber-200/50 bg-amber-50/50 p-5 dark:border-amber-800/50 dark:bg-amber-900/10">
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
                <div className="text-sm">
                  <p className="mb-1 font-medium text-amber-800 dark:text-amber-200">
                    Внимание!
                  </p>
                  <p className="text-amber-700 dark:text-amber-300">
                    Восстановление заменит все текущие данные (кроме пользователей). Убедитесь, что
                    у вас есть актуальная резервная копия.
                  </p>
                </div>
              </div>
            </GlassCard>
          </div>

          <input
            type="file"
            accept=".json"
            onChange={handleFileSelect}
            disabled={loading}
            className="hidden"
            id="backup-file-input"
          />
          <EnhancedButton
            variant="success"
            icon={loading ? Loader : Upload}
            fullWidth
            disabled={loading}
            className="mt-6"
            onClick={() => document.getElementById('backup-file-input')?.click()}
          >
            {loading ? 'Восстановление...' : 'Выбрать файл и восстановить'}
          </EnhancedButton>
        </GlassCard>
      </div>

      {/* Информация о созданной копии */}
      {backupData && (
        <GlassCard className="p-6">
          <div className="mb-4 flex items-center gap-3">
            <FileJson className="h-5 w-5 text-[color:var(--text-muted)]" />
            <h2 className="text-lg font-semibold text-[color:var(--text-primary)]">
              Информация о резервной копии
            </h2>
          </div>
          <div className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: 'Версия формата', value: backupData.backup?.version },
              {
                label: 'Дата создания',
                value: new Date(backupData.backup?.created_at).toLocaleString('ru-RU'),
              },
            ].map((item) => (
              <div key={item.label}>
                <p className="text-[color:var(--text-muted)]">{item.label}</p>
                <p className="font-medium text-[color:var(--text-primary)]">{item.value}</p>
              </div>
            ))}
            {[
              { label: 'Заказов', count: backupData.stats?.orders_count || 0 },
              { label: 'Сотрудников', count: backupData.stats?.technicians_count || 0 },
              { label: 'Записей в истории', count: backupData.stats?.audit_entries || 0 },
              { label: 'Уведомлений', count: backupData.stats?.notifications_count || 0 },
            ].map((item) => (
              <div key={item.label}>
                <p className="text-[color:var(--text-muted)]">{item.label}</p>
                <p className="font-medium text-[color:var(--text-primary)]">{item.count}</p>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Модал подтверждения восстановления */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
          <div
            className="w-full max-w-md rounded-[22px] border border-[color:var(--border-soft)] bg-[color:var(--bg-surface)] p-6 shadow-[var(--shadow-panel)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400">
                <AlertCircle className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-semibold text-[color:var(--text-primary)]">
                Подтверждение восстановления
              </h3>
            </div>

            {filePreview && (
              <>
                <div className="mb-4 rounded-[14px] bg-[color:var(--bg-muted)] p-4 text-sm">
                  <div className="mb-1 flex items-center gap-2 text-[color:var(--text-muted)]">
                    <FileJson className="h-4 w-4" />
                    <span>{pendingFile?.name}</span>
                  </div>
                  <div className="mb-1 flex items-center gap-2 text-[color:var(--text-muted)]">
                    <Clock className="h-4 w-4" />
                    <span>Создан: {new Date(filePreview.created_at).toLocaleString('ru-RU')}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {filePreview.stats.map((s) => (
                      <div key={s.label}>
                        <span className="text-[color:var(--text-muted)]">{s.label}:</span>{' '}
                        <span className="font-medium text-[color:var(--text-primary)]">
                          {s.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="mb-6 text-sm text-[color:var(--text-secondary)]">
                  Все текущие данные будут заменены. Пользователи не затрагиваются.
                </p>
              </>
            )}

            <div className="flex justify-end gap-3">
              <EnhancedButton variant="secondary" onClick={dismissModal}>
                Отмена
              </EnhancedButton>
              <EnhancedButton variant="danger" onClick={handleConfirmRestore}>
                Восстановить
              </EnhancedButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
