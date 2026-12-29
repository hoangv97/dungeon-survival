/** Every id in the game (RULE.md). Names shown to players are in config/text. */

export const ELEMENTS = ['fire', 'ice', 'lightning', 'poison', 'arcane', 'light', 'dark'] as const;
export type Element = (typeof ELEMENTS)[number];

export const HEROES = ['duelist', 'weaver', 'reaper', 'archer', 'plagueDoctor', 'templar', 'stargazer', 'lancer'] as const;
export type HeroId = (typeof HEROES)[number];

export const DIFFICULTIES = ['easy', 'normal', 'hard'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const DEFENCE_MODES = ['normal', 'wide', 'noTiming'] as const;
export type DefenceMode = (typeof DEFENCE_MODES)[number];

export const ROOM_TYPES = ['path', 'threat', 'haven', 'arsenal', 'market', 'fate', 'rite', 'omen'] as const;
export type RoomType = (typeof ROOM_TYPES)[number];

/** Rooms that can be on a card. */
export const ROOMS = [
  'nave', 'brokenStair',
  'monsterRoom', 'swarmRoom', 'eliteRoom', 'minibossSanctum',
  'emberRest', 'manaSpring', 'quietChapel',
  'armory', 'skillShrine', 'charmReliquary', 'elementForge',
  'nightPeddler', 'bloodBroker', 'gambler',
  'strangerAtTheDoor', 'crackedMirror', 'sealedCoffin', 'woundedKnight', 'burningLibrary',
  'altarOfHaste', 'hourglassRoom', 'cursedThrone',
  'watchersEye', 'boneOracle',
] as const;
export type RoomId = (typeof ROOMS)[number];

/** Rooms that are never drawn. The boss room is the only card of every door once the countdown is at 0. */
export const FIXED_ROOMS = ['threshold', 'bossRoom'] as const;
export type AnyRoomId = RoomId | (typeof FIXED_ROOMS)[number];

export const EVENTS = ['strangerAtTheDoor', 'crackedMirror', 'sealedCoffin', 'woundedKnight', 'burningLibrary'] as const satisfies readonly RoomId[];
export type EventId = (typeof EVENTS)[number];

export const GROUNDS = ['element', 'blood', 'rift', 'fog', 'collapse'] as const;
export type GroundKind = (typeof GROUNDS)[number];

export const TILES = ['energy', 'gold', 'healing', 'mana', 'shard'] as const;
export type TileKind = (typeof TILES)[number];

export const NESTS = ['monsters', 'elites', 'miniboss'] as const;
export type NestKind = (typeof NESTS)[number];

export const MONSTERS = ['slowHusk', 'nightHound', 'candleThief', 'chapelRat', 'glassLeech', 'choirShade', 'boneArcher', 'shieldPenitent'] as const;
export const ELITES = ['bellGolem', 'twinSeamstress', 'mirrorAcolyte', 'paleHuntsman'] as const;
export const MINIBOSSES = ['gatekeeper', 'drownedChoir', 'ashenTwins'] as const;
export const ENEMIES = [...MONSTERS, ...ELITES, ...MINIBOSSES] as const;
export type EnemyId = (typeof ENEMIES)[number];

export const BOSSES = ['furnaceKing', 'frostMatriarch', 'stormCantor', 'motherBlight', 'unwritten', 'blindSeraph', 'hollowSun'] as const;
export type BossId = (typeof BOSSES)[number];
export type FighterId = EnemyId | BossId;

export const WEAPON_STYLES = ['blade', 'staff', 'scythe', 'bow', 'daggers', 'hammer', 'orb', 'spear'] as const;
export type WeaponStyle = (typeof WEAPON_STYLES)[number];

export const TRAITS = ['keen', 'heavy', 'thirsty', 'flowing', 'patient', 'resonant', 'vengeful', 'gilded'] as const;
export type TraitId = (typeof TRAITS)[number];

export const SKILLS = [
  'kindle', 'cinderCut', 'wildfire', 'pyre',
  'frostNail', 'glacierWall', 'coldSnap', 'avalanche',
  'sparkThrust', 'chainBolt', 'stormStep', 'thunderhead',
  'venomKiss', 'miasma', 'lastDrop', 'rotBloom',
  'borrowedThought', 'hexBolt', 'unravel', 'nullStar',
  'halo', 'dawnLance', 'mercy', 'judgement',
  'nightTithe', 'gravePull', 'shadowTwin', 'blackNoon',
] as const;
export type SkillId = (typeof SKILLS)[number];

export const CHARMS = [
  'ironRosary', 'waxHeart', 'lastCandle', 'pilgrimsShoes', 'beggarsBowl', 'smugglersKnot',
  'fencersRing', 'featherPin', 'crackedBell', 'huntersEye', 'gluttonsTooth', 'emberThread',
  'prism', 'twinKnot', 'ashMask', 'glassCrown', 'wardingSigil', 'slowClock',
] as const;
export type CharmId = (typeof CHARMS)[number];

export const ITEMS = ['redVial', 'blueVial', 'blackBread', 'smokePot', 'whetstone', 'shieldSalt', 'bellShard', 'chalkOfReturn'] as const;
export type ItemId = (typeof ITEMS)[number];

export const TROPHIES = [
  'secondShadow', 'openWound', 'patientBlade', 'seventhSeal', 'brokenHourglass', 'hollowLantern',
  'thiefsCrown', 'redPact', 'standingOvation', 'quietStep', 'mirrorSoul', 'endlessThread',
] as const;
export type TrophyId = (typeof TROPHIES)[number];

export const CURSES = ['crackedRibs', 'numbHands', 'heavyLegs', 'hungryShadow'] as const;
export type CurseId = (typeof CURSES)[number];

/** Echo is the reaction of Arcane with any other element. */
export const REACTIONS = ['blast', 'shatter', 'steam', 'contagion', 'wither', 'sunfire', 'eclipse', 'echo'] as const;
export type ReactionId = (typeof REACTIONS)[number];

export const HIT_KINDS = ['quick', 'heavy', 'sweep'] as const;
export type HitKind = (typeof HIT_KINDS)[number];
