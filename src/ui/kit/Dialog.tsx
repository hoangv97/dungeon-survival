import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { useText } from '../game.tsx';
import { lessMotion } from '../motion.ts';

/** How many are open. Keys of the page behind them must do nothing then. */
let open = 0;
export const dialogIsOpen = () => open > 0;

/** The window is gone at once, so nothing waits for it. Only a copy of it fades. */
function fade(dialog: HTMLDialogElement | null) {
  const copy = lessMotion() ? undefined : dialog?.cloneNode?.(true) as HTMLDialogElement | undefined;
  if (!copy) return;
  copy.classList.add('leaving');
  copy.inert = true;
  copy.setAttribute('aria-hidden', 'true');
  document.querySelector('.page')?.append(copy);
  copy.scrollTop = dialog!.scrollTop;
  setTimeout(() => copy.remove(), 150);
}

/** A window over everything. Escape closes it, and the keyboard stays inside. A "tall" one always has the same height, whatever is in it. */
export function Dialog({ title, children, onClose, wide, tall }: { title: string; children: ComponentChildren; onClose: () => void; wide?: boolean; tall?: boolean }) {
  const { common } = useText();
  const element = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = element.current;
    return () => fade(dialog);
  }, []);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    open += 1;
    element.current?.showModal?.();
    return () => {
      open -= 1;
      before?.focus?.({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={element} class={`dialog${wide ? ' wide' : ''}${tall ? ' tall' : ''}`} aria-label={title}
      onCancel={(event) => { event.preventDefault(); event.stopPropagation(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div class="panel">
        <header>
          <h2>{title}</h2>
          <button type="button" class="button close" aria-label={common.close} onClick={onClose}>✕</button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

/** Asks before something that cannot be undone. */
export function Ask({ title, note, yes, onYes, onNo }: { title: string; note: string; yes: string; onYes: () => void; onNo: () => void }) {
  const { common } = useText();
  return (
    <Dialog title={title} onClose={onNo}>
      <p>{note}</p>
      <div class="row">
        <button type="button" class="button" onClick={onNo}>{common.cancel}</button>
        <button type="button" class="button main" onClick={onYes}>{yes}</button>
      </div>
    </Dialog>
  );
}
