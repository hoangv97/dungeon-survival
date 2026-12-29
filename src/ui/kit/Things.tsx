/** How things of the game look in lists: gear, elements and attacks. */
import type { ComponentChildren } from 'preact';
import type { Config, Element, HeroId, Hit, HitKind } from '../../engine/types.ts';
import { colorOf, describeSkill, describeWeapon } from '../describe.ts';
import type { Shown } from '../describe.ts';
import { Drawing } from '../drawings/index.tsx';
import { useText } from '../game.tsx';

/** The symbol of an element with its name, or only spoken. */
export function ElementSign({ element, size = 20, name = true }: { element: Element; size?: number; name?: boolean }) {
  const { common } = useText();
  return (
    <span class="element" style={{ color: colorOf(element) }}>
      <Drawing id={`element-${element}`} size={size} tint={colorOf(element)} label={name ? undefined : common.element[element]} />
      {name && common.element[element]}
    </span>
  );
}

/** A thing with its picture, facts and what it does. "children" are buttons. */
export function Thing({ shown, children, facts = shown.facts, plain }: { shown: Shown; children?: ComponentChildren; facts?: string[]; plain?: boolean }) {
  const { name, note, picture, element } = shown;
  return (
    <div class={plain ? 'thing plain' : 'thing'}>
      <Drawing id={picture} size={48} tint={colorOf(element)} />
      <div>
        <strong>{name}</strong>{element && !picture.startsWith('element-') && <> <ElementSign element={element} size={18} name={false} /></>}
        {facts.length > 0 && <span class="facts">{facts.join(' · ')}</span>}
        {note && <p class="note">{note}</p>}
      </div>
      {children && <div class="thing-acts">{children}</div>}
    </div>
  );
}

/** What a hero carries at the start of a run. */
export function StartsWith({ hero, cfg }: { hero: HeroId; cfg: Config }) {
  const t = useText();
  const { weapon, skills } = cfg.heroes[hero];
  return <>{t.screens.startsWith}: {describeWeapon(t, cfg, weapon).name} <ElementSign element={weapon.element} size={16} name={false} />, {skills.map((skill) => describeSkill(t, cfg, { id: skill, upgraded: false }).name).join(', ')}</>;
}

const SHAPES: Record<HitKind, 'circle' | 'diamond' | 'bar'> = { quick: 'circle', heavy: 'diamond', sweep: 'bar' };
/** Quick is a circle, Heavy a diamond, Sweep a bar, so color is never the only sign. The color is that of the answers that work: see .hit-shape in base.css. */
export function HitShape({ kind }: { kind: HitKind | null }) {
  return kind ? <i class={`hit-shape ${SHAPES[kind]}`} /> : <i class="hit-shape unknown">?</i>;
}

/** An attack as a line of hits, with the time between them. */
export function HitLine({ hits, hidden = [] }: { hits: Hit[]; hidden?: number[] }) {
  const { common, combat } = useText();
  const all = hits.at(-1)?.at ?? 1;
  const kinds = hits.map(({ kind }, i) => (hidden.includes(i) ? null : kind));
  return (
    <span class="hit-line" role="img" aria-label={kinds.map((kind) => (kind ? common.hitKind[kind] : combat.hiddenHit)).join(', ')}>
      {hits.map(({ at }, i) => <span key={i} style={{ left: `${(at / all) * 100}%` }}><HitShape kind={kinds[i]!} /></span>)}
    </span>
  );
}
