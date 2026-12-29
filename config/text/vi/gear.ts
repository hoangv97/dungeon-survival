import type { Config, ItemId, SkillId, Special, WeaponStyle } from '../../../src/engine/types.ts';
import { numbersOf, percent, skillNumbers, techniqueNumbers } from '../numbers.ts';
import type { gear as en } from '../en/gear.ts';

const n = (cfg: Config, id: ItemId) => numbersOf(cfg.items[id]!.effects);
const skill = (id: SkillId, text: (s: ReturnType<typeof skillNumbers>) => string) => (cfg: Config) => text(skillNumbers(cfg, id));
const technique = (style: WeaponStyle, text: (s: ReturnType<typeof techniqueNumbers>) => string) => (cfg: Config) => text(techniqueNumbers(cfg, style));
const values = (find: (cfg: Config) => Special, text: (v: Record<string, number>, cfg: Config) => string) => (cfg: Config) => text(find(cfg).values ?? {}, cfg);

/** Heroes, weapons, skills, charms, consumables, trophies and curses. */
export const gear: typeof en = {
  hero: {
    duelist: {
      name: 'Đấu Sĩ',
      passive: (cfg: Config) => `Lần đỡ đòn đầu tiên trong mỗi trận cho thêm ${cfg.heroes.duelist.values.firstParryMp} MP.`,
    },
    weaver: {
      name: 'Thợ Dệt',
      passive: (cfg: Config) => `Phản ứng nguyên tố mạnh hơn ${Math.round(cfg.heroes.weaver.values.strongerReactions! * 100)}%.`,
    },
    reaper: {
      name: 'Kẻ Gặt',
      passive: (cfg: Config) => `Có thể trả ${cfg.heroes.reaper.values.hpForMp} HP thay cho 1 MP. Hồi ${cfg.heroes.reaper.values.healAfterWin} HP sau mỗi trận thắng.`,
    },
    archer: {
      name: 'Cung Thủ',
      passive: (cfg: Config) => `${cfg.heroes.archer.values.freeShots} phát bắn chính xác đầu tiên trong mỗi trận không tốn MP.`,
    },
    plagueDoctor: {
      name: 'Bác Sĩ Dịch Hạch',
      passive: (cfg: Config) => `Bỏng và Trúng Độc gây thêm ${percent(cfg.heroes.plagueDoctor.values.moreMarkDamage!)} sát thương.`,
    },
    templar: {
      name: 'Hiệp Sĩ Thánh Điện',
      passive: (cfg: Config) => `Đòn đầu tiên trúng bạn trong mỗi trận gây ít hơn ${percent(cfg.heroes.templar.values.firstHitTakenLess!)} sát thương.`,
    },
    stargazer: {
      name: 'Người Ngắm Sao',
      passive: (cfg: Config) => `Bắt đầu mỗi trận với ${cfg.heroes.stargazer.values.chargeAtStart} tích năng cho Quả Cầu.`,
    },
    lancer: {
      name: 'Thương Sĩ',
      passive: (cfg: Config) => `Hành động chính đầu tiên trong mỗi trận gây thêm ${percent(cfg.heroes.lancer.values.firstActionDamage!)} sát thương.`,
    },
  },
  style: {
    blade: 'Kiếm',
    staff: 'Trượng',
    scythe: 'Lưỡi Hái',
    bow: 'Cung',
    daggers: 'Song Dao',
    hammer: 'Búa',
    orb: 'Quả Cầu',
    spear: 'Giáo',
  },
  technique: {
    daggers: { name: 'Mưa Dao', effect: technique('daggers', (s) => `${s.p('power')} sức mạnh lên mọi kẻ địch. Mỗi kẻ nhận ${s.n('stacks')} tầng nguyên tố của vũ khí.`) },
    hammer: { name: 'Chấn Động', effect: technique('hammer', (s) => `${s.p('power')} sức mạnh và ${s.stagger} choáng lên mọi kẻ địch.`) },
    orb: { name: 'Sao Rơi', effect: technique('orb', (s) => `${s.p('power')} sức mạnh lên mọi kẻ địch, thêm ${s.p('perCharge')} cho mỗi tích năng. Dùng hết tích năng.`) },
    spear: { name: 'Xuyên Thấu', effect: technique('spear', (s) => `${s.p('power')} sức mạnh lên mọi kẻ địch, xuyên qua khiên.`) },
    bow: { name: 'Mưa Tên', effect: technique('bow', (s) => `${s.p('power')} sức mạnh lên mọi kẻ địch.`) },
    scythe: { name: 'Mùa Gặt', effect: technique('scythe', (s) => `${s.p('power')} sức mạnh và ${s.omens} điềm báo lên mọi kẻ địch.`) },
  },
  trait: {
    keen: {
      name: 'Sắc Bén',
      effect: values((cfg) => cfg.weapons.traits.keen!, (v) => `Gây thêm ${percent(v.moreDamage!)} sát thương.`),
    },
    heavy: {
      name: 'Nặng Tay',
      effect: values((cfg) => cfg.weapons.traits.heavy!, (v) => `Gây choáng nhiều hơn ${percent(v.moreStagger!)}.`),
    },
    thirsty: {
      name: 'Khát Máu',
      effect: values((cfg) => cfg.weapons.traits.thirsty!, (v) => `Hồi ${v.healOnKill} HP khi hạ một kẻ địch.`),
    },
    flowing: {
      name: 'Tuôn Chảy',
      effect: values((cfg) => cfg.weapons.traits.flowing!, (v) => `Đòn đánh thường cho thêm ${v.attackMp} MP, nhưng gây ít hơn ${percent(v.lessAttackDamage!)} sát thương.`),
    },
    patient: {
      name: 'Kiên Nhẫn',
      effect: values((cfg) => cfg.weapons.traits.patient!, (v) => `Hành động chính đầu tiên trong mỗi trận gây thêm ${percent(v.firstActionDamage!)} sát thương.`),
    },
    resonant: {
      name: 'Cộng Hưởng',
      effect: values((cfg) => cfg.weapons.traits.resonant!, (v) => `Hiệu ứng bạn gây lên kẻ địch kéo dài thêm ${v.longerMarks} lượt.`),
    },
    vengeful: {
      name: 'Thù Hận',
      effect: values((cfg) => cfg.weapons.traits.vengeful!, (v) => `Đòn phản công gây thêm ${percent(v.counterDamage!)} sát thương.`),
    },
    gilded: {
      name: 'Mạ Vàng',
      effect: values((cfg) => cfg.weapons.traits.gilded!, (v) => `Thêm ${v.goldAfterWin} vàng cho mỗi trận thắng.`),
    },
  },
  skill: {
    kindle: {
      name: 'Nhóm Lửa',
      effect: skill('kindle', (s) => `${s.p('power')} sức mạnh. Để lại ${s.n('stacks')} tầng Bỏng.`),
    },
    cinderCut: {
      name: 'Nhát Chém Than Hồng',
      effect: skill('cinderCut', (s) => `${s.p('power')} sức mạnh.`),
    },
    wildfire: {
      name: 'Lửa Hoang',
      effect: skill('wildfire', (s) => `${s.p('power')} sức mạnh lên mọi kẻ địch.`),
    },
    pyre: {
      name: 'Giàn Thiêu',
      effect: skill('pyre', (s) => `${s.p('power')} sức mạnh.`),
    },
    frostNail: {
      name: 'Đinh Băng',
      effect: skill('frostNail', (s) => `${s.p('power')} sức mạnh. ${s.stagger} choáng.`),
    },
    glacierWall: {
      name: 'Tường Băng',
      effect: skill('glacierWall', (s) => `${s.n('hits')} đòn tiếp theo trúng bạn chỉ gây ${s.p('damageTimes')} sát thương.`),
    },
    coldSnap: {
      name: 'Rét Đột Ngột',
      effect: skill('coldSnap', (s) => `${s.p('power')} sức mạnh. Lượt tiếp theo của kẻ địch đến muộn hơn ${s.p('turns')} một lượt.`),
    },
    avalanche: {
      name: 'Tuyết Lở',
      effect: skill('avalanche', (s) => `${s.p('power')} sức mạnh lên mọi kẻ địch.`),
    },
    sparkThrust: {
      name: 'Đâm Tia Điện',
      effect: skill('sparkThrust', (s) => `${s.p('power')} sức mạnh.`),
    },
    chainBolt: {
      name: 'Sét Dây Chuyền',
      effect: skill('chainBolt', (s) => `${s.n('hits')} đòn, mỗi đòn ${s.p('power')} sức mạnh, vào kẻ địch ngẫu nhiên.`),
    },
    stormStep: {
      name: 'Bước Bão',
      effect: skill('stormStep', (s) => `${s.p('power')} sức mạnh. Lượt tiếp theo của bạn đến sớm hơn ${s.p('turns')} một lượt.`),
    },
    thunderhead: {
      name: 'Mây Giông',
      effect: skill('thunderhead', (s) => `${s.n('hits')} đòn, mỗi đòn ${s.p('power')} sức mạnh. Tổng cộng ${s.stagger} choáng.`),
    },
    venomKiss: {
      name: 'Nụ Hôn Độc',
      effect: skill('venomKiss', (s) => `${s.p('power')} sức mạnh. Để lại ${s.n('stacks')} tầng Trúng Độc.`),
    },
    miasma: {
      name: 'Chướng Khí',
      effect: skill('miasma', (s) => `${s.p('power')} sức mạnh lên mọi kẻ địch.`),
    },
    lastDrop: {
      name: 'Giọt Cuối Cùng',
      effect: skill('lastDrop', (s) => `${s.p('power')} sức mạnh. Gấp ${s.n('more')} lần khi bạn còn dưới ${s.p('below')} HP.`),
    },
    rotBloom: {
      name: 'Hoa Mục Rữa',
      effect: skill('rotBloom', (s) => `${s.p('power')} sức mạnh. Gấp ${s.n('more')} lần nếu kẻ địch đang trúng độc.`),
    },
    borrowedThought: {
      name: 'Ý Nghĩ Vay Mượn',
      effect: skill('borrowedThought', (s) => `Lặp lại kỹ năng vừa dùng với ${s.p('repeatLast')} sức mạnh, mang nguyên tố Bí Thuật.`),
    },
    hexBolt: {
      name: 'Tia Bùa Chú',
      effect: skill('hexBolt', (s) => `${s.p('power')} sức mạnh.`),
    },
    unravel: {
      name: 'Tháo Gỡ',
      effect: skill('unravel', (s) => `Phá mọi khiên, rồi gây ${s.p('power')} sức mạnh.`),
    },
    nullStar: {
      name: 'Sao Hư Vô',
      effect: skill('nullStar', (s) => `${s.p('power')} sức mạnh. Không bao giờ bị nguyên tố nào làm yếu.`),
    },
    halo: {
      name: 'Hào Quang',
      effect: 'Lần đỡ đòn tốt hoặc hoàn hảo tiếp theo được tính hai lần.',
    },
    dawnLance: {
      name: 'Thương Bình Minh',
      effect: skill('dawnLance', (s) => `${s.p('power')} sức mạnh.`),
    },
    mercy: {
      name: 'Lòng Thương',
      effect: skill('mercy', (s) => `Hồi ${s.n('amount')} HP.`),
    },
    judgement: {
      name: 'Phán Quyết',
      effect: skill('judgement', (s) => `${s.p('power')} sức mạnh. Gấp ${s.n('more')} lần nếu kẻ địch đang choáng.`),
    },
    nightTithe: {
      name: 'Thuế Đêm',
      effect: skill('nightTithe', (s) => `${s.p('power')} sức mạnh. Hồi HP bằng ${s.p('share')} sát thương.`),
    },
    gravePull: {
      name: 'Lực Hút Nấm Mồ',
      effect: skill('gravePull', (s) => `${s.p('power')} sức mạnh. Thêm ${s.n('omens')} điềm báo, hoặc ${s.n('staggerWithoutScythe')} choáng nếu không cầm Lưỡi Hái.`),
    },
    shadowTwin: {
      name: 'Bóng Song Sinh',
      effect: skill('shadowTwin', (s) => `${s.n('twinAttacks')} đòn đánh thường tiếp theo của bạn trúng hai lần.`),
    },
    blackNoon: {
      name: 'Chính Ngọ Đen',
      effect: skill('blackNoon', (s) => `${s.p('power')} sức mạnh. Bạn mất ${s.n('amount')} HP.`),
    },
  },
  charm: {
    ironRosary: {
      name: 'Tràng Hạt Sắt',
      effect: values((cfg) => cfg.charms.ironRosary!, (v) => `Thêm ${v.maxHp} HP tối đa.`),
    },
    waxHeart: {
      name: 'Trái Tim Sáp',
      effect: values((cfg) => cfg.charms.waxHeart!, (v) => `Hồi ${v.healAfterWin} HP sau mỗi trận thắng.`),
    },
    lastCandle: {
      name: 'Ngọn Nến Cuối',
      effect: values((cfg) => cfg.charms.lastCandle!, (v) => `Mỗi hồi một lần, bạn sống sót sau một đòn chí mạng với ${v.hpLeft} HP.`),
    },
    pilgrimsShoes: {
      name: 'Giày Hành Hương',
      effect: values((cfg) => cfg.charms.pilgrimsShoes!, (v) => `Cứ ${v.everyRooms} lần vào phòng thì một lần không tốn năng lượng. Hết năng lượng thì vẫn không đi được.`),
    },
    beggarsBowl: {
      name: 'Bát Ăn Xin',
      effect: values((cfg) => cfg.charms.beggarsBowl!, (v) => `Nhận thêm ${percent(v.moreFightGold!)} vàng từ các trận đấu.`),
    },
    smugglersKnot: {
      name: 'Nút Thắt Buôn Lậu',
      effect: values((cfg) => cfg.charms.smugglersKnot!, (v) => `Chạy trốn rẻ hơn ${percent(v.cheaperFlee!)}, làm tròn lên.`),
    },
    fencersRing: {
      name: 'Nhẫn Kiếm Sĩ',
      effect: values((cfg) => cfg.charms.fencersRing!, (v) => `Đỡ đòn hoàn hảo cho thêm ${v.perfectParryMp} MP.`),
    },
    featherPin: {
      name: 'Ghim Lông Vũ',
      effect: values((cfg) => cfg.charms.featherPin!, (v) => `Né hoàn hảo cho ${v.perfectDodgeMp} MP.`),
    },
    crackedBell: {
      name: 'Chuông Nứt',
      effect: values((cfg) => cfg.charms.crackedBell!, (v) => `Đòn phản công gây thêm ${v.counterStagger} choáng.`),
    },
    huntersEye: {
      name: 'Mắt Thợ Săn',
      effect: values((cfg) => cfg.charms.huntersEye!, (v) => `Bắn chính xác gây thêm ${percent(v.shotDamage!)} sát thương.`),
    },
    gluttonsTooth: {
      name: 'Răng Háu Ăn',
      effect: values((cfg) => cfg.charms.gluttonsTooth!, (v) => `Vật phẩm mạnh hơn ${percent(v.strongerItems!)}.`),
    },
    emberThread: {
      name: 'Sợi Than Hồng',
      effect: values((cfg) => cfg.charms.emberThread!, (v) => `Sát thương theo thời gian mạnh hơn ${percent(v.moreMarkDamage!)}.`),
    },
    prism: {
      name: 'Lăng Kính',
      effect: values((cfg) => cfg.charms.prism!, (v) => `Phản ứng gây sát thương hoặc hồi máu nhiều hơn ${percent(v.moreReactionDamage!)}.`),
    },
    twinKnot: {
      name: 'Nút Thắt Đôi',
      effect: values((cfg) => cfg.charms.twinKnot!, (v) => `Lần đổi vũ khí đầu tiên trong trận cho ${v.firstSwapMp} MP.`),
    },
    ashMask: {
      name: 'Mặt Nạ Tro',
      effect: values((cfg) => cfg.charms.ashMask!, (v) => `Khi còn dưới ${percent(v.below!)} HP, bạn gây thêm ${percent(v.lowHpDamage!)} sát thương.`),
    },
    glassCrown: {
      name: 'Vương Miện Thủy Tinh',
      effect: values((cfg) => cfg.charms.glassCrown!, (v) => `Bạn gây thêm ${percent(v.moreDamage!)} sát thương, và chịu thêm ${percent(v.moreDamageTaken!)}.`),
    },
    wardingSigil: {
      name: 'Ấn Hộ Mệnh',
      effect: values((cfg) => cfg.charms.wardingSigil!, (v) => `Bạn chịu ít hơn ${percent(v.lessDamage!)} sát thương từ nguyên tố ghi trên bùa.`),
    },
    slowClock: {
      name: 'Đồng Hồ Chậm',
      effect: values((cfg) => cfg.charms.slowClock!, (v) => `Chuỗi đòn đầu tiên của kẻ địch trong mỗi trận bớt ${v.fewerHits} đòn, nhưng luôn còn ít nhất một.`),
    },
  },
  item: {
    redVial: {
      name: 'Lọ Đỏ',
      effect: (cfg: Config) => `Hồi ${n(cfg, 'redVial').amount} HP.`,
    },
    blueVial: {
      name: 'Lọ Xanh',
      effect: (cfg: Config) => `Cho ${n(cfg, 'blueVial').amount} MP.`,
    },
    blackBread: {
      name: 'Bánh Mì Đen',
      effect: (cfg: Config) => `Cho ${n(cfg, 'blackBread').amount} năng lượng. Chỉ dùng ngoài trận đấu.`,
    },
    smokePot: {
      name: 'Hũ Khói',
      effect: 'Chạy trốn miễn phí. Không dùng được với trùm nhỏ và trùm.',
    },
    whetstone: {
      name: 'Đá Mài',
      effect: (cfg: Config) => `Thêm ${percent(n(cfg, 'whetstone').share!)} sát thương trong lượt này.`,
    },
    shieldSalt: {
      name: 'Muối Khiên',
      effect: 'Đòn tiếp theo trúng bạn không có tác dụng.',
    },
    bellShard: {
      name: 'Mảnh Chuông',
      effect: (cfg: Config) => `Gây ${n(cfg, 'bellShard').amount} choáng lên một kẻ địch.`,
    },
    chalkOfReturn: {
      name: 'Phấn Trở Về',
      effect: (cfg: Config) => `Đến bất kỳ phòng an toàn nào đã ghé trong hồi này, tốn ${cfg.run.energy.enter} năng lượng.`,
    },
  },
  trophy: {
    secondShadow: {
      name: 'Cái Bóng Thứ Hai',
      effect: values((cfg) => cfg.trophies.secondShadow!, (v, cfg) => `Bạn mang được ${cfg.slots.weapons + v.moreWeapons!} vũ khí.`),
    },
    openWound: {
      name: 'Vết Thương Hở',
      effect: values((cfg) => cfg.trophies.openWound!, (v) => `Kỹ năng tốn ít hơn ${v.cheaperSkills} MP, nhưng ít nhất là 1. Mỗi lần dùng mất ${v.skillHp} HP.`),
    },
    patientBlade: {
      name: 'Lưỡi Kiếm Kiên Nhẫn',
      effect: values((cfg) => cfg.trophies.patientBlade!, (v, cfg) => `Đỡ được chuỗi chỉ ${cfg.combat.counter.minHits - v.shorterCounter!} đòn cũng được phản công.`),
    },
    seventhSeal: {
      name: 'Phong Ấn Thứ Bảy',
      effect: values((cfg) => cfg.trophies.seventhSeal!, (v) => `Mọi nguyên tố đều hợp nhau. Cặp không có phản ứng sẽ gây một Vụ Nổ với ${percent(v.sealBlast!)} sức mạnh.`),
    },
    brokenHourglass: {
      name: 'Đồng Hồ Cát Vỡ',
      effect: values((cfg) => cfg.trophies.brokenHourglass!, (v) => `Đếm ngược bắt đầu cao hơn ${v.countdown} trong mỗi hồi.`),
    },
    hollowLantern: {
      name: 'Đèn Lồng Rỗng',
      effect: 'Từ hồi sau, bản đồ không còn Sương Mù và Sụp Đổ.',
    },
    thiefsCrown: {
      name: 'Vương Miện Kẻ Trộm',
      effect: values((cfg) => cfg.trophies.thiefsCrown!, (v) => `Cửa hàng cho bạn lấy miễn phí. Mỗi cửa hàng: ${v.freeInShops} món.`),
    },
    redPact: {
      name: 'Giao Ước Đỏ',
      effect: values((cfg) => cfg.trophies.redPact!, (v) => `Khi hết năng lượng, bạn có thể vào phòng với giá ${v.hp} HP mỗi phòng.`),
    },
    standingOvation: {
      name: 'Tràng Pháo Tay',
      effect: values((cfg) => cfg.trophies.standingOvation!, (v) => `Thanh tuyệt kỹ bắt đầu mỗi trận từ ${v.gaugeAtStart} trở lên.`),
    },
    quietStep: {
      name: 'Bước Chân Lặng',
      effect: values((cfg) => cfg.trophies.quietStep!, (v) => `Chạy trốn rẻ hơn ${percent(v.cheaperFlee!)}, làm tròn lên.`),
    },
    mirrorSoul: {
      name: 'Linh Hồn Gương',
      effect: 'Kỹ năng đầu tiên trong mỗi trận được dùng hai lần với giá một lần.',
    },
    endlessThread: {
      name: 'Sợi Chỉ Vô Tận',
      effect: values((cfg) => cfg.trophies.endlessThread!, (v, cfg) => `Bạn mang được ${cfg.slots.skills + v.moreSkills!} kỹ năng.`),
    },
  },
  curse: {
    crackedRibs: {
      name: 'Xương Sườn Rạn',
      effect: values((cfg) => cfg.curses.crackedRibs, (v) => `Giảm ${v.maxHp} HP tối đa.`),
    },
    numbHands: {
      name: 'Tay Tê Cứng',
      effect: 'Đỡ đòn tốt không cho MP. Đỡ hoàn hảo thì vẫn có.',
    },
    heavyLegs: {
      name: 'Chân Nặng Trĩu',
      effect: values((cfg) => cfg.curses.heavyLegs, (v) => `Chạy trốn tốn gấp ${v.fleeTimes} lần.`),
    },
    hungryShadow: {
      name: 'Bóng Đói',
      effect: values((cfg) => cfg.curses.hungryShadow, (v) => `Mất ${v.gold} vàng cho mỗi phòng mới bạn vào.`),
    },
  },
};
