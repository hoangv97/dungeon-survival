import { useState } from 'preact/hooks';
import { ELEMENTS, HIT_KINDS } from '../../engine/ids.ts';
import { matchOf } from '../describe.ts';
import { Drawing } from '../drawings/index.tsx';
import type { DrawingId } from '../drawings/index.tsx';
import { useGame, useText } from '../game.tsx';
import { Dialog } from '../kit/Dialog.tsx';
import { Tabs } from '../kit/Tabs.tsx';
import { ElementSign, HitShape } from '../kit/Things.tsx';

/** One picture for each line of the texts. */
const PICTURES = {
  run: ['threshold', 'furnaceKing', 'duelist'],
  map: ['skillShrine', 'tile-gold', 'pilgrimsShoes'],
  fight: ['blade', 'bellShard', 'element-fire'],
  defence: ['featherPin', 'fencersRing', 'slowClock'],
} satisfies Record<string, DrawingId[]>;
type Page = keyof typeof PICTURES | 'elements' | 'controls';

function Lines({ page }: { page: keyof typeof PICTURES }) {
  const { screens } = useText();
  const { cfg } = useGame();
  return (
    <ul class="help-lines">
      {screens.help[page].lines.map((line, i) => <li key={i}><Drawing id={PICTURES[page][i]!} size={56} tint="var(--accent)" /><span>{line(cfg)}</span></li>)}
    </ul>
  );
}

function HitKinds() {
  const { combat, common } = useText();
  return <ul class="kinds">{HIT_KINDS.map((kind) => <li key={kind}><HitShape kind={kind} /> <strong>{common.hitKind[kind]}</strong> <span>{combat.kinds[kind]}</span></li>)}</ul>;
}

function Elements() {
  const { screens } = useText();
  const { cfg } = useGame();
  return (
    <>
    <table>
      <thead><tr><th scope="col">{screens.tableEnemy}</th><th scope="col">{screens.tableBring}</th><th scope="col">{screens.tableAvoid}</th></tr></thead>
      <tbody>
        {ELEMENTS.map((element) => {
          const { bring, avoid } = matchOf(cfg, element);
          return <tr key={element}><td><ElementSign element={element} /></td><td><ElementSign element={bring} /></td><td>{avoid ? <ElementSign element={avoid} /> : '—'}</td></tr>;
        })}
      </tbody>
    </table>
    <ul class="help-effects">{ELEMENTS.map((element) => <li key={element}><ElementSign element={element} name={false} size={26} /><span>{screens.mark[element](cfg)}</span></li>)}</ul>
    </>
  );
}

function Controls() {
  const { combat, screens } = useText();
  const controls: [string, string, string][] = [
    [combat.dodge, combat.dodgeKeys, screens.buttonLeft], [combat.parry, combat.parryKeys, screens.buttonRight],
    [screens.controlMenu, screens.controlMenuKeys, screens.controlMenuTouch], [screens.controlTarget, screens.controlTargetKeys, screens.controlTargetTouch],
    [screens.controlMap, screens.controlMapKeys, screens.controlMapTouch], [screens.controlDrag, screens.controlDragKeys, screens.controlDragTouch], [screens.controlZoom, screens.controlZoomKeys, screens.controlZoomTouch],
  ];
  return (
    <table>
      <thead><tr><td /><th scope="col">{screens.controlRows.keyboard}</th><th scope="col">{screens.controlRows.touch}</th></tr></thead>
      <tbody>{controls.map(([what, keys, touch]) => <tr key={what}><th scope="row">{what}</th><td>{keys}</td><td>{touch}</td></tr>)}</tbody>
    </table>
  );
}

export function HowToPlay({ onClose }: { onClose: () => void }) {
  const { screens } = useText();
  const [page, setPage] = useState<Page>('run');
  const { run, map, fight, defence } = screens.help;
  const tabs: { id: Page; name: string }[] = [
    { id: 'run', name: run.title }, { id: 'map', name: map.title }, { id: 'fight', name: fight.title }, { id: 'defence', name: defence.title },
    { id: 'elements', name: screens.elementTable }, { id: 'controls', name: screens.controls },
  ];
  return (
    <Dialog title={screens.howToPlay} onClose={onClose} wide>
      <div class="help">
        <Tabs tabs={tabs} open={page} onOpen={setPage}>
          {page === 'elements' ? <Elements /> : page === 'controls' ? <Controls /> : <Lines page={page} />}
          {page === 'defence' && <HitKinds />}
        </Tabs>
      </div>
    </Dialog>
  );
}
