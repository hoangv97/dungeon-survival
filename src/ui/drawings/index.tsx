import { useStyle } from '../styles/index.tsx';
import { Picture } from './Picture.tsx';
import type { DrawingId } from './types.ts';

export type { DrawingId } from './types.ts';

interface Props {
  id: DrawingId;
  size?: number;
  /** Where its top left corner is, inside another SVG. */
  x?: number;
  y?: number;
  /** For screen readers. Without it the picture is decoration. */
  label?: string;
  /** A CSS color, such as that of its element. Each style uses it in its own way. */
  tint?: string;
}

/** A picture in the current art style. */
export function Drawing({ id, size = 64, x, y, label, tint }: Props) {
  const { layers, elementLayers = layers } = useStyle();
  return (
    <svg
      x={x} y={y} width={size} height={size} viewBox="-2 -2 68 68" style={tint ? { '--tint': tint } : undefined}
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'}
    >
      <Picture id={id} layers={id.startsWith('element-') ? elementLayers : layers} thin={size > 100 ? 0.6 : 0.72} />
    </svg>
  );
}
