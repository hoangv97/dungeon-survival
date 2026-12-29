import type { ComponentChildren } from 'preact';
import type { SeenState } from '../../engine/map/seenState.ts';
import { say } from '../../../config/text/index.ts';
import { slotsFor } from '../../engine/gear/slots.ts';
import type { ItemId, OwnedCharm } from '../../engine/types.ts';
import { describeCharm, describeCurse, describeItem, describeSkill, describeTrophy, describeWeapon, styleNote } from '../describe.ts';
import { Drawing } from '../drawings/index.tsx';
import { useEngine, useGame, useText } from '../game.tsx';
import { Button } from '../kit/index.tsx';
import { Dialog } from '../kit/Dialog.tsx';
import { ElementSign, Thing } from '../kit/Things.tsx';

/** Who the hero is, and how they are doing in this run. */
function HeroNow({ state }: { state: SeenState }) {
  const t = useText();
  const { cfg } = useGame();
  const { gear, stats } = state;
  const { name, passive } = t.gear.hero[state.hero];
  const { style, rank } = gear.weapons[gear.inHand]!;
  const { resource } = t.common;
  const numbers: [name: string, value: string | number, color?: string][] = [
    [resource.hp, `${state.hp} / ${state.maxHp}`, 'hp'], [resource.mp, `${state.mp} / ${cfg.run.mp.max}`, 'mp'],
    [resource.energy, `${state.energy} / ${cfg.run.energy.max}`, 'energy'], [resource.gauge, `${state.gauge} / ${cfg.combat.finale.full}`],
    [t.map.weaponPower, cfg.weapons.power[rank - 1]!], [resource.gold, state.gold, 'gold'],
    [t.screens.roomsEntered, stats.roomsEntered], [t.screens.fightsWon, stats.fightsWon],
  ];
  return (
    <section class="bag-hero">
      <Drawing id={state.hero} size={110} tint="var(--text)" />
      <div>
        <h3>{name}</h3>
        <p>{say(passive, cfg)}</p>
        <p class="note">{t.gear.style[style]}: {styleNote(t, cfg, style)}</p>
      </div>
      <dl>{numbers.map(([what, value, color]) => <div key={what}><dt>{what}</dt><dd style={color && { color: `var(--${color})` }}>{value}</dd></div>)}</dl>
    </section>
  );
}

function Part({ title, count, note, children }: { title: string; count?: string; note?: string; children: ComponentChildren[] }) {
  const t = useText();
  return (
    <section>
      <h3>{title}{count && <small> {count}</small>}</h3>
      {note && <p class="note">{note}</p>}
      {children.length > 0 ? children : <p class="note">{t.map.nothing}</p>}
    </section>
  );
}

function Charm({ charm, index }: { charm: OwnedCharm; index: number }) {
  const t = useText();
  const { cfg } = useGame();
  const { send, why } = useEngine();
  const shown = describeCharm(t, cfg, charm);
  const mastery = charm.mastered ? t.map.mastered : t.map.mastery(charm.wins, cfg.charmRules.masteryWins);
  const action = { type: 'wearCharm', charm: index, worn: !charm.worn } as const;
  const refusal = charm.mastered ? null : why(action);
  return (
    <Thing shown={shown} facts={[...(charm.worn ? [t.map.worn] : []), mastery, ...shown.facts]}>
      {!charm.mastered && <Button reason={refusal && !charm.worn ? t.map.slotsUsed : refusal} onClick={() => send(action)}>{charm.worn ? t.map.takeOff : t.map.wear}</Button>}
    </Thing>
  );
}

function Item({ id, index, onChalk }: { id: ItemId; index: number; onChalk: () => void }) {
  const t = useText();
  const { cfg } = useGame();
  const { send, why } = useEngine();
  const isChalk = id === 'chalkOfReturn';
  const action = { type: 'useItemOnMap', item: index } as const;
  return (
    <Thing shown={describeItem(t, cfg, id)}>
      <Button reason={isChalk ? null : why(action)} onClick={() => (isChalk ? onChalk() : send(action))}>{t.map.use}</Button>
    </Thing>
  );
}

/** The hero, and everything they carry. */
export function Bag({ state, onClose, onChalk }: { state: SeenState; onClose: () => void; onChalk: () => void }) {
  const t = useText();
  const { cfg } = useGame();
  const { now } = useEngine();
  const { gear, shards, curses } = state;
  const of = (count: number, what: 'weapons' | 'skills' | 'items') => `${count} / ${slotsFor(now().state, cfg, what)}`;
  return (
    <Dialog title={t.map.bag} onClose={onClose} wide>
      <HeroNow state={state} />
      <div class="bag">
        <Part title={t.map.weapons} count={of(gear.weapons.length, 'weapons')}>
          {gear.weapons.map((weapon, i) => {
            const shown = describeWeapon(t, cfg, weapon);
            return <Thing key={i} shown={shown} facts={[...(i === gear.inHand ? [t.map.inHand] : []), ...shown.facts]} />;
          })}
        </Part>
        <Part title={t.map.skills} count={of(gear.skills.length, 'skills')}>{gear.skills.map((skill) => <Thing key={skill.id} shown={describeSkill(t, cfg, skill)} />)}</Part>
        <Part title={t.map.items} count={of(gear.items.length, 'items')}>{gear.items.map((id, i) => <Item key={i} id={id} index={i} onChalk={onChalk} />)}</Part>
        <Part title={t.map.charms} note={t.map.charmsNote(cfg.slots.charms, cfg.charmRules.masteryWins)}>{gear.charms.map((charm, i) => <Charm key={charm.id} charm={charm} index={i} />)}</Part>
        <Part title={t.map.shards} count={`${shards.length} / ${cfg.run.maxShards}`} note={t.map.shardsNote}>{shards.map((element, i) => <ElementSign key={i} element={element} size={28} />)}</Part>
        <Part title={t.map.trophies}>{gear.trophies.map((id) => <Thing key={id} shown={describeTrophy(t, cfg, id)} />)}</Part>
        <Part title={t.map.curses}>{curses.map((id) => <Thing key={id} shown={describeCurse(t, cfg, id)} />)}</Part>
      </div>
    </Dialog>
  );
}
