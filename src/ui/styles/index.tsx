import { createContext } from 'preact';
import type { ComponentChildren } from 'preact';
import { useContext } from 'preact/hooks';
import { artStyle } from '../../../config/theme.ts';
import { OwnDrawingsContext } from '../drawings/own.ts';
import { abyss } from './abyss.tsx';
import { campfire } from './campfire.tsx';
import { drownedGlass } from './drownedGlass.tsx';
import { glass } from './glass.tsx';
import { glassWoodcut } from './glassWoodcut.tsx';
import { kintsugi } from './kintsugi.tsx';
import { lacquer } from './lacquer.tsx';
import { manuscript } from './manuscript.tsx';
import { neon } from './neon.tsx';
import { paperCult } from './paperCult.tsx';
import { plain } from './plain.tsx';
import { shadow } from './shadow.tsx';
import { stars } from './stars.tsx';
import { STYLE_IDS } from './types.ts';
import type { ArtStyle, StyleId, Surface } from './types.ts';
import { woodcut } from './woodcut.tsx';
import './styles.css';

export const STYLES: Record<StyleId, ArtStyle> = {
  plain, glass, woodcut, neon, abyss, glassWoodcut, drownedGlass, lacquer, shadow, manuscript, kintsugi, stars, paperCult, campfire,
};

/** The style of the address, such as ?style=glass, or the one in config/theme.ts. */
export function chosenStyle(search = globalThis.location?.search ?? ''): StyleId {
  const asked = new URLSearchParams(search).get('style');
  return STYLE_IDS.find((id) => id === asked) ?? artStyle;
}

const StyleContext = createContext<ArtStyle>(STYLES[artStyle]);

/** The current art style. */
export const useStyle = () => useContext(StyleContext);

const surface = (name: string, { background, border, radius, shadow: around }: Surface) =>
  ({ [`--${name}-background`]: background, [`--${name}-border`]: border, [`--${name}-radius`]: radius, [`--${name}-shadow`]: around });

/** Everything CSS needs as variables, such as var(--accent) and var(--fire). */
export const variablesOf = ({ colors, elements, fonts, button, mainButton, panel, title, answers }: ArtStyle): Record<string, string> => ({
  '--dodge': answers?.dodge ?? colors.mp,
  '--parry': answers?.parry ?? colors.energy,
  ...Object.fromEntries([...Object.entries(colors), ...Object.entries(elements)].map(([name, color]) => [`--${name}`, color])),
  '--title-font': fonts.title,
  '--text-font': fonts.text,
  '--title-shadow': title.shadow,
  '--title-transform': title.transform,
  '--title-spacing': title.spacing,
  ...surface('button', button),
  ...surface('main', mainButton),
  ...surface('panel', panel),
});

const SHARED = {};
/** A page, or part of one, in an art style. Changing "id" switches at once. */
export function StyleProvider({ id = chosenStyle(), children }: { id?: StyleId; children: ComponentChildren }) {
  const style = STYLES[id];
  return (
    <StyleContext.Provider value={style}>
      <OwnDrawingsContext.Provider value={style.drawings ?? SHARED}>
        <div class={`page style-${id}`} style={variablesOf(style)}>
          <svg class="style-defs" aria-hidden="true"><defs><style.Defs /></defs></svg>
          <style.Background />
          {children}
        </div>
      </OwnDrawingsContext.Provider>
    </StyleContext.Provider>
  );
}
