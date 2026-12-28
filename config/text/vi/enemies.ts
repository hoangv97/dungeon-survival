import type { enemies as en } from '../en/enemies.ts';

/** Monsters, elites and minibosses. */
export const enemies: typeof en = {
  enemy: {
    slowHusk: {
      name: 'Xác Khô Chậm Chạp',
      effect: 'Một đòn chậm và nặng.',
    },
    nightHound: {
      name: 'Chó Săn Đêm',
      effect: 'Nhanh. Cắn hai lần.',
    },
    candleThief: {
      name: 'Kẻ Trộm Nến',
      effect: 'Đòn đánh trúng sẽ trộm vàng. Thắng để lấy lại.',
    },
    chapelRat: {
      name: 'Chuột Nhà Nguyện',
      effect: 'Yếu, nhưng không bao giờ đi một mình.',
    },
    glassLeech: {
      name: 'Đỉa Thủy Tinh',
      effect: 'Hồi máu bằng sát thương nó gây ra.',
    },
    choirShade: {
      name: 'Bóng Ma Ca Đoàn',
      effect: 'Khiến các kẻ địch khác đánh mạnh hơn.',
    },
    boneArcher: {
      name: 'Cung Thủ Xương',
      effect: 'Ba mũi tên nhanh. Lộ điểm yếu sau khi ngắm bắn.',
    },
    shieldPenitent: {
      name: 'Kẻ Sám Hối Mang Khiên',
      effect: 'Bắt đầu sau hai lớp khiên.',
    },
    bellGolem: {
      name: 'Người Đá Chuông',
      effect: 'Mỗi lượt thứ ba, tiếng chuông làm chuỗi đòn dài hơn.',
    },
    twinSeamstress: {
      name: 'Thợ May Song Sinh',
      effect: 'Luân phiên giữa kim và kéo.',
    },
    mirrorAcolyte: {
      name: 'Tín Đồ Gương',
      effect: 'Lấy nguyên tố của kỹ năng bạn vừa dùng.',
    },
    paleHuntsman: {
      name: 'Thợ Săn Nhợt Nhạt',
      effect: 'Đòn đánh trúng làm đòn kế tiếp mạnh hơn.',
    },
    gatekeeper: {
      name: 'Kẻ Gác Cổng',
      effect: 'Mọc lại khiên.',
    },
    drownedChoir: {
      name: 'Ca Đoàn Chết Đuối',
      effect: 'Mỗi đòn Quét bạn không đỡ được làm nó mạnh hơn.',
    },
    ashenTwins: {
      name: 'Cặp Song Sinh Tro Tàn',
      effect: 'Hạ cả hai gần như cùng lúc, nếu không kẻ ngã trước sẽ trở lại.',
    },
  },
};
