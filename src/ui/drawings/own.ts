import { createContext } from 'preact';
import type { DrawingId, Parts } from './types.ts';

/** Drawings that the current style has instead of the shared ones: "drawings" in its file. Set by StyleProvider. */
export type OwnDrawings = Partial<Record<DrawingId, Parts>>;
export const OwnDrawingsContext = createContext<OwnDrawings>({});
