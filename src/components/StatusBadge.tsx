const LABELS: Record<string, string> = {
  pending: 'Ожидает',
  in_progress: 'В работе',
  completed: 'Завершено',
  cancelled: 'Отменено',
  low: 'Низкий',
  normal: 'Обычный',
  high: 'Высокий',
  urgent: 'Срочный',
  on_track: 'В срок',
  at_risk: 'Под риском',
  overdue: 'Просрочено',
};

const STYLES: Record<string, string> = {
  pending: 'ui-status ui-status-warning',
  in_progress: 'ui-status ui-status-info',
  completed: 'ui-status ui-status-success',
  cancelled: 'ui-status ui-status-muted',
  low: 'ui-status ui-status-muted',
  normal: 'ui-status ui-status-info',
  high: 'ui-status ui-status-warning',
  urgent: 'ui-status ui-status-danger',
  on_track: 'ui-status ui-status-success',
  at_risk: 'ui-status ui-status-warning',
  overdue: 'ui-status ui-status-danger',
};

interface StatusBadgeProps {
  status: string;
  variant?: 'default' | 'info';
}

export function StatusBadge({ status, variant = 'default' }: StatusBadgeProps) {
  if (variant === 'info') {
    return <span className="ui-status ui-status-info">{status}</span>;
  }

  const label = LABELS[status] ?? status;
  const style = STYLES[status] ?? 'ui-status ui-status-muted';

  return <span className={style}>{label}</span>;
}
