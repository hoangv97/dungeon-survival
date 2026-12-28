import { useState } from 'preact/hooks';
import { LANGUAGE_NAME } from '../../../config/text/index.ts';
import type { Language } from '../../../config/text/index.ts';
import { DEFENCE_MODES } from '../../engine/ids.ts';
import type { Settings as All } from '../../store/types.ts';
import { TimingCheck } from '../combat/TimingCheck.tsx';
import { useGame, useText } from '../game.tsx';
import { Button } from '../kit/index.tsx';
import { Ask, Dialog } from '../kit/Dialog.tsx';

function Choice<Value extends string>({ name, value, options, onChange }: { name: string; value: Value; options: readonly (readonly [Value, string])[]; onChange: (value: Value) => void }) {
  return (
    <fieldset class="choice">
      <legend>{name}</legend>
      {options.map(([id, text]) => <label key={id} class={value === id ? 'on' : undefined}><input type="radio" name={name} checked={value === id} onChange={() => onChange(id)} />{text}</label>)}
    </fieldset>
  );
}

/** "onDeleted" is for a run that is open right now. */
export function Settings({ onClose, onDeleted }: { onClose: () => void; onDeleted?: () => void }) {
  const t = useText();
  const { settings, state, store, cfg } = useGame();
  const [asking, setAsking] = useState(false);
  const { screens } = t;
  const change = (changes: Partial<All>) => store.changeSettings(changes);
  const sayDefence = settings.defence === 'wide' ? screens.defenceNote.wide(cfg.timing.wideTimes) : screens.defenceNote[settings.defence];
  const volume = (name: 'effectsVolume' | 'musicVolume') => (
    <label class="volume">{screens[name]} <input type="range" min="0" max="1" step="0.05" value={settings[name]} disabled={!settings.sound} onInput={(event) => change({ [name]: Number(event.currentTarget.value) })} /></label>
  );
  const check = (name: 'lessMotion' | 'largeText' | 'hints', note?: string) => (
    <label class="check"><input type="checkbox" checked={settings[name]} onChange={(event) => change({ [name]: event.currentTarget.checked, ...(name === 'hints' && event.currentTarget.checked && { hintsSeen: [] }) })} /> <span>{screens[name]}{note && <small class="note">{note}</small>}</span></label>
  );
  return (
    <Dialog title={screens.settings} onClose={onClose}>
      <div class="settings">
        <Choice
          name={screens.language} value={settings.language} onChange={(language) => change({ language })}
          options={[['device', screens.device], ...Object.entries(LANGUAGE_NAME).map(([id, name]) => [id as Language, name] as const)]}
        />
        <Choice name={screens.defence} value={settings.defence} onChange={(defence) => change({ defence })} options={DEFENCE_MODES.map((mode) => [mode, t.common.defence[mode]] as const)} />
        <p class="note">{sayDefence}{state?.phase === 'fight' && ` ${screens.defenceLater}`}</p>
        <TimingCheck />
        <Choice name={screens.sound} value={settings.sound ? 'on' : 'off'} onChange={(value) => change({ sound: value === 'on' })} options={[['on', screens.on], ['off', screens.off]]} />
        {volume('effectsVolume')}
        {volume('musicVolume')}
        <fieldset><legend>{screens.display}</legend>{check('lessMotion', screens.lessMotionNote)}{check('largeText')}{check('hints', screens.hintsNote)}</fieldset>
        <h3>{screens.save}</h3>
        <Button reason={state ? null : screens.noSave} onClick={() => setAsking(true)}>{screens.deleteSave}</Button>
      </div>
      {asking && <Ask title={screens.deleteTitle} note={screens.deleteNote} yes={screens.delete} onNo={() => setAsking(false)} onYes={() => { setAsking(false); store.deleteRun(); onDeleted?.(); }} />}
    </Dialog>
  );
}
