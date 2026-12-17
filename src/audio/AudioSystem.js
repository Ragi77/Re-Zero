/**
 * Audio 100 % procédural (WebAudio) — aucun fichier externe.
 * Sons synthétisés : coups, pas, sorts, interface, ambiance de vent.
 */

export class AudioSystem {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
    this._noiseBuf = null;
    this._windGain = null;
  }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.35;
    this.master.connect(this.ctx.destination);
    this._startAmbient();
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  setEnabled(v) {
    this.enabled = v;
    if (this.master) this.master.gain.value = v ? 0.35 : 0;
  }

  _now() { return this.ctx.currentTime; }

  _noiseBuffer() {
    if (this._noiseBuf) return this._noiseBuf;
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this._noiseBuf = buf;
    return buf;
  }

  /** Rafale de bruit filtrée */
  _noise({ dur = 0.2, freq = 800, q = 1, gain = 0.5, type = 'bandpass', sweepTo = null } = {}) {
    if (!this.ctx || !this.enabled) return;
    const t = this._now();
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer();
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t);
    filter.Q.value = q;
    if (sweepTo !== null) filter.frequency.exponentialRampToValueAtTime(Math.max(20, sweepTo), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  /** Oscillateur enveloppé */
  _tone({ freq = 440, dur = 0.2, type = 'sine', gain = 0.3, slideTo = null, delay = 0 } = {}) {
    if (!this.ctx || !this.enabled) return;
    const t = this._now() + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  play(name, opts = {}) {
    if (!this.ctx || !this.enabled) return;
    const vol = opts.volume !== undefined ? opts.volume : 1;
    switch (name) {
      case 'swing':
        this._noise({ dur: 0.14, freq: 1400, sweepTo: 300, gain: 0.16 * vol, q: 1.2 });
        break;
      case 'hit':
        this._noise({ dur: 0.09, freq: 220, type: 'lowpass', gain: 0.4 * vol });
        this._tone({ freq: 90, slideTo: 40, dur: 0.12, type: 'triangle', gain: 0.25 * vol });
        break;
      case 'crit':
        this._noise({ dur: 0.12, freq: 500, type: 'lowpass', gain: 0.5 * vol });
        this._tone({ freq: 660, slideTo: 110, dur: 0.18, type: 'square', gain: 0.12 * vol });
        break;
      case 'hurt':
        this._tone({ freq: 220, slideTo: 90, dur: 0.22, type: 'sawtooth', gain: 0.16 * vol });
        break;
      case 'step':
        this._noise({ dur: 0.05, freq: 380, type: 'lowpass', gain: 0.06 * vol });
        break;
      case 'jump':
        this._tone({ freq: 280, slideTo: 520, dur: 0.14, type: 'sine', gain: 0.1 * vol });
        break;
      case 'dodge':
        this._noise({ dur: 0.22, freq: 900, sweepTo: 200, gain: 0.12 * vol });
        break;
      case 'pickup':
        this._tone({ freq: 660, dur: 0.09, type: 'sine', gain: 0.14 * vol });
        this._tone({ freq: 990, dur: 0.12, type: 'sine', gain: 0.12 * vol, delay: 0.07 });
        break;
      case 'levelup':
        [523, 659, 784, 1046].forEach((f, i) =>
          this._tone({ freq: f, dur: 0.22, type: 'triangle', gain: 0.16, delay: i * 0.09 }));
        break;
      case 'quest':
        [784, 988, 1175].forEach((f, i) =>
          this._tone({ freq: f, dur: 0.3, type: 'sine', gain: 0.14, delay: i * 0.12 }));
        break;
      case 'death':
        this._tone({ freq: 160, slideTo: 45, dur: 1.0, type: 'sawtooth', gain: 0.2 });
        this._noise({ dur: 0.7, freq: 300, type: 'lowpass', gain: 0.25 });
        break;
      case 'return':
        this._tone({ freq: 110, slideTo: 220, dur: 1.4, type: 'sine', gain: 0.22 });
        this._tone({ freq: 165, slideTo: 330, dur: 1.4, type: 'sine', gain: 0.14, delay: 0.15 });
        this._noise({ dur: 1.2, freq: 2000, sweepTo: 200, gain: 0.1 });
        break;
      case 'boss':
        this._tone({ freq: 82, dur: 1.1, type: 'sawtooth', gain: 0.22 });
        this._tone({ freq: 110, dur: 1.1, type: 'sawtooth', gain: 0.18, delay: 0.2 });
        this._tone({ freq: 123, dur: 0.9, type: 'square', gain: 0.08, delay: 0.4 });
        break;
      case 'slam':
        this._noise({ dur: 0.4, freq: 150, type: 'lowpass', gain: 0.5 });
        this._tone({ freq: 60, slideTo: 30, dur: 0.5, type: 'triangle', gain: 0.35 });
        break;
      case 'ui':
        this._tone({ freq: 520, dur: 0.06, type: 'square', gain: 0.05 });
        break;
      case 'growl':
        this._tone({ freq: 90, slideTo: 60, dur: 0.5, type: 'sawtooth', gain: 0.1 * vol });
        break;
      default:
        break;
    }
  }

  /** Vent ambiant en boucle avec LFO doux */
  _startAmbient() {
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer();
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    filter.Q.value = 0.6;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.05;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.13;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain).connect(filter.frequency);
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    lfo.start();
    this._windGain = gain;
  }
}
