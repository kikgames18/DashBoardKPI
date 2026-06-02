import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowDownCircle,
  ArrowUpCircle,
  Boxes,
  Edit,
  Download,
  PackagePlus,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { InventoryPart, OrderPart, ServiceOrder, StockMovement, api } from '../lib/api';
import { useToastContext } from '../contexts/ToastContext';
import { GlassCard } from '../components/GlassCard';
import { EnhancedButton } from '../components/EnhancedButton';
import { Pagination } from '../components/Pagination';
import { useNavigate } from 'react-router-dom';
import { exportPartsToCSV, exportPartsToPDF, exportPartsTo1C } from '../utils/export';

function formatMoney(value: number | string | null | undefined) {
  return `${Number(value || 0).toLocaleString('ru-RU')} ₽`;
}

function formatQuantity(value: number | string | null | undefined) {
  return Number(value || 0).toLocaleString('ru-RU');
}

function movementTypeLabel(type: StockMovement['movement_type']) {
  switch (type) {
    case 'incoming':
      return 'Приход';
    case 'outgoing':
      return 'Расход';
    case 'writeoff':
      return 'Списание';
    case 'reserve':
      return 'Резерв';
    case 'release':
      return 'Снятие резерва';
    default:
      return 'Корректировка';
  }
}

const getStoredItemsPerPage = (key: string) => {
  if (typeof window === 'undefined') return 10;
  const parsed = Number(window.localStorage.getItem(key));
  return [10, 25, 50, 100].includes(parsed) ? parsed : 10;
};

interface InventoryModalShellProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
  label: string;
  title: string;
  description: string;
}

function InventoryModalShell({
  isOpen,
  onClose,
  label,
  title,
  description,
  children,
  footer,
}: InventoryModalShellProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] border border-[color:var(--border-soft)] bg-[color:var(--bg-surface)] shadow-[var(--shadow-panel)]">
        <div className="flex items-start justify-between gap-4 border-b border-[color:var(--border-soft)] px-6 py-5">
          <div>
            <p className="ui-label">{label}</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[color:var(--text-primary)]">
              {title}
            </h2>
            <p className="mt-2 text-sm text-[color:var(--text-secondary)]">{description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[14px] text-[color:var(--text-secondary)] transition hover:bg-[color:var(--bg-muted)] hover:text-[color:var(--text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-6">{children}</div>
        <div className="flex flex-col-reverse gap-3 border-t border-[color:var(--border-soft)] px-6 py-4 md:flex-row md:justify-end">
          {footer}
        </div>
      </div>
    </div>
  );
}

export function InventoryPage() {
  const { success, error: showError } = useToastContext();
  const navigate = useNavigate();
  const [parts, setParts] = useState<InventoryPart[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [orderParts, setOrderParts] = useState<OrderPart[]>([]);
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPart, setSelectedPart] = useState<InventoryPart | null>(null);
  const [isCreatePartOpen, setIsCreatePartOpen] = useState(false);
  const [isMovementOpen, setIsMovementOpen] = useState(false);
  const [isWriteoffOpen, setIsWriteoffOpen] = useState(false);
  const [isReserveOpen, setIsReserveOpen] = useState(false);
  const [partForm, setPartForm] = useState({
    sku: '',
    name: '',
    category: '',
    manufacturer: '',
    compatible_devices: '',
    quantity: '',
    min_quantity: '',
    cost_price: '',
    sell_price: '',
    location: '',
  });
  const [movementForm, setMovementForm] = useState({
    movement_type: 'incoming' as 'incoming' | 'outgoing' | 'adjustment',
    quantity: '',
    unit_cost: '',
    comment: '',
  });
  const [writeoffForm, setWriteoffForm] = useState({
    quantity: '',
    comment: '',
  });
  const [reservationForm, setReservationForm] = useState({
    order_id: '',
    quantity: '',
  });
  const [partsPage, setPartsPage] = useState(1);
  const [partsPerPage, setPartsPerPage] = useState(() =>
    getStoredItemsPerPage('inventory-parts-items-per-page'),
  );
  const [orderPartsPage, setOrderPartsPage] = useState(1);
  const [orderPartsPerPage, setOrderPartsPerPage] = useState(() =>
    getStoredItemsPerPage('inventory-order-parts-items-per-page'),
  );
  const [movementsPage, setMovementsPage] = useState(1);
  const [movementsPerPage, setMovementsPerPage] = useState(() =>
    getStoredItemsPerPage('inventory-movements-items-per-page'),
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    void loadData();
  }, []);

  useEffect(() => {
    setPartsPage(1);
  }, [parts.length, partsPerPage]);

  useEffect(() => {
    setOrderPartsPage(1);
  }, [orderParts.length, orderPartsPerPage]);

  useEffect(() => {
    setMovementsPage(1);
  }, [movements.length, movementsPerPage]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('inventory-parts-items-per-page', String(partsPerPage));
    }
  }, [partsPerPage]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(
        'inventory-order-parts-items-per-page',
        String(orderPartsPerPage),
      );
    }
  }, [orderPartsPerPage]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('inventory-movements-items-per-page', String(movementsPerPage));
    }
  }, [movementsPerPage]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [partsData, movementsData, orderPartsData, ordersData] = await Promise.all([
        api.getInventoryParts(),
        api.getStockMovements(),
        api.getOrderParts(),
        api.getOrders(),
      ]);
      setParts(partsData || []);
      setMovements(movementsData || []);
      setOrderParts(orderPartsData || []);
      setOrders(ordersData || []);
    } catch (error: any) {
      showError(error.message || 'Не удалось загрузить данные склада');
    } finally {
      setLoading(false);
    }
  };

  const stats = useMemo(() => {
    const totalItems = parts.length;
    const zeroStock = parts.filter(
      (part) => Number(part.available_quantity || 0) === 0,
    ).length;
    const lowStock = parts.filter(
      (part) => {
        const a = Number(part.available_quantity || 0);
        return a > 0 && a <= Number(part.min_quantity || 0);
      },
    ).length;
    const reserved = parts.reduce((sum, part) => sum + Number(part.reserved_quantity || 0), 0);
    const stockValue = parts.reduce(
      (sum, part) => sum + Number(part.quantity || 0) * Number(part.cost_price || 0),
      0,
    );

    return { totalItems, zeroStock, lowStock, reserved, stockValue };
  }, [parts]);

  const lowStockParts = useMemo(
    () =>
      [...parts]
        .filter(
          (part) => Number(part.available_quantity || 0) <= Number(part.min_quantity || 0),
        )
        .sort((a, b) => Number(a.available_quantity || 0) - Number(b.available_quantity || 0)),
    [parts],
  );

  const totalPartsPages = Math.ceil(parts.length / partsPerPage);
  const paginatedParts = parts.slice((partsPage - 1) * partsPerPage, partsPage * partsPerPage);
  const totalOrderPartsPages = Math.ceil(orderParts.length / orderPartsPerPage);
  const paginatedOrderParts = orderParts.slice(
    (orderPartsPage - 1) * orderPartsPerPage,
    orderPartsPage * orderPartsPerPage,
  );
  const totalMovementsPages = Math.ceil(movements.length / movementsPerPage);
  const paginatedMovements = movements.slice(
    (movementsPage - 1) * movementsPerPage,
    movementsPage * movementsPerPage,
  );

  const resetPartForm = () => {
    setPartForm({
      sku: '',
      name: '',
      category: '',
      manufacturer: '',
      compatible_devices: '',
      quantity: '',
      min_quantity: '',
      cost_price: '',
      sell_price: '',
      location: '',
    });
  };

  const resetMovementForm = () => {
    setMovementForm({
      movement_type: 'incoming',
      quantity: '',
      unit_cost: '',
      comment: '',
    });
  };

  const resetWriteoffForm = () => {
    setWriteoffForm({
      quantity: '',
      comment: '',
    });
  };

  const resetReservationForm = () => {
    setReservationForm({
      order_id: '',
      quantity: '',
    });
  };

  const openMovementModal = (part: InventoryPart) => {
    setSelectedPart(part);
    resetMovementForm();
    setIsMovementOpen(true);
  };

  const openWriteoffModal = (part: InventoryPart) => {
    setSelectedPart(part);
    resetWriteoffForm();
    setIsWriteoffOpen(true);
  };

  const openReserveModal = (part: InventoryPart) => {
    setSelectedPart(part);
    resetReservationForm();
    setIsReserveOpen(true);
  };

  const closePartModal = () => {
    setIsCreatePartOpen(false);
    resetPartForm();
  };

  const closeMovementModal = () => {
    setIsMovementOpen(false);
    setSelectedPart(null);
    resetMovementForm();
  };

  const closeWriteoffModal = () => {
    setIsWriteoffOpen(false);
    setSelectedPart(null);
    resetWriteoffForm();
  };

  const closeReserveModal = () => {
    setIsReserveOpen(false);
    setSelectedPart(null);
    resetReservationForm();
  };

  const getPositiveQuantity = (rawValue: string) => Number(rawValue);

  const validatePositiveQuantity = (value: number, message: string) => {
    if (!Number.isFinite(value) || value <= 0) {
      showError(message);
      return false;
    }

    return true;
  };

  const handleCreatePart = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      await api.createInventoryPart({
        sku: partForm.sku.trim(),
        name: partForm.name.trim(),
        category: partForm.category.trim() || undefined,
        manufacturer: partForm.manufacturer.trim() || undefined,
        compatible_devices: partForm.compatible_devices.trim() || undefined,
        quantity: partForm.quantity ? Number(partForm.quantity) : undefined,
        min_quantity: partForm.min_quantity ? Number(partForm.min_quantity) : undefined,
        cost_price: partForm.cost_price ? Number(partForm.cost_price) : undefined,
        sell_price: partForm.sell_price ? Number(partForm.sell_price) : undefined,
        location: partForm.location.trim() || undefined,
      });
      success('Запчасть добавлена');
      closePartModal();
      await loadData();
    } catch (error: any) {
      showError(error.message || 'Не удалось добавить запчасть');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateMovement = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedPart) return;
    const quantity = getPositiveQuantity(movementForm.quantity);
    if (!validatePositiveQuantity(quantity, 'Укажите корректное количество для движения.')) return;
    if (
      movementForm.movement_type === 'outgoing' &&
      quantity > Number(selectedPart.available_quantity || 0)
    ) {
      showError('Нельзя списать со склада больше, чем доступно в остатке.');
      return;
    }

    setSubmitting(true);

    try {
      await api.createStockMovement(selectedPart.id, {
        movement_type: movementForm.movement_type,
        quantity,
        unit_cost: movementForm.unit_cost ? Number(movementForm.unit_cost) : undefined,
        comment: movementForm.comment.trim() || undefined,
      });
      success('Движение по складу сохранено');
      closeMovementModal();
      await loadData();
    } catch (error: any) {
      showError(error.message || 'Не удалось сохранить движение');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWriteoff = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedPart) return;
    const quantity = getPositiveQuantity(writeoffForm.quantity);
    if (!validatePositiveQuantity(quantity, 'Укажите корректное количество для списания.')) return;
    if (quantity > Number(selectedPart.available_quantity || 0)) {
      showError('Нельзя списать больше, чем доступно на складе.');
      return;
    }

    setSubmitting(true);

    try {
      await api.createStockMovement(selectedPart.id, {
        movement_type: 'writeoff',
        quantity,
        comment: writeoffForm.comment.trim() || undefined,
      });
      success('Списание проведено');
      closeWriteoffModal();
      await loadData();
    } catch (error: any) {
      showError(error.message || 'Не удалось списать запчасть');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReservePart = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedPart) return;
    const quantity = getPositiveQuantity(reservationForm.quantity);
    if (!reservationForm.order_id) {
      showError('Выберите заказ для резерва.');
      return;
    }
    if (!validatePositiveQuantity(quantity, 'Укажите корректное количество для резерва.')) return;
    if (quantity > Number(selectedPart.available_quantity || 0)) {
      showError('Нельзя зарезервировать больше, чем доступно на складе.');
      return;
    }

    setSubmitting(true);

    try {
      await api.reservePartForOrder(reservationForm.order_id, {
        part_id: selectedPart.id,
        quantity,
      });
      success('Резерв создан');
      closeReserveModal();
      await loadData();
    } catch (error: any) {
      showError(error.message || 'Не удалось создать резерв');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUseReservedPart = async (orderPartId: string) => {
    try {
      await api.useReservedPart(orderPartId);
      success('Запчасть списана в заказ');
      await loadData();
    } catch (error: any) {
      showError(error.message || 'Не удалось списать запчасть в заказ');
    }
  };

  const handleReleaseReservedPart = async (orderPartId: string) => {
    try {
      await api.releaseReservedPart(orderPartId);
      success('Резерв снят');
      await loadData();
    } catch (error: any) {
      showError(error.message || 'Не удалось снять резерв');
    }
  };

  const exportParts = (mode: 'csv' | 'pdf' | '1c') => {
    const exportData = parts.map((p) => ({
      sku: p.sku,
      name: p.name,
      category: p.category,
      manufacturer: p.manufacturer,
      unit: p.unit,
      quantity: p.quantity,
      available_quantity: p.available_quantity,
      min_quantity: p.min_quantity,
      cost_price: p.cost_price,
      sell_price: p.sell_price,
      location: p.location,
    }));

    if (mode === 'csv') {
      exportPartsToCSV(exportData, 'parts');
      success('Экспорт в CSV выполнен');
      return;
    }

    if (mode === 'pdf') {
      exportPartsToPDF(exportData, 'parts');
      success('Экспорт в PDF выполнен');
      return;
    }

    exportPartsTo1C(exportData, 'parts');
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
            <h1 className="ui-page-title">Склад и запчасти</h1>
            <p className="ui-page-subtitle">
              Остатки, резервы под заказы и последние операции со складскими позициями.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <EnhancedButton variant="success" size="sm" icon={Download} onClick={() => exportParts('csv')}>
              CSV
            </EnhancedButton>
            <EnhancedButton variant="danger" size="sm" icon={Download} onClick={() => exportParts('pdf')}>
              PDF
            </EnhancedButton>
            <EnhancedButton variant="gradient" size="sm" icon={Download} onClick={() => exportParts('1c')}>
              1С
            </EnhancedButton>
            <EnhancedButton icon={PackagePlus} onClick={() => setIsCreatePartOpen(true)}>
              Новая запчасть
            </EnhancedButton>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <GlassCard className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="ui-label">Номенклатура</p>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-[color:var(--text-primary)]">
                  {stats.totalItems}
                </p>
              </div>
              <Boxes className="h-6 w-6 text-[color:var(--accent)]" />
            </div>
          </GlassCard>
          <GlassCard className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="ui-label">Нулевой остаток</p>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-red-600 dark:text-red-400">
                  {stats.zeroStock}
                </p>
              </div>
              <AlertTriangle className="h-6 w-6 text-red-500" />
            </div>
          </GlassCard>
          <GlassCard className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="ui-label">Низкий остаток</p>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-amber-600 dark:text-amber-300">
                  {stats.lowStock}
                </p>
              </div>
              <AlertTriangle className="h-6 w-6 text-amber-500" />
            </div>
          </GlassCard>
          <GlassCard className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="ui-label">В резерве</p>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-indigo-600 dark:text-indigo-300">
                  {formatQuantity(stats.reserved)}
                </p>
              </div>
              <Wrench className="h-6 w-6 text-indigo-500" />
            </div>
          </GlassCard>
          <GlassCard className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="ui-label">Стоимость склада</p>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-[color:var(--text-primary)]">
                  {formatMoney(stats.stockValue)}
                </p>
              </div>
              <PackagePlus className="h-6 w-6 text-emerald-500" />
            </div>
          </GlassCard>
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
          <GlassCard className="overflow-hidden p-0">
            <div className="border-b border-[color:var(--border-soft)] px-6 py-4">
              <h2 className="ui-section-title">Запчасти на складе</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-[color:var(--border-soft)] bg-[color:var(--bg-muted)]">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-[color:var(--text-secondary)]">
                      Запчасть
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-[color:var(--text-secondary)]">
                      SKU
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-[color:var(--text-secondary)]">
                      Остаток
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-[color:var(--text-secondary)]">
                      Резерв
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-[color:var(--text-secondary)]">
                      Доступно
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-[color:var(--text-secondary)]">
                      Мин.
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-[color:var(--text-secondary)]">
                      Действия
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[color:var(--border-soft)] bg-[color:var(--bg-elevated)]">
                  {paginatedParts.map((part) => {
                    const available = Number(part.available_quantity || 0);
                    const minQty = Number(part.min_quantity || 0);
                    const isZero = available === 0;
                    const isLow = available > 0 && available < minQty;
                    const isWarning = available === minQty;
                    return (
                      <tr
                        key={part.id}
                        className={isZero || isLow ? 'bg-red-50/60 dark:bg-red-950/20' : isWarning ? 'bg-amber-50/60 dark:bg-amber-950/20' : ''}
                      >
                        <td className="px-4 py-4">
                          <div className="font-medium text-[color:var(--text-primary)]">
                            {part.name}
                          </div>
                          <div className="mt-1 text-sm text-[color:var(--text-secondary)]">
                            {[part.category, part.manufacturer, part.location]
                              .filter(Boolean)
                              .join(' • ') || 'Без категории'}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-sm text-[color:var(--text-secondary)]">
                          {part.sku}
                        </td>
                        <td className="px-4 py-4 text-right text-sm text-[color:var(--text-primary)]">
                          {formatQuantity(part.quantity)}
                        </td>
                        <td className="px-4 py-4 text-right text-sm text-indigo-600 dark:text-indigo-300">
                          {formatQuantity(part.reserved_quantity)}
                        </td>
                        <td className={`px-4 py-4 text-right text-sm font-semibold ${isZero || isLow ? 'text-red-600 dark:text-red-400' : isWarning ? 'text-amber-600 dark:text-amber-400' : 'text-[color:var(--text-primary)]'}`}>
                          {formatQuantity(part.available_quantity)}
                        </td>
                        <td className="px-4 py-4 text-right text-sm text-[color:var(--text-secondary)]">
                          {formatQuantity(part.min_quantity)}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-sm">
                          <div className="flex items-center gap-2">
                            <EnhancedButton
                              type="button"
                              onClick={() => openMovementModal(part)}
                              variant="secondary"
                              size="sm"
                              icon={Edit}
                              className="!p-2"
                              title="Движение по складу"
                            />
                            <EnhancedButton
                              type="button"
                              onClick={() => openWriteoffModal(part)}
                              variant="danger"
                              size="sm"
                              icon={Trash2}
                              className="!p-2"
                              title="Списание"
                            />
                            <EnhancedButton
                              type="button"
                              onClick={() => openReserveModal(part)}
                              variant="primary"
                              size="sm"
                              icon={PackagePlus}
                              className="!p-2"
                              title="Резерв под заказ"
                              disabled={Number(part.available_quantity || 0) <= 0}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {parts.length > 0 && (
              <div className="border-t border-[color:var(--border-soft)] p-4">
                <Pagination
                  currentPage={partsPage}
                  totalPages={totalPartsPages}
                  onPageChange={setPartsPage}
                  itemsPerPage={partsPerPage}
                  totalItems={parts.length}
                  onItemsPerPageChange={setPartsPerPage}
                />
              </div>
            )}
          </GlassCard>

          <GlassCard className="p-6">
            <h2 className="ui-section-title">Нужно пополнить</h2>
            <div className="mt-4 space-y-3">
              {lowStockParts.length > 0 ? (
                lowStockParts.map((part) => {
                  const available = Number(part.available_quantity || 0);
                  const minQty = Number(part.min_quantity || 0);
                  const isZero = available === 0;
                  const isLow = available > 0 && available < minQty;
                  return (
                    <div
                      key={part.id}
                      className={`rounded-[18px] border p-4 ${isZero || isLow ? 'border-red-200 bg-red-50 dark:border-red-900/40 dark:bg-red-950/20' : 'border-amber-200 bg-amber-50 dark:border-amber-900/40 dark:bg-amber-950/20'}`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-medium text-[color:var(--text-primary)]">{part.name}</p>
                          <p className="mt-1 text-sm text-[color:var(--text-secondary)]">
                            Доступно {formatQuantity(part.available_quantity)} из минимальных{' '}
                            {formatQuantity(part.min_quantity)}
                          </p>
                        </div>
                        <AlertTriangle className={`h-5 w-5 ${isZero || isLow ? 'text-red-500' : 'text-amber-500'}`} />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="rounded-[18px] bg-[color:var(--bg-muted)] p-4 text-sm text-[color:var(--text-secondary)]">
                  Все позиции выше минимального остатка.
                </div>
              )}
            </div>
          </GlassCard>
        </section>

        <section className="grid gap-6 xl:grid-cols-2">
          <GlassCard className="p-6">
            <h2 className="ui-section-title">Резервы и списания по заказам</h2>
            <div className="mt-4 space-y-3">
              {orderParts.length > 0 ? (
                paginatedOrderParts.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[18px] border border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] p-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-medium text-[color:var(--text-primary)]">
                          {item.part_name}
                        </p>
                        <p className="mt-1 text-sm text-[color:var(--text-secondary)]">
                          {item.order_number} • {item.sku}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${item.status === 'used' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300'}`}
                      >
                        {item.status === 'used' ? 'Использовано' : 'В резерве'}
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-sm text-[color:var(--text-secondary)]">
                      <span>{formatQuantity(item.quantity)} шт.</span>
                      <span>{formatMoney(item.total_cost)}</span>
                    </div>
                    {item.order_id && (
                      <div className="mt-4">
                        <EnhancedButton
                          type="button"
                          variant="secondary"
                          size="sm"
                          icon={ArrowRight}
                          onClick={() =>
                            navigate(
                              `/orders?orderId=${item.order_id}&search=${encodeURIComponent(item.order_number || '')}`,
                            )
                          }
                        >
                          Открыть заказ
                        </EnhancedButton>
                      </div>
                    )}
                    {item.status === 'reserved' && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        <EnhancedButton
                          type="button"
                          variant="success"
                          size="sm"
                          icon={ArrowDownCircle}
                          onClick={() => void handleUseReservedPart(item.id)}
                        >
                          Списать в заказ
                        </EnhancedButton>
                        <EnhancedButton
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => void handleReleaseReservedPart(item.id)}
                        >
                          Снять резерв
                        </EnhancedButton>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="rounded-[18px] bg-[color:var(--bg-muted)] p-4 text-sm text-[color:var(--text-secondary)]">
                  Резервов по заказам пока нет.
                </div>
              )}
            </div>
            {orderParts.length > 0 && (
              <div className="mt-4 border-t border-[color:var(--border-soft)] pt-4">
                <Pagination
                  currentPage={orderPartsPage}
                  totalPages={totalOrderPartsPages}
                  onPageChange={setOrderPartsPage}
                  itemsPerPage={orderPartsPerPage}
                  totalItems={orderParts.length}
                  onItemsPerPageChange={setOrderPartsPerPage}
                />
              </div>
            )}
          </GlassCard>

          <GlassCard className="p-6">
            <h2 className="ui-section-title">Последние движения</h2>
            <div className="mt-4 space-y-3">
              {movements.length > 0 ? (
                paginatedMovements.map((movement) => (
                  <div
                    key={movement.id}
                    className="rounded-[18px] border border-[color:var(--border-soft)] bg-[color:var(--bg-elevated)] p-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-medium text-[color:var(--text-primary)]">
                          {movement.part_name}
                        </p>
                        <p className="mt-1 text-sm text-[color:var(--text-secondary)]">
                          {movement.sku}
                          {movement.order_number ? ` • ${movement.order_number}` : ''}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[color:var(--bg-muted)] px-3 py-1 text-xs font-medium text-[color:var(--text-secondary)]">
                        {movement.movement_type === 'incoming' && (
                          <ArrowUpCircle className="h-3.5 w-3.5 text-emerald-500" />
                        )}
                        {(movement.movement_type === 'outgoing' ||
                          movement.movement_type === 'writeoff') && (
                          <ArrowDownCircle className="h-3.5 w-3.5 text-rose-500" />
                        )}
                        {movementTypeLabel(movement.movement_type)}
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-sm">
                      <span className="text-[color:var(--text-secondary)]">
                        {formatQuantity(movement.quantity)} шт.
                      </span>
                      <span className="text-[color:var(--text-muted)]">
                        {new Date(movement.created_at).toLocaleString('ru-RU')}
                      </span>
                    </div>
                    {movement.comment && (
                      <p className="mt-2 text-sm text-[color:var(--text-secondary)]">
                        {movement.comment}
                      </p>
                    )}
                  </div>
                ))
              ) : (
                <div className="rounded-[18px] bg-[color:var(--bg-muted)] p-4 text-sm text-[color:var(--text-secondary)]">
                  Движений по складу пока нет.
                </div>
              )}
            </div>
            {movements.length > 0 && (
              <div className="mt-4 border-t border-[color:var(--border-soft)] pt-4">
                <Pagination
                  currentPage={movementsPage}
                  totalPages={totalMovementsPages}
                  onPageChange={setMovementsPage}
                  itemsPerPage={movementsPerPage}
                  totalItems={movements.length}
                  onItemsPerPageChange={setMovementsPerPage}
                />
              </div>
            )}
          </GlassCard>
        </section>
      </div>

      <InventoryModalShell
        isOpen={isCreatePartOpen}
        onClose={closePartModal}
        label="Склад"
        title="Новая запчасть"
        description="Создайте новую складскую позицию и задайте стартовые параметры хранения."
        footer={
          <>
            <EnhancedButton type="button" variant="secondary" onClick={closePartModal}>
              Отмена
            </EnhancedButton>
            <EnhancedButton type="submit" form="create-part-form" disabled={submitting}>
              {submitting ? 'Сохранение...' : 'Создать запчасть'}
            </EnhancedButton>
          </>
        }
      >
        <form id="create-part-form" onSubmit={handleCreatePart} className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="ui-label">SKU</label>
              <input
                value={partForm.sku}
                onChange={(e) => setPartForm({ ...partForm, sku: e.target.value })}
                className="ui-input mt-2"
                required
              />
            </div>
            <div>
              <label className="ui-label">Название</label>
              <input
                value={partForm.name}
                onChange={(e) => setPartForm({ ...partForm, name: e.target.value })}
                className="ui-input mt-2"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="ui-label">Категория</label>
              <input
                value={partForm.category}
                onChange={(e) => setPartForm({ ...partForm, category: e.target.value })}
                className="ui-input mt-2"
              />
            </div>
            <div>
              <label className="ui-label">Производитель</label>
              <input
                value={partForm.manufacturer}
                onChange={(e) => setPartForm({ ...partForm, manufacturer: e.target.value })}
                className="ui-input mt-2"
              />
            </div>
          </div>
          <div>
            <label className="ui-label">Совместимость</label>
            <input
              value={partForm.compatible_devices}
              onChange={(e) => setPartForm({ ...partForm, compatible_devices: e.target.value })}
              className="ui-input mt-2"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="ui-label">Стартовый остаток</label>
              <input
                value={partForm.quantity}
                onChange={(e) => setPartForm({ ...partForm, quantity: e.target.value })}
                type="number"
                min="0"
                step="0.01"
                className="ui-input mt-2"
              />
            </div>
            <div>
              <label className="ui-label">Мин. остаток</label>
              <input
                value={partForm.min_quantity}
                onChange={(e) => setPartForm({ ...partForm, min_quantity: e.target.value })}
                type="number"
                min="0"
                step="0.01"
                className="ui-input mt-2"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="ui-label">Себестоимость</label>
              <input
                value={partForm.cost_price}
                onChange={(e) => setPartForm({ ...partForm, cost_price: e.target.value })}
                type="number"
                min="0"
                step="0.01"
                className="ui-input mt-2"
              />
            </div>
            <div>
              <label className="ui-label">Цена продажи</label>
              <input
                value={partForm.sell_price}
                onChange={(e) => setPartForm({ ...partForm, sell_price: e.target.value })}
                type="number"
                min="0"
                step="0.01"
                className="ui-input mt-2"
              />
            </div>
          </div>
          <div>
            <label className="ui-label">Ячейка / полка</label>
            <input
              value={partForm.location}
              onChange={(e) => setPartForm({ ...partForm, location: e.target.value })}
              className="ui-input mt-2"
            />
          </div>
        </form>
      </InventoryModalShell>

      <InventoryModalShell
        isOpen={isMovementOpen}
        onClose={closeMovementModal}
        label="Склад"
        title="Движение по складу"
        description={
          selectedPart
            ? `Изменение остатков для позиции ${selectedPart.name}.`
            : 'Изменение остатков по складской позиции.'
        }
        footer={
          <>
            <EnhancedButton type="button" variant="secondary" onClick={closeMovementModal}>
              Отмена
            </EnhancedButton>
            <EnhancedButton type="submit" form="movement-form" disabled={submitting}>
              {submitting ? 'Сохранение...' : 'Сохранить движение'}
            </EnhancedButton>
          </>
        }
      >
        <form id="movement-form" onSubmit={handleCreateMovement} className="space-y-6">
          <div>
            <label className="ui-label">Запчасть</label>
            <input value={selectedPart?.name || ''} className="ui-input mt-2" disabled />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="ui-label">Тип движения</label>
              <select
                value={movementForm.movement_type}
                onChange={(e) =>
                  setMovementForm({
                    ...movementForm,
                    movement_type: e.target.value as 'incoming' | 'outgoing' | 'adjustment',
                  })
                }
                className="ui-input mt-2"
              >
                <option value="incoming">Приход</option>
                <option value="outgoing">Расход</option>
                <option value="adjustment">Корректировка</option>
              </select>
            </div>
            <div>
              <label className="ui-label">Количество</label>
              <input
                value={movementForm.quantity}
                onChange={(e) => setMovementForm({ ...movementForm, quantity: e.target.value })}
                type="number"
                min="0.01"
                step="0.01"
                className="ui-input mt-2"
                required
              />
            </div>
          </div>
          <div>
            <label className="ui-label">Цена за единицу</label>
            <input
              value={movementForm.unit_cost}
              onChange={(e) => setMovementForm({ ...movementForm, unit_cost: e.target.value })}
              type="number"
              min="0"
              step="0.01"
              className="ui-input mt-2"
            />
          </div>
          <div>
            <label className="ui-label">Комментарий</label>
            <textarea
              value={movementForm.comment}
              onChange={(e) => setMovementForm({ ...movementForm, comment: e.target.value })}
              rows={5}
              className="ui-input mt-2 min-h-[8rem]"
            />
          </div>
        </form>
      </InventoryModalShell>

      <InventoryModalShell
        isOpen={isWriteoffOpen}
        onClose={closeWriteoffModal}
        label="Склад"
        title="Списание запчасти"
        description={
          selectedPart
            ? `Списание для позиции ${selectedPart.name}. Операция уменьшит остаток на складе.`
            : 'Списание складской позиции.'
        }
        footer={
          <>
            <EnhancedButton type="button" variant="secondary" onClick={closeWriteoffModal}>
              Отмена
            </EnhancedButton>
            <EnhancedButton
              type="submit"
              form="writeoff-form"
              variant="danger"
              disabled={submitting}
            >
              {submitting ? 'Списание...' : 'Списать'}
            </EnhancedButton>
          </>
        }
      >
        <form id="writeoff-form" onSubmit={handleWriteoff} className="space-y-6">
          <div>
            <label className="ui-label">Запчасть</label>
            <input value={selectedPart?.name || ''} className="ui-input mt-2" disabled />
          </div>
          <div>
            <label className="ui-label">Количество</label>
            <input
              value={writeoffForm.quantity}
              onChange={(e) => setWriteoffForm({ ...writeoffForm, quantity: e.target.value })}
              type="number"
              min="0.01"
              step="0.01"
              className="ui-input mt-2"
              required
            />
          </div>
          <div>
            <label className="ui-label">Причина списания</label>
            <textarea
              value={writeoffForm.comment}
              onChange={(e) => setWriteoffForm({ ...writeoffForm, comment: e.target.value })}
              rows={5}
              className="ui-input mt-2 min-h-[8rem]"
              placeholder="Например: брак, повреждение, инвентаризация"
            />
          </div>
        </form>
      </InventoryModalShell>

      <InventoryModalShell
        isOpen={isReserveOpen}
        onClose={closeReserveModal}
        label="Склад"
        title="Резерв под заказ"
        description={
          selectedPart
            ? `Создайте резерв для позиции ${selectedPart.name} под выбранный заказ.`
            : 'Создание резерва под заказ.'
        }
        footer={
          <>
            <EnhancedButton type="button" variant="secondary" onClick={closeReserveModal}>
              Отмена
            </EnhancedButton>
            <EnhancedButton type="submit" form="reserve-form" disabled={submitting}>
              {submitting ? 'Создание...' : 'Создать резерв'}
            </EnhancedButton>
          </>
        }
      >
        <form id="reserve-form" onSubmit={handleReservePart} className="space-y-6">
          <div>
            <label className="ui-label">Запчасть</label>
            <input value={selectedPart?.name || ''} className="ui-input mt-2" disabled />
          </div>
          <div>
            <label className="ui-label">Заказ</label>
            <select
              value={reservationForm.order_id}
              onChange={(e) => setReservationForm({ ...reservationForm, order_id: e.target.value })}
              className="ui-input mt-2"
              required
            >
              <option value="">Выберите заказ</option>
              {orders
                .filter((order) => order.status !== 'cancelled')
                .map((order) => (
                  <option key={order.id} value={order.id}>
                    {order.order_number} • {order.customer_name}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="ui-label">Количество</label>
            <input
              value={reservationForm.quantity}
              onChange={(e) => setReservationForm({ ...reservationForm, quantity: e.target.value })}
              type="number"
              min="0.01"
              step="0.01"
              max={selectedPart ? Number(selectedPart.available_quantity || 0) : undefined}
              className="ui-input mt-2"
              required
            />
            <p className="mt-2 text-sm text-[color:var(--text-secondary)]">
              Доступно: {formatQuantity(selectedPart?.available_quantity)}
            </p>
          </div>
        </form>
      </InventoryModalShell>
    </>
  );
}
