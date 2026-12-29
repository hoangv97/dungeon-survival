import type { Config, ItemId, SkillId, Special, WeaponStyle } from '../../../src/engine/types.ts';
import { numbersOf, percent, skillNumbers, techniqueNumbers } from '../numbers.ts';

const n = (cfg: Config, id: ItemId) => numbersOf(cfg.items[id]!.effects);
const skill = (id: SkillId, text: (s: ReturnType<typeof skillNumbers>) => string) => (cfg: Config) => text(skillNumbers(cfg, id));
const technique = (style: WeaponStyle, text: (s: ReturnType<typeof techniqueNumbers>) => string) => (cfg: Config) => text(techniqueNumbers(cfg, style));
const values = (find: (cfg: Config) => Special, text: (v: Record<string, number>, cfg: Config) => string) => (cfg: Config) => text(find(cfg).values ?? {}, cfg);

/** Heroes, weapons, skills, charms, consumables, trophies and curses. */
export const gear = {
  hero: {
    duelist: {
      name: 'The Duelist',
      passive: (cfg: Config) => `The first parry in each fight gives ${cfg.heroes.duelist.values.firstParryMp} extra MP.`,
    },
    weaver: {
      name: 'The Weaver',
      passive: (cfg: Config) => `Reactions are ${Math.round(cfg.heroes.weaver.values.strongerReactions! * 100)}% stronger.`,
    },
    reaper: {
      name: 'The Reaper',
      passive: (cfg: Config) => `May pay ${cfg.heroes.reaper.values.hpForMp} HP in place of 1 MP. Heals ${cfg.heroes.reaper.values.healAfterWin} HP after each won fight.`,
    },
    archer: {
      name: 'The Archer',
      passive: (cfg: Config) => `The first ${cfg.heroes.archer.values.freeShots} precision shots in each fight cost no MP.`,
    },
    plagueDoctor: {
      name: 'The Plague Doctor',
      passive: (cfg: Config) => `Burn and Poison deal ${percent(cfg.heroes.plagueDoctor.values.moreMarkDamage!)} more damage.`,
    },
    templar: {
      name: 'The Templar',
      passive: (cfg: Config) => `The first hit that lands on you in each fight deals ${percent(cfg.heroes.templar.values.firstHitTakenLess!)} less damage.`,
    },
    stargazer: {
      name: 'The Stargazer',
      passive: (cfg: Config) => `Starts each fight with ${cfg.heroes.stargazer.values.chargeAtStart} charge for the Orb.`,
    },
    lancer: {
      name: 'The Lancer',
      passive: (cfg: Config) => `The first main action of each fight deals ${percent(cfg.heroes.lancer.values.firstActionDamage!)} more damage.`,
    },
  },
  style: {
    blade: 'Blade',
    staff: 'Staff',
    scythe: 'Scythe',
    bow: 'Bow',
    daggers: 'Daggers',
    hammer: 'Hammer',
    orb: 'Orb',
    spear: 'Spear',
  },
  /** Skills that come with a weapon. They have its element. */
  technique: {
    daggers: { name: 'Fan of Knives', effect: technique('daggers', (s) => `${s.p('power')} power to all enemies. ${s.n('stacks')} stacks of its element on each.`) },
    hammer: { name: 'Earthshaker', effect: technique('hammer', (s) => `${s.p('power')} power and ${s.stagger} stagger to all enemies.`) },
    orb: { name: 'Starfall', effect: technique('orb', (s) => `${s.p('power')} power to all enemies, and ${s.p('perCharge')} more for each charge. Uses all charge.`) },
    spear: { name: 'Skewer', effect: technique('spear', (s) => `${s.p('power')} power to all enemies, through shields.`) },
    bow: { name: 'Arrow Rain', effect: technique('bow', (s) => `${s.p('power')} power to all enemies.`) },
    scythe: { name: 'Harvest', effect: technique('scythe', (s) => `${s.p('power')} power and ${s.omens} omens to all enemies.`) },
  },
  trait: {
    keen: {
      name: 'Keen',
      effect: values((cfg) => cfg.weapons.traits.keen!, (v) => `${percent(v.moreDamage!)} more damage.`),
    },
    heavy: {
      name: 'Heavy',
      effect: values((cfg) => cfg.weapons.traits.heavy!, (v) => `${percent(v.moreStagger!)} more stagger.`),
    },
    thirsty: {
      name: 'Thirsty',
      effect: values((cfg) => cfg.weapons.traits.thirsty!, (v) => `Heals ${v.healOnKill} HP when you defeat an enemy.`),
    },
    flowing: {
      name: 'Flowing',
      effect: values((cfg) => cfg.weapons.traits.flowing!, (v) => `Basic attacks give ${v.attackMp} more MP, but deal ${percent(v.lessAttackDamage!)} less damage.`),
    },
    patient: {
      name: 'Patient',
      effect: values((cfg) => cfg.weapons.traits.patient!, (v) => `The first main action of each fight deals ${percent(v.firstActionDamage!)} more damage.`),
    },
    resonant: {
      name: 'Resonant',
      effect: values((cfg) => cfg.weapons.traits.resonant!, (v) => `Effects you leave on enemies last longer. Turns: ${v.longerMarks}.`),
    },
    vengeful: {
      name: 'Vengeful',
      effect: values((cfg) => cfg.weapons.traits.vengeful!, (v) => `Counterattacks deal ${percent(v.counterDamage!)} more damage.`),
    },
    gilded: {
      name: 'Gilded',
      effect: values((cfg) => cfg.weapons.traits.gilded!, (v) => `${v.goldAfterWin} more gold for each won fight.`),
    },
  },
  skill: {
    kindle: {
      name: 'Kindle',
      effect: skill('kindle', (s) => `${s.p('power')} power. Leaves ${s.n('stacks')} stacks of Burn.`),
    },
    cinderCut: {
      name: 'Cinder Cut',
      effect: skill('cinderCut', (s) => `${s.p('power')} power.`),
    },
    wildfire: {
      name: 'Wildfire',
      effect: skill('wildfire', (s) => `${s.p('power')} power to all enemies.`),
    },
    pyre: {
      name: 'Pyre',
      effect: skill('pyre', (s) => `${s.p('power')} power.`),
    },
    frostNail: {
      name: 'Frost Nail',
      effect: skill('frostNail', (s) => `${s.p('power')} power. ${s.stagger} stagger.`),
    },
    glacierWall: {
      name: 'Glacier Wall',
      effect: skill('glacierWall', (s) => `The next ${s.n('hits')} hits on you deal ${s.p('damageTimes')} damage.`),
    },
    coldSnap: {
      name: 'Cold Snap',
      effect: skill('coldSnap', (s) => `${s.p('power')} power. The enemy's next turn comes later, by ${s.p('turns')} of a turn.`),
    },
    avalanche: {
      name: 'Avalanche',
      effect: skill('avalanche', (s) => `${s.p('power')} power to all enemies.`),
    },
    sparkThrust: {
      name: 'Spark Thrust',
      effect: skill('sparkThrust', (s) => `${s.p('power')} power.`),
    },
    chainBolt: {
      name: 'Chain Bolt',
      effect: skill('chainBolt', (s) => `${s.n('hits')} hits of ${s.p('power')} power on random enemies.`),
    },
    stormStep: {
      name: 'Storm Step',
      effect: skill('stormStep', (s) => `${s.p('power')} power. Your next turn comes sooner, by ${s.p('turns')} of a turn.`),
    },
    thunderhead: {
      name: 'Thunderhead',
      effect: skill('thunderhead', (s) => `${s.n('hits')} hits of ${s.p('power')} power. ${s.stagger} stagger in all.`),
    },
    venomKiss: {
      name: 'Venom Kiss',
      effect: skill('venomKiss', (s) => `${s.p('power')} power. Leaves ${s.n('stacks')} stacks of Poison.`),
    },
    miasma: {
      name: 'Miasma',
      effect: skill('miasma', (s) => `${s.p('power')} power to all enemies.`),
    },
    lastDrop: {
      name: 'Last Drop',
      effect: skill('lastDrop', (s) => `${s.p('power')} power. ${s.n('more')} times as much while you have less than ${s.p('below')} HP.`),
    },
    rotBloom: {
      name: 'Rot Bloom',
      effect: skill('rotBloom', (s) => `${s.p('power')} power. ${s.n('more')} times as much against a poisoned enemy.`),
    },
    borrowedThought: {
      name: 'Borrowed Thought',
      effect: skill('borrowedThought', (s) => `Repeats your last skill at ${s.p('repeatLast')}, with the Arcane element.`),
    },
    hexBolt: {
      name: 'Hex Bolt',
      effect: skill('hexBolt', (s) => `${s.p('power')} power.`),
    },
    unravel: {
      name: 'Unravel',
      effect: skill('unravel', (s) => `Removes all shields, then ${s.p('power')} power.`),
    },
    nullStar: {
      name: 'Null Star',
      effect: skill('nullStar', (s) => `${s.p('power')} power. Never weak against an element.`),
    },
    halo: {
      name: 'Halo',
      effect: 'Your next good or perfect parry counts twice.',
    },
    dawnLance: {
      name: 'Dawn Lance',
      effect: skill('dawnLance', (s) => `${s.p('power')} power.`),
    },
    mercy: {
      name: 'Mercy',
      effect: skill('mercy', (s) => `Heals ${s.n('amount')} HP.`),
    },
    judgement: {
      name: 'Judgement',
      effect: skill('judgement', (s) => `${s.p('power')} power. ${s.n('more')} times as much against a staggered enemy.`),
    },
    nightTithe: {
      name: 'Night Tithe',
      effect: skill('nightTithe', (s) => `${s.p('power')} power. Heals you by ${s.p('share')} of the damage.`),
    },
    gravePull: {
      name: 'Grave Pull',
      effect: skill('gravePull', (s) => `${s.p('power')} power. Adds ${s.n('omens')} omens, or ${s.n('staggerWithoutScythe')} stagger without a Scythe.`),
    },
    shadowTwin: {
      name: 'Shadow Twin',
      effect: skill('shadowTwin', (s) => `Your next ${s.n('twinAttacks')} basic attacks hit twice.`),
    },
    blackNoon: {
      name: 'Black Noon',
      effect: skill('blackNoon', (s) => `${s.p('power')} power. Costs you ${s.n('amount')} HP.`),
    },
  },
  charm: {
    ironRosary: {
      name: 'Iron Rosary',
      effect: values((cfg) => cfg.charms.ironRosary!, (v) => `${v.maxHp} more maximum HP.`),
    },
    waxHeart: {
      name: 'Wax Heart',
      effect: values((cfg) => cfg.charms.waxHeart!, (v) => `Heals ${v.healAfterWin} HP after each won fight.`),
    },
    lastCandle: {
      name: 'Last Candle',
      effect: values((cfg) => cfg.charms.lastCandle!, (v) => `Once per act, you survive a deadly hit with ${v.hpLeft} HP.`),
    },
    pilgrimsShoes: {
      name: 'Pilgrim\'s Shoes',
      effect: values((cfg) => cfg.charms.pilgrimsShoes!, (v) => `Every ${v.everyRooms}th room you enter costs no energy. Without energy you still cannot move.`),
    },
    beggarsBowl: {
      name: 'Beggar\'s Bowl',
      effect: values((cfg) => cfg.charms.beggarsBowl!, (v) => `${percent(v.moreFightGold!)} more gold from fights.`),
    },
    smugglersKnot: {
      name: 'Smuggler\'s Knot',
      effect: values((cfg) => cfg.charms.smugglersKnot!, (v) => `Fleeing costs ${percent(v.cheaperFlee!)} less, rounded up.`),
    },
    fencersRing: {
      name: 'Fencer\'s Ring',
      effect: values((cfg) => cfg.charms.fencersRing!, (v) => `Perfect parries give ${v.perfectParryMp} more MP.`),
    },
    featherPin: {
      name: 'Feather Pin',
      effect: values((cfg) => cfg.charms.featherPin!, (v) => `Perfect dodges give ${v.perfectDodgeMp} MP.`),
    },
    crackedBell: {
      name: 'Cracked Bell',
      effect: values((cfg) => cfg.charms.crackedBell!, (v) => `Counterattacks deal ${v.counterStagger} more stagger.`),
    },
    huntersEye: {
      name: 'Hunter\'s Eye',
      effect: values((cfg) => cfg.charms.huntersEye!, (v) => `Precision shots deal ${percent(v.shotDamage!)} more damage.`),
    },
    gluttonsTooth: {
      name: 'Glutton\'s Tooth',
      effect: values((cfg) => cfg.charms.gluttonsTooth!, (v) => `Consumables are ${percent(v.strongerItems!)} stronger.`),
    },
    emberThread: {
      name: 'Ember Thread',
      effect: values((cfg) => cfg.charms.emberThread!, (v) => `Damage over time is ${percent(v.moreMarkDamage!)} stronger.`),
    },
    prism: {
      name: 'Prism',
      effect: values((cfg) => cfg.charms.prism!, (v) => `Reactions deal or heal ${percent(v.moreReactionDamage!)} more.`),
    },
    twinKnot: {
      name: 'Twin Knot',
      effect: values((cfg) => cfg.charms.twinKnot!, (v) => `The first weapon swap in a fight gives ${v.firstSwapMp} MP.`),
    },
    ashMask: {
      name: 'Ash Mask',
      effect: values((cfg) => cfg.charms.ashMask!, (v) => `Below ${percent(v.below!)} HP, you deal ${percent(v.lowHpDamage!)} more damage.`),
    },
    glassCrown: {
      name: 'Glass Crown',
      effect: values((cfg) => cfg.charms.glassCrown!, (v) => `You deal ${percent(v.moreDamage!)} more damage, and take ${percent(v.moreDamageTaken!)} more.`),
    },
    wardingSigil: {
      name: 'Warding Sigil',
      effect: values((cfg) => cfg.charms.wardingSigil!, (v) => `You take ${percent(v.lessDamage!)} less damage from the element on this charm.`),
    },
    slowClock: {
      name: 'Slow Clock',
      effect: values((cfg) => cfg.charms.slowClock!, (v) => `The first enemy combo of each fight has fewer hits: ${v.fewerHits} less, but never none.`),
    },
  },
  item: {
    redVial: {
      name: 'Red Vial',
      effect: (cfg: Config) => `Heals ${n(cfg, 'redVial').amount} HP.`,
    },
    blueVial: {
      name: 'Blue Vial',
      effect: (cfg: Config) => `Gives ${n(cfg, 'blueVial').amount} MP.`,
    },
    blackBread: {
      name: 'Black Bread',
      effect: (cfg: Config) => `Gives ${n(cfg, 'blackBread').amount} energy. Only outside fights.`,
    },
    smokePot: {
      name: 'Smoke Pot',
      effect: 'Flee for free. Not from minibosses or bosses.',
    },
    whetstone: {
      name: 'Whetstone',
      effect: (cfg: Config) => `${percent(n(cfg, 'whetstone').share!)} more damage for this turn.`,
    },
    shieldSalt: {
      name: 'Shield Salt',
      effect: 'The next hit on you does nothing.',
    },
    bellShard: {
      name: 'Bell Shard',
      effect: (cfg: Config) => `${n(cfg, 'bellShard').amount} stagger to one enemy.`,
    },
    chalkOfReturn: {
      name: 'Chalk of Return',
      effect: (cfg: Config) => `Go to any safe room you have visited in this act, for ${cfg.run.energy.enter} energy.`,
    },
  },
  trophy: {
    secondShadow: {
      name: 'Second Shadow',
      effect: values((cfg) => cfg.trophies.secondShadow!, (v, cfg) => `You carry ${cfg.slots.weapons + v.moreWeapons!} weapons.`),
    },
    openWound: {
      name: 'Open Wound',
      effect: values((cfg) => cfg.trophies.openWound!, (v) => `Skills cost ${v.cheaperSkills} MP less, but at least 1. Each one costs ${v.skillHp} HP.`),
    },
    patientBlade: {
      name: 'Patient Blade',
      effect: values((cfg) => cfg.trophies.patientBlade!, (v, cfg) => `Combos of ${cfg.combat.counter.minHits - v.shorterCounter!} hit also give a counterattack when you parry them.`),
    },
    seventhSeal: {
      name: 'Seventh Seal',
      effect: values((cfg) => cfg.trophies.seventhSeal!, (v) => `Every element fits every other. Pairs without a reaction set off a Blast of ${percent(v.sealBlast!)} strength.`),
    },
    brokenHourglass: {
      name: 'Broken Hourglass',
      effect: values((cfg) => cfg.trophies.brokenHourglass!, (v) => `The countdown starts ${v.countdown} higher in each act.`),
    },
    hollowLantern: {
      name: 'Hollow Lantern',
      effect: 'From the next act on, there is no Fog and no Collapse on the map.',
    },
    thiefsCrown: {
      name: 'Thief\'s Crown',
      effect: values((cfg) => cfg.trophies.thiefsCrown!, (v) => `Shops let you take something for free. In each shop: ${v.freeInShops}.`),
    },
    redPact: {
      name: 'Red Pact',
      effect: values((cfg) => cfg.trophies.redPact!, (v) => `At 0 energy you may enter rooms for ${v.hp} HP each.`),
    },
    standingOvation: {
      name: 'Standing Ovation',
      effect: values((cfg) => cfg.trophies.standingOvation!, (v) => `The finale gauge starts every fight at ${v.gaugeAtStart} or more.`),
    },
    quietStep: {
      name: 'Quiet Step',
      effect: values((cfg) => cfg.trophies.quietStep!, (v) => `Fleeing costs ${percent(v.cheaperFlee!)} less, rounded up.`),
    },
    mirrorSoul: {
      name: 'Mirror Soul',
      effect: 'The first skill in each fight is used twice, for the price of one.',
    },
    endlessThread: {
      name: 'Endless Thread',
      effect: values((cfg) => cfg.trophies.endlessThread!, (v, cfg) => `You carry ${cfg.slots.skills + v.moreSkills!} skills.`),
    },
  },
  curse: {
    crackedRibs: {
      name: 'Cracked Ribs',
      effect: values((cfg) => cfg.curses.crackedRibs, (v) => `${v.maxHp} less maximum HP.`),
    },
    numbHands: {
      name: 'Numb Hands',
      effect: 'Good parries give no MP. Perfect ones still do.',
    },
    heavyLegs: {
      name: 'Heavy Legs',
      effect: values((cfg) => cfg.curses.heavyLegs, (v) => `Fleeing costs ${v.fleeTimes} times as much.`),
    },
    hungryShadow: {
      name: 'Hungry Shadow',
      effect: values((cfg) => cfg.curses.hungryShadow, (v) => `You lose ${v.gold} gold for every new room you enter.`),
    },
  },
};
