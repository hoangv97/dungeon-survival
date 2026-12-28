import { useEffect, useRef, useState } from 'preact/hooks';
import type { SeenState } from '../../engine/map/seenState.ts';
import { useGame } from '../game.tsx';
import { hintFits, momentOf, nextHint } from './hints.ts';
import type { HintId } from './hints.ts';

/** The hint for now, or null. It stays until it is closed or does not fit any more. Then it never comes again. */
export function useHint(state: SeenState | null): { id: HintId | null; close: () => void } {
  const { store, settings, cfg } = useGame();
  const shown = useRef<HintId | null>(null);
  const [closedAt, setClosedAt] = useState('');
  const moment = state ? momentOf(state) : '';
  const seen = settings.hintsSeen;
  let id: HintId | null = null;
  if (state && settings.hints) {
    const now = shown.current;
    id = now && !seen.includes(now) && hintFits(now, state, cfg) ? now : closedAt === moment ? null : nextHint(state, cfg, seen);
  }
  shown.current = id;
  useEffect(() => {
    if (!id) return;
    return () => {
      const { hintsSeen } = store.get().settings;
      if (!hintsSeen.includes(id)) store.changeSettings({ hintsSeen: [...hintsSeen, id] });
    };
  }, [id]);
  return {
    id,
    close: () => {
      setClosedAt(moment);
      if (id) store.changeSettings({ hintsSeen: [...store.get().settings.hintsSeen, id] });
    },
  };
}
