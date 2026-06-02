import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Download,
  Edit,
  Info,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  User,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { CreateOrderModal } from '../components/CreateOrderModal';
import { EditOrderModal } from '../components/EditOrderModal';
import { Pagination } from '../components/Pagination';
import { exportToCSV, exportToPDF, exportTo1C, ExportableOrder } from '../utils/export';
import { EnhancedButton } from '../components/EnhancedButton';
import { StatusBadge } from '../components/StatusBadge';
import {
  EnhancedTable,
  EnhancedTableCell,
  EnhancedTableHeaderCell,
  EnhancedTableRow,
} from '../components/EnhancedTable';
import { GlassCard } from '../components/GlassCard';
import { useToastContext } from '../contexts/ToastContext';

interface ServiceOrder {
  id: string;
  order_number: string;
  customer_id?: string | null;
  customer_name: string;
  customer_phone: string;
  device_type: string;
  device_brand: string | null;
  device_model: string | null;
  issue_description: string;
  status: string;
  priority: string;
  received_date: string;
  completed_date: string | null;
  estimated_cost: number | null;
  final_cost: number | null;
  technician_name: string | null;
  technician_profile_id?: string | null;
  assigned_to: string | null;
  due_date?: string | null;
  sla_hours?: number | null;
  sla_status?: 'on_track' | 'at_risk' | 'overdue' | null;
}

type QuickFilter =
  | 'my_orders'
  | 'overdue'
  | 'high_priority'
  | 'no_technician'
  | 'needs_attention'
  | null;
type SortField =
  | 'order_number'
  | 'customer_name'
  | 'status'
  | 'priority'
  | 'due_date'
  | 'technician'
  | 'cost'
  | 'date'
  | null;

const deviceTypeLabels: Record<string, string> = {
  computer: 'Компьютер',
  laptop: 'Ноутбук',
  household_appliance: 'Бытовая техника',
  phone: 'Телефон',
  other: 'Прочее',
};

const quickFilters: Array<{ id: Exclude<QuickFilter, null>; label: string; icon: typeof User }> = [
  { id: 'my_orders', label: 'Мои заказы', icon: User },
  { id: 'overdue', label: 'Просроченные SLA', icon: AlertCircle },
  { id: 'high_priority', label: 'Высокий приоритет', icon: TrendingUp },
  { id: 'no_technician', label: 'Без техника', icon: User },
  { id: 'needs_attention', label: 'Требуют внимания', icon: AlertTriangle },
];

const getStoredItemsPerPage = (key: string) => {
  if (typeof window === 'undefined') return 10;
  const parsed = Number(window.localStorage.getItem(key));
  return [10, 25, 50, 100].includes(parsed) ? parsed : 10;
};

export function OrdersPage() {
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [technicianFilter, setTechnicianFilter] = useState('all');
  const [slaStatusFilter, setSlaStatusFilter] = useState('all');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(() =>
    getStoredItemsPerPage('orders-items-per-page'),
  );
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<ServiceOrder | null>(null);
  const [sortField, setSortField] = useState<SortField>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [searchParams] = useSearchParams();
  const [quickFilter, setQuickFilter] = useState<QuickFilter>(null);
  const [technicians, setTechnicians] = useState<Array<{ id: string; full_name: string }>>([]);
  const { isAdmin, user } = useAuth();
  const { success, error: showError } = useToastContext();

  useEffect(() => {
    void loadOrders();
    void loadTechnicians();

    const search = searchParams.get('search');
    const status = searchParams.get('status');
    const sla = searchParams.get('sla');
    const priority = searchParams.get('priority');
    const quick = searchParams.get('quick') as QuickFilter;
    const orderId = searchParams.get('orderId');
    const customerId = searchParams.get('customerId');

    if (search !== null) setSearchTerm(search);
    if (status !== null) setStatusFilter(status);
    if (sla !== null) setSlaStatusFilter(sla);
    if (priority !== null) setPriorityFilter(priority);
    if (quick !== null) setQuickFilter(quick);
    if (searchParams.has('date')) setDateFilter(searchParams.get('date') || 'all');
    if (searchParams.has('technician'))
      setTechnicianFilter(searchParams.get('technician') || 'all');

    if (orderId) {
      setTimeout(() => {
        const match = orders.find(
          (order) => order.id === orderId || order.order_number === orderId,
        );
        if (match) {
          setSelectedOrder(match);
          setIsEditModalOpen(true);
        }
      }, 0);
    }

    if (customerId && search === null) {
      setTimeout(() => {
        const relatedOrder = orders.find((order) => order.customer_id === customerId);
        if (relatedOrder) {
          setSearchTerm(relatedOrder.customer_name);
        }
      }, 0);
    }
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchTerm,
    statusFilter,
    dateFilter,
    priorityFilter,
    technicianFilter,
    slaStatusFilter,
    quickFilter,
  ]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('orders-items-per-page', String(itemsPerPage));
    }
  }, [itemsPerPage]);

  const loadTechnicians = async () => {
    try {
      const data = await api.getTechnicians();
      setTechnicians(data || []);
    } catch (error) {
      console.error('Error loading technicians:', error);
    }
  };

  const loadOrders = async () => {
    try {
      const data = await api.getOrders();
      setOrders(data || []);
    } catch (error) {
      console.error('Error loading orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesSearch =
        order.order_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.customer_phone.includes(searchTerm);
      const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
      const matchesPriority = priorityFilter === 'all' || order.priority === priorityFilter;
      const matchesTechnician =
        technicianFilter === 'all'
          ? true
          : technicianFilter === 'none'
            ? !order.assigned_to
            : order.assigned_to === technicianFilter;
      const matchesSlaStatus =
        slaStatusFilter === 'all' ? true : order.sla_status === slaStatusFilter;

      let matchesDate = true;
      if (dateFilter !== 'all') {
        const orderDate = new Date(order.received_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        switch (dateFilter) {
          case 'today':
            matchesDate = orderDate.toDateString() === today.toDateString();
            break;
          case 'week': {
            const weekAgo = new Date(today);
            weekAgo.setDate(weekAgo.getDate() - 7);
            matchesDate = orderDate >= weekAgo;
            break;
          }
          case 'month': {
            const monthAgo = new Date(today);
            monthAgo.setMonth(monthAgo.getMonth() - 1);
            matchesDate = orderDate >= monthAgo;
            break;
          }
        }
      }

      let matchesQuickFilter = true;
      switch (quickFilter) {
        case 'my_orders':
          matchesQuickFilter = order.technician_profile_id === user?.id;
          break;
        case 'overdue':
          matchesQuickFilter = order.sla_status === 'overdue';
          break;
        case 'high_priority':
          matchesQuickFilter = order.priority === 'high' || order.priority === 'urgent';
          break;
        case 'no_technician':
          matchesQuickFilter = !order.assigned_to;
          break;
        case 'needs_attention':
          matchesQuickFilter = order.sla_status === 'at_risk' || order.sla_status === 'overdue';
          break;
      }

      return (
        matchesSearch &&
        matchesStatus &&
        matchesDate &&
        matchesPriority &&
        matchesTechnician &&
        matchesSlaStatus &&
        matchesQuickFilter
      );
    });
  }, [
    orders,
    searchTerm,
    statusFilter,
    dateFilter,
    priorityFilter,
    technicianFilter,
    slaStatusFilter,
    quickFilter,
    user?.id,
  ]);

  const sortedOrders = useMemo(() => {
    return [...filteredOrders].sort((a, b) => {
      if (!sortField) return 0;

      let aValue: string | number = '';
      let bValue: string | number = '';

      switch (sortField) {
        case 'order_number':
          aValue = a.order_number;
          bValue = b.order_number;
          break;
        case 'customer_name':
          aValue = a.customer_name.toLowerCase();
          bValue = b.customer_name.toLowerCase();
          break;
        case 'status':
          aValue = a.status;
          bValue = b.status;
          break;
        case 'priority': {
          const priorityOrder = { urgent: 4, high: 3, normal: 2, low: 1 };
          aValue = priorityOrder[a.priority as keyof typeof priorityOrder] || 0;
          bValue = priorityOrder[b.priority as keyof typeof priorityOrder] || 0;
          break;
        }
        case 'due_date':
          aValue = a.due_date ? new Date(a.due_date).getTime() : 0;
          bValue = b.due_date ? new Date(b.due_date).getTime() : 0;
          break;
        case 'technician':
          aValue = a.technician_name || '';
          bValue = b.technician_name || '';
          break;
        case 'cost':
          aValue = a.final_cost || a.estimated_cost || 0;
          bValue = b.final_cost || b.estimated_cost || 0;
          break;
        case 'date':
          aValue = new Date(a.received_date).getTime();
          bValue = new Date(b.received_date).getTime();
          break;
      }

      if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredOrders, sortDirection, sortField]);

  const filteredStats = useMemo(() => {
    const completed = sortedOrders.filter((order) => order.status === 'completed');
    const revenue = completed.reduce(
      (sum, order) => sum + Number(order.final_cost || order.estimated_cost || 0),
      0,
    );
    return {
      total: sortedOrders.length,
      inProgress: sortedOrders.filter((order) => order.status === 'in_progress').length,
      overdue: sortedOrders.filter((order) => order.sla_status === 'overdue').length,
      needsAttention: sortedOrders.filter(
        (order) => order.sla_status === 'at_risk' || order.sla_status === 'overdue',
      ).length,
      revenue,
      avgOrderValue: completed.length > 0 ? revenue / completed.length : 0,
    };
  }, [sortedOrders]);

  const totalPages = Math.ceil(sortedOrders.length / itemsPerPage);
  const paginatedOrders = sortedOrders.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  const handleSort = (field: Exclude<SortField, null>) => {
    if (sortField === field) {
      setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'));
      return;
    }

    setSortField(field);
    setSortDirection(
      field === 'priority' || field === 'cost' || field === 'due_date' || field === 'date'
        ? 'desc'
        : 'asc',
    );
  };

  const renderSortIcon = (field: Exclude<SortField, null>) => {
    if (sortField !== field) {
      return <ArrowUpDown className="ml-1 h-4 w-4 text-[color:var(--text-muted)]" />;
    }

    return sortDirection === 'asc' ? (
      <ArrowUp className="ml-1 h-4 w-4 text-[color:var(--accent)]" />
    ) : (
      <ArrowDown className="ml-1 h-4 w-4 text-[color:var(--accent)]" />
    );
  };

  const exportOrders = (mode: 'csv' | 'pdf' | '1c') => {
    const exportData: ExportableOrder[] = sortedOrders.map((order) => ({
      ...order,
      technician_name: order.technician_name || null,
    }));

    if (mode === 'csv') {
      exportToCSV(exportData, 'orders');
      success('Экспорт в CSV выполнен');
      return;
    }

    if (mode === 'pdf') {
      exportToPDF(exportData, 'orders');
      success('Экспорт в PDF выполнен');
      return;
    }

    exportTo1C(exportData, 'orders');
    success('Экспорт в 1С выполнен');
  };

  const handleDeleteOrder = async (order: ServiceOrder) => {
    if (!confirm(`Удалить заказ ${order.order_number}?`)) {
      return;
    }

    try {
      await api.deleteOrder(order.id);
      success('Заказ удалён');
      await loadOrders();
    } catch (error: any) {
      showError(`Ошибка при удалении: ${error.message}`);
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
    <>
    <div className="space-y-8 p-6">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="ui-page-title">Заказы</h1>
            <span className="cursor-help" title="Быстрые фильтры помогают находить проблемные заказы, а таблица ниже показывает уже отфильтрованную рабочую очередь."><Info className="h-4 w-4 text-[color:var(--text-muted)]" /></span>
          </div>
          <p className="ui-page-subtitle">
            Контроль очереди ремонта, сроков SLA и финансового результата по активным заказам.
          </p>
        </div>

        <div className="ui-actions">
          <EnhancedButton
            variant="success"
            size="sm"
            icon={Download}
            onClick={() => exportOrders('csv')}
          >
            CSV
          </EnhancedButton>
          <EnhancedButton
            variant="danger"
            size="sm"
            icon={Download}
            onClick={() => exportOrders('pdf')}
          >
            PDF
          </EnhancedButton>
          <EnhancedButton
            variant="gradient"
            size="sm"
            icon={Download}
            onClick={() => exportOrders('1c')}
          >
            1С
          </EnhancedButton>
          {isAdmin && (
            <EnhancedButton onClick={() => setIsCreateModalOpen(true)} icon={Plus}>
              Новый заказ
            </EnhancedButton>
          )}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <GlassCard className="animate-fade-up p-5">
          <p className="ui-label">Показано</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-[color:var(--text-primary)]">
            {filteredStats.total}
          </p>
          <p className="mt-2 text-sm text-[color:var(--text-secondary)]">
            Из {orders.length} заказов в базе.
          </p>
        </GlassCard>
        <GlassCard className="animate-fade-up p-5">
          <p className="ui-label">В работе</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-[color:var(--accent)]">
            {filteredStats.inProgress}
          </p>
          <p className="mt-2 text-sm text-[color:var(--text-secondary)]">
            Активные заказы в обработке.
          </p>
        </GlassCard>
        <GlassCard className="animate-fade-up p-5">
          <p className="ui-label">Требуют внимания</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-[color:var(--warning)]">
            {filteredStats.needsAttention}
          </p>
          <p className="mt-2 text-sm text-[color:var(--text-secondary)]">
            Заказы с риском по сроку или SLA.
          </p>
        </GlassCard>
        <GlassCard className="animate-fade-up p-5">
          <p className="ui-label">Выручка</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-[color:var(--text-primary)]">
            {filteredStats.revenue.toLocaleString('ru-RU')} ₽
          </p>
          <p className="mt-2 text-sm text-[color:var(--text-secondary)]">
            Средний чек {Math.round(filteredStats.avgOrderValue).toLocaleString('ru-RU')} ₽
          </p>
        </GlassCard>
      </section>

      <GlassCard className="overflow-hidden p-0">
        <div className="border-b border-[color:var(--border-soft)] px-5 py-4">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {quickFilters.map((filter) => {
                const Icon = filter.icon;
                const isActive = quickFilter === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => setQuickFilter(isActive ? null : filter.id)}
                    className={isActive ? 'ui-chip-active' : 'ui-chip'}
                  >
                    <Icon className="h-4 w-4" />
                    {filter.label}
                  </button>
                );
              })}
            </div>

            <div className="ui-toolbar">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[color:var(--text-muted)]" />
                <input
                  type="text"
                  placeholder="Поиск по номеру заказа, клиенту или телефону"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="ui-input pl-10"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="ui-input w-full md:w-[11rem]"
              >
                <option value="all">Все статусы</option>
                <option value="pending">Ожидает</option>
                <option value="in_progress">В работе</option>
                <option value="completed">Завершено</option>
                <option value="cancelled">Отменено</option>
              </select>

              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="ui-input w-full md:w-[11rem]"
              >
                <option value="all">Все даты</option>
                <option value="today">Сегодня</option>
                <option value="week">Последние 7 дней</option>
                <option value="month">Последний месяц</option>
              </select>

              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="ui-input w-full md:w-[11rem]"
              >
                <option value="all">Все приоритеты</option>
                <option value="low">Низкий</option>
                <option value="normal">Обычный</option>
                <option value="high">Высокий</option>
                <option value="urgent">Срочный</option>
              </select>

              <select
                value={technicianFilter}
                onChange={(e) => setTechnicianFilter(e.target.value)}
                className="ui-input w-full md:w-[12rem]"
              >
                <option value="all">Все техники</option>
                <option value="none">Без техника</option>
                {technicians.map((tech) => (
                  <option key={tech.id} value={tech.id}>
                    {tech.full_name}
                  </option>
                ))}
              </select>

              <select
                value={slaStatusFilter}
                onChange={(e) => setSlaStatusFilter(e.target.value)}
                className="ui-input w-full md:w-[10rem]"
              >
                <option value="all">Все SLA</option>
                <option value="on_track">В срок</option>
                <option value="at_risk">Под риском</option>
                <option value="overdue">Просрочено</option>
              </select>
            </div>

            <div className="flex flex-col gap-2 rounded-[18px] bg-[color:var(--bg-muted)] px-4 py-3 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="ui-helper-strong">Что означают цвета в таблице</p>
                <p className="ui-helper">
                  Красный фон обозначает просроченный SLA, жёлтый — заказ под риском, зелёный —
                  заказ в срок, нейтральный — без SLA-сигнала.
                </p>
              </div>
              <div className="ui-tooltip-inline">
                <span className="ui-tooltip">?</span>
                <span>SLA пересчитывается по сроку выполнения заказа.</span>
              </div>
            </div>
          </div>
        </div>

        {sortedOrders.length > 0 ? (
          <>
            <EnhancedTable stickyHeader>
              <thead className="border-b border-[color:var(--border-soft)] bg-[color:var(--bg-muted)]">
                <tr>
                  <EnhancedTableHeaderCell>
                    <button
                      type="button"
                      onClick={() => handleSort('order_number')}
                      className="flex items-center transition hover:text-[color:var(--text-primary)]"
                    >
                      Номер
                      {renderSortIcon('order_number')}
                    </button>
                  </EnhancedTableHeaderCell>
                  <EnhancedTableHeaderCell>
                    <button
                      type="button"
                      onClick={() => handleSort('customer_name')}
                      className="flex items-center transition hover:text-[color:var(--text-primary)]"
                    >
                      Клиент
                      {renderSortIcon('customer_name')}
                    </button>
                  </EnhancedTableHeaderCell>
                  <EnhancedTableHeaderCell>Устройство</EnhancedTableHeaderCell>
                  <EnhancedTableHeaderCell>
                    <button
                      type="button"
                      onClick={() => handleSort('status')}
                      className="flex items-center transition hover:text-[color:var(--text-primary)]"
                    >
                      Статус
                      {renderSortIcon('status')}
                    </button>
                  </EnhancedTableHeaderCell>
                  <EnhancedTableHeaderCell>
                    <button
                      type="button"
                      onClick={() => handleSort('priority')}
                      className="flex items-center transition hover:text-[color:var(--text-primary)]"
                    >
                      Приоритет
                      {renderSortIcon('priority')}
                    </button>
                  </EnhancedTableHeaderCell>
                  <EnhancedTableHeaderCell>
                    <button
                      type="button"
                      onClick={() => handleSort('due_date')}
                      className="flex items-center transition hover:text-[color:var(--text-primary)]"
                    >
                      SLA
                      {renderSortIcon('due_date')}
                    </button>
                  </EnhancedTableHeaderCell>
                  <EnhancedTableHeaderCell>
                    <button
                      type="button"
                      onClick={() => handleSort('technician')}
                      className="flex items-center transition hover:text-[color:var(--text-primary)]"
                    >
                      Техник
                      {renderSortIcon('technician')}
                    </button>
                  </EnhancedTableHeaderCell>
                  <EnhancedTableHeaderCell>
                    <button
                      type="button"
                      onClick={() => handleSort('cost')}
                      className="flex items-center transition hover:text-[color:var(--text-primary)]"
                    >
                      Стоимость
                      {renderSortIcon('cost')}
                    </button>
                  </EnhancedTableHeaderCell>
                  <EnhancedTableHeaderCell>
                    <button
                      type="button"
                      onClick={() => handleSort('date')}
                      className="flex items-center transition hover:text-[color:var(--text-primary)]"
                    >
                      Дата
                      {renderSortIcon('date')}
                    </button>
                  </EnhancedTableHeaderCell>
                  {isAdmin && (
                    <EnhancedTableHeaderCell className="text-right">
                      Действия
                    </EnhancedTableHeaderCell>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[color:var(--border-soft)] bg-[color:var(--bg-elevated)]">
                {paginatedOrders.map((order, index) => {
                  let rowBgColor = '';
                  if (order.status === 'completed' || order.status === 'cancelled') {
                    rowBgColor = 'bg-slate-50/65 dark:bg-slate-900/20';
                  } else if (order.sla_status === 'overdue') {
                    rowBgColor = 'bg-rose-50/70 dark:bg-rose-950/20';
                  } else if (order.sla_status === 'at_risk') {
                    rowBgColor = 'bg-amber-50/70 dark:bg-amber-950/20';
                  } else if (order.sla_status === 'on_track') {
                    rowBgColor = 'bg-emerald-50/50 dark:bg-emerald-950/15';
                  }

                  return (
                    <EnhancedTableRow
                      key={order.id}
                      index={index}
                      onClick={() => {
                        if (isAdmin) {
                          setSelectedOrder(order);
                          setIsEditModalOpen(true);
                        }
                      }}
                      className={rowBgColor}
                    >
                      <EnhancedTableCell>
                        <div className="text-sm font-semibold text-[color:var(--text-primary)]">
                          {order.order_number}
                        </div>
                      </EnhancedTableCell>
                      <EnhancedTableCell>
                        <div className="text-sm font-medium text-[color:var(--text-primary)]">
                          {order.customer_name}
                        </div>
                        <div className="mt-1 text-sm text-[color:var(--text-secondary)]">
                          {order.customer_phone}
                        </div>
                      </EnhancedTableCell>
                      <EnhancedTableCell>
                        <div className="text-sm text-[color:var(--text-primary)]">
                          {deviceTypeLabels[order.device_type] || order.device_type}
                        </div>
                        {(order.device_brand || order.device_model) && (
                          <div className="mt-1 text-sm text-[color:var(--text-secondary)]">
                            {order.device_brand} {order.device_model}
                          </div>
                        )}
                      </EnhancedTableCell>
                      <EnhancedTableCell>
                        <StatusBadge status={order.status} />
                      </EnhancedTableCell>
                      <EnhancedTableCell>
                        <StatusBadge status={order.priority} />
                      </EnhancedTableCell>
                      <EnhancedTableCell>
                        {order.due_date ? (
                          <div className="flex min-w-[8rem] flex-col gap-1">
                            <span className="text-sm font-medium text-[color:var(--text-primary)]">
                              {new Date(order.due_date).toLocaleDateString('ru-RU')}
                            </span>
                            {order.sla_hours && (
                              <span className="text-xs text-[color:var(--text-muted)]">
                                SLA: {order.sla_hours} ч
                              </span>
                            )}
                            {order.sla_status && <StatusBadge status={order.sla_status} />}
                          </div>
                        ) : (
                          <span className="text-sm text-[color:var(--text-muted)]">Не задан</span>
                        )}
                      </EnhancedTableCell>
                      <EnhancedTableCell>
                        <span className="text-sm text-[color:var(--text-primary)]">
                          {order.technician_name || 'Не назначен'}
                        </span>
                      </EnhancedTableCell>
                      <EnhancedTableCell>
                        <span className="text-sm font-medium text-[color:var(--text-primary)]">
                          {order.final_cost
                            ? `${Number(order.final_cost).toLocaleString('ru-RU')} ₽`
                            : order.estimated_cost
                              ? `~${Number(order.estimated_cost).toLocaleString('ru-RU')} ₽`
                              : '-'}
                        </span>
                      </EnhancedTableCell>
                      <EnhancedTableCell>
                        <span className="text-sm text-[color:var(--text-secondary)]">
                          {new Date(order.received_date).toLocaleDateString('ru-RU')}
                        </span>
                      </EnhancedTableCell>
                      {isAdmin && (
                        <EnhancedTableCell>
                          <div className="ui-actions-compact" onClick={(e) => e.stopPropagation()}>
                            <EnhancedButton
                              onClick={() => {
                                setSelectedOrder(order);
                                setIsEditModalOpen(true);
                              }}
                              variant="secondary"
                              size="sm"
                              icon={Edit}
                              className="!p-2"
                            />
                            <EnhancedButton
                              onClick={() => void handleDeleteOrder(order)}
                              variant="danger"
                              size="sm"
                              icon={Trash2}
                              className="!p-2"
                            />
                          </div>
                        </EnhancedTableCell>
                      )}
                    </EnhancedTableRow>
                  );
                })}
              </tbody>
            </EnhancedTable>

            <div className="border-t border-[color:var(--border-soft)] p-4">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                itemsPerPage={itemsPerPage}
                totalItems={sortedOrders.length}
                onItemsPerPageChange={setItemsPerPage}
              />
            </div>
          </>
        ) : (
          <div className="p-5">
            <div className="ui-empty-state">
              Заказы по текущим фильтрам не найдены. Попробуйте снять часть ограничений или изменить
              период.
            </div>
          </div>
        )}
      </GlassCard>
    </div>

    <CreateOrderModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => {
          void loadOrders();
        }}
      />

      <EditOrderModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedOrder(null);
        }}
        onSuccess={() => {
          void loadOrders();
        }}
        order={selectedOrder}
      />
    </>
  );
}
