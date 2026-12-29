/** Plays voices on the audio clock. One audio context for the whole game, with a volume for sounds and one for music. */
import type { Settings } from '../store/types.ts';
import type { Voice } from './sounds.ts';

type Channel = 'sounds' | 'music';
/** Where a voice goes: straight out, and into the echo of the hall. */
interface Way { out: AudioNode; hall?: AudioNode }
interface Desk { audio: AudioContext; channels: Record<Channel, { out: GainNode; hall: GainNode }>; noise: AudioBuffer }

/** So that several sounds at once do not get too loud. */
const LOUDEST = 0.8;
const SILENT = 0.0001;

let desk: Desk | null = null;
/** Browsers stay silent until the first tap or key. Before that, nothing is made. */
let touched = false;

/** Any fixed row of uneven numbers sounds like air. */
function fillWithAir(samples: Float32Array, start = 1): void {
  let last = start;
  for (let i = 0; i < samples.length; i++) { last = (last * 16807) % 2147483647; samples[i] = (last / 2147483647) * 2 - 1; }
}

/** How a hall of stone answers a clap: air that fades within 2 seconds and gets darker, a little different for each ear. */
export function hallOf(audio: BaseAudioContext): AudioBuffer {
  const [seconds, ears] = [2.2, 2];
  const buffer = audio.createBuffer(ears, Math.round(audio.sampleRate * seconds), audio.sampleRate);
  for (let ear = 0; ear < ears; ear++) {
    const samples = buffer.getChannelData(ear);
    fillWithAir(samples, ear + 1);
    let smooth = 0;
    for (let i = 0; i < samples.length; i++) {
      const share = i / samples.length;
      smooth += (samples[i]! - smooth) * (0.5 - 0.42 * share);
      samples[i] = smooth * (1 - share) ** 3.2;
    }
  }
  return buffer;
}

/** The tones inside one stroke: how high above the first, how loud, and after how many seconds they are almost gone. */
const TONES: Record<'string' | 'metal', [ratio: number, loud: number, seconds: number][]> = {
  string: Array.from({ length: 10 }, (_, i): [number, number, number] => { const n = i + 1; return [n * Math.sqrt(1 + 0.0004 * n * n), Math.abs(Math.sin(n * Math.PI * 0.18)) / n, 2.4 / n ** 0.8]; }),
  // Not multiples of each other. That is what sounds like metal.
  metal: [[1, 1, 3], [2, 0.35, 2.2], [2.76, 0.6, 1.6], [3.9, 0.25, 1], [5.4, 0.35, 0.6], [8.93, 0.15, 0.25]],
};
const STRUCK = { rate: 22050, seconds: 3.5 };
/** Made once for each pitch. */
const struck = new WeakMap<BaseAudioContext, Map<string, AudioBuffer>>();
/** A string that is plucked, or metal that is struck, as samples. */
export function struckOf(audio: BaseAudioContext, shape: 'string' | 'metal', pitch: number): AudioBuffer {
  let known = struck.get(audio);
  if (!known) struck.set(audio, known = new Map());
  const name = `${shape} ${pitch}`;
  const old = known.get(name);
  if (old) return old;
  const { rate, seconds } = STRUCK;
  const buffer = audio.createBuffer(1, rate * seconds, rate);
  const samples = buffer.getChannelData(0);
  // High tones fade sooner.
  const lasting = Math.min(1.4, (220 / pitch) ** 0.35);
  let sum = 0;
  for (const [ratio, loud, fades] of TONES[shape]) {
    if (pitch * ratio > rate * 0.45) continue;
    sum += loud;
    // A sine that fades, each sample made from the 2 before it.
    const turn = (2 * Math.PI * pitch * ratio) / rate;
    const less = Math.exp(-5 / (fades * lasting * rate));
    let [before, now] = [0, loud * Math.sin(turn)];
    const [one, two] = [2 * less * Math.cos(turn), -less * less];
    for (let i = 1; i < samples.length; i++) { samples[i]! += now; [before, now] = [now, one * now + two * before]; }
  }
  for (let i = 0; i < samples.length; i++) samples[i]! /= sum * 0.7;
  known.set(name, buffer);
  return buffer;
}

function open(): Desk | null {
  if (!touched || !globalThis.AudioContext) return null;
  if (!desk) {
    const audio = new AudioContext();
    const limit = audio.createDynamicsCompressor();
    limit.connect(audio.destination);
    const hall = audio.createConvolver();
    hall.buffer = hallOf(audio);
    hall.connect(limit);
    const gainTo = (next: AudioNode) => { const gain = audio.createGain(); gain.connect(next); return gain; };
    const channel = () => ({ out: gainTo(limit), hall: gainTo(hall) });
    const noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    fillWithAir(noise.getChannelData(0));
    desk = { audio, channels: { sounds: channel(), music: channel() }, noise };
  }
  return desk;
}

export const volumesOf = ({ sound, effectsVolume, musicVolume }: Settings): Record<Channel, number> =>
  ({ sounds: sound ? effectsVolume * LOUDEST : 0, music: sound ? musicVolume * LOUDEST : 0 });

/** Call it when the settings change. */
export function setVolumes(settings: Settings): void {
  if (!desk) return;
  const volumes = volumesOf(settings);
  for (const name of ['sounds', 'music'] as const) for (const { gain } of Object.values(desk.channels[name])) gain.setTargetAtTime(volumes[name], desk.audio.currentTime, 0.02);
}

/** Starts the sound with the first tap or key, and stops it while the page is hidden. Returns how to undo it. */
export function wakeWithInput(settings: () => Settings): () => void {
  const wake = () => {
    touched = true;
    const opened = open();
    if (!opened) return;
    setVolumes(settings());
    if (opened.audio.state === 'suspended' && !document.hidden) void opened.audio.resume();
  };
  const onHide = () => { if (desk) void (document.hidden ? desk.audio.suspend() : desk.audio.resume()); };
  const inputs = ['pointerdown', 'keydown'] as const;
  for (const input of inputs) window.addEventListener(input, wake);
  document.addEventListener('visibilitychange', onHide);
  return () => {
    for (const input of inputs) window.removeEventListener(input, wake);
    document.removeEventListener('visibilitychange', onHide);
  };
}

/** Puts one voice on the clock of any audio context. Also used to draw sounds without playing them. */
export function placeVoice(audio: BaseAudioContext, { out, hall }: Way, noise: AudioBuffer, voice: Voice, at: number): AudioScheduledSourceNode {
  const { shape, from, to, seconds, volume, after = 0, rise = 0.004, dark, echo = 0 } = voice;
  const start = at + after;
  const gain = audio.createGain();
  gain.gain.setValueAtTime(SILENT, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(SILENT, volume), start + rise);
  gain.gain.exponentialRampToValueAtTime(SILENT, start + seconds);
  gain.connect(out);
  if (hall && echo > 0) {
    const send = audio.createGain();
    send.gain.value = echo;
    gain.connect(send).connect(hall);
  }
  const glide = (pitch: AudioParam) => { pitch.setValueAtTime(from, start); if (to !== from) pitch.exponentialRampToValueAtTime(to, start + seconds); };
  let source: AudioScheduledSourceNode;
  if (shape === 'noise') {
    const air = audio.createBufferSource();
    air.buffer = noise;
    air.loop = true;
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.4;
    glide(filter.frequency);
    air.connect(filter).connect(gain);
    source = air;
  } else if (shape === 'string' || shape === 'metal') {
    const stroke = audio.createBufferSource();
    stroke.buffer = struckOf(audio, shape, from);
    stroke.playbackRate.setValueAtTime(1, start);
    if (to !== from) stroke.playbackRate.exponentialRampToValueAtTime(to / from, start + seconds);
    stroke.connect(gain);
    source = stroke;
  } else {
    const oscillator = audio.createOscillator();
    oscillator.type = shape;
    glide(oscillator.frequency);
    if (dark) {
      const filter = audio.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = dark;
      oscillator.connect(filter).connect(gain);
    } else oscillator.connect(gain);
    source = oscillator;
  }
  source.start(start);
  source.stop(start + seconds + 0.02);
  source.onended = () => gain.disconnect();
  return source;
}

/** Seconds on the audio clock, or null while there is no sound. */
export const clock = (): number | null => (desk && desk.audio.state === 'running' ? desk.audio.currentTime : null);

/**
 * The time on the audio clock for a time of performance.now(). The browser tells how the two belong together.
 * Without that, "now" on both is close enough.
 */
export function audioTimeOf(time: number, audio: Pick<AudioContext, 'currentTime' | 'getOutputTimestamp'>, now = performance.now()): number {
  const { contextTime, performanceTime } = audio.getOutputTimestamp?.() ?? {};
  const [seconds, at] = contextTime && performanceTime ? [contextTime, performanceTime] : [audio.currentTime, now];
  return seconds + (time - at) / 1000;
}

/** Plays voices at a time on the audio clock, or now. Returns how to stop them. */
export function playVoices(voices: Voice[], channel: Channel = 'sounds', at?: number): () => void {
  if (!desk || clock() === null) return () => {};
  const { audio, channels, noise } = desk;
  const start = Math.max(audio.currentTime, at ?? 0);
  const sources = voices.map((voice) => placeVoice(audio, channels[channel], noise, voice, start));
  return () => { for (const source of sources) try { source.stop(); } catch { /* It is over already. */ } };
}

/** Plays voices at a time of performance.now(). What should have begun long ago is left out. */
export function playAt(voices: Voice[], time: number): () => void {
  if (!desk || clock() === null || time < performance.now() - 30) return () => {};
  return playVoices(voices, 'sounds', audioTimeOf(time, desk.audio));
}
