import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Award,
  Calendar,
  Filter,
  MessageSquareText,
  Plus,
  Search,
  Star,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Feedback, ServiceOrder, api } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { EnhancedButton } from '../components/EnhancedButton';
import { StatusBadge } from '../components/StatusBadge';
import { GlassCard } from '../components/GlassCard';
import { MetricCard } from '../components/MetricCard';
import { BarChart } from '../components/charts/BarChart';
import { LineChart } from '../components/charts/LineChart';
import { Pagination } from '../components/Pagination';
import { useToastContext } from '../contexts/ToastContext';

type SortField = 'date' | 'rating' | 'technician';
type SortDirection = 'asc' | 'desc';
type TechnicianSortField = 'name' | 'count' | 'avgRating' | 'stars';

function formatDateTime(value: string) {
  return new Date(value).toLocaleString('ru-RU');
}

export function FeedbackPage() {
  const { isAdmin } = useAuth();
  const { success, error: showError } = useToastContext();
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState<string>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [formOrderId, setFormOrderId] = useState('');
  const [formRating, setFormRating] = useState<number | ''>('');
  const [formComment, setFormComment] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [technicianSortField, setTechnicianSortField] = useState<TechnicianSortField>('avgRating');
  const [technicianSortDirection, setTechnicianSortDirection] = useState<SortDirection>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  useEffect(() => {
    void loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [ordersData, feedbacksData] = await Promise.all([
        api.getOrders().catch(() => []),
        api.getAllFeedbacks().catch(() => []),
      ]);

      setOrders(ordersData || []);
      setFeedbacks(feedbacksData || []);
    } catch (error: any) {
      console.error('Error loading feedback data:', error);
      showError(`Не удалось загрузить отзывы: ${error.message || 'неизвестная ошибка'}`);
    } finally {
      setLoading(false);
    }
  };

  const filteredFeedbacks = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    const filtered = feedbacks.filter((feedback) => {
      const matchesSearch =
        !normalizedSearch ||
        feedback.order_number?.toLowerCase().includes(normalizedSearch) ||
        feedback.customer_name?.toLowerCase().includes(normalizedSearch) ||
        feedback.technician_name?.toLowerCase().includes(normalizedSearch) ||
        feedback.comment?.toLowerCase().includes(normalizedSearch);

      const matchesRating = ratingFilter === 'all' || String(feedback.rating) === ratingFilter;
      const matchesOrder = selectedOrder === 'all' || feedback.order_id === selectedOrder;

      return Boolean(matchesSearch && matchesRating && matchesOrder);
    });

    filtered.sort((a, b) => {
      let comparison = 0;

      if (sortField === 'date') {
        comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
      if (sortField === 'rating') {
        comparison = a.rating - b.rating;
      }
      if (sortField === 'technician') {
        comparison = (a.technician_name || '').localeCompare(b.technician_name || '', 'ru');
      }

      return sortDirection === 'asc' ? comparison : -comparison;
    });

    return filtered;
  }, [feedbacks, ratingFilter, searchTerm, selectedOrder, sortDirection, sortField]);

  const totalPages = Math.max(1, Math.ceil(filteredFeedbacks.length / itemsPerPage));
  const paginatedFeedbacks = filteredFeedbacks.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  const averageRating =
    feedbacks.length > 0
      ? feedbacks.reduce((sum, item) => sum + item.rating, 0) / feedbacks.length
      : 0;
  const positiveFeedbacks = feedbacks.filter((item) => item.rating >= 4).length;
  const positivePercentage =
    feedbacks.length > 0 ? (positiveFeedbacks / feedbacks.length) * 100 : 0;

  const ratingDistribution = [5, 4, 3, 2, 1].map((rating) => ({
    label: `${rating} зв`,
    value: feedbacks.filter((item) => item.rating === rating).length,
  }));

  const technicianRatings = useMemo(() => {
    const map = new Map<string, { name: string; count: number; ratings: number[] }>();

    feedbacks.forEach((feedback) => {
      if (!feedback.technician_id || !feedback.technician_name) return;

      const current = map.get(feedback.technician_id) || {
        name: feedback.technician_name,
        count: 0,
        ratings: [],
      };

      current.count += 1;
      current.ratings.push(feedback.rating);
      map.set(feedback.technician_id, current);
    });

    return Array.from(map.entries())
      .map(([id, item]) => ({
        id,
        name: item.name,
        count: item.count,
        avgRating: item.ratings.reduce((sum, rating) => sum + rating, 0) / item.ratings.length,
      }))
      .sort((a, b) => {
        let comparison = 0;

        if (technicianSortField === 'name') comparison = a.name.localeCompare(b.name, 'ru');
        if (technicianSortField === 'count') comparison = a.count - b.count;
        if (technicianSortField === 'avgRating' || technicianSortField === 'stars')
          comparison = a.avgRating - b.avgRating;

        return technicianSortDirection === 'asc' ? comparison : -comparison;
      });
  }, [feedbacks, technicianSortDirection, technicianSortField]);

  const ratingTrend = useMemo(() => {
    const now = new Date();
    const result: { label: string; value: number }[] = [];

    for (let i = 11; i >= 0; i -= 1) {
      const current = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthStart = new Date(current.getFullYear(), current.getMonth(), 1);
      const monthEnd = new Date(current.getFullYear(), current.getMonth() + 1, 0, 23, 59, 59);

      const monthFeedbacks = feedbacks.filter((feedback) => {
        const feedbackDate = new Date(feedback.created_at);
        return feedbackDate >= monthStart && feedbackDate <= monthEnd;
      });

      const average =
        monthFeedbacks.length > 0
          ? monthFeedbacks.reduce((sum, item) => sum + item.rating, 0) / monthFeedbacks.length
          : 0;

      result.push({
        label: current.toLocaleDateString('ru-RU', { month: 'short' }),
        value: Number(average.toFixed(1)),
      });
    }

    return result;
  }, [feedbacks]);

  const handleSort = (field: SortField) => {
    setCurrentPage(1);
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
      return;
    }

    setSortField(field);
    setSortDirection(field === 'technician' ? 'asc' : 'desc');
  };

  const handleTechnicianSort = (field: TechnicianSortField) => {
    if (technicianSortField === field) {
      setTechnicianSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
      return;
    }

    setTechnicianSortField(field);
    setTechnicianSortDirection(field === 'name' ? 'asc' : 'desc');
  };

  const renderTechnicianSortIcon = (field: TechnicianSortField) => {
    if (technicianSortField !== field) return <ArrowUpDown className="h-3.5 w-3.5" />;
    return technicianSortDirection === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5" />
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!formOrderId || !formRating) {
      showError('Выберите заказ и укажите оценку.');
      return;
    }

    try {
      setFormLoading(true);
      await api.createOrderFeedback(formOrderId, {
        rating: Number(formRating),
        comment: formComment || undefined,
      });

      setFormOrderId('');
      setFormRating('');
      setFormComment('');
      setShowAddForm(false);
      await loadData();
      success('Отзыв сохранён.');
    } catch (error: any) {
      showError(`Не удалось сохранить отзыв: ${error.message || 'неизвестная ошибка'}`);
    } finally {
      setFormLoading(false);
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
          <h1 className="ui-page-title">Отзывы клиентов</h1>
          <p className="ui-page-subtitle max-w-3xl">
            Оценка качества обслуживания, динамика удовлетворённости и рейтинг сотрудников по
            клиентским отзывам.
          </p>
        </div>

        {!isAdmin && (
          <EnhancedButton
            onClick={() => setShowAddForm((prev) => !prev)}
            variant="primary"
            icon={Plus}
          >
            {showAddForm ? 'Скрыть форму' : 'Добавить отзыв'}
          </EnhancedButton>
        )}
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <MetricCard title="Всего отзывов" value={feedbacks.length} icon={Award} color="blue" />
        <MetricCard
          title="Средний рейтинг"
          value={averageRating.toFixed(1)}
          icon={Star}
          color="orange"
        />
        <MetricCard
          title="Положительные отзывы"
          value={`${positiveFeedbacks} (${positivePercentage.toFixed(1)}%)`}
          icon={TrendingUp}
          color="green"
        />
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <GlassCard className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <Star className="h-5 w-5 text-[color:var(--warning)]" />
            <h2 className="ui-section-title">Распределение оценок</h2>
          </div>
          {ratingDistribution.some((item) => item.value > 0) ? (
            <BarChart data={ratingDistribution} height={220} color="#f59e0b" />
          ) : (
            <div className="rounded-[18px] bg-[color:var(--bg-muted)] px-4 py-10 text-center text-sm text-[color:var(--text-secondary)]">
              Пока нет данных для построения графика.
            </div>
          )}
        </GlassCard>

        <GlassCard className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <Calendar className="h-5 w-5 text-[color:var(--accent)]" />
            <h2 className="ui-section-title">Динамика рейтинга за 12 месяцев</h2>
          </div>
          {ratingTrend.some((item) => item.value > 0) ? (
            <LineChart data={ratingTrend} height={220} color="#8b5cf6" />
          ) : (
            <div className="rounded-[18px] bg-[color:var(--bg-muted)] px-4 py-10 text-center text-sm text-[color:var(--text-secondary)]">
              Пока нет данных для построения графика.
            </div>
          )}
        </GlassCard>
      </section>

      {technicianRatings.length > 0 && (
        <GlassCard className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <Users className="h-5 w-5 text-[color:var(--accent)]" />
            <h2 className="ui-section-title">Рейтинг техников</h2>
          </div>

          <div className="overflow-x-auto rounded-[18px] border border-[color:var(--border-soft)]">
            <table className="min-w-full divide-y divide-[color:var(--border-soft)] text-sm">
              <thead className="bg-[color:var(--bg-muted)] text-left text-[color:var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3 font-medium">
                    <button
                      type="button"
                      onClick={() => handleTechnicianSort('name')}
                      className="inline-flex items-center gap-1 transition-colors hover:text-[color:var(--text-primary)]"
                    >
                      Техник {renderTechnicianSortIcon('name')}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right font-medium">
                    <button
                      type="button"
                      onClick={() => handleTechnicianSort('count')}
                      className="ml-auto inline-flex items-center gap-1 transition-colors hover:text-[color:var(--text-primary)]"
                    >
                      Отзывов {renderTechnicianSortIcon('count')}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right font-medium">
                    <button
                      type="button"
                      onClick={() => handleTechnicianSort('avgRating')}
                      className="ml-auto inline-flex items-center gap-1 transition-colors hover:text-[color:var(--text-primary)]"
                    >
                      Средний рейтинг {renderTechnicianSortIcon('avgRating')}
                    </button>
                  </th>
                  <th className="px-4 py-3 font-medium">
                    <button
                      type="button"
                      onClick={() => handleTechnicianSort('stars')}
                      className="inline-flex items-center gap-1 transition-colors hover:text-[color:var(--text-primary)]"
                    >
                      Оценка {renderTechnicianSortIcon('stars')}
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] text-[color:var(--text-primary)]">
                {technicianRatings.map((technician) => (
                  <tr key={technician.id} className="hover:bg-[color:var(--bg-muted)]">
                    <td className="px-4 py-3 font-medium">{technician.name}</td>
                    <td className="px-4 py-3 text-right">{technician.count}</td>
                    <td className="px-4 py-3 text-right font-semibold">
                      {technician.avgRating.toFixed(1)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-4 w-4 ${star <= Math.round(technician.avgRating) ? 'fill-yellow-400 text-yellow-400' : 'text-slate-300 dark:text-slate-600'}`}
                          />
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {!isAdmin && showAddForm && (
        <GlassCard className="p-6">
          <div className="mb-5">
            <h2 className="ui-section-title">Новый отзыв</h2>
            <p className="ui-helper mt-2">
              Отзыв можно добавить для завершённого заказа после выполнения работ.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <label className="ui-label">Заказ</label>
                <select
                  value={formOrderId}
                  onChange={(event) => setFormOrderId(event.target.value)}
                  className="ui-input"
                  required
                >
                  <option value="">Выберите завершённый заказ</option>
                  {orders
                    .filter((order) => order.status === 'completed')
                    .map((order) => (
                      <option key={order.id} value={order.id}>
                        {order.order_number} - {order.customer_name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="ui-label">Оценка</label>
                <div className="flex flex-wrap gap-2">
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <button
                      key={rating}
                      type="button"
                      onClick={() => setFormRating(rating)}
                      className={`inline-flex items-center rounded-[14px] border px-3 py-2 transition ${formRating === rating ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300' : 'border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-muted)]'}`}
                    >
                      <Star
                        className={`mr-1 h-4 w-4 ${formRating && rating <= formRating ? 'fill-yellow-400 text-yellow-400' : ''}`}
                      />
                      {rating}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="ui-label">Комментарий</label>
              <textarea
                rows={4}
                value={formComment}
                onChange={(event) => setFormComment(event.target.value)}
                className="ui-input min-h-[120px]"
                placeholder="Что понравилось, что можно улучшить и как прошёл ремонт."
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <EnhancedButton type="submit" variant="primary" disabled={formLoading}>
                {formLoading ? 'Сохранение...' : 'Сохранить отзыв'}
              </EnhancedButton>
              <EnhancedButton
                type="button"
                variant="secondary"
                onClick={() => {
                  setShowAddForm(false);
                  setFormOrderId('');
                  setFormRating('');
                  setFormComment('');
                }}
              >
                Отмена
              </EnhancedButton>
            </div>
          </form>
        </GlassCard>
      )}

      <GlassCard className="p-6">
        <div className="mb-5">
          <h2 className="ui-section-title">Фильтры и поиск</h2>
          <p className="ui-helper mt-2">
            Отфильтруйте отзывы по заказу, оценке, сотруднику или тексту комментария.
          </p>
        </div>

        <div className="grid gap-3 lg:grid-cols-[1fr_auto_auto]">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--text-muted)]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => {
                setSearchTerm(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Поиск по номеру заказа, клиенту, технику или комментарию"
              className="ui-input pl-10"
            />
          </label>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-[color:var(--text-muted)]" />
            <select
              value={ratingFilter}
              onChange={(event) => {
                setRatingFilter(event.target.value);
                setCurrentPage(1);
              }}
              className="ui-input min-w-[170px]"
            >
              <option value="all">Все оценки</option>
              <option value="5">5 звёзд</option>
              <option value="4">4 звезды</option>
              <option value="3">3 звезды</option>
              <option value="2">2 звезды</option>
              <option value="1">1 звезда</option>
            </select>
          </div>

          <select
            value={selectedOrder}
            onChange={(event) => {
              setSelectedOrder(event.target.value);
              setCurrentPage(1);
            }}
            className="ui-input min-w-[220px]"
          >
            <option value="all">Все заказы</option>
            {orders
              .filter((order) => order.status === 'completed')
              .map((order) => (
                <option key={order.id} value={order.id}>
                  {order.order_number} - {order.customer_name}
                </option>
              ))}
          </select>
        </div>
      </GlassCard>

      <GlassCard className="p-6">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="ui-section-title">Список отзывов</h2>
            <p className="ui-helper mt-2">Сортируйте ленту по дате, оценке и исполнителю.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm text-[color:var(--text-secondary)]">
            <span>Сортировка:</span>
            <button
              type="button"
              onClick={() => handleSort('date')}
              className={sortField === 'date' ? 'ui-chip-active' : 'ui-chip'}
            >
              Дата {sortField === 'date' ? (sortDirection === 'asc' ? '^' : 'v') : ''}
            </button>
            <button
              type="button"
              onClick={() => handleSort('rating')}
              className={sortField === 'rating' ? 'ui-chip-active' : 'ui-chip'}
            >
              Оценка {sortField === 'rating' ? (sortDirection === 'asc' ? '^' : 'v') : ''}
            </button>
            <button
              type="button"
              onClick={() => handleSort('technician')}
              className={sortField === 'technician' ? 'ui-chip-active' : 'ui-chip'}
            >
              Техник {sortField === 'technician' ? (sortDirection === 'asc' ? '^' : 'v') : ''}
            </button>
          </div>
        </div>

        {paginatedFeedbacks.length > 0 ? (
          <>
            <div className="space-y-4">
              {paginatedFeedbacks.map((feedback) => (
                <div
                  key={feedback.id}
                  className="rounded-[20px] border border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] p-5"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="mb-3 flex flex-wrap items-center gap-2">
                        <StatusBadge
                          status={
                            feedback.rating >= 4
                              ? 'completed'
                              : feedback.rating === 3
                                ? 'pending'
                                : 'urgent'
                          }
                        />
                        <span className="text-sm font-medium text-[color:var(--text-primary)]">
                          {feedback.order_number}
                        </span>
                        <span className="text-sm text-[color:var(--text-secondary)]">
                          {feedback.customer_name}
                        </span>
                        {feedback.technician_name && (
                          <StatusBadge status={feedback.technician_name} variant="info" />
                        )}
                      </div>

                      <div className="mb-3 flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-4 w-4 ${star <= feedback.rating ? 'fill-yellow-400 text-yellow-400' : 'text-slate-300 dark:text-slate-600'}`}
                          />
                        ))}
                        <span className="ml-2 text-sm font-medium text-[color:var(--text-primary)]">
                          {feedback.rating.toFixed(1)} / 5
                        </span>
                      </div>

                      {feedback.comment ? (
                        <div className="rounded-[16px] bg-[color:var(--bg-muted)] px-4 py-3">
                          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-[color:var(--text-primary)]">
                            <MessageSquareText className="h-4 w-4 text-[color:var(--accent)]" />
                            Комментарий
                          </div>
                          <p className="text-sm leading-6 text-[color:var(--text-secondary)]">
                            {feedback.comment}
                          </p>
                        </div>
                      ) : (
                        <p className="text-sm text-[color:var(--text-muted)]">
                          Клиент оставил оценку без комментария.
                        </p>
                      )}
                    </div>

                    <div className="shrink-0 text-sm text-[color:var(--text-secondary)]">
                      <Calendar className="mr-1 inline h-4 w-4" />
                      {formatDateTime(feedback.created_at)}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                itemsPerPage={itemsPerPage}
                totalItems={filteredFeedbacks.length}
                onItemsPerPageChange={(value) => {
                  setItemsPerPage(value);
                  setCurrentPage(1);
                }}
              />
            </div>
          </>
        ) : (
          <div className="rounded-[18px] border border-dashed border-[color:var(--border-soft)] px-4 py-12 text-center text-sm text-[color:var(--text-secondary)]">
            {feedbacks.length === 0
              ? 'Отзывов пока нет. Они появятся после завершения заказов и добавления оценки клиентом.'
              : 'По текущим фильтрам отзывы не найдены.'}
          </div>
        )}
      </GlassCard>
    </div>
  );
}
