import { isSecond, Picture } from '../drawings/Picture.tsx';
import { Backdrop, BossFrame, Burst, colors, Dial, doorAt, elementLook, elements, FONTS, hits, ROOM_TINTS, tile, times, turned, wallsOf } from './parts.tsx';
import type { ArtStyle, LayerLook, LayerName, RoomFrameProps } from './types.ts';

const GOLD = 'url(#manuscript-gold)';
const BLUE = '#1c3a7c';
const layers: Record<LayerName, LayerLook> = {
  shape: { fill: 'url(#manuscript-silver)', stroke: '#d8ab4e', strokeWidth: 1.2 },
  inside: { fill: 'color-mix(in srgb, var(--tint, #2b50a0) 40%, #0c1a42)', stroke: '#d8ab4e', strokeWidth: 0.8 },
  detail: { fill: 'none', stroke: '#1a1c2c', strokeWidth: 1.3 },
  light: { fill: 'var(--tint, #f3cf74)', stroke: '#8a6420', strokeWidth: 0.6, glow: { color: '#f3cf74', width: 3 } },
};

const VINE = 'M-46 -52Q-30 -44 -16 -52T14 -52T46 -52M-34 -48a3 3 0 1 0 .1 0M-4 -56a3 3 0 1 0 .1 0M26 -48a3 3 0 1 0 .1 0';
/** A page with a painted border. The vines are only painted once you were there. */
function Leaf({ doors, entered, current, tint, children }: RoomFrameProps) {
  const lit = entered || current;
  return (
    <g style={tint ? { '--tint': tint } : undefined}>
      <rect x="-60" y="-60" width="120" height="120" fill={lit ? BLUE : '#0e1734'} />
      {lit && [0, 1, 2, 3].map((dir) => <path key={dir} transform={turned(dir as 0)} d={VINE} fill="none" stroke="#e3bb62" stroke-width="1.5" />)}
      <rect x="-44" y="-44" width="88" height="88" fill="#0b0b10" />
      <rect x="-44" y="-44" width="88" height="88" fill="none" stroke={lit ? GOLD : '#6a5a34'} stroke-width="2.5" />
      {lit && tint && <path d="M-44 -44H-22Q-22 -22 -44 -22Z" style={{ fill: tint }} stroke="#e3bb62" stroke-width="1" />}
      {doors.map((dir) => <rect key={dir} transform={turned(dir)} x="-14" y="-62" width="28" height="19" fill="#0b0b10" />)}
      <path d={wallsOf(doors, 60, 14)} fill="none" stroke={current ? '#fff0c2' : lit ? GOLD : '#6a5a34'} stroke-width={current ? 5 : 3} />
      <path d={doors.map((dir) => { const t = ['M-14 -60V-44M14 -60V-44', 'M60 -14H44M60 14H44', 'M-14 60V44M14 60V44', 'M-60 -14H-44M-60 14H-44']; return t[dir]; }).join('')} stroke={lit ? '#e3bb62' : '#6a5a34'} stroke-width="2.5" />
      <g opacity={lit ? 1 : 0.5}>{children}</g>
    </g>
  );
}

/** Pieces of the border, as fallen when lost. */
const BORDER: [x: number, y: number, width: number, height: number, turn: number][] = [
  [-5, -7, 19, 5, 24], [50, -7, 19, 5, -18], [-5, 64, 19, 5, -14], [64, 14, 5, 18, 16], [-5, 12, 5, 18, -20], [14, 64, 18, 5, 12],
  [32, 64, 18, 5, -10], [50, 64, 19, 5, 20], [14, -7, 18, 5, -22], [32, -7, 18, 5, 15], [-5, 30, 5, 18, 18], [64, 32, 5, 16, -16], [-5, 48, 5, 16, -12], [64, 48, 5, 16, 14], [64, -2, 5, 16, 10], [-5, -2, 5, 14, -10],
];

export const manuscript: ArtStyle = {
  id: 'manuscript',
  name: 'I · Black manuscript',
  rough: true,
  colors: colors('#0b0b10', '#13141d', '#1c1e2b', '#5d5434', '#f4ecd8', '#b9b3a4', '#e8bf62', '#f58a72', '#f79084', '#8fb2f2', '#f0cd6a', '#e8c468'),
  elements: elements('#f58a52', '#9cd4f2', '#f2de6e', '#98d08c', '#cfa0e6', '#fdf5dc', '#a4a6ea'),
  fonts: FONTS.gothic,
  layers,
  elementLayers: elementLook('#0b0b10'),
  rooms: ROOM_TINTS,
  ground: {
    element: { fill: '#13141d', edge: '#e8bf62' },
    blood: { fill: '#321016', edge: '#e8705e', dash: '14 6' },
    rift: { fill: '#101d3e', edge: '#8fb2f2', dash: '3 9' },
    fog: { fill: '#25262f', edge: '#96938a', dash: '18 10' },
    collapse: { fill: '#030305', edge: '#4f482f' },
  },
  hits: hits('#fdf5dc', '#f58a72', '#8fb2f2'),
  button: { background: '#141a33', border: '1px solid #b08d45', radius: '0', shadow: 'inset 0 0 0 3px #0b0b10, inset 0 0 0 4px #6a5a34' },
  mainButton: { background: 'linear-gradient(#24468f, #16295a)', border: '1px solid #f3cf74', radius: '0', shadow: 'inset 0 0 0 3px #0b0b10, inset 0 0 0 4px #e8bf62' },
  panel: { background: '#101118', border: '9px solid #1c3a7c', radius: '0', shadow: '0 0 0 1px #e8bf62, inset 0 0 0 1px #e8bf62' },
  title: { shadow: '0 0 12px #e8bf6244', transform: 'none', spacing: '0.01em' },
  Defs: () => (
    <>
      <linearGradient id="manuscript-gold" gradientUnits="userSpaceOnUse" x1="-60" y1="-60" x2="60" y2="60"><stop offset="0" stop-color="#ffe7a0" /><stop offset="0.5" stop-color="#b98a35" /><stop offset="1" stop-color="#f3cf74" /></linearGradient>
      <linearGradient id="manuscript-silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eceae4" /><stop offset="1" stop-color="#8f92a0" /></linearGradient>
    </>
  ),
  Background: () => (
    <Backdrop background={`${tile(26, 34, "<path d='M0 33.5H26' stroke='#e8bf62' stroke-opacity='.075'/>")}, linear-gradient(90deg, transparent 27px, #e8bf6230 27px 28px, transparent 28px calc(100% - 28px), #e8bf6230 calc(100% - 28px) calc(100% - 27px), transparent 0), radial-gradient(100% 70% at 50% 30%, #181a2a, #0b0b10)`} />
  ),
  RoomFrame: Leaf,
  Door: ({ dir, chosen }) => doorAt(dir, <path d="M0 -70L5 -61L14 -56L5 -51L0 -42L-5 -51L-14 -56L-5 -61Z" fill={chosen ? '#ffffff' : '#f3cf74'} stroke="#0b0b10" stroke-width="2" />),
  Countdown: ({ left, total, size }) => (
    <Dial size={size}>
      <rect x="-20" y="-50" width="40" height="100" fill={BLUE} stroke="#e8bf62" stroke-width="2" />
      <rect x="-13" y="-46" width="26" height="92" fill="#0b0b10" />
      {times(total, (i) => {
        const height = 88 / total;
        const y = 44 - (i + 1) * height;
        return i < left
          ? <rect key={i} x="-9" y={y + 0.6} width="18" height={height - 1.2} fill={(i + 1) % 5 ? '#eceae4' : '#e8bf62'} />
          : <path key={i} d={`M-9 ${y + height / 2}H9`} stroke="#5d5434" stroke-width="1" />;
      })}
      {left > 0 && <path d={`M0 ${40 - left * (88 / total) - 12}Q9 ${40 - left * (88 / total)} 0 ${43 - left * (88 / total)}Q-9 ${40 - left * (88 / total)} 0 ${40 - left * (88 / total) - 12}Z`} fill="#f58a52" stroke="#ffe7a0" stroke-width="1" />}
    </Dial>
  ),
  BossPicture: ({ boss, share, size, tint }) => {
    const whole = Math.ceil(share * BORDER.length);
    const grown = 0.84 + (1 - share) * 0.26;
    return (
      <BossFrame size={size} tint={tint}>
        <rect x="-5" y="-7" width="74" height="76" fill="#0d0e18" />
        <g fill="none" stroke="#e8bf62" stroke-width="0.35" opacity="0.6">{times(24, (i) => <path key={i} d={`M32 30L${32 + Math.sin(i * 0.2618) * 60} ${30 - Math.cos(i * 0.2618) * 60}`} />)}</g>
        <circle cx="32" cy="26" r="21" fill={BLUE} stroke="#e8bf62" stroke-width="0.8" />
        {BORDER.map(([x, y, width, height, turn], i) => (
          <g key={i} transform={i < whole ? undefined : `translate(${(x - 28) * 0.05} ${3 + (i % 3)}) rotate(${turn} ${x + width / 2} ${y + height / 2})`} opacity={i < whole ? 1 : 0.55}>
            <rect x={x} y={y} width={width} height={height} fill={BLUE} stroke="#e8bf62" stroke-width="0.7" />
            <circle cx={x + width / 2} cy={y + height / 2} r="1.3" fill="#e8bf62" />
          </g>
        ))}
        {/* It grows out of its border as it is hurt. */}
        <g transform={`translate(32 34) scale(${grown.toFixed(3)}) translate(-32 -33)`}><Picture id={boss} second={isSecond(share)} layers={layers} thin={0.45} /></g>
        {share < 1 && <g fill="#c8402e">{times(Math.round((1 - share) * 14), (i) => <circle key={i} cx={8 + ((i * 23) % 48)} cy={14 + ((i * 17) % 46)} r={0.5 + (i % 3) * 0.45} />)}</g>}
      </BossFrame>
    );
  },
  HitEffect: ({ kind, result }) => <Burst kind={kind} result={result} look={{ perfect: '#ffe7a0', good: '#8fb2f2', miss: '#e8553f', edge: '#0b0b10' }} />,
};
