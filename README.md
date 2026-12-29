# Untitled

A tense survival run for the browser. Build a map door by door, gather weapons and skills before the countdown ends, and beat 3 bosses in turn-based fights with timed dodges and parries.

**Status:** all 16 steps are built. Still open: runs played by hand, tests on real phones, listening to the sounds, and Vietnamese read by a native speaker. The [build plan](docs/BUILD_PLAN.md) says which balance goals are not met yet.

- [Rules](docs/RULE.md)
- [Build plan](docs/BUILD_PLAN.md)

## Run it

You need [Node.js](https://nodejs.org) 24 or later.

```bash
npm install
npm run dev
```

| Command | Does |
|---|---|
| `npm run dev` | Runs the game and reloads when you change something |
| `npm run dev:phone` | The same, and also opens it to phones on your network |
| `npm test` | Runs all tests |
| `npm run build` | Checks types and builds the game into `dist` |
| `npm run preview` | Runs the built game |
| `npm run sim` | Plays many runs without a screen and reports the balance. See below |

## Special addresses

| Address | Shows |
|---|---|
| `?playtest` | The game with a panel: change any number while playing, copy the changes, enter a seed, jump to an act or boss, get any gear. Saved apart from the real game |
| `?fixture` | A list of sample states. `?fixture=bossHalf` opens one |
| `?arena` | The test arena: choose an opponent, a weapon and a defence mode, and fight |
| `?lab` | The style lab: a map, a fight and 2 bosses in the 2 chosen art styles. Arrow keys change the style. `?lab=all` shows all 11 |
| `?lab=designs` | Large pictures of all heroes, monsters, elites, minibosses, bosses and rooms, in both chosen styles. Click a name to see only that one |
| `?style=lacquer` | Any page in another art style, such as `?arena&style=lacquer` |

## Check the balance

```bash
npm run sim -- --runs 100 --defender average --set run.countdown.0=12
```

`--runs` counts for each combination. `--hero`, `--difficulty` and `--defender` take a name, a list with commas, or `all`. `--set` tries another number and can be used several times. `--player stretch` makes weak fights last. `--details` lists how often each thing is taken.

## Change the game

Everything you can change is in [config](config). If a number is wrong, the game shows the file, the place and what is wrong.

| To change | Edit |
|---|---|
| The name of the game | `gameName` in `config/text/en/common.ts` and `config/text/vi/common.ts` |
| Countdown, energy, MP and gold | [config/run.ts](config/run.ts) |
| Doors, tiles and nests | [config/map.ts](config/map.ts) |
| Which rooms appear, and how often | [config/rooms.ts](config/rooms.ts) |
| Speed of all attacks (`slower`), dodge and parry windows | [config/timing.ts](config/timing.ts) |
| Damage, stagger, parry and the weapon styles | [config/combat.ts](config/combat.ts) |
| Heroes and how much they carry | [config/heroes.ts](config/heroes.ts) |
| Weapons, skills, charms, trophies, curses | the file with that name in [config](config) |
| Consumables, gold and other loot | [config/items.ts](config/items.ts) |
| Events and what special rooms do | [config/events.ts](config/events.ts) |
| Shops | [config/shop.ts](config/shop.ts) |
| Elements, marks and reactions | [config/elements.ts](config/elements.ts) |
| Special ground | [config/grounds.ts](config/grounds.ts) |
| Enemies, bosses, and flee prices | [config/enemies.ts](config/enemies.ts), [config/bosses.ts](config/bosses.ts) |
| What each difficulty changes | [config/difficulty.ts](config/difficulty.ts) |
| Switch things on or off | [config/enabled.ts](config/enabled.ts) |
| The art style | [config/theme.ts](config/theme.ts) |
| How heroes, enemies and rooms look, or add an art style | [docs/DESIGNS.md](docs/DESIGNS.md) |
| Names, descriptions and hints | [config/text](config/text) |
| Sounds | [src/audio/sounds.ts](src/audio/sounds.ts) |
| Music | [src/audio/music.ts](src/audio/music.ts) |

## Find your way around

| Folder | Contains |
|---|---|
| `config` | All numbers, names and texts, and their checks |
| `src/engine` | The rules, with no browser code. `applyAction` in `reducer.ts` is the only way to change a run |
| `src/engine/types.ts` | The shared contract: state, actions, events and config |
| `src/shared` | Judging dodges and parries |
| `src/arena` | The test arena |
| `src/store`, `src/audio` | Saving and settings, sounds |
| `src/ui` | Everything on screen: `map`, `combat`, `screens` (start, menus, end), `hints`, `playtest`, `styles` and `drawings`, and shared parts in `kit` |
| `fixtures` | Sample states |
| `sim`, `tests` | Simulator and tests |

## Licenses

The fonts are Alegreya Sans and Grenze, under the SIL Open Font License. Keep [public/font-licenses.txt](public/font-licenses.txt) with the published game.
