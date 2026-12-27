import { useState, type ReactNode } from 'react';
import { useTexts } from '../texts';
import { Drawer } from './Drawer';
import { IconButton } from './IconButton';
import { State, type StateProps } from './State';

export type NavItem = { href: string; label: string; current?: boolean };
export type AppShellProps = StateProps & { brand: ReactNode; nav: NavItem[]; actions?: ReactNode; layout?: 'top' | 'side'; children?: ReactNode; footer?: ReactNode };

function Items({ nav, column, onPick }: { nav: NavItem[]; column: boolean; onPick?: () => void }) {
  return (
    <ul className={column ? 'grid gap-1' : 'flex gap-1'}>
      {nav.map(item => (
        <li key={item.href}>
          <a href={item.href} aria-current={item.current ? 'page' : undefined} onClick={onPick} className={`flex min-h-[44px] items-center whitespace-nowrap px-3 font-semibold ${column ? 'border-l-4' : 'border-b-4'} ${item.current ? 'border-accent' : 'border-transparent hover:border-muted'}`}>{item.label}</a>
        </li>
      ))}
    </ul>
  );
}

/** The header is part of the page flow, so it can never cover the heading. */
export function AppShell({ brand, nav, actions, layout = 'top', children, footer, ...state }: AppShellProps) {
  const t = useTexts();
  const [open, setOpen] = useState(false);
  const side = layout === 'side';
  return (
    <div className={side ? 'lg:grid lg:min-h-dvh lg:grid-cols-[14rem_minmax(0,1fr)]' : ''}>
      <a href="#obsah" className="absolute left-3 top-3 z-40 inline-flex min-h-[44px] items-center rounded-field bg-text px-4 font-semibold text-bg not-focus:sr-only">{t.skip}</a>
      <header className={`border-border bg-surface ${side ? 'border-b lg:border-b-0 lg:border-r' : 'border-b'}`}>
        <div className={`mx-auto flex max-w-[1200px] items-center gap-3 px-4 py-2 ${side ? 'lg:sticky lg:top-0 lg:grid lg:justify-items-stretch lg:px-3 lg:py-5' : ''}`}>
          <div className="mr-auto min-w-0 font-heading text-[1.125em] font-semibold">{brand}</div>
          <nav aria-label={t.mainMenu} className="hidden lg:block"><Items nav={nav} column={side} /></nav>
          {actions}
          <span className="lg:hidden"><IconButton icon="menu" label={t.menu} aria-haspopup="dialog" onClick={() => setOpen(true)} /></span>
        </div>
      </header>
      <Drawer open={open} side="right" title={t.menu} onClose={() => setOpen(false)}><nav aria-label={t.mainMenu}><Items nav={nav} column onPick={() => setOpen(false)} /></nav></Drawer>
      <div className="min-w-0">
        <main id="obsah" tabIndex={-1} className="mx-auto w-full max-w-[1200px] px-4 py-8 focus:outline-none"><State lines={6} {...state}>{children}</State></main>
        {footer && <footer className="mx-auto w-full max-w-[1200px] px-4 text-muted"><div className="border-t border-border py-6">{footer}</div></footer>}
      </div>
    </div>
  );
}
