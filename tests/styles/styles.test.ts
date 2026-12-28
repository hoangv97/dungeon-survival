import { h } from 'preact';
import { describe, expect, it } from 'vitest';
import { artStyle } from '../../config/theme.ts';
import { DRAWINGS } from '../../src/ui/drawings/Picture.tsx';
import { chosenStyle, STYLES } from '../../src/ui/styles/index.tsx';
import { onCircle, shardsOf, wallsOf } from '../../src/ui/styles/parts.tsx';
import { STYLE_IDS } from '../../src/ui/styles/types.ts';

describe('choosing a style', () => {
  it('uses the address, and the config for unknown names', () => {
    expect(chosenStyle('?lab&style=glass')).toBe('glass');
    expect(chosenStyle('?style=oil')).toBe(artStyle);
    expect(chosenStyle('?style=toString')).toBe(artStyle);
    expect(chosenStyle('')).toBe(artStyle);
  });
});

describe('every style', () => {
  it('is listed under its own id and has its own name', () => {
    for (const id of STYLE_IDS) expect(STYLES[id].id).toBe(id);
    expect(new Set(STYLE_IDS.map((id) => STYLES[id].name)).size).toBe(STYLE_IDS.length);
  });

  it.each(Object.values(STYLES))('$id tells hits apart by shape, not only by color', ({ hits }) => {
    expect(new Set(Object.values(hits).map(({ shape }) => shape)).size).toBe(3);
  });

  it.each(Object.values(STYLES))('$id gives each element its own color', ({ elements }) => {
    expect(new Set(Object.values(elements)).size).toBe(7);
  });
});

describe('looks', () => {
  /** All ids in what a component without hooks draws. */
  const idsIn = (node: unknown): string[] => {
    if (Array.isArray(node)) return node.flatMap(idsIn);
    if (!node || typeof node !== 'object') return [];
    const { type, props } = node as { type: unknown; props: { id?: string; children?: unknown } };
    if (typeof type === 'function') return idsIn((type as (props: object) => unknown)(props));
    return [...(props.id ? [props.id] : []), ...idsIn(props.children)];
  };

  it.each(Object.values(STYLES))('$id has everything in Defs that its layers use', ({ Defs, layers, elementLayers }) => {
    const used = [...JSON.stringify([layers, elementLayers]).matchAll(/url\(#([^)]+)\)/g)].map(([, id]) => id);
    expect(idsIn(h(Defs, {}))).toEqual(expect.arrayContaining(used));
  });
});

describe('drawings', () => {
  it('are all different', () => {
    const all = Object.values(DRAWINGS).map((layers) => JSON.stringify(layers));
    expect(new Set(all).size).toBe(all.length);
  });

  it('contain only valid path commands', () => {
    const own = Object.values(STYLES).flatMap(({ drawings = {} }) => Object.entries(drawings));
    for (const [id, layers] of [...Object.entries(DRAWINGS), ...own]) {
      for (const [, path] of layers) expect(path, id).toMatch(/^M[MLHVCSQTAZmlhvcsqtaz0-9\s,.\-]+$/);
    }
  });
});

describe('shared parts', () => {
  it('lose the same pieces of a boss, one after another', () => {
    const lost = (share: number) => shardsOf('furnaceKing', share, 30).flatMap(({ lost: gone }, i) => (gone ? [i] : []));
    expect(lost(1)).toEqual([]);
    expect(lost(0)).toHaveLength(shardsOf('furnaceKing', 1, 30).length);
    for (const i of lost(0.7)) expect(lost(0.4)).toContain(i);
    expect(lost(-1)).toEqual(lost(0));
  });

  it('leave a gap in the wall for each door', () => {
    const lines = (doors: Parameters<typeof wallsOf>[0]) => wallsOf(doors, 50, 10).split('M').length - 1;
    expect([lines([]), lines([0]), lines([0, 1, 2, 3])]).toEqual([4, 5, 8]);
    expect(wallsOf([1], 50, 10)).toContain('M50 -50L50 -10');
  });

  it('count angles clockwise from the top', () => {
    expect(onCircle(10, 0)).toEqual([0, -10]);
    expect(onCircle(10, Math.PI / 2)[0]).toBeCloseTo(10);
  });
});
