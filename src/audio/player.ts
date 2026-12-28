/** Plays voices on the audio clock. One audio context for the whole game, with a volume for sounds and one for music. */
import type { Settings } from '../store/types.ts';
import type { Voice } from './sounds.ts';

type Channel = 'sounds' | 'music';
interface Desk { audio: AudioContext; channels: Record<Channel, GainNode>; noise: AudioBuffer }

/** So that several sounds at once do not get too loud. */
const LOUDEST = 0.8;
const SILENT = 0.0001;

let desk: Desk | null = null;
/** Browsers stay silent until the first tap or key. Before that, nothing is made. */
let touched = false;

function open(): Desk | null {
  if (!touched || !globalThis.AudioContext) return null;
  if (!desk) {
    const audio = new AudioContext();
    const limit = audio.createDynamicsCompressor();
    limit.connect(audio.destination);
    const channel = () => { const gain = audio.createGain(); gain.connect(limit); return gain; };
    const noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const samples = noise.getChannelData(0);
    // Any fixed row of uneven numbers sounds like air.
    let last = 1;
    for (let i = 0; i < samples.length; i++) { last = (last * 16807) % 2147483647; samples[i] = (last / 2147483647) * 2 - 1; }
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
  for (const name of ['sounds', 'music'] as const) desk.channels[name].gain.setTargetAtTime(volumes[name], desk.audio.currentTime, 0.02);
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
export function placeVoice(audio: BaseAudioContext, out: AudioNode, noise: AudioBuffer, voice: Voice, at: number): AudioScheduledSourceNode {
  const { shape, from, to, seconds, volume, after = 0, rise = 0.004 } = voice;
  const start = at + after;
  const gain = audio.createGain();
  gain.gain.setValueAtTime(SILENT, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(SILENT, volume), start + rise);
  gain.gain.exponentialRampToValueAtTime(SILENT, start + seconds);
  gain.connect(out);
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
  } else {
    const oscillator = audio.createOscillator();
    oscillator.type = shape;
    glide(oscillator.frequency);
    oscillator.connect(gain);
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
