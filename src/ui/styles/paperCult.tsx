import { rngFor } from '../../engine/rng.ts';
import { BOSS_DRAWINGS } from '../drawings/bosses.ts';
import { HERO_DRAWINGS } from '../drawings/heroes.ts';
import type { Parts } from '../drawings/types.ts';
import { isSecond, Picture, useOutline } from '../drawings/Picture.tsx';
import type { BossId } from '../../engine/types.ts';
import { Backdrop, BossFrame, Burst, Clip, colors, Dial, doorAt, elementLook, elements, mix, onCircle, pathOf, tile, times, TURN, turned, wallsOf } from './parts.tsx';
import type { Point } from './parts.tsx';
import type { ArtStyle, Looks, RoomFrameProps } from './types.ts';
import { woodcut } from './woodcut.tsx';

const BONE = '#f2ead9';
const INK = '#1c1419';
const CRIMSON = '#e0242a';
const PLUM = '#6e355e';
const CANDLE = '#ffd08a';

const layers: Looks = {
  // Bone-white paper with a touch of the element, and a pale edge where it was cut out.
  shape: { fill: mix(`var(--tint, ${BONE})`, 0.42, BONE), stroke: INK, strokeWidth: 3, glow: { color: BONE, width: 7 } },
  inside: { fill: INK, stroke: INK, strokeWidth: 0.8 },
  detail: { fill: 'none', stroke: INK, strokeWidth: 2.6 },
  light: { fill: CRIMSON, stroke: INK, strokeWidth: 1 },
  back: { fill: mix(`var(--tint, ${PLUM})`, 0.4, PLUM), stroke: INK, strokeWidth: 1.6 },
  pale: { fill: '#fffaf0', stroke: INK, strokeWidth: 1.6 },
  shade: { fill: PLUM, stroke: 'none', strokeWidth: 0, opacity: 0.34 },
  shine: { fill: 'none', stroke: 'none', strokeWidth: 0 },
};

/** Hoods and helmets are dark here, because a white one would look like a real hate group. In these drawings it is the last "shape", or the one before it when a scarf lies on top. */
function darkHood(parts: Parts, scarf = 0): Parts {
  const shapes = parts.flatMap(([tone], i) => (tone === 'shape' ? [i] : []));
  const hood = shapes[shapes.length - 1 - scarf];
  return parts.map((part, i) => (i === hood ? ['back', part[1]] : part));
}

/** A ring of paper with teeth that point inwards. */
const ring = (r: number, teeth: number, x = 0, y = 0) =>
  times(teeth, (i) => pathOf([onCircle(r, (i / teeth) * TURN - 0.13, x, y), onCircle(r * 0.8, (i / teeth) * TURN, x, y), onCircle(r, (i / teeth) * TURN + 0.13, x, y)])).join('');

const HALF = 58;
const GAP = 15;
/** Thick smooth walls, as if cut from card. */
function CultRoom({ doors, open = [], entered, current, tint, children }: RoomFrameProps) {
  const lit = entered || current;
  const floor = current ? '#54354b' : lit ? '#443040' : '#211820';
  const wall = current ? CRIMSON : lit ? BONE : '#6a5563';
  const walls = wallsOf(doors, HALF, GAP);
  return (
    <g stroke-linecap="round" stroke-linejoin="round">
      {open.map((dir) => <rect key={dir} transform={turned(dir)} x={-GAP} y="-65" width={GAP * 2} height="12" fill={floor} />)}
      <rect x={-HALF} y={-HALF} width={HALF * 2} height={HALF * 2} rx="6" fill={floor} />
      {/* The light falls into the middle, and the card throws a shadow. */}
      {lit && <circle r="50" fill={current ? '#7d4668' : PLUM} opacity="0.4" />}
      {lit && <path d={`M${-HALF} ${-HALF + 7}H${HALF}M${-HALF + 7} ${-HALF}V${HALF}`} stroke={INK} stroke-width="8" opacity="0.4" />}
      {current && <g fill={CRIMSON}><circle r="47" fill="none" stroke={CRIMSON} stroke-width="3" /><path d={ring(47, 12)} /></g>}
      {tint && <path d="M-55 -55H-31L-55 -31Z" style={{ fill: tint }} opacity={lit ? 1 : 0.55} />}
      {open.map((dir) => <path key={dir} transform={turned(dir)} d={`M${-GAP} -65V-58M${GAP} -65V-58`} stroke={wall} stroke-width="5" fill="none" />)}
      <path d={walls} fill="none" stroke={INK} stroke-width={lit ? 13 : 9} />
      <path d={walls} fill="none" stroke={wall} stroke-width={lit ? 7 : 4} />
      {children}
    </g>
  );
}

/** Tears in the paper: dark, with a torn white edge. */
const TEARS: Point[][] = times(8, (i) => {
  const rng = rngFor('tear', i);
  const left = i % 2 === 0;
  const y = 8 + ((i * 23) % 50);
  const long = 26 + rng.next() * 16;
  const at = (share: number, off: number): Point => [left ? share * long : 64 - share * long, y + share * 16 * (i % 3 === 0 ? -1 : 1) + off];
  return [at(-0.1, -3), at(0.25, -0.5 - rng.next()), at(0.45, -2.6), at(0.7, -0.4), at(1, 0.4), at(0.75, 1.5), at(0.5, 0.6), at(0.3, 2.8), at(-0.1, 3)];
});

function PaperBoss({ boss, share }: { boss: BossId; share: number }) {
  const second = isSecond(share);
  const outline = useOutline(boss, second);
  return (
    <>
      <g stroke-linejoin="round">
        {/* The shadow on the back wall, then the edge that was cut around it. */}
        <path d={outline} transform="translate(2.5 2)" fill="#0d080b" stroke="#0d080b" stroke-width="6" opacity="0.55" />
        <path d={outline} fill={BONE} stroke={BONE} stroke-width="5.4" />
      </g>
      <Picture id={boss} second={second} layers={{ ...layers, shape: { ...layers.shape, glow: undefined } }} thin={0.5} />
      <Clip path={outline}>
        {TEARS.slice(0, Math.round((1 - share) * TEARS.length)).map((points, i) => <path key={i} d={pathOf(points)} fill={INK} stroke="#fffaf0" stroke-width="0.9" stroke-linejoin="round" />)}
      </Clip>
    </>
  );
}

/** Cut-paper hills with thorns, one row. */
const thorns = (color: string, y: number, shift: number) =>
  `<path fill='${color}' d='M0 200V${y}Q${60 + shift} ${y - 46} 140 ${y - 6}L${150 + shift} ${y - 62}L${168 + shift} ${y}Q230 ${y - 34} 262 ${y - 4}L${276 + shift} ${y - 40}L${288 + shift} ${y + 4}Q330 ${y - 26} 360 ${y}V200Z'/>`;
const arches = "<path fill='#120c10' d='M0 0H240V26Q236 74 210 96Q206 40 120 34Q34 40 30 96Q4 74 0 26Z'/><path fill='none' stroke='#6e355e' stroke-opacity='.5' stroke-width='3' d='M0 30Q6 72 28 92Q36 34 120 28Q204 34 212 92Q234 72 240 30'/>";

export const paperCult: ArtStyle = {
  ...woodcut,
  id: 'paperCult',
  name: 'L · Paper cult',
  rough: true,
  answers: { dodge: '#86b8ff', parry: '#ffc65e' },
  colors: colors('#1c1419', '#271b23', '#34232f', '#6e355e', '#f2ead9', '#cbb8c0', '#ffd08a', '#ff8279', '#ff8279', '#a9c8f5', '#ffd08a', '#e8c77c'),
  elements: elements('#ff8a5c', '#9adcf5', '#ffdf6b', '#a6dc7c', '#e39af0', '#fff6dc', '#b3a5f2'),
  layers,
  drawings: { weaver: darkHood(HERO_DRAWINGS.weaver), archer: darkHood(HERO_DRAWINGS.archer, 1), templar: darkHood(HERO_DRAWINGS.templar), unwritten: darkHood(BOSS_DRAWINGS.unwritten) },
  elementLayers: elementLook(INK),
  rooms: { path: '#a3909b', threat: CRIMSON, haven: '#a6dc7c', arsenal: CANDLE, market: '#e8c77c', fate: '#c07bd0', rite: '#8f7fd8', omen: '#8fb4e8' },
  roomPicture: { opacity: 0.6 },
  ground: {
    element: { fill: '#2b1f29', edge: '#cbb8c0', dash: '0.1 9' },
    blood: { fill: '#4a1019', edge: CRIMSON },
    rift: { fill: '#2f2340', edge: '#b3a5f2', dash: '14 8' },
    fog: { fill: '#3a3038', edge: '#a3909b', dash: '4 9' },
    collapse: { fill: '#33271f', edge: '#a58258' },
  },
  button: { background: '#34232f', border: `3px solid ${BONE}`, radius: '14px', shadow: `0 0 0 3px ${INK}, 0 6px 0 3px #0d080b` },
  mainButton: { background: 'linear-gradient(#b3181f, #97131a)', border: `3px solid ${BONE}`, radius: '14px', shadow: `0 0 0 3px ${INK}, 0 6px 0 3px #0d080b, inset 0 0 0 2px ${CRIMSON}` },
  panel: { background: '#271b23', border: `3px solid ${BONE}`, radius: '16px', shadow: `0 0 0 4px ${INK}, 0 8px 0 4px #0d080b, inset 0 0 0 3px ${PLUM}` },
  title: { shadow: '3px 3px 0 #97131a', transform: 'none', spacing: '0.01em' },
  Defs: () => <radialGradient id="paperCult-glow"><stop offset="0" stop-color="#a14a80" /><stop offset="1" stop-color="#2b1a28" /></radialGradient>,
  Background: () => (
    <Backdrop background={[
      `${tile(240, 100, arches)} top center / auto repeat-x`,
      `${tile(360, 200, thorns('#120c10', 150, 0))} bottom center / auto repeat-x`,
      `${tile(360, 200, thorns('#3d2036', 110, 30))} bottom left 90px / auto repeat-x`,
      'radial-gradient(70% 60% at 50% 45%, #542a48, transparent)', INK,
    ].join(', ')} />
  ),
  Floor: () => (
    <>
      <rect x="-64" y="-64" width="128" height="128" fill="#120c10" />
      <rect x="-61" y="-61" width="122" height="122" rx="10" fill="#2a1d27" />
      <path d="M-46 34q6 -14 12 0ZM-34 34q4 -9 8 0ZM26 -30q6 -14 12 0ZM18 -30q3 -8 7 0ZM34 48q4 -10 9 0Z" fill="#4a2c42" />
    </>
  ),
  RoomFrame: CultRoom,
  Door: ({ dir, chosen }) => doorAt(dir, <>
    <circle cy="-63" r="19" fill={CANDLE} opacity="0.35" />
    <path d="M-16 -53V-62Q-16 -73 0 -75Q16 -73 16 -62V-53Z" fill={chosen ? BONE : CRIMSON} stroke={INK} stroke-width="3.5" stroke-linejoin="round" />
    <path d="M0 -71Q5 -64 0 -58Q-5 -64 0 -71Z" fill={chosen ? CRIMSON : CANDLE} />
  </>),
  // A candle for every room that is left, around a ring.
  Countdown: ({ left, total, size }) => (
    <Dial size={size}>
      <circle r="49" fill={INK} stroke={left > 0 ? CRIMSON : BONE} stroke-width="2.5" />
      <circle r="24" fill={left > 0 ? CRIMSON : '#120c10'} stroke={BONE} stroke-width="2" /><path d={ring(24, 9)} fill={left > 0 ? INK : CRIMSON} />
      {times(total, (i) => {
        const on = i < left;
        return (
          <g key={i} transform={`rotate(${(i / total) * 360}) translate(0 -36)`}>
            <path d={on ? 'M-2.4 6V-1H2.4V6Z' : 'M-2.4 6V3H2.4V6Z'} fill={on ? BONE : '#7a6672'} />
            {on && <path d="M0 -9Q4 -4 0 -1Q-4 -4 0 -9Z" fill={CANDLE} />}
          </g>
        );
      })}
    </Dial>
  ),
  BossPicture: ({ boss, share, size, tint }) => (
    <BossFrame size={size} tint={tint}>
      <path d="M-5 69V14Q-5 -7 32 -7T69 14V69Z" fill="url(#paperCult-glow)" stroke={BONE} stroke-width="1.6" />
      <circle cx="32" cy="29" r="29" fill="none" stroke={CRIMSON} stroke-width="1.8" /><path d={ring(29, 16, 32, 29)} fill={CRIMSON} />
      {/* The clearing it stands in, in front of and behind it. */}
      <path d="M-4 68V50L2 40L6 54L13 47L16 60H48L52 46L58 54L63 38L68 50V68Z" fill="#3d2036" />
      <PaperBoss boss={boss} share={share} />
      <path d="M-4 68V63Q6 60 12 65L16 57L20 66Q32 63 44 66L49 58L52 65Q60 60 68 63V68Z" fill={INK} />
    </BossFrame>
  ),
  HitEffect: ({ kind, result }) => <Burst kind={kind} result={result} look={{ perfect: BONE, good: '#d08bbd', miss: CRIMSON, edge: INK }} />,
};
