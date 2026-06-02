import {
  Book,
  Boxes,
  ClipboardList,
  Database,
  History,
  LayoutDashboard,
  LogOut,
  Moon,
  Settings,
  Settings2,
  Star,
  Sun,
  TrendingUp,
  User,
  Users,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { NotificationBell } from './NotificationBell';

interface SidebarProps {
  mobileOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ mobileOpen = false, onClose }: SidebarProps) {
  const { signOut, profile, isAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const menuItems = [
    { to: '/', label: 'Дашборд KPI', icon: LayoutDashboard, adminOnly: true },
    { to: '/orders', label: 'Заказы', icon: ClipboardList, adminOnly: true },
    { to: '/customers', label: 'CRM клиентов', icon: User, adminOnly: true },
    { to: '/inventory', label: 'Склад и запчасти', icon: Boxes, adminOnly: true },
    { to: '/feedback', label: 'Отзывы клиентов', icon: Star, adminOnly: true },
    { to: '/integrations', label: 'Интеграции и API', icon: Settings, adminOnly: true },
    { to: '/technicians', label: 'Сотрудники', icon: Users, adminOnly: true },
    { to: '/analytics', label: 'Детальная аналитика', icon: TrendingUp, adminOnly: true },
    { to: '/kpi-settings', label: 'Настройки KPI', icon: Settings2, adminOnly: true },
    { to: '/audit', label: 'История изменений', icon: History, adminOnly: true },
    { to: '/backup', label: 'Резервное копирование', icon: Database, adminOnly: true },
    { to: '/my-orders', label: 'Мои заказы', icon: ClipboardList, adminOnly: false, userOnly: true },
    { to: '/profile', label: 'Профиль', icon: User, adminOnly: false },
    { to: '/help', label: 'Справочный раздел', icon: Book, adminOnly: false },
  ];

  const sidebarContent = (
    <div
      className={`flex h-full w-64 flex-col ${
        theme === 'dark'
          ? 'bg-slate-900 text-white'
          : 'border-r border-gray-200 bg-white text-gray-900'
      }`}
    >
      <div
        className={`flex items-center justify-between border-b px-4 py-3 ${theme === 'dark' ? 'border-slate-800' : 'border-gray-200'}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex h-10 w-10 flex-none items-center justify-center rounded-full font-semibold ${
              theme === 'dark' ? 'bg-blue-600 text-white' : 'bg-blue-500 text-white'
            }`}
          >
            {profile?.full_name?.[0] || profile?.email?.[0] || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">
              {profile?.full_name || 'Пользователь'}
            </p>
            <p
              className={`truncate text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-gray-500'}`}
            >
              {isAdmin ? 'Администратор' : 'Пользователь'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <NotificationBell placement="sidebar" />
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[14px] text-[color:var(--text-secondary)] transition hover:bg-[color:var(--bg-muted)] hover:text-[color:var(--text-primary)] lg:hidden"
            title="Закрыть меню"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-4">
        {menuItems
          .filter((item) => {
            if (item.userOnly) return !isAdmin;
            return !item.adminOnly || isAdmin;
          })
          .map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }: { isActive: boolean }) =>
                  `flex w-full items-center gap-3 rounded-lg px-4 py-3 transition-colors ${
                    isActive
                      ? theme === 'dark'
                        ? 'bg-blue-600 text-white'
                        : 'bg-blue-500 text-white'
                      : theme === 'dark'
                        ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                        : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                <span className="font-medium">{item.label}</span>
              </NavLink>
            );
          })}
      </nav>

      <div
        className={`space-y-2 border-t p-4 ${theme === 'dark' ? 'border-slate-800' : 'border-gray-200'}`}
      >
        <button
          onClick={toggleTheme}
          className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 transition-colors ${
            theme === 'dark'
              ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
              : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
          }`}
          title={theme === 'dark' ? 'Переключить на светлую тему' : 'Переключить на тёмную тему'}
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-5 w-5" />
              <span className="font-medium">Светлая тема</span>
            </>
          ) : (
            <>
              <Moon className="h-5 w-5" />
              <span className="font-medium">Тёмная тема</span>
            </>
          )}
        </button>
        <button
          onClick={signOut}
          className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 transition-colors ${
            theme === 'dark'
              ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
              : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
          }`}
        >
          <LogOut className="h-5 w-5" />
          <span className="font-medium">Выход</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div className="hidden lg:block lg:h-screen lg:flex-none">{sidebarContent}</div>

      {mobileOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={onClose} />
          <div className="fixed inset-y-0 left-0 z-50 lg:hidden">{sidebarContent}</div>
        </>
      )}
    </>
  );
}
