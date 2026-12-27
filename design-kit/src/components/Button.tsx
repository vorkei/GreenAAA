import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { Icon, Spinner, type IconName } from '../icons';
import { useTexts } from '../texts';

const variants = {
  primary: 'bg-accent text-on-accent border-transparent hover:brightness-110',
  secondary: 'bg-surface text-text border-muted hover:bg-bg',
  ghost: 'bg-transparent text-text border-transparent underline-offset-4 hover:underline',
  danger: 'bg-surface text-danger border-danger hover:bg-bg',
};

export type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  children: ReactNode;
  variant?: keyof typeof variants;
  size?: 'md' | 'lg';
  icon?: IconName;
  loading?: boolean;
  /** After a failure the same button offers another attempt. */
  failed?: boolean;
  buttonRef?: Ref<HTMLButtonElement>;
};

export function Button({ children, variant = 'primary', size = 'md', icon, loading = false, failed = false, type = 'button', className = '', onClick, buttonRef, ...rest }: ButtonProps) {
  const t = useTexts();
  return (
    <button
      {...rest}
      ref={buttonRef}
      type={type}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      onClick={event => loading ? event.preventDefault() : onClick?.(event)}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-control border font-semibold ${size === 'lg' ? 'px-7 py-3 text-[1.0625em]' : 'px-4 py-2'} disabled:border-dashed disabled:border-muted disabled:bg-transparent disabled:text-muted ${variants[variant]} ${className}`}
    >
      {loading ? <Spinner /> : icon && <Icon name={icon} />}
      <span>{failed && !loading ? t.retry : children}</span>
    </button>
  );
}
