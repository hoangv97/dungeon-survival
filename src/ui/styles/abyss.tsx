import { isSecond, Picture, useOutline } from '../drawings/Picture.tsx';
import { Backdrop, BossFrame, Burst, Clip, colors, Dial, doorAt, elementLook, elements, FONTS, hits, joined, rough, shardsOf, tile, times, turned } from './parts.tsx';
import type { Point } from './parts.tsx';
import type { ArtStyle, LayerLook, LayerName, RoomFrameProps } from './types.ts';

const LAMP = '#ffc46a';
const layers: Record<LayerName, LayerLook> = {
  shape: { fill: 'color-mix(in srgb, var(--tint, #3f9aa0) 26%, #06212b)', stroke: 'color-mix(in srgb, var(--tint, #6fd3cf) 60%, #0d3a47)', strokeWidth: 1.3 },
  inside: { fill: '#030d13', stroke: 'none', strokeWidth: 0 },
  detail: { fill: 'none', stroke: '#04151c', strokeWidth: 1.8 },
  light: { fill: '#ffdf9e', stroke: 'none', strokeWidth: 0, glow: { color: LAMP, width: 9 } },
};

const HOLLOW: Point[] = [[-34, -54], [34, -54], [55, -34], [55, 34], [34, 54], [-34, 54], [-55, 34], [-55, -34]];
/** A flooded hollow in the rock, lit by a small lamp. */
function Hollow({ doors, entered, current, tint, children }: RoomFrameProps) {
  const lit = entered || current;
  return (
    <g style={tint ? { '--tint': tint } : undefined}>
      {doors.map((dir) => <path key={dir} transform={turned(dir)} d="M-13 -40V-64H13V-40Z" fill={lit ? '#0a2f3b' : '#061a22'} />)}
      <path d={rough('hollow', HOLLOW, 7, 3)} fill={lit ? '#0a2f3b' : '#061a22'} stroke={current ? LAMP : '#17505c'} stroke-width={current ? 3 : 2} />
      {lit && <><circle r="54" fill="url(#abyss-lamp)" /><path d="M0 -54V-44" stroke="#17505c" stroke-width="2" /><circle cy="-41" r="3.5" fill="#ffdf9e" /></>}
      <g opacity={lit ? 1 : 0.45}>{children}</g>
      <g fill="none" stroke="#8fe6e0" opacity={lit ? 0.5 : 0.2}><circle cx="37" cy="20" r="3" /><circle cx="42" cy="8" r="1.8" /><circle cx="-39" cy="30" r="2.2" /></g>
    </g>
  );
}

export const abyss: ArtStyle = {
  id: 'abyss',
  name: 'D · Abyssal deep',
  rough: true,
  colors: colors('#020a0f', '#07181f', '#0c242e', '#1f5663', '#dff3f0', '#8fb8bb', '#ffc46a', '#ff8c78', '#ff948a', '#74c8f0', '#ffd06a', '#e8c274'),
  elements: elements('#ff935c', '#a0e6ff', '#f4ec84', '#8fe08a', '#d5a2f0', '#fff6dc', '#93a2ea'),
  fonts: FONTS.gothic,
  layers,
  elementLayers: elementLook('#04151c'),
  rooms: { path: '#6f9fa3', threat: '#d9705f', haven: '#64c490', arsenal: '#d8a552', market: '#d9bb62', fate: '#b487d8', rite: '#7f8fe0', omen: '#5fb4e0' },
  ground: {
    element: { fill: '#07181f', edge: '#ffc46a' },
    blood: { fill: '#25100f', edge: '#e06a5c', dash: '14 8' },
    rift: { fill: '#04202c', edge: '#74c8f0', dash: '2 10' },
    fog: { fill: '#122a31', edge: '#6d989c', dash: '20 12' },
    collapse: { fill: '#010406', edge: '#1f4a55' },
  },
  hits: hits('#eafffb', '#ff8c78', '#74c8f0'),
  button: { background: 'linear-gradient(#103543, #081d26)', border: '1px solid #2c7482', radius: '16px 16px 20px 20px', shadow: 'inset 0 -10px 20px #020a0f88' },
  mainButton: { background: 'radial-gradient(90% 140% at 50% 0%, #7a5220, #1c1d1a)', border: '1px solid #ffc46a', radius: '16px 16px 20px 20px', shadow: '0 0 26px #ffc46a33' },
  panel: { background: 'linear-gradient(#0a222c, #051118)', border: '1px solid #1f5663', radius: '26px', shadow: '0 20px 50px #000a' },
  title: { shadow: '0 0 26px #ffc46a55', transform: 'none', spacing: '0.04em' },
  Defs: () => (
    <>
      <radialGradient id="abyss-lamp" cy="0.2"><stop offset="0" stop-color={LAMP} stop-opacity="0.55" /><stop offset="0.6" stop-color={LAMP} stop-opacity="0.1" /><stop offset="1" stop-color={LAMP} stop-opacity="0" /></radialGradient>
      <radialGradient id="abyss-beam"><stop offset="0" stop-color="#fff" /><stop offset="0.55" stop-color="#bbb" /><stop offset="1" stop-color="#555" /></radialGradient>
    </>
  ),
  Background: () => (
    <Backdrop background={`${tile(260, 340, "<g fill='#8fe6e0' opacity='.22'><circle cx='30' cy='60' r='1.5'/><circle cx='140' cy='20' r='1'/><circle cx='220' cy='150' r='1.8'/><circle cx='80' cy='220' r='1.2'/><circle cx='180' cy='290' r='1'/><circle cx='20' cy='310' r='1.3'/></g>")}, radial-gradient(70% 36% at 50% 0%, #11505a88, transparent), linear-gradient(#062029, #020a0f 60%, #010507)`} />
  ),
  RoomFrame: Hollow,
  Door: ({ dir, chosen }) => doorAt(dir, <><circle cy="-58" r="17" fill="url(#abyss-lamp)" /><circle cy="-58" r="6" fill={chosen ? '#ffffff' : LAMP} /><path d="M-11 -50Q0 -72 11 -50" fill="none" stroke={LAMP} stroke-width="2" /></>),
  Countdown: ({ left, total, size }) => {
    const depth = -40 + (1 - left / total) * 72;
    return (
      <Dial size={size}>
        <path d="M-22 -50H22V50H-22Z" fill="#04141b" stroke="#1f5663" stroke-width="2" />
        <path d={`M-21 ${depth}H21V49H-21Z`} fill="#0d4654" opacity="0.5" />
        {times(total + 1, (i) => <path key={i} d={`M-22 ${-40 + (i / total) * 72}h${i % 5 ? 8 : 14}`} stroke={i <= total - left ? '#ffc46a' : '#8fb8bb'} stroke-width="2" />)}
        <path d={`M6 -50V${depth}`} stroke="#8fb8bb" stroke-width="1.5" />
        <circle cx="6" cy={depth} r="15" fill="url(#abyss-lamp)" /><circle cx="6" cy={depth} r="6" fill={left > 0 ? '#ffdf9e' : '#ff8c78'} />
        <path d="M-22 44Q-10 32 0 42T22 40V50H-22Z" fill="#010406" />
      </Dial>
    );
  },
  BossPicture: ({ boss, share, size, tint }) => {
    const lost = shardsOf(boss, share, 26).filter((one) => one.lost);
    return (
      <BossFrame size={size} tint={tint}>
        <mask id={`abyss-dark-${boss}`}><rect x="-6" y="-8" width="76" height="78" fill="#555" /><circle cx="20" cy="22" r="42" fill="url(#abyss-beam)" /></mask>
        <circle cx="16" cy="12" r="20" fill="url(#abyss-lamp)" opacity="0.7" />
        <g mask={`url(#abyss-dark-${boss})`}><Picture id={boss} second={isSecond(share)} layers={layers} thin={0.42} /></g>
        {/* Its own light runs out through the wounds. */}
        <Clip path={useOutline(boss, isSecond(share))}>
          <path d={joined(lost)} fill="#010508" opacity="0.8" />
          <path d={joined(lost)} fill="none" stroke={LAMP} stroke-width="1.8" opacity="0.25" /><path d={joined(lost)} fill="none" stroke="#ffdf9e" stroke-width="0.5" />
        </Clip>
        <path d="M14 -8V10" stroke="#2c7482" stroke-width="0.6" /><circle cx="14" cy="12" r="1.8" fill="#ffdf9e" />
      </BossFrame>
    );
  },
  HitEffect: ({ kind, result }) => <Burst kind={kind} result={result} look={{ perfect: '#ffdf9e', good: '#8fe6e0', miss: '#ff7a66', edge: '#04151c' }} />,
};
