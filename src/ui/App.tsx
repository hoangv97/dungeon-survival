import { useEffect, useRef, useState } from 'preact/hooks';
import { useSound } from '../audio/useSound.ts';
import type { SeenState } from '../engine/map/seenState.ts';
import type { GameEvent } from '../engine/types.ts';
import { CombatScreen } from './combat/CombatScreen.tsx';
import type { Ending } from './combat/CombatScreen.tsx';
import { languageOf, useGame, useText, wantsLessMotion } from './game.tsx';
import { Arrival } from './combat/Arrival.tsx';
import { MapScreen } from './map/MapScreen.tsx';
import { EndScreen } from './screens/EndScreen.tsx';
import { StartScreen } from './screens/StartScreen.tsx';

/** How long a fight stays on screen after it is over, so the last hit can be seen. */
const LAST_LOOK = 1300;
const NOTHING: GameEvent[] = [];

/** The fight that has just ended, for a moment. Its last picture is made from the state before. */
function useLastLook(state: SeenState | null, events: GameEvent[]): { state: SeenState; ending: Ending } | null {
  const before = useRef<SeenState | null>(null);
  const [seen, setSeen] = useState<SeenState | null>(null);
  if (state?.phase === 'fight') before.current = state;
  const last = before.current;
  const isOver = !!state && !!last && state.phase !== 'fight' && state.seed === last.seed && seen !== last;
  useEffect(() => {
    if (!isOver) return;
    const timer = setTimeout(() => setSeen(last), LAST_LOOK);
    return () => clearTimeout(timer);
  }, [isOver, last]);
  if (!isOver) return null;
  const ending: Ending = state.phase === 'lost' ? 'lost' : events.some(({ type }) => type === 'fled') ? 'fled' : 'won';
  const fight = { ...last.fight!, combo: null, enemies: last.fight!.enemies.map((enemy) => (ending === 'won' ? { ...enemy, hp: 0 } : enemy)) };
  return { ending, state: { ...last, hp: ending === 'lost' ? 0 : last.hp, fight } };
}

/** Chooses the screen for the current state. "playing" opens the run at once, for sample states. */
export function App({ playing: atOnce = false }: { playing?: boolean }) {
  const { state, settings, cannotSave, unreadable, store } = useGame();
  const { common } = useText();
  const [playing, setPlaying] = useState(atOnce);
  const [choosing, setChoosing] = useState(false);
  const [events, setEvents] = useState(NOTHING);
  /** The news of the boss that was already shown. */
  const [arrived, setArrived] = useState(NOTHING);
  const language = languageOf(settings);
  const lastLook = useLastLook(playing ? state : null, events);
  useSound(store, settings, playing ? lastLook?.state ?? state : null);
  useEffect(() => {
    document.title = common.gameName;
    document.documentElement.lang = language;
  }, [language]);
  useEffect(() => {
    const { dataset, style } = document.documentElement;
    dataset.motion = wantsLessMotion(settings) ? 'less' : 'full';
    style.fontSize = settings.largeText ? '120%' : '';
  }, [settings]);
  useEffect(() => store.onEvents((news) => { setEvents(news); }), [store]);

  const leave = () => { setPlaying(false); setEvents(NOTHING); };
  /** A finished run is of no use any more. */
  const finish = (again: boolean) => { store.deleteRun(); setChoosing(again); leave(); };
  const screen = () => {
    if (!playing || !state) return <StartScreen key={String(choosing)} first={choosing ? 'newRun' : null} onPlay={() => { setChoosing(false); setPlaying(true); }} />;
    const shown = lastLook?.state ?? state;
    const coming = !lastLook && state.phase === 'fight' && events !== arrived && events.find(({ type }) => type === 'bossComes');
    if (coming) return <Arrival state={state} stuck={(coming as Extract<GameEvent, { type: 'bossComes' }>).stuck} onDone={() => setArrived(events)} />;
    if (shown.phase === 'fight') {
      return <CombatScreen key={`${shown.act} ${shown.map.player} ${shown.stats.fightsWon} ${shown.stats.fled}`} state={shown} fight={shown.fight!} events={events} ending={lastLook?.ending ?? null} onLeave={leave} />;
    }
    if (state.phase === 'won' || state.phase === 'lost') return <EndScreen state={state} onNewRun={() => finish(true)} onStart={() => (state.phase === 'won' ? leave() : finish(false))} />;
    return <MapScreen state={state} events={events} onLeave={leave} />;
  };
  return (
    <>
      {cannotSave && <p class="notice" role="status">{common.notice.cannotSave}</p>}
      {unreadable && <p class="notice" role="status">{common.notice.unreadable}</p>}
      {screen()}
    </>
  );
}
