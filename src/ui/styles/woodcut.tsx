import { isSecond, Picture, useOutline } from '../drawings/Picture.tsx';
import type { BossId } from '../../engine/types.ts';
import { rngFor } from '../../engine/rng.ts';
import { ALL_DIRS, Backdrop, BossFrame, Burst, Clip, colors, Dial, doorAt, elements, FONTS, inkWall, onCircle, oneTint, pathOf, rough, tile, times, TURN, turned } from './parts.tsx';
import type { Point } from './parts.tsx';
import type { ArtStyle, Looks, RoomFrameProps } from './types.ts';

export const BONE = '#ece4d0';
export const INK = '#0a0908';
const RED = '#e2362b';

/** Cuts of a gouge: thin wedges from the edge towards the middle. */
const cuts = (name: string, count: number, from: number, to: number, x = 0, y = 0) => {
  const rng = rngFor('cuts', name);
  return times(count, (i) => {
    const angle = ((i + rng.next() * 0.5) / count) * TURN;
    const end = to + rng.next() * (from - to) * 0.45;
    return pathOf([onCircle(from, angle - 0.018, x, y), onCircle(from, angle + 0.018, x, y), onCircle(end, angle, x, y)]);
  }).join('');
};

const HALF = 60;
const GAP = 15;
/** Cuts along the walls, so the light seems to fall into the middle of the room. */
const SHADE = (() => {
  const rng = rngFor('shade');
  return ALL_DIRS.map((dir) => times(15, (i) => {
    const [x, long] = [-52 + i * 7.4 + rng.next() * 3, 6 + rng.next() * 9];
    const spots: Point[] = [[x - 1.1, -56], [x + 1.1, -56], [x, -56 + long]];
    return pathOf(spots.map(([a, b]): Point => (dir === 0 ? [a, b] : dir === 1 ? [-b, a] : dir === 2 ? [-a, -b] : [b, -a])));
  }).join('')).join('');
})();

/** A carved floor plan: thick uneven walls around a quiet floor. */
export function WoodRoom({ doors, open = [], entered, current, tint, place = '', children, mark = RED }: RoomFrameProps & { mark?: string }) {
  const lit = entered || current;
  const floor = lit ? '#38322a' : '#12100e';
  const wall = current ? mark : lit ? BONE : '#8f8878';
  return (
    <g>
      {open.map((dir) => <rect key={dir} transform={turned(dir)} x={-GAP} y="-65" width={GAP * 2} height="12" fill={floor} />)}
      <rect x={-HALF} y={-HALF} width={HALF * 2} height={HALF * 2} fill={floor} />
      <path d={SHADE} fill={lit ? INK : '#8f8878'} opacity={lit ? 0.8 : 0.3} />
      {tint && <path d="M-57 -57H-31L-57 -31Z" fill={tint} opacity={lit ? 1 : 0.6} />}
      {open.map((dir) => <path key={dir} transform={turned(dir)} d={`M${-GAP} -65V-57M${GAP} -65V-57`} stroke={wall} stroke-width="3.5" />)}
      {ALL_DIRS.map((dir) => (
        <g key={dir} transform={turned(dir)} fill="none" stroke={wall} stroke-linecap="square">
          <path d={inkWall(`${place}/${dir}`, HALF, doors.includes(dir) ? GAP : 0, 0.8)} stroke-width={current ? 7 : lit ? 5 : 3.5} />
          <path d={inkWall(`${place}/${dir}/in`, HALF - 3, doors.includes(dir) ? GAP : 0, 1.6)} stroke-width={current ? 4 : 2.5} />
        </g>
      ))}
      {children}
    </g>
  );
}

export const woodLayers: Looks = {
  shape: { fill: BONE, stroke: INK, strokeWidth: 1.5 },
  inside: { fill: INK, stroke: INK, strokeWidth: 0.8 },
  detail: { fill: 'none', stroke: INK, strokeWidth: 2.2 },
  light: { fill: RED, stroke: INK, strokeWidth: 0.6 },
  back: { fill: '#8c8474', stroke: INK, strokeWidth: 1.1 },
  pale: { fill: '#fffaf0', stroke: INK, strokeWidth: 1.1 },
  shade: { fill: 'url(#woodcut-cuts)', stroke: 'none', strokeWidth: 0 },
  shine: { fill: 'none', stroke: 'none', strokeWidth: 0 },
};

/** Half of the figure lies in shadow, cut with hatching. */
function Shaded({ boss, share }: { boss: BossId; share: number }) {
  const hatch = times(30, (i): Point[] => [[64, i * 2.6 - 8], [40 + ((i * 7) % 9), i * 2.6 - 2], [64, i * 2.6 - 6.7]]);
  return <Clip path={useOutline(boss, isSecond(share))}><path d={hatch.map((points) => pathOf(points)).join('')} fill={INK} /></Clip>;
}
const GASHES: Point[][] = [
  [[8, 40], [44, 12], [56, 8], [46, 16]], [[60, 52], [26, 30], [12, 24], [24, 33]], [[10, 60], [40, 40], [58, 34], [42, 44]],
  [[20, 4], [34, 26], [38, 40], [31, 28]], [[62, 24], [36, 46], [20, 62], [33, 44]], [[4, 26], [30, 44], [50, 62], [27, 47]],
  [[52, 2], [40, 30], [36, 58], [37, 28]], [[2, 50], [34, 54], [62, 44], [36, 50]],
];

/** Shadow is cut with thin slanted lines. */
export const WoodDefs = () => (
  <pattern id="woodcut-cuts" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><path d="M0 1.2H2.4" stroke={INK} stroke-width="1" /></pattern>
);

export const woodcut: ArtStyle = {
  id: 'woodcut',
  name: 'B · Woodcut',
  rough: false,
  // The only place with other colors than red, because they say what to press.
  answers: { dodge: '#8dbcf0', parry: '#f0c04e' },
  colors: colors('#0a0908', '#161412', '#221f1b', '#6d675b', '#f1ead9', '#bcb4a2', '#f1ead9', '#ff6a5c', '#ff7466', '#c9c2b2', '#e8d9a8', '#dccb9a'),
  // Pale printing inks. The symbol of an element matters more than its color here.
  elements: elements('#ff7a68', '#cfdde4', '#efe2a6', '#c2cfa4', '#dcc0dc', '#fffaf0', '#a59fb0'),
  fonts: FONTS.gothic,
  layers: woodLayers,
  rooms: { ...oneTint(BONE), threat: RED },
  roomPicture: { opacity: 0.45 },
  ground: {
    element: { fill: '#1b1815', edge: '#ece4d0', dash: '0.1 9' },
    blood: { fill: '#3d0f0b', edge: '#e2362b' },
    rift: { fill: '#211e1a', edge: '#d2c9b4', dash: '14 8' },
    fog: { fill: '#2d2a25', edge: '#a39b8a', dash: '4 9' },
    collapse: { fill: '#2a2621', edge: '#7d7566' },
  },
  button: { background: '#161412', border: '3px solid #ece4d0', radius: '2px 5px 3px 6px', shadow: 'inset 0 0 0 3px #0a0908, inset 0 0 0 4px #6d675b' },
  mainButton: { background: 'repeating-linear-gradient(115deg, #7a1510 0 7px, #651009 7px 9px)', border: '3px solid #ece4d0', radius: '2px 5px 3px 6px', shadow: 'inset 0 0 0 3px #0a0908' },
  panel: { background: '#161412', border: '4px solid #ece4d0', radius: '3px 6px 4px 7px', shadow: 'inset 0 0 0 4px #0a0908, inset 0 0 0 5px #6d675b' },
  title: { shadow: '2px 2px 0 #a3211a', transform: 'none', spacing: '0' },
  Defs: WoodDefs,
  Background: () => (
    <Backdrop background={`${tile(220, 90, "<g fill='none' stroke='#ece4d0' stroke-width='1.2' opacity='.085'><path d='M0 9Q60 2 110 10T220 9M0 24Q50 30 100 20T220 24M0 40Q70 26 120 42T220 40M0 56Q50 64 110 54T220 56M0 72Q60 62 120 76T220 72M84 42q24 -12 48 0q-24 12 -48 0M96 42q12 -6 24 0q-12 6 -24 0'/></g>")}, #0a0908`} />
  ),
  Floor: () => (
    <>
      <rect x="-64" y="-64" width="128" height="128" fill="#080706" />
      <rect x="-61" y="-61" width="122" height="122" rx="4" fill="#1b1815" />
      <path d="M-44 -40l16 -5l-15 3ZM18 -48l11 4l-12 -2ZM30 8l15 -5l-14 7ZM-20 22l12 3l-13 -1ZM-48 40l9 -4l-8 6ZM12 44l17 -3l-16 5ZM-6 -14l8 -3l-7 5Z" fill="#ece4d0" opacity="0.13" />
    </>
  ),
  RoomFrame: WoodRoom,
  Door: ({ dir, chosen }) => doorAt(dir, <>
    <path d="M-25 -48L-23 -76L-8 -79L9 -76L24 -78L26 -48Z" fill={RED} opacity="0.4" />
    <path d="M-16 -56L-15 -66L16 -65L15 -55Z" fill={chosen ? BONE : RED} stroke={INK} stroke-width="2.5" /><path d="M-5 -65V-56M5 -65V-56" stroke={INK} stroke-width="2" />
  </>),
  Countdown: ({ left, total, size }) => (
    <Dial size={size}>
      {times(total, (i) => <path key={i} d={pathOf([onCircle(27, (i / total) * TURN - 0.11), onCircle(i < left ? 50 : 32, (i / total) * TURN), onCircle(27, (i / total) * TURN + 0.11)])} fill={i < left ? BONE : '#6d675b'} />)}
      <circle r="25" fill={left > 0 ? BONE : RED} />
      {/* The moon covers the sun. */}
      <circle cx={(left / total) * 46} r="23.5" fill={INK} stroke={BONE} stroke-width="1" />
    </Dial>
  ),
  BossPicture: ({ boss, share, size, tint }) => (
    <BossFrame size={size} tint={tint}>
      <path d={rough('boss', [[-4, -6], [68, -6], [68, 68], [-4, 68]], 1.6, 12)} fill={INK} stroke={BONE} stroke-width="1.6" />
      <Clip path="M-2 -4H66V66H-2Z"><path d={cuts('halo', 70, 62, 22, 32, 28)} fill={BONE} opacity="0.8" /></Clip>
      <g stroke={INK} stroke-width="5" stroke-linejoin="round"><path d={useOutline(boss, isSecond(share))} fill={INK} /></g>
      <Picture id={boss} second={isSecond(share)} layers={woodLayers} thin={0.45} />
      <Shaded boss={boss} share={share} />
      {GASHES.slice(0, Math.round((1 - share) * GASHES.length)).map((points, i) => <path key={i} d={pathOf(points)} fill={RED} stroke={INK} stroke-width="0.7" />)}
    </BossFrame>
  ),
  HitEffect: ({ kind, result }) => <Burst kind={kind} result={result} look={{ perfect: BONE, good: '#bcb4a2', miss: RED, edge: INK }} />,
};
