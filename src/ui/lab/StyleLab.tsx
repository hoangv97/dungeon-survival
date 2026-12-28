/** The style lab at ?lab: the same things in each art style still in the choice (?lab=all: in every one). For developers, so its texts are not translated. */
import { useEffect, useState } from 'preact/hooks';
import { config } from '../../../config/index.ts';
import { finalists } from '../../../config/theme.ts';
import { TEXTS } from '../../../config/text/index.ts';
import { ELEMENTS, HIT_KINDS } from '../../engine/ids.ts';
import type { BossId, TimingResult } from '../../engine/types.ts';
import { DRAWINGS } from '../drawings/Picture.tsx';
import { Drawing } from '../drawings/index.tsx';
import type { DrawingId } from '../drawings/index.tsx';
import { Button, Card, Counter, Panel } from '../kit/index.tsx';
import { MapWindow } from '../map/MapPicture.tsx';
import { chosenStyle, STYLES, StyleProvider, useStyle } from '../styles/index.tsx';
import { STYLE_IDS } from '../styles/types.ts';
import type { StyleId } from '../styles/types.ts';
import { BOX, ENEMIES, HEROES, MAP } from './samples.ts';
import './lab.css';

const IDS: StyleId[] = new URLSearchParams(location.search).get('lab') === 'all' ? STYLE_IDS.filter((id) => id !== 'plain') : finalists;
const TOTAL = config.run.countdown[0];
const BOSSES: BossId[] = ['frostMatriarch', 'furnaceKing'];
const RESULTS: TimingResult[] = ['perfect', 'good', 'miss'];
interface Shown { hp: number; left: number; all: boolean }

function Fighters({ title, list }: { title: string; list: typeof HEROES }) {
  return (
    <section>
      <h2>{title}</h2>
      <div class="cards lab-fighters">
        {list.map(({ id, name, element, note }) => (
          <Card
            key={id} picture={<Drawing id={id} size={110} tint={`var(--${element})`} />} name={name} onClick={() => {}}
            note={<><Drawing id={`element-${element}`} size={20} tint={`var(--${element})`} /> {note}</>}
          />
        ))}
      </div>
    </section>
  );
}

function Fight() {
  const { HitEffect, hits } = useStyle();
  const [played, setPlayed] = useState(0);
  return (
    <>
      <Fighters title="Heroes: you choose 1" list={HEROES} />
      <Fighters title="Enemies" list={ENEMIES} />
      <div class="lab-hits" key={played}>
        {HIT_KINDS.map((kind, i) => (
          <figure key={kind}>
            <HitEffect kind={kind} result={RESULTS[i]!} />
            <figcaption><i class={`lab-hit ${hits[kind].shape}`} style={{ background: hits[kind].color }} /> {TEXTS.en.common.hitKind[kind]}, {RESULTS[i]}</figcaption>
          </figure>
        ))}
        <Button onClick={() => setPlayed(played + 1)}>Play again</Button>
      </div>
    </>
  );
}

function Boss({ hp }: { hp: number }) {
  const { BossPicture } = useStyle();
  const { boss } = TEXTS.en.bosses;
  return (
    <div class="lab-bosses">
      {BOSSES.map((id) => {
        const { element } = config.bosses[id]!;
        return <figure key={id}><BossPicture boss={id} share={hp / 100} size={340} tint={`var(--${element})`} /><figcaption>{boss[id as keyof typeof boss].name}</figcaption></figure>;
      })}
    </div>
  );
}

function Sample({ hp, left, all }: Shown) {
  const { Countdown, name } = useStyle();
  return (
    <main class="lab-sample">
      <h1>Until It Comes <small>Cho đến khi nó tới</small></h1>
      <p class="note">{name}</p>
      <div class="counters">
        <Counter name="HP" value={41} max={60} color="hp" /><Counter name="MP" value={6} max={10} color="mp" />
        <Counter name="Energy" value={13} max={20} color="energy" /><Counter name="Gold" value={26} color="gold" /><Counter name="Rooms until the boss" value={left} />
      </div>
      <MapWindow map={MAP} hero="duelist" box={BOX} label="Sample map" />
      <div class="lab-row"><Countdown left={left} total={TOTAL} size={150} />
        <Panel title="Đền Lửa Tàn · Ember Rest">
          <p>The fire is almost out. Someone left wood for one more night. <span class="note">Bạn có thể nghỉ, hoặc rèn lại một kỹ năng.</span></p>
          <div class="row"><Button main onClick={() => {}}>Heal 25 HP</Button><Button onClick={() => {}}>Upgrade a skill</Button><Button reason="Not enough gold" onClick={() => {}}>Buy</Button></div>
        </Panel>
      </div>
      <Fight />
      <Boss hp={hp} />
      <div class="lab-elements">{ELEMENTS.map((element) => <span key={element} style={{ color: `var(--${element})` }}><Drawing id={`element-${element}`} size={44} tint={`var(--${element})`} />{TEXTS.en.common.element[element]}</span>)}</div>
      {all && <div class="lab-all">{(Object.keys(DRAWINGS) as DrawingId[]).map((id) => <figure key={id}><Drawing id={id} size={64} /><figcaption>{id}</figcaption></figure>)}</div>}
    </main>
  );
}

function Pick({ label, value, onChange, none }: { label: string; value: StyleId | null; onChange: (id: StyleId | null) => void; none?: true }) {
  return (
    <select aria-label={label} value={value ?? ''} onChange={(event) => onChange((event.currentTarget.value || null) as StyleId | null)}>
      {none && <option value="">Compare with…</option>}
      {IDS.map((id) => <option key={id} value={id}>{STYLES[id].name}</option>)}
    </select>
  );
}

export function StyleLab() {
  const asked = chosenStyle();
  const [style, setStyle] = useState<StyleId>(IDS.includes(asked) ? asked : IDS[0]!);
  const [other, setOther] = useState<StyleId | null>(null);
  const [shown, setShown] = useState<Shown>({ hp: 100, left: TOTAL, all: false });

  const step = (by: number) => setStyle((now) => IDS[(IDS.indexOf(now) + by + IDS.length) % IDS.length]!);
  useEffect(() => {
    const address = new URL(location.href);
    address.searchParams.set('style', style);
    history.replaceState(null, '', address);
  }, [style]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return;
      if (event.key === 'ArrowLeft') step(-1);
      if (event.key === 'ArrowRight') step(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div class="lab">
      <nav class="lab-bar" aria-label="Styles">
        <button type="button" onClick={() => step(-1)} aria-label="Previous style">←</button>
        <Pick label="Style" value={style} onChange={(id) => id && setStyle(id)} />
        <button type="button" onClick={() => step(1)} aria-label="Next style">→</button>
        <Pick label="Second style" value={other} onChange={setOther} none />
        <label>Boss HP <input type="range" min="0" max="100" value={shown.hp} onInput={(event) => setShown({ ...shown, hp: Number(event.currentTarget.value) })} /></label>
        <label>Rooms left <input type="range" min="0" max={TOTAL} value={shown.left} onInput={(event) => setShown({ ...shown, left: Number(event.currentTarget.value) })} /></label>
        <label><input type="checkbox" checked={shown.all} onChange={(event) => setShown({ ...shown, all: event.currentTarget.checked })} /> All drawings</label>
      </nav>
      <div class={other ? 'lab-two' : undefined}>
        <StyleProvider id={style}><Sample {...shown} /></StyleProvider>
        {other && <StyleProvider id={other}><Sample {...shown} /></StyleProvider>}
      </div>
    </div>
  );
}
