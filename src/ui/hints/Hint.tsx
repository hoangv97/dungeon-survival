import { say } from '../../../config/text/index.ts';
import { useGame, useText } from '../game.tsx';
import type { HintId } from './hints.ts';
import './hints.css';

/** "waiting": an attack waits until this is closed. */
export function Hint({ id, waiting, onClose }: { id: HintId; waiting?: boolean; onClose: () => void }) {
  const { hints } = useText();
  const { cfg } = useGame();
  return (
    <aside class="hint panel" aria-label={hints.title}>
      <p role="status">{say(hints.hint[id], cfg)}</p>
      <button type="button" class="button main" ref={waiting ? (button) => button?.focus() : undefined} onClick={onClose}>{hints.close}</button>
    </aside>
  );
}
