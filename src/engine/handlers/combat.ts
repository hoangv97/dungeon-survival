import { defend } from '../combat/defend.ts';
import { flee } from '../combat/flee.ts';
import { attack, breakShard, finale, reap, shoot, skill, swapWeapon, technique, useItem } from '../combat/heroActs.ts';
import { inFight } from '../combat/hooks.ts';
import type { CombatAction, Refusal, Turn } from '../types.ts';

/** Changes turn.state, or returns why the action is not possible. */
export function handleCombat(turn: Turn, action: CombatAction): Refusal | null {
  const { phase, fight } = turn.state;
  if (phase !== 'fight' || !fight) return 'onlyInFight';
  const fighting = inFight(turn);
  if (action.type === 'defend') return defend(fighting, action);
  if (fight.combo) return 'notYourTurn';
  switch (action.type) {
    case 'attack': return attack(fighting, action);
    case 'skill': return skill(fighting, action);
    case 'technique': return technique(fighting, action);
    case 'finale': return finale(fighting, action);
    case 'reap': return reap(fighting, action);
    case 'shoot': return shoot(fighting, action);
    case 'swapWeapon': return swapWeapon(fighting, action);
    case 'breakShard': return breakShard(fighting, action);
    case 'useItem': return useItem(fighting, action);
    case 'flee': return flee(fighting, action);
  }
}
