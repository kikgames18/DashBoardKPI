import { useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../lib/api';
import { useToastContext } from '../contexts/ToastContext';

interface CreateTechnicianModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function CreateTechnicianModal({ isOpen, onClose, onSuccess }: CreateTechnicianModalProps) {
  const { success, error: showError } = useToastContext();
  const [formData, setFormData] = useState({
    full_name: '',
    specialization: 'universal',
    hire_date: new Date().toISOString().split('T')[0],
    is_active: true,
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await api.createTechnician({
        full_name: formData.full_name,
        specialization: formData.specialization,
        hire_date: formData.hire_date,
        is_active: formData.is_active,
      });

      success('Сотрудник успешно создан!');
      onSuccess();
      onClose();
      setFormData({
        full_name: '',
        specialization: 'universal',
        hire_date: new Date().toISOString().split('T')[0],
        is_active: true,
      });
    } catch (error: any) {
      showError(error.message || 'Ошибка при создании сотрудника');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-[28px] border border-[color:var(--border-soft)] bg-[color:var(--bg-surface)] shadow-[var(--shadow-panel)]">
        <div className="flex items-start justify-between gap-4 border-b border-[color:var(--border-soft)] px-6 py-5">
          <div>
            <p className="ui-label">Сотрудники</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[color:var(--text-primary)]">
              Новый сотрудник
            </h2>
            <p className="mt-2 text-sm text-[color:var(--text-secondary)]">
              Добавление нового исполнителя в команду сервисного центра.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[14px] text-[color:var(--text-secondary)] transition hover:bg-[color:var(--bg-muted)] hover:text-[color:var(--text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
          <div className="space-y-6 p-6">
            <div>
              <label className="block text-sm font-medium text-[color:var(--text-primary)] mb-2">
                ФИО <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                className="ui-input mt-2"
                placeholder="Введите полное имя сотрудника"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[color:var(--text-primary)] mb-2">
                Специализация
              </label>
              <select
                value={formData.specialization}
                onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                className="ui-input mt-2"
              >
                <option value="computer">Компьютеры</option>
                <option value="household">Бытовая техника</option>
                <option value="mobile">Мобильные устройства</option>
                <option value="universal">Универсальный</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[color:var(--text-primary)] mb-2">
                Дата найма
              </label>
              <input
                type="date"
                value={formData.hire_date}
                onChange={(e) => setFormData({ ...formData, hire_date: e.target.value })}
                className="ui-input mt-2"
              />
            </div>

            <div className="flex items-center rounded-[18px] border border-[color:var(--border-soft)] bg-[color:var(--bg-muted)] p-4">
              <input
                type="checkbox"
                id="create_is_active"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="h-5 w-5 rounded border-[color:var(--border-strong)] text-blue-600 focus:ring-blue-500"
              />
              <label htmlFor="create_is_active" className="ml-3 text-sm font-medium text-[color:var(--text-primary)] cursor-pointer">
                Активен
              </label>
            </div>
          </div>
        </form>

        <div className="flex flex-col-reverse gap-3 border-t border-[color:var(--border-soft)] px-6 py-4 md:flex-row md:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-[14px] border border-[color:var(--border-soft)] px-5 py-2.5 text-sm font-medium text-[color:var(--text-secondary)] transition hover:bg-[color:var(--bg-muted)] hover:text-[color:var(--text-primary)]"
          >
            Отмена
          </button>
          <button
            type="submit"
            disabled={loading}
            onClick={handleSubmit}
            className="inline-flex items-center justify-center rounded-[14px] bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Создание...' : 'Создать сотрудника'}
          </button>
        </div>
      </div>
    </div>
  );
}
