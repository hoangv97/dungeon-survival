import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import { living } from '../../engine/combat/clock.ts';
import { FADED } from '../../engine/combat/rules/bosses.ts';
import type { SeenState } from '../../engine/map/seenState.ts';
import type { Fight, GameEvent } from '../../engine/types.ts';
import { colorOf } from '../describe.ts';
import { Drawing } from '../drawings/index.tsx';
import { Paused, useGame, useText } from '../game.tsx';
import { Hint } from '../hints/Hint.tsx';
import { useHint } from '../hints/useHint.ts';
import { Button } from '../kit/index.tsx';
import { dialogIsOpen } from '../kit/Dialog.tsx';
import { GroundSign } from '../map/Areas.tsx';
import { groundName } from '../map/places.ts';
import { RunMenu } from '../screens/RunMenu.tsx';
import { Actions } from './Actions.tsx';
import { Defence } from './Defence.tsx';
import { EnemyFigure, EnemyRow, HeroFigure, HeroStatus, Order } from './Fighters.tsx';
import type { HeroMove, Shown } from './Fighters.tsx';
import { Verdict } from './Ring.tsx';
import type { Shown as Answered } from './Ring.tsx';
import { linesOf, namesOf, popsOf } from './feed.ts';
import type { HeroAct } from './feed.ts';
import { Focus } from './Focus.tsx';
import './combat.css';

const LINES = 2;
const STRIPES = 6;
/** Longer than the numbers fly. */
const POP_TIME = 1250;
/** How long the worth of an answer stays. */
const VERDICT_TIME = 900;

export type Ending = 'won' | 'lost' | 'fled';

const MOVES: Record<HeroAct, HeroMove['kind']> = { attack: 'run', reap: 'run', counter: 'run', skill: 'cast', technique: 'cast', shoot: 'shoot', finale: 'finale' };
/** What the hero visibly does in these events, or null. */
function moveIn(events: GameEvent[]): Omit<HeroMove, 'id'> | null {
  if (events.some((event) => event.type === 'hitAnswered' && event.damage > 0)) return { kind: 'hurt' };
  const answered = events.find((event) => event.type === 'hitAnswered');
  if (answered && answered.result !== 'miss' && (answered.answer === 'dodge' || answered.answer === 'parry')) return { kind: answered.answer };
  const acted = events.find((event) => event.type === 'heroActed');
  return acted ? { kind: MOVES[acted.action], element: acted.element } : null;
}

/** Collects what happens, as lines, flying numbers and movements. Reads every event, also when several actions come at once. */
function useFeed(fight: Fight, first: GameEvent[]) {
  const t = useText();
  const { store } = useGame();
  const count = useRef(0);
  const [lines, setLines] = useState(() => linesOf(first, t, namesOf(t, fight.enemies)).slice(-LINES).map((text) => ({ text, id: count.current++ })));
  const [pops, setPops] = useState<Shown[]>([]);
  const [move, setMove] = useState<HeroMove | null>(null);
  const latest = useRef({ t, fight });
  latest.current = { t, fight };
  useEffect(() => {
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const stop = store.onEvents((events) => {
      const { t: words, fight: before } = latest.current;
      const news = linesOf(events, words, namesOf(words, (store.get().state?.fight ?? before).enemies)).map((text) => ({ text, id: count.current++ }));
      if (news.length > 0) setLines((old) => [...old, ...news].slice(-LINES));
      const next = moveIn(events);
      if (next) setMove({ ...next, id: count.current++ });
      const fresh = popsOf(events, words).map((pop) => ({ ...pop, id: count.current++ }));
      if (fresh.length === 0) return;
      setPops((old) => [...old, ...fresh]);
      const ids = new Set(fresh.map(({ id }) => id));
      const timer = setTimeout(() => { timers.delete(timer); setPops((old) => old.filter(({ id }) => !ids.has(id))); }, POP_TIME);
      timers.add(timer);
    });
    return () => { stop(); timers.forEach(clearTimeout); };
  }, [store]);
  return { lines, pops, move };
}

interface Props {
  state: SeenState;
  fight: Fight;
  /** Of the last action, such as the one that began the fight. */
  events: GameEvent[];
  /** The fight is over. It is shown a moment longer, so the last hit can be seen. */
  ending: Ending | null;
  onLeave: () => void;
}

/** A fight as in old role-playing games: the hero on the left, enemies on the right, and windows below. */
export function CombatScreen({ state, fight, events, ending, onLeave }: Props) {
  const t = useText();
  const [target, setTarget] = useState(0);
  const [menu, setMenu] = useState(false);
  const covered = useContext(Paused);
  const field = useRef<HTMLDivElement>(null);
  const [verdict, setVerdict] = useState<Answered | null>(null);
  const { lines, pops, move } = useFeed(fight, events);
  const hint = useHint(ending ? null : state);
  const nameOf = namesOf(t, fight.enemies);
  const alive = living(fight);
  const aim = alive.find(({ key }) => key === target) ?? alive[0]!;
  const { combo, ground } = fight;
  const attacker = combo && fight.enemies.find(({ key }) => key === combo.by);
  const known = !!combo && state.learned.includes(combo.pattern);
  const comboId = combo && `${fight.round} ${fight.clock} ${combo.by}`;
  const { room } = state.map.rooms[state.map.player]!;

  useEffect(() => {
    if (!verdict) return;
    const timer = setTimeout(() => setVerdict(null), VERDICT_TIME);
    return () => clearTimeout(timer);
  }, [verdict]);
  const timed = !!combo && fight.defence !== 'noTiming';

  useEffect(() => {
    if (combo || ending) return;
    const onKey = (event: KeyboardEvent) => {
      const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? alive.length - 1 : 0;
      if (step === 0 || dialogIsOpen() || (event.target as HTMLElement | null)?.tagName === 'INPUT') return;
      event.preventDefault();
      setTarget(alive[(alive.indexOf(aim) + step) % alive.length]!.key);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <main class={`combat${ending ? ' over' : ''}${combo ? ' defending' : ''}${timed ? ' timed' : ''}`}>
      <h1 class="only-spoken">{t.combat.title}</h1>
      <header class="combat-top">
        <Order fight={fight} hero={state.hero} nameOf={nameOf} />
        <span class="note">{t.combat.round(fight.round)}</span>
        {ground && <span class="fight-ground" role="img" aria-label={groundName(t, ground)} title={groundName(t, ground)}><svg width="30" height="30" viewBox="26 -58 32 32" aria-hidden="true"><GroundSign ground={ground} /></svg></span>}
        <Button onClick={() => setMenu(true)}>{t.common.menu}</Button>
      </header>
      <div class="window message" role="log">{lines.map(({ id, text }) => <p key={id}>{text}</p>)}</div>
      <div class="stage" ref={field} style={ground?.kind === 'element' ? { '--floor': colorOf(ground.element) } : undefined}>
        <div class="scenery" aria-hidden="true">{room && <Drawing id={room} size={300} tint="var(--soft)" />}</div>
        <HeroFigure hero={state.hero} element={ending ? undefined : fight.hero.status?.element} move={move} ready={!combo && !ending} won={ending === 'won'} pops={pops.filter(({ where }) => where === 'hero')} />
        <div class={`enemies of-${fight.enemies.length}`} role="group" aria-label={t.combat.target}>
          {fight.enemies.map((enemy) => (
            <EnemyFigure
              key={enemy.key} enemy={enemy} name={nameOf(enemy.key)} aimed={enemy === aim && !combo && !ending} attacking={attacker === enemy}
              pops={pops.filter(({ where }) => where === enemy.key)} onAim={() => setTarget(enemy.key)}
            />
          ))}
        </div>
        {move?.kind === 'finale' && <span class="blaze" key={move.id} aria-hidden="true" />}
        {ending && <p class={`ending ${ending}`} role="status">{t.combat.over[ending]}</p>}
      </div>
      {hint.id && <Hint key={hint.id} id={hint.id} waiting={!!combo} onClose={hint.close} />}
      <div class="windows">
        <HeroStatus state={state} fight={fight} />
        <div class="window turn">
          {ending ? null
            : !combo ? <Actions key={fight.round} state={state} fight={fight} aim={aim} quiet={menu} />
              : fight.defence === 'noTiming' ? <Focus key={comboId} combo={combo} known={known} />
                : <Defence key={comboId} combo={combo} by={attacker!.id} field={field} mode={fight.defence} known={known} fades={!!attacker?.data[FADED]} stopped={covered || menu || !!hint.id} onVerdict={(shown) => setVerdict((before) => ({ ...shown, id: (before?.id ?? 0) + 1 }))} />}
        </div>
        <div class={`window roster of-${fight.enemies.length}`} role="group" aria-label={t.map.enemies}>
          {fight.enemies.map((enemy) => <EnemyRow key={enemy.key} enemy={enemy} name={nameOf(enemy.key)} aimed={enemy === aim} onAim={() => setTarget(enemy.key)} />)}
        </div>
      </div>
      {verdict && <Verdict key={verdict.id} shown={verdict} />}
      {/* The map is swept away in stripes. */}
      <div class="sweep" aria-hidden="true">{Array.from({ length: STRIPES }, (_, i) => <i key={i} />)}</div>
      {menu && <RunMenu onClose={() => setMenu(false)} onLeave={onLeave} />}
    </main>
  );
}
