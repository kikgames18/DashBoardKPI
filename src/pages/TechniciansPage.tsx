import { useEffect, useState } from 'react';
import { Download, Edit, Info, Plus, Trash2, UserCheck, UserX, Users } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { useToastContext } from '../contexts/ToastContext';
import { CreateTechnicianModal } from '../components/CreateTechnicianModal';
import { EditTechnicianModal } from '../components/EditTechnicianModal';
import { Pagination } from '../components/Pagination';
import { EnhancedButton } from '../components/EnhancedButton';
import { GlassCard } from '../components/GlassCard';
import {
  EnhancedTable,
  EnhancedTableCell,
  EnhancedTableHeaderCell,
  EnhancedTableRow,
} from '../components/EnhancedTable';
import { StatusBadge } from '../components/StatusBadge';
import { exportTechniciansToCSV, exportTechniciansToPDF, exportTechniciansTo1C } from '../utils/export';

interface Technician {
  id: string;
  full_name: string;
  specialization: string | null;
  hire_date: string;
  is_active: boolean;
}

const getStoredItemsPerPage = (key: string) => {
  if (typeof window === 'undefined') return 10;
  const parsed = Number(window.localStorage.getItem(key));
  return [10, 25, 50, 100].includes(parsed) ? parsed : 10;
};

const specializationLabels: Record<string, string> = {
  computer: 'Компьютеры',
  household: 'Бытовая техника',
  mobile: 'Мобильные устройства',
  universal: 'Универсальный',
};

export function TechniciansPage() {
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedTechnician, setSelectedTechnician] = useState<Technician | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(() =>
    getStoredItemsPerPage('technicians-items-per-page'),
  );
  const { isAdmin } = useAuth();
  const { success, error: showError } = useToastContext();

  useEffect(() => {
    void loadTechnicians();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [technicians.length, itemsPerPage]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('technicians-items-per-page', String(itemsPerPage));
    }
  }, [itemsPerPage]);

  const loadTechnicians = async () => {
    try {
      const data = await api.getTechnicians();
      setTechnicians(data || []);
    } catch (error: any) {
      showError(error.message || 'Не удалось загрузить сотрудников');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTechnician = async (technician: Technician) => {
    if (!confirm(`Удалить сотрудника ${technician.full_name}?`)) {
      return;
    }

    try {
      await api.deleteTechnician(technician.id);
      success('Сотрудник удалён');
      await loadTechnicians();
    } catch (error: any) {
      showError(error.message || 'Не удалось удалить сотрудника');
    }
  };

  const activeTechnicians = technicians.filter((technician) => technician.is_active);
  const inactiveTechnicians = technicians.filter((technician) => !technician.is_active);
  const totalPages = Math.ceil(technicians.length / itemsPerPage);
  const paginatedTechnicians = technicians.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  const exportTechnicians = (mode: 'csv' | 'pdf' | '1c') => {
    const exportData = technicians.map((t) => ({
      full_name: t.full_name,
      specialization: t.specialization,
      hire_date: t.hire_date,
      is_active: t.is_active,
    }));

    if (mode === 'csv') {
      exportTechniciansToCSV(exportData, 'technicians');
      success('Экспорт в CSV выполнен');
      return;
    }

    if (mode === 'pdf') {
      exportTechniciansToPDF(exportData, 'technicians');
      success('Экспорт в PDF выполнен');
      return;
    }

    exportTechniciansTo1C(exportData, 'technicians');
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
            <h1 className="ui-page-title">Сотрудники</h1>
            <span className="cursor-help" title="Здесь удобно поддерживать активный состав команды и быстро видеть, кого можно назначать в новые заказы."><Info className="h-4 w-4 text-[color:var(--text-muted)]" /></span>
          </div>
          <p className="ui-page-subtitle">
            Управление исполнителями, статусами занятости и базовой кадровой карточкой.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <EnhancedButton variant="success" size="sm" icon={Download} onClick={() => exportTechnicians('csv')}>
            CSV
          </EnhancedButton>
          <EnhancedButton variant="danger" size="sm" icon={Download} onClick={() => exportTechnicians('pdf')}>
            PDF
          </EnhancedButton>
          <EnhancedButton variant="gradient" size="sm" icon={Download} onClick={() => exportTechnicians('1c')}>
            1С
          </EnhancedButton>
          {isAdmin && (
            <EnhancedButton onClick={() => setIsCreateModalOpen(true)} icon={Plus}>
              Новый сотрудник
            </EnhancedButton>
          )}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <GlassCard className="animate-fade-up p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="ui-label">Всего сотрудников</p>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-[color:var(--text-primary)]">
                {technicians.length}
              </p>
            </div>
            <div className="rounded-[16px] bg-[color:var(--bg-accent-soft)] p-3">
              <Users className="h-6 w-6 text-[color:var(--accent)]" />
            </div>
          </div>
        </GlassCard>

        <GlassCard className="animate-fade-up p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="ui-label">Активные</p>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-[color:var(--success)]">
                {activeTechnicians.length}
              </p>
            </div>
            <div className="rounded-[16px] bg-[color:var(--bg-muted)] p-3">
              <UserCheck className="h-6 w-6 text-[color:var(--success)]" />
            </div>
          </div>
        </GlassCard>

        <GlassCard className="animate-fade-up p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="ui-label">Неактивные</p>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-[color:var(--text-secondary)]">
                {inactiveTechnicians.length}
              </p>
            </div>
            <div className="rounded-[16px] bg-[color:var(--bg-muted)] p-3">
              <UserX className="h-6 w-6 text-[color:var(--text-secondary)]" />
            </div>
          </div>
        </GlassCard>
      </section>

      <GlassCard className="overflow-hidden p-0">
        <div className="border-b border-[color:var(--border-soft)] px-5 py-4">
          <div className="flex flex-col gap-2">
            <h2 className="ui-section-title">Команда</h2>
            <p className="ui-helper">
              Активный сотрудник доступен для назначения в заказах. Неактивных лучше не удалять без
              необходимости, чтобы не терять историю.
            </p>
          </div>
        </div>

        {technicians.length > 0 ? (
          <>
            <EnhancedTable stickyHeader>
              <thead className="border-b border-[color:var(--border-soft)] bg-[color:var(--bg-muted)]">
                <tr>
                  <EnhancedTableHeaderCell>Сотрудник</EnhancedTableHeaderCell>
                  <EnhancedTableHeaderCell>Специализация</EnhancedTableHeaderCell>
                  <EnhancedTableHeaderCell>Дата найма</EnhancedTableHeaderCell>
                  <EnhancedTableHeaderCell>Статус</EnhancedTableHeaderCell>
                  {isAdmin && (
                    <EnhancedTableHeaderCell className="text-right">
                      Действия
                    </EnhancedTableHeaderCell>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[color:var(--border-soft)] bg-[color:var(--bg-elevated)]">
                {paginatedTechnicians.map((technician) => (
                  <EnhancedTableRow key={technician.id}>
                    <EnhancedTableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[color:var(--accent)] font-semibold text-white">
                          {technician.full_name
                            .split(' ')
                            .map((name) => name[0])
                            .join('')}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-[color:var(--text-primary)]">
                            {technician.full_name}
                          </div>
                        </div>
                      </div>
                    </EnhancedTableCell>
                    <EnhancedTableCell>
                      <span className="text-sm text-[color:var(--text-secondary)]">
                        {technician.specialization
                          ? specializationLabels[technician.specialization]
                          : 'Не указана'}
                      </span>
                    </EnhancedTableCell>
                    <EnhancedTableCell>
                      <span className="text-sm text-[color:var(--text-secondary)]">
                        {new Date(technician.hire_date).toLocaleDateString('ru-RU')}
                      </span>
                    </EnhancedTableCell>
                    <EnhancedTableCell>
                      <StatusBadge
                        status={technician.is_active ? 'Активен' : 'Неактивен'}
                        variant="info"
                      />
                    </EnhancedTableCell>
                    {isAdmin && (
                      <EnhancedTableCell>
                        <div className="ui-actions-compact">
                          <EnhancedButton
                            type="button"
                            onClick={() => {
                              setSelectedTechnician(technician);
                              setIsEditModalOpen(true);
                            }}
                            variant="secondary"
                            size="sm"
                            icon={Edit}
                            className="!p-2"
                            title="Редактировать"
                          />
                          <EnhancedButton
                            type="button"
                            onClick={() => void handleDeleteTechnician(technician)}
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
                totalItems={technicians.length}
                onItemsPerPageChange={setItemsPerPage}
              />
            </div>
          </>
        ) : (
          <div className="p-5">
            <div className="ui-empty-state">
              Пока нет сотрудников. Начните с добавления первого исполнителя, чтобы можно было
              назначать заказы.
            </div>
          </div>
        )}
      </GlassCard>
    </div>

      <CreateTechnicianModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => {
          void loadTechnicians();
        }}
      />

      <EditTechnicianModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedTechnician(null);
        }}
        onSuccess={() => {
          void loadTechnicians();
        }}
        technician={selectedTechnician}
      />
    </>
  );
}
