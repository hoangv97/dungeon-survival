import { useState } from 'preact/hooks';
import type { SeenState } from '../../engine/map/seenState.ts';
import type { Loot } from '../../engine/types.ts';
import { colorOf, describeLoot } from '../describe.ts';
import { Drawing } from '../drawings/index.tsx';
import { useEngine, useGame, useText } from '../game.tsx';
import { Button, Panel } from '../kit/index.tsx';
import { ElementSign, Thing } from '../kit/Things.tsx';

/** What the hero has of the same kind, in the order the engine counts them. */
function owned({ gear, shards }: SeenState, kind: Loot['kind']): Loot[] {
  switch (kind) {
    case 'weapon': return gear.weapons.map((weapon) => ({ kind, weapon }));
    case 'skill': return gear.skills.map((skill) => ({ kind, skill }));
    case 'charm': return gear.charms.map((charm) => ({ kind, charm }));
    case 'item': return gear.items.map((item) => ({ kind, item }));
    case 'trophy': return gear.trophies.map((trophy) => ({ kind, trophy }));
    case 'shard': return shards.map((element) => ({ kind, element }));
  }
}

function Replace({ state, loot }: { state: SeenState; loot: Loot }) {
  const t = useText();
  const { cfg } = useGame();
  const { send } = useEngine();
  return (
    <Panel title={t.map.full}>
      <p>{t.map.fullNote}</p>
      <h3>{t.map.isNew}</h3>
      <Thing shown={describeLoot(t, cfg, loot)}><Button onClick={() => send({ type: 'replaceGear' })}>{t.map.refuse}</Button></Thing>
      <h3>{t.map.giveUp}</h3>
      {owned(state, loot.kind).map((one, giveUp) => (
        <Thing key={giveUp} shown={describeLoot(t, cfg, one)}><Button onClick={() => send({ type: 'replaceGear', giveUp })}>{t.map.giveUp}</Button></Thing>
      ))}
    </Panel>
  );
}

/** Must be answered before anything else. */
export function LootPanel({ state }: { state: SeenState }) {
  const t = useText();
  const { cfg } = useGame();
  const { send } = useEngine();
  const [chosen, setChosen] = useState<number | null>(null);
  if (state.replacing) return <Replace state={state} loot={state.replacing} />;
  const { choices, refuseGold } = state.offer!;
  return (
    <Panel title={t.map.offer[choices[0]!.kind]}>
      <div class="offer">
        {choices.map((loot, i) => {
          const { name, note, facts, picture, element } = describeLoot(t, cfg, loot);
          return (
            <button type="button" class="card" key={i} aria-pressed={chosen === i} onClick={() => setChosen(i)}>
              <Drawing id={picture} size={56} tint={colorOf(element)} />
              <span>
                <strong>{name}</strong>{element && <> <ElementSign element={element} size={18} name={loot.kind === 'skill'} /></>}
                {facts.length > 0 && <span class="facts note">{facts.join(' · ')}</span>}
                <span class="note">{note}</span>
              </span>
            </button>
          );
        })}
      </div>
      <div class="row">
        <Button main reason={chosen === null ? t.map.chooseFirst : null} onClick={() => send({ type: 'chooseOffer', choice: chosen! })}>{t.map.take}</Button>
        <Button onClick={() => send({ type: 'refuseOffer' })}>{refuseGold > 0 ? t.map.refuseGold(refuseGold) : t.map.refuse}</Button>
      </div>
    </Panel>
  );
}
