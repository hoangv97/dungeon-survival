import { isSecond, Picture, useOutline } from '../drawings/Picture.tsx';
import { rngFor } from '../../engine/rng.ts';
import { Backdrop, BossFrame, Burst, Clip, colors, Dial, doorAt, elementLook, elements, FONTS, hits, joined, ROOM_TINTS, shardsOf, tile, times, wallsOf } from './parts.tsx';
import type { ArtStyle, LayerLook, LayerName, RoomFrameProps } from './types.ts';

const RED = '#a3201a';
const GOLD = 'url(#lacquer-gold)';
const layers: Record<LayerName, LayerLook> = {
  shape: { fill: GOLD, stroke: '#3a1207', strokeWidth: 1.4 },
  inside: { fill: '#1b0a07', stroke: '#7a4c12', strokeWidth: 0.8 },
  detail: { fill: 'none', stroke: '#5a2408', strokeWidth: 1.7 },
  light: { fill: 'var(--tint, #e0402c)', stroke: '#1b0a07', strokeWidth: 0.7 },
};
/** Under the gold: crushed eggshell, as in real sơn mài. */
const eggshell: Record<LayerName, LayerLook> = {
  shape: { fill: 'url(#lacquer-eggshell)', stroke: '#3a1207', strokeWidth: 1.4 },
  inside: { fill: '#1b0a07', stroke: 'none', strokeWidth: 0 },
  detail: { fill: 'none', stroke: '#6b3a24', strokeWidth: 1.5 },
  light: { fill: RED, stroke: 'none', strokeWidth: 0 },
};

/** Flakes of gold leaf, thicker towards the walls. */
const FLAKES = (() => {
  const rng = rngFor('gold flakes');
  return times(60, () => {
    const side = rng.int(0, 3);
    const [along, inward] = [(rng.next() - 0.5) * 100, 50 - rng.next() ** 2 * 26];
    const [x, y] = [[along, -inward], [inward, along], [along, inward], [-inward, along]][side]!;
    const s = 1.5 + rng.next() * 4;
    return `M${x!.toFixed(1)} ${(y! - s).toFixed(1)}l${s.toFixed(1)} ${(s * 0.8).toFixed(1)}l${(-s * 0.7).toFixed(1)} ${s.toFixed(1)}l${(-s).toFixed(1)} ${(-s * 0.9).toFixed(1)}Z`;
  }).join('');
})();

function LacquerPanel({ doors, entered, current, tint, children }: RoomFrameProps) {
  const lit = entered || current;
  return (
    <g style={tint ? { '--tint': tint } : undefined}>
      <rect x="-60" y="-60" width="120" height="120" rx="4" fill="#120705" />
      <rect x="-54" y="-54" width="108" height="108" rx="2" fill={lit ? 'url(#lacquer-red)' : '#1a0b08'} />
      {lit && <path d={FLAKES} fill={GOLD} />}
      <path d={wallsOf(doors, 56, 16)} fill="none" stroke="#120705" stroke-width="9" />
      <path d={wallsOf(doors, 56, 16)} fill="none" stroke={current ? '#ffe9b0' : lit ? '#d99c35' : '#6b3416'} stroke-width={current ? 5 : 3.5} />
      <circle r="37" fill="#120705" opacity={lit ? 0.72 : 0.5} />
      <g opacity={lit ? 1 : 0.5}>{children}</g>
    </g>
  );
}

export const lacquer: ArtStyle = {
  id: 'lacquer',
  name: 'G · Vietnamese lacquer (sơn mài)',
  rough: true,
  colors: colors('#0f0605', '#1d0d0a', '#2b130e', '#7a4420', '#f8ead0', '#cfae8c', '#f0b84a', '#ff7a5e', '#ff8068', '#a9c6d8', '#f5c451', '#e9bb52'),
  elements: elements('#ff7d4d', '#a8dcea', '#f7dd62', '#9fcf72', '#d9a0d6', '#fff3da', '#aaa2dc'),
  fonts: FONTS.gothic,
  layers,
  elementLayers: elementLook('#1b0a07'),
  rooms: ROOM_TINTS,
  ground: {
    element: { fill: '#1d0d0a', edge: '#f0b84a' },
    blood: { fill: '#4a0d0a', edge: '#ff6a50', dash: '14 6' },
    rift: { fill: '#14222a', edge: '#a9c6d8', dash: '3 9' },
    fog: { fill: '#33231b', edge: '#a98d72', dash: '18 10' },
    collapse: { fill: '#050201', edge: '#5a3018' },
  },
  hits: hits('#fff3da', '#ff7a5e', '#a9c6d8'),
  button: { background: 'linear-gradient(170deg, #45150e, #240c08)', border: '2px solid #9a5f22', radius: '3px', shadow: 'inset 0 1px 0 #ffd98a33, 0 3px 0 #080302' },
  mainButton: { background: 'linear-gradient(170deg, #a3201a, #5e0f0c)', border: '2px solid #f0b84a', radius: '3px', shadow: 'inset 0 1px 0 #ffd98a66, 0 3px 0 #080302' },
  panel: { background: 'linear-gradient(165deg, #2a110c, #170a07)', border: '3px double #b97a2a', radius: '3px', shadow: 'inset 0 0 40px #0008, 0 6px 24px #000a' },
  title: { shadow: '0 1px 0 #5e0f0c, 0 0 20px #f0b84a44', transform: 'none', spacing: '0.02em' },
  Defs: () => (
    <>
      <linearGradient id="lacquer-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7d681" /><stop offset="0.35" stop-color="#cf9330" /><stop offset="0.6" stop-color="#f0c25a" /><stop offset="1" stop-color="#94601a" /></linearGradient>
      <radialGradient id="lacquer-red"><stop offset="0" stop-color="#5a1410" /><stop offset="0.7" stop-color="#8c1c16" /><stop offset="1" stop-color="#6d1511" /></radialGradient>
      <pattern id="lacquer-eggshell" width="7" height="7" patternUnits="userSpaceOnUse">
        <rect width="7" height="7" fill="#8d7a62" /><path d="M0 0L3 0.5L2.5 3L0 2.6ZM3.5 0L7 0V2.5L4.5 3L3.3 2ZM0 3.2L2.2 3.6L3 6L0 7ZM3.2 3.5L5 3.5L4.6 6.5L3.5 6ZM5.6 3L7 3V6.5L5.2 7Z" fill="#efe4cd" />
      </pattern>
    </>
  ),
  Background: () => (
    <Backdrop background={`${tile(340, 300, "<g fill='#e0a53c' opacity='.2'><path d='M30 40l5 3l-3 5l-5 -3ZM120 20l3 2l-2 4l-4 -2ZM200 90l7 2l-4 7l-6 -3ZM290 50l4 3l-4 3l-3 -3ZM70 160l6 1l-2 6l-6 -2ZM160 210l4 2l-2 4l-4 -2ZM250 180l8 3l-4 7l-7 -4ZM40 260l4 2l-3 4l-3 -3ZM310 250l5 2l-3 5l-5 -3Z'/></g>")}, radial-gradient(90% 60% at 80% 0%, #5e130f99, transparent), radial-gradient(80% 60% at 0% 100%, #3d0d0a99, transparent), #0f0605`} />
  ),
  RoomFrame: LacquerPanel,
  Door: ({ dir, chosen }) => doorAt(dir, <><rect x="-15" y="-63" width="30" height="12" fill={chosen ? '#fff3da' : GOLD} stroke="#120705" stroke-width="2" /><circle cy="-57" r="3" fill={RED} /></>),
  Countdown: ({ left, total, size }) => {
    const shards = shardsOf('hollowSun', left / total, total);
    return (
      <Dial size={size}>
        <circle r="50" fill={RED} /><circle r="50" fill="none" stroke="#120705" stroke-width="4" />
        <g transform="translate(-44 -43) scale(1.375)"><Clip path="M1 32a31 31 0 1 0 62 0a31 31 0 1 0 -62 0Z">
          {shards.map(({ path, lost }, i) => <path key={i} d={path} fill={lost ? '#4a0d0a' : GOLD} stroke="#5e0f0c" stroke-width="0.8" />)}
        </Clip></g>
      </Dial>
    );
  },
  BossPicture: ({ boss, share, size, tint }) => {
    const shards = shardsOf(boss, share, 40);
    // First the gold is rubbed away, then the eggshell under it. Red lacquer stays.
    const shell = shardsOf(boss, Math.min(1, share * 2), 40);
    return (
      <BossFrame size={size} tint={tint}>
        <rect x="-5" y="-7" width="74" height="76" fill="url(#lacquer-red)" stroke="#120705" stroke-width="2" /><rect x="-3.5" y="-5.5" width="71" height="73" fill="none" stroke={GOLD} stroke-width="0.8" />
        <circle cx="32" cy="24" r="27" fill="#120705" opacity="0.75" />
        <path d={useOutline(boss, isSecond(share))} fill="#3a0f0b" stroke="#120705" stroke-width="1" />
        <Clip path={joined(shell.filter((one) => !one.lost))}><Picture id={boss} second={isSecond(share)} layers={eggshell} thin={0.45} /></Clip>
        <Clip path={joined(shards.filter((one) => !one.lost))}><Picture id={boss} second={isSecond(share)} layers={layers} thin={0.45} /></Clip>
      </BossFrame>
    );
  },
  HitEffect: ({ kind, result }) => <Burst kind={kind} result={result} look={{ perfect: '#f7d681', good: '#efe4cd', miss: '#ff5a3d', edge: '#120705' }} />,
};
