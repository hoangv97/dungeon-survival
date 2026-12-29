import type { Config } from '../../../src/engine/types.ts';
import { percent } from '../numbers.ts';
import type { hints as en } from '../en/hints.ts';

/** First-time hints, shown one at a time. */
export const hints: typeof en = {
  title: 'Gợi ý',
  close: 'Đã hiểu',
  hint: {
    firstDoor: ({ map }: Config) => `Bấm vào cánh cửa phát sáng để xem ${map.cards} lá bài. Chọn căn phòng sau cửa, xây nó, rồi bước vào.`,
    energy: ({ run }: Config) => `Bấm vào phòng bất kỳ mà bạn đi tới được. Mỗi phòng trên đường tốn ${run.energy.enter} năng lượng, kể cả khi quay lại. Hết năng lượng, trùm sẽ đến ngay.`,
    countdown: () => 'Mỗi phòng mới làm trùm đến gần hơn. Con số cạnh hình của trùm cho biết còn bao nhiêu phòng.',
    fog: () => 'Phía trước có Sương mù. Lá bài chỉ cho biết loại phòng, và kẻ địch ẩn mình cho đến khi bạn vào.',
    nest: () => 'Gần đây có một ổ quái. Kẻ địch ở đầy các phòng, nhưng dọn sạch tất cả sẽ được thưởng thêm.',
    firstFight: () => 'Lượt của bạn. Bắn và dùng vật phẩm không kết thúc lượt. Tấn công và kỹ năng thì có. Đòn đánh thường cho MP để dùng kỹ năng.',
    dodge: () => 'Kẻ địch tấn công. Một vòng khép dần vào hình tròn cạnh bạn. Bấm nút đang sáng: xanh là né, vàng là đỡ. Đòn chỉ bắt đầu khi bạn đóng gợi ý này.',
    parry: ({ combat: { parry } }: Config) => `Hãy thử Đỡ: phải bấm chuẩn hơn, nhưng được ${parry.mp} MP và gây choáng. Đỡ hết cả chuỗi đòn để phản công.`,
    focus: () => 'Kẻ địch tấn công. Chọn cách đáp lại từng đòn. Cách mạnh hơn tốn Tập trung, hãy để dành cho đòn nguy hiểm nhất.',
    elements: ({ elements }: Config) => `Mỗi nguyên tố khắc một nguyên tố khác và gây thêm ${percent(elements.strong - 1)} sát thương lên nó. Con số trên nút đã tính điều này.`,
    effect: ({ elements }: Config) => `Đòn của bạn để lại một tầng nguyên tố. Đủ ${elements.maxStacks} tầng, hiệu ứng đầy đủ sẽ xảy ra, như làm kẻ địch đóng băng.`,
    reaction: () => 'Kẻ địch này đang mang một nguyên tố. Đánh nó bằng một nguyên tố khác phù hợp để gây phản ứng và dùng hết nó.',
    stagger: ({ combat: { staggered } }: Config) => `Thanh choáng đã đầy một nửa. Khi đầy, kẻ địch mất một lượt và nhận thêm ${percent(staggered.damage)} sát thương.`,
    boss: () => 'Không thể bỏ chạy khỏi trùm. Khi còn nửa HP, nó có đòn mới. Thắng trận, HP và MP của bạn đầy trở lại.',
  },
};
