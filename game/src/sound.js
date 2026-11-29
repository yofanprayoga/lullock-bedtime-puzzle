// Sound only: a soft two-tone hum made with the Web Audio API, no audio files and no
// network. The hum starts on the player's first gesture (browsers block sound before one)
// and quiets gradually as stars are settled, so the session gets quieter as it gets dimmer.
// A settled star answers with a soft high chime; a plain tile answers with a low murmur.

import { HUM } from './config.js';

export function createSound() {
  let context = null;
  let master = null;
  let oscillators = [];
  let muted = false;
  let started = false;

  function start() {
    if (started) return;
    started = true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = muted ? 0 : HUM.startGain;
      master.connect(context.destination);
      // Two detuned sine tones a fifth apart, through a low-pass filter: a warm bedtime hum.
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      filter.connect(master);
      for (const frequency of [174.61, 261.63]) {
        const oscillator = context.createOscillator();
        oscillator.type = 'sine';
        oscillator.frequency.value = frequency;
        oscillator.connect(filter);
        oscillator.start();
        oscillators.push(oscillator);
      }
    } catch {
      context = null;
      master = null;
    }
  }

  /** Set the hum's level from the session's dimming: 0 is bright, 1 is the dimmest end. */
  function setQuiet(dim) {
    if (!context || !master) return;
    const gain = HUM.startGain + (HUM.endGain - HUM.startGain) * dim;
    master.gain.setTargetAtTime(muted ? 0 : gain, context.currentTime, 0.8);
  }

  function chime(high) {
    if (!context || !master || muted) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = high ? 523.25 : 196.0;
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(high ? 0.09 : 0.05, context.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 1.6);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start();
    oscillator.stop(context.currentTime + 1.7);
  }

  function toggleMute() {
    muted = !muted;
    if (master && context) master.gain.setTargetAtTime(muted ? 0 : HUM.startGain, context.currentTime, 0.1);
    return muted;
  }

  return { start, setQuiet, chime, toggleMute };
}
