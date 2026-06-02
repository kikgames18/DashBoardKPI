import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Customer, ServiceOrder, Technician, api } from '../lib/api';
import { OrderAttachments } from './OrderAttachments';
import { useAuth } from '../contexts/AuthContext';
import { useToastContext } from '../contexts/ToastContext';
import { EnhancedButton } from './EnhancedButton';

interface EditOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  order: ServiceOrder | null;
}

type EditOrderState = {
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  device_type: string;
  device_brand: string;
  device_model: string;
  issue_description: string;
  status: string;
  priority: string;
  estimated_cost: string;
  final_cost: string;
  assigned_to: string;
  due_date: string;
  sla_hours: string;
};

export function EditOrderModal({ isOpen, onClose, onSuccess, order }: EditOrderModalProps) {
  const { isAdmin } = useAuth();
  const { success, error: showError } = useToastContext();
  const [formData, setFormData] = useState<EditOrderState>({
    customer_id: '',
    customer_name: '',
    customer_phone: '',
    device_type: 'computer',
    device_brand: '',
    device_model: '',
    issue_description: '',
    status: 'pending',
    priority: 'normal',
    estimated_cost: '',
    final_cost: '',
    assigned_to: '',
    due_date: '',
    sla_hours: '',
  });
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [existingFeedback, setExistingFeedback] = useState<any[]>([]);

  useEffect(() => {
    if (!isOpen || !order) {
      return;
    }

    setFormData({
      customer_id: order.customer_id || '',
      customer_name: order.customer_name || '',
      customer_phone: order.customer_phone || '',
      device_type: order.device_type || 'computer',
      device_brand: order.device_brand || '',
      device_model: order.device_model || '',
      issue_description: order.issue_description || '',
      status: order.status || 'pending',
      priority: order.priority || 'normal',
      estimated_cost: order.estimated_cost ? String(order.estimated_cost) : '',
      final_cost: order.final_cost ? String(order.final_cost) : '',
      assigned_to: order.assigned_to || '',
      due_date: order.due_date ? order.due_date.split('T')[0] : '',
      sla_hours: order.sla_hours ? String(order.sla_hours) : '',
    });

    void Promise.all([loadTechnicians(), loadCustomers(), loadFeedback(order.id)]);
  }, [isOpen, order]);

  const loadTechnicians = async () => {
    try {
      const data = await api.getTechnicians();
      setTechnicians(data || []);
    } catch (error) {
      console.error('Error loading technicians:', error);
    }
  };

  const loadCustomers = async () => {
    try {
      const data = await api.getCustomers();
      setCustomers(data || []);
    } catch (error) {
      console.error('Error loading customers:', error);
    }
  };

  const loadFeedback = async (orderId: string) => {
    try {
      const data = await api.getOrderFeedback(orderId);
      setExistingFeedback(data || []);
    } catch (error) {
      console.error('Error loading feedback:', error);
    }
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};
    const phoneRegex = /^[\d\s\-+()]+$/;

    if (!formData.customer_name.trim()) {
      errors.customer_name = 'Укажите имя клиента.';
    }

    if (!formData.customer_phone.trim()) {
      errors.customer_phone = 'Укажите телефон клиента.';
    } else if (!phoneRegex.test(formData.customer_phone)) {
      errors.customer_phone = 'Проверьте формат телефона.';
    } else if (formData.customer_phone.replace(/\D/g, '').length < 10) {
      errors.customer_phone = 'Телефон должен содержать минимум 10 цифр.';
    }

    if (!formData.issue_description.trim()) {
      errors.issue_description = 'Опишите проблему устройства.';
    } else if (formData.issue_description.trim().length < 10) {
      errors.issue_description = 'Описание проблемы должно быть не короче 10 символов.';
    }

    if (formData.estimated_cost) {
      const value = Number(formData.estimated_cost);
      if (Number.isNaN(value) || value < 0) {
        errors.estimated_cost = 'Предварительная стоимость должна быть положительным числом.';
      }
    }

    if (formData.final_cost) {
      const value = Number(formData.final_cost);
      if (Number.isNaN(value) || value < 0) {
        errors.final_cost = 'Финальная стоимость должна быть положительным числом.';
      }
    }

    if (formData.sla_hours) {
      const value = Number(formData.sla_hours);
      if (Number.isNaN(value) || value <= 0) {
        errors.sla_hours = 'SLA должен быть положительным количеством часов.';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCustomerSelect = (customerId: string) => {
    const selectedCustomer = customers.find((customer) => customer.id === customerId);

    if (!selectedCustomer) {
      setFormData((current) => ({ ...current, customer_id: '' }));
      return;
    }

    setFormData((current) => ({
      ...current,
      customer_id: selectedCustomer.id,
      customer_name: selectedCustomer.full_name,
      customer_phone: selectedCustomer.phone,
    }));
    setFieldErrors((current) => ({
      ...current,
      customer_name: '',
      customer_phone: '',
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!order) {
      return;
    }

    setSubmitError('');
    setFieldErrors({});

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      await api.updateOrder(order.id, {
        customer_id: formData.customer_id || undefined,
        customer_name: formData.customer_name.trim(),
        customer_phone: formData.customer_phone.trim(),
        device_type: formData.device_type,
        device_brand: formData.device_brand.trim() || undefined,
        device_model: formData.device_model.trim() || undefined,
        issue_description: formData.issue_description.trim(),
        status: formData.status,
        priority: formData.priority,
        estimated_cost: formData.estimated_cost ? Number(formData.estimated_cost) : undefined,
        final_cost: formData.final_cost ? Number(formData.final_cost) : undefined,
        assigned_to: formData.assigned_to || undefined,
        completed_date:
          formData.status === 'completed' && !order.completed_date
            ? new Date().toISOString()
            : formData.status !== 'completed'
              ? null
              : undefined,
        due_date: formData.due_date || null,
        sla_hours: formData.sla_hours ? Number(formData.sla_hours) : undefined,
      });

      success('Заказ обновлён.');
      onSuccess();
      onClose();
    } catch (error: any) {
      const message = error.message || 'Не удалось обновить заказ.';
      setSubmitError(message);
      showError(message);
    } finally {
      setLoading(false);
    }
  };

  const getInputClassName = (field: string) =>
    `ui-input mt-2 ${fieldErrors[field] ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/20' : ''}`;

  if (!isOpen || !order) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[28px] border border-[color:var(--border-soft)] bg-[color:var(--bg-surface)] shadow-[var(--shadow-panel)]">
        <div className="flex items-start justify-between gap-4 border-b border-[color:var(--border-soft)] px-6 py-5">
          <div>
            <p className="ui-label">Заказ {order.order_number}</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[color:var(--text-primary)]">
              Редактирование заказа
            </h2>
            <p className="ui-helper mt-2">
              Здесь можно обновить клиента, статусы, стоимость, сроки и вложения по заказу.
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
            {submitError && (
              <div className="rounded-[18px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-200">
                {submitError}
              </div>
            )}

            <section className="space-y-4">
              <div>
                <p className="ui-label">Клиент</p>
                <h3 className="mt-2 text-lg font-semibold text-[color:var(--text-primary)]">
                  Контактные данные
                </h3>
                <p className="ui-helper mt-2">
                  Если выбрать клиента из CRM, его данные автоматически подставятся в заказ.
                </p>
              </div>

              <div>
                <label className="ui-label">Клиент из CRM</label>
                <select
                  value={formData.customer_id}
                  onChange={(event) => handleCustomerSelect(event.target.value)}
                  className="ui-input mt-2"
                >
                  <option value="">Новый или другой клиент</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.full_name} • {customer.phone}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="ui-label">Имя клиента</label>
                  <input
                    type="text"
                    value={formData.customer_name}
                    onChange={(event) => {
                      setFormData({
                        ...formData,
                        customer_id: '',
                        customer_name: event.target.value,
                      });
                      if (fieldErrors.customer_name) {
                        setFieldErrors({ ...fieldErrors, customer_name: '' });
                      }
                    }}
                    className={getInputClassName('customer_name')}
                    required
                  />
                  {fieldErrors.customer_name && (
                    <p className="mt-1.5 text-sm text-rose-600 dark:text-rose-300">
                      {fieldErrors.customer_name}
                    </p>
                  )}
                </div>

                <div>
                  <label className="ui-label">Телефон клиента</label>
                  <input
                    type="tel"
                    value={formData.customer_phone}
                    onChange={(event) => {
                      setFormData({
                        ...formData,
                        customer_id: '',
                        customer_phone: event.target.value,
                      });
                      if (fieldErrors.customer_phone) {
                        setFieldErrors({ ...fieldErrors, customer_phone: '' });
                      }
                    }}
                    className={getInputClassName('customer_phone')}
                    required
                  />
                  {fieldErrors.customer_phone && (
                    <p className="mt-1.5 text-sm text-rose-600 dark:text-rose-300">
                      {fieldErrors.customer_phone}
                    </p>
                  )}
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <div>
                <p className="ui-label">Устройство</p>
                <h3 className="mt-2 text-lg font-semibold text-[color:var(--text-primary)]">
                  Описание техники и неисправности
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="ui-label">Тип устройства</label>
                  <select
                    value={formData.device_type}
                    onChange={(event) =>
                      setFormData({ ...formData, device_type: event.target.value })
                    }
                    className="ui-input mt-2"
                  >
                    <option value="computer">Компьютер</option>
                    <option value="laptop">Ноутбук</option>
                    <option value="household_appliance">Бытовая техника</option>
                    <option value="phone">Телефон</option>
                    <option value="other">Прочее</option>
                  </select>
                </div>

                <div>
                  <label className="ui-label">Бренд</label>
                  <input
                    type="text"
                    value={formData.device_brand}
                    onChange={(event) =>
                      setFormData({ ...formData, device_brand: event.target.value })
                    }
                    className="ui-input mt-2"
                  />
                </div>

                <div>
                  <label className="ui-label">Модель</label>
                  <input
                    type="text"
                    value={formData.device_model}
                    onChange={(event) =>
                      setFormData({ ...formData, device_model: event.target.value })
                    }
                    className="ui-input mt-2"
                  />
                </div>
              </div>

              <div>
                <label className="ui-label">Описание проблемы</label>
                <textarea
                  rows={4}
                  value={formData.issue_description}
                  onChange={(event) => {
                    setFormData({ ...formData, issue_description: event.target.value });
                    if (fieldErrors.issue_description) {
                      setFieldErrors({ ...fieldErrors, issue_description: '' });
                    }
                  }}
                  className={`${getInputClassName('issue_description')} min-h-[8rem]`}
                  required
                />
                {fieldErrors.issue_description && (
                  <p className="mt-1.5 text-sm text-rose-600 dark:text-rose-300">
                    {fieldErrors.issue_description}
                  </p>
                )}
              </div>
            </section>

            <section className="space-y-4">
              <div>
                <p className="ui-label">Рабочие параметры</p>
                <h3 className="mt-2 text-lg font-semibold text-[color:var(--text-primary)]">
                  Статус, сроки и стоимость
                </h3>
                <p className="ui-helper mt-2">
                  При переводе заказа в статус “Завершено” система может зафиксировать дату
                  выполнения автоматически.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                <div>
                  <label className="ui-label">Статус</label>
                  <select
                    value={formData.status}
                    onChange={(event) => setFormData({ ...formData, status: event.target.value })}
                    className="ui-input mt-2"
                  >
                    <option value="pending">Ожидает</option>
                    <option value="in_progress">В работе</option>
                    <option value="completed">Завершено</option>
                    <option value="cancelled">Отменено</option>
                  </select>
                </div>

                <div>
                  <label className="ui-label">Приоритет</label>
                  <select
                    value={formData.priority}
                    onChange={(event) => setFormData({ ...formData, priority: event.target.value })}
                    className="ui-input mt-2"
                  >
                    <option value="low">Низкий</option>
                    <option value="normal">Обычный</option>
                    <option value="high">Высокий</option>
                    <option value="urgent">Срочный</option>
                  </select>
                </div>

                <div>
                  <label className="ui-label">Предварительная стоимость</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.estimated_cost}
                    onChange={(event) => {
                      setFormData({ ...formData, estimated_cost: event.target.value });
                      if (fieldErrors.estimated_cost) {
                        setFieldErrors({ ...fieldErrors, estimated_cost: '' });
                      }
                    }}
                    className={getInputClassName('estimated_cost')}
                  />
                  {fieldErrors.estimated_cost && (
                    <p className="mt-1.5 text-sm text-rose-600 dark:text-rose-300">
                      {fieldErrors.estimated_cost}
                    </p>
                  )}
                </div>

                <div>
                  <label className="ui-label">Финальная стоимость</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.final_cost}
                    onChange={(event) => {
                      setFormData({ ...formData, final_cost: event.target.value });
                      if (fieldErrors.final_cost) {
                        setFieldErrors({ ...fieldErrors, final_cost: '' });
                      }
                    }}
                    className={getInputClassName('final_cost')}
                  />
                  {fieldErrors.final_cost && (
                    <p className="mt-1.5 text-sm text-rose-600 dark:text-rose-300">
                      {fieldErrors.final_cost}
                    </p>
                  )}
                </div>

                <div>
                  <label className="ui-label">Плановая дата</label>
                  <input
                    type="date"
                    value={formData.due_date}
                    onChange={(event) => setFormData({ ...formData, due_date: event.target.value })}
                    className="ui-input mt-2"
                  />
                </div>

                <div>
                  <label className="ui-label">SLA, часы</label>
                  <input
                    type="number"
                    min={1}
                    value={formData.sla_hours}
                    onChange={(event) => {
                      setFormData({ ...formData, sla_hours: event.target.value });
                      if (fieldErrors.sla_hours) {
                        setFieldErrors({ ...fieldErrors, sla_hours: '' });
                      }
                    }}
                    className={getInputClassName('sla_hours')}
                  />
                  {fieldErrors.sla_hours && (
                    <p className="mt-1.5 text-sm text-rose-600 dark:text-rose-300">
                      {fieldErrors.sla_hours}
                    </p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className="ui-label">Назначить техника</label>
                  <select
                    value={formData.assigned_to}
                    onChange={(event) =>
                      setFormData({ ...formData, assigned_to: event.target.value })
                    }
                    className="ui-input mt-2"
                  >
                    <option value="">Не назначен</option>
                    {technicians.map((technician) => (
                      <option key={technician.id} value={technician.id}>
                        {technician.full_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <div>
                <p className="ui-label">Материалы и отзыв</p>
                <h3 className="mt-2 text-lg font-semibold text-[color:var(--text-primary)]">
                  Вложения по заказу
                </h3>
              </div>

              <div className="rounded-[22px] border border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] p-4">
                <OrderAttachments orderId={order.id} isAdmin={isAdmin} />
              </div>

              {order.status === 'completed' && existingFeedback.length > 0 && (
                <div className="space-y-3">
                  {existingFeedback.map((feedback) => (
                    <div
                      key={feedback.id}
                      className="rounded-[18px] border border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] p-4"
                    >
                      <div className="mb-1 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-[color:var(--text-primary)]">
                            Оценка:
                          </span>
                          <div className="flex gap-1 text-lg text-amber-400">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <span
                                key={star}
                                className={star <= feedback.rating ? 'opacity-100' : 'opacity-30'}
                              >
                                ★
                              </span>
                            ))}
                          </div>
                        </div>
                        <span className="text-xs text-[color:var(--text-muted)]">
                          {new Date(feedback.created_at).toLocaleString('ru-RU')}
                        </span>
                      </div>

                      {feedback.comment && (
                        <p className="mt-2 text-sm text-[color:var(--text-secondary)]">
                          {feedback.comment}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-[color:var(--border-soft)] px-6 py-4 md:flex-row md:justify-end">
            <EnhancedButton type="button" variant="secondary" onClick={onClose}>
              Отмена
            </EnhancedButton>
            <EnhancedButton type="submit" disabled={loading}>
              {loading ? 'Сохранение...' : 'Сохранить изменения'}
            </EnhancedButton>
          </div>
        </form>
      </div>
    </div>
  );
}
