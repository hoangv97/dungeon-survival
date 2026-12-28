import { useEffect, useRef, useState } from 'preact/hooks';
import type { Combo, DefenceMode } from '../../engine/types.ts';
import { windowsFor } from '../../shared/timing.ts';
import type { Judged } from '../../shared/comboJudge.ts';
import { useEngine, useGame, useText } from '../game.tsx';
import { HitLine, HitShape } from '../kit/Things.tsx';
import { useStyle } from '../styles/index.tsx';
import { comboPlayer, startOf } from './comboPlayer.ts';
import type { ComboPlayer } from './comboPlayer.ts';
import { playCues } from '../../audio/cues.ts';
import { playNamed } from '../../audio/playFor.ts';
import { CUE_BEFORE } from '../../audio/sounds.ts';

/** Milliseconds that fit on the lane to the right of the line, and where the line is. */
const SPAN = 2400;
const LINE = 18;
const WIDE = 100 - LINE;
/** A combo that fades is gone this long before it lands. */
const FADE = { gone: 550, starts: 1100 };
const KEYS: Record<string, 'dodge' | 'parry'> = { Space: 'dodge', KeyD: 'dodge', KeyF: 'parry', KeyJ: 'parry' };

interface Props {
  combo: Combo;
  mode: DefenceMode;
  known: boolean;
  /** Only the sound stays, for the Hollow Sun. */
  fades: boolean;
  /** A menu is open. */
  stopped: boolean;
  onStrike: () => void;
}

/** An attack that is answered in time. Hits move left and land on the line. Mount it again for the next combo. */
export function Defence({ combo, mode, known, fades, stopped, onStrike }: Props) {
  const t = useText();
  const { cfg: { timing }, settings } = useGame();
  const { send } = useEngine();
  const { HitEffect } = useStyle();
  const marks = useRef<(HTMLElement | null)[]>([]);
  const player = useRef<ComboPlayer | null>(null);
  const [away, setAway] = useState(false);
  const [ready, setReady] = useState(false);
  const [last, setLast] = useState<{ judged: Judged; count: number; cannot: boolean } | null>(null);
  // The hits never change while a combo lands. Only "next" does.
  const hits = useRef(combo.hits).current;
  const next = useRef(combo.next);
  next.current = combo.next;
  /** Whether the combo was stopped, or was half over when the game was opened. */
  const broken = useRef(combo.next > 0);
  const paused = stopped || away;

  const onJudged = (judged: Judged) => {
    if (judged.answer === 'none') return;
    playNamed(judged.result);
    setLast((before) => ({ judged, count: (before?.count ?? 0) + 1, cannot: false }));
  };
  const onLanded = (judged: Judged) => {
    const { hit, answer, result } = judged;
    onStrike();
    if (send({ type: 'defend', hit, answer, result }) !== null) return;
    const { kind } = hits[hit]!;
    // The press was in time, but this kind of hit does not allow the answer.
    const cannot = result !== 'miss' && (kind === 'heavy' ? answer === 'parry' : kind === 'sweep' && answer === 'dodge');
    if (answer === 'none' || cannot) setLast((shown) => ({ judged: { ...judged, result: 'miss' }, count: (shown?.count ?? 0) + 1, cannot }));
  };

  useEffect(() => {
    if (paused) return;
    const first = next.current;
    const isBreak = broken.current;
    broken.current = true;
    const startedAt = startOf(hits, first, performance.now(), isBreak, timing);
    const playing = comboPlayer({ hits, first, startedAt, mode, timing, delay: settings.delay, onJudged, onLanded });
    player.current = playing;
    setReady(isBreak);
    const over = isBreak ? setTimeout(() => setReady(false), timing.ready - CUE_BEFORE) : undefined;
    const quiet = playCues(hits, first, startedAt);
    let frame = 0;
    const draw = () => {
      const now = performance.now();
      hits.forEach((hit, i) => {
        const mark = marks.current[i];
        if (!mark) return;
        const left = startedAt + hit.at - now;
        mark.style.left = `${LINE + (left / SPAN) * WIDE}%`;
        if (fades) mark.style.opacity = String(Math.min(1, Math.max(0, (left - FADE.gone) / (FADE.starts - FADE.gone))));
      });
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
    document.addEventListener('visibilitychange', onHide);
    return () => {
      cancelAnimationFrame(frame);
      quiet();
      clearTimeout(over);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onHide);
      player.current = null;
      // Only for a break. When the combo is over, nothing is waiting any more.
      if (next.current < hits.length) playing.finish();
    };
  }, [paused]);

  const zone = (answer: 'dodge' | 'parry') => {
    const { good } = windowsFor(answer, mode, timing);
    return { left: `${LINE - (good / SPAN) * WIDE}%`, width: `${((good * 2) / SPAN) * WIDE}%` };
  };
  const press = (answer: 'dodge' | 'parry') => (event: PointerEvent) => { event.preventDefault(); player.current?.press(answer, event.timeStamp); };
  if (away && !stopped) {
    return <div class="defence"><p>{t.combat.paused}</p><button type="button" class="button main go-on" ref={(button) => button?.focus()} onClick={() => setAway(false)}>{t.combat.goOn}</button></div>;
  }
  const kind = last && hits[last.judged.hit]!.kind;
  return (
    <div class="defence">
      <p class="attack-line">{known ? <>{t.combat.known} <HitLine hits={hits} /></> : t.combat.unknown}</p>
      <div class="lane" aria-hidden="true">
        <span class="zone dodge" style={zone('dodge')} />
        <span class="zone parry" style={zone('parry')} />
        <span class="line" style={{ left: `${LINE}%` }} />
        {hits.map((hit, i) => (
          <span key={i} ref={(element) => { marks.current[i] = element; }} class={i < combo.next ? 'mark done' : 'mark'} style={{ left: '120%' }}>
            <HitShape kind={hit.kind} />
            <small>{t.common.hitKind[hit.kind]}</small>
          </span>
        ))}
        {last && <span class="burst-at" style={{ left: `${LINE}%` }} key={last.count}><HitEffect kind={kind!} result={last.judged.result} /></span>}
        {ready && <strong class="ready">{t.combat.ready}</strong>}
      </div>
      <p class={`flash ${last?.judged.result ?? ''}`} role="status" key={last?.count}>
        {last ? (last.cannot ? t.combat.cannot[kind as 'heavy' | 'sweep'] : t.combat.result[last.judged.result]) : ' '}
      </p>
      <div class="defend">
        <button type="button" class="button" onPointerDown={press('dodge')}><span>{t.combat.dodge}</span><small>{t.combat.dodgeKeys}</small></button>
        <button type="button" class="button main" onPointerDown={press('parry')}><span>{t.combat.parry}</span><small>{t.combat.parryKeys}</small></button>
      </div>
    </div>
  );
}
