import { useState } from 'preact/hooks';
import { nameOf, say } from '../../../config/text/index.ts';
import { fleePrice } from '../../engine/combat/flee.ts';
import { parseCell } from '../../engine/grid.ts';
import { redrawPrice } from '../../engine/handlers/map.ts';
import { counterOf, currentBoss } from '../../engine/lookup.ts';
import { typeOf } from '../../engine/map/roomType.ts';
import type { SeenCard, SeenRoom, SeenState } from '../../engine/map/seenState.ts';
import type { AnyRoomId, CellKey, Dir, Resource } from '../../engine/types.ts';
import { bossElement, colorOf, fighterName, fighterNote, matchOf } from '../describe.ts';
import { Drawing } from '../drawings/index.tsx';
import { useEngine, useGame, useText } from '../game.tsx';
import { Button, Panel } from '../kit/index.tsx';
import { ElementSign } from '../kit/Things.tsx';
import { GroundSign } from './Areas.tsx';
import { TILE_COLOR } from './MapPicture.tsx';
import { cardsAt, groundName, placeName, sidesOf, wayTo } from './places.ts';
import { RoomPicture } from './RoomPicture.tsx';

function Fact({ picture, title, children }: { picture?: preact.ComponentChildren; title: string; children?: preact.ComponentChildren }) {
  return <div class="fact">{picture ?? <span />}<div><strong>{title}</strong>{children && <p class="note">{children}</p>}</div></div>;
}

/** Special ground, tile and nest of a place. Also for the room where the hero is. */
export function PlaceFacts({ state, cell }: { state: SeenState; cell: CellKey }) {
  const t = useText();
  const { cfg } = useGame();
  const { map } = state;
  const [ground, tile, room] = [map.ground[cell], map.tiles[cell], map.rooms[cell]];
  const nest = room?.nest === undefined ? undefined : map.nests[room.nest];
  return (
    <>
      {tile && (
        <Fact
          picture={<Drawing id={`tile-${tile.kind}`} size={34} tint={TILE_COLOR[tile.kind]} />}
          title={tile.kind === 'shard' ? `${t.common.tile.shard}: ${t.common.element[tile.element]}` : t.common.tile[tile.kind]}
        >{t.map.tile[tile.kind](cfg)}. {!room && t.map.tileNote}</Fact>
      )}
      {ground && (
        <Fact picture={<svg width="34" height="34" viewBox="26 -58 32 32" aria-hidden="true"><GroundSign ground={ground} /></svg>} title={groundName(t, ground)}>
          {t.map.ground[ground.kind](cfg)}
        </Fact>
      )}
      {nest && <Fact title={t.map.nest[nest.kind]}>{nest.cleared ? t.map.nestCleared : t.map.nestReward[nest.kind](cfg)}</Fact>}
    </>
  );
}

function Enemies({ room }: { room: SeenRoom }) {
  const t = useText();
  const { cfg } = useGame();
  const { now } = useEngine();
  if (room.room === null) return <p class="note">{t.map.fogNote}</p>;
  if (room.safe) return null;
  if (room.enemies.length === 0) return <p class="note">{t.map.hidden}{room.room === 'minibossSanctum' && ` ${t.map.noFlee}`}</p>;
  // The enemies are those the player sees. Only curses and charms are read from the run.
  const price = fleePrice(now().state, room.enemies, cfg);
  return (
    <section class="enemies-inside" aria-label={t.map.enemies}>
      {room.enemies.map(({ id, element, rank, hp }, i) => (
        <div class="fact" key={i}>
          <Drawing id={id} size={52} tint={colorOf(element)} />
          <div>
            <strong>{fighterName(t, id)}</strong> <ElementSign element={element} size={18} />
            <p class="note">
              {t.common.rank(rank)} · {t.map.bring(t.common.element[counterOf(cfg, element)])}{hp !== undefined && ` · ${hp} HP`}<br />{fighterNote(t, cfg, id)}
            </p>
          </div>
        </div>
      ))}
      <p>{price ? t.map.flee(price.gold, price.energy) : t.map.noFlee}</p>
    </section>
  );
}

/** What entering costs, as the engine says: usually energy, HP with the Red Pact, sometimes nothing. */
export function useEnterPrice() {
  const t = useText();
  const { ask } = useEngine();
  return (cell: CellKey): string => {
    const { events, refusal } = ask({ type: 'enterRoom', cell });
    if (refusal) return t.common.refusal[refusal];
    // Everything after "moved" is what waits there, and is not for the player to know.
    const paid = new Map<Resource, number>();
    for (const event of events.slice(0, events.findIndex(({ type }) => type === 'moved'))) if (event.type === 'changed') paid.set(event.what, (paid.get(event.what) ?? 0) - event.amount);
    return [...paid].map(([what, amount]) => `${amount} ${t.common.resource[what as keyof typeof t.common.resource]}`).join(', ') || t.map.freeNow;
  };
}

interface Props {
  state: SeenState;
  cell: CellKey;
  card: number | null;
  onCard: (card: number) => void;
  onEnter: () => void;
  onBuild: () => void;
  onClose: () => void;
}

/** Which boss waits, and what helps against it. The card is chosen already, because there is no other. */
function BossCard({ state, card }: { state: SeenState; card: SeenCard }) {
  const t = useText();
  const { cfg } = useGame();
  const boss = currentBoss(state);
  const element = bossElement(cfg, boss);
  const { bring, avoid } = matchOf(cfg, element);
  return (
    <div class="card boss-card">
      <RoomPicture card={card} place="boss" />
      <div>
        <strong>{fighterName(t, boss)}</strong> <ElementSign element={element} size={20} />
        <span class="note">{t.map.bring(t.common.element[bring])}{avoid && <><br />{t.map.avoid(t.common.element[avoid])}</>}</span>
      </div>
    </div>
  );
}

/** What an opened door offers: 3 rooms seen from above, or only the boss room. */
function Cards({ state, cell, dir, card, onCard, onBuild }: Pick<Props, 'state' | 'cell' | 'card' | 'onCard' | 'onBuild'> & { dir: Dir }) {
  const t = useText();
  const { cfg } = useGame();
  const { send, why } = useEngine();
  /** The card under the mouse or with the focus. It is described before it is chosen. */
  const [near, setNear] = useState<number | null>(null);
  const facts = <PlaceFacts state={state} cell={cell} />;
  const drawn = cardsAt(state.map, dir);
  if (!drawn) return <><p class="note">{t.map.openNote}</p>{facts}<Button main reason={why({ type: 'openDoor', dir })} onClick={() => send({ type: 'openDoor', dir })}>{t.map.openDoor}</Button></>;
  if (drawn.cards[0]!.room === 'bossRoom') {
    return <><BossCard state={state} card={drawn.cards[0]!} /><p class="note">{t.map.bossCard}</p>{facts}<div class="build"><Button main onClick={onBuild}>{t.map.buildBoss}</Button></div></>;
  }
  const described = drawn.cards[near ?? card ?? -1];
  const redraw = { type: 'redraw', dir } as const;
  return (
    <>
      <div class="room-cards">
        {drawn.cards.map((one, i) => {
          const { room, type, doors } = one;
          const typeName = t.rooms.type[room ? typeOf(room, cfg) : type!];
          const name = room ? nameOf(t.rooms.room, room) : typeName;
          return (
            <div class="card-slot" key={`${drawn.redraws} ${i}`}>
              <button
                type="button" class="card" aria-pressed={card === i} aria-describedby="about-room" aria-label={`${room ? `${name} ` : ''}${typeName}. ${sidesOf(t, doors)}`}
                onClick={() => onCard(i)} onMouseEnter={() => setNear(i)} onMouseLeave={() => setNear(null)} onFocus={() => setNear(i)} onBlur={() => setNear(null)}
              >
                <RoomPicture card={one} place={`card ${i}`} />
                <strong>{name}</strong>
                {room && <span class="note">{typeName}</span>}
              </button>
              {/* For fingers, which cannot point without pressing. */}
              <button type="button" class="about-button" aria-label={t.map.aboutRoom(name)} onClick={() => setNear(near === i ? null : i)}><span aria-hidden="true">i</span></button>
            </div>
          );
        })}
      </div>
      <p class="note about-room" id="about-room">{!described ? t.map.pickNote : described.room ? say(t.rooms.room[described.room].effect, cfg) : t.map.fogNote}</p>
      {facts}
      <div class="build">
        <Button reason={why(redraw)} onClick={() => { setNear(null); send(redraw); }}>{t.map.redraw}<small>{redrawPrice(drawn.redraws, cfg)} {t.common.resource.energy}</small></Button>
        <Button main reason={card === null ? t.map.chooseCard : null} onClick={onBuild}>{card !== null && t.map.build}</Button>
      </div>
    </>
  );
}

/** Another place than the one where the hero is. */
export function PlacePanel(props: Props) {
  const { state, cell, onEnter, onClose } = props;
  const t = useText();
  const { cfg } = useGame();
  const { send, why } = useEngine();
  const priceOf = useEnterPrice();
  const { map } = state;
  const room = map.rooms[cell];
  const way = wayTo(map, cell);
  const [[x, y], [hereX, hereY]] = [parseCell(cell), parseCell(map.player)];
  const chalk = state.gear.items.indexOf('chalkOfReturn');
  const isBossRoom = state.countdown <= 0 || (room?.room === 'bossRoom' && !room.entered);
  const fights = isBossRoom || !!room && !room.safe;
  const isFar = way?.kind === 'room' && way.way.length > 1;
  const goes = isFar ? (fights ? t.map.walkAndFight : t.map.walk) : fights ? t.map.fight : room?.entered ? t.map.goBack : t.map.enter;
  const byChalk = { type: 'useItemOnMap', item: chalk, cell } as const;

  return (
    <Panel title={way?.kind === 'door' ? (isBossRoom ? t.rooms.room.bossRoom.name : t.map.cards) : placeName(t, map, cell)} onClose={onClose} closeLabel={t.common.close}>
      <p class="note where">{t.map.where(x - hereX, y - hereY)}{room && ` · ${room.entered ? t.map.visited : t.map.newRoom} · ${sidesOf(t, room.doors)}`}</p>
      {way?.kind === 'door' && <Cards {...props} dir={way.dir} />}
      {room && way?.kind === 'room' && (
        <>
          {isBossRoom && <p class="warn">{t.map.bossWaits}</p>}
          <Button main reason={why({ type: 'enterRoom', cell })} onClick={onEnter}>{goes}<small>{priceOf(cell)}</small></Button>
        </>
      )}
      {room && !way && chalk >= 0 && room.entered && room.safe && (
        <Button reason={why(byChalk)} onClick={() => send(byChalk)}>{t.map.chalk}<small>{cfg.run.energy.enter} {t.common.resource.energy}</small></Button>
      )}
      {room?.room === 'bossRoom' && room.entered && !isBossRoom && <p>{t.map.bossGone}</p>}
      {room?.room && room.room !== 'bossRoom' && <p>{say(t.rooms.room[room.room as AnyRoomId].effect, cfg)}</p>}
      {room && !isBossRoom && <Enemies room={room} />}
      {way?.kind !== 'door' && <PlaceFacts state={state} cell={cell} />}
      {!room && !map.tiles[cell] && !map.ground[cell] && way?.kind !== 'door' && <p class="note">{t.map.emptyNote}</p>}
      {room && !way && <p class="note">{t.map.noWay}</p>}
    </Panel>
  );
}
