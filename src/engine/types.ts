/**
 * The shared contract of the game: state, actions, events and config.
 * Every build step works against this file. Change it only after agreeing on it (BUILD_PLAN.md section 4).
 */
import type { Dir } from './grid.ts';
import type {
  AnyRoomId, BossId, CharmId, CurseId, DefenceMode, Difficulty, Element, EnemyId, EventId, FighterId, HeroId, HitKind,
  ItemId, NestKind, ReactionId, RoomId, RoomType, SkillId, TraitId, TrophyId, WeaponStyle,
} from './ids.ts';

export type * from './ids.ts';
export type { Dir };

/** A place on the map, "x,y". The Threshold is "0,0". */
export type CellKey = string;
/** A door: a cell and a side, "x,y,dir". */
export type DoorKey = string;
/** One attack pattern of one enemy, "frostMatriarch.sweeps". */
export type PatternKey = string;

/** Config for part of a list of ids. Entries can be missing until the step that owns them is built. */
export type Table<Id extends string, Entry> = Partial<Record<Id, Entry>>;

// ---------------------------------------------------------------- State

export type Phase =
  | 'map' // walking, opening doors, using the current room
  | 'room' // as map, but the current room wants attention, so the screen opens its panel
  | 'fight'
  | 'loot' // an offer or a full slot must be answered first
  | 'won'
  | 'lost';

export interface GameState {
  version: number;
  seed: string;
  difficulty: Difficulty;
  hero: HeroId;
  phase: Phase;
  /** From 1. The run is won with the third boss, and may go on after it. */
  act: number;
  /** New rooms until the boss comes. At 0 the next room entered is the boss room. */
  countdown: number;

  hp: number;
  maxHp: number;
  mp: number;
  energy: number;
  gold: number;
  shards: Element[];
  /** Finale gauge, kept between fights. */
  gauge: number;

  gear: Gear;
  curses: CurseId[];
  /** One boss per act, with more added after the third. The screen may only show the one of the current act. */
  bosses: BossId[];
  /** Attack patterns the player knows: from the Compendium at the start of the run, and learned since. */
  learned: PatternKey[];
  defence: DefenceMode;

  map: ActMap;
  fight: Fight | null;
  offer: Offer | null;
  /** Offers that come after the current one. */
  moreOffers: Offer[];
  /** A thing that was taken but has no free slot. The player must give something up or refuse it. */
  replacing: Loot | null;

  thisAct: ThisAct;
  stats: Stats;
}

/** What is counted anew in each act. */
export interface ThisAct {
  /** Purchases with gold, which raise prices. */
  purchases: number;
  /** The first Armory, Skill Shrine or Night Peddler already offered the counter element. */
  counterOffered: boolean;
  /** Names of things that work once per act and were used, such as a charm. */
  used: string[];
}

export interface Stats {
  roomsEntered: number;
  fightsWon: number;
  fled: number;
  bossesBeaten: BossId[];
  /** Who won the last fight against the player. */
  defeatedBy?: FighterId;
}

export interface Weapon {
  style: WeaponStyle;
  element: Element;
  rank: number;
  trait: TraitId;
}
export interface OwnedSkill {
  id: SkillId;
  upgraded: boolean;
}
export interface OwnedCharm {
  id: CharmId;
  worn: boolean;
  /** Won fights while worn. */
  wins: number;
  mastered: boolean;
  /** One rank better: larger numbers, or a head start towards mastery. */
  better: boolean;
  /** Only for the Warding Sigil. */
  element?: Element;
}
export interface Gear {
  weapons: Weapon[];
  /** Index of the weapon in hand. */
  inHand: number;
  skills: OwnedSkill[];
  charms: OwnedCharm[];
  items: ItemId[];
  trophies: TrophyId[];
}

// ------------------------------------------------------------------ Map

export type Ground = { kind: 'element'; element: Element } | { kind: 'blood' | 'rift' | 'fog' | 'collapse' };
export type Tile = { kind: 'energy' | 'gold' | 'healing' | 'mana' } | { kind: 'shard'; element: Element };

export interface RoomCard {
  room: RoomId;
  doors: Dir[];
}
/** What a door offers: a drawn card, or the boss room once the countdown is at 0. */
export type DoorCard = Omit<RoomCard, 'room'> & { room: RoomId | 'bossRoom' };

/** An enemy waiting in a room. */
export interface Spawn {
  id: FighterId;
  element: Element;
  rank: number;
  /** Factor on its HP, 1 is normal. */
  hpTimes: number;
  /** HP left after the player fled. Missing means full. */
  hp?: number;
}

export interface MapRoom {
  room: AnyRoomId;
  doors: Dir[];
  /** False for a new room. */
  entered: boolean;
  /** No enemies are left. Only then can the room, its doors and its tile be used. */
  safe: boolean;
  /** What the room does was done. */
  used: boolean;
  enemies: Spawn[];
  /** Index in ActMap.nests. */
  nest?: number;
  /** The act in which it was built from a card. Missing means the first. */
  act?: number;
  /** What a room rolled or remembers. */
  content?: RoomContent;
}

export type RoomContent =
  | { kind: 'shop'; stock: Stock[] }
  | { kind: 'event'; event: EventId; chosen?: number }
  | { kind: 'gambler'; bets: number; lastWon?: boolean };

export interface Stock {
  loot: Loot | { kind: 'heal' | 'energy' };
  /** Before rising prices. */
  price: number;
  pay: 'gold' | 'hp';
  sold: boolean;
}

export interface Nest {
  kind: NestKind;
  cells: CellKey[];
  cleared: boolean;
  /** The Bone Oracle showed who is inside. */
  revealed: boolean;
}

export interface ActMap {
  rooms: Record<CellKey, MapRoom>;
  draws: Record<DoorKey, { cards: RoomCard[]; redraws: number }>;
  tiles: Record<CellKey, Tile>;
  ground: Record<CellKey, Ground>;
  nests: Nest[];
  /** Where the act began. Zones and new finds are counted from here. */
  center: CellKey;
  player: CellKey;
  /** Where the player came from, and goes when fleeing. */
  previous: CellKey;
}

/** Something that leads on to a new room. */
export type WayOn = { kind: 'door'; cell: CellKey; dir: Dir } | { kind: 'room'; cell: CellKey };

// ---------------------------------------------------------------- Fight

/** Who acts: the hero, or the key of an enemy. */
export type ActorKey = 'hero' | number;

export interface Mark {
  element: Element;
  /** Turns of the marked enemy that are left. */
  turns: number;
  /** From 1 to elements.maxStacks. The last one sets off the full effect. */
  stacks: number;
  echoed: boolean;
  /** Damage that Doom keeps until it bursts. */
  stored: number;
  /** Full Poison: it no longer wears off. */
  stays: boolean;
}

/** An effect of an element on the hero. */
export interface HeroStatus {
  element: Element;
  /** Turns of the hero that are left. */
  turns: number;
  /** HP it takes each time, or at the end for Dark. */
  hp: number;
  /** Ice: the place of the skill that is frozen. */
  skill?: number;
}

/** Free space for special rules, such as Heat of the Furnace King. Plain data only. */
export type RuleData = Record<string, number | string | boolean>;

export interface Fighter {
  /** Stays the same all fight. */
  key: number;
  id: FighterId;
  element: Element;
  rank: number;
  hp: number;
  maxHp: number;
  speed: number;
  /** Damage of a hit with factor 1. */
  damage: number;
  shields: number;
  stagger: number;
  staggerMax: number;
  /** Loses its next turn and takes more damage until then. */
  staggered: boolean;
  mark: Mark | null;
  omens: number;
  weakPointOpen: boolean;
  /** Below half HP, for minibosses and bosses. */
  secondHalf: boolean;
  /** Position in its list of patterns. */
  step: number;
  /** When it acts next, on the clock of the fight. */
  nextTurn: number;
  /** Less damage dealt, from Wither. */
  weakened: { share: number; turns: number } | null;
  /** Hits that are missing from its next combo, from Steam. */
  fewerHits: number;
  /** Loses its next turn, from Ice. */
  frozen: boolean;
  /** Its next attack misses with some hits, from Light. */
  blinded: boolean;
  /** Elements whose full effect cannot come again yet, and for how many of its turns. */
  resists: Table<Element, number>;
  data: RuleData;
}

export interface HeroInFight {
  nextTurn: number;
  /** Blade. */
  tempo: number;
  /** Staff. */
  motes: Element[];
  itemUsed: boolean;
  weaponSwapped: boolean;
  /** Element of a broken shard, for the next hit. */
  shard: Element | null;
  shardBroken: boolean;
  lastSkill: SkillId | null;
  /** Hits that will be weaker or do nothing. */
  guarded: { hits: number; damageTimes: number }[];
  /** More damage until the end of this turn, as a share. */
  bonusDamage: number;
  /** Orb: MP spent on skills. */
  charge: number;
  status: HeroStatus | null;
  data: RuleData;
}

export interface Hit {
  kind: HitKind;
  /** Milliseconds after the attack starts. */
  at: number;
  /** Factor on the damage of the enemy. */
  damage: number;
}
export interface Pattern {
  hits: Hit[];
  /** Its weak point is open during the next turn of the hero. */
  opensWeakPoint?: boolean;
}

export type Answer = 'dodge' | 'parry' | 'guard' | 'none';
export type TimingResult = 'perfect' | 'good' | 'miss';

/** An attack that is being answered, hit by hit. */
export interface Combo {
  by: number;
  pattern: PatternKey;
  /** As they land, after all changes of speed and number. */
  hits: Hit[];
  /** With no timing: hits shown as "?". */
  hidden: number[];
  /** Index of the next hit to answer. */
  next: number;
  answers: { answer: Answer; result: TimingResult; damage: number }[];
  /** With no timing: what is left to spend. */
  focus: number;
}

export type FightReason = 'room' | 'event' | 'boss' | 'stuck';

export interface Fight {
  reason: FightReason;
  ground: Ground | null;
  defence: DefenceMode;
  hero: HeroInFight;
  enemies: Fighter[];
  /** The next turns, first is now. */
  order: ActorKey[];
  /** One round is one turn of the hero. */
  round: number;
  clock: number;
  combo: Combo | null;
}

// ----------------------------------------------------------- Loot, offers

export type Loot =
  | { kind: 'skill'; skill: OwnedSkill }
  | { kind: 'weapon'; weapon: Weapon }
  | { kind: 'charm'; charm: OwnedCharm }
  | { kind: 'item'; item: ItemId }
  | { kind: 'trophy'; trophy: TrophyId }
  | { kind: 'shard'; element: Element };
export type LootKind = Loot['kind'];

export interface Offer {
  choices: Loot[];
  /** Gold for refusing. */
  refuseGold: number;
}

export interface OfferRequest {
  kind: LootKind;
  rank: number;
  count: number;
  /** Names the random decision, such as the cell of the room. The same purpose always gives the same offer. */
  purpose: string;
  /** At least one choice must have this element. */
  element?: Element;
  upgraded?: boolean;
}

// -------------------------------------------------------------- Effects

export type Target = 'enemy' | 'allEnemies' | 'randomEnemy';
export type Condition = { if: 'marked'; element: Element } | { if: 'lowHp'; below: number } | { if: 'staggered' };

/** One small thing that happens. Skills, items, events and rooms are lists of these. */
export type Effect =
  // In fights. "power" is a factor on the power of the weapon in hand.
  | { do: 'damage'; power: number; to?: Target; hits?: number; neverWeak?: boolean; more?: Condition & { times: number }; stacks?: number; pierces?: boolean; perCharge?: number }
  | { do: 'stagger'; amount: number; to?: Target }
  | { do: 'mark'; element: Element; stacks: number; to?: Target }
  | { do: 'healFromDamage'; share: number }
  | { do: 'removeShields' }
  | { do: 'turnShift'; who: 'hero' | 'enemy'; turns: number }
  | { do: 'guardHits'; hits: number; damageTimes: number }
  | { do: 'bonusDamage'; share: number }
  | { do: 'gauge'; amount: number }
  // Anywhere. Negative amounts take away, but never the last HP.
  | { do: 'hp' | 'mp' | 'energy' | 'gold' | 'countdown'; amount: number }
  | { do: 'shard'; element: Element | 'random'; amount: number }
  | { do: 'curse'; curse: CurseId | 'random' }
  | { do: 'removeCurse' }
  | { do: 'offer'; kind: LootKind; count: number; rankBonus?: number; element?: Element; upgraded?: boolean }
  | { do: 'learnPattern' }
  | { do: 'fight'; enemies: 'monsters' | 'elite' }
  // Anything else: a rule by its name, in the folder of the step that owns it. Upgrades make both numbers bigger.
  | { do: 'rule'; rule: string; amount?: number; share?: number };

// -------------------------------------------------------------- Actions

export type MapAction =
  | { type: 'openDoor'; dir: Dir }
  | { type: 'redraw'; dir: Dir }
  | { type: 'placeRoom'; dir: Dir; card: number };

export type RunAction =
  | { type: 'startRun'; seed: string; hero: HeroId; difficulty: Difficulty; defence: DefenceMode; learned: PatternKey[] }
  | { type: 'enterRoom'; cell: CellKey }
  | { type: 'faceBoss' }
  | { type: 'keepExploring' }
  | { type: 'setDefence'; defence: DefenceMode };

export type CombatAction =
  | { type: 'attack'; target: number }
  /** payHp is for the Reaper. */
  | { type: 'skill'; skill: number; target: number; payHp?: boolean }
  /** The skill of the weapon in hand. */
  | { type: 'technique'; target: number }
  | { type: 'finale'; target: number }
  | { type: 'reap'; target: number }
  | { type: 'shoot'; target: number; weakPoint?: boolean }
  | { type: 'swapWeapon'; weapon: number }
  | { type: 'breakShard'; shard: number }
  | { type: 'useItem'; item: number; target?: number }
  /** "hit" must be the next one, so an answer never counts twice. */
  | { type: 'defend'; hit: number; answer: Answer; result: TimingResult }
  | { type: 'flee'; pay: 'gold' | 'energy' };

export type GearAction =
  | { type: 'chooseOffer'; choice: number }
  | { type: 'refuseOffer' }
  /** Gives up the thing at this index for the one in "replacing". Without an index the new one is refused. */
  | { type: 'replaceGear'; giveUp?: number }
  | { type: 'wearCharm'; charm: number; worn: boolean }
  /** cell is for the Chalk of Return. */
  | { type: 'useItemOnMap'; item: number; cell?: CellKey };

export type RoomAction =
  /** choice is for rooms with several uses. index names the thing it is used on, such as a skill or a weapon. */
  | { type: 'useRoom'; choice?: string; index?: number; shard?: number }
  | { type: 'chooseEvent'; choice: number; index?: number }
  | { type: 'buy'; stock: number }
  | { type: 'sell'; kind: 'weapon' | 'charm'; index: number }
  | { type: 'bet'; gold: number };

export type Action = MapAction | RunAction | CombatAction | GearAction | RoomAction;
export type ActionType = Action['type'];

/** Why an action is not possible. Each has a text in config/text. */
export type Refusal =
  | 'noRun' | 'wrongPhase' | 'notYourTurn' | 'notHere' | 'notSafe' | 'noDoor' | 'blocked' | 'used'
  | 'noEnergy' | 'noGold' | 'noMp' | 'noHp' | 'noShard' | 'noItem' | 'noCurse' | 'noSuchThing'
  | 'cannotFlee' | 'gaugeNotFull' | 'oncePerTurn' | 'onlyInFight' | 'onlyOnMap' | 'slotsFull' | 'requirement' | 'wrongHit' | 'noFocus';

// --------------------------------------------------------------- Events

export type Resource = 'hp' | 'mp' | 'energy' | 'gold' | 'countdown' | 'gauge';

/** What happened, for pictures, sounds, spoken messages, the Compendium and statistics. */
export type GameEvent =
  | { type: 'runStarted' }
  | { type: 'actStarted'; act: number }
  | { type: 'cardsDrawn'; cell: CellKey; dir: Dir }
  | { type: 'roomPlaced'; cell: CellKey; room: AnyRoomId }
  | { type: 'wallBroke'; cell: CellKey; dir: Dir }
  /** way: every room that was walked through, with the last one. */
  | { type: 'moved'; from: CellKey; to: CellKey; way: CellKey[] }
  | { type: 'roomEntered'; cell: CellKey; room: AnyRoomId; isNew: boolean }
  | { type: 'roomSafe'; cell: CellKey }
  | { type: 'roomUsed'; cell: CellKey; room: AnyRoomId }
  | { type: 'eventChosen'; event: EventId; choice: number; lucky?: boolean }
  | { type: 'changed'; what: Resource; amount: number }
  | { type: 'shardsChanged'; element: Element; amount: number }
  | { type: 'tileTaken'; cell: CellKey; tile: Tile }
  | { type: 'nestCleared'; nest: number }
  | { type: 'nestRevealed'; nest: number }
  | { type: 'bossComes'; boss: BossId; stuck: boolean }
  | { type: 'curseGained' | 'curseRemoved'; curse: CurseId }
  | { type: 'offered'; offer: Offer }
  | { type: 'gained'; loot: Loot }
  | { type: 'gaveUp'; loot: Loot }
  | { type: 'charmMastered'; charm: CharmId }
  | { type: 'skillUpgraded'; skill: SkillId }
  | { type: 'itemUsed'; item: ItemId }
  | { type: 'bought'; stock: number }
  | { type: 'betEnded'; won: boolean }
  | { type: 'patternLearned'; pattern: PatternKey }
  // Fights
  | { type: 'fightStarted'; reason: FightReason; enemies: FighterId[] }
  | { type: 'turnStarted'; actor: ActorKey }
  | { type: 'heroActed'; action: 'attack' | 'skill' | 'technique' | 'finale' | 'reap' | 'shoot' | 'counter'; skill?: SkillId; element: Element }
  | { type: 'enemyHit'; enemy: number; damage: number; element: Element | null; how: 'strong' | 'weak' | 'normal'; weakPoint?: boolean }
  | { type: 'shieldBroken'; enemy: number }
  | { type: 'marked'; enemy: number; element: Element; stacks: number }
  | { type: 'effectFull'; enemy: number; element: Element }
  | { type: 'doomBurst'; enemy: number; damage: number }
  | { type: 'heroAfflicted'; element: Element; by: number }
  | { type: 'heroFreed'; element: Element; how: 'over' | 'parried' }
  | { type: 'statusHurt'; element: Element; damage: number }
  | { type: 'reaction'; reaction: ReactionId; enemy: number }
  | { type: 'staggered'; enemy: number }
  | { type: 'comboStarted'; enemy: number; pattern: PatternKey }
  | { type: 'hitAnswered'; hit: number; kind: HitKind; answer: Answer; result: TimingResult; damage: number }
  | { type: 'comboParried'; enemy: number }
  | { type: 'secondHalf'; enemy: number }
  | { type: 'ruleShown'; enemy?: number; rule: string; value?: number }
  | { type: 'enemyDied'; enemy: number; id: FighterId }
  | { type: 'fightWon' }
  | { type: 'fled'; paid: 'gold' | 'energy' | 'item'; amount: number }
  | { type: 'runWon' }
  | { type: 'runLost'; by: FighterId | null };
export type EventType = GameEvent['type'];

/** An action in progress. Engine functions change "state", which is a copy, and add to "events". */
export interface Turn {
  state: GameState;
  events: GameEvent[];
  cfg: Config;
}
export interface FightTurn extends Turn {
  fight: Fight;
}

// --------------------------------------------------------- Combat rules

/** Damage while it is being calculated. A rule may change "times" or "stop" it. */
export interface DamageStep {
  from: ActorKey;
  to: ActorKey;
  source: 'attack' | 'skill' | 'finale' | 'reap' | 'shoot' | 'counter' | 'reaction' | 'mark' | 'effect' | 'enemyHit';
  element: Element | null;
  base: number;
  times: number;
  stopped: boolean;
}

/** Something special of an enemy, boss, hero, trait, charm or trophy. Its functions are called at fixed moments. */
export interface CombatRule {
  fightStart?(turn: FightTurn, owner: ActorKey): void;
  turnStart?(turn: FightTurn, owner: ActorKey, actor: ActorKey): void;
  /** Before an enemy's attack is shown. May change its hits. */
  comboStart?(turn: FightTurn, owner: ActorKey, combo: Combo): void;
  beforeDamage?(turn: FightTurn, owner: ActorKey, step: DamageStep): void;
  afterHit?(turn: FightTurn, owner: ActorKey, step: DamageStep, dealt: number): void;
  afterDefence?(turn: FightTurn, owner: ActorKey, combo: Combo, hit: number): void;
  turnEnd?(turn: FightTurn, owner: ActorKey, actor: ActorKey): void;
  fightEnd?(turn: FightTurn, owner: ActorKey, won: boolean): void;
}

// --------------------------------------------------------------- Config

type PerAct = [number, number, number];
interface Chance {
  /** Share from 0 to 1. */
  chance: number;
}

/** Special things have effects, a rule with its numbers, or both. */
export interface Special {
  effects?: Effect[];
  rule?: string;
  values?: Record<string, number>;
}

/** How hard an enemy is to answer in time. */
export interface AttackTiming {
  /** Its attacks take this many times as long. Higher is slower. */
  slower: number;
  /** Factor on the time to press. Higher is easier. */
  window: number;
}

export interface EnemyDef extends AttackTiming {
  tier: 'monster' | 'elite' | 'miniboss';
  hp: number;
  speed: number;
  damage: number;
  shields?: number;
  /** How many of it stand in the fight. Missing means 1. */
  count?: number;
  patterns: Record<string, Pattern>;
  /** Names of patterns, used in turn. */
  order: string[];
  /** The same below half HP. */
  secondHalf?: string[];
  /** Missing means no fleeing. */
  flee?: { gold: number; energy: number };
  rule?: string;
  values?: Record<string, number>;
  /** Only in these places. Missing means everywhere its tier fits. */
  onlyIn?: ('swarm' | 'pair')[];
}

export interface BossDef extends AttackTiming {
  element: Element;
  hp: PerAct;
  damage: PerAct;
  speed: number;
  patterns: Record<string, Pattern>;
  order: string[];
  secondHalf: string[];
  rule: string;
  values: Record<string, number>;
}

export interface EventChoice {
  /** What the player needs: a weapon or skill with one of these elements, a weapon with one, and so on. More than "hp" is needed, never exactly that. */
  needs?: { element?: Element[]; weapon?: Element[]; item?: 'any' | 'healing'; gold?: number; hp?: number; skill?: true };
  effects: Effect[];
  /** With luck: these instead, by chance. */
  otherwise?: Chance & { effects: Effect[] };
}

export interface Config {
  run: {
    countdown: PerAct;
    energy: { start: number; max: number; enter: number };
    mp: { start: number; max: number; atFightStart: number };
    gold: { start: number };
    maxShards: number;
    /** The boss of a stuck player has this much more HP and damage. */
    stuckBossStronger: number;
    /** Share of lost HP that enemies heal when the player flees. */
    fledHeal: number;
    /** After the last act of a normal run, each act makes bosses stronger by these shares. */
    endless: { bossHp: number; bossDamage: number };
  };
  map: {
    cards: number;
    /** Energy for each redraw of the same door. The last one repeats. */
    redraw: number[];
    zones: { nearMax: number; middleMax: number; factor: Record<RoomType, [near: number, middle: number, far: number]> };
    repeat: { usual: number; room: Table<RoomId, number> };
    shapes: { nave: { straight: number; bend: number; tee: number; cross: number }; twoDoors: { straight: number; bend: number } };
    /** While this many doors or fewer can be opened, one card must lead on. */
    fewDoors: number;
    miniboss: { perAct: number; beyond: number };
    tiles: {
      nearest: number;
      farthest: number;
      /** At least this many energy tiles lie within this many steps. */
      energyNear: { count: number; within: number };
      perAct: Record<'energy' | 'gold' | 'healing' | 'mana' | 'shard', number>;
      gives: Record<'energy' | 'gold' | 'healing' | 'mana' | 'shard', number>;
    };
    nests: {
      nearest: number;
      perAct: [NestKind[], NestKind[], NestKind[]];
      /** Chance of a room to have a door on every side. */
      allDoors: number;
      reward: { monsters: { gold: number; energy: number }; elites: { charmChoices: number }; miniboss: { gold: number; charmRankBonus: number } };
    };
  };
  grounds: {
    size: { min: number; max: number };
    element: { areas: number; damage: number; counterChance: number };
    blood: { areas: number; ranks: number; lootRanks: number; bossStronger: number; moreTrophies: number };
    rift: { areas: number };
    fog: { areas: number };
    collapse: { areas: number };
  };
  /** doors is 0 for a room with 2 to 4 doors. */
  rooms: Record<RoomId, { type: RoomType; doors: number; ratio: number }>;
  roomEffects: {
    brokenStair: { energy: number };
    emberRest: { heal: number };
    manaSpring: { mp: number };
    quietChapel: { heal: number };
    armory: { choices: number };
    skillShrine: { choices: number };
    charmReliquary: { choices: number };
    elementForge: { shards: number };
    gambler: { bets: number[]; tries: number; times: number } & Chance;
    altarOfHaste: { countdown: number; choices: number; rankBonus: number };
    hourglassRoom: { countdown: number };
    cursedThrone: { choices: number; rankBonus: number };
    boneOracle: { reach: number };
  };
  events: Table<EventId, { choices: EventChoice[] }>;
  shop: {
    priceTimes: number;
    priceGrowth: number;
    peddler: { items: number; skills: number; charms: number; weapons: number; skillPrice: number; charmPrice: number; weaponPrice: number; heal: number; healPrice: number };
    broker: { charmHp: number; weaponHp: number; energy: number; energyHp: number };
    sellFor: number;
  };
  curses: Record<CurseId, { values: Record<string, number> }>;
  elements: {
    /** Each element deals more to this one. */
    beats: Record<Element, Element>;
    strong: number;
    weak: number;
    maxStacks: number;
    markTurns: number;
    /** What each stack does, then the full effect. "pause" is how many of its turns an enemy is safe from the same full effect. */
    marks: {
      fire: { damage: number; flare: number; spreads: number };
      ice: { slower: number; strongLater: number; pause: number };
      lightning: { stagger: number; bolt: number; jump: number; boltStagger: number };
      poison: { damage: number; turns: number };
      arcane: { moreDamage: number; mp: number; pause: number };
      light: { weaker: number; misses: number; pause: number };
      dark: { stores: number };
      /** Damage over time grows by this share for each rank above 1. */
      perRank: number;
    };
    reactions: {
      blast: { pair: [Element, Element]; power: number };
      shatter: { pair: [Element, Element]; stagger: number };
      steam: { pair: [Element, Element]; fewerHits: number };
      contagion: { pair: [Element, Element]; stacks: number };
      wither: { pair: [Element, Element]; share: number; turns: number };
      sunfire: { pair: [Element, Element]; heal: number };
      eclipse: { pair: [Element, Element]; power: number; stagger: number };
      echo: { stacks: number; turns: number };
    };
    /** Effects on the hero, from elites, minibosses and bosses. HP grow with the rank like damage over time. */
    onHero: {
      turns: number;
      fire: { hp: number };
      poison: { hp: number; turns: number };
      dark: { hp: number };
      lightning: { mp: number };
      arcane: { dearer: number };
      light: { lessDamage: number };
      /** They do this with rules of their own. */
      notFrom: FighterId[];
    };
    /** Share of enemies with the element of the boss. */
    bossShare: number;
  };
  combat: {
    heroSpeed: number;
    ordersShown: number;
    attack: { power: number; stagger: number; mp: number };
    skillStagger: number;
    counter: { power: number; gauge: number; minHits: number };
    finale: { full: number; power: number; stagger: number; perSkill: number };
    shot: { mp: number; power: number; stagger: number; weakPointTimes: number; weakPointStagger: number };
    parry: { mp: number; stagger: number; perfectStagger: number; gauge: number };
    dodge: { perfectGauge: number };
    guard: { damageTimes: number };
    focus: { perCombo: number; parry: number; dodge: number; hiddenShare: number };
    staggered: { damage: number; longerEachTime: number };
    staggerMax: { monster: number; elite: number; miniboss: number; boss: number };
    rank: { hp: number; damage: number };
    /** Minibosses and bosses change below this share of HP. */
    secondHalfAt: number;
    /** For difficulty. */
    enemyHp: number;
    enemyDamage: number;
    styles: {
      blade: { max: number; damage: number; lostWhenHit: number };
      staff: { max: number; damage: number };
      scythe: { max: number; reap: number };
      bow: { shot: number; attack: number };
      daggers: { strikes: number; attack: number };
      hammer: { attack: number; stagger: number; later: number };
      orb: { max: number; attack: number };
      spear: { behind: number; alone: number };
    };
    groups: { monsterRoom: { min: number; max: number }; swarmRoom: number; event: number };
  };
  timing: {
    /** Factor on the times of all hits: 1 is as written in the patterns, 2 is half as fast. */
    slower: number;
    /** Milliseconds before and after a hit. */
    dodge: { perfect: number; good: number };
    parry: { perfect: number; good: number };
    wideTimes: number;
    /** Factor on all windows. Set by the difficulty. */
    windowTimes: number;
    firstHitAfter: number;
    betweenHits: number;
    /** What must be left of these two after everything that makes attacks faster or slower. */
    least: { first: number; between: number };
    /** Pause before a combo goes on after a break or a reload. */
    ready: number;
  };
  enemies: Table<EnemyId, EnemyDef>;
  bosses: Table<BossId, BossDef>;
  heroes: Record<HeroId, {
    hp: number;
    weapon: Weapon;
    skills: SkillId[];
    items: ItemId[];
    rule?: string;
    values: Record<string, number>;
  }>;
  slots: { weapons: number; skills: number; charms: number; items: number };
  weapons: {
    power: number[];
    traits: Table<TraitId, Special>;
    /** Skills that come with a weapon. */
    techniques: Table<WeaponStyle, { mp: number; stagger: number; omens?: number; effects: Effect[] }>;
  };
  skills: Table<SkillId, { element: Element; mp: number; stagger?: number; effects: Effect[] }>;
  skillUpgrade: { bigger: number; cheaper: number };
  charms: Table<CharmId, Special>;
  charmRules: { masteryWins: number; better: number; betterWins: number };
  items: Table<ItemId, { price: number; when: 'always' | 'fight' | 'map'; healing?: true; effects: Effect[]; values?: Record<string, number> }>;
  loot: {
    gold: Record<'monsters' | 'swarm' | 'elite' | 'miniboss' | 'boss', { min: number; max: number }>;
    choices: Record<'monsters' | 'elite' | 'miniboss' | 'boss', number>;
    refuseGold: number;
    /** Highest rank of gear. */
    maxRank: number;
  };
  trophies: Table<TrophyId, Special>;
  enabled: {
    rooms: Record<RoomId, boolean>;
    enemies: Record<EnemyId, boolean>;
    bosses: Record<BossId, boolean>;
    skills: Record<SkillId, boolean>;
    charms: Record<CharmId, boolean>;
    items: Record<ItemId, boolean>;
    trophies: Record<TrophyId, boolean>;
  };
}
