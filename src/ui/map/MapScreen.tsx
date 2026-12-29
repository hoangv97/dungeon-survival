import { useEffect, useRef, useState } from 'preact/hooks';
import { neighbor } from '../../engine/grid.ts';
import type { SeenMap, SeenState } from '../../engine/map/seenState.ts';
import { currentBoss } from '../../engine/lookup.ts';
import { actIsOver } from '../../engine/run/settle.ts';
import type { CellKey, Dir, GameEvent } from '../../engine/types.ts';
import { useEngine, useGame, useText } from '../game.tsx';
import { Hint } from '../hints/Hint.tsx';
import { useHint } from '../hints/useHint.ts';
import { dialogIsOpen } from '../kit/Dialog.tsx';
import { RunMenu } from '../screens/RunMenu.tsx';
import { Bag } from './Bag.tsx';
import { HerePanel } from './HerePanel.tsx';
import { LootPanel } from './LootPanel.tsx';
import { boxAround, MapWindow } from './MapPicture.tsx';
import type { Place } from './MapPicture.tsx';
import { newsOf } from './news.ts';
import { Notices } from './Notices.tsx';
import { PlacePanel } from './PlacePanel.tsx';
import { cardsAt, wayTo } from './places.ts';
import { Spots } from './Spots.tsx';
import { TopBar } from './TopBar.tsx';
import './screen.css';

const ARROWS: Record<string, Dir> = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 };
const MIDDLE: Place = [0, 0];
const ZOOM = { least: 0.45, most: 1.5, step: 1.2 };
/** Milliseconds after building in which presses do nothing. So a double-click on "Build" does not also go in. */
const QUIET = 400;
/** Warn from here on. */
const LOW_ENERGY = 3;

/** The place looked at, and the card chosen there. Forgotten when the hero moves. */
interface Look { from: CellKey; cell: CellKey; card: number | null; byKey: boolean }

/** The most important warning, or null. */
function useWarning(state: SeenState): string | null {
  const { map } = useText();
  const { cfg } = useGame();
  if (actIsOver(state)) return null;
  if (state.energy < cfg.run.energy.enter) return map.noEnergy;
  if (state.countdown <= 0) return map.bossNear;
  if (state.countdown === 1) return map.bossSoon;
  return state.energy <= LOW_ENERGY ? map.lowEnergy(state.energy) : null;
}

/** With the chosen card built, to see how it fits. */
function withCard(map: SeenMap, { cell, card }: Look): SeenMap {
  const way = wayTo(map, cell);
  const chosen = card !== null && way?.kind === 'door' ? cardsAt(map, way.dir)?.cards[card] : undefined;
  if (!chosen) return map;
  return { ...map, rooms: { ...map.rooms, [cell]: { ...chosen, entered: false, safe: true, used: false, enemies: [] } } };
}

export function MapScreen({ state, events, onLeave }: { state: SeenState; events: GameEvent[]; onLeave: () => void }) {
  const t = useText();
  const { cfg } = useGame();
  const { send } = useEngine();
  const { map } = state;
  const [look, setLook] = useState<Look | null>(null);
  const [open, setOpen] = useState<'bag' | 'menu' | null>(null);
  const [zoom, setZoom] = useState<{ size: number; around: Place }>({ size: 1, around: MIDDLE });
  const [centered, setCentered] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const builtAt = useRef(-Infinity);
  const justBuilt = () => performance.now() - builtAt.current < QUIET;
  const warning = useWarning(state);
  const hint = useHint(state);

  const busy = state.phase === 'loot' || actIsOver(state);
  const here = { from: map.player, cell: map.player, card: null, byKey: false };
  const looked: Look = look && look.from === map.player ? look : here;
  const { cell } = looked;
  const doorHere = busy ? null : wayTo(map, cell);
  const cards = doorHere?.kind === 'door' ? cardsAt(map, doorHere.dir)?.cards : undefined;
  // The boss room is the only card then, so nothing has to be chosen.
  const looking: Look = cards?.[0]!.room === 'bossRoom' ? { ...looked, card: 0 } : looked;
  const bossDue = state.countdown <= 0 && !actIsOver(state);
  const changeZoom = (times: number, around = MIDDLE) => setZoom(({ size }) => ({ size: Math.min(ZOOM.most, Math.max(ZOOM.least, size * times)), around }));
  useEffect(() => setNotice(null), [events]);

  const enter = () => { send({ type: 'enterRoom', cell }); };
  /** The hero stays, and the new room is not chosen: going in is a decision of its own. */
  const build = () => {
    const way = wayTo(map, cell);
    if (way?.kind !== 'door' || looking.card === null) return;
    if (send({ type: 'placeRoom', dir: way.dir, card: looking.card }) !== null) return;
    builtAt.current = performance.now();
    setLook(null);
  };
  /** The first press looks, the second one does it. A closed door opens at the first, because that costs nothing. */
  const press = (pressed: CellKey) => {
    if (justBuilt()) return;
    if (pressed !== cell) setLook({ from: map.player, cell: pressed, card: null, byKey: false });
    if (busy) return;
    const way = wayTo(map, pressed);
    if (way?.kind === 'door' && !cardsAt(map, way.dir)) send({ type: 'openDoor', dir: way.dir });
    else if (pressed === cell && way?.kind === 'door') build();
    else if (pressed === cell && way) enter();
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (dialogIsOpen() || event.ctrlKey || event.metaKey || event.altKey || target?.tagName === 'INPUT' || target?.tagName === 'SELECT') return;
      const dir = ARROWS[event.key];
      if (dir !== undefined) {
        event.preventDefault();
        // From the newest place, because keys can be faster than the picture.
        setLook((now) => ({ from: map.player, cell: neighbor(now?.from === map.player ? now.cell : map.player, dir), card: null, byKey: true }));
      } else if (event.key === 'Escape') setLook(null);
      else if (event.key === '+' || event.key === '=') changeZoom(ZOOM.step);
      else if (event.key === '-') changeZoom(1 / ZOOM.step);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [map]);

  const placed = events.find((event) => event.type === 'roomPlaced');
  const taken = events.find((event) => event.type === 'tileTaken');
  const moved = events.find((event) => event.type === 'moved');
  const news = newsOf(events, t, cfg, currentBoss(state));
  const preview = looking.card === null ? undefined : cell;
  return (
    <main class="run">
      <TopBar state={state} onBag={() => setOpen('bag')} onMenu={() => setOpen('menu')} />
      <div class="map-area">
        <MapWindow map={withCard(map, looking)} preview={preview} looked={cell} walked={moved?.way} way={doorHere?.kind === 'room' ? doorHere.way : undefined} hero={state.hero} built={placed?.cell} taken={taken} opening={cards && doorHere?.kind === 'door' ? doorHere.dir : undefined} bossDue={bossDue} box={boxAround(map)} label={t.map.title} zoom={zoom.size} around={zoom.around} onZoom={changeZoom} centered={centered}>
          <Spots map={map} looked={cell} byKey={looking.byKey} bare={preview !== undefined} onPress={press} />
        </MapWindow>
        <div class="map-messages">
          {warning && <p class="warn" role="alert">{warning}</p>}
          {hint.id && <Hint id={hint.id} onClose={hint.close} />}
        </div>
        <Notices events={events} lines={notice ? [notice] : news} warning={warning} stays={!!notice} />
        <div class="map-zoom">
          <button type="button" class="button" aria-label={t.map.zoomIn} title={t.map.zoomIn} onClick={() => changeZoom(ZOOM.step)}>+</button>
          <button type="button" class="button" aria-label={t.map.zoomOut} title={t.map.zoomOut} onClick={() => changeZoom(1 / ZOOM.step)}>−</button>
          <button type="button" class="button" aria-label={t.map.center} title={t.map.center} onClick={() => { setLook(null); setCentered(centered + 1); }}>◎</button>
        </div>
      </div>
      <div class="side" key={busy ? 'busy' : cell} onClickCapture={(event) => { if (justBuilt()) event.stopPropagation(); }}>
        {state.phase === 'loot' ? <LootPanel key={JSON.stringify([state.offer, state.replacing])} state={state} />
          : cell === map.player || actIsOver(state) ? <HerePanel state={state} />
            : <PlacePanel state={state} cell={cell} card={looking.card} onCard={(card) => setLook({ ...looking, card: looking.card === card ? null : card, byKey: false })} onEnter={enter} onBuild={build} onClose={() => setLook(null)} />}
        <p class="note keys">{t.map.help}</p>
      </div>
      {open === 'bag' && <Bag state={state} onClose={() => setOpen(null)} onChalk={() => { setOpen(null); setNotice(t.map.chalkHow); }} />}
      {open === 'menu' && <RunMenu onClose={() => setOpen(null)} onLeave={onLeave} />}
    </main>
  );
}
