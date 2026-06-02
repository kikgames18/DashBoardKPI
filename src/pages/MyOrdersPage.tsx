import { useEffect, useState } from 'react';
import { ClipboardList, Star, MessageSquare } from 'lucide-react';
import { api, ServiceOrder } from '../lib/api';
export function MyOrdersPage() {
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const data = await api.getOrders();
      setOrders(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitFeedback = async (orderId: string, rating: number, comment: string) => {
    try {
      await api.createOrderFeedback(orderId, { rating, comment });
      loadOrders();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const statusLabels: Record<string, string> = {
    pending: 'Принят в ремонт',
    in_progress: 'В работе',
    completed: 'Выполнен',
    cancelled: 'Отменён',
  };

  const statusColors: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-800',
    in_progress: 'bg-blue-100 text-blue-800',
    completed: 'bg-green-100 text-green-800',
    cancelled: 'bg-red-100 text-red-800',
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-[color:var(--text-primary)]">Мои заказы</h1>
        <p className="mt-1 text-sm text-[color:var(--text-secondary)]">
          Здесь отображаются заказы, привязанные к вашему номеру телефона
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[color:var(--border-soft)] bg-[color:var(--bg-surface)] py-16">
          <ClipboardList className="mb-4 h-12 w-12 text-[color:var(--text-tertiary)]" />
          <p className="text-lg font-medium text-[color:var(--text-secondary)]">
            Заказы не найдены
          </p>
          <p className="mt-1 text-sm text-[color:var(--text-tertiary)]">
            Убедитесь, что при оформлении заказа менеджер указал ваш номер телефона
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              statusLabels={statusLabels}
              statusColors={statusColors}
              onSubmitFeedback={handleSubmitFeedback}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function OrderCard({
  order,
  statusLabels,
  statusColors,
  onSubmitFeedback,
}: {
  order: ServiceOrder;
  statusLabels: Record<string, string>;
  statusColors: Record<string, string>;
  onSubmitFeedback: (orderId: string, rating: number, comment: string) => Promise<void>;
}) {
  const [showReview, setShowReview] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(order.has_feedback || false);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await onSubmitFeedback(order.id, rating, comment);
      setSubmitted(true);
      setShowReview(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[color:var(--border-soft)] bg-[color:var(--bg-surface)] p-5 shadow-[var(--shadow-soft)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <h3 className="text-lg font-semibold text-[color:var(--text-primary)]">
              {order.order_number}
            </h3>
            <span
              className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[order.status] || 'bg-gray-100 text-gray-800'}`}
            >
              {statusLabels[order.status] || order.status}
            </span>
          </div>
          <div className="mt-2 space-y-1 text-sm text-[color:var(--text-secondary)]">
            <p>
              <span className="font-medium">Устройство:</span>{' '}
              {[order.device_brand, order.device_model].filter(Boolean).join(' ') || order.device_type}
            </p>
            <p>
              <span className="font-medium">Описание:</span> {order.issue_description}
            </p>
            {order.estimated_cost && (
              <p>
                <span className="font-medium">Предварительная стоимость:</span>{' '}
                {Number(order.estimated_cost).toLocaleString()} ₽
              </p>
            )}
            {order.final_cost && (
              <p>
                <span className="font-medium">Итоговая стоимость:</span>{' '}
                {Number(order.final_cost).toLocaleString()} ₽
              </p>
            )}
            <p>
              <span className="font-medium">Дата приёма:</span>{' '}
              {new Date(order.received_date).toLocaleDateString()}
            </p>
            {order.completed_date && (
              <p>
                <span className="font-medium">Дата выполнения:</span>{' '}
                {new Date(order.completed_date).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>
      </div>

      {order.status === 'completed' && !submitted && (
        <div className="mt-4 border-t border-[color:var(--border-soft)] pt-4">
          {!showReview ? (
            <button
              onClick={() => setShowReview(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              <Star className="h-4 w-4" />
              Оставить отзыв
            </button>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-[color:var(--text-primary)]">
                  Оценка
                </label>
                <div className="mt-1 flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className={`rounded-lg p-1 transition ${
                        star <= rating
                          ? 'text-yellow-400'
                          : 'text-[color:var(--text-tertiary)]'
                      }`}
                    >
                      <Star className="h-6 w-6 fill-current" />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label
                  htmlFor={`comment-${order.id}`}
                  className="text-sm font-medium text-[color:var(--text-primary)]"
                >
                  Комментарий
                </label>
                <textarea
                  id={`comment-${order.id}`}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={3}
                  className="ui-input mt-1"
                  placeholder="Поделитесь впечатлениями о качестве обслуживания"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-60"
                >
                  {submitting ? 'Отправка...' : (
                    <>
                      <MessageSquare className="h-4 w-4" />
                      Отправить отзыв
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowReview(false)}
                  className="rounded-xl border border-[color:var(--border-soft)] px-4 py-2 text-sm font-medium text-[color:var(--text-secondary)] transition hover:bg-[color:var(--bg-muted)]"
                >
                  Отмена
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {(submitted || order.has_feedback) && (
        <div className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
          Спасибо! Ваш отзыв отправлен.
        </div>
      )}
    </div>
  );
}
