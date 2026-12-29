import { afterEach, describe, expect, it, vi } from 'vitest';
import { FIXTURES } from '../../fixtures/index.ts';
import { configFor } from '../../config/index.ts';
import { ELEMENTS, HIT_KINDS } from '../../src/engine/ids.ts';
import { seenState } from '../../src/engine/map/seenState.ts';
import type { GameEvent, Hit } from '../../src/engine/types.ts';
import { planCues } from '../../src/audio/cues.ts';
import { barOf, createMusic, notesOf, pulseEvery } from '../../src/audio/music.ts';
import type { Scene } from '../../src/audio/music.ts';
import { audioTimeOf, clock, playAt, playVoices, setVolumes, volumesOf, wakeWithInput } from '../../src/audio/player.ts';
import { SOUND_OF, soundsFor } from '../../src/audio/playFor.ts';
import { CUE_BEFORE, CUES, SOUNDS } from '../../src/audio/sounds.ts';
import type { Voice } from '../../src/audio/sounds.ts';
import { sceneOf } from '../../src/audio/useSound.ts';
import { DEFAULT_SETTINGS } from '../../src/store/types.ts';

const lengthOf = (voices: Voice[]) => Math.max(...voices.map(({ seconds, after = 0 }) => seconds + after));
const hits: Hit[] = [{ kind: 'quick', at: 960, damage: 1 }, { kind: 'heavy', at: 1500, damage: 1 }, { kind: 'sweep', at: 2100, damage: 1 }];

describe('the cues of hits', () => {
  it('come the same time before every kind, and a beat lands with the hit', () => {
    const plan = planCues(hits, 0, 10_000);
    hits.forEach(({ kind, at }, i) => {
      expect(plan[i * 2]).toEqual({ at: 10_000 + at - CUE_BEFORE, voices: CUES[kind] });
      expect(plan[i * 2 + 1]!.at).toBe(10_000 + at);
    });
    expect(planCues(hits, 2, 0)).toHaveLength(2);
  });

  it('can be told apart: pitch, length or kind of sound differ a lot', () => {
    const facts = HIT_KINDS.map((kind) => { const [first] = CUES[kind]; return { noise: first!.shape === 'noise', pitch: Math.log2(first!.from), seconds: lengthOf(CUES[kind]) }; });
    for (const a of facts) for (const b of facts) if (a !== b) expect(a.noise !== b.noise || (Math.abs(a.pitch - b.pitch) > 2 && Math.abs(a.seconds - b.seconds) > 0.2)).toBe(true);
    // Over before the hit, so the beat of the hit is clear.
    for (const kind of HIT_KINDS) expect(lengthOf(CUES[kind]) * 1000).toBeLessThan(CUE_BEFORE);
  });

  it('are put on the audio clock, also when both clocks run differently', () => {
    expect(audioTimeOf(5400, { currentTime: 9, getOutputTimestamp: () => ({ contextTime: 2, performanceTime: 5000 }) })).toBeCloseTo(2.4);
    expect(audioTimeOf(5400, { currentTime: 3, getOutputTimestamp: () => ({}) }, 5000)).toBeCloseTo(3.4);
  });
});

describe('sounds of events', () => {
  it('are short, not too loud, and never a pitch that breaks the audio clock', () => {
    for (const [name, voices] of Object.entries({ ...SOUNDS, ...CUES })) {
      expect(voices.reduce((sum, { volume }) => sum + volume, 0), name).toBeLessThanOrEqual(1);
      for (const { from, to, rise = 0, seconds } of voices as Voice[]) { expect(Math.min(from, to), name).toBeGreaterThan(20); expect(rise, name).toBeLessThan(seconds); }
    }
  });

  it('are used, every one of them', () => {
    const full = ELEMENTS.flatMap((element) => soundsFor([{ type: 'effectFull', enemy: 0, element }]));
    const used = [...Object.values(SOUND_OF).map(String), ...full].join(' ');
    // These belong to a press or to the timing check, not to an event.
    const others = ['perfect', 'good', 'miss', 'tick', 'click', 'card'];
    expect(Object.keys(SOUNDS).filter((name) => !others.includes(name) && !new RegExp(`\\b${name}\\b`).test(used))).toEqual([]);
  });

  it('sound once each, in order, and not too many', () => {
    const hit: GameEvent = { type: 'enemyHit', enemy: 0, damage: 5, element: 'fire', how: 'strong' };
    expect(soundsFor([hit, hit, { type: 'staggered', enemy: 0 }, { type: 'enemyDied', enemy: 0, id: 'slowHusk' }, { type: 'fightWon' }])).toEqual(['strong', 'staggers', 'dies', 'won']);
    expect(soundsFor([{ type: 'changed', what: 'energy', amount: -1 }, { type: 'moved', from: '0,0', to: '0,1', way: ['0,1'] }])).toEqual(['step']);
    expect(soundsFor([{ type: 'moved', from: '0,0', to: '0,2', way: ['0,1', '0,2'] }])).toEqual(['walk']);
    expect(soundsFor([{ type: 'bossComes', boss: 'furnaceKing', stuck: false }, { type: 'fightStarted', reason: 'boss', enemies: ['furnaceKing'] }])).toEqual(['bell']);
  });
});

describe('the background', () => {
  const scenes: Scene[] = [{ place: 'start' }, { place: 'map', countdown: 9, act: 7 }, { place: 'map', countdown: 14, act: 1 }, { place: 'map', countdown: 0, act: 3 }, { place: 'fight', act: 2 }, { place: 'boss', act: 3, secondHalf: true }];

  it('has a pulse that gets faster as the countdown falls', () => {
    for (let left = 12; left > 0; left--) expect(pulseEvery(left - 1)).toBeLessThan(pulseEvery(left));
    expect(pulseEvery(20)).toBe(pulseEvery(12));
  });

  it('is quiet, lasts about one bar, and is the same every time', () => {
    for (const scene of scenes) for (let bar = 0; bar < 8; bar++) {
      const notes = notesOf(scene, bar);
      expect(notesOf(scene, bar)).toEqual(notes);
      for (const { at, voices } of notes) {
        expect(at).toBeLessThan(barOf(scene));
        for (const { volume, from, to } of voices) { expect(volume).toBeLessThan(Math.min(...Object.values(CUES).map(([first]) => first!.volume))); expect(Math.min(from, to)).toBeGreaterThan(20); }
      }
    }
  });

  it('has another mood in each act, and bosses get fuller', () => {
    const deep = (act: number) => [0, 2, 4, 6].map((bar) => Math.round(notesOf({ place: 'map', countdown: 12, act }, bar)[0]!.voices[0]!.from)).join();
    expect(new Set([1, 2, 3].map(deep)).size).toBe(3);
    const count = (secondHalf: boolean) => notesOf({ place: 'boss', act: 1, secondHalf }, 0).length;
    expect(count(true)).toBeGreaterThan(count(false));
    expect(notesOf({ place: 'fight', act: 1 }, 0).length).toBeLessThan(count(false));
  });

  it('only plays notes together that fit: never a half step apart', () => {
    for (const act of [1, 2, 3]) for (let bar = 0; bar < 8; bar++) {
      const plucked = notesOf({ place: 'map', countdown: 12, act }, bar).flatMap(({ voices }) => voices).filter(({ shape }) => shape === 'string').map(({ from }) => Math.round(12 * Math.log2(from / 73.42)));
      for (const a of plucked) for (const b of plucked) expect([1, 11]).not.toContain(Math.abs(a - b) % 12);
    }
  });

  it('fits the place', () => {
    expect(sceneOf(null)).toEqual({ place: 'start' });
    const cfg = configFor('normal');
    const scene = (name: keyof typeof FIXTURES) => sceneOf(seenState(FIXTURES[name](), cfg))?.place ?? null;
    expect([scene('explored'), scene('loot'), scene('fightTurn'), scene('bossHalf'), scene('won')]).toEqual(['map', 'map', 'fight', 'boss', null]);
  });
});

describe('the player', () => {
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('waits for the first tap, keeps volumes, and plans on the clock', () => {
    const started: number[] = [];
    const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime(this: { value: number }, to: number) { this.value = to; } });
    const gains: { gain: { value: number } }[] = [];
    const node = (more = {}) => ({ connect: (next: unknown) => next, disconnect() {}, ...more });
    class FakeAudio {
      state = 'running'; currentTime = 10; sampleRate = 100; destination = node();
      getOutputTimestamp = () => ({ contextTime: 10, performanceTime: performance.now() });
      resume() {} suspend() {}
      createDynamicsCompressor = () => node();
      createGain = () => { const gain = node({ gain: param() }); gains.push(gain as never); return gain; };
      createBuffer = (_: number, length: number) => ({ getChannelData: () => new Float32Array(length) });
      source = () => node({ frequency: param(), playbackRate: param(), start: (at: number) => started.push(at), stop() {} });
      createOscillator = this.source;
      createBufferSource = this.source;
      createConvolver = () => node();
      createBiquadFilter = () => node({ Q: param(), frequency: param() });
    }
    const listeners = new Map<string, () => void>();
    vi.stubGlobal('AudioContext', FakeAudio);
    vi.stubGlobal('window', { addEventListener: (type: string, listener: () => void) => listeners.set(type, listener), removeEventListener() {} });
    vi.stubGlobal('document', { hidden: false, addEventListener() {}, removeEventListener() {} });
    wakeWithInput(() => DEFAULT_SETTINGS);
    playVoices(SOUNDS.good);
    expect([started.length, clock()]).toEqual([0, null]);
    listeners.get('pointerdown')!();
    const now = performance.now();
    playAt(SOUNDS.tick, now + 500);
    expect(started.at(-1)).toBeCloseTo(10.5, 2);
    playAt(SOUNDS.tick, now - 500);
    expect(started).toHaveLength(1);
    setVolumes({ ...DEFAULT_SETTINGS, sound: false });
    // Both channels, each with its echo.
    expect(gains.slice(0, 4).map(({ gain }) => gain.value)).toEqual([0, 0, 0, 0]);
    expect(volumesOf(DEFAULT_SETTINGS).sounds).toBeGreaterThan(volumesOf(DEFAULT_SETTINGS).music);
    vi.useFakeTimers();
    const music = createMusic();
    music.play({ place: 'map', countdown: 0, act: 1 });
    const before = started.length;
    expect(before).toBeGreaterThan(5);
    music.play(null);
    vi.advanceTimersByTime(5000);
    expect(started).toHaveLength(before);
  });
});
