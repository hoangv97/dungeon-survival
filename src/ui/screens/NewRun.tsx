import { useState } from 'preact/hooks';
import { configFor } from '../../../config/index.ts';
import { say } from '../../../config/text/index.ts';
import { DIFFICULTIES, HEROES } from '../../engine/ids.ts';
import type { Difficulty, HeroId } from '../../engine/types.ts';
import { colorOf, describeSkill, describeWeapon, styleNote } from '../describe.ts';
import { Drawing } from '../drawings/index.tsx';
import { useGame, useText } from '../game.tsx';
import { Button } from '../kit/index.tsx';
import { Ask } from '../kit/Dialog.tsx';
import { ElementSign } from '../kit/Things.tsx';

/** The only place where the game may be random: a new run gets its own seed. */
const newSeed = () => Math.random().toString(36).slice(2, 10);

export function NewRun({ replaces, onBack, onStart }: { replaces: boolean; onBack: () => void; onStart: () => void }) {
  const t = useText();
  const { settings, store } = useGame();
  const [hero, setHero] = useState<HeroId>(HEROES[0]);
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [asking, setAsking] = useState(false);
  const cfg = configFor(difficulty);
  const begin = () => {
    store.send({ type: 'startRun', seed: newSeed(), hero, difficulty, defence: settings.defence, learned: [] });
    onStart();
  };
  return (
    <main class="start new-run">
      <h1>{t.screens.newRun}</h1>
      <h2>{t.screens.chooseHero}</h2>
      <div class="hero-cards">
        {HEROES.map((id) => {
          const { hp, weapon, skills } = cfg.heroes[id];
          const { name, passive } = t.gear.hero[id];
          return (
            <button type="button" class="card" key={id} aria-pressed={hero === id} onClick={() => setHero(id)}>
              <Drawing id={id} size={110} tint={colorOf(weapon.element)} />
              <strong>{name}</strong>
              <span>{hp} {t.common.resource.hp}</span>
              <span class="note">{say(passive, cfg)}</span>
              <span class="note">{t.screens.startsWith}: {describeWeapon(t, cfg, weapon).name} <ElementSign element={weapon.element} size={16} name={false} />, {skills.map((skill) => describeSkill(t, cfg, { id: skill, upgraded: false }).name).join(', ')}</span>
            </button>
          );
        })}
      </div>
      <p class="note">{t.gear.style[cfg.heroes[hero].weapon.style]}: {styleNote(t, cfg, cfg.heroes[hero].weapon.style)}</p>
      <h2>{t.screens.chooseDifficulty}</h2>
      <div class="row">
        {DIFFICULTIES.map((id) => <button type="button" class="card" key={id} aria-pressed={difficulty === id} onClick={() => setDifficulty(id)}><strong>{t.common.difficulty[id]}</strong></button>)}
      </div>
      <p class="note">{t.screens.difficultyNote[difficulty]}</p>
      <div class="row">
        <Button onClick={onBack}>{t.screens.toStart}</Button>
        <Button main onClick={() => (replaces ? setAsking(true) : begin())}>{t.screens.begin}</Button>
      </div>
      {asking && <Ask title={t.screens.replaceTitle} note={t.screens.replaceNote} yes={t.screens.replace} onYes={begin} onNo={() => setAsking(false)} />}
    </main>
  );
}
