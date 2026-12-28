import { useState } from 'preact/hooks';
import { actIsOver } from '../../engine/run/settle.ts';
import { useGame, useText } from '../game.tsx';
import { Button } from '../kit/index.tsx';
import { Compendium } from './Compendium.tsx';
import { HowToPlay } from './HowToPlay.tsx';
import { NewRun } from './NewRun.tsx';
import { Settings } from './Settings.tsx';
import { TitlePicture } from './TitlePicture.tsx';
import './screens.css';

type Page = 'newRun' | 'compendium' | 'howToPlay' | 'settings';

export function StartScreen({ onPlay, first = null }: { onPlay: () => void; first?: Page | null }) {
  const { state } = useGame();
  const { common, screens, gear } = useText();
  const [page, setPage] = useState<Page | null>(first);
  const back = () => setPage(null);
  const saved = state && state.phase !== 'won' && state.phase !== 'lost' ? state : null;
  if (page === 'newRun') return <NewRun replaces={!!saved} onBack={back} onStart={onPlay} />;
  return (
    <main class="start title-screen">
      <TitlePicture />
      <h1>{common.gameName}</h1>
      {saved && <Button main onClick={onPlay}>{screens.continue}<small>{screens.continueNote(gear.hero[saved.hero].name, saved.act + (actIsOver(saved) ? 1 : 0))}</small></Button>}
      <Button main={!saved} onClick={() => setPage('newRun')}>{screens.newRun}</Button>
      <Button onClick={() => setPage('compendium')}>{screens.compendium}</Button>
      <Button onClick={() => setPage('howToPlay')}>{screens.howToPlay}</Button>
      <Button onClick={() => setPage('settings')}>{screens.settings}</Button>
      {page === 'compendium' && <Compendium onClose={back} />}
      {page === 'howToPlay' && <HowToPlay onClose={back} />}
      {page === 'settings' && <Settings onClose={back} />}
    </main>
  );
}
