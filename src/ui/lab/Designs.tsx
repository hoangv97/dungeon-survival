/** All figures and rooms at ?lab=designs, and one of them at ?lab=designs&show=bellGolem. How to change them: docs/DESIGNS.md. For developers, so its texts are not translated. */
import { useState } from 'preact/hooks';
import { config } from '../../../config/index.ts';
import { finalists } from '../../../config/theme.ts';
import { TEXTS } from '../../../config/text/index.ts';
import { BOSSES, ELEMENTS, ELITES, FIXED_ROOMS, HEROES, MINIBOSSES, MONSTERS, ROOMS } from '../../engine/ids.ts';
import type { BossId, Element, SkillId } from '../../engine/types.ts';
import { Drawing } from '../drawings/index.tsx';
import type { DrawingId } from '../drawings/index.tsx';
import { DRAWINGS } from '../drawings/Picture.tsx';
import { THING_DRAWINGS } from '../drawings/things.ts';
import { chosenStyle, STYLES, StyleProvider, useStyle } from '../styles/index.tsx';
import './lab.css';

const BOSS_ELEMENT: Record<BossId, Element> = {
  furnaceKing: 'fire', frostMatriarch: 'ice', stormCantor: 'lightning', motherBlight: 'poison', unwritten: 'arcane', blindSeraph: 'light', hollowSun: 'dark',
};
/** Not all names are in the text files yet: build steps 4 and 6 add the others. */
const nameOf = (id: string) => id.replace(/([A-Z])/g, ' $1').replace(/^./, (first) => first.toUpperCase());

/** Where each kind is drawn, and which are in it. */
const FILES: { file: string; ids: readonly DrawingId[] }[] = [
  { file: 'heroes.ts', ids: HEROES }, { file: 'monsters.ts', ids: MONSTERS }, { file: 'elites.ts', ids: ELITES },
  { file: 'minibosses.ts', ids: MINIBOSSES }, { file: 'bosses.ts', ids: BOSSES }, { file: 'rooms.ts', ids: [...FIXED_ROOMS, ...ROOMS] },
];
const has = (list: readonly DrawingId[], id: DrawingId) => list.includes(id);
const Open = ({ id }: { id: DrawingId }) => <a href={`?lab=designs&show=${id}`}>{nameOf(id)}</a>;

function Group({ title, note, ids, size, elementOf }: { title: string; note: string; ids: readonly DrawingId[]; size: number; elementOf: (id: DrawingId, i: number) => Element }) {
  return (
    <section>
      <h2>{title}</h2>
      <p class="note">{note}</p>
      <div class="designs" style={{ '--size': `${size}px` }}>
        {ids.map((id, i) => (
          <figure key={id}><Drawing id={id} size={size} tint={`var(--${elementOf(id, i)})`} /><figcaption><Open id={id} /></figcaption></figure>
        ))}
      </div>
    </section>
  );
}

function Sheet() {
  const { BossPicture, rooms, roomPicture } = useStyle();
  const [share, setShare] = useState(1);
  const varied = (_: DrawingId, i: number) => ELEMENTS[(i * 3 + 1) % ELEMENTS.length]!;
  return (
    <main class="lab-sample">
      <h1>Designs</h1>
      <Group title="Heroes" note="Pale faces with dark eyes, and their basic weapon." ids={HEROES} size={210} elementOf={(id) => config.heroes[id as keyof typeof config.heroes].weapon.element} />
      <section>
        <h2>Bosses</h2>
        <label class="note">HP <input type="range" min="0" max="1" step="0.01" value={share} onInput={(event) => setShare(Number(event.currentTarget.value))} /></label>
        <div class="designs" style={{ '--size': '290px' }}>
          {BOSSES.map((id) => <figure key={id}><BossPicture boss={id} share={share} size={290} tint={`var(--${BOSS_ELEMENT[id]})`} /><figcaption><Open id={id} /> · {TEXTS.en.common.element[BOSS_ELEMENT[id]]}</figcaption></figure>)}
        </div>
      </section>
      <Group title="Minibosses" note="In the game each can have any element. The colors here are examples." ids={MINIBOSSES} size={230} elementOf={varied} />
      <Group title="Elites" note="Any element." ids={ELITES} size={210} elementOf={varied} />
      <Group title="Monsters" note="Any element." ids={MONSTERS} size={190} elementOf={varied} />
      <section>
        <h2>Rooms</h2>
        <div class="designs" style={{ '--size': '110px' }}>
          {[...FIXED_ROOMS, ...ROOMS].map((id) => <figure key={id}><Drawing id={id} size={96} tint={roomPicture?.tint ?? rooms.path} /><figcaption><Open id={id} /></figcaption></figure>)}
        </div>
      </section>
      <section>
        <h2>Elements, tiles and gear</h2>
        <p class="note">Large, and as small as in lists.</p>
        <div class="designs" style={{ '--size': '92px' }}>
          {(Object.keys(THING_DRAWINGS) as DrawingId[]).map((id, i) => <figure key={id}><Drawing id={id} size={64} tint={tintOf(id, i)} /><Drawing id={id} size={24} tint={tintOf(id, i)} /><figcaption><Open id={id} /></figcaption></figure>)}
        </div>
      </section>
    </main>
  );
}

/** Its own element if it has one. */
function tintOf(id: DrawingId, i: number): string {
  const element = id.startsWith('element-') ? id.slice('element-'.length) : config.skills[id as SkillId]?.element ?? ELEMENTS[(i * 3 + 1) % ELEMENTS.length]!;
  return `var(--${element})`;
}

/** One design in the current style: large, as small as on the map, and in every element. */
function One({ id }: { id: DrawingId }) {
  const { name, drawings, BossPicture, rooms, roomPicture } = useStyle();
  const isRoom = has(FILES.at(-1)!.ids, id);
  const boss = has(BOSSES, id) ? (id as BossId) : null;
  const main = boss ? `var(--${BOSS_ELEMENT[boss]})` : isRoom ? roomPicture?.tint ?? rooms.path : has(HEROES, id) ? `var(--${config.heroes[id as keyof typeof config.heroes].weapon.element})` : 'var(--fire)';
  return (
    <main class="lab-sample">
      <h2>{name}</h2>
      {drawings?.[id] && <p class="note">This style has its own version of this drawing.</p>}
      <div class="design-one">
        <Drawing id={id} size={380} tint={main} />
        <figure><Drawing id={id} size={60} tint={main} /><figcaption>On the map</figcaption></figure>
        {boss && [1, 0.5, 0.2].map((share) => <figure key={share}><BossPicture boss={boss} share={share} size={260} tint={main} /><figcaption>{share * 100}% HP</figcaption></figure>)}
      </div>
      {!isRoom && !boss && <div class="design-one">{ELEMENTS.map((element) => <Drawing key={element} id={id} size={110} tint={`var(--${element})`} />)}</div>}
    </main>
  );
}

function OnePage({ id }: { id: DrawingId }) {
  const file = FILES.find(({ ids }) => has(ids, id))?.file ?? 'things.ts';
  return (
    <div class="lab">
      <nav class="lab-bar" aria-label="Designs"><a href="?lab=designs">← All designs</a><strong>{nameOf(id)}</strong><span>Drawn in src/ui/drawings/{file}, under “{id}”</span></nav>
      {finalists.map((style) => <StyleProvider key={style} id={style}><One id={id} /></StyleProvider>)}
    </div>
  );
}

export function Designs() {
  const asked = new URLSearchParams(location.search).get('show');
  return asked && Object.hasOwn(DRAWINGS, asked) ? <OnePage id={asked as DrawingId} /> : <AllDesigns />;
}

function AllDesigns() {
  const asked = chosenStyle();
  const [style, setStyle] = useState(finalists.includes(asked) ? asked : finalists[0]!);
  return (
    <div class="lab">
      <nav class="lab-bar" aria-label="Styles">
        {finalists.map((id) => <button key={id} type="button" aria-pressed={id === style} onClick={() => setStyle(id)}>{STYLES[id].name}</button>)}
      </nav>
      <StyleProvider id={style}><Sheet /></StyleProvider>
    </div>
  );
}
