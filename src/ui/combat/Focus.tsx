import { useState } from 'preact/hooks';
import { canAnswer } from '../../engine/combat/defend.ts';
import type { Answer, Combo } from '../../engine/types.ts';
import { useEngine, useGame, useText } from '../game.tsx';
import { Button } from '../kit/index.tsx';
import { HitLine, HitShape } from '../kit/Things.tsx';
import { playNamed } from '../../audio/playFor.ts';

const CHOICES = ['guard', 'dodge', 'parry'] as const;

/** Defending without timing: an answer for each hit, paid with Focus. */
export function Focus({ combo, known }: { combo: Combo; known: boolean }) {
  const t = useText();
  const { cfg: { combat: { focus } }, store } = useGame();
  const { send } = useEngine();
  const [answers, setAnswers] = useState<(typeof CHOICES)[number][]>(combo.hits.map(() => 'guard'));
  const costOf = (answer: Answer) => (answer === 'parry' ? focus.parry : answer === 'dodge' ? focus.dodge : 0);
  const cost = (all: Answer[]) => all.slice(combo.next).reduce((sum, one) => sum + costOf(one), 0);
  const defend = () => {
    const before = store.get().state!.hp;
    // After the last hit another attack may begin: then the numbers do not fit any more, and the engine refuses them.
    for (let hit = combo.next; hit < combo.hits.length; hit++) if (send({ type: 'defend', hit, answer: answers[hit]!, result: 'good' }) !== null) break;
    // Being hurt has its own sound.
    if ((store.get().state?.hp ?? 0) >= before) playNamed('good');
  };
  return (
    <div class="defence focus">
      <p class="attack-line">{known ? t.combat.known : t.combat.unknown} <HitLine hits={combo.hits} hidden={combo.hidden} /></p>
      <h3>{t.combat.focus(combo.focus - cost(answers), focus.perCombo)}</h3>
      <p class="note">{t.combat.focusNote}</p>
      <div class="focus-hits">
        {combo.hits.map((hit, i) => {
          if (i < combo.next) return null;
          const hidden = combo.hidden.includes(i);
          return (
            <fieldset key={i}>
              <legend><HitShape kind={hidden ? null : hit.kind} /> {hidden ? t.combat.hiddenHit : <>{t.common.hitKind[hit.kind]} <small class="note">{t.combat.kinds[hit.kind]}</small></>}</legend>
              {CHOICES.map((choice) => {
                const changed = answers.map((one, at) => (at === i ? choice : one));
                const useless = !hidden && choice !== 'guard' && !canAnswer(hit.kind, choice);
                return (
                  <label key={choice} class={answers[i] === choice ? 'on' : undefined}>
                    <input type="radio" name={`hit${i}`} checked={answers[i] === choice} disabled={useless || cost(changed) > combo.focus} onChange={() => setAnswers(changed)} />
                    {t.combat[choice]}{costOf(choice) > 0 && <small> {costOf(choice)}</small>}
                  </label>
                );
              })}
            </fieldset>
          );
        })}
      </div>
      <Button main onClick={defend}>{t.combat.defend}</Button>
    </div>
  );
}
