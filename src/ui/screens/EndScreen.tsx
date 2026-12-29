import type { SeenState } from '../../engine/map/seenState.ts';
import { lastAct } from '../../engine/lookup.ts';
import { newEntries } from '../../store/compendium.ts';
import { bossElement, colorOf, fighterName } from '../describe.ts';
import { Drawing } from '../drawings/index.tsx';
import { useEngine, useGame, useText } from '../game.tsx';
import { Button } from '../kit/index.tsx';
import { useStyle } from '../styles/index.tsx';
import './screens.css';

/** The end of a run, won or lost. */
export function EndScreen({ state, onNewRun, onStart }: { state: SeenState; onNewRun: () => void; onStart: () => void }) {
  const t = useText();
  const { cfg, compendium } = useGame();
  const { send } = useEngine();
  const { BossPicture } = useStyle();
  const { screens, common } = t;
  const won = state.phase === 'won';
  const { roomsEntered, fightsWon, bossesBeaten, defeatedBy } = state.stats;
  const facts: [string, string | number][] = [
    [common.act(state.act), common.difficulty[state.difficulty]], [screens.roomsEntered, roomsEntered], [screens.fightsWon, fightsWon],
    [screens.bossesBeaten, bossesBeaten.map((id) => fighterName(t, id)).join(', ') || screens.none], [screens.newEntries, newEntries(compendium)],
  ];
  return (
    <main class={`start end ${state.phase}`}>
      <h1>{won ? screens.won : screens.lost}</h1>
      <div class="end-picture">
        {won ? <Drawing id={state.hero} size={180} tint="var(--text)" />
          : defeatedBy && (defeatedBy in cfg.bosses
            ? <BossPicture boss={defeatedBy as (typeof bossesBeaten)[number]} share={1} size={200} tint={colorOf(bossElement(cfg, defeatedBy as (typeof bossesBeaten)[number]))} />
            : <Drawing id={defeatedBy} size={180} />)}
      </div>
      {!won && defeatedBy && <p><strong>{screens.lostTo(fighterName(t, defeatedBy))}</strong></p>}
      {!won && bossesBeaten.length >= lastAct(cfg) && <p>{screens.lostAfterWin(bossesBeaten.length)}</p>}
      <p>{won ? screens.wonNote : screens.lostNote}</p>
      <dl>{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
      {won && <Button main onClick={() => send({ type: 'keepExploring' })}>{screens.keepExploring}<small>{screens.keepExploringNote}</small></Button>}
      <Button main onClick={onNewRun}>{screens.newRun}</Button>
      <Button onClick={onStart}>{screens.toStart}</Button>
    </main>
  );
}
