import { isSecond, Picture, useOutline } from '../drawings/Picture.tsx';
import { Backdrop, BossFrame, Burst, Clip, colors, Dial, doorAt, elements, FONTS, hits, joined, onCircle, pathOf, ROOM_TINTS, shardsOf, tile, times, TURN, turned } from './parts.tsx';
import type { Point } from './parts.tsx';
import type { ArtStyle, LayerLook, LayerName, RoomFrameProps } from './types.ts';

const GOLD = '#e6b650';
const layers: Record<LayerName, LayerLook> = {
  shape: { fill: 'url(#kintsugi-clay)', stroke: '#2a2a2e', strokeWidth: 1 },
  inside: { fill: 'color-mix(in srgb, var(--tint, #5a6a74) 45%, #22252b)', stroke: 'none', strokeWidth: 0 },
  detail: { fill: 'none', stroke: GOLD, strokeWidth: 1.5 },
  light: { fill: 'color-mix(in srgb, var(--tint, #e6b650) 80%, white)', stroke: '#2a2a2e', strokeWidth: 0.6 },
};

/** Sides that are not quite straight, but always meet in the middle, so every shard fits every other. */
const SHARD: Point[] = [[-50, -58], [-16, -61], [0, -64], [18, -60], [57, -52], [60, -20], [64, 0], [61, 16], [53, 58], [20, 61], [0, 64], [-14, 60], [-58, 51], [-60, 18], [-64, 0], [-61, -18]];
function Porcelain({ doors, entered, current, tint, children }: RoomFrameProps) {
  const lit = entered || current;
  return (
    <g style={tint ? { '--tint': tint } : undefined}>
      <path d={pathOf(SHARD.map(([x, y]) => [x * 0.94, y * 0.94]))} fill={lit ? 'url(#kintsugi-black)' : '#141518'} stroke={current ? '#fff1c4' : '#3a3d44'} stroke-width={current ? 3 : 1.5} />
      {lit && <path d="M-47 -40Q-20 -54 22 -50" fill="none" stroke="#ffffff" stroke-width="3" opacity="0.16" stroke-linecap="round" />}
      {tint && <circle r="38" fill="none" style={{ stroke: tint }} stroke-width="2" opacity={lit ? 0.65 : 0.25} />}
      {/* Gold runs from the middle through every door and joins the shards. */}
      {doors.map((dir) => (
        <g key={dir} transform={turned(dir)} fill="none" stroke-linecap="round">
          <path d="M0 -64Q3 -56 -1 -50T2 -38" stroke={lit ? GOLD : '#6b5a34'} stroke-width={lit ? 6 : 3} />
          <path d="M-1 -50L-14 -44M-1 -50L10 -47" stroke={lit ? GOLD : '#6b5a34'} stroke-width="2" />
          {lit && <path d="M0 -64Q3 -56 -1 -50T2 -38" stroke="#fff1c4" stroke-width="1.2" />}
        </g>
      ))}
      <g opacity={lit ? 1 : 0.5}>{children}</g>
    </g>
  );
}

export const kintsugi: ArtStyle = {
  id: 'kintsugi',
  name: 'J · Kintsugi',
  rough: true,
  colors: colors('#0c0d0f', '#16181c', '#202329', '#4e535d', '#f2efe8', '#b3b5b8', '#e6b650', '#f28b7a', '#f39489', '#93bde2', '#ecc35c', '#e6b650'),
  elements: elements('#f0895a', '#a2d6e6', '#ead96a', '#9ccb92', '#cda3da', '#fbf6e8', '#a5a7dc'),
  fonts: FONTS.gothic,
  layers,
  rooms: ROOM_TINTS,
  ground: {
    element: { fill: '#16181c', edge: '#e6b650' },
    blood: { fill: '#331512', edge: '#e0705e', dash: '14 6' },
    rift: { fill: '#13232e', edge: '#93bde2', dash: '3 9' },
    fog: { fill: '#2a2d32', edge: '#92969c', dash: '18 10' },
    collapse: { fill: '#030304', edge: '#474b54' },
  },
  hits: hits('#fbf6e8', '#f28b7a', '#93bde2'),
  button: { background: 'linear-gradient(155deg, #2c3037, #181a1f)', border: '1px solid #4e535d', radius: '14px 9px 16px 8px', shadow: 'inset 0 1px 0 #ffffff22, 0 4px 12px #0009' },
  mainButton: { background: 'linear-gradient(155deg, #3d3a33, #23221f)', border: '2px solid #e6b650', radius: '14px 9px 16px 8px', shadow: 'inset 0 1px 0 #ffffff22, 0 4px 12px #0009' },
  panel: { background: 'linear-gradient(155deg, #1d2025, #121316)', border: '1px solid #4e535d', radius: '26px 14px 30px 16px', shadow: 'inset 0 1px 0 #ffffff1c, 0 10px 34px #000a' },
  title: { shadow: 'none', transform: 'none', spacing: '0.03em' },
  Defs: () => (
    <>
      <linearGradient id="kintsugi-clay" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f1ea" /><stop offset="0.6" stop-color="#c9c7c0" /><stop offset="1" stop-color="#8d8f90" /></linearGradient>
      <radialGradient id="kintsugi-black" cx="0.35" cy="0.25" r="0.9"><stop offset="0" stop-color="#3a3e46" /><stop offset="0.5" stop-color="#1f2126" /><stop offset="1" stop-color="#121316" /></radialGradient>
    </>
  ),
  Background: () => (
    <Backdrop background={`${tile(520, 620, "<g fill='none' stroke='#e6b650' stroke-opacity='.2' stroke-width='2'><path d='M0 130L70 150L120 110L210 140L300 90L390 150L520 130M210 140L230 260L180 340L220 460L200 620M230 260L360 300L420 260L520 300M0 300L90 330L180 340M390 150L400 40L380 0M200 0L200 -1M220 460L340 500L360 620M340 500L520 470M0 470L110 500L200 480'/></g>")}, radial-gradient(90% 70% at 30% 10%, #24272d, #0c0d0f)`} />
  ),
  RoomFrame: Porcelain,
  Door: ({ dir, chosen }) => doorAt(dir, <><circle cy="-58" r="10" fill={chosen ? '#ffffff' : GOLD} stroke="#0c0d0f" stroke-width="2" /><path d="M0 -58L-6 -72M0 -58L8 -71M0 -58L-13 -62M0 -58L13 -60" stroke={chosen ? '#ffffff' : GOLD} stroke-width="2.5" /></>),
  Countdown: ({ left, total, size }) => (
    <Dial size={size}>
      <circle r="48" fill="url(#kintsugi-black)" stroke="#4e535d" stroke-width="2" /><circle r="32" fill="#0c0d0f" stroke="#3a3d44" stroke-width="1.5" />
      {/* Whole seams are gold. Each room that passes breaks one open. */}
      {times(total, (i) => {
        const angle = (i / total) * TURN;
        const seam = pathOf([onCircle(48, angle), onCircle(36, angle + 0.09), onCircle(24, angle - 0.05), onCircle(9, angle + 0.05)], false);
        return i < left ? <path key={i} d={seam} fill="none" stroke={GOLD} stroke-width="3" />
          : <path key={i} d={pathOf([onCircle(51, angle - 0.1), onCircle(30, angle), onCircle(51, angle + 0.14)])} fill="#000" stroke="#f28b7a" stroke-width="1" />;
      })}
      <circle r="8" fill={left > 0 ? GOLD : '#f28b7a'} />
    </Dial>
  ),
  BossPicture: ({ boss, share, size, tint }) => {
    const shards = shardsOf(boss, share, 22);
    const apart = 0.02 + (1 - share) * 0.05;
    const picture = <Picture id={boss} second={isSecond(share)} layers={layers} thin={0.4} />;
    return (
      <BossFrame size={size} tint={tint}>
        <circle cx="32" cy="30" r="36" fill="url(#kintsugi-black)" />
        <path d={useOutline(boss, isSecond(share))} fill="#0c0d0f" stroke="#0c0d0f" stroke-width="2" />
        {shards.map(({ path, center: [x, y], lost }, i) => (
          <Clip
            key={i} path={path} opacity={lost ? 0.4 : 1}
            transform={`translate(${((x - 32) * apart * (lost ? 2.4 : 1)).toFixed(2)} ${((y - 32) * apart + (lost ? 3 : 0)).toFixed(2)})${lost ? ` rotate(${(i % 2 ? 1 : -1) * (8 + (i % 4) * 4)} ${x.toFixed(1)} ${y.toFixed(1)})` : ''}`}
          >{picture}</Clip>
        ))}
        <Clip path={useOutline(boss, isSecond(share))} opacity={Math.max(0, share * 1.6 - 0.6)}><path d={joined(shards)} fill="none" stroke={GOLD} stroke-width="1" /><path d={joined(shards)} fill="none" stroke="#fff1c4" stroke-width="0.25" /></Clip>
      </BossFrame>
    );
  },
  HitEffect: ({ kind, result }) => <Burst kind={kind} result={result} look={{ perfect: '#f6d27a', good: '#f4f1ea', miss: '#e8604c', edge: '#0c0d0f' }} />,
};
