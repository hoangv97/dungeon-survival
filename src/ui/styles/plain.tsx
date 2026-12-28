import { isSecond, Picture } from '../drawings/Picture.tsx';
import { BossFrame, Burst, doorAt, FONTS, hits, ROOM_TINTS, wallsOf } from './parts.tsx';
import type { ArtStyle } from './types.ts';

const HALF = 58;
const GAP = 16;

/** Plain boxes, to build and test with. Not an art direction. */
export const plain: ArtStyle = {
  id: 'plain',
  name: 'Plain, for testing',
  rough: true,
  colors: {
    void: '#0e0d12', panel: '#1a1822', raised: '#262331', line: '#57516a', text: '#ece8f4', soft: '#b3abc6',
    accent: '#e0ad4f', danger: '#ff8a7a', hp: '#ff8f8f', mp: '#8fb4ff', energy: '#f3c34a', gold: '#e6c36a',
  },
  elements: {
    fire: '#ff8d55', ice: '#8fdcff', lightning: '#f7e463', poison: '#9fe067', arcane: '#d79bff', light: '#fff6d0', dark: '#a9a0e8',
  },
  fonts: FONTS.gothic,
  rooms: ROOM_TINTS,
  layers: {
    shape: { fill: '#3a3549', stroke: '#b3abc6', strokeWidth: 2 },
    inside: { fill: '#262331', stroke: 'none', strokeWidth: 0 },
    detail: { fill: 'none', stroke: '#ece8f4', strokeWidth: 2 },
    light: { fill: 'var(--tint, #e0ad4f)', stroke: 'none', strokeWidth: 0, opacity: 0.8 },
  },
  ground: {
    element: { fill: '#3b2a24', edge: '#ff8d55' },
    blood: { fill: '#3a1a22', edge: '#ff8f8f', dash: '10 6' },
    rift: { fill: '#1d2f3a', edge: '#8fdcff', dash: '2 8' },
    fog: { fill: '#2b2b33', edge: '#b3abc6', dash: '16 10' },
    collapse: { fill: '#08070a', edge: '#57516a' },
  },
  hits: hits('#ece8f4', '#ff8a7a', '#8fb4ff'),
  button: { background: '#262331', border: '2px solid #57516a', radius: '6px', shadow: 'none' },
  mainButton: { background: '#262331', border: '2px solid #e0ad4f', radius: '6px', shadow: 'none' },
  panel: { background: '#1a1822', border: '2px solid #57516a', radius: '8px', shadow: 'none' },
  title: { shadow: 'none', transform: 'none', spacing: '0' },
  Defs: () => null,
  Background: () => null,
  RoomFrame: ({ doors, entered, current, children }) => (
    <g opacity={entered || current ? 1 : 0.6}>
      <rect x={-HALF} y={-HALF} width={HALF * 2} height={HALF * 2} fill="#1a1822" />
      <path d={wallsOf(doors, HALF, GAP)} fill="none" stroke={current ? '#e0ad4f' : '#b3abc6'} stroke-width="4" />
      {children}
    </g>
  ),
  Door: ({ dir, chosen }) => doorAt(dir, <rect x={-GAP} y={-HALF - 4} width={GAP * 2} height="8" fill={chosen ? '#ece8f4' : '#e0ad4f'} />),
  Countdown: ({ left, total }) => (
    <svg width={total * 10} height="12" viewBox={`0 0 ${total * 10} 12`} aria-hidden="true">
      {Array.from({ length: total }, (_, i) => <circle key={i} cx={i * 10 + 5} cy="6" r="3.5" fill={i < left ? '#e0ad4f' : 'none'} stroke="#e0ad4f" />)}
    </svg>
  ),
  BossPicture: ({ boss, share, size, tint }) => (
    <BossFrame size={size} tint={tint}><g opacity={0.4 + share * 0.6}><Picture id={boss} second={isSecond(share)} layers={plain.layers} thin={0.5} /></g></BossFrame>
  ),
  HitEffect: ({ kind, result }) => <Burst kind={kind} result={result} look={{ perfect: '#e0ad4f', good: '#8fb4ff', miss: '#ff8a7a', edge: 'none' }} />,
};
