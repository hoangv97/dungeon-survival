/** The game with a panel that changes numbers and runs, at ?playtest. For developers, so its texts are not translated. */
import { useEffect, useState } from 'preact/hooks';
import { checkConfig } from '../../../config/check.ts';
import { toText } from '../../../config/checks/tools.ts';
import { configFor } from '../../../config/index.ts';
import { listNumbers } from '../../../config/overrides.ts';
import type { Overrides } from '../../../config/overrides.ts';
import { TEXTS } from '../../../config/text/index.ts';
import { BOSSES, CHARMS, CURSES, DIFFICULTIES, ELEMENTS, HEROES, ITEMS, SKILLS, TRAITS, TROPHIES, WEAPON_STYLES } from '../../engine/ids.ts';
import type { Loot, Resource } from '../../engine/types.ts';
import { isObject, KEYS, read, write } from '../../store/storage.ts';
import type { SaveStorage } from '../../store/storage.ts';
import { createStore } from '../../store/store.ts';
import type { Store } from '../../store/types.ts';
import { App } from '../App.tsx';
import { fighterName } from '../describe.ts';
import { GameProvider, Paused, useGame } from '../game.tsx';
import { Button } from '../kit/index.tsx';
import { Dialog } from '../kit/Dialog.tsx';
import { callBoss, curse, give, jumpToAct, setResource, weakenEnemies } from './cheats.ts';
import type { Cheat } from './cheats.ts';
import './playtest.css';

const t = TEXTS.en;
const MOST = 40;
const RESOURCES: Resource[] = ['hp', 'mp', 'energy', 'gold', 'countdown', 'gauge'];

/** Only what is a path with a number, so a wrong text can be pasted safely. */
export const readChanges = (value: unknown): Overrides =>
  isObject(value) ? Object.fromEntries(Object.entries(value).filter((one): one is [string, number] => typeof one[1] === 'number' && Number.isFinite(one[1]))) : {};

export const playtestStore = (storage: SaveStorage): Store => createStore({ storage, changes: readChanges(read(storage, KEYS.changes)) });

export function Playtest({ store, storage }: { store: Store; storage: SaveStorage }) {
  const [open, setOpen] = useState(false);
  const [game, setGame] = useState(0);
  useEffect(() => store.subscribe(() => { write(storage, KEYS.changes, store.get().changes); }), [store]);
  return (
    <GameProvider store={store}>
      <Paused.Provider value={open}>
        <App key={game} playing={game > 0} />
        <button type="button" class="button playtest-open" onClick={() => setOpen(true)}>Playtest</button>
        {open && <Panel onClose={() => setOpen(false)} onPlay={(isNew) => { if (isNew || game === 0) setGame(game + 1); setOpen(false); }} />}
      </Paused.Provider>
    </GameProvider>
  );
}

function Pick<Value extends string>({ name, all, label, value, onChange }: { name: string; all: readonly Value[]; label?: (value: Value) => string; value: Value; onChange: (value: Value) => void }) {
  return (
    <label class="pick">{name}
      <select value={value} onChange={(event) => onChange(all[event.currentTarget.selectedIndex]!)}>{all.map((id) => <option key={id} value={id}>{label ? label(id) : id}</option>)}</select>
    </label>
  );
}

/** Chooses one of many things and gives it. */
function Giver<Value extends string>({ name, all, label, onGive }: { name: string; all: readonly Value[]; label: (value: Value) => string; onGive: (value: Value) => void }) {
  const [value, setValue] = useState(all[0]!);
  return <div class="giver"><Pick name={name} all={all} label={label} value={value} onChange={setValue} /><Button label={`Give ${name}`} onClick={() => onGive(value)}>Give</Button></div>;
}

function Panel({ onClose, onPlay }: { onClose: () => void; onPlay: (isNew: boolean) => void }) {
  const { store, state, cfg, changes } = useGame();
  const [note, setNote] = useState('');
  const [seed, setSeed] = useState(state?.seed ?? '');
  const [hero, setHero] = useState(state?.hero ?? HEROES[0]);
  const [difficulty, setDifficulty] = useState(state?.difficulty ?? 'normal');
  const [boss, setBoss] = useState(BOSSES[0] as (typeof BOSSES)[number]);
  const [style, setStyle] = useState(WEAPON_STYLES[0] as (typeof WEAPON_STYLES)[number]);
  const [element, setElement] = useState(ELEMENTS[0] as (typeof ELEMENTS)[number]);
  const [trait, setTrait] = useState(TRAITS[0] as (typeof TRAITS)[number]);
  const [search, setSearch] = useState('');
  const [text, setText] = useState('');

  const say = (what: string) => setNote(what);
  /** "back" shows the game, because something happens there. */
  const run = (result: Cheat, what: string, back = false) => {
    if (!result) return say('Not possible now. Most things work only on the map, and nothing can be owned twice.');
    store.put(result.state, result.events);
    say(what);
    if (back) onPlay(false);
  };
  /** The whole truth, not only what the player sees. */
  const now = () => store.get().state!;
  const giveLoot = (loot: Loot) => run(give(now(), cfg, loot), 'Given.');
  const change = (path: string, value: number | null) => {
    const { [path]: _, ...others } = changes;
    store.setChanges(value === null ? others : { ...others, [path]: value });
  };

  const base = Object.fromEntries(listNumbers(configFor(state?.difficulty ?? difficulty)));
  const found = Object.keys(base).filter((path) => (search ? path.toLowerCase().includes(search.toLowerCase()) : path in changes));
  const problems = checkConfig(cfg).map(toText);
  const exported = JSON.stringify(changes, null, 2);
  return (
    <Dialog title="Playtest" wide onClose={onClose}>
      <p role="status" class="note">{note || 'This game is saved apart from the real one.'}</p>
      <div class="playtest">
        <section>
          <h3>New run</h3>
          <label class="pick">Seed <input type="text" value={seed} placeholder="any text" onInput={(event) => setSeed(event.currentTarget.value)} /></label>
          <Pick name="Hero" all={HEROES} label={(id) => t.gear.hero[id].name} value={hero} onChange={setHero} />
          <Pick name="Difficulty" all={DIFFICULTIES} value={difficulty} onChange={setDifficulty} />
          <Button main onClick={() => { store.send({ type: 'startRun', seed: seed.trim() || String(Date.now()), hero, difficulty, defence: store.get().settings.defence, learned: [] }); onPlay(true); }}>Start</Button>
        </section>
        {state && state.phase !== 'won' && state.phase !== 'lost' && (
          <>
            <section>
              <h3>Jump</h3>
              <p class="note">Now: act {state.act}, seed “{state.seed}”</p>
              <div class="row">{[1, 2, 3].map((act) => <Button key={act} onClick={() => run(jumpToAct(now(), cfg, act), `Act ${act}.`, true)}>Act {act}</Button>)}</div>
              <Pick name="Boss" all={BOSSES} label={(id) => fighterName(t, id)} value={boss} onChange={setBoss} />
              <Button onClick={() => run(callBoss(now(), cfg, boss), '', true)}>Fight this boss now</Button>
              {state.fight && <Button onClick={() => run(weakenEnemies(now(), cfg), 'Every enemy has 1 HP.')}>Enemies to 1 HP</Button>}
            </section>
            <section>
              <h3>Resources</h3>
              {RESOURCES.map((what) => <label key={what} class="pick">{what} <input type="number" min="0" value={state[what]} onChange={(event) => run(setResource(now(), cfg, what, Number(event.currentTarget.value)), `${what} changed.`)} /></label>)}
            </section>
            <section>
              <h3>Give</h3>
              <Giver name="skill" all={SKILLS} label={(id) => t.gear.skill[id].name} onGive={(id) => giveLoot({ kind: 'skill', skill: { id, upgraded: false } })} />
              <Giver name="charm" all={CHARMS} label={(id) => t.gear.charm[id].name} onGive={(id) => giveLoot({ kind: 'charm', charm: { id, worn: false, wins: 0, mastered: false, better: false, ...(id === 'wardingSigil' && { element }) } })} />
              <Giver name="item" all={ITEMS} label={(id) => t.gear.item[id].name} onGive={(item) => giveLoot({ kind: 'item', item })} />
              <Giver name="trophy" all={TROPHIES} label={(id) => t.gear.trophy[id].name} onGive={(trophy) => giveLoot({ kind: 'trophy', trophy })} />
              <Giver name="curse" all={CURSES} label={(id) => t.gear.curse[id].name} onGive={(id) => run(curse(now(), cfg, id), 'Cursed.')} />
              <Giver name="shard" all={ELEMENTS} label={(id) => t.common.element[id]} onGive={(one) => giveLoot({ kind: 'shard', element: one })} />
              <h4>Weapon</h4>
              <Pick name="Style" all={WEAPON_STYLES} value={style} onChange={setStyle} />
              <Pick name="Element" all={ELEMENTS} value={element} onChange={setElement} />
              <Pick name="Trait" all={TRAITS} value={trait} onChange={setTrait} />
              <Button onClick={() => giveLoot({ kind: 'weapon', weapon: { style, element, rank: state.act, trait } })}>Give weapon, rank {state.act}</Button>
            </section>
          </>
        )}
        <section class="numbers">
          <h3>Numbers</h3>
          <p class="note">The first word is the file in config. They count from now on. HP of enemies in a fight that already began stays.</p>
          <label class="pick">Find <input type="search" value={search} placeholder="energy, frostMatriarch, timing…" onInput={(event) => setSearch(event.currentTarget.value)} /></label>
          {problems.length > 0 && <ul class="warn">{problems.map((problem) => <li key={problem}>{problem}</li>)}</ul>}
          {found.length === 0 && <p>{search ? 'Nothing has this name.' : 'Nothing is changed yet.'}</p>}
          {found.slice(0, MOST).map((path) => (
            <div key={path} class="number">
              <label>{path} <input type="number" step="any" value={changes[path] ?? base[path]} onChange={(event) => { const { value } = event.currentTarget; change(path, value === '' || Number(value) === base[path] ? null : Number(value)); }} /></label>
              {path in changes && <Button label={`Back to ${base[path]}: ${path}`} onClick={() => change(path, null)}>was {base[path]}</Button>}
            </div>
          ))}
          {found.length > MOST && <p class="note">And {found.length - MOST} more. Type more to find them.</p>}
        </section>
        <section>
          <h3>Changes</h3>
          <textarea readOnly rows={6} aria-label="All changes" value={exported} />
          <Button onClick={() => { void navigator.clipboard?.writeText(exported).then(() => say('Copied.'), () => say('The browser did not allow it. Copy the text yourself.')); }}>Copy</Button>
          <label>Paste changes <textarea rows={3} value={text} onInput={(event) => setText(event.currentTarget.value)} /></label>
          <Button onClick={() => { try { store.setChanges(readChanges(JSON.parse(text))); say('Changes used.'); } catch { say('This is not a list of changes.'); } }}>Use these</Button>
          <Button onClick={() => { store.setChanges({}); say('All numbers are as in the files.'); }}>Undo all</Button>
        </section>
      </div>
    </Dialog>
  );
}
