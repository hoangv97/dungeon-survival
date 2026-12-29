/** The test arena at ?arena: fights with plain boxes, to judge the defence. For developers, so its texts are not translated. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { config } from '../../config/index.ts';
import { TEXTS } from '../../config/text/index.ts';
import { skillCost } from '../engine/combat/heroActs.ts';
import { fleePrice } from '../engine/combat/flee.ts';
import { inFight, weaponOf } from '../engine/combat/hooks.ts';
import { DEFENCE_MODES, ELEMENTS, WEAPON_STYLES } from '../engine/ids.ts';
import { applyAction } from '../engine/reducer.ts';
import type { ActorKey, Answer, Action, Config, Fighter, GameEvent, GameState } from '../engine/types.ts';
import type { Judged } from '../shared/comboJudge.ts';
import { timingFor } from '../shared/timing.ts';
import { Button, Counter } from '../ui/kit/index.tsx';
import { ComboLane } from './ComboLane.tsx';
import { FocusPanel } from './FocusPanel.tsx';
import { opponents, startPractice } from './practice.ts';
import type { Setup } from './practice.ts';
import { playNamed } from '../audio/playFor.ts';
import { wakeWithInput } from '../audio/player.ts';
import { DEFAULT_SETTINGS } from '../store/types.ts';
import './arena.css';

const t = TEXTS.en;
const LOG_LINES = 14;

const FIRST: Setup = { opponent: 'quick', count: 1, act: 1, style: 'blade', element: 'lightning', defence: 'normal', slower: config.timing.slower, cannotLose: true };
/** The first is as fast as the patterns are written. */
const SPEEDS = [...new Set([1, 1.3, 1.6, 2, 2.5, config.timing.slower])].sort((a, b) => a - b);

function Choice<Value extends string | number>({ name, value, options, onChange }: {
  name: string; value: Value; options: readonly (readonly [Value, string])[]; onChange: (value: Value) => void;
}) {
  return (
    <label class="choice">{name}
      <select value={value} onChange={(event) => onChange(options[event.currentTarget.selectedIndex]![0])}>
        {options.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
      </select>
    </label>
  );
}
const same = <Value extends string | number>(values: readonly Value[]) => values.map((value) => [value, String(value)] as const);

export function Arena() {
  const [setup, setSetup] = useState(FIRST);
  const [fighting, setFighting] = useState(0);
  useEffect(() => wakeWithInput(() => DEFAULT_SETTINGS), []);
  const set = (changes: Partial<Setup>) => setSetup({ ...setup, ...changes });
  if (fighting > 0) return <Practice key={fighting} setup={setup} onAgain={() => setFighting(fighting + 1)} onLeave={() => setFighting(0)} />;
  return (
    <main class="start">
      <h1>Test arena</h1>
      <Choice name="Opponent" value={setup.opponent} options={opponents(config)} onChange={(opponent) => set({ opponent })} />
      <Choice name="How many (not bosses)" value={setup.count} options={same([1, 2, 3])} onChange={(count) => set({ count })} />
      <Choice name="Act and rank" value={setup.act} options={same([1, 2, 3])} onChange={(act) => set({ act })} />
      <Choice name="Weapon" value={setup.style} options={same(WEAPON_STYLES)} onChange={(style) => set({ style })} />
      <Choice name="Element" value={setup.element} options={same(ELEMENTS)} onChange={(element) => set({ element })} />
      <Choice name="Defence" value={setup.defence} options={same(DEFENCE_MODES)} onChange={(defence) => set({ defence })} />
      <Choice name="Attacks take this many times as long" value={setup.slower} options={same(SPEEDS)} onChange={(slower) => set({ slower })} />
      <label><input type="checkbox" checked={setup.cannotLose} onChange={(event) => set({ cannotLose: event.currentTarget.checked })} /> Full HP on each of your turns</label>
      <Button main onClick={() => setFighting(1)}>Fight</Button>
      <p class="note">Dodge: Space or D. Parry: F or J. Press when a hit is on the line. Heavy hits (diamond) can only be dodged, sweeps (bar) only parried. Parry a whole combo to strike back.</p>
    </main>
  );
}

const nameOf = (enemy: Fighter) => `${enemy.id} ${enemy.key + 1}`;

/** One line for the log, or null for what is not worth one. */
function line(event: GameEvent): string | null {
  const who = (actor: ActorKey) => (actor === 'hero' ? 'You' : `Enemy ${actor + 1}`);
  switch (event.type) {
    case 'heroActed': return `You: ${event.skill ?? event.action} (${event.element})`;
    case 'enemyHit': return `${who(event.enemy)} takes ${event.damage}${event.how === 'normal' ? '' : `, ${event.how}`}${event.weakPoint ? ', weak point' : ''}`;
    case 'shieldBroken': return `${who(event.enemy)}: shield broken`;
    case 'marked': return `${who(event.enemy)}: ${event.element} mark`;
    case 'reaction': return `${event.reaction.toUpperCase()} on ${who(event.enemy).toLowerCase()}`;
    case 'staggered': return `${who(event.enemy)} is STAGGERED`;
    case 'comboStarted': return `${who(event.enemy)} attacks: ${event.pattern.split('.')[1]}`;
    case 'hitAnswered': return `Hit ${event.hit + 1} (${event.kind}): ${event.answer} ${event.result}${event.damage ? `, you take ${event.damage}` : ''}`;
    case 'comboParried': return 'Whole combo parried!';
    case 'secondHalf': return `${who(event.enemy)} changes its patterns`;
    case 'enemyDied': return `${who(event.enemy)} is defeated`;
    case 'changed': return event.what === 'hp' && event.amount > 0 ? `You heal ${event.amount}` : null;
    default: return null;
  }
}

interface Tally { perfect: number; good: number; miss: number; none: number; offs: number[] }

function Practice({ setup, onAgain, onLeave }: { setup: Setup; onAgain: () => void; onLeave: () => void }) {
  const run = useRef<{ state: GameState; cfg: Config } | null>(null);
  const log = useRef<string[]>([]);
  const tally = useRef<Tally>({ perfect: 0, good: 0, miss: 0, none: 0, offs: [] });
  const [, redraw] = useState(0);
  const [target, setTarget] = useState(0);
  const [flash, setFlash] = useState<{ text: string; kind: string; id: number }>({ text: '', kind: '', id: 0 });
  const note = (events: GameEvent[]) => {
    log.current = [...events.map(line).filter((one) => one !== null).reverse(), ...log.current].slice(0, LOG_LINES);
  };
  if (!run.current) {
    const { state, events, cfg } = startPractice(setup, String(Math.random()));
    run.current = { state, cfg };
    note(events);
  }
  const { state, cfg } = run.current;
  const { fight } = state;

  const send = (action: Action): GameEvent[] => {
    const result = applyAction(run.current!.state, action, cfg);
    if (result.refusal) return [];
    if (setup.cannotLose && result.state.phase === 'fight' && !result.state.fight?.combo) result.state.hp = result.state.maxHp;
    run.current!.state = result.state;
    note(result.events);
    redraw((n) => n + 1);
    return result.events;
  };
  const show = (text: string, kind: string) => setFlash(({ id }) => ({ text, kind, id: id + 1 }));

  const summary = () => {
    const { perfect, good, miss, none, offs } = tally.current;
    const average = offs.length ? Math.round(offs.reduce((a, b) => a + b, 0) / offs.length) : 0;
    return `Perfect ${perfect}, good ${good}, missed ${miss}, no answer ${none}. ${offs.length ? `On average ${Math.abs(average)} ms ${average < 0 ? 'early' : 'late'}.` : ''}`;
  };
  if (!fight || state.phase !== 'fight') {
    return (
      <main class="start">
        <h1>{state.phase === 'lost' ? 'You lost' : 'The fight is over'}</h1>
        <p>{summary()}</p>
        <Button main onClick={onAgain}>Again</Button>
        <Button onClick={onLeave}>Change</Button>
        <ul class="log">{log.current.map((one, i) => <li key={i}>{one}</li>)}</ul>
      </main>
    );
  }

  const onJudged = ({ answer, result, off }: Judged) => {
    if (answer === 'none') tally.current.none += 1;
    else {
      tally.current[result] += 1;
      if (result !== 'miss') tally.current.offs.push(off!);
      const when = Math.round(off!);
      show(`${answer} ${result} (${when > 0 ? '+' : ''}${when} ms)`, result);
      playNamed(result);
    }
  };
  const onLanded = ({ hit, answer, result }: Judged) => {
    for (const event of send({ type: 'defend', hit, answer, result })) {
      if (event.type === 'hitAnswered' && event.damage > 0) {
        // The press was in time, but this kind of hit does not allow the answer.
        show(result === 'miss' ? `-${event.damage} HP` : `-${event.damage} HP: a ${event.kind} hit cannot be ${answer === 'dodge' ? 'dodged' : 'parried'}`, 'miss');
        playNamed('hurt');
      }
      if (event.type === 'comboParried') { show('Counterattack!', 'perfect'); playNamed('counter'); }
    }
  };
  const onFocus = (answers: Answer[]) => {
    for (let hit = fight.combo!.next; hit < answers.length; hit++) send({ type: 'defend', hit, answer: answers[hit]!, result: 'good' });
  };

  const alive = fight.enemies.filter((enemy) => enemy.hp > 0);
  const aim = alive.find((enemy) => enemy.key === target) ?? alive[0]!;
  const { combo, hero } = fight;
  const weapon = weaponOf(state);
  const why = (action: Action) => {
    const { refusal } = applyAction(state, action, cfg);
    return refusal ? t.common.refusal[refusal] : null;
  };
  const act = (text: string, action: Action, main = false) => <Button key={text} main={main} reason={why(action)} onClick={() => send(action)}>{text}</Button>;
  const price = fleePrice(state, alive, cfg);
  const turn = inFight({ state, events: [], cfg });
  const comboId = combo && `${fight.round}/${fight.clock}/${combo.by}`;

  return (
    <main class="screen arena">
      <div class="counters">
        <Counter name="HP" value={state.hp} max={state.maxHp} color="hp" />
        <Counter name="MP" value={state.mp} max={cfg.run.mp.max} color="mp" />
        <Counter name="Finale" value={state.gauge} max={cfg.combat.finale.full} color="accent" />
        <span>{weapon.style}, <b style={{ color: `var(--${weapon.element})` }}>{weapon.element}</b></span>
        {weapon.style === 'blade' && <span>Tempo {hero.tempo}</span>}
        {weapon.style === 'staff' && <span>Motes: {hero.motes.join(', ') || 'none'}</span>}
        {hero.shard && <span>Next hit: {hero.shard}</span>}
        <button type="button" class="button" onClick={onLeave}>Leave</button>
      </div>
      <p class="note">Round {fight.round}. Next: {fight.order.map((actor) => (actor === 'hero' ? 'You' : `${actor + 1}`)).join(' → ')}</p>

      <div class="cards">
        {fight.enemies.map((enemy) => (
          <button
            type="button" key={enemy.key} class={`card fighter${combo?.by === enemy.key ? ' attacks' : ''}`} disabled={enemy.hp <= 0}
            aria-pressed={enemy === aim} onClick={() => setTarget(enemy.key)}
          >
            <strong>{nameOf(enemy)}</strong>
            <span style={{ color: `var(--${enemy.element})` }}>{enemy.element}</span>
            <span>HP {enemy.hp} / {enemy.maxHp}</span>
            <progress value={enemy.hp} max={enemy.maxHp} aria-label="HP" />
            <span>{enemy.staggered ? 'STAGGERED' : `Stagger ${enemy.stagger} / ${enemy.staggerMax}`}</span>
            <progress class="stagger" value={enemy.stagger} max={enemy.staggerMax} aria-label="Stagger" />
            <span class="note">
              {[
                enemy.shields > 0 && `${enemy.shields} shields`, enemy.mark && `${enemy.mark.element} mark ×${enemy.mark.stacks}, ${enemy.mark.turns} turns`,
                enemy.omens > 0 && `${enemy.omens} omens`, enemy.weakPointOpen && 'WEAK POINT OPEN', enemy.weakened && 'weakened', enemy.fewerHits > 0 && 'fewer hits',
              ].filter(Boolean).join(' · ') || ' '}
            </span>
          </button>
        ))}
      </div>

      <p key={flash.id} class={`flash ${flash.kind}`} role="status">{flash.text || ' '}</p>

      {combo && fight.defence !== 'noTiming' && (
        <ComboLane key={comboId} combo={combo} mode={fight.defence} timing={timingFor(cfg, fight.enemies.find(({ key }) => key === combo.by)!.id)} onJudged={onJudged} onLanded={onLanded} />
      )}
      {combo && fight.defence === 'noTiming' && <FocusPanel key={comboId} combo={combo} focus={cfg.combat.focus} onDone={onFocus} />}
      {!combo && (
        <>
          <div class="acts">
            {act('Attack', { type: 'attack', target: aim.key }, true)}
            {act('Finale', { type: 'finale', target: aim.key })}
            {cfg.weapons.techniques[weapon.style] && act('Weapon skill', { type: 'technique', target: aim.key })}
            {weapon.style === 'scythe' && act('Reap', { type: 'reap', target: aim.key })}
            {state.gear.skills.map(({ id }, i) => act(`${t.gear.skill[id as keyof typeof t.gear.skill]?.name ?? id} (${skillCost(turn, i)} MP)`, { type: 'skill', skill: i, target: aim.key }))}
            {act(price ? `Flee (${price.gold} gold)` : 'Flee', { type: 'flee', pay: 'gold' })}
          </div>
          <h2>Before your action</h2>
          <div class="acts">
            {act('Shoot (1 MP)', { type: 'shoot', target: aim.key })}
            {aim.weakPointOpen && act('Shoot the weak point', { type: 'shoot', target: aim.key, weakPoint: true }, true)}
            {act('Swap weapon', { type: 'swapWeapon', weapon: 1 - state.gear.inHand })}
            {state.shards.map((element, i) => act(`Shard: ${element}`, { type: 'breakShard', shard: i }))}
            {state.gear.items.map((id, i) => act(`Use ${id}`, { type: 'useItem', item: i, target: aim.key }))}
          </div>
        </>
      )}
      <p class="note">{summary()}</p>
      <ul class="log">{log.current.map((one, i) => <li key={i}>{one}</li>)}</ul>
    </main>
  );
}
