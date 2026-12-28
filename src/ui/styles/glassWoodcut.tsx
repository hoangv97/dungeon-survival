import { Backdrop, BossFrame, Burst, Dial, doorAt, elementLook, hits, mix, oneTint, onCircle, pathOf, rough, tile, times, TURN } from './parts.tsx';
import { GlassBoss, GlassDefs, Rose, WindowFrame } from './glass.tsx';
import type { ArtStyle } from './types.ts';
import { BONE, INK, woodcut, WoodDefs, WoodRoom } from './woodcut.tsx';

/** Everything is black and white, except elements and bosses. So a color always means an element. */
export const glassWoodcut: ArtStyle = {
  ...woodcut,
  id: 'glassWoodcut',
  name: 'E · Glass and woodcut',
  colors: { ...woodcut.colors, danger: '#f1ead9', hp: '#f1ead9', mp: '#d6cfbf', energy: '#f1ead9', gold: '#d6cfbf' },
  elements: { fire: '#ff7a45', ice: '#7fd8ff', lightning: '#ffe84f', poison: '#7ee06a', arcane: '#d98cff', light: '#fff4c4', dark: '#a294ff' },
  layers: { ...woodcut.layers, light: { fill: 'var(--tint, #0a0908)', stroke: INK, strokeWidth: 0.8, glow: { color: 'var(--tint, #0a0908)', width: 5 } } },
  elementLayers: elementLook(INK),
  rooms: oneTint(INK),
  ground: { ...woodcut.ground, blood: { fill: '#1c1917', edge: '#ece4d0' } },
  hits: hits('#f1ead9', '#f1ead9', '#f1ead9'),
  mainButton: { background: '#322d26', border: '5px solid #ece4d0', radius: '2px 5px 3px 6px', shadow: 'inset 0 0 0 2px #0a0908, inset 0 0 0 4px #ece4d0' },
  title: { shadow: 'none', transform: 'none', spacing: '0' },
  Defs: () => <><GlassDefs /><WoodDefs /></>,
  Background: () => (
    <Backdrop background={`${tile(300, 300, "<g fill='none' stroke='#ece4d0' opacity='.07' stroke-width='1.5'><circle cx='150' cy='150' r='148'/><circle cx='150' cy='150' r='100'/><circle cx='150' cy='150' r='46'/><path d='M150 2V298M2 150H298M45 45L255 255M255 45L45 255'/></g>")}, #0a0908`} />
  ),
  RoomFrame: (props) => <WoodRoom {...props} tint={undefined} mark="#ffffff" />,
  Door: ({ dir, chosen }) => doorAt(dir, <path d="M-14 -50L-10 -68L0 -58L10 -68L14 -50Z" fill={chosen ? '#8f8878' : BONE} stroke={INK} stroke-width="2.5" />),
  Countdown: ({ left, total, size }) => (
    <Dial size={size}>
      <Rose left={left} total={total} unlit="#24211d" />
      <circle cx={8 + (left / total) * 34} cy={-6} r="15" fill={INK} stroke={BONE} stroke-width="1.5" />
    </Dial>
  ),
  BossPicture: ({ boss, share, size, tint = 'var(--ice)' }) => (
    <BossFrame size={size} tint={tint}>
      <path d={rough('boss', [[-4, -6], [68, -6], [68, 68], [-4, 68]], 1.6, 12)} fill={INK} stroke={BONE} stroke-width="1.6" />
      <path d={times(64, (i) => pathOf([onCircle(50, (i / 64) * TURN - 0.02, 32, 30), onCircle(50, (i / 64) * TURN + 0.02, 32, 30), onCircle(34, (i / 64) * TURN, 32, 30)])).join('')} fill={BONE} opacity="0.75" clip-path="inset(0)" />
      <GlassBoss boss={boss} share={share} behind={[mix(tint, 0.22, INK), mix(tint, 0.12, INK), mix(tint, 0.3, INK), '#171412']} />
      <WindowFrame />
    </BossFrame>
  ),
  HitEffect: ({ kind, result }) => <Burst kind={kind} result={result} look={{ perfect: BONE, good: '#bcb4a2', miss: '#f1ead9', edge: INK, line: result === 'miss' }} />,
};
