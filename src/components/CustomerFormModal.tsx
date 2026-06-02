import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Customer, api } from '../lib/api';
import { useToastContext } from '../contexts/ToastContext';
import { EnhancedButton } from './EnhancedButton';

interface CustomerFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  customer?: Customer | null;
}

type CustomerFormState = {
  full_name: string;
  phone: string;
  email: string;
  customer_type: 'individual' | 'business' | 'vip';
  notes: string;
};

const initialState: CustomerFormState = {
  full_name: '',
  phone: '',
  email: '',
  customer_type: 'individual',
  notes: '',
};

export function CustomerFormModal({
  isOpen,
  onClose,
  onSuccess,
  customer,
}: CustomerFormModalProps) {
  const { success, error: showError } = useToastContext();
  const [formData, setFormData] = useState<CustomerFormState>(initialState);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setFormData({
      full_name: customer?.full_name || '',
      phone: customer?.phone || '',
      email: customer?.email || '',
      customer_type: customer?.customer_type || 'individual',
      notes: customer?.notes || '',
    });
    setFieldErrors({});
  }, [customer, isOpen]);

  const validateForm = () => {
    const errors: Record<string, string> = {};
    const phoneRegex = /^[\d\s\-+()]+$/;

    if (!formData.full_name.trim()) {
      errors.full_name = 'Укажите имя клиента.';
    }

    if (!formData.phone.trim()) {
      errors.phone = 'Укажите телефон клиента.';
    } else if (!phoneRegex.test(formData.phone)) {
      errors.phone = 'Проверьте формат телефона.';
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Проверьте формат email.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const payload = {
        full_name: formData.full_name.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim() || undefined,
        customer_type: formData.customer_type,
        notes: formData.notes.trim() || undefined,
      };

      if (customer) {
        await api.updateCustomer(customer.id, payload);
        success('Клиент обновлён.');
      } else {
        await api.createCustomer(payload);
        success('Клиент создан.');
      }

      onSuccess();
      onClose();
    } catch (error: any) {
      showError(error.message || 'Не удалось сохранить данные клиента.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] border border-[color:var(--border-soft)] bg-[color:var(--bg-surface)] shadow-[var(--shadow-panel)]">
        <div className="flex items-start justify-between gap-4 border-b border-[color:var(--border-soft)] px-6 py-5">
          <div>
            <p className="ui-label">CRM клиентов</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[color:var(--text-primary)]">
              {customer ? 'Редактирование клиента' : 'Новый клиент'}
            </h2>
            <p className="ui-helper mt-2">
              Контакты, тип клиента и внутренние заметки. Эти данные используются в заказах и
              CRM-карточке.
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
          <div className="space-y-6 px-6 py-6">
            <section className="space-y-4">
              <div>
                <p className="ui-label">Контакты</p>
                <h3 className="mt-2 text-lg font-semibold text-[color:var(--text-primary)]">
                  Основные данные клиента
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="ui-label">Имя клиента</label>
                  <input
                    type="text"
                    value={formData.full_name}
                    onChange={(event) =>
                      setFormData({ ...formData, full_name: event.target.value })
                    }
                    className={`ui-input mt-2 ${fieldErrors.full_name ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/20' : ''}`}
                    required
                  />
                  {fieldErrors.full_name && (
                    <p className="mt-1.5 text-sm text-rose-600 dark:text-rose-300">
                      {fieldErrors.full_name}
                    </p>
                  )}
                </div>

                <div>
                  <label className="ui-label">Телефон</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(event) => setFormData({ ...formData, phone: event.target.value })}
                    className={`ui-input mt-2 ${fieldErrors.phone ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/20' : ''}`}
                    required
                  />
                  {fieldErrors.phone && (
                    <p className="mt-1.5 text-sm text-rose-600 dark:text-rose-300">
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <div>
                <p className="ui-label">Дополнительно</p>
                <h3 className="mt-2 text-lg font-semibold text-[color:var(--text-primary)]">
                  Канал связи и сегмент клиента
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="ui-label">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(event) => setFormData({ ...formData, email: event.target.value })}
                    className={`ui-input mt-2 ${fieldErrors.email ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/20' : ''}`}
                    placeholder="client@example.com"
                  />
                  {fieldErrors.email && (
                    <p className="mt-1.5 text-sm text-rose-600 dark:text-rose-300">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label className="ui-label">Тип клиента</label>
                  <select
                    value={formData.customer_type}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        customer_type: event.target.value as 'individual' | 'business' | 'vip',
                      })
                    }
                    className="ui-input mt-2"
                  >
                    <option value="individual">Физлицо</option>
                    <option value="business">Компания</option>
                    <option value="vip">VIP</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="ui-label">Заметки</label>
                <textarea
                  rows={5}
                  value={formData.notes}
                  onChange={(event) => setFormData({ ...formData, notes: event.target.value })}
                  className="ui-input mt-2 min-h-[8rem]"
                  placeholder="Предпочтения клиента, комментарии по обслуживанию, важные договорённости."
                />
                <p className="ui-helper mt-2">
                  Заметки видны только внутри системы и помогают менеджеру быстрее работать с
                  клиентом.
                </p>
              </div>
            </section>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-[color:var(--border-soft)] px-6 py-4 md:flex-row md:justify-end">
            <EnhancedButton type="button" variant="secondary" onClick={onClose}>
              Отмена
            </EnhancedButton>
            <EnhancedButton type="submit" disabled={loading}>
              {loading ? 'Сохранение...' : customer ? 'Сохранить изменения' : 'Создать клиента'}
            </EnhancedButton>
          </div>
        </form>
      </div>
    </div>
  );
}
