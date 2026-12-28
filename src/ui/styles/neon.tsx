import { isSecond, Picture } from '../drawings/Picture.tsx';
import { Backdrop, BossFrame, Burst, Clip, colors, Dial, doorAt, elements, FONTS, hits, joined, onCircle, pathOf, ROOM_TINTS, shardsOf, tile, times, TURN, turned } from './parts.tsx';
import type { ArtStyle, LayerLook, LayerName, RoomFrameProps } from './types.ts';

const TINT = 'var(--tint, #7ef0ff)';
const layers: Record<LayerName, LayerLook> = {
  shape: { fill: 'color-mix(in srgb, var(--tint, #7ef0ff) 10%, #0a0614)', stroke: TINT, strokeWidth: 1.7, glow: { color: TINT, width: 6 } },
  inside: { fill: '#07040f', stroke: TINT, strokeWidth: 1.1 },
  detail: { fill: 'none', stroke: 'color-mix(in srgb, var(--tint, #7ef0ff) 65%, #ff4fd8)', strokeWidth: 1.1 },
  light: { fill: '#ffffff', stroke: '#ff4fd8', strokeWidth: 1, glow: { color: '#ff4fd8', width: 6 } },
};

/** A tarot card. Beams of light join it to the next ones. */
function Tarot({ doors, entered, current, tint = '#7ef0ff', children }: RoomFrameProps) {
  const on = entered || current;
  return (
    <g style={{ '--tint': tint }} opacity={on ? 1 : 0.5}>
      {doors.map((dir) => <g key={dir} transform={turned(dir)} style={{ stroke: tint }}><path d="M0 -40V-64" stroke-width="12" opacity="0.2" /><path d="M0 -40V-64" stroke-width="2.5" /></g>)}
      <rect x="-46" y="-52" width="92" height="104" rx="9" fill="#0a0616" />
      {on && <rect x="-46" y="-52" width="92" height="104" rx="9" fill="url(#neon-card)" />}
      <g fill="none" style={{ stroke: current ? '#ffffff' : tint }}>
        <rect x="-46" y="-52" width="92" height="104" rx="9" stroke-width="10" opacity={on ? 0.2 : 0.08} />
        <rect x="-46" y="-52" width="92" height="104" rx="9" stroke-width="2.4" />
        <rect x="-40" y="-46" width="80" height="92" rx="5" stroke-width="1" opacity="0.7" />
        <circle r="35" stroke-width="0.8" opacity="0.55" stroke-dasharray="2 4" />
        <path d="M-34 -40l5 -5l5 5l-5 5ZM24 -40l5 -5l5 5l-5 5ZM-34 40l5 -5l5 5l-5 5ZM24 40l5 -5l5 5l-5 5Z" stroke-width="1.2" />
      </g>
      {children}
    </g>
  );
}

const Circle = ({ color }: { color: string }) => (
  <g fill="none" style={{ stroke: color }}>
    <circle cx="32" cy="30" r="35" stroke-width="0.5" /><circle cx="32" cy="30" r="32" stroke-width="0.3" stroke-dasharray="1 1.6" />
    {[0, 1, 2].map((i) => <path key={i} d={pathOf(times(3, (k) => onCircle(35, ((k / 3) + i / 9) * TURN, 32, 30)))} stroke-width="0.25" />)}
  </g>
);

export const neon: ArtStyle = {
  id: 'neon',
  name: 'C · Neon occult',
  rough: true,
  colors: colors('#07040f', '#110a22', '#1b1033', '#5a3f96', '#f2ecff', '#b9a8e0', '#ff7ae0', '#ff6f8e', '#ff7a9c', '#62d5ff', '#ffd84a', '#ffcf66'),
  elements: elements('#ff8248', '#74e4ff', '#fff34d', '#7dff7a', '#ee82ff', '#ffffff', '#a18bff'),
  fonts: FONTS.plain,
  layers,
  rooms: ROOM_TINTS,
  ground: {
    element: { fill: '#0d0719', edge: '#ff7ae0' },
    blood: { fill: '#22061a', edge: '#ff4f79', dash: '14 6' },
    rift: { fill: '#06152a', edge: '#62d5ff', dash: '2 8' },
    fog: { fill: '#191428', edge: '#9484bd', dash: '18 10' },
    collapse: { fill: '#030106', edge: '#4a3a70' },
  },
  hits: hits('#ffffff', '#ff6f8e', '#62d5ff'),
  button: { background: '#1b103399', border: '1.5px solid #8f6be0', radius: '999px', shadow: '0 0 10px #8f6be055, inset 0 0 12px #8f6be033' },
  mainButton: { background: '#3a0f3d', border: '1.5px solid #ff7ae0', radius: '999px', shadow: '0 0 18px #ff4fd888, inset 0 0 16px #ff4fd844' },
  panel: { background: '#110a22', border: '1.5px solid #62d5ff', radius: '14px', shadow: '0 0 16px #62d5ff44, inset 0 0 30px #62d5ff18' },
  title: { shadow: '0 0 6px #ff4fd8, 0 0 22px #ff4fd8aa', transform: 'uppercase', spacing: '0.14em' },
  Defs: () => <radialGradient id="neon-card"><stop offset="0" stop-color="#5a2aa0" stop-opacity="0.75" /><stop offset="1" stop-color="#1b0b3c" stop-opacity="0.2" /></radialGradient>,
  Background: () => (
    <Backdrop background={`linear-gradient(#07040f00 0 62%, #ff4fd81c), ${tile(64, 64, "<path d='M0 63.5H64M63.5 0V64' stroke='#7a4fe0' stroke-opacity='.17'/>")}, radial-gradient(60% 45% at 50% 18%, #3a1670aa, transparent), #07040f`} />
  ),
  RoomFrame: Tarot,
  Door: ({ dir, chosen }) => doorAt(dir, (
    <g stroke={chosen ? '#ffffff' : '#ffd84a'} fill="none"><path d="M-13 -56L0 -69L13 -56" stroke-width="9" opacity="0.25" /><path d="M-13 -56L0 -69L13 -56M-8 -53L0 -61L8 -53" stroke-width="2.5" /></g>
  )),
  Countdown: ({ left, total, size }) => (
    <Dial size={size}>
      {times(total, (i) => {
        const arc = pathOf([0, 0.25, 0.5, 0.75].map((step) => onCircle(44, ((i + step) / total) * TURN)), false);
        return i < left
          ? <g key={i} fill="none" stroke="#ff7ae0"><path d={arc} stroke-width="11" opacity="0.25" /><path d={arc} stroke-width="4" /></g>
          : <path key={i} d={arc} fill="none" stroke="#5a3f96" stroke-width="1.5" />;
      })}
      {/* The star in the middle grows as the circle closes. */}
      <path d={pathOf(times(5, (i) => onCircle(12 + 24 * (1 - left / total), ((i * 2) / 5) * TURN)))} fill="none" stroke={left > 0 ? '#62d5ff' : '#ff6f8e'} stroke-width="2.5" />
    </Dial>
  ),
  BossPicture: ({ boss, share, size, tint }) => {
    const shards = shardsOf(boss, share, 26);
    const picture = <Picture id={boss} second={isSecond(share)} layers={layers} thin={0.42} />;
    return (
      <BossFrame size={size} tint={tint}>
        <Circle color={TINT} />
        <Clip path={joined(shards.filter((one) => !one.lost))}>{picture}</Clip>
        {/* Lost pieces drift away like a broken signal. */}
        {shards.filter((one) => one.lost).map(({ path, center: [x, y] }, i) => (
          <Clip key={i} path={path} opacity={0.35} transform={`translate(${((x - 32) * 0.16).toFixed(2)} ${((y - 32) * 0.12 + (i % 3) - 1).toFixed(2)})`}>{picture}</Clip>
        ))}
      </BossFrame>
    );
  },
  HitEffect: ({ kind, result }) => <Burst kind={kind} result={result} look={{ perfect: '#ffe95c', good: '#62d5ff', miss: '#ff4f79', edge: 'none', line: true }} />,
};
