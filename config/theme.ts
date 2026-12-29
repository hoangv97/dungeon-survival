import type { StyleId } from '../src/ui/styles/types.ts';

/**
 * The art style: one of STYLE_IDS in src/ui/styles/types.ts.
 * "glass" is the main style and "woodcut" the second. ?style=woodcut in the address shows another without changing this.
 */
export const artStyle: StyleId = 'paperCult';

/**
 * The styles that will be finished, main style first, and those to be judged (paperCult, campfire). Shown at ?lab and ?lab=designs. ?lab=all shows all.
 * To add a style: docs/DESIGNS.md.
 */
export const finalists: StyleId[] = ['glass', 'woodcut', 'paperCult', 'campfire'];
