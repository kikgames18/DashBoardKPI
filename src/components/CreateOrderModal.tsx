import { useState, useEffect } from 'react';
import { Upload, X } from 'lucide-react';
import { api, Technician } from '../lib/api';
import { useToastContext } from '../contexts/ToastContext';

interface CreateOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const initialState = {
  customer_id: '',
  customer_name: '',
  customer_phone: '',
  device_type: 'computer',
  device_brand: 'HP',
  device_model: 'Pavilion',
  issue_description: '',
  status: 'pending',
  priority: 'normal',
  estimated_cost: '',
  assigned_to: '',
  due_date: '',
  sla_hours: '',
};

export function CreateOrderModal({ isOpen, onClose, onSuccess }: CreateOrderModalProps) {
  const { success, error: showError } = useToastContext();
  const [formData, setFormData] = useState({ ...initialState });
  const [file, setFile] = useState<File | null>(null);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      Promise.all([
        api.getTechnicians().then((data) => setTechnicians(data || [])).catch(() => {}),
      ]);
    }
  }, [isOpen]);

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.customer_name.trim()) errors.customer_name = 'Укажите имя клиента.';
    if (!formData.customer_phone.trim()) errors.customer_phone = 'Укажите телефон клиента.';
    if (!formData.issue_description.trim()) errors.issue_description = 'Опишите проблему.';
    if (formData.estimated_cost && isNaN(Number(formData.estimated_cost))) {
      errors.estimated_cost = 'Введите корректное число.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const getInputClassName = (field: string) =>
    `ui-input mt-2 ${fieldErrors[field] ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/20' : ''}`;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFieldErrors({});
    if (!validateForm()) return;
    setLoading(true);

    try {
      const order: any = await api.createOrder({
        customer_id: formData.customer_id || undefined,
        customer_name: formData.customer_name.trim(),
        customer_phone: formData.customer_phone.trim(),
        device_type: formData.device_type,
        device_brand: formData.device_brand.trim() || undefined,
        device_model: formData.device_model.trim() || undefined,
        issue_description: formData.issue_description.trim(),
        status: 'pending',
        priority: formData.priority,
        estimated_cost: formData.estimated_cost ? Number(formData.estimated_cost) : undefined,
        assigned_to: formData.assigned_to || undefined,
        due_date: formData.due_date || undefined,
        sla_hours: formData.sla_hours ? Number(formData.sla_hours) : undefined,
      });

      if (file && order?.id) {
        try {
          await api.uploadOrderAttachment(order.id, file);
        } catch {
          showError('Заказ создан, но не удалось загрузить файл.');
        }
      }

      success('Заказ успешно создан.');
      onSuccess();
      onClose();
      setFormData({ ...initialState });
      setFile(null);
    } catch (error: any) {
      showError(error.message || 'Не удалось создать заказ.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[28px] border border-[color:var(--border-soft)] bg-[color:var(--bg-surface)] shadow-[var(--shadow-panel)]">
        <div className="flex items-start justify-between gap-4 border-b border-[color:var(--border-soft)] px-6 py-5">
          <div>
            <p className="ui-label">Новый заказ</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[color:var(--text-primary)]">
              Создание заказа на ремонт
            </h2>
            <p className="ui-helper mt-2">
              Заполните клиента, устройство и параметры выполнения. Обязательные поля отмечены автоматически при проверке.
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
          <div className="space-y-8 px-6 py-6">
            <section className="space-y-4">
              <div>
                <p className="ui-label">Контактные данные</p>
                <p className="ui-helper mt-2">
                  Если выбрать клиента из CRM, его данные автоматически подставятся в заказ.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-[color:var(--text-primary)]">
                  Имя клиента <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.customer_name}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, customer_name: e.target.value }))
                  }
                  className={getInputClassName('customer_name')}
                  placeholder="Иванов Иван"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[color:var(--text-primary)]">
                  Телефон клиента <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.customer_phone}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, customer_phone: e.target.value }))
                  }
                  className={getInputClassName('customer_phone')}
                  placeholder="+7 (999) 111-22-33"
                />
              </div>
            </section>

            <section className="space-y-4">
              <div>
                <p className="ui-label">Устройство</p>
                <p className="ui-helper mt-2">Описание техники и неисправности</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-[color:var(--text-primary)]">
                  Тип устройства
                </label>
                <select
                  value={formData.device_type}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, device_type: e.target.value }))
                  }
                  className="ui-input mt-2"
                >
                  <option value="computer">Компьютер</option>
                  <option value="laptop">Ноутбук</option>
                  <option value="printer">Принтер</option>
                  <option value="scanner">Сканер</option>
                  <option value="other">Прочее</option>
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-[color:var(--text-primary)]">
                    Бренд
                  </label>
                  <input
                    type="text"
                    value={formData.device_brand}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, device_brand: e.target.value }))
                    }
                    className="ui-input mt-2"
                    placeholder="HP"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[color:var(--text-primary)]">
                    Модель
                  </label>
                  <input
                    type="text"
                    value={formData.device_model}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, device_model: e.target.value }))
                    }
                    className="ui-input mt-2"
                    placeholder="Pavilion"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[color:var(--text-primary)]">
                  Описание проблемы <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={formData.issue_description}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, issue_description: e.target.value }))
                  }
                  className={getInputClassName('issue_description')}
                  rows={3}
                  placeholder="Перегревается процессор, требуется замена термопасты"
                />
              </div>
            </section>

            <section className="space-y-4">
              <div>
                <p className="ui-label">Рабочие параметры</p>
                <p className="ui-helper mt-2">
                  Статус, сроки и стоимость
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-[color:var(--text-primary)]">
                    Приоритет
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, priority: e.target.value }))
                    }
                    className="ui-input mt-2"
                  >
                    <option value="low">Низкий</option>
                    <option value="normal">Обычный</option>
                    <option value="high">Высокий</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[color:var(--text-primary)]">
                    Предварительная стоимость
                  </label>
                  <input
                    type="text"
                    value={formData.estimated_cost}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, estimated_cost: e.target.value }))
                    }
                    className={getInputClassName('estimated_cost')}
                    placeholder="2790"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[color:var(--text-primary)]">
                  Назначить техника
                </label>
                <select
                  value={formData.assigned_to}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, assigned_to: e.target.value }))
                  }
                  className="ui-input mt-2"
                >
                  <option value="">Не назначен</option>
                  {technicians.map((tech) => (
                    <option key={tech.id} value={tech.id}>
                      {tech.full_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-[color:var(--text-primary)]">
                    Плановая дата
                  </label>
                  <input
                    type="date"
                    value={formData.due_date}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, due_date: e.target.value }))
                    }
                    className="ui-input mt-2"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[color:var(--text-primary)]">
                    SLA, часы
                  </label>
                  <input
                    type="text"
                    value={formData.sla_hours}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, sla_hours: e.target.value }))
                    }
                    className="ui-input mt-2"
                    placeholder="72"
                  />
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <p className="ui-label">Вложения по заказу</p>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-[18px] border-2 border-dashed border-[color:var(--border-soft)] bg-[color:var(--bg-muted)] px-4 py-6 text-center transition hover:bg-[color:var(--bg-elevated)]">
                <Upload className="mb-3 h-8 w-8 text-[color:var(--text-muted)]" />
                <span className="text-sm font-medium text-[color:var(--text-primary)]">
                  {file ? file.name : 'Нажмите для загрузки файла'}
                </span>
                <span className="mt-1 text-xs text-[color:var(--text-secondary)]">
                  Изображения, PDF, DOC, DOCX, TXT до 10 МБ
                </span>
                <input
                  type="file"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  accept="image/*,.pdf,.doc,.docx,.txt"
                  className="hidden"
                />
              </label>
              {file && (
                <p className="text-sm text-[color:var(--text-secondary)]">
                  Выбран файл: <span className="font-medium text-[color:var(--text-primary)]">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="ml-2 text-rose-500 hover:text-rose-700"
                  >
                    (удалить)
                  </button>
                </p>
              )}
            </section>
          </div>
        </form>

        <div className="flex flex-col-reverse gap-3 border-t border-[color:var(--border-soft)] px-6 py-4 md:flex-row md:justify-end">
          <button
            type="button"
            onClick={() => { setFormData({ ...initialState }); setFile(null); onClose(); }}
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
            {loading ? 'Создание...' : 'Создать заказ'}
          </button>
        </div>
      </div>
    </div>
  );
}
