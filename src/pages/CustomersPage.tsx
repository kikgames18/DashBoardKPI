import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Building2,
  Crown,
  Edit,
  Info,
  Mail,
  Phone,
  Download,
  Plus,
  Search,
  Trash2,
  UserRound,
  ArrowRight,
} from 'lucide-react';
import { Customer, CustomerDetailsResponse, ServiceOrder, api } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { useToastContext } from '../contexts/ToastContext';
import { CustomerFormModal } from '../components/CustomerFormModal';
import { GlassCard } from '../components/GlassCard';
import { EnhancedButton } from '../components/EnhancedButton';
import { Pagination } from '../components/Pagination';
import {
  EnhancedTable,
  EnhancedTableCell,
  EnhancedTableHeaderCell,
  EnhancedTableRow,
} from '../components/EnhancedTable';
import { useNavigate } from 'react-router-dom';
import { exportCustomersToCSV, exportCustomersToPDF, exportCustomersTo1C } from '../utils/export';

type CustomerSortField = 'full_name' | 'customer_type' | 'orders_count' | 'total_revenue';
type SortDirection = 'asc' | 'desc';

function formatCustomerType(type: Customer['customer_type']) {
  switch (type) {
    case 'business':
      return 'Компания';
    case 'vip':
      return 'VIP';
    default:
      return 'Физлицо';
  }
}

function formatRevenue(value: number | string) {
  return `${Number(value || 0).toLocaleString('ru-RU')} ₽`;
}

function formatOrderStatus(status: string) {
  switch (status) {
    case 'pending':
      return 'Ожидает';
    case 'in_progress':
      return 'В работе';
    case 'completed':
      return 'Завершено';
    case 'cancelled':
      return 'Отменено';
    default:
      return status;
  }
}

const getStoredItemsPerPage = (key: string) => {
  if (typeof window === 'undefined') return 10;
  const parsed = Number(window.localStorage.getItem(key));
  return [10, 25, 50, 100].includes(parsed) ? parsed : 10;
};

export function CustomersPage() {
  const { isAdmin } = useAuth();
  const { success, error: showError } = useToastContext();
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | Customer['customer_type']>('all');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [details, setDetails] = useState<CustomerDetailsResponse | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [sortField, setSortField] = useState<CustomerSortField>('full_name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(() =>
    getStoredItemsPerPage('customers-items-per-page'),
  );

  useEffect(() => {
    void loadCustomers();
  }, []);

  useEffect(() => {
    if (!selectedCustomerId) {
      setDetails(null);
      return;
    }

    void loadCustomerDetails(selectedCustomerId);
  }, [selectedCustomerId]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, typeFilter, sortField, sortDirection, itemsPerPage]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('customers-items-per-page', String(itemsPerPage));
    }
  }, [itemsPerPage]);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      const data = await api.getCustomers();
      setCustomers(data || []);
      if (!selectedCustomerId && data.length > 0) {
        setSelectedCustomerId(data[0].id);
      }
    } catch (error: any) {
      showError(error.message || 'Не удалось загрузить клиентов');
    } finally {
      setLoading(false);
    }
  };

  const loadCustomerDetails = async (customerId: string) => {
    try {
      setDetailsLoading(true);
      const data = await api.getCustomer(customerId);
      setDetails(data);
    } catch (error: any) {
      showError(error.message || 'Не удалось загрузить карточку клиента');
    } finally {
      setDetailsLoading(false);
    }
  };

  const filteredCustomers = useMemo(() => {
    const filtered = customers.filter((customer) => {
      const matchesSearch =
        customer.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.phone.includes(searchTerm) ||
        customer.email?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = typeFilter === 'all' || customer.customer_type === typeFilter;
      return matchesSearch && matchesType;
    });

    return filtered.sort((left, right) => {
      let comparison = 0;

      switch (sortField) {
        case 'full_name':
          comparison = left.full_name.localeCompare(right.full_name, 'ru', { sensitivity: 'base' });
          break;
        case 'customer_type':
          comparison = formatCustomerType(left.customer_type).localeCompare(
            formatCustomerType(right.customer_type),
            'ru',
            { sensitivity: 'base' },
          );
          break;
        case 'orders_count':
          comparison = left.orders_count - right.orders_count;
          break;
        case 'total_revenue':
          comparison = Number(left.total_revenue || 0) - Number(right.total_revenue || 0);
          break;
      }

      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [customers, searchTerm, sortField, sortDirection, typeFilter]);

  const stats = useMemo(() => {
    const totalRevenue = customers.reduce(
      (sum, customer) => sum + Number(customer.total_revenue || 0),
      0,
    );
    return {
      total: customers.length,
      vip: customers.filter((customer) => customer.customer_type === 'vip').length,
      business: customers.filter((customer) => customer.customer_type === 'business').length,
      revenue: totalRevenue,
    };
  }, [customers]);

  const totalPages = Math.ceil(filteredCustomers.length / itemsPerPage);
  const paginatedCustomers = filteredCustomers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  const handleModalSuccess = async () => {
    await loadCustomers();
    if (selectedCustomerId) {
      await loadCustomerDetails(selectedCustomerId);
    }
  };

  const handleDeleteCustomer = async (customer: Customer) => {
    if (!confirm(`Удалить клиента ${customer.full_name}?`)) {
      return;
    }

    try {
      await api.deleteCustomer(customer.id);
      success('Клиент удалён');
      if (selectedCustomerId === customer.id) {
        setSelectedCustomerId(null);
        setDetails(null);
      }
      await loadCustomers();
    } catch (error: any) {
      showError(error.message || 'Не удалось удалить клиента');
    }
  };

  const handleSort = (field: CustomerSortField) => {
    if (sortField === field) {
      setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'));
      return;
    }

    setSortField(field);
    setSortDirection(field === 'full_name' || field === 'customer_type' ? 'asc' : 'desc');
  };

  const renderSortIcon = (field: CustomerSortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-4 w-4 text-[color:var(--text-muted)]" />;
    }

    return sortDirection === 'asc' ? (
      <ArrowUp className="h-4 w-4 text-[color:var(--accent)]" />
    ) : (
      <ArrowDown className="h-4 w-4 text-[color:var(--accent)]" />
    );
  };

  const selectedCustomer =
    details?.customer || customers.find((customer) => customer.id === selectedCustomerId) || null;

  const exportCustomers = (mode: 'csv' | 'pdf' | '1c') => {
    const exportData = customers.map((c) => ({
      full_name: c.full_name,
      phone: c.phone,
      email: c.email,
      customer_type: c.customer_type,
      orders_count: c.orders_count,
      completed_orders_count: c.completed_orders_count,
      total_revenue: c.total_revenue,
      last_order_date: c.last_order_date,
    }));

    if (mode === 'csv') {
      exportCustomersToCSV(exportData, 'customers');
      success('Экспорт в CSV выполнен');
      return;
    }

    if (mode === 'pdf') {
      exportCustomersToPDF(exportData, 'customers');
      success('Экспорт в PDF выполнен');
      return;
    }

    exportCustomersTo1C(exportData, 'customers');
    success('Экспорт в 1С выполнен');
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
            <h1 className="ui-page-title">CRM клиентов</h1>
            <span className="cursor-help" title="Список слева помогает быстро найти клиента, а карточка справа собирает контакты, заметки и последние заказы в одном месте."><Info className="h-4 w-4 text-[color:var(--text-muted)]" /></span>
          </div>
          <p className="ui-page-subtitle">
            История обращений, выручка по клиентам и рабочая карточка для повторных заказов.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <EnhancedButton variant="success" size="sm" icon={Download} onClick={() => exportCustomers('csv')}>
            CSV
          </EnhancedButton>
          <EnhancedButton variant="danger" size="sm" icon={Download} onClick={() => exportCustomers('pdf')}>
            PDF
          </EnhancedButton>
          <EnhancedButton variant="gradient" size="sm" icon={Download} onClick={() => exportCustomers('1c')}>
            1С
          </EnhancedButton>
          {isAdmin && (
            <EnhancedButton
              onClick={() => {
                setEditingCustomer(null);
                setIsModalOpen(true);
              }}
              icon={Plus}
            >
              Новый клиент
            </EnhancedButton>
          )}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <GlassCard className="animate-fade-up p-5">
          <p className="ui-label">База</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-[color:var(--text-primary)]">
            {stats.total}
          </p>
          <p className="mt-2 text-sm text-[color:var(--text-secondary)]">Всего клиентов в CRM.</p>
        </GlassCard>
        <GlassCard className="animate-fade-up p-5">
          <p className="ui-label">VIP</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-amber-600 dark:text-amber-300">
            {stats.vip}
          </p>
          <p className="mt-2 text-sm text-[color:var(--text-secondary)]">
            Клиенты с повышенным приоритетом.
          </p>
        </GlassCard>
        <GlassCard className="animate-fade-up p-5">
          <p className="ui-label">Компании</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-indigo-600 dark:text-indigo-300">
            {stats.business}
          </p>
          <p className="mt-2 text-sm text-[color:var(--text-secondary)]">
            Корпоративные и B2B-клиенты.
          </p>
        </GlassCard>
        <GlassCard className="animate-fade-up p-5">
          <p className="ui-label">Выручка</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-[color:var(--text-primary)]">
            {formatRevenue(stats.revenue)}
          </p>
          <p className="mt-2 text-sm text-[color:var(--text-secondary)]">
            Суммарно по всем клиентам.
          </p>
        </GlassCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <GlassCard className="overflow-hidden p-0">
          <div className="border-b border-[color:var(--border-soft)] px-5 py-4">
            <div className="flex flex-col gap-4">
              <div className="ui-toolbar">
                <div className="relative min-w-0 flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[color:var(--text-muted)]" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Поиск по имени, телефону или email"
                    className="ui-input pl-10"
                  />
                </div>

                <select
                  value={typeFilter}
                  onChange={(event) =>
                    setTypeFilter(event.target.value as 'all' | Customer['customer_type'])
                  }
                  className="ui-input w-full md:w-[12rem]"
                >
                  <option value="all">Все типы</option>
                  <option value="individual">Физлица</option>
                  <option value="business">Компании</option>
                  <option value="vip">VIP</option>
                </select>
              </div>

              <div className="rounded-[18px] bg-[color:var(--bg-muted)] px-4 py-3">
                <p className="ui-helper">
                  Нажмите на строку клиента, чтобы открыть карточку справа. Для быстрой сортировки
                  используйте заголовки колонок.
                </p>
              </div>
            </div>
          </div>

          {filteredCustomers.length > 0 ? (
            <>
              <EnhancedTable stickyHeader>
                <thead className="border-b border-[color:var(--border-soft)] bg-[color:var(--bg-muted)]">
                  <tr>
                    <EnhancedTableHeaderCell>
                      <button
                        type="button"
                        onClick={() => handleSort('full_name')}
                        className="flex items-center gap-1 transition hover:text-[color:var(--text-primary)]"
                      >
                        <span>Клиент</span>
                        {renderSortIcon('full_name')}
                      </button>
                    </EnhancedTableHeaderCell>
                    <EnhancedTableHeaderCell>
                      <button
                        type="button"
                        onClick={() => handleSort('customer_type')}
                        className="flex items-center gap-1 transition hover:text-[color:var(--text-primary)]"
                      >
                        <span>Тип</span>
                        {renderSortIcon('customer_type')}
                      </button>
                    </EnhancedTableHeaderCell>
                    <EnhancedTableHeaderCell className="text-right">
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleSort('orders_count')}
                          className="flex items-center gap-1 transition hover:text-[color:var(--text-primary)]"
                        >
                          <span>Заказов</span>
                          {renderSortIcon('orders_count')}
                        </button>
                      </div>
                    </EnhancedTableHeaderCell>
                    <EnhancedTableHeaderCell className="text-right">
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleSort('total_revenue')}
                          className="flex items-center gap-1 transition hover:text-[color:var(--text-primary)]"
                        >
                          <span>Выручка</span>
                          {renderSortIcon('total_revenue')}
                        </button>
                      </div>
                    </EnhancedTableHeaderCell>
                    {isAdmin && (
                      <EnhancedTableHeaderCell className="text-right">
                        Действия
                      </EnhancedTableHeaderCell>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[color:var(--border-soft)] bg-[color:var(--bg-elevated)]">
                  {paginatedCustomers.map((customer) => (
                    <EnhancedTableRow
                      key={customer.id}
                      onClick={() => setSelectedCustomerId(customer.id)}
                      className={
                        selectedCustomerId === customer.id ? 'bg-[color:var(--bg-accent-soft)]' : ''
                      }
                    >
                      <EnhancedTableCell>
                        <div className="font-medium text-[color:var(--text-primary)]">
                          {customer.full_name}
                        </div>
                        <div className="mt-1 text-sm text-[color:var(--text-secondary)]">
                          {customer.phone}
                        </div>
                      </EnhancedTableCell>
                      <EnhancedTableCell className="text-sm text-[color:var(--text-secondary)]">
                        {formatCustomerType(customer.customer_type)}
                      </EnhancedTableCell>
                      <EnhancedTableCell className="text-right text-sm font-medium text-[color:var(--text-primary)]">
                        {customer.orders_count}
                      </EnhancedTableCell>
                      <EnhancedTableCell className="text-right text-sm font-medium text-[color:var(--text-primary)]">
                        {formatRevenue(customer.total_revenue)}
                      </EnhancedTableCell>
                      {isAdmin && (
                        <EnhancedTableCell>
                          <div
                            className="ui-actions-compact"
                            onClick={(event) => event.stopPropagation()}
                          >
                            <EnhancedButton
                              type="button"
                              onClick={() => {
                                setEditingCustomer(customer);
                                setIsModalOpen(true);
                              }}
                              variant="secondary"
                              size="sm"
                              icon={Edit}
                              className="!p-2"
                              title="Редактировать"
                            />
                            <EnhancedButton
                              type="button"
                              onClick={() => void handleDeleteCustomer(customer)}
                              variant="danger"
                              size="sm"
                              icon={Trash2}
                              className="!p-2"
                              title="Удалить"
                            />
                          </div>
                        </EnhancedTableCell>
                      )}
                    </EnhancedTableRow>
                  ))}
                </tbody>
              </EnhancedTable>

              <div className="border-t border-[color:var(--border-soft)] p-4">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                  itemsPerPage={itemsPerPage}
                  totalItems={filteredCustomers.length}
                  onItemsPerPageChange={setItemsPerPage}
                />
              </div>
            </>
          ) : (
            <div className="p-5">
              <div className="ui-empty-state">
                По текущим фильтрам клиенты не найдены. Попробуйте изменить тип клиента или
                поисковую строку.
              </div>
            </div>
          )}
        </GlassCard>

        <GlassCard className="p-6">
          {detailsLoading ? (
            <div className="flex min-h-[28rem] items-center justify-center">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-[color:var(--accent)]/30 border-t-[color:var(--accent)]" />
            </div>
          ) : selectedCustomer && details ? (
            <>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="ui-label">Карточка клиента</p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[color:var(--text-primary)]">
                    {selectedCustomer.full_name}
                  </h2>
                  <div className="mt-3 inline-flex rounded-full bg-[color:var(--bg-accent-soft)] px-3 py-1 text-sm font-medium text-[color:var(--accent)]">
                    {formatCustomerType(selectedCustomer.customer_type)}
                  </div>
                </div>
                {selectedCustomer.customer_type === 'vip' ? (
                  <Crown className="h-6 w-6 text-amber-500" />
                ) : selectedCustomer.customer_type === 'business' ? (
                  <Building2 className="h-6 w-6 text-indigo-500" />
                ) : (
                  <UserRound className="h-6 w-6 text-[color:var(--text-muted)]" />
                )}
              </div>

              <div className="mt-6 space-y-3 text-sm">
                <div className="flex items-center gap-2 text-[color:var(--text-secondary)]">
                  <Phone className="h-4 w-4 text-[color:var(--text-muted)]" />
                  <span>{selectedCustomer.phone}</span>
                </div>
                {selectedCustomer.email && (
                  <div className="flex items-center gap-2 text-[color:var(--text-secondary)]">
                    <Mail className="h-4 w-4 text-[color:var(--text-muted)]" />
                    <span>{selectedCustomer.email}</span>
                  </div>
                )}
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4">
                <div className="rounded-[18px] bg-[color:var(--bg-muted)] p-4">
                  <p className="text-sm text-[color:var(--text-secondary)]">Заказов</p>
                  <p className="mt-1 text-2xl font-semibold text-[color:var(--text-primary)]">
                    {selectedCustomer.orders_count}
                  </p>
                </div>
                <div className="rounded-[18px] bg-[color:var(--bg-muted)] p-4">
                  <p className="text-sm text-[color:var(--text-secondary)]">Завершено</p>
                  <p className="mt-1 text-2xl font-semibold text-[color:var(--text-primary)]">
                    {selectedCustomer.completed_orders_count}
                  </p>
                </div>
                <div className="rounded-[18px] bg-[color:var(--bg-muted)] p-4">
                  <p className="text-sm text-[color:var(--text-secondary)]">Выручка</p>
                  <p className="mt-1 text-2xl font-semibold text-[color:var(--text-primary)]">
                    {formatRevenue(selectedCustomer.total_revenue)}
                  </p>
                </div>
                <div className="rounded-[18px] bg-[color:var(--bg-muted)] p-4">
                  <p className="text-sm text-[color:var(--text-secondary)]">Последний заказ</p>
                  <p className="mt-1 text-sm font-semibold text-[color:var(--text-primary)]">
                    {selectedCustomer.last_order_date
                      ? new Date(selectedCustomer.last_order_date).toLocaleDateString('ru-RU')
                      : 'Пока не было'}
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <h3 className="ui-label">Заметки</h3>
                <p className="mt-2 rounded-[18px] bg-[color:var(--bg-muted)] p-4 text-sm leading-6 text-[color:var(--text-secondary)]">
                  {selectedCustomer.notes || 'Пока без заметок'}
                </p>
              </div>

              <div className="mt-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="ui-label">История заказов</h3>
                    <p className="ui-helper">
                      Здесь отображаются последние заказы клиента. Полную историю можно открыть
                      сразу в разделе заказов с уже примененным фильтром по клиенту.
                    </p>
                  </div>
                  <EnhancedButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    icon={ArrowRight}
                    onClick={() =>
                      navigate(
                        `/orders?customerId=${selectedCustomer.id}&search=${encodeURIComponent(selectedCustomer.full_name)}`,
                      )
                    }
                  >
                    Все заказы клиента
                  </EnhancedButton>
                </div>
                <div className="mt-3 space-y-3">
                  {details.orders.length > 0 ? (
                    details.orders.slice(0, 6).map((order: ServiceOrder) => (
                      <div
                        key={order.id}
                        className="rounded-[18px] border border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] p-4"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="font-medium text-[color:var(--text-primary)]">
                              {order.order_number}
                            </p>
                            <p className="mt-1 text-sm text-[color:var(--text-secondary)]">
                              {order.device_brand || order.device_type} {order.device_model || ''}
                            </p>
                          </div>
                          <span className="text-sm text-[color:var(--text-muted)]">
                            {new Date(order.received_date).toLocaleDateString('ru-RU')}
                          </span>
                        </div>
                        <div className="mt-3 flex items-center justify-between text-sm">
                          <span className="text-[color:var(--text-secondary)]">
                            {formatOrderStatus(order.status)}
                          </span>
                          <span className="font-medium text-[color:var(--text-primary)]">
                            {order.final_cost || order.estimated_cost
                              ? `${Number(order.final_cost || order.estimated_cost).toLocaleString('ru-RU')} ₽`
                              : 'Без суммы'}
                          </span>
                        </div>
                        <div className="mt-4">
                          <EnhancedButton
                            type="button"
                            variant="secondary"
                            size="sm"
                            icon={ArrowRight}
                            onClick={() =>
                              navigate(
                                `/orders?orderId=${order.id}&search=${encodeURIComponent(order.order_number)}`,
                              )
                            }
                          >
                            Открыть заказ
                          </EnhancedButton>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="ui-empty-state">У клиента пока нет заказов.</div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="flex min-h-[28rem] items-center justify-center text-center text-[color:var(--text-secondary)]">
              Выберите клиента слева, чтобы открыть карточку и историю заказов.
            </div>
          )}
        </GlassCard>
      </section>
    </div>

    <CustomerFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleModalSuccess}
        customer={editingCustomer}
      />
    </>
  );
}
