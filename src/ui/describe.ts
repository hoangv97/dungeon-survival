/** Names, notes and pictures of things the player can have. Used by the map, fights, shops and the Compendium, so they say the same everywhere. */
import { say } from '../../config/text/index.ts';
import type { Texts } from '../../config/text/index.ts';
import { cfgForCharm, cfgForSkill } from '../engine/gear/shown.ts';
import { counterOf, entry } from '../engine/lookup.ts';
import { skillNow } from '../engine/combat/heroActs.ts';
import type { BossId, Config, CurseId, Element, FighterId, ItemId, Loot, OwnedCharm, OwnedSkill, Stock, TrophyId, Weapon, WeaponStyle } from '../engine/types.ts';
import type { DrawingId } from './drawings/index.tsx';

export interface Shown {
  name: string;
  /** What it does. */
  note: string;
  /** Short facts, such as its rank or cost. */
  facts: string[];
  picture: DrawingId;
  element?: Element;
}

export const colorOf = (element: Element | undefined) => (element ? `var(--${element})` : undefined);

/** The skill of a weapon, or null if it has none. */
export function describeTechnique(t: Texts, cfg: Config, style: WeaponStyle): { name: string; note: string } | null {
  const own = cfg.weapons.techniques[style] && t.gear.technique[style as keyof Texts['gear']['technique']];
  return own ? { name: own.name, note: say(own.effect, cfg) } : null;
}
const techniqueLine = (t: Texts, cfg: Config, style: WeaponStyle) => {
  const own = describeTechnique(t, cfg, style);
  return own ? ` ${own.name}: ${own.note}` : '';
};
/** How a weapon plays, with its skill. */
export function styleNote(t: Texts, cfg: Config, style: WeaponStyle): string {
  const own = describeTechnique(t, cfg, style);
  return `${say(t.screens.style[style], cfg)}${own ? ` ${own.name}, ${t.map.cost(cfg.weapons.techniques[style]!.mp)}: ${own.note}` : ''}`;
}

export const describeWeapon = (t: Texts, cfg: Config, { style, element, rank, trait }: Weapon): Shown => ({
  name: t.common.weapon(t.gear.style[style], t.common.element[element]),
  note: `${t.gear.trait[trait].name}: ${say(t.gear.trait[trait].effect, cfg)}${techniqueLine(t, cfg, style)}`,
  facts: [t.common.rank(rank), t.common.power(cfg.weapons.power[rank - 1]!)], picture: style, element,
});

export const describeSkill = (t: Texts, cfg: Config, skill: OwnedSkill): Shown => ({
  name: t.gear.skill[skill.id].name, note: say(t.gear.skill[skill.id].effect, cfgForSkill(cfg, skill)),
  facts: [t.map.cost(skillNow({ cfg }, skill).mp), ...(skill.upgraded ? [t.common.upgraded] : [])],
  picture: skill.id, element: entry(cfg.skills, skill.id).element,
});

export const describeCharm = (t: Texts, cfg: Config, charm: OwnedCharm): Shown => ({
  name: t.gear.charm[charm.id].name, note: say(t.gear.charm[charm.id].effect, cfgForCharm(cfg, charm)),
  facts: [...(charm.element ? [t.common.element[charm.element]] : []), ...(charm.better ? [t.common.better] : [])], picture: charm.id, element: charm.element,
});

const plain = (picture: DrawingId, { name, effect }: { name: string; effect: Parameters<typeof say>[0] }, cfg: Config): Shown => ({ name, note: say(effect, cfg), facts: [], picture });
export const describeItem = (t: Texts, cfg: Config, id: ItemId): Shown => plain(id, t.gear.item[id], cfg);
export const describeTrophy = (t: Texts, cfg: Config, id: TrophyId): Shown => plain(id, t.gear.trophy[id], cfg);
export const describeCurse = (t: Texts, cfg: Config, id: CurseId): Shown => plain(id, t.gear.curse[id], cfg);

export function describeLoot(t: Texts, cfg: Config, loot: Loot): Shown {
  switch (loot.kind) {
    case 'weapon': return describeWeapon(t, cfg, loot.weapon);
    case 'skill': return describeSkill(t, cfg, loot.skill);
    case 'charm': return describeCharm(t, cfg, loot.charm);
    case 'item': return describeItem(t, cfg, loot.item);
    case 'trophy': return describeTrophy(t, cfg, loot.trophy);
    case 'shard': return { name: `${t.common.tile.shard}: ${t.common.element[loot.element]}`, note: t.map.shardsNote, facts: [], picture: `element-${loot.element}`, element: loot.element };
  }
}

export function describeStock(t: Texts, cfg: Config, { loot }: Stock): Shown {
  if (loot.kind === 'heal') return { name: t.map.healHere(cfg.shop.peddler.heal), note: '', facts: [], picture: 'tile-healing' };
  if (loot.kind === 'energy') return { name: t.map.energyHere(cfg.shop.broker.energy), note: '', facts: [], picture: 'tile-energy' };
  return describeLoot(t, cfg, loot as Loot);
}

const fighters = (t: Texts): Record<string, { name: string; effect: Parameters<typeof say>[0] }> => ({ ...t.enemies.enemy, ...t.bosses.boss });
export const fighterName = (t: Texts, id: FighterId): string => fighters(t)[id]!.name;
export const fighterNote = (t: Texts, cfg: Config, id: FighterId): string => say(fighters(t)[id]!.effect, cfg);

/** What to bring against an element, and what not to. Light and Dark have nothing to avoid. */
export function matchOf(cfg: Config, element: Element): { bring: Element; avoid: Element | null } {
  const bring = counterOf(cfg, element);
  const avoid = cfg.elements.beats[element];
  return { bring, avoid: avoid === bring ? null : avoid };
}

export const bossElement = (cfg: Config, boss: BossId): Element => entry(cfg.bosses, boss).element;
