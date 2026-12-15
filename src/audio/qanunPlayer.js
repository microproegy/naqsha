/**
 * Oriental Islamic Qanun (آلة القانون الشرقي) High-Volume Polyphonic Web Audio Synthesizer
 * Tuned in authentic Arabic Maqam Hijaz on D (D - Eb - F# - G - A - Bb - C - D)
 * Features:
 *  - Triple-unison plucked string courses (characteristic rich Qanun shimmer)
 *  - Bright tortoiseshell plectrum (ريشة القانون) attack transient
 *  - Wooden soundboard EQ formant + lush hall/mosque convolution reverb
 *  - High-output DynamicsCompressor + loud master gain for clear tablet speakers
 *  - 100% local synthesis, zero external audio files or API calls.
 */

// Maqam Hijaz (D4 base) + lower bass drone strings (D3, A3) + upper octave (D5–A5)
const HIJAZ_NOTES = {
  D3: 146.83,
  A3: 220.00,
  D4: 293.66,
  Eb4: 311.13,   // Hijaz 2nd
  Fs4: 369.99,   // Hijaz augmented 3rd
  G4: 392.00,
  A4: 440.00,
  Bb4: 466.16,
  C5: 523.25,
  D5: 587.33,
  Eb5: 622.25,
  Fs5: 739.99,
  G5: 783.99,
  A5: 880.00,
};

// Expressive Islamic Oriental Qanun Taqsim & Melody (~5.6 seconds, timed to the Thuluth splash!)
const QANUN_MELODY = [
  // Opening golden Qanun arpeggio sweep (glissando on Maqam Hijaz)
  { t: 0.02, n: 'D3', d: 2.2, v: 0.95 },
  { t: 0.06, n: 'A3', d: 2.0, v: 0.85 },
  { t: 0.11, n: 'D4', d: 1.8, v: 0.92 },
  { t: 0.16, n: 'Fs4', d: 1.6, v: 0.90 },
  { t: 0.22, n: 'A4', d: 1.7, v: 0.95 },
  { t: 0.28, n: 'D5', d: 1.9, v: 1.00 },

  // Phrase 1: Bismillah descending Hijaz ornament + tremolo (رشّ القانون)
  { t: 0.55, n: 'A4', d: 0.7, v: 0.92 },
  { t: 0.63, n: 'Bb4', d: 0.45, v: 0.88 },
  { t: 0.74, n: 'A4', d: 0.5, v: 0.92 },
  { t: 0.84, n: 'G4', d: 0.5, v: 0.90 },
  { t: 0.96, n: 'Fs4', d: 1.1, v: 0.96 },
  { t: 1.03, n: 'Fs4', d: 0.9, v: 0.82 }, // rapid Qanun double-pluck
  { t: 1.24, n: 'Eb4', d: 0.65, v: 0.88 },
  { t: 1.40, n: 'D4', d: 1.4, v: 0.98 },
  { t: 1.40, n: 'D3', d: 1.6, v: 0.88 },

  // Phrase 2: Monumental ascent for "اقرأ باسم ربك الذي خلق"
  { t: 1.78, n: 'D4', d: 0.55, v: 0.90 },
  { t: 1.92, n: 'Fs4', d: 0.55, v: 0.94 },
  { t: 2.06, n: 'G4', d: 0.65, v: 0.95 },
  { t: 2.22, n: 'A4', d: 1.1, v: 1.00 },
  { t: 2.22, n: 'A3', d: 1.2, v: 0.85 },
  { t: 2.48, n: 'Bb4', d: 0.55, v: 0.94 },
  { t: 2.62, n: 'C5', d: 0.55, v: 0.96 },
  { t: 2.78, n: 'D5', d: 1.25, v: 1.00 },
  { t: 2.86, n: 'D5', d: 1.1, v: 0.86 }, // Qanun tremolo shimmer
  { t: 2.94, n: 'D5', d: 1.0, v: 0.80 },

  // Phrase 3: Noble Hijaz Peak (Eb5 -> Fs5 -> Eb5 -> D5 -> C5 -> Bb4 -> A4)
  { t: 3.16, n: 'Eb5', d: 0.5, v: 0.95 },
  { t: 3.30, n: 'Fs5', d: 0.75, v: 1.00 },
  { t: 3.52, n: 'Eb5', d: 0.45, v: 0.90 },
  { t: 3.66, n: 'D5', d: 0.65, v: 0.96 },
  { t: 3.84, n: 'C5', d: 0.5, v: 0.90 },
  { t: 3.98, n: 'Bb4', d: 0.5, v: 0.90 },
  { t: 4.12, n: 'A4', d: 1.05, v: 0.98 },
  { t: 4.12, n: 'D3', d: 1.6, v: 0.88 },

  // Closing Spiritual Cadence (G4 -> Fs4 -> Eb4 -> D4 + resonant Hijaz chord)
  { t: 4.44, n: 'G4', d: 0.5, v: 0.90 },
  { t: 4.58, n: 'Fs4', d: 0.75, v: 0.95 },
  { t: 4.78, n: 'Eb4', d: 0.6, v: 0.90 },
  { t: 4.96, n: 'D4', d: 2.1, v: 1.00 },
  { t: 4.98, n: 'A4', d: 2.0, v: 0.90 },
  { t: 5.01, n: 'D5', d: 2.1, v: 0.95 },
  { t: 4.96, n: 'D3', d: 2.2, v: 0.95 },
];

export class QanunPlayer {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isPlaying = false;
    this.hasStartedMelody = false;
    this.reverbBuffer = null;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // Loud high-headroom mastering chain (Compressor + Master Gain)
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 12;
      comp.ratio.value = 4;
      comp.attack.value = 0.003;
      comp.release.value = 0.18;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1.35; // High, rich, non-clipping tablet volume

      // Warm hall reverb impulse
      this.convolver = this.ctx.createConvolver();
      this.convolver.buffer = this._createReverbImpulse(2.1, 2.4);
      this.wetGain = this.ctx.createGain();
      this.wetGain.gain.value = 0.34;
      this.dryGain = this.ctx.createGain();
      this.dryGain.gain.value = 0.92;

      this.dryGain.connect(this.masterGain);
      this.convolver.connect(this.wetGain);
      this.wetGain.connect(this.masterGain);
      this.masterGain.connect(comp);
      comp.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  _createReverbImpulse(duration, decay) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * duration);
    const buf = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  /**
   * Plucks a single realistic Qanun triple-string course at `when` seconds.
   */
  _pluckString(freq, when, duration, velocity = 0.9) {
    const ctx = this.ctx;
    if (!ctx) return;

    const noteGain = ctx.createGain();
    noteGain.gain.setValueAtTime(0.0001, when);
    noteGain.gain.linearRampToValueAtTime(velocity * 0.42, when + 0.005);
    noteGain.gain.exponentialRampToValueAtTime(velocity * 0.16, when + 0.14);
    noteGain.gain.exponentialRampToValueAtTime(0.0008, when + duration);

    // Bright Qanun plectrum resonant filter sweep
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 2.4;
    filter.frequency.setValueAtTime(Math.min(9500, freq * 11), when);
    filter.frequency.exponentialRampToValueAtTime(Math.max(700, freq * 2.4), when + Math.min(duration, 0.75));

    // Qanun wooden bridge warmth peak around 1.2 kHz
    const bodyPeak = ctx.createBiquadFilter();
    bodyPeak.type = 'peaking';
    bodyPeak.frequency.value = 1180;
    bodyPeak.Q.value = 1.6;
    bodyPeak.gain.value = 4.5;

    filter.connect(bodyPeak);
    bodyPeak.connect(noteGain);
    noteGain.connect(this.dryGain);
    noteGain.connect(this.convolver);

    // 3 slightly detuned unison strings (just like real 3-string Qanun courses!)
    const detunes = [-4.5, 0, 4.5];
    const waves = ['sawtooth', 'triangle', 'sawtooth'];
    detunes.forEach((cents, idx) => {
      const osc = ctx.createOscillator();
      osc.type = waves[idx];
      osc.frequency.setValueAtTime(freq, when);
      osc.detune.setValueAtTime(cents, when);

      const subGain = ctx.createGain();
      subGain.gain.value = idx === 1 ? 0.55 : 0.28;
      osc.connect(subGain);
      subGain.connect(filter);

      osc.start(when);
      osc.stop(when + duration + 0.06);
    });

    // Metallic plectrum (ريشة) crisp transient pluck noise
    const clickLen = Math.floor(ctx.sampleRate * 0.018);
    const noiseBuf = ctx.createBuffer(1, clickLen, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < clickLen; i++) {
      nd[i] = (Math.random() * 2 - 1) * (1 - i / clickLen);
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = Math.min(6000, freq * 6);
    hp.Q.value = 1.8;
    const clickGain = ctx.createGain();
    clickGain.gain.value = velocity * 0.28;
    noiseSrc.connect(hp);
    hp.connect(clickGain);
    clickGain.connect(this.dryGain);
    noiseSrc.start(when);
  }

  /**
   * Attempts to start the Oriental Qanun melody immediately.
   * Returns true if AudioContext is running, false if waiting for user tap unlock.
   */
  async playMelody() {
    const ctx = this._ensureContext();
    if (!ctx) return false;
    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
    } catch {
      return false;
    }
    if (ctx.state !== 'running') return false;
    if (this.hasStartedMelody) return true;

    this.hasStartedMelody = true;
    this.isPlaying = true;
    const start = ctx.currentTime + 0.04;
    for (const ev of QANUN_MELODY) {
      const freq = HIJAZ_NOTES[ev.n];
      if (freq) this._pluckString(freq, start + ev.t, ev.d, ev.v);
    }
    return true;
  }

  stop() {
    this.isPlaying = false;
    this.hasStartedMelody = false;
    if (this.ctx && this.masterGain) {
      try {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.0001, now, 0.12);
        setTimeout(() => {
          if (!this.isPlaying && this.ctx) {
            this.ctx.close().catch(() => {});
            this.ctx = null;
            this.masterGain = null;
          }
        }, 450);
      } catch {
        // ignore
      }
    }
  }
}
