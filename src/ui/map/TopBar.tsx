import { useState } from 'preact/hooks';
import type { SeenState } from '../../engine/map/seenState.ts';
import { currentBoss, entry, patternKey } from '../../engine/lookup.ts';
import { ambushAfter } from '../../engine/run/enterRoom.ts';
import type { BossId } from '../../engine/types.ts';
import { bossElement, colorOf, fighterName, fighterNote, matchOf } from '../describe.ts';
import { useGame, useText } from '../game.tsx';
import { Button } from '../kit/index.tsx';
import { Dialog } from '../kit/Dialog.tsx';
import { ElementSign, HitLine } from '../kit/Things.tsx';
import { useChange } from '../motion.ts';
import { useStyle } from '../styles/index.tsx';

/** The attacks of a boss that the player knows, as lines of hits. */
export function KnownAttacks({ id, known }: { id: BossId; known: string[] }) {
  const t = useText();
  const { cfg } = useGame();
  const all = Object.entries(entry(cfg.bosses, id).patterns);
  const learned = all.filter(([name]) => known.includes(patternKey(id, name)));
  return (
    <>
      <h3>{t.screens.attacks(learned.length, all.length)}</h3>
      {learned.length === 0 && <p class="note">{t.map.noneLearned}</p>}
      {learned.map(([name, { hits }]) => <HitLine key={name} hits={hits} />)}
    </>
  );
}

function BossDialog({ boss, state, onClose }: { boss: BossId; state: SeenState; onClose: () => void }) {
  const t = useText();
  const { cfg } = useGame();
  const { BossPicture } = useStyle();
  const element = bossElement(cfg, boss);
  const { bring, avoid } = matchOf(cfg, element);
  return (
    <Dialog title={fighterName(t, boss)} onClose={onClose}>
      <div class="boss-page">
        <BossPicture boss={boss} share={1} size={200} tint={colorOf(element)} />
        <div>
          <ElementSign element={element} size={28} />
          <p>{fighterNote(t, cfg, boss)}</p>
          <p>{t.map.bring(t.common.element[bring])}{avoid && <><br />{t.map.avoid(t.common.element[avoid])}</>}</p>
          <p class="note">{t.map.roomsLeft(state.countdown)}</p>
          <KnownAttacks id={boss} known={state.learned} />
        </div>
      </div>
    </Dialog>
  );
}

/** A number that shows for a moment how much it changed. */
function Stat({ name, value, max, color }: { name: string; value: number; max?: number; color: string }) {
  const change = useChange(value);
  return (
    <span class="stat" style={{ color: `var(--${color})` }}>
      <small>{name}</small>
      <strong key={change?.id} class={change ? 'pulse' : undefined}>{value}{max !== undefined && <small>/{max}</small>}</strong>
      {change && <i class="stat-change" key={`change ${change.id}`} aria-hidden="true">{change.amount > 0 ? '+' : '−'}{Math.abs(change.amount)}</i>}
    </span>
  );
}

/** Always visible on the map: resources, the countdown, ambush marks and the boss. */
export function TopBar({ state, onBag, onMenu }: { state: SeenState; onBag: () => void; onMenu: () => void }) {
  const t = useText();
  const { cfg } = useGame();
  const { Countdown } = useStyle();
  const [showBoss, setShowBoss] = useState(false);
  const closer = useChange(state.countdown);
  const boss = currentBoss(state);
  const element = bossElement(cfg, boss);
  const after = ambushAfter(state, cfg);
  const marks = Math.min(after, state.ambushMarks);
  const { resource } = t.common;
  return (
    <header class="top-bar">
      <div class="stats">
        <Stat name={resource.hp} value={state.hp} max={state.maxHp} color="hp" />
        <Stat name={resource.mp} value={state.mp} max={cfg.run.mp.max} color="mp" />
        <Stat name={resource.energy} value={state.energy} max={cfg.run.energy.max} color="energy" />
        <Stat name={resource.gold} value={state.gold} color="gold" />
      </div>
      <button type="button" class="button boss-button" onClick={() => setShowBoss(true)}>
        <Countdown left={state.countdown} total={Math.max(cfg.run.countdown[state.act - 1]!, state.countdown)} size={44} />
        <strong key={closer?.id} class={`countdown-left${closer ? state.countdown <= 1 ? ' pulse near' : ' pulse' : ''}`} role="img" aria-label={t.map.roomsLeft(state.countdown)}>{state.countdown}</strong>
        <span>
          <span class="boss-name">{fighterName(t, boss)} <ElementSign element={element} size={20} name={false} /></span>
          <small>{t.map.bring(t.common.element[matchOf(cfg, element).bring])}</small>
        </span>
      </button>
      <span class="ambush-marks" role="img" aria-label={t.map.ambush(marks, after)} title={`${t.map.ambush(marks, after)}. ${t.map.ambushNote(after)}`}>
        {Array.from({ length: after }, (_, i) => <i key={i} class={i < marks ? 'on' : undefined} />)}
      </span>
      <div class="top-acts">
        <Button onClick={onBag}>{t.map.bag}</Button>
        <Button onClick={onMenu}>{t.common.menu}</Button>
      </div>
      {showBoss && <BossDialog boss={boss} state={state} onClose={() => setShowBoss(false)} />}
    </header>
  );
}
