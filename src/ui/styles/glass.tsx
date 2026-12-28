import { isSecond, Picture, useOutline } from '../drawings/Picture.tsx';
import type { BossId } from '../../engine/types.ts';
import { Backdrop, BossFrame, Burst, Clip, colors, Dial, doorAt, elements, FONTS, hits, joined, mix, petal, ROOM_TINTS, shardsOf, tile, times, turned, wallsOf } from './parts.tsx';
import type { Point } from './parts.tsx';
import type { ArtStyle, Looks, RoomFrameProps } from './types.ts';

const LEAD = '#050507';
const RIM = '#4c4f5e';
const HALF = 60;
const GAP = 15;
/** All rooms are of this one glass. Only the pane in the corner has the color of the room type. */
const ROOM = '#8b9ac8';
const PANE = 'var(--tint, #9fb0d8)';

/** Small diamond panes, as in old church windows. */
const LATTICE = 'M-60 -20L-20 -60M-60 20L20 -60M-60 60L60 -60M-20 60L60 -20M20 60L60 20M60 -20L20 -60M60 20L-20 -60M60 60L-60 -60M20 60L-60 -20M-20 60L-60 20';

/** A clear floor of glass between lead walls, the same in every room. Only visited rooms are lit. */
export function GlassRoom({ doors, open = [], entered, current, tint = ROOM, children }: RoomFrameProps) {
  const lit = entered || current;
  const floor = lit ? mix(ROOM, 0.3, '#10132a') : mix(ROOM, 0.1, '#0c0e19');
  const rim = current ? '#ffe9a8' : lit ? mix(ROOM, 0.75, '#ffffff') : mix(ROOM, 0.35, RIM);
  const walls = wallsOf(doors, HALF, GAP);
  return (
    <g>
      {open.map((dir) => <rect key={dir} transform={turned(dir)} x={-GAP} y="-65" width={GAP * 2} height="12" style={{ fill: floor }} />)}
      <rect x={-HALF} y={-HALF} width={HALF * 2} height={HALF * 2} style={{ fill: floor }} />
      <path d={LATTICE} fill="none" stroke={LEAD} stroke-width="1.6" opacity={lit ? 0.26 : 0.6} />
      {lit && <circle r="60" fill="url(#glass-light)" />}
      {/* The kind of room, as a pane in the corner. */}
      <path d="M-60 -60H-30L-60 -30Z" style={{ fill: lit ? tint : mix(tint, 0.45) }} stroke={LEAD} stroke-width="3" />
      {open.map((dir) => <path key={dir} transform={turned(dir)} d={`M${-GAP} -65V-58M${GAP} -65V-58`} stroke={LEAD} stroke-width="7" />)}
      <path d={walls} fill="none" stroke={LEAD} stroke-width="10" stroke-linecap="square" />
      <path d={walls} fill="none" style={{ stroke: rim }} stroke-width={current ? 3.5 : 2} />
      {children}
    </g>
  );
}

export const glassLayers: Looks = {
  shape: { fill: mix(PANE, 0.78, '#141a3a'), stroke: LEAD, strokeWidth: 2.6 },
  inside: { fill: mix(PANE, 0.32, '#120f26'), stroke: LEAD, strokeWidth: 1.8 },
  detail: { fill: 'none', stroke: LEAD, strokeWidth: 1.8 },
  light: { fill: '#fff3c2', stroke: LEAD, strokeWidth: 0.5, glow: { color: '#ffe9a0', width: 4 } },
  back: { fill: mix(PANE, 0.42, '#141630'), stroke: LEAD, strokeWidth: 1 },
  pale: { fill: mix(PANE, 0.14, '#f4ead6'), stroke: LEAD, strokeWidth: 1 },
  shade: { fill: '#0a0620', stroke: 'none', strokeWidth: 0, opacity: 0.34 },
  shine: { fill: '#fff8e6', stroke: 'none', strokeWidth: 0, opacity: 0.4 },
  volume: { fill: 'url(#glass-volume)', stroke: 'none', strokeWidth: 0 },
};

const WINDOW = 'M1 68V24C4 8 18 -2 32 -7C46 -2 60 8 63 24V68Z';
/** So crowns and halos fit under the arch. */
const SMALLER = 'translate(32 36) scale(0.88) translate(-32 -34)';
const fromFace = ([x, y]: Point) => Math.hypot(x - 32, y - 27);
/** Also used by the two mixed styles, with other glass behind the boss. */
export function GlassBoss({ boss, share, behind, dark = '#030305', children }: { boss: BossId; share: number; behind: string[]; dark?: string; children?: preact.ComponentChildren }) {
  // The glass breaks from the edge inwards, so the face stays to the end.
  const all = shardsOf(boss, share, 34);
  const inwards = [...all].sort((a, b) => fromFace(b.center) - fromFace(a.center));
  const broken = new Set(inwards.slice(0, all.filter(({ lost }) => lost).length));
  const shards = all.map((one) => ({ ...one, lost: broken.has(one) }));
  const [left, lost] = [shards.filter((one) => !one.lost), shards.filter((one) => one.lost)];
  return (
    <Clip path={WINDOW}>
      {shards.map(({ path }, i) => <path key={i} d={path} style={{ fill: behind[i % behind.length] }} />)}
      <circle cx="32" cy="26" r="40" fill="url(#glass-light)" opacity={0.3 + share * 0.7} />
      <path d={joined(shards)} fill="none" stroke={LEAD} stroke-width="0.75" />
      <g transform={SMALLER}><Picture id={boss} second={isSecond(share)} layers={glassLayers} thin={0.45} /></g>
      {children}
      {/* Over the figure the lead is thin, so its face stays clear. */}
      <path d={joined(left)} fill="none" stroke={LEAD} stroke-width="0.35" opacity="0.4" />
      {/* Broken panes: dark, with a bright, sharp edge. */}
      <path d={joined(lost)} fill={dark} fill-opacity="0.66" stroke="#c9d6ff" stroke-width="0.3" />
      <Clip path={joined(lost)}><path transform={SMALLER} d={useOutline(boss, isSecond(share))} style={{ fill: 'none', stroke: mix(PANE, 0.55) }} stroke-width="0.5" stroke-dasharray="1.5 1.5" /></Clip>
    </Clip>
  );
}
export const WindowFrame = () => <><path d={WINDOW} fill="none" stroke={LEAD} stroke-width="3.4" /><path d={WINDOW} fill="none" stroke={RIM} stroke-width="1" /></>;

export const Rose = ({ left, total, unlit = '#12131d' }: { left: number; total: number; unlit?: string }) => {
  const glows = ['var(--fire)', 'var(--gold)', 'var(--arcane)', 'var(--ice)', 'var(--poison)', 'var(--dark)'];
  return (
    <>
      <circle r="50" fill={LEAD} />
      {times(total, (i) => <path key={i} d={petal(i, total, 19, 46)} style={{ fill: i < left ? glows[i % glows.length] : unlit }} stroke={LEAD} stroke-width="1.5" />)}
      {times(6, (i) => <path key={i} d={petal(i, 6, 4, 16)} style={{ fill: left > 0 ? 'var(--accent)' : unlit }} />)}
      <circle r="50" fill="none" stroke={RIM} stroke-width="2" />
    </>
  );
};

export const GlassLight = ({ id }: { id: string }) => (
  <radialGradient id={id}><stop offset="0" stop-color="#fff6d8" stop-opacity="0.42" /><stop offset="0.55" stop-color="#fff0c0" stop-opacity="0.12" /><stop offset="1" stop-color="#fff0c0" stop-opacity="0" /></radialGradient>
);

/** Light from above on every part of a picture. */
export const GlassDefs = () => (
  <>
    <GlassLight id="glass-light" />
    <linearGradient id="glass-volume" x1="0.3" y1="0" x2="0.6" y2="1"><stop offset="0" stop-color="#fff6de" stop-opacity="0.42" /><stop offset="0.45" stop-color="#fff6de" stop-opacity="0" /><stop offset="1" stop-color="#0a0626" stop-opacity="0.5" /></linearGradient>
  </>
);

export const glass: ArtStyle = {
  id: 'glass',
  name: 'A · Stained glass',
  rough: false,
  colors: colors('#08080e', '#12131f', '#1c1e30', '#4c4f66', '#f3efe4', '#b9b9d0', '#ffcf5a', '#ff8076', '#ff8a92', '#86b6ff', '#ffc94a', '#eccb62'),
  elements: elements('#ff7a45', '#7fd8ff', '#ffe84f', '#7ee06a', '#d98cff', '#fff4c4', '#a294ff'),
  fonts: FONTS.gothic,
  layers: glassLayers,
  rooms: ROOM_TINTS,
  roomPicture: { opacity: 0.5, tint: ROOM },
  ground: {
    element: { fill: '#14131f', edge: '#ffcf5a', dash: '0.1 9' },
    blood: { fill: '#38101c', edge: '#e2505e' },
    rift: { fill: '#0e2a44', edge: '#6fc4ee', dash: '14 8' },
    fog: { fill: '#262a3a', edge: '#8d93ad', dash: '4 9' },
    collapse: { fill: '#1b1d2a', edge: '#5b5f78' },
  },
  hits: hits('#ffffff', '#ff7a5e', '#86b6ff'),
  button: { background: 'linear-gradient(160deg, #272a48, #171829)', border: '2px solid #4c4f66', radius: '4px', shadow: '0 0 0 3px #050507, inset 0 1px 0 #ffffff22' },
  mainButton: { background: 'linear-gradient(160deg, #6b3a10, #33180a)', border: '2px solid #ffcf5a', radius: '4px', shadow: '0 0 0 3px #050507, 0 0 18px #ffb84055' },
  panel: { background: '#12131f', border: '2px solid #4c4f66', radius: '18px 18px 4px 4px', shadow: '0 0 0 4px #050507, inset 0 0 40px #3b3f8c33' },
  title: { shadow: '0 0 18px #ffb84066', transform: 'none', spacing: '0.01em' },
  Defs: GlassDefs,
  Floor: () => (
    <>
      <rect x="-64" y="-64" width="128" height="128" fill="#07080f" />
      <rect x="-61" y="-61" width="122" height="122" rx="5" fill="#151826" />
      <path d="M-61 40Q-20 34 6 61M61 -30Q34 -34 28 -61M-40 -34l14 -5M22 18l12 4M-18 12l7 -9M38 42l9 -4" fill="none" stroke="#ffffff" stroke-opacity="0.07" stroke-width="2" />
    </>
  ),
  Background: () => (
    <Backdrop background={`${tile(120, 208, "<g fill='none' stroke='#000' stroke-width='3'><path d='M60 0L120 35V104L60 139L0 104V35ZM60 139V208M0 104L-60 139M120 104L180 139'/></g>")}, radial-gradient(120% 60% at 15% 0%, #35205c88, transparent), radial-gradient(90% 60% at 95% 20%, #0f3b5c88, transparent), radial-gradient(100% 50% at 50% 100%, #4a1a1a77, transparent), #08080e`} />
  ),
  RoomFrame: GlassRoom,
  Door: ({ dir, chosen }) => doorAt(dir, <>
    <rect x="-25" y="-77" width="50" height="30" rx="10" fill="#ffb93d" opacity="0.42" />
    <rect x="-16" y="-66" width="32" height="11" rx="2" fill={chosen ? '#fff6d8' : '#ffb93d'} stroke={LEAD} stroke-width="3" /><path d="M0 -66V-55" stroke={LEAD} stroke-width="2" />
  </>),
  Countdown: ({ left, total, size }) => <Dial size={size}><Rose left={left} total={total} /></Dial>,
  BossPicture: ({ boss, share, size, tint }) => (
    <BossFrame size={size} tint={tint}>
      <GlassBoss boss={boss} share={share} behind={['#1a1440', '#0f2348', '#2b1238', '#11183a', '#331627']} />
      <WindowFrame />
    </BossFrame>
  ),
  HitEffect: ({ kind, result }) => <Burst kind={kind} result={result} look={{ perfect: '#ffe27a', good: '#86d0ff', miss: '#ff5a4d', edge: LEAD }} />,
};
