const paths = {
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', refresh: 'M19 8a8 8 0 1 0 1 6M19.5 4v4.5H15', close: 'M6 6l12 12M18 6L6 18', check: 'M5 12.5l4.5 4.5L19 7.5', menu: 'M4 7h16M4 12h16M4 17h16',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16.2 16.2L20 20', left: 'M14.5 6L8.5 12l6 6', right: 'M9.5 6l6 6-6 6', external: 'M9 5H5v14h14v-4M13 5h6v6M19 5l-9 9',
  up: 'M7 14l5-5 5 5', down: 'M7 10l5 5 5-5', sort: 'M8 10l4-4 4 4M8 14l4 4 4-4', alert: 'M12 4l9 16H3zM12 10v4M12 17v.5', info: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 11v5M12 7.5V8',
  calendar: 'M5 6h14v14H5zM5 10h14M9 3.5V7M15 3.5V7', trash: 'M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7', box: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
} as const;
export type IconName = keyof typeof paths;

/** Own simple drawings, always decorative: the name belongs to the control. */
export function Icon({ name, className = '' }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path d={paths[name]} />
    </svg>
  );
}

export function Spinner() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true" className="spin shrink-0">
      <path d="M12 3a9 9 0 1 1-9 9" />
    </svg>
  );
}
