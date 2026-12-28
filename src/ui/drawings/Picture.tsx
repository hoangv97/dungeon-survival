import { useContext, useId } from 'preact/hooks';
import { config } from '../../../config/index.ts';
import type { BossId } from '../../engine/types.ts';
import type { LayerLook, Looks } from '../styles/types.ts';
import { BOSS_DRAWINGS, SECOND_LOOK } from './bosses.ts';
import { HERO_DRAWINGS } from './heroes.ts';
import { ELITE_DRAWINGS } from './elites.ts';
import { MINIBOSS_DRAWINGS } from './minibosses.ts';
import { MONSTER_DRAWINGS } from './monsters.ts';
import { OwnDrawingsContext } from './own.ts';
import { ROOM_DRAWINGS } from './rooms.ts';
import { THING_DRAWINGS } from './things.ts';
import type { DrawingId, Parts, Tone } from './types.ts';

/** The shared drawings. Every id has one, or the build fails. */
export const DRAWINGS: Record<DrawingId, Parts> = {
  ...ROOM_DRAWINGS, ...HERO_DRAWINGS, ...MONSTER_DRAWINGS, ...ELITE_DRAWINGS, ...MINIBOSS_DRAWINGS, ...BOSS_DRAWINGS, ...THING_DRAWINGS,
};

const isSolid = (tone: Tone) => tone === 'shape' || tone === 'back' || tone === 'pale';
/** Everything that is not see-through, as one path. */
const silhouetteOf = (parts: Parts) => parts.filter(([tone]) => isSolid(tone)).map(([, path]) => path).join('');

/** The parts of a drawing in the current style: its own, or the shared ones. */
function useParts(id: DrawingId, second = false): Parts {
  const parts = useContext(OwnDrawingsContext)[id] ?? DRAWINGS[id];
  const more = second ? SECOND_LOOK[id as BossId] : undefined;
  return more ? [...more.behind, ...parts, ...more.front] : parts;
}
/** Whether a boss with this share of its HP shows its second look. */
export const isSecond = (share: number) => share <= config.combat.secondHalfAt;
/** The outline of a drawing, to clip cracks and seams to it. */
export const useOutline = (id: DrawingId, second = false) => silhouetteOf(useParts(id, second));

/** For styles without their own look for the softer tones. */
function lookOf(tone: Tone, looks: Looks): LayerLook {
  const own = looks[tone];
  if (own) return own;
  if (tone === 'shade') return { fill: '#000000', stroke: 'none', strokeWidth: 0, opacity: 0.25 };
  if (tone === 'shine') return { fill: '#ffffff', stroke: 'none', strokeWidth: 0, opacity: 0.18 };
  return looks.shape;
}

/**
 * A drawing with a given look, as part of an SVG in units of 64. For styles that build their own pictures.
 * Everything else uses <Drawing>. "thin" makes lines finer in large pictures. "second" is for bosses from half HP on.
 */
export function Picture({ id, layers: looks, thin = 1, second }: { id: DrawingId; layers: Looks; thin?: number; second?: boolean }) {
  const clip = `${useId()}-${id}`;
  const parts = useParts(id, second);
  const outline = silhouetteOf(parts);
  const { stroke, strokeWidth, glow } = looks.shape;
  return (
    <g stroke-linejoin="round" stroke-linecap="round">
      {parts.some(([tone]) => tone === 'shade' || tone === 'shine') && <clipPath id={clip}><path d={outline} /></clipPath>}
      {/* One line around the whole figure. Between its parts there is only a fine one. */}
      {glow && <path d={outline} style={{ fill: 'none', stroke: glow.color }} stroke-width={glow.width} opacity="0.22" />}
      <path d={outline} style={{ fill: stroke, stroke }} stroke-width={strokeWidth * thin * 1.3} />
      {parts.map(([tone, path], i) => {
        const look = lookOf(tone, looks);
        const soft = tone === 'shade' || tone === 'shine';
        const width = look.strokeWidth * thin * (tone === 'shape' ? 0.4 : tone === 'detail' ? 0.6 : 1);
        return (
          <g key={i} opacity={look.opacity} clip-path={soft ? `url(#${clip})` : undefined}>
            {look.glow && tone !== 'shape' && <path d={path} style={{ fill: 'none', stroke: look.glow.color }} stroke-width={look.glow.width} opacity="0.22" />}
            <path
              d={path} style={{ fill: look.fill, stroke: look.stroke }} stroke-width={width} stroke-dasharray={look.dash}
              marker-start={look.marker} marker-mid={look.marker} marker-end={look.marker}
            />
            {looks.volume && isSolid(tone) && <path d={path} style={{ fill: looks.volume.fill }} />}
          </g>
        );
      })}
    </g>
  );
}
