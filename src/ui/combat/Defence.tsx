import { useEffect, useRef, useState } from 'preact/hooks';
import type { RefObject } from 'preact';
import { canAnswer } from '../../engine/combat/defend.ts';
import type { Combo, DefenceMode, FighterId } from '../../engine/types.ts';
import { timingFor, windowsFor } from '../../shared/timing.ts';
import type { Judged } from '../../shared/comboJudge.ts';
import { useEngine, useGame, useText } from '../game.tsx';
import { HitLine } from '../kit/Things.tsx';
import { lessMotion } from '../motion.ts';
import { clarityAt, lungeAt, radiusAt, RUN, wayAt } from './approach.ts';
import { comboPlayer, startOf } from './comboPlayer.ts';
import type { ComboPlayer } from './comboPlayer.ts';
import { ANSWERS, measure, Ring } from './Ring.tsx';
import type { Shown } from './Ring.tsx';
import { playCues } from '../../audio/cues.ts';
import { playNamed } from '../../audio/playFor.ts';
import { CUE_BEFORE } from '../../audio/sounds.ts';

type Pressed = (typeof ANSWERS)[number];
const KEYS: Record<string, Pressed> = { Space: 'dodge', KeyD: 'dodge', KeyF: 'parry', KeyJ: 'parry' };

interface Props {
  combo: Combo;
  /** Who attacks. */
  by: FighterId;
  mode: DefenceMode;
  known: boolean;
  /** Only the sound stays, for the Hollow Sun. */
  fades: boolean;
  /** A menu is open. */
  stopped: boolean;
  /** Where the figures stand. The attacker is moved from here, because only this clock knows when it strikes. */
  field: RefObject<HTMLElement | null>;
  onVerdict: (shown: Omit<Shown, 'id'>) => void;
}

/** Shown by CSS. Only touched when it changes, because this is asked for every frame. */
function light(element: Element | null | undefined, on: boolean) {
  if (!element || (element.getAttribute('data-lit') !== null) === on) return;
  if (on) element.setAttribute('data-lit', '');
  else element.removeAttribute('data-lit');
}

/** An attack that is answered in time. The attacker comes to the hero, and a ring closes for each hit. Mount it again for the next combo. */
export function Defence({ combo, by, mode, known, fades, stopped, field, onVerdict }: Props) {
  const t = useText();
  const { cfg, settings } = useGame();
  const { send } = useEngine();
  const player = useRef<ComboPlayer | null>(null);
  const ring = useRef<HTMLDivElement>(null);
  const buttons = useRef<Partial<Record<Pressed, HTMLButtonElement | null>>>({});
  const place = useRef<ReturnType<typeof measure>>(null);
  const [away, setAway] = useState(false);
  const [ready, setReady] = useState(false);
  // The hits never change while a combo lands. Only "next" does.
  const hits = useRef(combo.hits).current;
  const timing = useRef(timingFor(cfg, by)).current;
  const windows = useRef({ dodge: windowsFor('dodge', mode, timing), parry: windowsFor('parry', mode, timing) }).current;
  const look = useRef({ fades, late: windows.dodge.good }).current;
  const next = useRef(combo.next);
  next.current = combo.next;
  /** The first hit without an answer. It is ahead of "next" from the press until the hit lands. */
  const [current, setCurrent] = useState(combo.next);
  const open = useRef(current);
  /** Whether the combo was stopped, or was half over when the game was opened. */
  const broken = useRef(combo.next > 0);
  const paused = stopped || away;

  /** The press was in time, but this kind of hit does not allow the answer. */
  const isWrong = ({ hit, answer, result }: Judged) => result !== 'miss' && !canAnswer(hits[hit]!.kind, answer);
  const show = ({ hit, result }: Judged, cannot: boolean) =>
    onVerdict({ place: place.current?.ring ?? { x: 0, y: 0, size: 0 }, kind: hits[hit]!.kind, result: cannot ? 'miss' : result, cannot });
  const onJudged = (judged: Judged) => {
    open.current = judged.hit + 1;
    setCurrent(open.current);
    if (judged.answer === 'none') return;
    const cannot = isWrong(judged);
    playNamed(cannot ? 'miss' : judged.result);
    show(judged, cannot);
  };
  const onLanded = (judged: Judged) => {
    const { hit, answer, result } = judged;
    if (answer === 'none') show(judged, false);
    send({ type: 'defend', hit, answer, result });
  };

  /** Puts the attacker on its way to the hero. */
  const moveTo = (element: HTMLElement | null | undefined, way: number, lunge: number) => {
    const at = place.current;
    if (!element || !at) return;
    const forward = lunge > 0 ? lunge * at.reach : lunge * at.reach * 0.35;
    element.style.transform = `translate(${at.way[0] * way - forward}px, ${at.way[1] * way}px)`;
  };
  const measureNow = () => {
    place.current = measure(field.current);
    if (!place.current || !ring.current) return;
    const { x, y, size } = place.current.ring;
    Object.assign(ring.current.style, { left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size}px` });
  };
  const mover = () => field.current?.querySelector('.attacks')?.querySelector<HTMLElement>('.mover');

  // The attacker goes back when the attack is over.
  useEffect(() => {
    const element = mover();
    return () => { if (element) element.style.transform = ''; };
  }, []);

  useEffect(() => {
    if (paused) return;
    const first = next.current;
    const isBreak = broken.current;
    broken.current = true;
    open.current = first;
    setCurrent(first);
    const startedAt = startOf(hits, first, performance.now(), isBreak, timing);
    const playing = comboPlayer({ hits, first, startedAt, mode, timing, delay: settings.delay, onJudged, onLanded });
    player.current = playing;
    setReady(isBreak);
    const over = isBreak ? setTimeout(() => setReady(false), timing.ready - CUE_BEFORE) : undefined;
    const quiet = playCues(hits, first, startedAt);
    const attacker = mover();
    const still = lessMotion();
    measureNow();
    // Fighters may still be coming in when a fight begins, so the way is measured again when the run starts.
    let runs = isBreak;
    let frame = 0;
    const draw = () => {
      const now = performance.now();
      const time = now - startedAt;
      if (!runs && time >= -RUN.before) { runs = true; measureNow(); }
      moveTo(attacker, isBreak || still ? 1 : wayAt(hits, time), still || fades ? 0 : lungeAt(hits.slice(first), time));
      const picture = ring.current;
      const near = hits[open.current];
      let seen = 0;
      if (picture) {
        for (const i of [0, 1]) {
          const hit = hits[open.current + i];
          const drawn = picture.querySelector(`[data-ring="${i}"]`);
          if (!hit || !drawn) continue;
          const left = hit.at - time;
          const clarity = clarityAt(left, look);
          if (i === 0) seen = clarity;
          drawn.setAttribute('opacity', String(clarity * (i === 0 ? 1 : 0.45)));
          for (const circle of drawn.children) circle.setAttribute('r', String(radiusAt(left, look)));
        }
        // With a fading combo the circle goes too. Otherwise it stays from the first ring to the last hit.
        const circle = picture.querySelector<HTMLElement>('[data-part="circle"]');
        if (circle) circle.style.opacity = String(fades || open.current === first ? seen : near ? 1 : 0);
      }
      for (const answer of ANSWERS) {
        const hit = fades ? null : playing.inTime(answer, now);
        const on = hit !== null && canAnswer(hits[hit]!.kind, answer);
        light(buttons.current[answer], on);
        light(picture?.querySelector(`[data-band="${answer}"]`), on);
      }
      frame = requestAnimationFrame(draw);
      playing.frame(now);
    };
    frame = requestAnimationFrame(draw);
    const onKey = (event: KeyboardEvent) => {
      const answer = KEYS[event.code];
      if (!answer || event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      if (!event.repeat) playing.press(answer, event.timeStamp);
    };
    const onHide = () => { if (document.hidden) setAway(true); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', measureNow);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      cancelAnimationFrame(frame);
      quiet();
      clearTimeout(over);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', measureNow);
      document.removeEventListener('visibilitychange', onHide);
      player.current = null;
      // Only for a break. When the combo is over, nothing is waiting any more.
      if (next.current < hits.length) playing.finish();
    };
  }, [paused]);

  if (away && !stopped) {
    return <div class="defence"><p>{t.combat.paused}</p><button type="button" class="button main go-on" ref={(button) => button?.focus()} onClick={() => setAway(false)}>{t.combat.goOn}</button></div>;
  }
  const kind = hits[current]?.kind;
  const press = (answer: Pressed) => (event: PointerEvent) => { event.preventDefault(); player.current?.press(answer, event.timeStamp); };
  return (
    <div class="defence">
      {!stopped && <Ring host={ring} hits={hits} current={current} windows={windows} look={look} ready={ready} />}
      <p class="attack-line">{known ? <>{t.combat.known} <HitLine hits={hits} /></> : t.combat.unknown}</p>
      <div class="defend">
        {ANSWERS.map((answer) => (
          <button
            type="button" key={answer} ref={(button) => { buttons.current[answer] = button; }} onPointerDown={press(answer)}
            class={`button answer ${answer}${kind && !canAnswer(kind, answer) ? ' useless' : ''}`}
          >
            <span>{t.combat[answer]}</span><small>{answer === 'dodge' ? t.combat.dodgeKeys : t.combat.parryKeys}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
