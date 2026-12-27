import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from '../icons';
import { useTexts } from '../texts';
import { controlClass, FieldError } from './Field';
import { IconButton } from './IconButton';

export type SearchProps = { label: string; onSearch: (query: string) => void; debounce?: number; pending?: boolean; /** Number of results, announced after typing stops. */ results?: number; resultText?: (count: number) => string; error?: string };

export function Search({ label, onSearch, debounce = 250, pending = false, results, resultText = count => `Nájdené: ${count}`, error }: SearchProps) {
  const t = useTexts();
  const id = useId();
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const latest = useRef(onSearch);
  const first = useRef(true);
  latest.current = onSearch;
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const timer = window.setTimeout(() => latest.current(query), debounce);
    return () => window.clearTimeout(timer);
  }, [query, debounce]);
  return (
    <div role="search" className="grid min-w-0 content-start gap-1.5">
      <label htmlFor={id} className="text-[0.9375em] font-semibold">{label}</label>
      <div className="relative">
        <Icon name="search" className="pointer-events-none absolute left-3 top-3" />
        <input ref={input} id={id} type="search" autoComplete="off" value={query} aria-invalid={error ? true : undefined} aria-describedby={`${id}-status`} onChange={event => setQuery(event.target.value)} className={`${controlClass} px-11 [&::-webkit-search-cancel-button]:hidden`} />
        {query && <span className="absolute right-0 top-0"><IconButton icon="close" label={t.clear} onClick={() => { setQuery(''); input.current?.focus(); }} /></span>}
      </div>
      <div id={`${id}-status`} role="status" className="min-h-[1.5em] text-muted">
        {error ? <FieldError>{error}</FieldError> : pending ? t.searching : query && results !== undefined ? results === 0 ? t.noMatches : resultText(results) : ''}
      </div>
    </div>
  );
}
