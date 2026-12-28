import { useState } from 'preact/hooks';
import { useText } from '../game.tsx';
import { Button } from '../kit/index.tsx';
import { Dialog } from '../kit/Dialog.tsx';
import { Compendium } from './Compendium.tsx';
import { HowToPlay } from './HowToPlay.tsx';
import { Settings } from './Settings.tsx';
import './screens.css';

/** The menu during a run. Fights wait while it is open. */
export function RunMenu({ onClose, onLeave }: { onClose: () => void; onLeave: () => void }) {
  const { common, screens } = useText();
  const [page, setPage] = useState<'settings' | 'compendium' | 'howToPlay' | null>(null);
  const back = () => setPage(null);
  return (
    <Dialog title={common.menu} onClose={onClose}>
      <div class="menu">
        <Button main onClick={onClose}>{screens.continue}</Button>
        <Button onClick={() => setPage('settings')}>{screens.settings}</Button>
        <Button onClick={() => setPage('compendium')}>{screens.compendium}</Button>
        <Button onClick={() => setPage('howToPlay')}>{screens.howToPlay}</Button>
        <Button onClick={onLeave}>{screens.toStart}<small>{screens.toStartNote}</small></Button>
      </div>
      {page === 'settings' && <Settings onClose={back} onDeleted={onLeave} />}
      {page === 'compendium' && <Compendium onClose={back} />}
      {page === 'howToPlay' && <HowToPlay onClose={back} />}
    </Dialog>
  );
}
