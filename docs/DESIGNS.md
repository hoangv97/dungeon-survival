# Changing designs and adding styles

How to change a figure or a room, and how to add an art style. No rule of the game depends on any of this.

A picture is made from 2 things that do not know each other:

| | Says | Is in |
|---|---|---|
| **Drawing** | What there is: a cape, a face, a sword | `src/ui/drawings/` |
| **Style** | How it looks: colors, lines, shadow | `src/ui/styles/` |

So a changed drawing changes in every style, and a new style gets all drawings at once.

## Change one design

1. Run `npm run dev` and open `?lab=designs`. Click a name to see only that design, in each chosen style, large and as small as on the map. The page also says which file it is in.
2. Edit its entry there. The page reloads when you save.
3. Run `npm test -- styles`.

| To change | File in `src/ui/drawings/` |
|---|---|
| Heroes | `heroes.ts` |
| Monsters, elites, minibosses, bosses | `monsters.ts`, `elites.ts`, `minibosses.ts`, `bosses.ts` |
| Pictures of rooms | `rooms.ts` |
| Elements, tiles, skills, charms, items, trophies, curses | `things.ts` |

To keep an old version, copy its entry into a text file first, or use git.

### How a drawing is written

It is a list of parts, from back to front. The box is 64 wide and 64 high: 0,0 is top left, the middle is x = 32, and feet stand at about y = 61.

```ts
reaper: [
  ['back', ribbon('46,62 49.5,34 51,8', 2.4, 2.4, 2.4)],   // the pole, behind everything
  ['shape', sym('32,12 40,16 42,26 51,61! 32,62')],        // the cloak
  ['light', circle(32, 37, 1.7)],                          // a glowing brooch, in front
],
```

| Kind of part | For |
|---|---|
| `shape` | The main body, in the color of the element |
| `back` | Things further away, darker |
| `pale` | Faces, bones, metal |
| `inside` | Dark holes: hoods, eyes, mouths |
| `light` | What glows |
| `detail` | Thin lines |
| `shade`, `shine` | Soft shadow and light. They never go over the edge of the figure, so draw them roughly |

| Form (in `shapes.ts`) | Draws |
|---|---|
| `form('x,y x,y x,y')` | A soft closed form through these points. `x,y!` makes a sharp corner |
| `sym('…')` | The same, but you give only the right half, from top to bottom. The left is its mirror image |
| `duo('…')` | A form and its mirror image, such as 2 horns |
| `ribbon('…', 4, 6, 0.2)` | A band along a line, with its widths from start to end: arms, tails, blades, hair. `duoRibbon` draws both sides |
| `curve('…')`, `duoCurve('…')` | An open line, for `detail` |
| `circle`, `oval`, `duoOval`, `star`, `flame`, `drop` | What they say |

`things.ts` is written the same way. Its pictures are also shown at 24 px, so use few and large parts.

### The second look of a boss

From half HP on, a boss gets more parts: `SECOND_LOOK` in `bosses.ts`. `behind` is drawn behind the boss and `front` before it. `?fixture=bossHalf` shows one, and a test finds a boss without it.

### The start screen

`src/ui/screens/TitlePicture.tsx` puts the 8 heroes in two rows before the countdown window of the style. It changes with both. The icon of the browser tab is `public/icon.svg`.

### Keep in mind

- Heroes have pale faces with dark eyes. Most enemies have dark faces with glowing eyes.
- Look at it at map size. If you cannot tell what it is, use fewer and larger parts.
- No white pointed hoods: they look like real hate groups, above all in woodcut.

## Change one design in one style only

Give the style its own version. All other drawings stay the shared ones. In `src/ui/styles/woodcut.tsx`:

```ts
export const woodcut: ArtStyle = {
  id: 'woodcut',
  drawings: {
    bellGolem: [ /* parts, as above */ ],
  },
```

This also works for bosses.

## Change a style

Everything about a style is in its own file, such as `src/ui/styles/glass.tsx`: colors, element colors, the look of each kind of part (`layers`), buttons, room walls, doors, ground, countdown, boss frame and hit effects. `types.ts` explains each field.

`roomPicture.opacity` says how strongly room pictures show on the map.

## Add a style

1. **Name it.** Add its id to `STYLE_IDS` in `src/ui/styles/types.ts`. The build now fails until step 3 is done, so you cannot forget it.
2. **Make its file.** The quick way is to start from a style you like and change only what differs. Create `src/ui/styles/ember.tsx`:

   ```tsx
   import { glass } from './glass.tsx';
   import { colors } from './parts.tsx';
   import type { ArtStyle } from './types.ts';

   export const ember: ArtStyle = {
     ...glass,
     id: 'ember',
     name: 'N · Ember',
     // void, panel, raised, line, text, soft, accent, danger, hp, mp, energy, gold
     colors: colors('#0d0705', '#1c100b', '#2a1810', '#6b4632', '#f7ebdf', '#cfb09b', '#ffb35a', '#ff8076', '#ff8a92', '#8fc0ff', '#ffc94a', '#eccb62'),
   };
   ```

   Colors must be written as `#rrggbb`, so the tests can check that text is readable.
3. **Register it.** Import it in `src/ui/styles/index.tsx` and add it to `STYLES`.
4. **Look at it.** Add its id to `finalists` in `config/theme.ts`. It then shows at `?lab` and `?lab=designs`.
5. **Check it.** Run `npm test -- styles screen` and `npm run build`. The tests check readable text, different element colors, a blue for dodge and a gold for parry (`answers`, if `mp` and `energy` do not fit), and that nothing is missing in `Defs`.

To make it the main style, set `artStyle` in `config/theme.ts`.

If you replace `Defs`, keep what the copied style used there, such as `<GlassDefs />`. Otherwise its shadow and light disappear. A test finds this.

To remove a style, undo steps 1 to 4. `glassWoodcut` and `drownedGlass` use parts of `glass` and `woodcut`, and `paperCult` and `campfire` start from `woodcut`, so those two must stay.
