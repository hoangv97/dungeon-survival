# Untitled: Build Plan (for rules version 0.1.0)

How to build the game in [RULE.md](RULE.md). If the two disagree, RULE.md wins.

Each step can be given to a fresh session on its own. To start one, say: **"Read docs/BUILD_PLAN.md sections 1 to 4 and step N, then build step N."**

## 1. Order

| # | Step | Needs | Can run beside |
|---|---|---|---|
| 0 | [Foundation](#step-0-foundation) | nothing | none; do it first |
| 1 | [Map](#step-1-map) | 0 | 2 to 12 |
| 2 | [Run rules](#step-2-run-rules) | 0 | 1, 3 to 12 |
| 3 | [Combat rules and test arena](#step-3-combat-rules-and-test-arena) | 0 | 1, 2, 6 to 12 |
| 4 | [Enemies and bosses](#step-4-enemies-and-bosses) | 0, 3 | 5 and all others |
| 5 | [Heroes, gear and loot](#step-5-heroes-gear-and-loot) | 0, 3 | 4 and all others |
| 6 | [Peaceful rooms, shops and events](#step-6-peaceful-rooms-shops-and-events) | 0 | 1 to 5, 7 to 12 |
| 7 | [Saving, settings and Compendium data](#step-7-saving-settings-and-compendium-data) | 0 | 1 to 6, 8 to 12 |
| 8 | [Style system and style lab](#step-8-style-system-and-style-lab) | 0 | 1 to 7, 9 to 12 |
| 9 | [Map screen](#step-9-map-screen) | 0 | 1 to 8, 10 to 12 |
| 10 | [Combat screen](#step-10-combat-screen) | 0 | 1 to 9, 11, 12 |
| 11 | [Start screen and menus](#step-11-start-screen-and-menus) | 0 | 1 to 10, 12 |
| 12 | [Sound](#step-12-sound) | 0 | 1 to 11 |
| 13 | [Final art](#step-13-final-art) | 8 and your choice of style | 14, 15 |
| 14 | [Full run](#step-14-full-run) | 1 to 12 | 13, 15 |
| 15 | [Simulator and balance](#step-15-simulator-and-balance) | 1 to 6 | 13, 14 |
| 16 | [Playtest panel and release](#step-16-playtest-panel-and-release) | 13, 14 | none |

**Recommended order:** 0, then 3 and 8, then the rest. Steps 3 and 8 answer the two biggest open questions first.

**Three stops for you to play and decide**

| After | Question | If the answer is no |
|---|---|---|
| Step 3 | Is defending fun with plain boxes? | Change windows and patterns before building more enemies |
| Step 8 | Which art style? | Try other values in the style folders. Nothing else waits, except step 13 |
| Step 14 | Is one act tense? | Change countdown, energy and enemy damage before finishing |

## 2. Technical choices

| Part | Choice |
|---|---|
| Language | TypeScript, strict mode |
| Screen | Preact, with SVG for all pictures |
| Build and tests | Vite and Vitest. Node.js 24 or later |
| Saving | Browser `localStorage`. No server or account |

**Rules for all code**

1. The game rules live in `src/engine` and never use the browser.
2. `applyAction(state, action, config)` is the only way to change a run. It returns `{ state, events }`. An action that is not allowed returns the same state and a reason.
3. The state is plain data that can be written as JSON.
4. Random results come from `rngFor(seed, act, purpose, ...)`, with one name per decision. Reloading or a different order never changes a result. `Math.random` is only used to create a new seed.
5. The screen never guesses what happened. It reads events.
6. Timing is measured on screen. Only the result enters the engine: `perfect`, `good` or `miss`.
7. No balance number in `src/engine`. A test searches for number literals other than 0, 1 and 2, except in `rng.ts` and `grid.ts`.
8. No text for players outside `config/text/`.

## 3. Shared parts, fixed in step 0

This is what makes the steps independent. Later steps build against these, not against each other's code.

### Folders

```
config/                 numbers and names (RULE.md section 16)
  checks/               one check per config file, collected by check.ts
  text/en/  text/vi/    common, rooms, events, enemies, bosses, gear, map, combat, screens, hints
src/
  engine/
    ids.ts              every id: rooms, enemies, skills and so on
    types.ts            GameState, Action, GameEvent, Config
    rng.ts  grid.ts  lookup.ts  effects.ts  reducer.ts
    validate.ts         problemsInState(state, cfg)
    handlers/           map.ts  run.ts  combat.ts  gear.ts  rooms.ts
    map/  run/  combat/  gear/  rooms/
    combat/rules/       enemies.ts  bosses.ts  gear.ts
  shared/               timing.ts judges a press, comboJudge.ts a whole combo
  store/  audio/
  ui/
    App.tsx             chooses the screen
    kit/                Button, Panel, Card, Counter
    styles/  drawings/  map/  combat/  screens/
  arena/                test arena (step 3)
fixtures/               sample states (below)
sim/                    simulator (step 15)
tests/
```

### Main types

| Type | Holds |
|---|---|
| `GameState` | version, seed, difficulty, hero, act, `phase`, countdown, resources, gear, curses, `map`, `fight` or none, `offer` or none, boss order, stats |
| `phase` | `map`, `room`, `fight`, `loot`, `won`, `lost` |
| `map` | placed rooms, drawn cards, tiles, ground, nests, player cell, previous cell, center of the act |
| `fight` | fighters, turn order, round, current combo and next hit, marks, stagger, gauge, defence mode |
| `Pattern` | list of hits: kind, time in ms, damage factor; also when a weak point is open |
| `Effect` | one small thing that happens: damage, mark, stagger, heal, MP, energy, gold, shield, turn shift, curse, give gear and so on |
| `CombatRule` | optional functions called at fixed moments: fight start, turn start, before damage, after hit, after defence, turn end, fight end |

- Skills, charms, items and enemies are **lists of `Effect`** in the config where possible.
- Anything special is a `CombatRule`, looked up by id in `combat/rules/`.

### Actions

| Group | Actions | Handler |
|---|---|---|
| Map | `openDoor`, `redraw`, `placeRoom` | `map.ts` |
| Run | `startRun`, `enterRoom`, `faceBoss`, `keepExploring`, `setDefence` | `run.ts` |
| Combat | `attack`, `skill`, `finale`, `reap`, `shoot`, `swapWeapon`, `breakShard`, `useItem`, `defend`, `flee` | `combat.ts` |
| Gear | `chooseOffer`, `refuseOffer`, `replaceGear`, `wearCharm`, `useItemOnMap` | `gear.ts` |
| Rooms | `useRoom`, `chooseEvent`, `buy`, `sell`, `bet` | `rooms.ts` |

`defend` carries the hit number, the answer (`dodge`, `parry`, `guard`, `none`) and the result. `startRun` also carries the defence mode and the attack patterns already learned.

### Seams

Functions one step provides and another calls. Step 0 creates each as a simple stand-in that works with the sample states.

| Function | Does | Real version |
|---|---|---|
| `createMap(state, cfg)` | Makes the map at the start. `growMap` adds the finds of each later act | 1 |
| `waysOn(state)` | Doors and rooms that lead on | 1 |
| `seenState(state, cfg)` | The state without what the player may not know, such as Fog and later bosses | 1 |
| `onFightWon(turn)`, `onFled(turn)`, `onDied(turn, by)` | What follows a fight | 2 |
| `startFight(turn, spawns, ground, reason)` | Begins a fight | 3 |
| `enemiesFor(state, { place, cell, ground }, cfg)` | Chooses who is inside | 4 |
| `makeOffer(state, request, cfg)` | Loot, armories, trophies. `request.purpose` says what for | 5 |
| `giveLoot(turn, loot)` | Puts one thing into the player's gear | 5 |
| `applyRoom(turn, cell)` | What a peaceful room does | 6 |
| `canGainEnergyHere(state, cfg)` | For being stuck at 0 energy | 6 |
| `useStyle()`, `<Drawing id tint>` | Colors, frames and pictures of the current style | 8 |
| `playFor(events, settings)` | Sounds | 12 |

`Turn` is `{ state, events, cfg }`. Functions that take one change its state and add events. `applyAction` gives them a copy, so the old state never changes.

### Where to find things in the config

- Weapon style numbers are in `combat.ts`, event and room effects in `events.ts`, gear slots in `heroes.ts`, loot chances in `items.ts`.
- `theme.ts` and `difficulty.ts` are not part of `Config`. Difficulty is a list of changes by path; `configFor(difficulty, changes)` applies it.
- Enemies, bosses, gear and events are incomplete until their step. `available(cfg, what, ids)` returns only what is switched on **and** exists, so a missing entry breaks nothing. Step 14 checks that none is missing.

### Sample states

In `fixtures/`: new run, act 1 half explored, countdown at 0, stuck at 0 energy, a card choice, a fight on your turn, a fight in the middle of a combo, a boss at half HP, a loot choice, a shop, an event, each act's start, won and lost.

### Copied from the old game

Paths are under `C:\Users\hoangnv61\Documents\mz\src`. Copy and adapt. Never change the old project.

| File | Use | Step |
|---|---|---|
| `engine/rng.ts` | As it is | 0 |
| `engine/grid.ts` | Directions, neighbors, door shapes and turns | 0 |
| `config/overrides.ts`, `config/checkBalance.ts` | Changing numbers while playing; the config check | 0 |
| `ui/i18n/index.ts` | A missing text fails the build | 0 |
| `engine/draw.ts` | `candidatesFor`, `drawCards`, the guarantee that a card leads on | 1 |
| `engine/rock.ts`, `engine/ground.ts`, `engine/forgotten.ts` | `growArea`, `stepsFrom`, and how groups of rooms are placed safely | 1 |
| `store/save.ts`, `store/settings.ts`, `store/compendium.ts`, `store/store.ts` | The pattern, with new storage keys | 7 |
| `ui/sounds.ts`, `ui/soundPlayer.ts` | Sounds made in code | 12 |
| `sim/run.ts` | The command line | 15 |

## 4. Rules for every step

- Only change files that the step owns. If a shared part from section 3 must change, stop and say so first.
- An owned config or text file may already hold a few sample entries from step 0. Replace them.
- Write each text in English **and** Vietnamese.
- A step is done when its own list is true and `npm test` and `npm run build` pass.
- Afterwards, tick the step's boxes here and note anything the next steps should know.

---

## Step 0: Foundation

**Goal:** an empty game that starts, with everything in section 3 in place.

**Read:** RULE.md sections 1 to 3 and 16.

**Owns:** all files of section 3, until a later step takes them over.

**Build**

- [x] Vite, TypeScript, Preact, Vitest, and the scripts `dev`, `build`, `preview`, `test`, `sim`
- [x] All types, actions and events
- [x] `reducer.ts`, which passes each action to its handler, and handlers that refuse with `notBuilt`
- [x] Every config file with its full shape and at least 2 entries, and `check.ts`
- [x] Overrides: change any number by its path, such as `run.countdown.0`
- [x] Text lookup in both languages, with title fonts that have every Vietnamese letter
- [x] `shared/timing.ts`: `judge(pressTime, hitTime, windows)`
- [x] Stand-ins for all seams, a plain `kit/`, and a plain style
- [x] Sample states, and `?fixture=name` to open one in the browser
- [x] The test for balance numbers in the engine
- [x] `README.md` with commands and folders

**Done when**

- Every sample state passes a validity check and survives being saved as JSON and read back.
- A wrong config value gives a message with the file, the path and what is wrong.
- A text missing in one language fails the build.

**Notes for the next steps**

- Every handler still refuses with `notBuilt`. Replace the cases your step owns.
- Tests use one folder per step, such as `tests/map/`. Files directly in `tests/` belong to step 0 and must keep passing.
- `npm test` goes through `tests/run.mjs`, because Vitest fails on Windows when the terminal's folder starts with a small `c:`. Add file names after `npm test --` to run only those.
- In `src/engine`, only the numbers 0, 1 and 2 are allowed. A test finds all others.
- A new id goes into `ids.ts`. The build then lists the texts that are missing.
- If you change the shape of `GameState`, change `STATE_VERSION` and the sample states too.

---

## Step 1: Map

**Goal:** make the map of an act, and place rooms by choosing cards.

**Read:** RULE.md sections 4, 6 and 7 (table only).

**Owns:** `engine/map/`, `handlers/map.ts`, `config/map.ts`, `config/grounds.ts`, `config/rooms.ts` (type, doors, ratio), their checks, `text/*/rooms.ts`, `tests/map/`

**Do not touch:** what happens when a room is entered.

**Build**

- [x] `createMap`: the Threshold with its 4 doors first, then Collapse, nests, other ground, and tiles. Each has its own random name, so changing one does not move the others
- [x] Card draw with weights, zones, repeats, Fate and Miniboss limits
- [x] `openDoor`, `redraw` with rising price, `placeRoom`
- [x] `waysOn` and the breach

**Done when**

- In 1,000 maps for each act and difficulty: nothing overlaps, every tile, nest and open cell can be reached, and at least 2 energy tiles are within 5 steps.
- In the same maps, the Threshold has 4 doors, and no ready-made room stands beside it.
- In 1,000 random walks, there is always a way on, and it never needs a miniboss.
- Over 100,000 draws, each room's share is within 1 percentage point of what its weight says.
- Cards never break an "always true" rule of section 4.
- In Fog, the state passed to the screen holds no room names or enemies.

**Notes for the next steps**

Where things are, in `engine/map/`: `createMap.ts`, `draw.ts` (cards), `place.ts` (building a room), `waysOn.ts` (also the breaking wall), `seenState.ts`, `roomType.ts`.

For the map screen (step 9):

- `seenState(state, cfg)` now needs the config. It returns a `SeenState`, whose map differs from the real one: in Fog `room` is `null` and `type` says what kind it is, for rooms and cards. In a nest, `hiddenEnemies` says how many wait there.
- `redrawPrice(redraws, cfg)` is in `handlers/map.ts`.
- `openDoor` refuses with `used` if the cards were already drawn. Show those in `map.draws`.

Where RULE.md left room, the map does this:

- Nests and special ground are never farther away than the farthest tile. Special ground is never under a nest.
- Rooms in nests do not count as copies when cards are drawn.
- An event or miniboss that waits on the card of one door is not offered at another. Otherwise both could be placed.
- "2 or fewer doors" is judged when cards are drawn. They stay the same afterwards.
- A room you fled from counts as a way on. So no wall breaks to let you past it.
- The Hollow Lantern already works here.
- The sample states have a fixed map in `fixtures/sampleMap.ts`. Only `?fixture=realMap` shows one as the game makes it.


---

## Step 2: Run rules

**Goal:** energy, countdown, boss arrival and the change between acts.

**Read:** RULE.md sections 2, 3 and 14.

**Owns:** `engine/run/`, `handlers/run.ts`, `config/run.ts`, `config/difficulty.ts`, their checks, `tests/run/`

**Build**

- [x] `startRun` with hero, difficulty and a random boss order without repeats
- [x] `enterRoom` in exactly the order of RULE.md section 2
- [x] Tiles, given once the room is safe
- [x] Being stuck, `faceBoss` and the 20% stronger boss
- [x] `onFightWon` and `onFled`, including clearing a nest
- [x] After a boss: full HP and MP, energy raised, next act on the same map (`nextAct.ts`). After the third: won, and on with `keepExploring`

**Done when**, each checked by a test:

- 14, 15 and 16 new rooms, then the boss on the next entry, also into a visited room.
- Going back costs energy but no countdown. A Time Rift costs energy but no countdown.
- Fleeing at countdown 0 does not call the boss.
- At 0 energy nobody moves, except with Red Pact.
- The boss of a stuck player has 20% more HP and damage, and uses the ground of the current room.
- After fleeing, enemies have regained half their lost HP.

**Notes for the next steps**

Where things are, in `engine/run/`: `enterRoom.ts`, `roomIsSafe.ts` (tile, then `applyRoom`), `afterFight.ts`, `boss.ts`, `settle.ts`, `newRun.ts`.

**Steps 5 and 6: call `settleMap(turn)` at the end of every action in `handlers/gear.ts` and `handlers/rooms.ts`.** It shows the next offer, sets the phase, breaks a wall if nothing leads on, and calls the boss if the player is stuck. It does nothing in a fight.

For step 5:

- A won fight puts its offers into `moreOffers`. After a choice, clear `offer` or `replacing` and call `settleMap`.
- Shards without space are passed to `giveLoot`.
- Chalk of Return: `goTo(turn, way)` in `enterRoom.ts` pays for each room of a way and enters the last one. Pilgrim's Shoes belong into `pay` there; `stats.roomsEntered` counts every entry, also going back.
- Beggar's Bowl and Gilded belong into `takeGold` in `afterFight.ts`.
- Red Pact, Quiet Step, Broken Hourglass and Hollow Lantern already work.

For step 6:

- `applyRoom` does not need to set the phase. A peaceful room that is not a Path has the phase `room` until it is `used`, also after coming back. So rooms that act at once must set `used`.
- For a fight in an event, set `content.chosen` and `safe: false`, then call `startFight` with the reason `event`. After it is won, `applyRoom` is called again, and must see from `chosen` what is left to do.
- The Hungry Shadow already works.

For the screens (steps 9 and 10): after a boss, `actIsOver(state)` is true until its trophy is chosen. Then `settleMap` begins the next act by itself. After the third boss the phase is `won`, and only `keepExploring` goes on. Lists with one entry per act are read with `forAct` in `lookup.ts`, because acts can go on forever.

Where RULE.md left room, the run does this:

- With the Red Pact you are only stuck when you have too little HP to pay.
- An enemy that was defeated before you fled does not come back.
- Fleeing for your last energy leaves you stuck, so the boss comes at once.
- After the third boss the run is won at once, without loot.
- `bossRoom` is never drawn. `drawAt(state, door)` in `map/draw.ts` gives what a door offers now, so always use it instead of `map.draws`. `seenState` does so already.


---

## Step 3: Combat rules and test arena

**Goal:** the complete fight system, playable with plain boxes. This is the biggest risk of the project, so it comes early.

**Read:** RULE.md sections 5, 10 and 11, and section 12 for weapon styles.

**Owns:** `engine/combat/` except `rules/`, `handlers/combat.ts`, `config/elements.ts`, `config/combat.ts`, `config/timing.ts`, their checks, `src/arena/`, `tests/combat/`

**Build**

- [x] Turn order by speed, and the next 6 turns
- [x] All free and main actions, damage, marks, reactions, stagger, shields, weak points, finale gauge
- [x] The 4 weapon styles
- [x] `defend` for each hit, counterattacks, and the "No timing" mode with Focus and hidden hits
- [x] Fleeing: price, half price, refusals
- [x] The calls to `CombatRule` at every moment, tested with small made-up rules
- [x] Arena at `?arena`: plain boxes, Dodge and Parry by key and touch, all 3 defence modes, a choice of weapon style and element, and 4 practice enemies: quick, heavy, mixed, and a boss with 5 hits

**Done when**

- Every element has exactly one counter, and every pair of RULE.md section 10 gives the right reaction in both orders.
- The damage formula is rounded once and matches examples calculated by hand.
- The same state and actions always give the same fight.
- Saving in the middle of a combo and loading goes on from the next hit.
- Pressing again and again gives misses.
- 10,000 random fights end, and no number goes below 0 or above its limit.

**Stop: you play the arena and judge the defence.**

**Notes for the next steps**

Where things are, in `engine/combat/`: `heroActs.ts` (actions), `defend.ts`, `flow.ts` (turns and the end), `damage.ts`, `marks.ts` (marks and reactions), `effects.ts`, `clock.ts` (turn order), `flee.ts`, `hooks.ts` (calling rules). `src/shared/comboJudge.ts` turns presses into answers. Step 10 should use it too, as `src/arena/ComboLane.tsx` does.

For special rules (steps 4 and 5):

- Add a `CombatRule` to a record in `combat/rules/`, under the name in `rule`. Rules that do not exist yet are ignored. Those of `{ do: 'rule' }` in skills and items throw an error instead.
- Many bonuses need no code: `combat/bonuses.ts` lists them.
- A rule can write to `fight.hero.data`: `blocked:0` blocks the first skill, `cost:0` sets its price.
- `timing.slower` stretches every pattern before `comboStart` is called. Write patterns at normal speed: rules see the slower times.
- A rule may put hits into `combo.hidden` in `comboStart`. Others are then hidden on top. After changing hits, keep them 250 ms apart: the engine does not check that.
- Defeated enemies stay in `fight.enemies` with 0 HP. Use `living(fight)`.
- `counterattack` (Patient Blade), `escape` (Smoke Pot) and `fleePrice` (map screen) can be called from elsewhere.

Where RULE.md left room, the engine does this:

- The hero always acts first. At the same time, enemies act before the hero.
- A stagger bar that fills during the enemy's own attack does not stop that attack. It costs the next turn.
- Reactions and marks go through shields and still count when the hit defeats the enemy.
- Steam against an attack of 1 hit cancels it.
- An echoed mark hit with Arcane is replaced by an Arcane mark.
- Reap takes the omens of one enemy. If a shield blocks it, they stay.
- Skills without damage leave a mote but use none up.
- `lowHp` in a skill, as in Last Drop, means the hero's HP.
- The Reaper pays HP for all missing MP, or for 1 MP if none is missing.
- One press uses up one hit, even far too early. Pressing twice for the first hit also wastes the second.

---

## Step 4: Enemies and bosses

**Goal:** all 8 monsters, 4 elites, 3 minibosses and 7 bosses.

**Read:** RULE.md sections 5, 10 and 11.

**Owns:** `combat/rules/enemies.ts`, `combat/rules/bosses.ts`, `engine/combat/choose.ts` (`enemiesFor`), `config/enemies.ts`, `config/bosses.ts`, their checks, `text/*/enemies.ts`, `text/*/bosses.ts`, `tests/enemies/`

**Build**

- [x] Each enemy: numbers, patterns, special rule, own flee price
- [x] Ranks, and Blood Ground
- [x] Elements: half share the boss's element
- [x] Choosing groups for each room type and act
- [x] Bosses: 3 patterns, 2 more from half HP, own rule, weak point moments

**Done when**

- Each special rule has a test for when it starts and when it stops.
- Every flee price is inside the range of RULE.md section 5, and minibosses and bosses have none.
- The first hit of every pattern comes after at least 600 ms, and hits are at least 250 ms apart, as written and before `timing.slower`. This also holds for the Storm Cantor after many combos.
- Every pattern can be survived without damage in Normal and Wide mode.
- All of them can be chosen in the arena.

**Notes for the next steps**

Patterns are written with `hits` and `opening` from `config/hits.ts`. Rules are in `combat/rules/enemies.ts` and `bosses.ts`.

- `enemiesFor` has one more place, `event`: always 2 monsters.
- Things a fight screen (step 10) should show are in the data of a fighter: `heat`, `halos`, `faded` (names exported from `rules/bosses.ts`), `blight` on the hero. When The Unwritten hides the order, `fight.order` only has who acts now.
- Chapel Rats are never alone.

---

## Step 5: Heroes, gear and loot

**Goal:** everything the player collects.

**Read:** RULE.md sections 9, 12 and 7 ("Finding the counter").

**Owns:** `engine/gear/`, `handlers/gear.ts`, `combat/rules/gear.ts`, `config/heroes.ts`, `weapons.ts`, `skills.ts`, `charms.ts`, `items.ts`, `trophies.ts`, their checks, `text/*/gear.ts`, `tests/gear/`

**Build**

- [x] 8 heroes with their passives (4 were added in round 4, see below). The Archer's free shots (`shotCost` in `heroActs.ts`) and the Reaper's payment already work
- [x] Weapons from style, element, rank and trait
- [x] 28 skills with upgrades, 18 charms with mastery, 8 consumables, 12 trophies
- [x] `makeOffer` for every source, with ranks and the counter element
- [x] Full slots: choose what to give up, or refuse

**Done when**

- Every skill, charm, trait, item, trophy and passive has a test that shows its effect.
- An offer never has the same thing twice, and never a charm or trophy you already hold.
- The first Armory, Skill Shrine or Night Peddler of an act offers the counter element.
- Trophies that change the map or run, such as Red Pact and Broken Hourglass, are read from the state by name, so steps 1 and 2 only need the id from section 3.

**Notes for the next steps**

Where things are, in `engine/gear/`: `offers.ts`, `charms.ts`, `slots.ts`, `shown.ts`. Most gear is only numbers: `combat/bonuses.ts` lists every name that `values` can have, and the config check refuses others.

- For texts of an upgraded skill or a better charm: `say(text, cfgForSkill(cfg, skill))` and `cfgForCharm`.
- `useItemOnMap` works in the phases `map` and `room`, also after a boss. `wearCharm` works everywhere outside fights.
- `{ do: 'rule' }` can have an `amount` or a `share`, which upgrades make bigger.

Where RULE.md left room:

- Any number of charms can be owned. A new one is worn at once if a slot is free. A mastered one leaves its slot.
- Skills have no rank, so "one rank better" (Blood Ground) gives them upgraded.
- Last Candle only saves from hits, not from damage over time.
- Mirror Soul and Borrowed Thought do not take the HP that a skill costs a second time.
- Open Wound, like all skill costs in HP except the Reaper's payment, never takes the last HP, but does not stop the skill.
- If two things find no space at once, the second waits as an offer of its own.

---

## Step 6: Peaceful rooms, shops and events

**Goal:** all 22 rooms that are not Threats.

**Read:** RULE.md sections 7, 8 and 13.

**Owns:** `engine/rooms/`, `handlers/rooms.ts`, `config/events.ts`, `config/shop.ts`, `config/curses.ts`, their checks, `text/*/events.ts`, `tests/rooms/`

**Build**

- [x] `applyRoom` for each room
- [x] 5 events, with requirements, shown chances and refusals
- [x] Night Peddler, Blood Broker, rising prices and selling
- [x] Gambler
- [x] 4 curses
- [x] `canGainEnergyHere`

**Done when**

- Every room and every event choice has a test, also for when it is refused.
- Every event has at least one choice that is always possible.
- Paying with HP never kills.
- Buying and selling never makes gold.
- `canGainEnergyHere` is right for every room, also when the shop is too expensive.

**Notes for the next steps**

Where things are, in `engine/rooms/`: `applyRoom.ts` (rooms that act at once), `useRoom.ts`, `events.ts`, `shop.ts`, `effects.ts`.

For the map screen (step 9):

- `useRoom`: `choice` is `heal` or `upgrade` in Ember Rest. `index` is the skill, the curse (Quiet Chapel) or the weapon (Element Forge, with `shard`). Other rooms need nothing.
- `chooseEvent` needs `index` for giving an item and for copying a skill.
- `choiceRefusal`, `buyRefusal` and `priceNow` say why something is not possible, and what it costs now.
- Texts of event choices take their numbers from the config: use `say(choice, cfg)`.

Where RULE.md left room:

- Refusing an offer in a room gives no gold. Only loot of fights does.
- Quiet Chapel acts at once with 0 or 1 curse. With more, the player chooses.
- The counter element of the Night Peddler is on the skill or on the weapon.
- Healing at full HP and energy at the limit cannot be bought.
- The Element Forge refuses a shard of the element that the weapon already has.

---

## Step 7: Saving, settings and Compendium data

**Goal:** nothing is ever lost.

**Read:** RULE.md section 15.

**Owns:** `src/store/`, `tests/store/`

**Build**

- [x] Store with the current run, sending actions, and saving after each
- [x] Loading with a version number, upgrades, and a backup of unreadable saves
- [x] Settings, saved apart from the run
- [x] Compendium: fills from events, also attack patterns, and is kept across runs
- [x] Storage keys that do not contain the game's name

**Done when**

- Every sample state is the same after saving and loading.
- Broken data never crashes the game, and is kept as a backup.
- The game goes on, with a notice, if the browser does not allow saving.
- A finished run is removed, and the Compendium stays.

**Notes for the next steps**

Where things are, in `src/store/`: `store.ts`, `save.ts`, `settings.ts`, `compendium.ts`, `storage.ts` (keys).

- `createStore({ start, storage })`. Without `storage` nothing is saved, as for sample states.
- Whoever raises `STATE_VERSION` adds a line to `UPGRADES` in `save.ts`.
- Loading only refuses what would break the game. A run above a limit that was lowered in the config still loads.
- `changeSettings({ defence })` also changes the run, after the current fight if there is one. `startRun` learns every attack in the Compendium by itself.
- `Snapshot.unreadable` and `cannotSave` already show a notice in `App.tsx`.
- For the end of a run (step 11): the new Compendium entries of a run are not counted yet.
- A finished run is only in memory, so its end screen is gone after a reload.

---

## Step 8: Style system and style lab

**Goal:** see all 11 art styles live, then choose.

**Read:** RULE.md section 17, and section 7 and 11 for what is drawn.

**Owns:** `src/ui/styles/`, `src/ui/drawings/`, `src/ui/lab/`, the picture of the map in `src/ui/map/` until step 9, `config/theme.ts`, `tests/styles/`

**A style must provide:** colors, element colors, title and text font, background, room frame, door, door that can be opened, 5 kinds of ground, line and fill for drawing layers, glow, hit effects for the 3 kinds, countdown picture, buttons and panels, and how a boss shows its lost HP. A missing part fails the build.

**Drawings:** each is a set of named layers (`shape`, `inside`, `detail`, `light`) without colors. The style decides how a layer looks.

**Build**

- [x] The style type, and switching by `config/theme.ts` or `?style=glass`
- [x] Shared drawings for the lab: 8 rooms, 3 monsters, 1 elite, 2 bosses, 1 hero
- [x] 11 styles, rough: `glass`, `woodcut`, `neon`, `abyss`, `glassWoodcut`, `drownedGlass`, `lacquer`, `shadow`, `manuscript`, `kintsugi`, `stars`
- [x] Style lab at `?lab`: the same map, fight, boss with an HP slider, countdown and buttons in each style, with buttons for the next and previous style, and 2 styles side by side
- [x] Simple drawings for everything else, so no picture is missing

**Done when**

- Switching needs no reload, and no style changes any rule.
- In every style, text contrast is at least 4.5:1. Elements and hit kinds can be told apart in grayscale.
- The lab works on a phone.

**Stop: you choose the main style, and which others to keep.** ✅ Decided: A (`glass`) is the main style (`artStyle` in `config/theme.ts`), B (`woodcut`) the second. Both are listed there as `finalists`.

**Notes for the next steps**

- `styles/types.ts` says what a style must have. `styles/parts.tsx` has what styles share: broken pieces, walls, clipping, hit shapes, ground signs. Ids in `Defs` start with the style's id.
- `<Drawing tint>` takes a CSS color. Give enemies the color of their element, such as `var(--fire)`, and rooms `style.rooms[type]`. Each style decides how much of it to show, so always show the element's symbol too.
- On the map in A, all rooms have one color. The color of the room type shows only in the corner. `roomPicture` in a style dims the pictures of rooms, so the hero, doors and ground stand out.
- The picture of a room is in its middle, and up to 4 figures stand around it (`PLACES` in `MapPicture.tsx`): the hero, then the enemies. A nest shows only their number. `MapWindow` shows the map in large rooms on a floor without an end: it moves the picture itself, there are no scrollbars. It starts at the hero. The size of a room is `--room` in `map.css`.
- Heroes, all enemies, bosses and rooms are drawn as a list of parts from back to front (`Parts` in `drawings/types.ts`), with the soft forms and ribbons of `shapes.ts`. More tones than the 4 layers: `back`, `pale`, `shade`, `shine`, and `volume` in a style. Elements, tiles and gear still use the 4 layers. `?lab=designs` shows all designs in A and B. [DESIGNS.md](DESIGNS.md) says how to change one, how a style gets its own version (`drawings`), and how to add a style.
- Heroes have pale faces with dark eyes, enemies dark faces with glowing eyes. Exceptions: skulls and masks.
- No white pointed hoods on enemies: they look like real hate groups, above all in B.
- Each hero is drawn with their basic weapon. The hero list `HEROES` in `ids.ts` (section 3) got `archer`.
- Step 9: `src/ui/map/MapPicture.tsx` already draws the whole map: floor, joined ground (`outlines.ts`, `Areas.tsx`), tiles, rooms, passages, doors, light and hero. The lab and the map screen both use it. Step 9 takes these files over and adds dragging, zooming, pressing and nests. The look follows the old game: a quiet floor, areas that flow over cells, and one clear picture in each room.
- Step 10: `BossPicture` takes `share` (HP from 0 to 1) and `tint`. `HitEffect` plays once: give it a new `key` to play it again. Hit kinds always differ by shape: circle, diamond, bar.
- Small text on main buttons and chosen cards must use `<small>` or `.note`, which `styles.css` makes stronger there. `tests/screen.test.ts` checks text on page, panels and buttons.
- Step 13: all styles use the 2 fonts of the game. A font of its own must have every Vietnamese letter.
- In `glassWoodcut`, color only means an element, also for HP, MP and hits. Keep it that way if it is chosen.

---

## Step 9: Map screen

**Goal:** see and use the map.

**Read:** RULE.md sections 2 to 7.

**Owns:** `src/ui/map/`, `text/*/map.ts`, `tests/ui/map/`

Build it with the sample states. Rooms use `<Drawing>`, which shows plain boxes until step 8 is done.

**Build**

- [x] Map: drag, zoom, tap, keyboard
- [x] Rooms, doors, ground, tiles and nests, each with a short explanation
- [x] Top bar: HP, MP, gold, energy, countdown, boss name and element with what counters it
- [x] Door cards: 3 rooms from above in the current art style (`RoomPicture.tsx`), a description, and a preview on the map. Only the boss room at countdown 0
- [x] Movement: the hero walks, the view follows, rooms grow, changed numbers pulse
- [x] Entering: shows the energy cost, and that enemies wait, before you confirm. Who they are and the flee price show inside
- [x] Building never enters: the map takes no presses for a moment afterwards
- [x] Room panels: choices, shop, event, loot, full slots
- [x] Bag: weapons, skills, charms with mastery, items, shards, curses, trophies
- [x] Warnings: low energy, countdown at 1 and 0 ("The next room is the boss"), and **Face it** at 0 energy

**Done when**

- Every sample state of the map can be used on a 360 × 640 phone, on desktop and by keyboard alone.
- Every button that cannot be used says why.
- Nothing hidden by Fog or a nest is in the page, also not in spoken labels.

**Notes for the next steps**

- The first press on a place looks at it, the second does it. Only a closed door opens at the first press, because that costs nothing. Arrow keys move the look, Enter is the press.
- `useEngine()` in `ui/game.tsx` gives `send`, `why(action)` (the refusal in words) and `ask(action)` (a dry run). Use `why` for every button, so it always says why it cannot be used. Never show anything from `ask` that the player should not know: the price to enter stops at the event `moved`.
- `ui/describe.ts` gives name, text and facts of any weapon, skill, charm, item, trophy, curse or loot. `<Thing>`, `<Dialog>` and `<Ask>` are in `ui/kit/`.
- Movements are CSS where possible. The few helpers are in `ui/motion.ts`, and all of them ask `lessMotion()`. What only exists while it moves must be invisible without its animation.
- `tests/ui/page.ts` is a small stand-in for the browser: open a sample state, press, use keys, touch, and read every word on the page. It has no layout, so sizes must be looked at.
- `tests/ui/player.ts` plays by pressing anything on offer, and fails if nothing leads on.

---

## Step 10: Combat screen

**Goal:** fights that feel good.

**Read:** RULE.md sections 10 and 11, and "Defending" twice.

**Owns:** `src/ui/combat/`, `text/*/combat.ts`, `tests/ui/combat/`

**Build**

- [x] A side view with the hero left and enemies right, and windows below for the hero, commands and enemies
- [x] Movement: attack, skill, shot, Finale, crouching enemies, lost HP, turn order, victory
- [x] Fighters, HP, marks, stagger, shields, weak points, next 6 turns
- [x] Actions as a menu with pages for skills, items and fleeing, with their cost, and the expected damage before you confirm
- [x] Enemy combos: a clear picture and sound cue for each hit, with its kind
- [x] Dodge and Parry by key and by large touch buttons, using `shared/timing.ts`
- [x] The "No timing" screen with Focus
- [x] Learned patterns shown before they land
- [x] Timing check in the settings: tap along, and the delay is measured
- [x] Feedback: short freeze, flash, shake, numbers. All of it off with less motion
- [x] Pause: opening the menu or hiding the tab stops the combo. It goes on after "Ready"

**Done when**

- Presses are judged by the time of the input, not by when a frame is drawn. A test with a slow frame rate gives the same results.
- A press on touch reacts at pointer down, not at release.
- A full fight can be played by keyboard alone, by touch alone, and without sound.
- Less motion gives the same timing.

**Notes for the next steps**

- `comboPlayer.ts` holds the timing and knows no screen. The engine hears about a hit when it lands, the player sees the result at the press.
- The number on a button comes from a dry run (`forecast`), so it is right for every skill and charm. Damage that a mark does in a later turn is not in it.
- Step 12: `combat/sounds.ts` plays simple tones until there are real sounds. `CUE_BEFORE` is how long before a hit its sound starts (500 ms, one sound for each kind of hit). Keep that time the same for all kinds.
- A finished fight stays on screen for 1.3 s (`LAST_LOOK` in `App.tsx`). The engine is already further then.
- The arena is still there for testing single fights. The game does not use it.

---

## Step 11: Start screen and menus

**Goal:** everything around a run.

**Read:** RULE.md section 15.

**Owns:** `src/ui/screens/`, `text/*/screens.ts`, `tests/ui/screens/`

**Build**

- [x] Start screen: Continue, New run, Compendium, How to play, Settings
- [x] New run: 8 heroes and 3 difficulties, with a question before replacing a run
- [x] Compendium with a tab for each group, counts and "?" for what is not found. Boss pages show learned patterns as a line of hits
- [x] How to play in 6 tabs: run, map, fights, defending, elements, controls
- [x] Settings, also from the menu during a run
- [x] Won and lost screens

**Done when**

- Every screen works on a phone, on desktop and by keyboard alone.
- Changing the language changes every text at once, and Vietnamese fits everywhere.
- Changing the name in `config/text/` changes it everywhere.

**Notes for the next steps**

- Step 14: `App.tsx` already joins start, map, fight and end, and a saved run goes on with Continue. Still to do there: playing full runs, and whatever is found then.
- Step 16: the hints setting is there, but nothing uses it yet.
- New entries of a run are counted from `Compendium.before`, which is set when a run starts.
- Sample states are never saved and always use the language of the device.

---

## Step 12: Sound

**Goal:** tension you can hear, and hits you can parry by ear.

**Read:** RULE.md section 11 ("Defending") and section 15.

**Owns:** `src/audio/`, `tests/audio/`

**Build**

- [x] `playFor(events)`, with sounds made in code
- [x] A different cue for Quick, Heavy and Sweep, and for perfect, good and missed answers
- [x] A low pulse that gets faster as the countdown falls, and a bell when the boss comes
- [x] Music for the start screen, the map, fights and bosses, in the mood of a dark dungeon
- [x] Volumes for sound and music, starting after the first tap

**Done when**

- Cues are planned on the audio clock and are within 10 ms of the hit.
- The 3 kinds of hits can be told apart with closed eyes.
- Every event either has a sound or is listed as silent on purpose.

**Notes**

- Voices can be tones, noise, a plucked `string` or struck `metal`, and have an `echo` in a stone hall (`player.ts`). The cues of hits have none, so they stay clear. The chords of each act are `MOODS` in `music.ts`.
- Sounds are lists of tones in `src/audio/sounds.ts`. `playFor.ts` says which event has which sound, and which are silent on purpose. A test finds an event without either.
- Measured: every cue is audible 4 to 7 ms after its planned time, and hits land within 3 ms. Heavy is low (about 70 Hz), Quick high (1,500 Hz), and Sweep is rising noise.
- **Not checked:** nobody has listened yet. Whether the 3 cues can be told apart with closed eyes is for you to judge.

---

## Step 13: Final art

**Goal:** the chosen style, finished.

**Read:** RULE.md section 17, and the notes from step 8.

**Takes over:** the folder of the chosen style in `src/ui/styles/`, and `src/ui/drawings/`

**Build**

- [x] Final drawings for 26 rooms, the Threshold, 8 monsters, 4 elites, 3 minibosses, 7 bosses and 8 heroes
- [x] Icons for elements, marks, hit kinds, skills, charms, items, trophies and curses
- [x] Own boss drawings that show lost HP, with a second look from half HP
- [x] The countdown picture for 14, 15 and 16 rooms, also with changes from rooms and trophies
- [x] Start screen picture, app icon
- [x] Other styles you keep: check every drawing in them

**Done when**

- No simple drawing from step 8 is left in the chosen style.
- Every room and enemy can be told apart in grayscale at the smallest zoom.
- Moving the map stays smooth on a mid-range phone.

**Notes**

- `glass` and `woodcut` are finished (`rough: false`). The other 9 styles stay rough: they show every drawing, but were not checked one by one.
- All drawings were looked at in grayscale at 24 px. Nave and Threshold look most alike, but the Threshold is only where an act starts.
- **Not checked:** smooth moving on a real mid-range phone.

---

## Step 14: Full run

**Goal:** play from the start screen to the third boss.

**Read:** RULE.md completely, and the notes from steps 1 to 12.

**May change:** any file, but only to join parts or fix faults.

**Build**

- [x] Replace every stand-in from step 0
- [x] A test that every id in `ids.ts` has an entry in the config
- [x] `App.tsx`: start, map, fight, loot, next act, end
- [x] Changes between map and fight, and the arrival of the boss
- [x] Trophies and curses that reach into other parts
- [x] A test that plays whole runs with random allowed actions

**Done when**

- 1,000 random runs end without an error, and the state is valid after every action.
- Every sample moment can be reloaded with Continue and is the same.
- One run is won and one is lost by hand, on desktop and on a phone, in both languages.

**Stop: you play act 1 and judge the tension.**

**Notes**

- `tests/full` plays 1,000 runs with real fights in 4 parts: 600 press random things, 400 are played by the simulated player. Every state is checked, and every 25th action the run is saved and loaded.
- `combat/Arrival.tsx` announces the boss for 2.6 seconds, or until a press. The fight waits.
- A run was won and others were lost in the built game in a desktop browser, at desktop and phone size and in both languages. A script pressed the buttons, and the won run had extra HP. **Nobody has played a run by hand, and no real phone was used.**
- **The stop is still open:** play act 1 and judge the tension.

---

## Step 15: Simulator and balance

**Goal:** numbers that are hard but fair.

**Read:** RULE.md sections 2, 3 and 14.

**Owns:** `sim/`. Changes numbers in `config/`, never code in `src/engine`.

**Build**

- [x] `npm run sim -- --runs 1000 --hero duelist --difficulty normal --set run.countdown.0=12`
- [x] 3 simulated defenders. First guesses for parry and dodge: weak 15% and 45%, average 35% and 65%, strong 65% and 85%
- [x] A player that stretches weak fights to fill MP and heal, to see if that pays off
- [x] A player that plans simply: looks for the counter element, energy and a safe amount of HP, and only uses what a player can see
- [x] Report: runs won, cause of death by act and boss, energy and HP at each boss, fights per act, how often each thing is offered and taken

**Goals on Normal**

| Watch | Goal | Change first |
|---|---|---|
| Runs won, weak / average / strong | 10% / 25% / 45% | Enemy damage, boss HP |
| Difference between heroes | At most 5 points | Passives, starting HP |
| Acts that end by being stuck | 5% to 15% | Energy tiles, starting energy |
| Fights before a boss | 5 to 7 | Monster Room ratio |
| Long fights to collect MP or healing | Rare | Limit Mercy or Night Tithe to a number of uses per fight |
| Runs won against each boss | Within 10 points of each other | That boss's numbers |
| Things taken less than 10% of the time offered | None | That thing |
| Length of a boss fight | 8 to 14 rounds | Boss HP |

**Done when**

- The goals are met, or a list says which are not and why.
- Easy is easier and Hard is harder for all three defenders.
- The simulated player cannot judge fun. The numbers are confirmed by at least 5 runs by hand.

**Result** (Normal unless it says otherwise; 160 to 520 runs for each defender)

Average defenders were measured again (2,000 runs) after the Guard Rooms were removed: 20.3% won, 16.5% of acts stuck, 5.1 fights before a boss, heroes 17.8% to 23.8%, fights won against each boss 59% to 70%. `rooms.monsterRoom.ratio` went from 12 to 15 for this. Weak and strong defenders, Easy and Hard were not measured again.

Measured once more (2,000 runs) after ambushes were removed and all acts moved to one map: 20.9% won, 20.8% of acts stuck, 3.8 fights before a boss (5.2 in act 1, 2.7 and 2.4 in acts 2 and 3), heroes 17.4% to 24.0%, fights won against each boss 61% to 69%. For this `rooms.monsterRoom.ratio` went from 15 to 26, and every difficulty got 1 more energy tile per act. More Monster Rooms alone do not bring more fights in later acts, because the simulated player avoids them there. Acts after the third were not measured.

| Goal | Result | Met |
|---|---|---|
| Runs won, weak / average / strong | about 1% / 20% / 91% | Only average |
| Heroes within 5 points | Average defenders: yes. Strong: 88% to 94% | Mostly |
| Acts that end by being stuck, 5% to 15% | 15% to 16% | Just missed |
| Fights before a boss, 5 to 7 | 5.1 | Yes |
| Long fights to collect MP or healing | None over 12 rounds. Stretching weak fights does not win more | Yes |
| Bosses within 10 points | 68% to 77% | Yes |
| Length of a boss fight, 8 to 14 rounds | 8.0 | Yes |
| Nothing taken less than 10% of the time | Altar of Haste and about 15 skills are | No |
| Easy easier, Hard harder | Easy 29% / 81% / 99%, Hard 0% / 1% / 65% | Yes |
| 5 runs by hand | Not done. **Yours to do** | Open |

**Why some goals are not met**

- **Weak and strong defenders:** 3 to 4 times more damage gets through against weak ones than against strong ones. No enemy damage puts one at 10% and the other at 45%. Average defenders were used to set the numbers. To bring the others closer, change the rules: for example damage that no defence avoids, or a stronger Guard.
- **Rarely taken things:** most are cheap skills such as Borrowed Thought, Halo and Spark Thrust. Part of this is the taste of the simulated player, which likes big damage. Check it in runs by hand before changing more.

**Notes**

- The simulator uses the same engine and sees only what a player sees. A test plays the same runs through `applyAction` and expects the same result.
- A run takes about 0.1 seconds. `--details` lists how often each thing is offered and taken.

---

## Step 16: Playtest panel and release

**Goal:** easy to tune, easy to learn, ready to publish.

**Read:** RULE.md sections 14 to 16.

**Owns:** `src/ui/playtest/`, `src/ui/hints/`, `text/*/hints.ts`. May fix faults anywhere.

**Build**

- [x] Panel at `?playtest`: change any number while playing, export changes, enter a seed, jump to an act or boss, give any gear
- [x] Hints for: first door, energy, countdown, first fight, dodge, parry, elements, first reaction, stagger, Fog, nest, boss
- [x] Accessibility: keyboard, spoken messages, less motion, large text
- [ ] Vietnamese read by a native speaker. **Yours to do**
- [x] README with a table "To change this, edit that file", and font licenses

**Done when**

- Someone new understands act 1 without help.
- The built game (`npm run build`, then `npm run preview`) works on desktop, iPhone and Android.
- `?playtest`, `?arena`, `?lab` and `?fixture` cannot be found by accident.

**Notes**

- The panel is at `?playtest`. That game is saved apart, so it never touches a real run. It exports only what you changed. To keep a change, write it into the file in `config` named by the first word.
- When a hint is of use is in `src/ui/hints/hints.ts`, its text in `config/text/*/hints.ts`.
- Nothing in the game links to the developer addresses.
- **Not checked:** iPhone, Android and Safari, a real screen reader, and whether a new player understands act 1.

---

### Round 4: element effects, weapon skills and 4 more heroes

- Stacks and full effects are in `engine/combat/marks.ts`, effects on the hero in `engine/combat/heroStatus.ts`, both with their numbers in `config/elements.ts`.
- Weapon skills are a list of effects in `config/weapons.ts` (`techniques`), played like any skill. The action is called `technique`.
- `STATE_VERSION` is 4. Runs of version 3 go on: the strength of marks is rounded to whole stacks.
- The pictures over a figure are in `ui/combat/Effects.tsx`. The samples `?fixture=effects1`, `effects2` and `effects3` show all of them.

---

## 5. Where each rule is built

| RULE.md section | Steps |
|---|---|
| 2 The run | 2, 14 |
| 3 Resources | 2; being stuck also 6 |
| 4 Building the map | 1; tiles 2; screen 9 |
| 5 Fleeing | 3; prices 4; return 2 |
| 6 Special ground | 1; in fights 3 and 4; Time Rift 2; Fog 1 and 9 |
| 7 Rooms and curses | 1 for cards; 6 for effects; Threats 2 and 4 |
| 8 Events | 6 |
| 9 Heroes | 5; choice 11 |
| 10 Elements | 3; shares 4 |
| 11 Combat | 3; enemies 4; screen 10; sound 12 |
| 12 Gear | 5; weapon styles 3 |
| 13 Shops | 6 |
| 14 Difficulty | 2; goals 15 |
| 15 Player features | 7, 11; hints 16; timing check 10 |
| 16 Config | 0, and each step for its files |
| 17 Art direction | 8, 13 |

## 6. Risks

| Risk | What to do |
|---|---|
| Defending is not fun, or feels unfair on phones | Step 3 comes early. Timing check, Wide mode and No timing |
| Three systems press at once: countdown, energy and HP | The simulator shows which one ends runs. Change one number at a time |
| Too much to learn in the first run | Hints one at a time. Reactions and stagger help, but act 1 can be won without knowing them |
| Without a time limit, good defenders can stretch a weak fight to fill MP and heal | The simulator plays one such player and reports it. If it pays off, limit healing skills per fight, not the length of fights |
| Too many art styles to maintain | Finish 1 to 3. The others stay rough |
| Steps built apart do not fit together | Section 3 is fixed, sample states are shared, and step 14 is only for joining |
| Runs snowball through mastered charms | The simulator reports them. Raise the 4 fights if needed |
