/** Loot: what is offered, and taking it (RULE.md section 12). */
import { growsWhenBetter } from '../combat/bonuses.ts';
import { gainShards } from '../effects.ts';
import { available, counterOf, bossDef, currentBoss, entry } from '../lookup.ts';
import { rngFor } from '../rng.ts';
import { CHARMS, ELEMENTS, ITEMS, SKILLS, TRAITS, TROPHIES, WEAPON_STYLES } from '../ids.ts';
import type { Config, Element, GameState, Loot, Offer, OfferRequest, OwnedCharm, Turn } from '../types.ts';
import { changeGear, hasFreeCharmSlot } from './charms.ts';
import { slotsFor } from './slots.ts';

/** Everything the player holds or is about to choose from, so nothing unique comes twice. */
function known({ gear, offer, moreOffers, replacing }: GameState): Set<string> {
  const waiting = [...(offer?.choices ?? []), ...moreOffers.flatMap(({ choices }) => choices), ...(replacing ? [replacing] : [])];
  const ids = waiting.flatMap((loot) => (loot.kind === 'skill' ? [loot.skill.id] : loot.kind === 'charm' ? [loot.charm.id] : loot.kind === 'trophy' ? [loot.trophy] : []));
  return new Set<string>([...gear.skills.map(({ id }) => id), ...gear.charms.map(({ id }) => id), ...gear.trophies, ...ids]);
}

/**
 * Random things to choose from. The same purpose always gives the same offer, as long as the player holds the same.
 * Never the same thing twice, and never a skill, charm or trophy the player already has. There may be fewer than asked for.
 * A rank above that of the act means better weapons, better charms and upgraded skills.
 */
export function makeOffer(state: GameState, { kind, rank, count, purpose, element, upgraded }: OfferRequest, cfg: Config): Offer {
  const rng = rngFor(state.seed, state.act, 'offer', purpose, kind);
  const better = rank > state.act;
  const held = known(state);
  const isNew = (id: string) => !held.has(id);
  /** One that fits "first", if there is any, and random others. */
  const some = <Id>(ids: Id[], first: (id: Id) => boolean = () => false): Id[] => {
    const left = [...ids];
    const wanted = left.filter(first);
    const taken = wanted.length > 0 ? left.splice(left.indexOf(rng.pick(wanted)), 1) : [];
    while (taken.length < count && left.length > 0) taken.push(left.splice(rng.int(0, left.length - 1), 1)[0]!);
    // Mixed, so the wanted one is not always first.
    return Array.from({ length: taken.length }, () => taken.splice(rng.int(0, taken.length - 1), 1)[0]!);
  };
  const charm = (id: (typeof CHARMS)[number]): OwnedCharm => ({
    id, worn: false, wins: better && !growsWhenBetter(entry(cfg.charms, id)) ? cfg.charmRules.betterWins : 0, mastered: false, better,
    ...(id === 'wardingSigil' && { element: rng.pick(ELEMENTS) }),
  });
  const choices = (): Loot[] => {
    switch (kind) {
      case 'skill': return some(available(cfg, 'skills', SKILLS).filter(isNew), (id) => entry(cfg.skills, id).element === element)
        .map((id) => ({ kind, skill: { id, upgraded: upgraded ?? better } }));
      case 'charm': return some(available(cfg, 'charms', CHARMS).filter(isNew)).map((id) => ({ kind, charm: charm(id) }));
      case 'item': return some(available(cfg, 'items', ITEMS)).map((item) => ({ kind, item }));
      case 'trophy': return some(available(cfg, 'trophies', TROPHIES).filter(isNew)).map((trophy) => ({ kind, trophy }));
      case 'shard': return some([...ELEMENTS], (one) => one === element).map((one) => ({ kind, element: one }));
      case 'weapon': {
        const traits = TRAITS.filter((id) => cfg.weapons.traits[id]);
        const styles = some([...WEAPON_STYLES]);
        const lucky = rng.int(0, styles.length - 1);
        return styles.map((style, i) => ({
          kind, weapon: { style, element: i === lucky && element ? element : rng.pick(ELEMENTS), rank: Math.min(rank, cfg.loot.maxRank), trait: rng.pick(traits) },
        }));
      }
    }
  };
  return { choices: choices(), refuseGold: cfg.loot.refuseGold };
}

/**
 * The element that beats the boss, for the first Armory, Skill Shrine or Night Peddler of each act, and undefined for later ones.
 * Asking for it uses it up.
 */
export function counterElement({ state, cfg }: Turn): Element | undefined {
  if (state.thisAct.counterOffered) return undefined;
  state.thisAct.counterOffered = true;
  return counterOf(cfg, bossDef(cfg, currentBoss(state)).element);
}

/** Puts a thing into its place. Returns false if all slots are full. */
export function putAway(turn: Turn, loot: Loot): boolean {
  const { state, cfg } = turn;
  const { gear } = state;
  switch (loot.kind) {
    case 'weapon': {
      if (gear.weapons.length >= slotsFor(state, cfg, 'weapons')) return false;
      gear.weapons.push(loot.weapon);
      return true;
    }
    case 'skill': {
      if (gear.skills.length >= slotsFor(state, cfg, 'skills')) return false;
      gear.skills.push(loot.skill);
      return true;
    }
    case 'item': {
      if (gear.items.length >= slotsFor(state, cfg, 'items')) return false;
      gear.items.push(loot.item);
      return true;
    }
    // Any number can be owned. A new one is worn if there is a free slot.
    case 'charm':
      changeGear(turn, () => void gear.charms.push({ ...loot.charm, worn: hasFreeCharmSlot(state, cfg) }));
      return true;
    case 'trophy':
      changeGear(turn, () => void gear.trophies.push(loot.trophy));
      return true;
    case 'shard':
      return gainShards(turn, loot.element, 1) > 0;
  }
}

/** Gives one thing. If its slots are full, it waits in state.replacing, or as an offer of its own if something else already waits there. */
export function giveLoot(turn: Turn, loot: Loot): void {
  const { state, events } = turn;
  if (putAway(turn, loot)) {
    if (loot.kind !== 'shard') events.push({ type: 'gained', loot });
  } else if (!state.replacing) state.replacing = loot;
  else state.moreOffers.push({ choices: [loot], refuseGold: 0 });
}
