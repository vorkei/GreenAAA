import type { ButtonHTMLAttributes, Ref } from 'react';
import { Icon, Spinner, type IconName } from '../icons';

export type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label'> & {
  icon: IconName;
  /** The accessible name, also shown as a tooltip on hover and keyboard focus. */
  label: string;
  loading?: boolean;
  buttonRef?: Ref<HTMLButtonElement>;
};

export function IconButton({ icon, label, loading = false, type = 'button', className = '', onClick, buttonRef, ...rest }: IconButtonProps) {
  return (
    <span className="group relative inline-flex">
      <button
        {...rest}
        ref={buttonRef}
        type={type}
        aria-label={label}
        aria-busy={loading || undefined}
        aria-disabled={loading || undefined}
        onClick={event => loading ? event.preventDefault() : onClick?.(event)}
        className={`inline-flex size-[44px] items-center justify-center rounded-control border border-transparent text-text hover:border-muted disabled:text-muted disabled:opacity-60 ${className}`}
      >
        {loading ? <Spinner /> : <Icon name={icon} />}
      </button>
      <span aria-hidden="true" className="pointer-events-none absolute right-0 top-full z-20 mt-1 hidden whitespace-nowrap rounded-field bg-text px-2 py-1 text-[0.875rem] text-bg group-hover:block group-has-focus-visible:block">{label}</span>
    </span>
  );
}
