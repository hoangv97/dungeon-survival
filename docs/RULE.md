# Untitled: Game Rules (version 0.1.0)

✅ = decided by you. Everything unmarked is a proposal, open for review. All numbers are first guesses for playtesting, for Normal difficulty. Once the config folder exists, it is the source of truth.

[BUILD_PLAN.md](BUILD_PLAN.md) says how to build this.

## 1. Overview

- ✅ A completely new browser game. It keeps one mechanism from Dream Dungeon: building a map by choosing what lies behind each door.
- ✅ The feeling is a tense survival run. Gather weapons and skills before the countdown ends.
- ✅ Beat 3 big bosses to win. There are more than 3, and you only know the one about to come.
- ✅ Fights are turn-based, inspired by Clair Obscur: Expedition 33.
- ✅ Enemies, weapons and skills have elements that counter and strengthen each other.
- ✅ Dark theme only. English and Vietnamese.
- Played on desktop and phone, by touch, mouse or keyboard.
- A run takes about 45 to 60 minutes.

### The name

✅ Decided later. It is one line per language in `config/text/`. Storage keys never use it, so renaming cannot lose a save.

Shortlist: Every Door Hungers, Until It Comes, The House That Hunts, The Third Toll, Sevenfold Night, It Knows the Way, Last Ember.

## 2. The run

- A run has 3 acts, each with its own boss. ✅ **All of them are on one map**, which goes on without an end in every direction.
- HP, MP, gold, energy and all gear carry over. What happens after a boss is in section 3.
- ✅ Dying ends the run. Beating the third boss wins it. Then you may keep exploring.

| | Act 1 | Act 2 | Act 3 |
|---|---|---|---|
| New rooms until the boss comes | 14 | 15 | 16 |
| Normal enemy rank | 1 | 2 | 3 |

### The next act

- ✅ After the trophy of a boss, the next act starts by itself, in the same room. Everything you built stays.
- New tiles, nests and special ground appear around that room, as around the Threshold at the start. Nothing appears behind doors that are there already, and nothing gets closed in.
- Enemies left in old rooms rise by one rank too, and are healed. A boss room you never entered becomes a Nave.
- Cards on closed doors are drawn again. What may come only once per act may come again.

### After the third boss

- ✅ The run is won. **Keep exploring** gives the reward of that boss, and act 4 begins. There is no other end than losing.
- Bosses you have not met come first, then all 7 again in a new order, never the same twice in a row.
- From act 4 on, a boss has 35% more HP and 20% more damage for each act after the third. Normal enemies rise by one rank per act. Loot does not get better any more.
- The countdown is 16, and nests are those of act 3.

### The countdown

- ✅ Entering a **new** room lowers the countdown by 1. A new room is one you have not entered before.
- Going back to a room does not move it.
- ✅ When it is at 0, **the next room you enter is the boss room**, new or visited. The boss replaces whatever was inside.
- ✅ From then on every unopened door offers **only the Boss Room, with 4 doors**, also where 3 cards were already drawn. It cannot be redrawn. If something raises the countdown again, the old cards are back.
- You build it like any room and stay where you are. The fight starts when you go in, so you can prepare first.
- If you enter a room that is already on the map instead, it becomes the Boss Room and gets 4 doors. With **Face it** the boss comes to you, and your room does not change.
- You see the countdown at all times, and the boss's name and element from the start of the act.

### Choosing where to fight

The boss room keeps the special ground of its cell (section 6). So you can choose good ground for the fight, and position matters until the end.

### Going to a far room

✅ You can choose any room that you can walk to through visited, safe rooms. The last one may be new or hold enemies.

- It costs the same as going step by step on the shortest way. The map shows the way and the price first. Without enough for all of it, you stay.
- Pilgrim's Shoes and Red Pact count for every step.
- At countdown 0 the boss waits in the room you chose, not on the way. After fleeing you are in the last room before it.

### What happens when you enter a room

Always in this order:

1. Pay 1 energy for each room on the way.
2. If the countdown is at 0, the boss fight starts. Nothing below happens.
3. If the room is new, the countdown drops by 1, except on a Time Rift.
4. If the room holds enemies, the fight starts.
5. Once the room is safe, you collect its resource tile and can use the room.

## 3. Resources

| | Start | Used for |
|---|---|---|
| ✅ HP | By hero, 50 to 65 | Staying alive |
| ✅ MP | 3, at most 10 | Skills and precision shots |
| ✅ Gold | 10 | Shops, fleeing, some choices |
| ✅ Energy | 18, at most 20 | Entering rooms, fleeing, redrawing cards |
| Element shards | 0, at most 5 | Changing a weapon's element, or one hit in a fight |

- HP does not refill after normal fights.
- MP stays between fights. If you have fewer than 3, you start a fight with 3.
- ✅ **After each boss, HP and MP are full again**, and energy is raised to 18 if it is lower.

### Energy

- ✅ Opening a door and placing a room is free.
- ✅ **Entering a room costs 1 energy, every time**, also when you go back.
- ✅ At 0 energy you cannot move.
- The first act needs about 20 energy: 14 new rooms, the boss room and some walking back. You must find a little more, so loops and short ways back are valuable.

### Stuck at 0 energy

✅ First you may still use items, shops and the room where you stand. If nothing gives you energy, **the boss comes at once, 20% stronger**.

- "20% stronger" means 20% more HP and damage.
- The fight takes place in the room where you stand, on its ground. The room stays as it is, so a shop or an event there can still be used afterwards.
- At 0 energy a **Face it** button is always there, so you may also choose this yourself.

## 4. Building the map

You start the run in the **Threshold**, a safe room with 4 doors. It does not count as a new room.

✅ Nothing is built around it. Behind each of its doors lies a room that you choose yourself, from normal cards.

### Doors and cards

- ✅ A door offers 3 random room cards the first time you open it. Pick 1 and the room is placed.
- The same 3 cards stay on that door. A redraw costs 1 energy, then 2, then 3 for the same door.
- Each card shows the room from above, with its doors, its name and its type. What it does shows when you point at it, through the **i** button on touch, and once it is chosen.
- The new room must have a door facing yours. Cards have a fixed direction.
- Two doors facing each other connect. A door facing a wall is blocked.
- **You can only open doors of the room you are in**, and only once it is safe. Otherwise free opening would let you build the whole map without risk.
- ✅ You stay where you are after placing a room. Entering it is a separate choice. For a moment after building, the map takes no presses, so a double-click cannot take you in.
- ✅ A placed room shows only its name and type. **You see its enemies, how many there are and what fleeing costs when you enter.**
- After you flee, the enemies stay visible on the map, because you have been inside. They stand in the room, around its picture in the middle. There is space for you and 3 enemies.

### How cards are chosen

`weight = base ratio × zone × repeat`

- **Base ratio:** in the room table, section 7.
- **Zone:** by steps from the center of the act: the Threshold, later the room of the last boss. Counted across plus up or down.

| Type | Near (up to 4) | Middle (5 to 6) | Far (7+) |
|---|---|---|---|
| Path | 1.2 | 1 | 0.8 |
| Threat | 0.8 | 1 | 1.3 |
| Haven | 0.8 | 1 | 1.1 |
| Arsenal | 1 | 1.1 | 1 |
| Market | 0.7 | 1.2 | 1 |
| Fate | 1 | 1 | 1 |
| Rite | 0.4 | 1 | 1.4 |
| Omen | 1.2 | 1 | 0.6 |

- **Repeat:** × 0.6 for each copy already placed in this act, but 1 for Naves and 0.9 for Monster Rooms.
- Each Fate room appears at most once per act. At most 1 Miniboss Sanctum per act comes from cards, never within 4 steps.

**Always true**

- The 3 cards are different rooms.
- At least 1 card is not a Threat.
- While 2 or fewer doors can still be opened, at least 1 card leads on to an empty cell, if one can fit.
- **No dead ends.** If you can walk to no door or unentered room that leads on, a wall breaks open in your room, or in the nearest one with an empty cell beside it. A way that only leads into a miniboss does not count as a way on.

### Resource tiles

✅ Visible from the start of the act. A room built on a tile gives it once, when the room is safe.

| Tile | Gives | Per act |
|---|---|---|
| Energy | 5 energy | 4 |
| Gold | 8 gold | 3 |
| Healing | 12 HP | 2 |
| Mana | 4 MP | 2 |
| Element shard | 1 shard of the element shown | 2 |

- They lie 3 to 7 steps from the center of the act. At least 2 energy tiles are within 5 steps, on cells you can reach.
- Tiles and special ground can share a cell. A tile is never on Collapse or under a nest.

### Nests

✅ Groups of 2 or 3 joined rooms with enemies, visible from the start.

- You see whether a nest holds monsters, elites or a miniboss, but not which ones.
- You need a door that faces one of its doors. There are no cards to choose.
- Entering costs energy and moves the countdown like any new room.
- Clearing every room of a nest gives an extra reward.
- ✅ Their rooms have a door on every side 80% of the time, so they are easy to get into. Sides next to Collapse stay closed.
- They are at least 4 steps from the center of the act and never close anything in.

| Nest | Rooms | Extra reward |
|---|---|---|
| Monsters | 2 or 3 Monster or Swarm Rooms | 15 gold and 5 energy |
| Elites | 1 Elite Room and 1 Monster Room | 1 charm of your choice out of 3 |
| Miniboss | 1 Miniboss Sanctum and 1 Monster Room | 20 gold and 1 charm, one rank better |

Act 1 has a monster nest and an elite nest. Acts 2 and 3 have one of each.

## 5. Fleeing

✅ You can flee from some fights for gold or energy. ✅ You can never flee from a miniboss or boss.

- ✅ **The price depends on the enemy.** Fast or clinging enemies cost more, slow ones less. Every enemy has its own price in section 11.
- In a group, only the most expensive enemy counts.

| Fight | Price |
|---|---|
| Monster | 2 to 10 gold, or 1 to 2 energy |
| Elite | 8 to 20 gold, or 2 to 4 energy |
| Miniboss, boss | Not possible |

- You choose gold or energy. You can flee when the fight starts or on any of your turns.
- You see the price once the fight has started. After fleeing, the map shows it too.
- You return to the room you came from. That step is included in the price, and never counts as entering a room, so it cannot call the boss.
- The enemies stay, and heal half of the HP they lost. You cannot pass through until you win.

## 6. Special ground

✅ Kept from the old game, with new kinds. You see all of it from the start of the act.

| Ground | Rule | Areas per act |
|---|---|---|
| Element Ground | That element deals 25% more damage here, for you and for enemies | 2 |
| Blood Ground | Enemies are one rank stronger, and their loot is one rank better | 1 |
| Time Rift | Entering costs energy but does not move the countdown | 1 |
| Fog | Cards and placed rooms show only their type until you enter | 2 |
| Collapse | No room can be built here | 3 |

- Each area has 2 to 4 touching cells. Different kinds never overlap.
- Collapse never cuts off a tile, a nest or any other open cell.
- The Threshold and the 4 cells beside it are always normal ground.
- **In a boss fight:** Element Ground works as usual. On Blood Ground the boss is one rank stronger, and you choose its trophy from 4 instead of 3. The other kinds do nothing.
- On average 1 of the 2 Element Grounds has the element that counters the act's boss.

## 7. Rooms

✅ All rooms are new. There are 26 in 8 types. The Threshold and the boss room are extra.

| Room | Type | Doors | Ratio | What happens |
|---|---|---|---|---|
| Nave | Path | 2 to 4 | 20 | Only leads on |
| Broken Stair | Path | 2 | 4 | Gives 2 energy the first time |
| Monster Room | Threat | 3 | 26 | 1 or 2 monsters |
| Swarm Room | Threat | 2 | 6 | 3 weak monsters |
| Elite Room | Threat | 2 | 4 | 1 elite |
| Miniboss Sanctum | Threat | 2 | 1 | 1 miniboss. No fleeing |
| Ember Rest | Haven | 2 | 5 | Choose: heal 25 HP, or upgrade 1 skill |
| Mana Spring | Haven | 2 | 4 | 6 MP |
| Quiet Chapel | Haven | 2 | 2 | Remove 1 curse. Without a curse, heal 8 HP |
| Armory | Arsenal | 1 | 3 | Choose 1 of 3 weapons |
| Skill Shrine | Arsenal | 2 | 4 | Choose 1 of 3 skills |
| Charm Reliquary | Arsenal | 1 | 2 | Choose 1 of 2 charms |
| Element Forge | Arsenal | 2 | 3 | Spend 1 shard: a weapon takes its element |
| Night Peddler | Market | 2 | 5 | Shop, section 13 |
| Blood Broker | Market | 2 | 2 | Shop where you pay with HP, section 13 |
| Gambler | Market | 3 | 2 | Bet 5, 10 or 15 gold: 45% chance to double it. Up to 3 bets |
| Stranger at the Door | Fate | 2 | 3 | Event, section 8 |
| Cracked Mirror | Fate | 2 | 3 | Event |
| Sealed Coffin | Fate | 2 | 3 | Event |
| Wounded Knight | Fate | 2 | 3 | Event |
| Burning Library | Fate | 2 | 3 | Event |
| Altar of Haste | Rite | 1 | 2 | Optional: countdown −3, for a charm one rank better. Never below 0 |
| Hourglass Room | Rite | 2 | 2 | Countdown +2 |
| Cursed Throne | Rite | 1 | 2 | Optional: a weapon one rank better, and 1 random curse |
| Watcher's Eye | Omen | 2 | 3 | Learn 1 attack pattern of this act's boss |
| Bone Oracle | Omen | 3 | 2 | Shows which enemies are in every nest within 5 steps |

- Each room works once, but choices and shops wait for you if you leave and come back.
- **Finding the counter:** the first Armory, Skill Shrine or Night Peddler of each act always offers at least one thing of the element that counters the boss.

### Curses

They last until removed or until the run ends.

| Curse | Effect |
|---|---|
| Cracked Ribs | 10 less maximum HP |
| Numb Hands | Good parries give no MP. Perfect ones still do |
| Heavy Legs | Fleeing costs double |
| Hungry Shadow | Lose 1 gold for every new room you enter |

## 8. Events

✅ Rooms with choices, as in Slay the Spire. Every choice shows its cost and what it gives. Results that depend on luck show their chance. A choice you cannot take says why.

| Event | Choices |
|---|---|
| **Stranger at the Door** asks to come in | Give 1 consumable: a random charm. Give 10 gold: 2 energy and 1 shard. Attack: fight 1 elite for its normal loot. Refuse: nothing |
| **Cracked Mirror** shows another you | Touch it: copy one of your skills as a random skill of another element. Break it: 20 gold and 1 curse. *With a Light or Dark weapon:* step through, learn 1 boss pattern and heal 10 HP |
| **Sealed Coffin**, something knocks inside | Open it: 60% a weapon, 40% a fight against 2 monsters, then the weapon. *With a Fire weapon or skill:* burn the seal and take the weapon safely. Leave: nothing |
| **Wounded Knight** guards a gate | Heal them with 10 of your HP: a charm. Take their weapon: a Blade of your act's rank, and 1 curse. *With a healing item:* give it for a charm and 3 energy. Walk on: nothing |
| **Burning Library**, time for one thing | Save the red book: a Fire skill. Save the black book: a Dark skill and 6 damage. *With an Ice weapon or skill:* put out the fire and choose 1 of 3 skills, already upgraded. Run: 1 energy |

## 9. Heroes

✅ There are 8 heroes, one for each weapon style, all open from the start. Any hero can use any weapon.

| Hero | HP | Starts with | Passive |
|---|---|---|---|
| **The Duelist** | 62 | Lightning Blade, Spark Thrust | The first parry in each fight gives 2 extra MP |
| **The Weaver** | 64 | Fire Staff, Kindle, Venom Kiss | Reactions are 30% stronger |
| **The Reaper** | 84 | Dark Scythe, Night Tithe | May pay 5 HP in place of 1 MP. Heals 6 HP after each won fight |
| **The Archer** | 54 | Ice Bow, Frost Nail | The first 2 precision shots in each fight cost no MP |
| **The Plague Doctor** | 62 | Poison Daggers, Venom Kiss | Burn and Poison deal 30% more |
| **The Templar** | 62 | Light Hammer, Dawn Lance | The first hit that lands on you in each fight deals half damage |
| **The Stargazer** | 64 | Arcane Orb, Hex Bolt | Starts each fight with 3 charge |
| **The Lancer** | 55 | Fire Spear, Cinder Cut | The first main action of each fight deals 50% more |

- All heroes have speed 10 and start with 1 Red Vial.
- The Reaper can never pay their last HP.

## 10. Elements

✅ 7 elements: Fire, Ice, Lightning, Poison, Arcane, Light and Dark. Arcane is "magic", renamed so it is not confused with MP.

`Fire > Ice > Lightning > Poison > Arcane > Fire` and `Light <> Dark`

| Boss or enemy is | Strong against it: bring | Weak against it: avoid |
|---|---|---|
| Fire | Arcane | Ice |
| Ice | Fire | Lightning |
| Lightning | Ice | Poison |
| Poison | Lightning | Arcane |
| Arcane | Poison | Fire |
| Light | Dark | none |
| Dark | Light | none |

- Strong hits deal × 1.5 damage and stagger. Weak hits deal × 0.75. All others × 1.
- Your hero has no element, so enemy elements only matter for Element Ground and charms.
- Each act, half of all monsters, elites and minibosses share the boss's element. This lets you prepare. The others get a random one.

### Effects

✅ A hit with an element adds 1 **stack** of its effect to the enemy, up to 3. Each stack does a little. The third one sets off the **full effect**. An enemy has the effect of only one element at a time (its "mark").

| Element: effect | Each stack | Full effect at 3 stacks |
|---|---|---|
| Fire: **Burn** | 3 damage at the start of its turn | Flares up for 100% of your power, and other enemies get 1 stack |
| Ice: **Chill** | 8% slower | **Frozen:** loses its next turn. For minibosses and bosses the turn comes later by half a turn |
| Lightning: **Shock** | Takes 8% more stagger | 60% of your power to it, 40% to all others, and 10 stagger |
| Poison: **Poison** | 2 damage at the start of its turn, for 4 turns | Never wears off in this fight, until a reaction uses it up |
| Arcane: **Hex** | Takes 6% more damage from you | **Overload:** you get 3 MP |
| Light: **Dazzle** | Its hits deal 6% less damage | **Blind:** its next attack loses half of its hits. A single hit deals half damage instead |
| Dark: **Doom** | Stores 10% of the damage you deal to it | Nothing more |

- Effects last 2 of the enemy's turns, Poison 4. Each new stack starts that time again.
- **Doom:** its time never starts again. When it is over, or when a reaction or another element ends it, everything stored bursts out at once.
- A full effect uses up the stacks, except for Poison and Doom.
- After Frozen, Blind or Overload the same effect stays at 2 stacks on that enemy for 2 of its turns, so nobody is locked for good.
- A flare never takes the place of another element.
- Poison that never wears off is not replaced by an element that does not fit.
- Damage over time grows by 50% of these numbers for each enemy rank above 1.

### Effects on you

✅ Elites, minibosses and bosses leave a milder effect of their own element on you, when a hit lands that you did not answer. Guarding prevents it.

| Effect | On you |
|---|---|
| Burn | 2 damage at the start of your turn |
| Frozen | 1 random skill cannot be used |
| Shock | You lose 1 MP at the start of your next turn |
| Poison | 1 damage at the start of your turn, for 4 turns |
| Hex | Skills cost 1 MP more |
| Blind | You deal 15% less damage |
| Doom | You lose 6 HP when it ends |

- One effect at a time, for 2 of your turns. **Parrying a whole attack ends it.**
- The HP numbers grow by 50% for each enemy rank above 1. They never take your last HP.
- The Frost Matriarch and Mother Blight do not do this. They have rules of their own (section 11).

### Reactions

✅ A hit with a second element that fits sets off a reaction and uses up all stacks. The order does not matter, and 1 stack is enough. If the two do not fit, the new element replaces the old one. So you choose: build up one element, or mix two.

| Pair | Reaction | Effect |
|---|---|---|
| Fire + Poison | Blast | 80% of your power as damage to all enemies |
| Ice + Lightning | Shatter | 25 stagger |
| Fire + Ice | Steam | Its next attack has 1 hit less |
| Lightning + Poison | Contagion | All enemies get 2 stacks of Poison |
| Dark + Poison | Wither | It deals 30% less damage for 2 of its turns |
| Light + Fire | Sunfire | You heal 8 HP |
| Light + Dark | Eclipse | 150% of your power as damage, and 15 stagger |
| Arcane + any other | Echo | The other effect stays, gets 1 more stack and lasts 1 turn longer |

- Reaction damage ignores strong and weak.
- An echoed effect cannot echo again.
- Enemies never set off reactions.

## 11. Combat

Your hero fights 1 to 3 enemies.

### Turns

- Speed sets the order. A fighter with speed 14 acts more often than one with 7. The next 6 turns are always shown.
- On your turn you may use any of these, in any order:

| Free action | Limit |
|---|---|
| Precision shot | 1 MP each |
| Use a consumable | 1 per turn |
| Swap to your other weapon | 1 per turn |
| Break an element shard: your next hit has its element | 1 per turn |

- Then **one main action ends your turn**: basic attack, skill, weapon skill, finale, Reap (Scythe only) or flee.

| Main action | Effect |
|---|---|
| Basic attack | 100% power, 8 stagger, gains 1 MP |
| Skill or weapon skill | Costs MP, section 12 |
| Finale | Needs a full gauge. 400% power and 40 stagger |

- `damage = power × action × element × ground × stagger × other bonuses`, rounded once at the end, at least 1. There is no hidden luck in damage.

### Defending

✅ Enemies attack in combos of 1 to 5 hits, and you answer each hit as it lands.

| Answer | Difficulty | Result |
|---|---|---|
| **Dodge** (blue) | Window of ±240 ms | No damage. Within ±90 ms it is perfect, and adds 4 to the finale gauge |
| **Parry** (gold) | Window of ±140 ms | No damage, 1 MP, 10 stagger, 8 to the finale gauge. Within ±60 ms it is perfect: 20 stagger |
| Nothing, or too early or late | | Full damage |

- ✅ **On the field:** the enemy runs up to you and strikes once for each hit. A ring closes on a circle beside you and meets it exactly when the hit lands. Colored bands around the circle are the time to press, and the button of that color lights up as long as a press counts.
- ✅ **One color for each answer, everywhere:** blue is dodge, gold is parry. A Heavy hit has a blue ring, a Sweep a gold one, and a Quick one is half and half. The word also stands in the circle.
- ✅ **Each enemy has its own timing.** The windows above are multiplied by its `window`, and the length of its attacks by its `slower`:

| Enemies | Attacks take | Time to press |
|---|---|---|
| Slow Husk, Chapel Rat | × 1.4 | × 1.25 |
| Candle Thief, Choir Shade, Shield Penitent | × 1.3 | × 1.15 |
| Night Hound, Bone Archer, Glass Leech | × 1.25 | × 1.1 |
| Elites | × 1.15 to 1.25 | × 0.95 to 1.05 |
| Minibosses | × 1.1 to 1.15 | × 0.9 to 0.95 |
| Bosses | × 1.05 to 1.1 | × 0.85 to 0.9 |

- Difficulty changes both once more: section 14.
- **Counterattack:** parry every hit of a combo of 2 or more to strike back at once for 120% power.
- One press per hit. A press outside the window counts as a miss, so pressing quickly again and again does not work.
- Hits come in 3 kinds, each with its own shape and sound, in the colors of the answers that work:

| Kind | Dodge | Parry |
|---|---|---|
| Quick | Yes | Yes |
| Heavy | Yes | No |
| Sweep | No | Yes |

✅ **Defence setting**, changeable at any time between fights:

| Mode | How |
|---|---|
| Normal | The windows above |
| Wide | Windows 1.7 times as long |
| No timing | See below |

**No timing:** before the combo lands, you choose an answer for each hit and pay with Focus. You have 4 Focus for each combo.

| Answer | Focus | Result |
|---|---|---|
| Parry | 2 | As a good parry, if the kind allows it |
| Dodge | 1 | As a good dodge, if the kind allows it |
| Guard | 0 | Half damage |

- Half of the hits, rounded down, are shown as "?" until you have learned that pattern (section 15).
- Every pattern gives time to react: for every enemy on every difficulty, the first hit comes at least 1.08 s after the attack starts, and hits are at least 450 ms apart. One number in the config, `timing.slower`, sets the speed of all attacks.

### Stagger

- Your hits and parries fill the enemy's stagger bar. When it is full, the enemy **loses its next turn and takes 50% more damage** until that turn has passed.
- Then the bar is empty again. For minibosses and bosses it becomes 20% longer each time.

| | Monster | Elite | Miniboss | Boss |
|---|---|---|---|---|
| Stagger bar | 30 | 60 | 80 | 100 |

### Precision shots

- 35% power, 4 stagger, with your weapon's element. They do not end your turn.
- Some enemies open a **weak point** on certain turns. A shot at it deals 3 times the damage and 12 stagger.
- **Shields** block 1 whole hit each. A precision shot is the cheap way to break one.

### Finale

- The gauge goes from 0 to 100 and stays between fights.
- Skills and weapon skills add 12, counterattacks 10, and good defence as listed above.

### Enemy ranks

✅ Enemies never grow stronger just because a fight takes long.

Each rank above 1 adds 45% HP and 30% damage. Ranks add up, so rank 3 has 90% more HP and 60% more damage.

### Monsters

Numbers are for rank 1. Q = Quick, H = Heavy, S = Sweep. ✅ Each has its own flee price.

| Monster | HP | Speed | Hits | Damage per hit | Special | Flee |
|---|---|---|---|---|---|---|
| Slow Husk | 32 | 6 | H | 7 | | 3 gold or 1 energy |
| Night Hound | 22 | 14 | Q Q | 3 | | 9 gold or 2 energy |
| Candle Thief | 20 | 12 | Q | 3 | A hit steals 3 gold. You get it back if you win | 6 gold or 1 energy |
| Chapel Rat | 12 | 11 | Q | 3 | Only in swarms and pairs | 2 gold or 1 energy |
| Glass Leech | 26 | 8 | Q S | 3 | Heals by the damage it deals | 10 gold or 2 energy |
| Choir Shade | 24 | 10 | S | 5 | Other enemies deal 20% more damage | 5 gold or 1 energy |
| Bone Archer | 20 | 9 | Q Q Q | 3 | Weak point open while aiming, every second turn | 4 gold or 1 energy |
| Shield Penitent | 30 | 7 | H Q | 5 | Starts with 2 shields | 3 gold or 1 energy |

In a fight every enemy has 4% less HP than its number (`combat.enemyHp`).

### Elites

| Elite | HP | Speed | Hits | Damage per hit | Special | Flee |
|---|---|---|---|---|---|---|
| Bell Golem | 70 | 5 | H H | 9 | Every third turn its bell adds 1 hit to the next combo. Weak point: the bell | 9 gold or 2 energy |
| Twin Seamstress | 60 | 10 | Q Q Q, or S S | 4 | Takes turns between both patterns | 14 gold or 3 energy |
| Mirror Acolyte | 58 | 11 | Q H Q | 4 | Takes the element of the last skill you used | 12 gold or 3 energy |
| Pale Huntsman | 55 | 15 | Q Q H | 5 | Marks you: a hit that lands makes the next one deal 50% more | 20 gold or 4 energy |

### Minibosses

✅ No fleeing. Each has 2 patterns and changes at half HP.

| Miniboss | HP | Speed | Special |
|---|---|---|---|
| The Gatekeeper | 110 | 8 | Regrows 1 shield every 3 turns. Slow, with long Heavy combos |
| The Drowned Choir | 95 | 10 | Each unanswered Sweep raises its damage by 10% |
| The Ashen Twins | 2 × 60 | 12 | If one falls, the other must fall within 3 rounds, or the first returns with half HP |

### Bosses

✅ 7 bosses, one per element. Each act brings a random one, never the same twice in a run. You only know the current one.

| Boss | Element | Bring | Its own rule |
|---|---|---|---|
| The Furnace King | Fire | Arcane | **Heat** rises by 1 each round. At 5 he unleashes 5 hits, then it is 0. Parrying a whole combo lowers it by 2 |
| The Frost Matriarch | Ice | Fire | Freezes 1 of your skills each turn. A parry thaws all |
| The Storm Cantor | Lightning | Ice | Each combo is 8% faster than the last, but hits never come closer than the limit for all attacks. Staggering them resets it |
| Mother Blight | Poison | Lightning | Each hit you take adds 1 poison: 1 damage at the start of your turn. A perfect dodge or parry removes 1 |
| The Unwritten | Arcane | Poison | Hides the turn order, and swaps the MP costs of your skills each round |
| The Blind Seraph | Light | Dark | Has 3 halos that each take 20% off your damage. Only precision shots break them. They regrow every 4 rounds |
| The Hollow Sun | Dark | Light | Every third combo fades from sight just before it lands. The sound stays. With no timing, 1 more hit is hidden |

| HP, then damage of a hit | Act 1 | Act 2 | Act 3 |
|---|---|---|---|
| The Furnace King | 230, 4 | 420, 5 | 625, 5.5 |
| The Frost Matriarch | 285, 4.5 | 505, 5.5 | 760, 6 |
| The Storm Cantor | 265, 4 | 475, 5 | 715, 5.5 |
| Mother Blight | 220, 2.5 | 395, 3 | 595, 3.5 |
| The Unwritten | 275, 4 | 490, 5 | 735, 6 |
| The Blind Seraph | 265, 4 | 475, 5 | 705, 5.5 |
| The Hollow Sun | 270, 4 | 485, 5 | 715, 5.5 |

- Single hits deal more or less than this. The numbers differ so that each boss is about equally hard, found with the simulator.

- All bosses have speed 10 and combos of 3 to 5 hits.
- Each has 3 patterns, and 2 more from half HP on.
- Every boss has a weak point that opens at fixed moments of its patterns.
- One rank stronger on Blood Ground means 25% more HP and damage for a boss.

## 12. Gear

| You carry | Up to |
|---|---|
| Weapons | 2 |
| Skills | 4 |
| Worn charms | 3 |
| Consumables | 3 |
| Element shards | 5 |

When something is full, you choose what to give up, or refuse the new thing.

### Weapons

A weapon is a style, an element, a rank and 1 trait.

| Rank | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Power | 8 | 11 | 15 | 20 |

Loot normally has the rank of the act. "One rank better" raises it by 1, up to 4.

| Style | How it plays |
|---|---|
| **Blade** | **Tempo** from 0 to 4. Each of your main actions and each counterattack adds 1. Each level gives 8% more damage. A hit that lands on you takes 2 |
| **Staff** | Each skill leaves a **mote** of its element, up to 4. The next skill uses up all motes of other elements, for 15% more damage each |
| **Scythe** | Basic attacks and skills leave 1 **omen** on each enemy hit, up to 10. **Reap** is a main action that takes them all for 35% power each |
| **Bow** | Precision shots deal 60% power instead of 35%. Basic attacks deal 70% |
| **Daggers** | Basic attacks strike twice for 55%, so effects build up twice as fast |
| **Hammer** | Basic attacks deal 115% and 16 stagger, but your next turn comes 20% later |
| **Orb** | Each MP you spend on skills adds 1 **charge**, up to 8. Basic attacks deal 80% |
| **Spear** | Basic attacks also hit the next enemy for 50%. Against a single enemy they deal 10% more |

✅ Six styles have a **weapon skill**. It needs no skill slot, has the element of the weapon, and hits all enemies. The Blade is for duels, and the Staff lives from many different skills, so they have none.

| Style | Weapon skill | MP | Effect on all enemies |
|---|---|---|---|
| Daggers | Fan of Knives | 3 | 65%, 2 stacks each |
| Hammer | Earthshaker | 3 | 80%, 15 stagger |
| Orb | Starfall | 2 | 40%, and 15% more for each charge. Uses all charge |
| Spear | Skewer | 3 | 95%, goes through shields |
| Bow | Arrow Rain | 3 | 75% |
| Scythe | Harvest | 3 | 65%, 2 omens each |

Weapon skills give 8 stagger unless it says otherwise.

| Trait | Effect |
|---|---|
| Keen | 10% more damage |
| Heavy | 30% more stagger |
| Thirsty | Heals 2 HP when you defeat an enemy |
| Flowing | Basic attacks give 2 MP, but deal 25% less damage |
| Patient | The first main action of each fight deals 50% more damage |
| Resonant | Effects you leave last 1 turn longer |
| Vengeful | Counterattacks deal double damage |
| Gilded | 3 more gold for each won fight |

### Skills

A skill uses your weapon's power, but its own element. "All" means all enemies. Stagger is 12 unless it says otherwise.

| Element | Skill | MP | Effect |
|---|---|---|---|
| Fire | Kindle | 1 | 60% power, 2 stacks |
| | Cinder Cut | 2 | 160% |
| | Wildfire | 4 | 130% to all |
| | Pyre | 6 | 380% |
| Ice | Frost Nail | 2 | 160%, 25 stagger |
| | Glacier Wall | 3 | The next 4 hits on you deal a quarter of their damage |
| | Cold Snap | 3 | 150%. Its next turn comes later by half a turn |
| | Avalanche | 5 | 220% to all |
| Lightning | Spark Thrust | 1 | 140% |
| | Chain Bolt | 3 | 3 hits of 80% on random enemies |
| | Storm Step | 3 | 150%. Your next turn comes sooner by half a turn |
| | Thunderhead | 5 | 5 hits of 60%, 35 stagger in all |
| Poison | Venom Kiss | 2 | 100%, 2 stacks |
| | Miasma | 3 | 80% to all |
| | Last Drop | 3 | 160%. Double below 30% HP |
| | Rot Bloom | 4 | 200%. 50% more if it is poisoned |
| Arcane | Borrowed Thought | 1 | Repeats your last skill at 70%, with this element |
| | Hex Bolt | 2 | 180% |
| | Unravel | 3 | Removes all shields, then 170% |
| | Null Star | 6 | 340%. Never weak |
| Light | Halo | 2 | Your next good or perfect parry counts twice |
| | Dawn Lance | 2 | 190% |
| | Mercy | 3 | Heal 18 HP |
| | Judgement | 5 | 290%. 50% more against a staggered enemy |
| Dark | Night Tithe | 2 | 140%. Heals 25% of the damage |
| | Grave Pull | 2 | 130%. Adds 2 omens, or 10 stagger without a Scythe |
| | Shadow Twin | 3 | Your next 2 basic attacks hit twice |
| | Black Noon | 6 | 430%. Costs 8 HP |

- **Upgraded** skills have 30% bigger numbers, or cost 1 MP less if they have none. Each skill can be upgraded once.
- Skills that deal no damage leave no stacks.

### Charms

You wear up to 3. **Mastery:** after 4 won fights with a charm, its effect stays for the run and it no longer uses a slot.

| Charm | Effect |
|---|---|
| Iron Rosary | 10 more maximum HP |
| Wax Heart | Heal 3 HP after each won fight |
| Last Candle | Once per act, survive a deadly hit with 1 HP |
| Pilgrim's Shoes | Every fifth room you enter costs no energy |
| Beggar's Bowl | 25% more gold from fights |
| Smuggler's Knot | Fleeing costs half, rounded up |
| Fencer's Ring | Perfect parries give 1 more MP |
| Feather Pin | Perfect dodges give 1 MP |
| Cracked Bell | Counterattacks stagger 15 more |
| Hunter's Eye | Precision shots deal 40% more damage |
| Glutton's Tooth | Consumables are 50% stronger |
| Ember Thread | Damage over time is 50% stronger |
| Prism | Reactions deal or heal 40% more |
| Twin Knot | The first weapon swap in a fight gives 2 MP |
| Ash Mask | Below 30% HP, you deal 30% more damage |
| Glass Crown | You deal 25% more damage and take 25% more |
| Warding Sigil | You take 30% less damage from 1 element, shown on the charm |
| Slow Clock | The first enemy combo of each fight has 1 hit less, but at least 1 |

A charm one rank better has numbers half as large again. Charms where that makes no sense start with 2 won fights towards mastery.

### Consumables

| Item | Price | Effect | When |
|---|---|---|---|
| Red Vial | 12 | Heal 18 HP. Counts as a healing item | Always |
| Blue Vial | 10 | 5 MP | Always |
| Black Bread | 10 | 4 energy | Outside fights |
| Smoke Pot | 9 | Flee for free. Not from minibosses or bosses | In a fight |
| Whetstone | 8 | 40% more damage for this turn | In a fight |
| Shield Salt | 8 | The next hit on you does nothing | In a fight |
| Bell Shard | 11 | 25 stagger | In a fight |
| Chalk of Return | 14 | Go to any visited, safe room for 1 energy, also one you cannot walk to | Outside fights |

Chalk of Return counts as entering that room.

### Loot

| Won against | Gold | Also |
|---|---|---|
| Monsters | 6 to 10, swarms 18 | Choose 1 of 3 skills |
| Elite | 15 to 20 | Choose 1 of 2 charms |
| Miniboss | 35 | Choose 1 of 3 weapons |
| Boss | 30 | Choose 1 of 3 trophies |

You may refuse a choice and take 5 gold instead.

### Boss trophies

✅ Trophies change how you play. You get one after every boss, and they last for the run.

| Trophy | Effect |
|---|---|
| Second Shadow | You carry 3 weapons |
| Open Wound | Skills cost 1 MP less, but at least 1. Each costs 2 HP |
| Patient Blade | A parried combo of only 1 hit also gives a counterattack |
| Seventh Seal | Every element fits every other: pairs without a reaction set off a Blast of half strength |
| Broken Hourglass | The countdown starts 3 higher in each act |
| Hollow Lantern | From the next act on, there is no Fog and no Collapse on the map |
| Thief's Crown | Shops let you take the first thing for free |
| Red Pact | At 0 energy you may enter rooms for 8 HP each |
| Standing Ovation | The finale gauge starts every fight at 40 or more |
| Quiet Step | Fleeing costs half |
| Mirror Soul | The first skill in each fight is used twice |
| Endless Thread | You carry 5 skills |

- Pilgrim's Shoes never let you move at 0 energy. Red Pact is the only exception to "at 0 energy you cannot move".
- Seventh Seal does not change pairs with Arcane.

## 13. Shops

- **Night Peddler:** 3 consumables, 1 skill (25 gold), 1 charm (35) and 1 weapon (40), all different and of the act's rank. Also, once: 10 HP for 8 gold.
- **Blood Broker:** 1 charm (12 HP), 1 weapon (15 HP) and 4 energy (8 HP). You can never pay your last HP.
- Each purchase with gold raises all gold prices by 20%, rounded up, until the act ends.
- Weapons and charms can be sold to the Night Peddler for 10 gold.

## 14. Difficulty

| | Easy | Normal | Hard |
|---|---|---|---|
| Energy at the start, and at least after a boss | 20 | 18 | 16 |
| Energy tiles per act | 5 | 4 | 3 |
| Enemy HP | × 0.85 | × 1 | × 1.15 |
| Enemy damage | × 0.75 | × 1 | × 1.25 |
| Shop prices | × 0.8 | × 1 | × 1.2 |
| Length of enemy attacks | × 1.15 | × 1 | × 0.9 |
| Time to dodge or parry | × 1.25 | × 1 | × 0.85 |
| Collapse areas | 2 | 3 | 4 |

- Everything else is the same. Difficulty cannot change during a run.
- The defence setting is separate, so anyone can play every difficulty.
- **Goal on Normal**, for simulated players: weak defenders win about 10% of runs, average 25% and strong 45%. No hero is more than 5 points from the others. With the present numbers only average defenders are at their goal: weak ones win about 1% and strong ones about 91%, see step 15 of the build plan.

## 15. Player features

- ✅ **Start screen:** Continue, New run, Compendium, How to play and Settings.
- ✅ **How to play** has 6 short tabs: the run, the map, fights, defending, elements and controls.
- ✅ **The fight screen** looks like an old role-playing game from the side: you on the left, enemies on the right, and windows for yourself, commands and enemies below.
- ✅ **Movement:** the hero walks from room to room, rooms grow out of their doors, cards are dealt, and fighters run, cast and shoot. These movements are short, never hold up a press, and never change the timing of attacks. "Less motion" switches all of them off.
- **New run:** choose a hero and a difficulty. If a run is saved, the game asks before replacing it.
- ✅ **Saving:** the game saves in the browser after every action, one run at a time. Results already rolled are saved, so reloading cannot change them.
  - Each answered hit of a combo is saved. After a reload the combo goes on from the next hit, after a short "Ready".
  - The same happens after a pause, or when the browser tab was hidden.
  - A finished run is removed. The Compendium stays.
- ✅ **Compendium:** kept across runs. It lists heroes, rooms, ground, elements and reactions, enemies, bosses, weapons, skills, charms, items, trophies and curses. What you have not found shows as "?". Heroes are never hidden, because you can choose any of them from the start.
- ✅ **Learning by losing:** the Compendium remembers every attack pattern you have seen. A learned pattern shows its hits before it lands. This also helps in the next run.
- ✅ **Settings:** language, defence mode, timing check (for screens and speakers with a delay), sound and music volume, less motion, large text, hints and delete save.
- ✅ **Languages:** English and Vietnamese. The first choice follows the device.
- **Hints:** a short note the first time you meet something new, one at a time. The first attack waits until its hint is closed. Switching hints on again shows them all once more.
- **End of a run:** what defeated you, rooms entered, bosses beaten, new Compendium entries, and a **New run** button. After winning also **Keep exploring**. A won run stays saved until you choose.
- **Accessibility:** colors are never the only sign. Everything works by keyboard. Less motion never changes the timing.

| Action | Keyboard | Touch |
|---|---|---|
| Map | Arrow keys look at any place, + and − zoom | Drag, 2 fingers zoom. With a mouse: drag and wheel |
| Fight menu | Up and down, Enter, Escape to go back. Left and right change the target | Press a command or an enemy |
| Dodge | Space or D | Large button on the left |
| Parry | F or J | Large button on the right |

## 16. Config

✅ Every number and name can be changed in one folder, `config/`, without touching the code.

```
config/
  run.ts  map.ts  grounds.ts  rooms.ts  elements.ts  combat.ts  timing.ts
  enemies.ts  bosses.ts  weapons.ts  skills.ts  charms.ts  items.ts
  heroes.ts  events.ts  shop.ts  difficulty.ts  enabled.ts
  trophies.ts  curses.ts
  theme.ts               the art style, one line
  text/en/  text/vi/     every name and description
  check.ts               explains mistakes in plain words when the game loads
```

- `enabled.ts` turns single rooms, enemies, bosses, skills, charms, items and trophies on or off.
- The check stops impossible settings, such as fewer than 3 bosses or an element without a counter.
- The game code contains no balance numbers.

## 17. Art direction

✅ Decided after seeing the styles live: **A (stained glass)** is the main style and **B (woodcut)** the second. The style is one line in `config/theme.ts`.

- All styles share one set of simple layered drawings. Each style draws those layers in its own way, and may replace single drawings, such as the bosses. From half HP on, every boss has a second look.
- **Style lab:** a page with the same map, fight and boss in every style, and buttons to switch. Styles A and B are finished, the others are rough.
- The main style gets its final art first, then the second. All others can stay in the app, marked as rough. Finishing 1 to 3 is realistic, because every new room and enemy must be checked in each finished style.

The example links show the look, not the exact game. They were chosen from descriptions and reviews, not by viewing the pictures.

| | Style | Examples | Map and rooms | Bosses | Countdown |
|---|---|---|---|---|---|
| A | **Stained glass** | [Gleamlight](https://store.steampowered.com/app/1199370), [Stained](https://store.steampowered.com/app/302870), [Sainte-Chapelle](https://www.worldhistory.org/image/13177/sainte-chapelle-upper-chapel/) | Glass panes that light up when entered, all in one color; only a corner shows the room type | A window that cracks and shatters | A rose window going dark |
| B | **Woodcut** | [The Cairn](https://www.killscreen.com/videogame-gets-its-art-style-15th-century-woodcuts/), [Kingdom of the Dead](https://www.nme.com/reviews/kingdom-of-the-dead-review-3158800), [Frans Masereel](https://www.nga.gov/artists/4837-frans-masereel) | Carved into black wood | Heavy shadows, red hits | A sun being eclipsed |
| C | **Neon occult** | [Sayonara Wild Hearts](https://gameinformer.com/review/sayonara-wild-hearts/sayonara-wild-hearts-review-chasing-neon-demons) | Tarot cards joined by light | Glowing sigils that break apart | A ritual circle closing |
| D | **Abyssal deep** | [Silt](https://store.steampowered.com/app/1325890/Silt/), [DREDGE](https://store.steampowered.com/app/1562430/DREDGE/) | Flooded chapels with small lamps | Huge shapes, partly lit | A depth meter sinking |
| E | **A + B** | | Woodcut rooms and monsters | Glow as stained glass; color always means an element | An eclipsed rose window |
| F | **A + D** | | Stained glass in a drowned cathedral | Sunken windows | Water rising over a rose window |
| G | **Vietnamese lacquer (sơn mài)** | [Nguyễn Gia Trí](https://www.bonhams.com/auctions/30767/lot/4), [the technique](https://vietcetera.com/en/anatomy-of-vietnams-most-expensive-painting-medium) | Lacquer panels where gold spreads | Gold and eggshell beasts, rubbed away in layers | Gold leaf flaking off |
| H | **Shadow theatre** | [Light & Shadow](https://store.steampowered.com/app/2171920), [Projection: First Light](https://store.steampowered.com/app/726490) | Small lit stages | Giant jointed puppets whose strings snap | A candle burning down |
| I | **Black manuscript** | [The Black Hours](https://www.themorgan.org/collection/Black-Hours) | Painted pages in gold and silver | Break out of their page border | Candle hours in the margin |
| J | **Kintsugi** | [Black tea bowl](https://sammlung-digital.museumangewandtekunst.de/detailpage/collection/813c562c-33bd-4f35-8bb8-1281e4061134), [Kintsugi](https://en.wikipedia.org/wiki/Kintsugi) | Shards joined by gold seams | Break along their seams | A bowl cracking |
| K | **Star atlas** | [Cellarius, 1660](https://publicdomainreview.org/collection/the-celestial-atlas-of-andreas-cellarius-1660) | Stars joined by lines | Constellations losing their stars | Stars going out |
| L | **Paper cult** | [Cult of the Lamb](https://store.steampowered.com/app/1313140) | Card walls and crimson rings | Pop-up figures whose paper tears | Candles around a ring |
| M | **Ink and campfire** | [Don't Starve](https://store.steampowered.com/app/219740) | Old paper with uneven ink walls | Firelight that the night closes in on | A campfire burning down |

**True for every style**

- Dark only. Text has a contrast of at least 4.5:1.
- Each element has its own color **and** its own symbol.
- Quick, Heavy and Sweep hits look different in shape, not only in color.
- The title font has every Vietnamese letter.

## 18. Decisions

**Not chosen**, in case you change your mind:

| Topic | Chosen | Not chosen |
|---|---|---|
| Defence | Timed, with assist | Timed only; reading the enemy only |
| Energy | Every entry costs 1, no moving at 0 | Free return; paying HP at 0; losing the run at 0 |
| Boss arrival | The boss comes to you | A lair on the map; a boss that hunts you |
| Extra ideas | Trophies, learning by losing, 8 heroes | Restless monsters |
| Long fights | No time pressure | Enemies that grow stronger after some rounds |

**Later, not in the first version:** daily seed, an ally beside you, harder levels after a win, a secret eighth boss, holding room cards for later.
