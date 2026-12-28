/** Special rules in a fight: which are active, calling them, and simple bonuses. */
import { enemyDef, bossDef, isBoss } from '../lookup.ts';
import { rngFor } from '../rng.ts';
import type { Rng } from '../rng.ts';
import type { ActorKey, CharmId, CombatRule, Config, Fighter, FightTurn, GameState, OwnedCharm, Special, Turn } from '../types.ts';
import { bossesRules } from './rules/bosses.ts';
import { enemiesRules } from './rules/enemies.ts';
import { bonuses, gearRules } from './rules/gear.ts';
import type { Bonus } from './bonuses.ts';
import { valueOf } from './bonuses.ts';

export const inFight = (turn: Turn): FightTurn => ({ ...turn, fight: turn.state.fight! });
export const weaponOf = ({ gear }: Pick<GameState, 'gear'>) => gear.weapons[gear.inHand]!;

/** A random decision of the current round. The same fight always rolls the same. */
export const fightRng = ({ state, fight }: FightTurn, ...name: (string | number)[]): Rng =>
  rngFor(state.seed, state.act, 'fight', state.map.player, state.stats.fightsWon, state.stats.fled, fight.round, ...name);

/** Marks a rule as active until the fight ends. */
const ACTIVE = 'rule:';

/** A charm works while it is worn, and always once it is mastered. */
const works = ({ worn, mastered }: OwnedCharm) => worn || mastered;

/** What the hero has that is special: passive, trait of the weapon in hand, charms that work, and trophies. */
function specialsOf({ hero, gear }: GameState, cfg: Config): { special: Special; better: boolean }[] {
  return [
    { special: cfg.heroes[hero], better: false },
    { special: cfg.weapons.traits[weaponOf({ gear }).trait], better: false },
    ...gear.charms.filter(works).map(({ id, better }) => ({ special: cfg.charms[id], better })),
    ...gear.trophies.map((id) => ({ special: cfg.trophies[id], better: false })),
  ].filter((one): one is { special: Special; better: boolean } => !!one.special);
}

/** All bonuses with this name together: see bonuses.ts. */
export const bonus = (state: GameState, cfg: Config, name: Bonus): number =>
  specialsOf(state, cfg).reduce((sum, { special, better }) => sum + valueOf(cfg, special, name, better), 0);

/** The charm if it works now. For charms with a rule of their own. */
export const workingCharm = ({ gear }: Pick<GameState, 'gear'>, id: CharmId): OwnedCharm | undefined => gear.charms.find((charm) => charm.id === id && works(charm));

const ruleOfEnemy = ({ id }: Fighter, cfg: Config): CombatRule | undefined => {
  const name = isBoss(id) ? bossDef(cfg, id).rule : enemyDef(cfg, id).rule;
  return name === undefined ? undefined : (isBoss(id) ? bossesRules : enemiesRules)[name];
};

/** Calls every active rule. Those of defeated enemies are left out, unless "also" says otherwise. */
export function callRules(turn: FightTurn, call: (rule: CombatRule, owner: ActorKey) => void, also: (enemy: Fighter) => boolean = () => false): void {
  const { state, fight, cfg } = turn;
  const active = Object.keys(fight.hero.data).filter((key) => key.startsWith(ACTIVE)).map((key) => key.slice(ACTIVE.length));
  const names = [...specialsOf(state, cfg).map(({ special }) => special.rule), ...active];
  call(bonuses, 'hero');
  for (const name of names) {
    const rule = name === undefined ? undefined : gearRules[name];
    if (rule) call(rule, 'hero');
  }
  for (const enemy of fight.enemies) {
    const rule = enemy.hp > 0 || also(enemy) ? ruleOfEnemy(enemy, cfg) : undefined;
    if (rule) call(rule, enemy.key);
  }
}

/** For { do: 'rule' } of skills and items. The rule is called from now on, first with fightStart. */
export function activateRule(turn: FightTurn, name: string): void {
  const rule = gearRules[name];
  if (!rule) throw new Error(`The rule "${name}" is not in combat/rules/gear.ts yet`);
  turn.fight.hero.data[ACTIVE + name] = true;
  rule.fightStart?.(turn, 'hero');
}
