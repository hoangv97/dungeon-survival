import type { OwnDrawings } from '../drawings/own.ts';
import type { ComponentChildren, FunctionComponent } from 'preact';
import type { BossId, Dir, Element, GroundKind, HitKind, RoomType, TimingResult } from '../../engine/types.ts';

/** "plain" is for building and testing. The others are the art directions of RULE.md section 17, in its order. */
/** A new style starts here: see docs/DESIGNS.md. */
export const STYLE_IDS = [
  'plain', 'glass', 'woodcut', 'neon', 'abyss', 'glassWoodcut', 'drownedGlass', 'lacquer', 'shadow', 'manuscript', 'kintsugi', 'stars', 'paperCult', 'campfire',
] as const;
export type StyleId = (typeof STYLE_IDS)[number];

/** Drawings are made of these layers and have no colors. The style decides how each looks. */
export const LAYERS = ['shape', 'inside', 'detail', 'light'] as const;
export type LayerName = (typeof LAYERS)[number];
/**
 * More tones for figures and rooms. A style may leave them out: see Picture.tsx for what is used then.
 * back: parts further away. pale: faces, bones, metal. shade and shine: soft shadow and light. volume: laid over every solid part.
 */
export type SoftName = 'back' | 'pale' | 'shade' | 'shine' | 'volume';
export type Looks = Record<LayerName, LayerLook> & Partial<Record<SoftName, LayerLook>>;
export interface LayerLook {
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity?: number;
  dash?: string;
  /** A wide soft line behind it. */
  glow?: { color: string; width: number };
  /** An SVG marker for every corner, such as "url(#stars-dot)". */
  marker?: string;
}

/** CSS values of a button or panel. */
export interface Surface {
  background: string;
  border: string;
  radius: string;
  shadow: string;
}

export const COLORS = [
  'void', 'panel', 'raised', 'line', 'text', 'soft', 'accent', 'danger', 'hp', 'mp', 'energy', 'gold',
] as const;
export type ColorName = (typeof COLORS)[number];

/** One map cell is this many units wide in every style. */
export const CELL = 128;

export interface RoomFrameProps {
  doors: Dir[];
  entered: boolean;
  current: boolean;
  /** Doors that lead into the next room. The way reaches the border of the cell there. */
  open?: Dir[];
  /** The cell, so that not every wall is uneven in the same way. */
  place?: string;
  /** Usually rooms[type] of the style. */
  tint?: string;
  children?: ComponentChildren;
}

/** Everything an art style must provide. The build fails if a part is missing. */
export interface ArtStyle {
  id: StyleId;
  /** For developers. */
  name: string;
  /** Not finished: shown in the style lab, not to players. */
  rough: boolean;
  /** Six-digit hex colors. void, panel and raised are backgrounds; text, soft and all others are readable on them. line is only for decoration. */
  colors: Record<ColorName, string>;
  elements: Record<Element, string>;
  fonts: { title: string; text: string };
  /** Colors here may use var(--tint, …): the element of an enemy, or the kind of a room. */
  layers: Looks;
  /** Own versions of single drawings. All others are the shared ones in src/ui/drawings. */
  drawings?: OwnDrawings;
  /** Other looks for the 7 element symbols, when "layers" would hide their color. */
  elementLayers?: Record<LayerName, LayerLook>;
  /** CSS colors. "color always means an element" is possible: give all rooms the same. */
  rooms: Record<RoomType, string>;
  /** How strongly pictures of rooms on the map show, from 0 to 1. "tint" gives all of them one color. */
  roomPicture?: { opacity: number; tint?: string };
  ground: Record<GroundKind, { fill: string; edge: string; dash?: string }>;
  /** The colors of the two answers to an attack: a blue and a gold. Missing means "mp" and "energy" of this style. */
  answers?: { dodge: string; parry: string };
  button: Surface;
  mainButton: Surface;
  panel: Surface;
  /** CSS values for titles. */
  title: { shadow: string; transform: 'none' | 'uppercase'; spacing: string };
  /** Gradients, patterns and markers, used as url(#id). Every id starts with that of the style, because 2 styles can be on one page. */
  Defs: FunctionComponent;
  Background: FunctionComponent;
  /** What rooms stand on: one cell around 0,0, repeated over the whole map. */
  Floor?: FunctionComponent;
  /** Walls with gaps for doors, drawn around 0,0 in map units. */
  RoomFrame: FunctionComponent<RoomFrameProps>;
  /** A door that can be opened, on one side of a room at 0,0. */
  Door: FunctionComponent<{ dir: Dir; chosen: boolean }>;
  Countdown: FunctionComponent<{ left: number; total: number; size?: number }>;
  /** Shows by its picture how much HP a boss has left, from 0 to 1. */
  BossPicture: FunctionComponent<{ boss: BossId; share: number; size: number; tint?: string }>;
  /** Plays once. Give it a new key to play it again. */
  HitEffect: FunctionComponent<{ kind: HitKind; result: TimingResult }>;
}
