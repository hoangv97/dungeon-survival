/** The picture of the start screen: the 4 heroes before the countdown, half of it already dark. In every art style. */
import { config } from '../../../config/index.ts';
import { HEROES } from '../../engine/ids.ts';
import { Drawing } from '../drawings/index.tsx';
import { useStyle } from '../styles/index.tsx';

/** Outer ones stand further back. */
const PLACES = [{ size: 92, x: 2, y: 12 }, { size: 104, x: 58, y: 4 }, { size: 104, x: 118, y: 4 }, { size: 92, x: 186, y: 12 }];

export function TitlePicture() {
  const { Countdown } = useStyle();
  const [total] = config.run.countdown;
  return (
    <div class="title-picture" aria-hidden="true">
      <Countdown left={Math.ceil(total * 0.6)} total={total} size={230} />
      <svg viewBox="0 0 280 108">
        {HEROES.map((id, i) => <Drawing key={id} id={id} {...PLACES[i]!} tint={`var(--${config.heroes[id].weapon.element})`} />)}
      </svg>
    </div>
  );
}
