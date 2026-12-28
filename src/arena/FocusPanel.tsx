import { useState } from 'preact/hooks';
import type { Answer, Combo, Config } from '../engine/types.ts';
import { Button } from '../ui/kit/index.tsx';
import { ANSWERS } from './ComboLane.tsx';

const CHOICES: Answer[] = ['guard', 'dodge', 'parry'];

/** Defending without timing: an answer for each hit, paid with Focus. */
export function FocusPanel({ combo, focus, onDone }: { combo: Combo; focus: Config['combat']['focus']; onDone: (answers: Answer[]) => void }) {
  const [answers, setAnswers] = useState<Answer[]>(combo.hits.map(() => 'guard'));
  const cost = (all: Answer[]) => all.slice(combo.next).reduce((sum, one) => sum + (one === 'parry' ? focus.parry : one === 'dodge' ? focus.dodge : 0), 0);
  return (
    <section class="panel focus">
      <h2>Focus {combo.focus - cost(answers)} of {focus.perCombo}</h2>
      {combo.hits.map((hit, i) => i >= combo.next && (
        <fieldset key={i}>
          <legend>Hit {i + 1}: {combo.hidden.includes(i) ? '?' : `${hit.kind}, ${ANSWERS[hit.kind]}`}</legend>
          {CHOICES.map((choice) => {
            const changed = answers.map((one, at) => (at === i ? choice : one));
            return (
              <label key={choice}>
                <input type="radio" name={`hit${i}`} checked={answers[i] === choice} disabled={cost(changed) > combo.focus} onChange={() => setAnswers(changed)} />
                {choice}{choice === 'guard' ? '' : ` (${focus[choice as 'dodge' | 'parry']})`}
              </label>
            );
          })}
        </fieldset>
      ))}
      <Button main onClick={() => onDone(answers)}>Defend</Button>
    </section>
  );
}
