import { useRef, type ComponentPropsWithoutRef, type KeyboardEvent } from 'react';

export interface TabsProps extends Omit<ComponentPropsWithoutRef<'div'>, 'onChange'> {
  items: readonly { id: string; label: string; panelId: string; disabled?: boolean }[];
  selected: string;
  onChange: (id: string) => void;
  'aria-label': string;
}
export function Tabs({ items, selected, onChange, ...props }: TabsProps) {
  const ref = useRef<HTMLDivElement>(null);
  function navigate(event: KeyboardEvent<HTMLButtonElement>, id: string) {
    const available = items.filter(item => !item.disabled);
    const index = available.findIndex(item => item.id === id);
    const last = available.length - 1;
    const positions: Record<string, number> = {
      Home: 0, End: last, ArrowLeft: (index + last) % available.length,
      ArrowRight: (index + 1) % available.length,
    };
    if (!(event.key in positions)) return;
    event.preventDefault();
    const next = available[positions[event.key]];
    ref.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')[positions[event.key]]?.focus();
    onChange(next.id);
  }
  return <div {...props} ref={ref} role="tablist">{items.map(item =>
    <button key={item.id} id={`${item.panelId}-tab`} type="button" role="tab" aria-controls={item.panelId}
      disabled={item.disabled} aria-selected={selected === item.id} tabIndex={selected === item.id ? 0 : -1}
      className="ui-control" onClick={() => onChange(item.id)} onKeyDown={event => navigate(event, item.id)}>{item.label}</button>
  )}</div>;
}
