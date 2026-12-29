import type { rooms as en } from '../en/rooms.ts';

/** Rooms and their types. Cards must not give away amounts. */
export const rooms: typeof en = {
  type: {
    path: 'Lối đi',
    threat: 'Hiểm họa',
    haven: 'Nơi trú',
    arsenal: 'Kho binh khí',
    market: 'Chợ',
    fate: 'Số phận',
    rite: 'Nghi lễ',
    omen: 'Điềm báo',
  },
  room: {
    threshold: {
      name: 'Ngưỡng Cửa',
      effect: 'Nơi chuyến đi của bạn bắt đầu.',
    },
    bossRoom: {
      name: 'Phòng Trùm',
      effect: 'Trùm đang chờ ở đây.',
    },
    nave: {
      name: 'Gian Giữa',
      effect: 'Chỉ dẫn lối đi tiếp.',
    },
    brokenStair: {
      name: 'Cầu Thang Gãy',
      effect: 'Lối tắt trả lại năng lượng.',
    },
    monsterRoom: {
      name: 'Phòng Quái Vật',
      effect: 'Quái vật chờ ở đây.',
    },
    swarmRoom: {
      name: 'Phòng Bầy Đàn',
      effect: 'Nhiều quái vật yếu.',
    },
    eliteRoom: {
      name: 'Phòng Tinh Anh',
      effect: 'Kẻ địch nguy hiểm, chiến lợi phẩm tốt hơn.',
    },
    minibossSanctum: {
      name: 'Thánh Điện Tiểu Trùm',
      effect: 'Kẻ địch mạnh. Không thể chạy trốn.',
    },
    emberRest: {
      name: 'Bếp Tàn',
      effect: 'Hồi máu, hoặc nâng cấp một kỹ năng.',
    },
    manaSpring: {
      name: 'Suối Mana',
      effect: 'Cho MP.',
    },
    quietChapel: {
      name: 'Nhà Nguyện Tĩnh Lặng',
      effect: 'Xóa một lời nguyền.',
    },
    armory: {
      name: 'Kho Vũ Khí',
      effect: 'Chọn một vũ khí.',
    },
    skillShrine: {
      name: 'Miếu Kỹ Năng',
      effect: 'Chọn một kỹ năng.',
    },
    charmReliquary: {
      name: 'Hòm Bùa',
      effect: 'Chọn một lá bùa.',
    },
    elementForge: {
      name: 'Lò Rèn Nguyên Tố',
      effect: 'Một mảnh nguyên tố đổi nguyên tố của vũ khí.',
    },
    nightPeddler: {
      name: 'Người Bán Rong Đêm',
      effect: 'Cửa hàng dùng vàng.',
    },
    bloodBroker: {
      name: 'Kẻ Môi Giới Máu',
      effect: 'Cửa hàng trả bằng HP.',
    },
    gambler: {
      name: 'Con Bạc',
      effect: 'Đặt cược vàng để nhân đôi.',
    },
    strangerAtTheDoor: {
      name: 'Kẻ Lạ Trước Cửa',
      effect: 'Có người xin vào.',
    },
    crackedMirror: {
      name: 'Gương Nứt',
      effect: 'Nó cho thấy một bạn khác.',
    },
    sealedCoffin: {
      name: 'Quan Tài Niêm Phong',
      effect: 'Có thứ gì đó gõ bên trong.',
    },
    woundedKnight: {
      name: 'Hiệp Sĩ Bị Thương',
      effect: 'Một người gác không đứng nổi.',
    },
    burningLibrary: {
      name: 'Thư Viện Cháy',
      effect: 'Chỉ kịp cứu một thứ.',
    },
    altarOfHaste: {
      name: 'Bàn Thờ Vội Vã',
      effect: 'Trùm đến sớm hơn, đổi lấy một lá bùa mạnh.',
    },
    hourglassRoom: {
      name: 'Phòng Đồng Hồ Cát',
      effect: 'Trùm đến muộn hơn.',
    },
    cursedThrone: {
      name: 'Ngai Vàng Nguyền Rủa',
      effect: 'Một vũ khí mạnh và một lời nguyền.',
    },
    watchersEye: {
      name: 'Mắt Kẻ Canh',
      effect: 'Cho thấy cách trùm tấn công.',
    },
    boneOracle: {
      name: 'Nhà Tiên Tri Xương',
      effect: 'Cho thấy ai ẩn trong các ổ gần đây.',
    },
  },
};
