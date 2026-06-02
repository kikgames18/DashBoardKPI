import { useEffect, useState } from 'react';
import { Bell, Check, X } from 'lucide-react';
import { Notification as ApiNotification, api } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';

interface NotificationBellProps {
  placement?: 'default' | 'sidebar';
}

type NotificationType = ApiNotification['type'];

const typeAccentMap: Record<NotificationType, string> = {
  info: 'bg-sky-500',
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  error: 'bg-rose-500',
};

const validNotificationTypes: NotificationType[] = ['info', 'success', 'warning', 'error'];

function normalizeNotificationType(type: string): NotificationType {
  return validNotificationTypes.includes(type as NotificationType)
    ? (type as NotificationType)
    : 'info';
}

export function NotificationBell({ placement = 'default' }: NotificationBellProps) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<ApiNotification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) {
      return;
    }

    void loadNotifications();
    const interval = setInterval(() => {
      void loadNotifications();
    }, 30000);

    return () => clearInterval(interval);
  }, [user]);

  const loadNotifications = async () => {
    try {
      const data = await api.getNotifications();
      const normalized = (data || []).map((notification) => ({
        ...notification,
        type: normalizeNotificationType(notification.type),
      }));
      setNotifications(normalized);
      setUnreadCount(normalized.filter((notification) => !notification.is_read).length);
    } catch (error) {
      console.error('Error loading notifications:', error);
    }
  };

  const markAsRead = async (id: string) => {
    console.log('[NotificationBell] markAsRead called, id:', id);
    try {
      const result = await api.markNotificationAsRead(id);
      console.log('[NotificationBell] markAsRead result:', result);
      setNotifications((prev) =>
        prev.map((notification) =>
          notification.id === id ? { ...notification, is_read: true } : notification,
        ),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    console.log('[NotificationBell] markAllAsRead called');
    try {
      const result = await api.markAllNotificationsAsRead();
      console.log('[NotificationBell] markAllAsRead result:', result);
      setNotifications((prev) => prev.map((notification) => ({ ...notification, is_read: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const panelDesktopClass =
    placement === 'sidebar'
      ? 'md:absolute md:left-full md:top-[360px] md:ml-3 md:max-h-[calc(100vh-24rem)] md:w-[24rem]'
      : 'md:absolute md:right-0 md:top-full md:mt-2 md:max-h-[calc(100vh-6rem)] md:w-[25rem]';

  const panelClassName =
    `fixed left-1/2 top-1/2 z-50 flex max-h-[80vh] w-[calc(100vw-2rem)] max-w-[25rem] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[22px] border border-[color:var(--border-soft)] bg-[color:var(--bg-surface)] shadow-[var(--shadow-panel)] ${panelDesktopClass}`;

  return (
    <div className="relative flex-none">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-[14px] border border-transparent text-[color:var(--text-secondary)] transition hover:border-[color:var(--border-soft)] hover:bg-[color:var(--bg-muted)] hover:text-[color:var(--text-primary)]"
        title="Уведомления"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[color:var(--danger)] px-1 text-[10px] font-semibold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className={panelClassName}>
            <div className="flex items-center justify-between border-b border-[color:var(--border-soft)] px-4 py-4">
              <div>
                <h3 className="text-sm font-semibold text-[color:var(--text-primary)]">
                  Уведомления
                </h3>
                <p className="mt-1 text-xs text-[color:var(--text-secondary)]">
                  {unreadCount > 0 ? `Новых: ${unreadCount}` : 'Все уведомления прочитаны'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllAsRead}
                    className="rounded-[12px] px-3 py-2 text-xs font-medium text-[color:var(--accent)] transition hover:bg-[color:var(--bg-muted)]"
                  >
                    Прочитать все
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[12px] text-[color:var(--text-secondary)] transition hover:bg-[color:var(--bg-muted)] hover:text-[color:var(--text-primary)]"
                  title="Закрыть"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="px-6 py-10 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[16px] bg-[color:var(--bg-muted)] text-[color:var(--text-secondary)]">
                    <Bell className="h-5 w-5" />
                  </div>
                  <p className="mt-4 text-sm font-medium text-[color:var(--text-primary)]">
                    Новых уведомлений нет
                  </p>
                  <p className="mt-1 text-sm text-[color:var(--text-secondary)]">
                    Когда появятся события по заказам или складу, они будут здесь.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[color:var(--border-soft)]">
                  {notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`px-4 py-4 transition hover:bg-[color:var(--bg-muted)] ${
                        !notification.is_read ? 'bg-[color:var(--bg-accent-soft)]/55' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-1 h-2.5 w-2.5 flex-none rounded-full ${typeAccentMap[notification.type]}`}
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[color:var(--text-primary)]">
                                {notification.title}
                              </p>
                              <p className="mt-1 break-words text-sm leading-5 text-[color:var(--text-secondary)]">
                                {notification.message}
                              </p>
                              <p className="mt-2 text-xs text-[color:var(--text-muted)]">
                                {new Date(notification.created_at).toLocaleString('ru-RU', {
                                  day: '2-digit',
                                  month: '2-digit',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </p>
                            </div>

                            {!notification.is_read && (
                              <button
                                type="button"
                                onClick={() => markAsRead(notification.id)}
                                className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-[12px] text-[color:var(--text-secondary)] transition hover:bg-[color:var(--bg-surface)] hover:text-[color:var(--text-primary)]"
                                title="Отметить как прочитанное"
                              >
                                <Check className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
