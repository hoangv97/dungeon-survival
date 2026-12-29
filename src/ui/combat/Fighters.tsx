import type { ComponentChildren } from 'preact';
import { useRef } from 'preact/hooks';
import { entry, isBoss } from '../../engine/lookup.ts';
import { BLIGHT, HALOS, HEAT } from '../../engine/combat/rules/bosses.ts';
import { HALO, TWIN_ATTACKS } from '../../engine/combat/rules/gear.ts';
import type { SeenState } from '../../engine/map/seenState.ts';
import type { Element, Fight, Fighter } from '../../engine/types.ts';
import { colorOf, describeWeapon } from '../describe.ts';
import { Drawing } from '../drawings/index.tsx';
import { useGame, useText } from '../game.tsx';
import { ElementSign } from '../kit/Things.tsx';
import { useSliding } from '../motion.ts';
import { useStyle } from '../styles/index.tsx';
import { Blind, ElementOn, Frozen, Stacks } from './Effects.tsx';
import type { Pop } from './feed.ts';

export type Shown = Pop & { id: number };

function Bar({ name, value, max, color, children }: { name: string; value: number; max: number; color: string; children?: ComponentChildren }) {
  const width = `${Math.min(100, (value / max) * 100)}%`;
  return (
    <span class="bar" role="img" aria-label={`${name} ${value} / ${max}`}>
      {/* What was just lost stays for a moment, paler. */}
      <span class="bar-lost" style={{ width }} />
      <span class="bar-fill" style={{ width, '--full': `var(--${color})` }} />
      <span class="bar-text">{children ?? `${value} / ${max}`}</span>
    </span>
  );
}

function Pops({ pops }: { pops: Shown[] }) {
  // Words stand above the numbers, one over the other.
  let row = 0;
  return (
    <span class="pops" aria-hidden="true">
      {pops.map(({ id, text, look, element, wait = 0 }) => (
        <b key={id} class={look} style={{ '--wait': wait, ...(look === 'word' && { '--row': ++row, ...(element && { '--tint': colorOf(element) }) }) }}>{text}</b>
      ))}
    </span>
  );
}

function useSigns(enemy: Fighter): ComponentChildren[] {
  const { combat, common } = useText();
  const { cfg } = useGame();
  const { mark, data } = enemy;
  if (enemy.hp <= 0) return [combat.dead];
  const signs: [boolean, ComponentChildren][] = [
    [enemy.weakPointOpen, <strong class="hot">{combat.weakPoint}</strong>],
    [enemy.shields > 0, combat.shields(enemy.shields)],
    [!!mark, mark && (
      <span class="effect-sign" style={{ '--tint': colorOf(mark.element) }}>
        <Drawing id={`element-${mark.element}`} size={16} tint={colorOf(mark.element)} /> <strong>{common.effect[mark.element]}</strong> <Stacks stacks={mark.stacks} max={cfg.elements.maxStacks} />
        <span class="only-spoken">{combat.mark(common.effect[mark.element], mark.stacks, cfg.elements.maxStacks)}, </span>
        <small>{mark.stays ? combat.stays : combat.turnsLeft(mark.turns)}{mark.element === 'dark' && ` · ${combat.stored(Math.round(mark.stored))}`}</small>
      </span>
    )],
    [enemy.frozen, <strong style={{ color: colorOf('ice') }}>{combat.frozenNow}</strong>],
    [enemy.blinded, <strong style={{ color: colorOf('light') }}>{combat.blindNow}</strong>],
    [enemy.omens > 0, combat.omens(enemy.omens)],
    [!!enemy.weakened, enemy.weakened && combat.weakened(enemy.weakened.share)],
    [enemy.fewerHits > 0, combat.fewerHits(enemy.fewerHits)],
    [HEAT in data, combat.heat(Number(data[HEAT]), isBoss(enemy.id) ? entry(cfg.bosses, enemy.id).values.full ?? 0 : 0)],
    [HALOS in data, combat.halos(Number(data[HALOS]))],
    [!!data.stolen, combat.stolen(Number(data.stolen))],
    [enemy.secondHalf, combat.secondHalf],
  ];
  return signs.filter(([on]) => on).map(([, sign]) => sign);
}

interface RowProps { enemy: Fighter; name: string; aimed: boolean; onAim: () => void }

/** Name, HP, stagger and everything else that is known about an enemy now. */
function EnemyStatus({ enemy, name }: { enemy: Fighter; name: string }) {
  const { common, combat } = useText();
  const signs = useSigns(enemy);
  const { hp, maxHp, element, staggered, stagger, staggerMax } = enemy;
  return (
    <>
      <span class="fighter-name">{name} <ElementSign element={element} size={18} name={false} /></span>
      <Bar name={common.resource.hp} value={hp} max={maxHp} color="hp" />
      <Bar name={combat.stagger} value={staggered ? staggerMax : stagger} max={staggerMax} color="accent">{staggered ? combat.staggered : combat.stagger}</Bar>
      <span class="signs">{signs.map((sign, i) => <span key={i}>{sign}</span>)}</span>
    </>
  );
}

/** An enemy in the window with their names. */
export const EnemyRow = ({ enemy, name, aimed, onAim }: RowProps) => (
  <button type="button" class={enemy.hp <= 0 ? 'enemy-row dead' : 'enemy-row'} disabled={enemy.hp <= 0} aria-pressed={aimed} onClick={onAim}><EnemyStatus enemy={enemy} name={name} /></button>
);

interface EnemyProps extends RowProps {
  attacking: boolean;
  pops: Shown[];
}
/** An enemy on the field. The status below it only shows while the window with the names does not: see combat.css. */
export function EnemyFigure({ enemy, name, aimed, attacking, pops, onAim }: EnemyProps) {
  const { BossPicture } = useStyle();
  const { hp, maxHp, element } = enemy;
  const tint = colorOf(element);
  const hit = pops.filter(({ look }) => look !== 'word').at(-1);
  const hurt = hit?.id;
  const boss = isBoss(enemy.id);
  return (
    <button type="button" class={`fighter${hp <= 0 ? ' dead' : ''}${attacking ? ' attacks' : ''}${boss ? ' boss' : ''}`} tabIndex={-1} disabled={hp <= 0} aria-pressed={aimed} onClick={onAim}>
      {/* "place" stays where the enemy stands. An attack moves what is in it: see Defence.tsx. */}
      <span class="place"><span class="mover">
      <span class={enemy.weakPointOpen && hp > 0 ? 'figure weak-point' : 'figure'} key={hurt ?? ''} style={{ '--wait': hit?.wait ?? 0 }} data-move={hit ? (hit.by === 'finale' ? 'hurt-hard' : 'hurt') : undefined}>
        {isBoss(enemy.id) ? <BossPicture boss={enemy.id} share={hp / maxHp} size={220} tint={tint} /> : <Drawing id={enemy.id} size={140} tint={tint} />}
        {hp > 0 && enemy.mark && !enemy.frozen && <ElementOn element={enemy.mark.element} stacks={enemy.mark.stacks} />}
        {hp > 0 && enemy.frozen && <Frozen />}
        {hp > 0 && enemy.blinded && <Blind />}
      </span>
      </span></span>
      {hit && (
        <span class="impact" key={hit.id} aria-hidden="true" style={{ '--wait': hit.wait ?? 0, '--tint': hit.element ? colorOf(hit.element) : 'var(--text)' }}>
          {hit.by === 'shoot' && <i class="streak" />}<i class={hit.by && hit.by !== 'attack' ? 'spark big' : 'spark'} />
        </span>
      )}
      <Pops pops={pops} />
      <span class="plate"><EnemyStatus enemy={enemy} name={name} /></span>
    </button>
  );
}

/** What the hero did last. A new id plays it again. */
export interface HeroMove { kind: 'hurt' | 'dodge' | 'parry' | 'run' | 'cast' | 'shoot' | 'finale'; element?: Element; id: number }

export const HeroFigure = ({ hero, element, move, ready, won, pops }: { hero: SeenState['hero']; /** An effect on them. */ element?: Element; move: HeroMove | null; ready: boolean; won: boolean; pops: Shown[] }) => (
  <div class={`hero-figure${ready ? ' steps-out' : ''}${won ? ' cheers' : ''}`}>
    <span class="figure" key={move?.id} data-move={move?.kind} style={move?.element && { '--tint': colorOf(move.element) }}><Drawing id={hero} size={160} tint="var(--text)" />{element && <ElementOn element={element} stacks={1} />}</span>
    <Pops pops={pops} />
  </div>
);

export function HeroStatus({ state, fight }: { state: SeenState; fight: Fight }) {
  const t = useText();
  const { cfg } = useGame();
  const { combat, common } = t;
  const { hero } = fight;
  const weapon = state.gear.weapons[state.gear.inHand]!;
  const guarded = hero.guarded.reduce((sum, { hits }) => sum + hits, 0);
  const { status } = hero;
  const signs: [boolean, ComponentChildren][] = [
    [!!status, status && (
      <span class="effect-sign on-you" style={{ '--tint': colorOf(status.element) }}>
        <Drawing id={`element-${status.element}`} size={16} tint={colorOf(status.element)} /> <strong>{common.heroEffect[status.element]}</strong> <small>{combat.turnsLeft(status.turns)}. {combat.endsByParry}</small>
      </span>
    )],
    [weapon.style === 'blade', combat.tempo(hero.tempo, cfg.combat.styles.blade.max)],
    [hero.motes.length > 0, <>{combat.motes} {hero.motes.map((mote, i) => <ElementSign key={i} element={mote} size={16} name={false} />)}</>],
    [weapon.style === 'orb', combat.charge(hero.charge, cfg.combat.styles.orb.max)],
    [!!hero.shard, hero.shard && combat.nextHit(common.element[hero.shard])],
    [guarded > 0, combat.guarded(guarded)],
    [!!hero.data[HALO], combat.halo],
    [Number(hero.data[TWIN_ATTACKS] ?? 0) > 0, combat.twins(Number(hero.data[TWIN_ATTACKS]))],
    [hero.bonusDamage > 0, combat.bonusDamage(hero.bonusDamage)],
    [Number(hero.data[BLIGHT] ?? 0) > 0, <strong class="hot">{combat.blight(Number(hero.data[BLIGHT]))}</strong>],
  ];
  return (
    <section class="window hero" aria-label={combat.you}>
      <strong class="fighter-name">{t.gear.hero[state.hero].name}</strong>
      <Bar name={common.resource.hp} value={state.hp} max={state.maxHp} color="hp">{common.resource.hp} {state.hp} / {state.maxHp}</Bar>
      <Bar name={common.resource.mp} value={state.mp} max={cfg.run.mp.max} color="mp">{common.resource.mp} {state.mp} / {cfg.run.mp.max}</Bar>
      <Bar name={common.resource.gauge} value={state.gauge} max={cfg.combat.finale.full} color="accent">{common.resource.gauge} {state.gauge} / {cfg.combat.finale.full}</Bar>
      <span class="signs"><span>{describeWeapon(t, cfg, weapon).name} <ElementSign element={weapon.element} size={16} name={false} /></span>{signs.filter(([on]) => on).map(([, sign], i) => <span key={i}>{sign}</span>)}</span>
    </section>
  );
}

/** Who acts next, first is now. */
export function Order({ fight, hero, nameOf }: { fight: Fight; hero: SeenState['hero']; nameOf: (key: number) => string }) {
  const { combat } = useText();
  // Some bosses hide it: then only who acts now is known.
  const hidden = fight.order.length < 2;
  const row = useRef<HTMLDivElement>(null);
  useSliding(row, fight.order.map(String));
  const label = `${combat.order}: ${fight.order.map((actor) => (actor === 'hero' ? combat.you : nameOf(actor))).join(', ')}${hidden ? `. ${combat.orderHidden}` : ''}`;
  return (
    <div class="order" ref={row} role="img" aria-label={label} title={label}>
      {fight.order.map((actor, i) => {
        const enemy = fight.enemies.find(({ key }) => key === actor);
        return <span key={i} class={actor === 'hero' ? 'you' : undefined}><Drawing id={enemy ? enemy.id : hero} size={30} tint={enemy ? colorOf(enemy.element) : 'var(--text)'} /></span>;
      })}
      {hidden && <span class="unknown">?</span>}
    </div>
  );
}
