import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

type Variant = 'primary' | 'secondary' | 'success' | 'danger' | 'gradient';
type Size = 'sm' | 'md';

export interface EnhancedButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  variant?: Variant;
  size?: Size;
  icon?: LucideIcon;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  children?: ReactNode;
  type?: 'button' | 'submit' | 'reset';
}

const variantClasses: Record<Variant, string> = {
  primary:
    'border-transparent bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-500/20',
  secondary:
    'border-[color:var(--border-strong)] bg-[color:var(--bg-elevated)] text-[color:var(--text-primary)] hover:bg-[color:var(--bg-muted)]',
  success:
    'border-transparent bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm shadow-emerald-500/20',
  danger:
    'border-transparent bg-rose-600 text-white hover:bg-rose-700 shadow-sm shadow-rose-500/20',
  gradient:
    'border-transparent bg-gradient-to-r from-sky-600 to-blue-700 text-white hover:from-sky-700 hover:to-blue-800 shadow-sm shadow-blue-500/20',
};

const sizeClasses: Record<Size, string> = {
  sm: 'gap-1.5 px-3 py-2 text-sm',
  md: 'gap-2 px-4 py-2.5 text-sm',
};

export function EnhancedButton({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconPosition = 'left',
  fullWidth,
  className = '',
  children,
  disabled,
  type = 'button',
  ...props
}: EnhancedButtonProps) {
  const base =
    'inline-flex items-center justify-center rounded-[14px] border font-medium transition-all duration-200 disabled:pointer-events-none disabled:opacity-50';

  return (
    <button
      type={type}
      disabled={disabled}
      className={`${base} ${variantClasses[variant]} ${sizeClasses[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {Icon && iconPosition === 'left' && <Icon className="h-4 w-4 shrink-0" aria-hidden />}
      {children}
      {Icon && iconPosition === 'right' && <Icon className="h-4 w-4 shrink-0" aria-hidden />}
    </button>
  );
}
