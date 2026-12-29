import { rngFor } from '../../engine/rng.ts';
import { isSecond, Picture, useOutline } from '../drawings/Picture.tsx';
import { ALL_DIRS, Backdrop, BossFrame, Burst, Clip, colors, Dial, doorAt, elementLook, elements, inkWall, mix, pathOf, rough, tile, times, turned } from './parts.tsx';
import type { Point } from './parts.tsx';
import type { ArtStyle, Looks, RoomFrameProps } from './types.ts';
import { woodcut } from './woodcut.tsx';

const INK = '#1a150c';
const GLOW = '#ecdb82';
const OCHRE = '#6d5b2d';
const BARK = '#915634';
const PAPER = '#cdb988';

const layers: Looks = {
  // Old paper with a little of the element, and a rough dark line.
  shape: { fill: mix(`var(--tint, ${PAPER})`, 0.4, '#a8925f'), stroke: INK, strokeWidth: 2.6, glow: { color: GLOW, width: 5 } },
  inside: { fill: INK, stroke: INK, strokeWidth: 0.8 },
  detail: { fill: 'none', stroke: INK, strokeWidth: 2 },
  light: { fill: GLOW, stroke: INK, strokeWidth: 0.8, glow: { color: GLOW, width: 5 } },
  back: { fill: mix(`var(--tint, ${OCHRE})`, 0.22, '#5a4a2a'), stroke: INK, strokeWidth: 1.3 },
  pale: { fill: '#eadfb8', stroke: INK, strokeWidth: 1.3 },
  shade: { fill: 'url(#campfire-hatch)', stroke: 'none', strokeWidth: 0 },
  shine: { fill: 'none', stroke: 'none', strokeWidth: 0 },
};

/** A crooked pine: a bent trunk with ragged branches. "lean" moves its top. */
function pine(x: number, y: number, height: number, lean: number): string {
  const rng = rngFor('pine', x, height);
  const at = (share: number) => x + lean * share * share;
  const steps = 6;
  const side = (way: 1 | -1) => times(steps, (i): Point[] => {
    const share = 0.2 + (i / steps) * 0.8;
    const wide = height * 0.24 * (1.12 - share) * (0.8 + rng.next() * 0.4);
    return [[at(share) + way * wide, y - height * share + height * 0.05], [at(share) + way * wide * 0.3, y - height * (share + 0.05)]];
  }).flat();
  const trunk = height * 0.03;
  return pathOf([[x + trunk, y], [at(0.2) + trunk, y - height * 0.18], ...side(1), [at(1), y - height * 1.06], ...side(-1).reverse(), [at(0.2) - trunk, y - height * 0.18], [x - trunk, y]]);
}
const forest = (color: string, trees: [x: number, height: number, lean: number][]) => `<path fill='${color}' d='${trees.map(([x, height, lean]) => pine(x, 262, height, lean)).join('')}M0 252H420V262H0Z'/>`;

const HALF = 59;
const GAP = 15;
/** Crossed pen lines in the corners, where the light does not reach. */
const CORNERS = times(4, (i) => times(6, (k) => {
  const [x, y] = [i % 2 ? 1 : -1, i < 2 ? -1 : 1];
  const long = 34 - k * 4.6;
  return `M${x * 57} ${y * (57 - long)}L${x * (57 - long)} ${y * 57}M${x * (57 - k * 4.5)} ${y * 57}L${x * (57 - k * 4.5)} ${y * (57 - long * 0.7)}`;
}).join('')).join('');

/** A sheet of old paper with uneven ink walls. */
function PaperRoom({ doors, open = [], entered, current, tint, place = '', children }: RoomFrameProps) {
  const lit = entered || current;
  const floor = current ? '#6b5530' : lit ? '#4c3f25' : '#191409';
  const wall = current ? GLOW : lit ? PAPER : '#5c4e2f';
  return (
    <g>
      {open.map((dir) => <rect key={dir} transform={turned(dir)} x={-GAP} y="-65" width={GAP * 2} height="12" fill={floor} />)}
      <rect x={-HALF} y={-HALF} width={HALF * 2} height={HALF * 2} fill={floor} />
      {current && <circle r="57" fill="url(#campfire-light)" />}
      <path d={CORNERS} fill="none" stroke={lit ? INK : '#3a3019'} stroke-width="1.6" opacity="0.75" />
      {tint && <path d="M-56 -56H-32L-56 -32Z" style={{ fill: tint }} opacity={lit ? 1 : 0.5} />}
      {open.map((dir) => <path key={dir} transform={turned(dir)} d={`M${-GAP} -65V-57M${GAP} -65V-57`} stroke={wall} stroke-width="3" />)}
      {ALL_DIRS.map((dir) => (
        <g key={dir} transform={turned(dir)} fill="none" stroke-linecap="round">
          <path d={inkWall(`${place}/${dir}`, HALF, doors.includes(dir) ? GAP : 0, 1.4)} stroke={INK} stroke-width={lit ? 9 : 5} />
          <path d={inkWall(`${place}/${dir}`, HALF, doors.includes(dir) ? GAP : 0, 1.4)} stroke={wall} stroke-width={current ? 4.5 : lit ? 3.4 : 2} />
          <path d={inkWall(`${place}/${dir}/in`, HALF - 4, doors.includes(dir) ? GAP : 0, 2.6)} stroke={wall} stroke-width="1.2" opacity="0.7" />
        </g>
      ))}
      {children}
    </g>
  );
}

/** Thin scratches of a pen, three at a time. */
const SCRATCHES: Point[][][] = times(8, (i) => {
  const rng = rngFor('scratch', i);
  const [x, y, turn] = [14 + rng.next() * 34, 10 + rng.next() * 40, i % 2 ? 1 : -1];
  return times(3, (k): Point[] => [[x + k * 3 - turn * 7, y - 7], [x + k * 3 + 0.7, y], [x + k * 3 + turn * 7, y + 8], [x + k * 3 - 0.7, y + 0.6]]);
});

export const campfire: ArtStyle = {
  ...woodcut,
  id: 'campfire',
  name: 'M · Ink and campfire',
  rough: true,
  answers: { dodge: '#86bdd8', parry: '#f5b84a' },
  colors: colors('#1a150c', '#241c11', '#312718', '#6d5b2d', '#f0e6c4', '#c7b78c', '#ecdb82', '#ff8f6a', '#ff8f6a', '#a9c7d2', '#f2b866', '#dcc06a'),
  elements: elements('#f5935c', '#a5cdd6', '#f0dc6e', '#aec578', '#d8a8cd', '#f7efd2', '#b7accf'),
  layers,
  elementLayers: elementLook(INK),
  rooms: { path: '#a8986a', threat: '#d2553a', haven: '#aec578', arsenal: '#f2b866', market: '#dcc06a', fate: '#b98bb0', rite: '#9a8fb8', omen: '#8fb0ba' },
  roomPicture: { opacity: 0.6 },
  ground: {
    element: { fill: '#292113', edge: PAPER, dash: '0.1 9' },
    blood: { fill: '#451a10', edge: '#d2553a' },
    rift: { fill: '#2f2a30', edge: '#b7accf', dash: '14 8' },
    fog: { fill: '#373222', edge: '#a8986a', dash: '4 9' },
    collapse: { fill: '#33230f', edge: BARK },
  },
  button: { background: '#312718', border: `3px solid ${PAPER}`, radius: '3px 9px 4px 7px / 7px 4px 9px 3px', shadow: `inset 0 0 0 3px ${INK}, inset 0 0 0 4px ${OCHRE}` },
  mainButton: { background: 'repeating-linear-gradient(100deg, #7a4022 0 9px, #6d381d 9px 11px)', border: `3px solid ${GLOW}`, radius: '3px 9px 4px 7px / 7px 4px 9px 3px', shadow: `inset 0 0 0 3px ${INK}, 0 0 16px #ecdb8233` },
  panel: { background: '#241c11', border: `4px solid ${PAPER}`, radius: '4px 11px 5px 9px / 9px 5px 11px 4px', shadow: `inset 0 0 0 4px ${INK}, inset 0 0 0 5px ${OCHRE}, 0 0 0 3px ${INK}` },
  title: { shadow: '2px 2px 0 #000000, 0 0 18px #ecdb8244', transform: 'none', spacing: '0' },
  Defs: () => (
    <>
      <pattern id="campfire-hatch" width="2.8" height="2.8" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)"><path d="M0 1.4H2.8M1.4 0V2.8" stroke={INK} stroke-width="0.6" /></pattern>
      <radialGradient id="campfire-light"><stop offset="0" stop-color="#ffe08a" stop-opacity="0.75" /><stop offset="0.5" stop-color="#d98a3a" stop-opacity="0.35" /><stop offset="1" stop-color="#d98a3a" stop-opacity="0" /></radialGradient>
    </>
  ),
  Background: () => (
    <Backdrop background={[
      'radial-gradient(75% 70% at 50% 50%, transparent 40%, #080603 100%)',
      `${tile(420, 262, forest('#0b0804', [[30, 210, 14], [118, 150, -10], [196, 236, -18], [290, 170, 12], [372, 222, 16]]))} bottom center / auto repeat-x`,
      `${tile(420, 262, forest('#33291a', [[70, 226, -12], [158, 190, 14], [246, 250, 10], [336, 200, -14], [400, 160, 6]]))} bottom left 120px / auto repeat-x`,
      'radial-gradient(60% 55% at 50% 60%, #57441f, transparent)', INK,
    ].join(', ')} />
  ),
  Floor: () => (
    <>
      <rect x="-64" y="-64" width="128" height="128" fill="#0e0b06" />
      <rect x="-61" y="-61" width="122" height="122" rx="4" fill="#2b2314" />
      <path d="M-44 -36l5 -9l2 9l4 -7l1 8M20 -46l4 -8l3 8l4 -6M26 24l5 -10l2 10l4 -8l2 9M-30 42l4 -8l3 8l4 -6M-10 2l3 -6l2 6" fill="none" stroke={OCHRE} stroke-width="1.8" stroke-linecap="round" />
    </>
  ),
  RoomFrame: PaperRoom,
  Door: ({ dir, chosen }) => doorAt(dir, <>
    <circle cy="-62" r="22" fill="url(#campfire-light)" />
    <path d="M-17 -54L-15 -68L-2 -66L16 -69L17 -53L3 -55Z" fill={chosen ? '#fff3bf' : GLOW} stroke={INK} stroke-width="3" stroke-linejoin="round" />
    <path d="M-7 -66L-6 -55M6 -67L5 -55" stroke={INK} stroke-width="1.8" />
  </>),
  // One log for every room that is left. The fire sinks with them.
  Countdown: ({ left, total, size }) => {
    const high = 12 + (left / total) * 36;
    return (
      <Dial size={size}>
        <circle r="50" fill={INK} stroke={PAPER} stroke-width="1.5" />
        {left > 0 && <circle r={16 + (left / total) * 32} cy="4" fill="url(#campfire-light)" />}
        {times(total, (i) => <path key={i} transform={`rotate(${(i / total) * 360})`} d="M-2.6 -46.5L2.4 -47L2.8 -37L-2.2 -36.5Z" fill={i < left ? BARK : '#3a2e1a'} stroke={i < left ? GLOW : '#54452a'} stroke-width="0.9" />)}
        <g stroke={INK} stroke-width="2" stroke-linejoin="round">
          {left > 0 && <><path d={`M-14 20Q-20 ${20 - high * 0.6} -6 ${20 - high * 0.75}Q-3 ${22 - high * 0.5} 2 ${20 - high}Q18 ${20 - high * 0.5} 13 20Z`} fill="#e07b35" /><path d={`M-7 20Q-9 ${20 - high * 0.4} 1 ${20 - high * 0.62}Q9 ${20 - high * 0.3} 7 20Z`} fill={GLOW} stroke="none" /></>}
          <path d="M-20 22L15 14L17 20L-18 29ZM20 22L-15 14L-17 20L18 29Z" fill={left > 0 ? BARK : '#4a3d25'} />
        </g>
      </Dial>
    );
  },
  BossPicture: ({ boss, share, size, tint }) => {
    const second = isSecond(share);
    return (
      <BossFrame size={size} tint={tint}>
        <Clip path={rough('fire', [[-4, -6], [68, -6], [68, 68], [-4, 68]], 1.4, 12)}>
          <rect x="-6" y="-8" width="76" height="78" fill="#2b2212" />
          <path d={pine(4, 60, 58, 6) + pine(60, 60, 62, -7) + pine(20, 58, 40, -4) + pine(46, 58, 44, 5)} fill="#0f0b05" />
          <circle cx="32" cy="42" r={26 + share * 22} fill="url(#campfire-light)" />
          <path d="M-6 60Q20 56 40 59T70 58V70H-6Z" fill="#120d06" />
        </Clip>
        <path d={useOutline(boss, second)} fill={PAPER} stroke={PAPER} stroke-width="3.6" stroke-linejoin="round" />
        <Picture id={boss} second={second} layers={{ ...layers, shape: { ...layers.shape, glow: undefined } }} thin={0.45} />
        <Clip path={useOutline(boss, second)}>
          {SCRATCHES.slice(0, Math.round((1 - share) * SCRATCHES.length)).map((lines, i) => <path key={i} d={lines.map((points) => pathOf(points)).join('')} fill={i % 3 ? INK : '#b8402a'} />)}
        </Clip>
        {/* The night comes closer. */}
        <Clip path={rough('fire', [[-4, -6], [68, -6], [68, 68], [-4, 68]], 1.4, 12)}>
          <path d={`M-6 -8H70V70H-6ZM${32 - 25 - share * 22} 32a${25 + share * 22} ${27 + share * 22} 0 1 0 ${50 + share * 44} 0a${25 + share * 22} ${27 + share * 22} 0 1 0 ${-50 - share * 44} 0Z`} fill="#0b0804" fill-rule="evenodd" opacity="0.72" />
        </Clip>
        <path d={rough('fire', [[-4, -6], [68, -6], [68, 68], [-4, 68]], 1.4, 12)} fill="none" stroke={PAPER} stroke-width="1.8" />
      </BossFrame>
    );
  },
  HitEffect: ({ kind, result }) => <Burst kind={kind} result={result} look={{ perfect: GLOW, good: '#c29a4a', miss: '#d2553a', edge: INK }} />,
};
