import { Backdrop, BossFrame, Burst, colors, Dial, doorAt, elements, hits } from './parts.tsx';
import { glass, GlassBoss, GlassDefs, GlassRoom, Rose, WindowFrame } from './glass.tsx';
import type { ArtStyle } from './types.ts';

const WAVES = 'M-64 -20Q-48 -28 -32 -20T0 -20T32 -20T64 -20M-64 4Q-48 -4 -32 4T0 4T32 4T64 4M-64 28Q-48 20 -32 28T0 28T32 28T64 28';

/** Stained glass at the bottom of the sea. */
export const drownedGlass: ArtStyle = {
  ...glass,
  id: 'drownedGlass',
  name: 'F · Drowned cathedral',
  colors: colors('#030d12', '#081b22', '#0e2831', '#2a5f69', '#e2f4ee', '#93bcba', '#8ff0cf', '#ff907c', '#ff989a', '#7ecbff', '#f2d873', '#dcc880'),
  elements: elements('#ff9466', '#93e2ff', '#f2ea78', '#84e08c', '#cfa0f2', '#f8f7dc', '#94a4f4'),
  rooms: { path: '#5d9c9c', threat: '#cf7466', haven: '#58c28f', arsenal: '#c9a758', market: '#c7b868', fate: '#a184d2', rite: '#7788da', omen: '#4fa9d6' },
  ground: {
    element: { fill: '#081b22', edge: '#8ff0cf' },
    blood: { fill: '#241213', edge: '#e0766a', dash: '12 6' },
    rift: { fill: '#062633', edge: '#7ecbff', dash: '3 9' },
    fog: { fill: '#17313a', edge: '#7fa9ab', dash: '18 10' },
    collapse: { fill: '#010506', edge: '#2a5f69' },
  },
  hits: hits('#effff9', '#ff907c', '#7ecbff'),
  button: { background: 'linear-gradient(160deg, #15404b, #0a2028)', border: '2px solid #2a5f69', radius: '4px 4px 14px 14px', shadow: '0 0 0 3px #02080b, inset 0 -12px 18px #02080b88' },
  mainButton: { background: 'linear-gradient(160deg, #1c6b5c, #0b2c2c)', border: '2px solid #8ff0cf', radius: '4px 4px 14px 14px', shadow: '0 0 0 3px #02080b, 0 0 20px #8ff0cf44' },
  panel: { background: 'linear-gradient(#0b2530, #06141a)', border: '2px solid #2a5f69', radius: '22px 22px 4px 4px', shadow: '0 0 0 4px #02080b' },
  title: { shadow: '0 0 22px #8ff0cf77', transform: 'none', spacing: '0.02em' },
  Defs: () => (
    <>
      <GlassDefs />
      <linearGradient id="drowned-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c7a80" stop-opacity="0.25" /><stop offset="1" stop-color="#021318" stop-opacity="0.75" /></linearGradient>
    </>
  ),
  Background: () => (
    <Backdrop background="repeating-linear-gradient(100deg, transparent 0 90px, #8ff0cf0d 90px 130px, transparent 130px 210px), radial-gradient(80% 45% at 50% 0%, #1f7a7a77, transparent), linear-gradient(#08262e, #030d12 55%, #01060a)" />
  ),
  RoomFrame: (props) => (
    <g>
      <GlassRoom {...props} tint={props.tint ?? '#5d9c9c'} />
      <rect x="-55" y="-55" width="110" height="110" fill="url(#drowned-water)" />
      <path d={WAVES} fill="none" stroke="#c8fff0" stroke-width="1.4" opacity={props.entered || props.current ? 0.22 : 0.1} transform="scale(0.85)" />
      {props.current && <rect x="-57" y="-57" width="114" height="114" fill="none" stroke="#8ff0cf" stroke-width="2" opacity="0.5" />}
    </g>
  ),
  Door: ({ dir, chosen }) => doorAt(dir, <><path d="M-15 -52V-60Q0 -74 15 -60V-52Z" fill={chosen ? '#effff9' : '#8ff0cf'} stroke="#02080b" stroke-width="3" /><path d="M-10 -58Q-5 -62 0 -58T10 -58" stroke="#02080b" stroke-width="2" fill="none" /></>),
  Countdown: ({ left, total, size }) => {
    const level = 50 - (1 - left / total) * 100;
    return (
      <Dial size={size}>
        <Rose left={total} total={total} />
        <clipPath id={`drowned-dial-${left}-${total}`}><circle r="50" /></clipPath>
        <g clip-path={`url(#drowned-dial-${left}-${total})`}>
          <path d={`M-52 ${level}Q-39 ${level - 6} -26 ${level}T0 ${level}T26 ${level}T52 ${level}V56H-52Z`} fill="#03161c" opacity="0.88" />
          <path d={`M-52 ${level}Q-39 ${level - 6} -26 ${level}T0 ${level}T26 ${level}T52 ${level}`} fill="none" stroke="#8ff0cf" stroke-width="2" />
        </g>
      </Dial>
    );
  },
  BossPicture: ({ boss, share, size, tint }) => (
    <BossFrame size={size} tint={tint}>
      <GlassBoss boss={boss} share={share} behind={['#0b2f3a', '#0d3a44', '#0a2434', '#123f42']} dark="#010709">
        <path d="M0 -8H64V70H0Z" fill="url(#drowned-water)" />
        <g fill="none" stroke="#c8fff0" stroke-width="0.4" opacity="0.4">{[6, 18, 30, 42, 54].map((y) => <path key={y} d={`M-4 ${y}q6 -3 12 0t12 0t12 0t12 0t12 0t12 0`} />)}</g>
      </GlassBoss>
      <WindowFrame />
      <path d="M-2 68Q4 50 0 38M4 68Q9 58 6 48M66 68Q60 52 65 42" fill="none" stroke="#2f7d5c" stroke-width="1.6" stroke-linecap="round" />
    </BossFrame>
  ),
  HitEffect: ({ kind, result }) => <Burst kind={kind} result={result} look={{ perfect: '#d6ffef', good: '#7ecbff', miss: '#ff7f6a', edge: '#02080b' }} />,
};
