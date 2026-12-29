/** Small helpers for movements that CSS alone cannot do. All of them do nothing with "Less motion". */
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { RefObject } from 'preact';

/** Set by App.tsx from the settings and the device. */
export const lessMotion = (): boolean => document.documentElement.dataset.motion === 'less';

export const GLIDE = 380;
/** Calls "step" with a share from 0 to 1, fast at first and then slower. Gives a function that stops it. */
export function glide(step: (share: number) => void, lasts = GLIDE): () => void {
  let frame = 0;
  const start = performance.now();
  const next = () => {
    const share = Math.min(1, (performance.now() - start) / lasts);
    step(1 - (1 - share) ** 3);
    if (share < 1) frame = requestAnimationFrame(next);
  };
  frame = requestAnimationFrame(next);
  return () => cancelAnimationFrame(frame);
}

/** How much a number has just changed, or null while it never did. A new id for every change, to play an animation again. */
export function useChange(value: number): { amount: number; id: number } | null {
  const before = useRef(value);
  const [change, setChange] = useState<{ amount: number; id: number } | null>(null);
  useEffect(() => {
    const amount = value - before.current;
    before.current = value;
    if (amount !== 0) setChange((old) => ({ amount, id: (old?.id ?? 0) + 1 }));
  }, [value]);
  return change;
}

/** When the first ones of a row are gone and the others move up, they slide to their places. */
export function useSliding(row: RefObject<HTMLElement | null>, names: string[]) {
  const before = useRef(names);
  useLayoutEffect(() => {
    const old = before.current;
    before.current = names;
    const gone = old.findIndex((_, i) => i > 0 && old.slice(i).every((name, at) => names[at] === name));
    const places = [...row.current?.children ?? []] as HTMLElement[];
    if (gone < 1 || names.join() === old.join() || lessMotion()) return;
    const by = (places[gone]?.offsetLeft ?? 0) - (places[0]?.offsetLeft ?? 0);
    if (by > 0) for (const place of places) place.animate?.([{ transform: `translateX(${by}px)` }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
  }, [names.join()]);
}
