import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { Icon } from '../icons';
import { useTexts } from '../texts';

export type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children: ReactNode; external?: boolean; unavailable?: boolean };

export function Link({ href, children, external = false, unavailable = false, className = '', ...rest }: LinkProps) {
  const t = useTexts();
  if (unavailable) return <span className={`text-muted line-through ${className}`}>{children} <span className="inline-block no-underline">({t.unavailable.toLowerCase()})</span></span>;
  return (
    <a {...rest} href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className={`font-semibold text-text underline decoration-accent decoration-2 underline-offset-4 hover:decoration-4 ${className}`}>
      {children}
      {external && <><Icon name="external" className="ml-1 inline size-4 align-[-2px]" /><span className="sr-only"> {t.external}</span></>}
    </a>
  );
}
