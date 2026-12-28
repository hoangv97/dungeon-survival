import type { ComponentChildren } from 'preact';
import { useRef } from 'preact/hooks';

interface Props<Id extends string> {
  tabs: readonly { id: Id; name: string; note?: string }[];
  open: Id;
  onOpen: (id: Id) => void;
  /** What the open tab shows. */
  children: ComponentChildren;
}

/** A row of tabs with one page below. The left and right arrow keys go from tab to tab. */
export function Tabs<Id extends string>({ tabs, open, onOpen, children }: Props<Id>) {
  const row = useRef<HTMLDivElement>(null);
  const step = (event: KeyboardEvent) => {
    const by = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? tabs.length - 1 : 0;
    if (by === 0) return;
    event.preventDefault();
    const index = (tabs.findIndex(({ id }) => id === open) + by) % tabs.length;
    onOpen(tabs[index]!.id);
    (row.current?.children[index] as HTMLElement | undefined)?.focus();
  };
  return (
    <>
      <div class="tabs" role="tablist" ref={row} onKeyDown={step}>
        {tabs.map(({ id, name, note }) => (
          <button type="button" role="tab" class="button" key={id} aria-selected={open === id} tabIndex={open === id ? 0 : -1} onClick={() => onOpen(id)}>
            <span>{name}</span>{note && <small>{note}</small>}
          </button>
        ))}
      </div>
      <div class="tab-page" role="tabpanel" aria-label={tabs.find(({ id }) => id === open)!.name} key={open}>{children}</div>
    </>
  );
}
