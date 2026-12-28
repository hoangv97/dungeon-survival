import { describe, expect, it } from 'vitest';
import { areasOf, outlineOf } from '../../src/ui/map/outlines.ts';

/** The size inside a line, from its corners. Holes count as less than 0. */
const sizeOf = (path: string) => path.split('M').slice(1).map((loop) => {
  const points = loop.replace('Z', '').split('L').map((one) => one.split(' ').map(Number) as [number, number]);
  return points.reduce((sum, [x, y], i) => {
    const [nextX, nextY] = points[(i + 1) % points.length]!;
    return sum + (x * nextY - nextX * y) / 2;
  }, 0) / (128 * 128);
});

describe('areas of special ground', () => {
  it('joins cells of the same kind and element that touch', () => {
    const areas = areasOf({
      '0,0': { kind: 'fog' }, '1,0': { kind: 'fog' }, '2,1': { kind: 'fog' }, '0,1': { kind: 'blood' },
      '5,0': { kind: 'element', element: 'fire' }, '6,0': { kind: 'element', element: 'ice' },
    });
    expect(areas.map(({ cells }) => cells.length).sort()).toEqual([1, 1, 1, 1, 2]);
  });

  it.each([
    ['one cell', ['0,0'], 1, 1],
    ['a row', ['0,0', '1,0', '2,0'], 3, 1],
    ['a corner', ['0,0', '1,0', '1,1'], 3, 1],
    ['a cross', ['0,0', '1,0', '-1,0', '0,1', '0,-1'], 5, 1],
    ['a ring with a hole', ['0,0', '1,0', '2,0', '0,1', '2,1', '0,2', '1,2', '2,2'], 8, 2],
    // These 2 cells only touch at a corner, inside one area.
    ['a hook', ['0,0', '0,1', '0,2', '1,2', '2,2', '2,1', '1,0'], 7, 1],
  ])('draws %s as one line around it, and one for each hole', (_, cells, size, loops) => {
    const sizes = sizeOf(outlineOf(cells));
    expect(sizes).toHaveLength(loops);
    // A little smaller than the cells, because the edge stays inside them.
    const total = sizes.reduce((a, b) => a + b, 0);
    expect(total).toBeGreaterThan(size * 0.78);
    expect(total).toBeLessThan(size);
  });

  it('always gives the same line', () => {
    expect(outlineOf(['3,4', '4,4'])).toBe(outlineOf(['3,4', '4,4']));
  });
});
