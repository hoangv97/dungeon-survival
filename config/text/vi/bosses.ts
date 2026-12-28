import type { Config } from '../../../src/engine/types.ts';
import type { bosses as en } from '../en/bosses.ts';

/** Bosses. */
export const bosses: typeof en = {
  boss: {
    furnaceKing: {
      name: 'Vua Lò Nung',
      effect: (cfg: Config) => `Nhiệt tăng mỗi vòng. Khi đạt ${cfg.bosses.furnaceKing?.values.full}, hắn tung ra một chuỗi đòn dài. Đỡ trọn một chuỗi đòn để làm hắn nguội đi.`,
    },
    frostMatriarch: {
      name: 'Mẫu Hậu Băng Giá',
      effect: 'Mỗi lượt đóng băng một kỹ năng của bạn. Một lần đỡ đòn làm tan tất cả.',
    },
    stormCantor: {
      name: 'Lãnh Xướng Bão Tố',
      effect: 'Mỗi chuỗi đòn nhanh hơn chuỗi trước. Làm choáng để bắt đầu lại.',
    },
    motherBlight: {
      name: 'Mẹ Dịch Bệnh',
      effect: (cfg: Config) => `Mỗi đòn trúng bạn thêm một độc: ${cfg.bosses.motherBlight?.values.damagePerPoison} sát thương khi bắt đầu lượt của bạn. Né hoặc đỡ hoàn hảo sẽ xóa một độc.`,
    },
    unwritten: {
      name: 'Kẻ Chưa Được Viết',
      effect: 'Giấu thứ tự lượt, và tráo giá MP các kỹ năng của bạn mỗi vòng.',
    },
    blindSeraph: {
      name: 'Thiên Sứ Mù',
      effect: (cfg: Config) => `Có ${cfg.bosses.blindSeraph?.values.halos} vầng hào quang làm yếu đòn của bạn. Chỉ bắn chính xác mới phá được. Chúng mọc lại sau mỗi ${cfg.bosses.blindSeraph?.values.everyRounds} vòng.`,
    },
    hollowSun: {
      name: 'Mặt Trời Rỗng',
      effect: 'Mỗi chuỗi đòn thứ ba mờ dần ngay trước khi đánh trúng. Hãy lắng nghe.',
    },
  },
};
