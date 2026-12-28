import { isSecond, Picture } from '../drawings/Picture.tsx';
import { Backdrop, BossFrame, Burst, colors, Dial, doorAt, elementLook, elements, FONTS, hits, ROOM_TINTS, times, turned } from './parts.tsx';
import type { ArtStyle, LayerLook, LayerName, RoomFrameProps } from './types.ts';

const BLACK = '#0b0503';
const layers: Record<LayerName, LayerLook> = {
  shape: { fill: BLACK, stroke: BLACK, strokeWidth: 1 },
  // Holes in the leather, where the colored light comes through.
  inside: { fill: 'color-mix(in srgb, var(--tint, #ffb95e) 75%, #ffd9a0)', stroke: BLACK, strokeWidth: 0.6 },
  detail: { fill: 'none', stroke: 'color-mix(in srgb, var(--tint, #ffb95e) 55%, #ffd08a)', strokeWidth: 1.3, dash: '3.5 1.8' },
  light: { fill: '#fff2cf', stroke: 'none', strokeWidth: 0 },
};

/** A small stage with a lit screen. */
function Stage({ doors, entered, current, children, tint }: RoomFrameProps) {
  const lit = entered || current;
  return (
    <g style={tint ? { '--tint': tint } : undefined}>
      {doors.map((dir) => <rect key={dir} transform={turned(dir)} x="-15" y="-64" width="30" height="16" fill={lit ? '#b5682a' : '#3b1f0f'} />)}
      <rect x="-56" y="-56" width="112" height="112" rx="5" fill={lit ? 'url(#shadow-screen)' : '#35190d'} />
      {lit && tint && <circle r="46" style={{ fill: tint }} opacity="0.16" />}
      <g opacity={lit ? 1 : 0.75}>{children}</g>
      <path d="M-56 -56H56V-42Q42 -34 28 -42Q14 -34 0 -42Q-14 -34 -28 -42Q-42 -34 -56 -42Z" fill="#3d0f0c" stroke={BLACK} stroke-width="1.5" />
      <path d="M-56 -50Q-46 0 -56 56M56 -50Q46 0 56 56" fill="none" stroke="#3d0f0c" stroke-width="8" />
      {[0, 1, 2, 3].map((dir) => !doors.includes(dir as 0) && <path key={dir} transform={turned(dir as 0)} d="M-58 -57H58" stroke={BLACK} stroke-width="6" />)}
      <rect x="-57" y="-57" width="114" height="114" rx="5" fill="none" stroke={current ? '#ffe2a6' : '#7a4522'} stroke-width={current ? 3.5 : 2} stroke-dasharray={current ? undefined : '0'} />
    </g>
  );
}

const STRINGS: [from: number, x: number, y: number][] = [[12, 8, 22], [50, 58, 34], [26, 24, 10], [38, 42, 12], [18, 16, 36], [46, 50, 24], [32, 32, 4]];

export const shadow: ArtStyle = {
  id: 'shadow',
  name: 'H · Shadow theatre',
  rough: true,
  colors: colors('#120805', '#22110a', '#31190e', '#80502c', '#ffeed3', '#d9b48c', '#ffb95e', '#ff8a6a', '#ff9279', '#9fc8e6', '#ffc95e', '#eebf68'),
  elements: elements('#ff8a4a', '#9fe0f2', '#ffe668', '#aede7c', '#e2a4e8', '#fff6df', '#b1a8f0'),
  fonts: FONTS.gothic,
  layers,
  elementLayers: elementLook(BLACK),
  rooms: ROOM_TINTS,
  ground: {
    element: { fill: '#22110a', edge: '#ffb95e' },
    blood: { fill: '#451109', edge: '#ff7a5e', dash: '14 6' },
    rift: { fill: '#152230', edge: '#9fc8e6', dash: '3 9' },
    fog: { fill: '#3a2a1f', edge: '#b0916f', dash: '18 10' },
    collapse: { fill: '#060302', edge: '#5a3820' },
  },
  hits: hits('#fff2cf', '#ff8a6a', '#9fc8e6'),
  button: { background: 'linear-gradient(#4a2814, #2b150b)', border: '1px solid #9a6434', radius: '10px', shadow: '0 4px 14px #000a' },
  mainButton: { background: 'radial-gradient(110% 160% at 50% 110%, #94501a, #4a1f0c 75%)', border: '1px solid #ffcf85', radius: '10px', shadow: '0 0 24px #ffb95e44' },
  panel: { background: 'radial-gradient(120% 120% at 50% 100%, #4a2512, #1d0e08 75%)', border: '6px solid #3d0f0c', radius: '4px 4px 10px 10px', shadow: '0 0 0 1px #80502c, 0 10px 40px #000c' },
  title: { shadow: '0 3px 10px #000, 0 0 24px #ffb95e55', transform: 'none', spacing: '0.03em' },
  Defs: () => <radialGradient id="shadow-screen" cy="0.62" r="0.7"><stop offset="0" stop-color="#ffd48a" /><stop offset="0.5" stop-color="#dc8a38" /><stop offset="1" stop-color="#713412" /></radialGradient>,
  Background: () => (
    <Backdrop background="repeating-linear-gradient(90deg, #3d0f0c 0 26px, #2a0907 26px 44px, #4a1410 44px 60px) left / 100% 34px no-repeat, radial-gradient(75% 55% at 50% 62%, #6b3414aa, transparent), radial-gradient(130% 90% at 50% 50%, transparent 50%, #060201), #120805" />
  ),
  RoomFrame: Stage,
  Door: ({ dir, chosen }) => doorAt(dir, <><path d="M-15 -50Q-15 -68 0 -68Q15 -68 15 -50Z" fill={chosen ? '#ffffff' : '#ffd48a'} /><path d="M-15 -50Q-6 -56 -5 -67M15 -50Q6 -56 5 -67" stroke="#8a2018" stroke-width="5" fill="none" /></>),
  Countdown: ({ left, total, size }) => {
    const top = 36 - (left / total) * 58;
    return (
      <Dial size={size}>
        <circle cy={top - 12} r="38" fill="url(#shadow-screen)" opacity={left > 0 ? 0.35 : 0.08} />
        <path d={`M-13 36V${top}Q-6 ${top + 5} 0 ${top}T13 ${top}V36Z`} fill="#f3ddb4" />
        {times(left, (i) => <path key={i} d={`M-13 ${36 - ((i + 1) / total) * 58}h${(i + 1) % 5 ? 7 : 14}`} stroke="#8a5a2c" stroke-width="1.5" />)}
        <path d={`M0 ${top}V${top - 6}`} stroke={BLACK} stroke-width="2" />
        {left > 0 ? <path d={`M0 ${top - 28}Q11 ${top - 12} 0 ${top - 4}Q-11 ${top - 12} 0 ${top - 28}Z`} fill="#ffb95e" /> : <path d={`M0 ${top - 6}q-6 -8 0 -16t0 -16`} stroke="#d9b48c" stroke-width="2" fill="none" />}
        <path d="M-32 36H32L24 48H-24Z" fill="#80502c" />
      </Dial>
    );
  },
  BossPicture: ({ boss, share, size, tint }) => {
    const holding = Math.ceil(share * STRINGS.length);
    const fallen = 1 - share;
    return (
      <BossFrame size={size} tint={tint}>
        <rect x="-5" y="-7" width="74" height="76" fill="url(#shadow-screen)" />
        {tint && <rect x="-5" y="-7" width="74" height="76" style={{ fill: tint }} opacity="0.14" />}
        <path d="M6 -4H58" stroke={BLACK} stroke-width="1.8" transform={`rotate(${fallen * 7} 32 -4)`} />
        <g fill="none" stroke={BLACK} stroke-width="0.5">
          {STRINGS.map(([from, x, y], i) => <path key={i} d={i < holding ? `M${from} -4L${x} ${y + fallen * 4}` : `M${from} -4q3 5 0 9t2 7`} />)}
        </g>
        {/* With every string that snaps the puppet sinks and tilts more. */}
        <g transform={`translate(0 ${(fallen * 11).toFixed(1)}) rotate(${(fallen * 16).toFixed(1)} 32 40)`}>
          <Picture id={boss} second={isSecond(share)} layers={layers} thin={0.42} />
          <g fill="#7a4522" stroke={BLACK} stroke-width="0.4"><circle cx="46" cy="31" r="1" /><circle cx="18" cy="31" r="1" /><circle cx="38" cy="56" r="1" /><circle cx="26" cy="56" r="1" /></g>
        </g>
        <path d="M-5 69V-7H3Q-1 30 4 69ZM69 69V-7H61Q65 30 60 69Z" fill="#3d0f0c" />
        <path d="M-5 -7H69V-1Q60 4 50.5 -1Q41 4 32 -1Q23 4 13.5 -1Q4 4 -5 -1Z" fill="#541611" />
      </BossFrame>
    );
  },
  HitEffect: ({ kind, result }) => <Burst kind={kind} result={result} look={{ perfect: '#fff2cf', good: '#ffb95e', miss: '#ff5a3a', edge: BLACK }} />,
};
