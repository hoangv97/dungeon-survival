import { useEffect } from 'preact/hooks';
import { currentBoss } from '../../engine/lookup.ts';
import type { SeenState } from '../../engine/map/seenState.ts';
import { bossElement, colorOf, fighterName } from '../describe.ts';
import { useGame, useText } from '../game.tsx';
import { useStyle } from '../styles/index.tsx';
import './combat.css';

/** Long enough to read the name and to hear the bell. */
const TIME = 2600;

/** The boss comes. The fight waits until this is over, or until any press. */
export function Arrival({ state, stuck, onDone }: { state: SeenState; stuck: boolean; onDone: () => void }) {
  const t = useText();
  const { cfg } = useGame();
  const { BossPicture } = useStyle();
  const boss = currentBoss(state);
  useEffect(() => {
    const timer = setTimeout(onDone, TIME);
    return () => clearTimeout(timer);
  }, []);
  return (
    <main class="arrival">
      <button type="button" ref={(button) => button?.focus()} onClick={onDone}>
        <span role="status">{t.combat.arrives}</span>
        <BossPicture boss={boss} share={1} size={280} tint={colorOf(bossElement(cfg, boss))} />
        <span class="window">
          <strong>{fighterName(t, boss)}</strong>
          {stuck && <span>{t.combat.arrivesStronger(cfg.run.stuckBossStronger)}</span>}
          <small class="note">{t.combat.skip}</small>
        </span>
      </button>
    </main>
  );
}
