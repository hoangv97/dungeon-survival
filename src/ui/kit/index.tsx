import type { ComponentChildren } from 'preact';

interface ButtonProps {
  children: ComponentChildren;
  onClick: () => void;
  main?: boolean;
  /** Why it cannot be used now. It stays reachable by keyboard, so everyone can learn the reason. */
  reason?: string | null;
  label?: string;
}
export function Button({ children, onClick, main, reason, label }: ButtonProps) {
  return (
    <button
      type="button" class={main ? 'button main' : 'button'} aria-label={label} aria-disabled={reason ? 'true' : undefined}
      onClick={() => { if (!reason) onClick(); }}
    >
      <span>{children}</span>
      {reason && <small>{reason}</small>}
    </button>
  );
}

export function Panel({ title, children, onClose, closeLabel }: { title: string; children: ComponentChildren; onClose?: () => void; closeLabel?: string }) {
  return (
    <section class="panel" aria-label={title}>
      <header>
        <h2>{title}</h2>
        {onClose && <button type="button" class="button" aria-label={closeLabel} onClick={onClose}>✕</button>}
      </header>
      {children}
    </section>
  );
}

export function Card({ picture, name, note, chosen, onClick }: { picture?: ComponentChildren; name: string; note?: ComponentChildren; chosen?: boolean; onClick?: () => void }) {
  const inside = (
    <>
      {picture}
      <strong>{name}</strong>
      {note && <span class="note">{note}</span>}
    </>
  );
  return onClick
    ? <button type="button" class="card" aria-pressed={chosen} onClick={onClick}>{inside}</button>
    : <div class="card">{inside}</div>;
}

/** A resource with its name, such as "HP 32 / 60". */
export function Counter({ name, value, max, color }: { name: string; value: number; max?: number; color?: string }) {
  return (
    <span class="counter" style={color ? { color: `var(--${color})` } : undefined}>
      {name} <strong>{value}{max !== undefined && <small> / {max}</small>}</strong>
    </span>
  );
}
