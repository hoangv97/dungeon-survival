/** The picture of the start screen: the heroes before the countdown, half of it already dark. In every art style. */
import { config } from '../../../config/index.ts';
import { HEROES } from '../../engine/ids.ts';
import { Drawing } from '../drawings/index.tsx';
import { useStyle } from '../styles/index.tsx';

/** Two rows: the second stands further back, between the shoulders of the first. */
const FRONT = [{ size: 92, x: 2, y: 58 }, { size: 104, x: 58, y: 50 }, { size: 104, x: 118, y: 50 }, { size: 92, x: 186, y: 58 }];
const BACK = [{ size: 78, x: -4, y: 8 }, { size: 86, x: 62, y: -2 }, { size: 86, x: 132, y: -2 }, { size: 78, x: 206, y: 8 }];
const PLACES = [...FRONT, ...BACK];
/** What is drawn last is in front. */
const FROM_BACK = [...HEROES.keys()].reverse();

export function TitlePicture() {
  const { Countdown } = useStyle();
  const [total] = config.run.countdown;
  return (
    <div class="title-picture" aria-hidden="true">
      <Countdown left={Math.ceil(total * 0.6)} total={total} size={230} />
      <svg viewBox="0 0 280 154">
        {FROM_BACK.map((i) => <Drawing key={i} id={HEROES[i]!} {...PLACES[i]!} tint={`var(--${config.heroes[HEROES[i]!].weapon.element})`} />)}
      </svg>
    </div>
  );
}
