import type { ComponentChildren } from 'preact';
import type { SeenState } from '../../engine/map/seenState.ts';
import { slotsFor } from '../../engine/gear/slots.ts';
import type { ItemId, OwnedCharm } from '../../engine/types.ts';
import { describeCharm, describeCurse, describeItem, describeSkill, describeTrophy, describeWeapon } from '../describe.ts';
import { useEngine, useGame, useText } from '../game.tsx';
import { Button } from '../kit/index.tsx';
import { Dialog } from '../kit/Dialog.tsx';
import { ElementSign, Thing } from '../kit/Things.tsx';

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

/** Everything the hero carries. */
export function Bag({ state, onClose, onChalk }: { state: SeenState; onClose: () => void; onChalk: () => void }) {
  const t = useText();
  const { cfg } = useGame();
  const { now } = useEngine();
  const { gear, shards, curses } = state;
  const of = (count: number, what: 'weapons' | 'skills' | 'items') => `${count} / ${slotsFor(now().state, cfg, what)}`;
  return (
    <Dialog title={t.map.bag} onClose={onClose} wide>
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
