import type { AnyRoomId, CharmId, CurseId, Element, FighterId, HeroId, ItemId, SkillId, TileKind, TrophyId, WeaponStyle } from '../../engine/types.ts';
import type { LayerName, SoftName } from '../styles/types.ts';

/** Elements and tiles have a prefix, because some share a name with other things. */
export type ThingId = WeaponStyle | SkillId | CharmId | ItemId | TrophyId | CurseId | `element-${Element}` | `tile-${TileKind}`;
export type DrawingId = AnyRoomId | FighterId | HeroId | ThingId;

/** What a part of a picture is made of. The style decides how each looks. */
export type Tone = LayerName | SoftName;
/** The parts of a picture from back to front, each an SVG path in a box of 64 × 64 units. */
export type Parts = [Tone, string][];
