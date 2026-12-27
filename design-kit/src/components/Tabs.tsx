import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { State, type StateProps } from './State';

export type TabItem = StateProps & { value: string; label: string; content?: ReactNode };
export type TabsProps = { label: string; items: TabItem[]; value: string; onChange: (value: string) => void };

export function Tabs({ label, items, value, onChange }: TabsProps) {
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const index = Math.max(0, items.findIndex(item => item.value === value));
  const current = items[index];

  function move(event: KeyboardEvent) {
    const target = { ArrowRight: (index + 1) % items.length, ArrowLeft: (index - 1 + items.length) % items.length, Home: 0, End: items.length - 1 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    onChange(items[target].value);
    list.current?.querySelectorAll<HTMLElement>('[role=tab]')[target].focus();
  }

  if (!current) return null;
  const { value: _value, label: _label, content, ...state } = current;
  return (
    <div className="grid min-w-0 gap-4">
      <div ref={list} role="tablist" aria-label={label} onKeyDown={move} className="flex max-w-full gap-1 overflow-x-auto border-b border-border p-1">
        {items.map((item, position) => (
          <button key={item.value} type="button" role="tab" id={`${id}-tab-${position}`} aria-selected={position === index} aria-controls={`${id}-panel`} tabIndex={position === index ? 0 : -1} onClick={() => onChange(item.value)}
            className={`min-h-[44px] min-w-[44px] shrink-0 border-b-4 px-3 font-semibold ${position === index ? 'border-accent text-text' : 'border-transparent text-muted hover:text-text'}`}>{item.label}</button>
        ))}
      </div>
      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${index}`} tabIndex={0} className="min-w-0"><State {...state}>{content}</State></div>
    </div>
  );
}
