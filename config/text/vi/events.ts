import type { Config, Effect, EventId } from '../../../src/engine/types.ts';
import { numbersOf, percent } from '../numbers.ts';
import type { Text } from '../index.ts';
import type { events as en } from '../en/events.ts';

/** A choice with its numbers. "all" are those of its effects, "needs" what it asks for. */
const choice = (event: EventId, index: number, text: (all: Record<string, number>, chance: number) => string) => (cfg: Config) => {
  const { effects, otherwise } = cfg.events[event]!.choices[index]!;
  const named = (effect: Effect) => ('amount' in effect && effect.do !== 'rule' ? { [effect.do]: Math.abs(effect.amount) } : numbersOf([effect]));
  return text(Object.assign({}, ...effects.map(named)), otherwise?.chance ?? 0);
};

/** Stories of events. The choices are in the order of config/events.ts, and say what they cost and give. */
export const events: typeof en = {
  event: {
    strangerAtTheDoor: {
      story: 'Một bóng người ướt sũng đứng ở cửa. “Cho tôi chút gì ấm áp,” nó nói. “Rồi tôi sẽ đi.”',
      choices: [
        'Cho một vật phẩm, nhận một bùa ngẫu nhiên',
        choice('strangerAtTheDoor', 1, (n) => `Cho ${n.gold} vàng, nhận ${n.energy} năng lượng và ${n.shard} mảnh ngẫu nhiên`),
        'Tấn công: đấu với một tinh anh để lấy chiến lợi phẩm thường lệ',
        'Từ chối',
      ] as Text[],
    },
    crackedMirror: {
      story: 'Bạn thấy chính mình trong gương. Người ấy đang cầm một thứ không phải của bạn.',
      choices: [
        'Chạm vào: sao chép một kỹ năng của bạn thành kỹ năng ngẫu nhiên thuộc nguyên tố khác',
        choice('crackedMirror', 1, (n) => `Đập vỡ: nhận ${n.gold} vàng và một lời nguyền ngẫu nhiên`),
        choice('crackedMirror', 2, (n) => `Bước qua gương, nhờ vũ khí Ánh Sáng hoặc Bóng Tối: học một đòn của trùm và hồi ${n.hp} HP`),
      ] as Text[],
    },
    sealedCoffin: {
      story: 'Sáp đỏ niêm chặt nắp quan tài. Có thứ gì đó bên trong gõ chậm rãi, như thể nó chẳng vội gì.',
      choices: [
        choice('sealedCoffin', 0, (_, chance) => `Mở ra: ${percent(1 - chance)} được một vũ khí, ${percent(chance)} phải đấu với quái vật trước`),
        'Đốt niêm phong, nhờ vũ khí hoặc kỹ năng Lửa: lấy vũ khí an toàn',
        'Để yên',
      ] as Text[],
    },
    woundedKnight: {
      story: 'Một hiệp sĩ ngồi tựa cổng, một tay ôm vết thương, một tay giữ kiếm. “Không ai được qua,” tiếng thì thầm vang lên. Người ấy không đứng dậy nổi.',
      choices: [
        choice('woundedKnight', 0, (n) => `Chia ${n.hp} HP của bạn, nhận một bùa ngẫu nhiên`),
        'Lấy thanh Kiếm, và một lời nguyền ngẫu nhiên',
        choice('woundedKnight', 2, (n) => `Cho một vật phẩm hồi máu, nhận một bùa ngẫu nhiên và ${n.energy} năng lượng`),
        'Đi tiếp',
      ] as Text[],
    },
    burningLibrary: {
      story: 'Lửa leo lên các kệ sách. Có lẽ bạn với kịp một cuốn.',
      choices: [
        'Cứu cuốn sách đỏ: một kỹ năng Lửa ngẫu nhiên',
        choice('burningLibrary', 1, (n) => `Cứu cuốn sách đen: một kỹ năng Bóng Tối ngẫu nhiên, và mất ${n.hp} HP`),
        'Dập lửa, nhờ vũ khí hoặc kỹ năng Băng: chọn một kỹ năng đã nâng cấp',
        choice('burningLibrary', 3, (n) => `Chạy: ${n.energy} năng lượng`),
      ] as Text[],
    },
  },
};
