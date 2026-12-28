import { useState } from 'preact/hooks';
import { say } from '../../../config/text/index.ts';
import type { Text } from '../../../config/text/index.ts';
import type { SeenRoom, SeenState } from '../../engine/map/seenState.ts';
import { typeOf } from '../../engine/map/roomType.ts';
import { choiceRefusal } from '../../engine/rooms/events.ts';
import { priceNow } from '../../engine/rooms/shop.ts';
import { actIsOver } from '../../engine/run/settle.ts';
import type { Action, AnyRoomId, Effect, EventId, RoomContent } from '../../engine/types.ts';
import { describeCharm, describeCurse, describeItem, describeSkill, describeStock, describeWeapon } from '../describe.ts';
import { useEngine, useGame, useText } from '../game.tsx';
import { Button, Panel } from '../kit/index.tsx';
import { Thing } from '../kit/Things.tsx';
import { PlaceFacts } from './PlacePanel.tsx';

/** A button for an action. If the engine refuses it, the button says why. */
export function ActButton({ action, children, main, reason }: { action: Action; children: preact.ComponentChildren; main?: boolean; reason?: string | null }) {
  const { send, why } = useEngine();
  return <Button main={main} reason={reason ?? why(action)} onClick={() => send(action)}>{children}</Button>;
}

function EmberRest({ state }: { state: SeenState }) {
  const t = useText();
  const { cfg } = useGame();
  return (
    <>
      <ActButton main action={{ type: 'useRoom', choice: 'heal' }}>{t.map.heal(cfg.roomEffects.emberRest.heal)}</ActButton>
      {state.gear.skills.length > 0 && <h3>{t.map.upgrade}</h3>}
      {state.gear.skills.map((skill, index) => {
        const after = describeSkill(t, cfg, { ...skill, upgraded: true });
        return (
          <Thing key={skill.id} shown={describeSkill(t, cfg, skill)}>
            {!skill.upgraded && <p class="note then">{t.map.upgradeThen}: {after.facts[0]}. {after.note}</p>}
            <ActButton action={{ type: 'useRoom', choice: 'upgrade', index }}>{t.map.upgradeOne}</ActButton>
          </Thing>
        );
      })}
    </>
  );
}

function Forge({ state }: { state: SeenState }) {
  const t = useText();
  const { cfg } = useGame();
  const { weapons } = state.gear;
  const shards = [...new Set(state.shards)];
  return (
    <>
      <p>{t.map.forge(cfg.roomEffects.elementForge.shards)}</p>
      {shards.length === 0 && <p class="note">{t.common.refusal.noShard}</p>}
      {weapons.map((weapon, index) => (
        <Thing key={index} shown={describeWeapon(t, cfg, weapon)}>
          {shards.map((element) => <ActButton key={element} action={{ type: 'useRoom', index, shard: state.shards.indexOf(element) }}>{t.common.element[element]}</ActButton>)}
        </Thing>
      ))}
    </>
  );
}

function Shop({ state, shop, sells }: { state: SeenState; shop: Extract<RoomContent, { kind: 'shop' }>; sells: boolean }) {
  const t = useText();
  const { cfg } = useGame();
  const { now } = useEngine();
  const { gear } = state;
  return (
    <>
      <h3>{t.map.buy}</h3>
      {shop.stock.map((one, stock) => {
        const price = priceNow(now().state, shop, one, cfg);
        return (
          <Thing key={stock} shown={describeStock(t, cfg, one)}>
            <ActButton action={{ type: 'buy', stock }} reason={one.sold ? t.map.sold : null}>{one.sold ? '—' : price === 0 ? t.map.free : `${price} ${t.common.resource[one.pay]}`}</ActButton>
          </Thing>
        );
      })}
      {sells && (
        <>
          <h3>{t.map.sell}</h3>
          {gear.weapons.map((weapon, index) => <Thing key={`w${index}`} shown={describeWeapon(t, cfg, weapon)}><ActButton action={{ type: 'sell', kind: 'weapon', index }}>+{cfg.shop.sellFor} {t.common.resource.gold}</ActButton></Thing>)}
          {gear.charms.map((charm, index) => <Thing key={charm.id} shown={describeCharm(t, cfg, charm)}><ActButton action={{ type: 'sell', kind: 'charm', index }}>+{cfg.shop.sellFor} {t.common.resource.gold}</ActButton></Thing>)}
        </>
      )}
    </>
  );
}

const asks = (effects: Effect[], rule: string) => effects.some((effect) => effect.do === 'rule' && effect.rule === rule);

function Event({ state, event, chosen }: { state: SeenState; event: EventId; chosen?: number }) {
  const t = useText();
  const { cfg } = useGame();
  const { now, send, why } = useEngine();
  /** A choice that needs one more thing: which item or skill. */
  const [open, setOpen] = useState<number | null>(null);
  const { story, choices } = t.events.event[event] as { story: string; choices: Text[] };
  if (chosen !== undefined) return <><p class="story">{story}</p><p>{t.map.chosen} {say(choices[chosen]!, cfg)}</p></>;
  return (
    <>
      <p class="story">{story}</p>
      {cfg.events[event]!.choices.map((choice, i) => {
        const refusal = choiceRefusal(now().state, choice, cfg);
        const items = asks(choice.effects, 'giveItem');
        const skills = asks(choice.effects, 'copySkill');
        const action = (index?: number): Action => ({ type: 'chooseEvent', choice: i, index });
        return (
          <div key={i} class="choice-block">
            <Button reason={refusal && t.common.refusal[refusal]} onClick={() => (items || skills ? setOpen(open === i ? null : i) : send(action()))}>{say(choices[i]!, cfg)}</Button>
            {open === i && !refusal && (
              <div class="choice-more">
                <h3>{items ? t.map.whichItem : t.map.whichSkill}</h3>
                {items && state.gear.items.map((id, index) => <Button key={index} reason={why(action(index))} onClick={() => send(action(index))}>{describeItem(t, cfg, id).name}</Button>)}
                {skills && state.gear.skills.map((skill, index) => <Button key={skill.id} reason={why(action(index))} onClick={() => send(action(index))}>{describeSkill(t, cfg, skill).name}</Button>)}
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}

function Gambler({ game }: { game: Extract<RoomContent, { kind: 'gambler' }> }) {
  const t = useText();
  const { bets, tries, chance, times } = useGame().cfg.roomEffects.gambler;
  return (
    <>
      {game.lastWon !== undefined && <p>{game.lastWon ? t.map.betWon : t.map.betLost}</p>}
      <p class="note">{t.map.betNote(chance, times, tries - game.bets)}</p>
      <div class="row">{bets.map((gold) => <ActButton key={gold} action={{ type: 'bet', gold }}>{t.map.bet(gold)}</ActButton>)}</div>
    </>
  );
}

/** What can be done in a safe peaceful room. */
function RoomUse({ state, room }: { state: SeenState; room: SeenRoom }) {
  const t = useText();
  const { cfg } = useGame();
  const { content } = room;
  if (content?.kind === 'shop') return <Shop state={state} shop={content} sells={room.room === 'nightPeddler'} />;
  if (content?.kind === 'event') return <Event state={state} event={content.event} chosen={content.chosen} />;
  if (room.used) return typeOf(room.room!, cfg) === 'path' ? null : <p class="note">{t.map.nothingLeft}</p>;
  if (content?.kind === 'gambler') return <Gambler game={content} />;
  switch (room.room) {
    case 'emberRest': return <EmberRest state={state} />;
    case 'elementForge': return <Forge state={state} />;
    case 'quietChapel': return <><p>{t.map.removeCurse}</p>{state.curses.map((curse, index) => <Thing key={curse} shown={describeCurse(t, cfg, curse)}><ActButton action={{ type: 'useRoom', index }}>{t.map.remove}</ActButton></Thing>)}</>;
    case 'armory': case 'skillShrine': case 'charmReliquary': return <ActButton main action={{ type: 'useRoom' }}>{t.map.look}</ActButton>;
    case 'altarOfHaste': return <><p class="note">{t.map.hasteNote}</p><ActButton action={{ type: 'useRoom' }}>{t.map.haste(cfg)}</ActButton></>;
    case 'cursedThrone': return <><p class="note">{t.map.throneNote}</p><ActButton action={{ type: 'useRoom' }}>{t.map.throne}</ActButton></>;
    default: return null;
  }
}

/** The room where the hero is. */
export function HerePanel({ state }: { state: SeenState }) {
  const t = useText();
  const { cfg } = useGame();
  const { send } = useEngine();
  const room = state.map.rooms[state.map.player]!;
  if (actIsOver(state)) {
    return (
      <Panel title={t.map.actDone}>
        <p>{t.map.actDoneNote}</p>
        <Button main onClick={() => send({ type: 'continueToNextAct' })}>{t.map.nextAct(state.act + 1)}</Button>
      </Panel>
    );
  }
  const use = room.safe && <RoomUse state={state} room={room} />;
  return (
    <Panel title={t.rooms.room[room.room as AnyRoomId].name}>
      <p class="note">{say(t.rooms.room[room.room as AnyRoomId].effect, cfg)}</p>
      {state.energy < cfg.run.energy.enter && (
        <>
          <p class="note">{t.map.faceBossNote(cfg)}</p>
          <Button main onClick={() => send({ type: 'faceBoss' })}>{t.map.faceBoss}</Button>
        </>
      )}
      {use}
      <PlaceFacts state={state} cell={state.map.player} />
      {(room.used || state.phase === 'map') && <p>{t.map.chooseWay}</p>}
    </Panel>
  );
}
