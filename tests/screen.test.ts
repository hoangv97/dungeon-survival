import { describe, expect, it } from 'vitest';
import { config } from '../config/index.ts';
import { judge, windowsFor } from '../src/shared/timing.ts';
import { STYLES, variablesOf } from '../src/ui/styles/index.tsx';
import type { ColorName } from '../src/ui/styles/types.ts';

describe('judging a press', () => {
  // Fixed, so tuning config/timing.ts does not matter here.
  const timing = { ...config.timing, dodge: { perfect: 70, good: 180 }, parry: { perfect: 45, good: 90 }, wideTimes: 1.7 };
  const windows = windowsFor('parry', 'normal', timing);

  it.each([[1000, 'perfect'], [955, 'perfect'], [1045, 'perfect'], [954, 'good'], [1090, 'good'], [909, 'miss'], [1091, 'miss']])('%i ms for a hit at 1000 is %s', (press, result) => {
    expect(judge(press, 1000, windows)).toBe(result);
  });

  it('is easier for a dodge and with wide windows', () => {
    expect(judge(1150, 1000, windowsFor('dodge', 'normal', timing))).toBe('good');
    expect(judge(1150, 1000, windowsFor('parry', 'wide', timing))).toBe('good');
  });
});

describe('art styles', () => {
  const light = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const contrast = (a: string, b: string) => {
    const [low, high] = [light(a), light(b)].sort((x, y) => x - y);
    return (high! + 0.05) / (low! + 0.05);
  };

  it.each(Object.values(STYLES))('$id has readable colors', ({ colors, elements }) => {
    const backs: ColorName[] = ['void', 'panel', 'raised'];
    const texts = Object.entries({ ...colors, ...elements }).filter(([name]) => !['void', 'panel', 'raised', 'line'].includes(name));
    for (const [name, color] of texts) for (const back of backs) expect(contrast(color, colors[back]), `${name} on ${back}`).toBeGreaterThanOrEqual(4.5);
  });

  it.each(Object.values(STYLES))('$id has a blue for dodge and a gold for parry, both readable', (style) => {
    const colors = variablesOf(style);
    const [dodge, parry] = [colors['--dodge']!, colors['--parry']!];
    for (const color of [dodge, parry]) for (const back of ['void', 'panel', 'raised'] as const) expect(contrast(color, style.colors[back])).toBeGreaterThanOrEqual(4.5);
    // How much more red than blue: far apart, so nobody has to guess which is which.
    const warmth = (hex: string) => parseInt(hex.slice(1, 3), 16) - parseInt(hex.slice(5, 7), 16);
    expect(warmth(dodge)).toBeLessThan(-40);
    expect(warmth(parry)).toBeGreaterThan(80);
  });

  it.each(Object.values(STYLES))('$id has readable text on its buttons and panels', ({ button, mainButton, panel, colors }) => {
    for (const { background } of [button, mainButton, panel]) {
      // Small text on main buttons is not soft: see styles.css.
      const solid = background.match(/#[0-9a-f]{6}(?![0-9a-f])/g) ?? [];
      for (const back of solid) for (const name of background === mainButton.background ? ['text'] as const : ['text', 'soft'] as const) expect(contrast(colors[name], back), `${name} on ${back}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
