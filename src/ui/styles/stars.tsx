import { isSecond, Picture } from '../drawings/Picture.tsx';
import { Backdrop, BossFrame, Burst, Clip, colors, Dial, doorAt, elementLook, elements, FONTS, hits, joined, onCircle, pathOf, ROOM_TINTS, shardsOf, tile, times, TURN, turned } from './parts.tsx';
import type { ArtStyle, LayerLook, LayerName, RoomFrameProps } from './types.ts';

const GOLD = '#ecd08a';
const layers: Record<LayerName, LayerLook> = {
  shape: { fill: 'color-mix(in srgb, var(--tint, #6c8fe0) 24%, #0a1230)', stroke: '#dfe7ff', strokeWidth: 0.9, marker: 'url(#stars-dot)' },
  inside: { fill: '#070c20', stroke: '#93a6dc', strokeWidth: 0.6 },
  detail: { fill: 'none', stroke: GOLD, strokeWidth: 0.9, dash: '2 1.6' },
  light: { fill: 'color-mix(in srgb, var(--tint, #ffe9b0) 55%, white)', stroke: 'none', strokeWidth: 0, glow: { color: 'var(--tint, #ffe9b0)', width: 6 } },
};
/** Without dots, for stars that went out. */
const faded: Record<LayerName, LayerLook> = {
  shape: { fill: '#0a1026', stroke: '#4a5a90', strokeWidth: 0.7, dash: '1.5 2' }, inside: { fill: 'none', stroke: '#39477a', strokeWidth: 0.5 },
  detail: { fill: 'none', stroke: '#39477a', strokeWidth: 0.5 }, light: { fill: '#39477a', stroke: 'none', strokeWidth: 0 },
};
const ticks = (r: number, long: number, count: number) => times(count, (i) => pathOf([onCircle(r, (i / count) * TURN), onCircle(r + (i % 3 ? long * 0.5 : long), (i / count) * TURN)], false)).join('');
const TICKS = ticks(45, 7, 36);

/** A star with its orbit. Lines lead to the next ones. */
function Orbit({ doors, entered, current, tint = '#93a6dc', children }: RoomFrameProps) {
  const lit = entered || current;
  return (
    <g style={{ '--tint': tint }} opacity={lit ? 1 : 0.5}>
      {doors.map((dir) => <g key={dir} transform={turned(dir)}><path d="M0 -46V-64" stroke={lit ? '#dfe7ff' : '#6d7fb8'} stroke-width="2" stroke-dasharray={lit ? undefined : '3 4'} /><circle cy="-52" r="2.6" fill={lit ? GOLD : '#6d7fb8'} /></g>)}
      <circle r="45" fill="#070c20" />
      {lit && <circle r="45" fill="url(#stars-glow)" />}
      <g fill="none" stroke={current ? '#ffffff' : lit ? GOLD : '#6d7fb8'}>
        <circle r="45" stroke-width={current ? 3 : 1.6} /><path d={TICKS} stroke-width="1" /><circle r="40" stroke-width="0.7" stroke-dasharray="1 3" />
      </g>
      {current && <circle r="56" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-dasharray="10 5" />}
      {children}
    </g>
  );
}

const SKY = "<g fill='#fff'><circle cx='20' cy='30' r='.9' opacity='.7'/><circle cx='90' cy='12' r='.6' opacity='.5'/><circle cx='150' cy='70' r='1.2' opacity='.8'/><circle cx='60' cy='110' r='.7' opacity='.5'/><circle cx='210' cy='40' r='.7' opacity='.6'/><circle cx='250' cy='130' r='1' opacity='.6'/><circle cx='120' cy='170' r='.8' opacity='.6'/><circle cx='30' cy='210' r='1' opacity='.6'/><circle cx='190' cy='220' r='.6' opacity='.5'/><circle cx='270' cy='240' r='.9' opacity='.7'/></g>";

export const stars: ArtStyle = {
  id: 'stars',
  name: 'K · Star atlas',
  rough: true,
  colors: colors('#050918', '#0b1229', '#121b3a', '#3f4f86', '#eef1ff', '#aab6de', '#ecd08a', '#ff8f86', '#ff979a', '#8dbcff', '#f3d57a', '#ecd08a'),
  elements: elements('#ff9666', '#9ae0ff', '#f7ec84', '#96dc9c', '#d2a4ff', '#ffffff', '#9ea6ff'),
  fonts: FONTS.gothic,
  layers,
  elementLayers: elementLook('#070c20'),
  rooms: ROOM_TINTS,
  ground: {
    element: { fill: '#0b1229', edge: '#ecd08a' },
    blood: { fill: '#2a0f22', edge: '#ff7f8e', dash: '14 6' },
    rift: { fill: '#0a1f3e', edge: '#8dbcff', dash: '3 9' },
    fog: { fill: '#1c2440', edge: '#8c98c4', dash: '18 10' },
    collapse: { fill: '#010208', edge: '#364474' },
  },
  hits: hits('#ffffff', '#ff8f86', '#8dbcff'),
  button: { background: '#0e1733', border: '1px solid #6d7fb8', radius: '2px', shadow: 'inset 0 0 0 3px #0e1733, inset 0 0 0 4px #3f4f86' },
  mainButton: { background: '#1d2a5c', border: '1px solid #ecd08a', radius: '2px', shadow: 'inset 0 0 0 3px #0e1733, inset 0 0 0 4px #ecd08a88, 0 0 18px #8dbcff33' },
  panel: { background: 'linear-gradient(#0e1735, #080e22)', border: '1px solid #ecd08a', radius: '2px', shadow: '0 0 0 5px #080e22, 0 0 0 6px #ecd08a77' },
  title: { shadow: '0 0 18px #8dbcff88', transform: 'none', spacing: '0.06em' },
  Defs: () => (
    <>
      <radialGradient id="stars-glow"><stop offset="0" stop-color="#4a6ae0" stop-opacity="0.6" /><stop offset="1" stop-color="#1a2a6a" stop-opacity="0.1" /></radialGradient>
      <marker id="stars-dot" viewBox="-3 -3 6 6" markerUnits="userSpaceOnUse" markerWidth="4" markerHeight="4"><path d="M0 -3L0.7 -0.7L3 0L0.7 0.7L0 3L-0.7 0.7L-3 0L-0.7 -0.7Z" fill="#fff" /></marker>
    </>
  ),
  Background: () => (
    <Backdrop background={`${tile(290, 260, SKY)}, radial-gradient(70% 50% at 70% 10%, #1c2c6688, transparent), radial-gradient(60% 50% at 10% 80%, #2a1c5a77, transparent), #050918`}>
      <svg width="100%" height="900" viewBox="0 0 1200 900" preserveAspectRatio="xMidYMin slice" fill="none" stroke={GOLD} opacity="0.13">
        <circle cx="600" cy="420" r="400" stroke-width="1.5" /><circle cx="600" cy="420" r="385" /><circle cx="600" cy="420" r="260" /><ellipse cx="600" cy="420" rx="400" ry="140" transform="rotate(-23 600 420)" /><path d="M200 420H1000M600 20V820" />
      </svg>
    </Backdrop>
  ),
  RoomFrame: Orbit,
  Door: ({ dir, chosen }) => doorAt(dir, <path d="M0 -74L3.5 -61.5L16 -58L3.5 -54.5L0 -42L-3.5 -54.5L-16 -58L-3.5 -61.5Z" fill={chosen ? '#ffffff' : '#ffdf8a'} />),
  Countdown: ({ left, total, size }) => (
    <Dial size={size}>
      <circle r="44" fill="none" stroke="#6d7fb8" stroke-width="1" /><circle r="26" fill="none" stroke="#3f4f86" stroke-width="1" stroke-dasharray="2 3" />
      {times(total, (i) => {
        const [x, y] = onCircle(44, (i / total) * TURN);
        return i < left
          ? <path key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} d="M0 -8L1.8 -1.8L8 0L1.8 1.8L0 8L-1.8 1.8L-8 0L-1.8 -1.8Z" fill="#fff6d8" />
          : <circle key={i} cx={x} cy={y} r="2" fill="#050918" stroke="#6d7fb8" />;
      })}
      <circle r="13" fill={left > 0 ? '#1d2a5c' : '#ff8f86'} stroke={GOLD} stroke-width="1.5" /><path d="M0 -13A13 13 0 0 1 0 13A17 17 0 0 0 0 -13Z" fill={GOLD} />
    </Dial>
  ),
  BossPicture: ({ boss, share, size, tint }) => {
    const left = shardsOf(boss, share, 30).filter((one) => !one.lost);
    return (
      <BossFrame size={size} tint={tint}>
        <g fill="none" stroke={GOLD} opacity="0.45"><circle cx="32" cy="30" r="36" stroke-width="0.5" /><circle cx="32" cy="30" r="33.5" stroke-width="0.25" /><ellipse cx="32" cy="30" rx="36" ry="12" stroke-width="0.25" transform="rotate(-23 32 30)" /></g>
        <Picture id={boss} second={isSecond(share)} layers={faded} thin={0.5} />
        <Clip path={joined(left)}><Picture id={boss} second={isSecond(share)} layers={layers} thin={0.5} /></Clip>
      </BossFrame>
    );
  },
  HitEffect: ({ kind, result }) => <Burst kind={kind} result={result} look={{ perfect: '#fff6d8', good: '#8dbcff', miss: '#ff7f78', edge: 'none', line: result !== 'perfect' }} />,
};
