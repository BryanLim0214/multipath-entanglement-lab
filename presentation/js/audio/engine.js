/**
 * Sound for the talk, all synthesized live with Tone.js: no samples, no stock dings.
 * A warm pad sets each act's harmony; glass FM bells and Karplus-Strong plucks are the two data
 * voices (multipath and single path); everything else is foley built from noise and FM:
 * plane launches, landings, joins, phone chirps, the round buzzer, turned-away thuds, dust.
 * Every sound is panned to where its event happens on screen.
 */
const T = () => window.Tone;

// D major pentatonic, the home key. Same request id, same pitch, in both worlds.
const SCALE = ['D', 'E', 'F#', 'A', 'B'];

// Pad chords per scene (open voicings). The data voices sit on top of these.
const CHORDS = {
  s0: ['D2', 'A2', 'D3'],
  s1: ['D2', 'A2', 'E3', 'F#3', 'C#4'],
  s2: ['G2', 'D3', 'A3', 'B3', 'C#4'],
  s3: ['B1', 'F#2', 'C#3', 'D3', 'A3'],
  s4: ['G2', 'D3', 'F#3', 'B3'],
  s5: ['F#2', 'D3', 'A3', 'E4'],
  s6: ['E2', 'B2', 'F#3', 'G3', 'D4'],
  s7: ['B1', 'F#2', 'D3', 'A3'],
  s8: ['A1', 'E2', 'B2', 'D3', 'E3'],
  s9: ['B1', 'F#2', 'D3', 'C#4'],
  s10: ['D2', 'A2', 'E3', 'F#3'],
  s11: ['D2', 'A2', 'F#3', 'A3', 'E4'],
  s12: ['D2', 'A2'],
  dark: ['F#1', 'C#2', 'A2', 'E3'],
  resolve: ['G2', 'D3', 'B3', 'F#4'],
  question: ['B1', 'F#2', 'C#3', 'G3'],
};

/**
 * A pool of mono voices, each with its own panner, used round-robin so every event can sit at
 * its own place in the stereo field.
 */
class VoicePool {
  /**
   * @param {() => object} make Factory for one Tone instrument.
   * @param {number} size Number of voices.
   * @param {object} out Destination node.
   */
  constructor(make, size, out) {
    this.voices = [];
    this.i = 0;
    for (let k = 0; k < size; k++) {
      const panner = new (T().Panner)(0).connect(out);
      const synth = make().connect(panner);
      this.voices.push({ synth, panner });
    }
  }

  /**
   * Play one note.
   * @param {string|number} note Note or frequency.
   * @param {string|number} dur Duration.
   * @param {number} time Tone time.
   * @param {number} pan Pan from -1 to 1.
   * @param {number} vel Velocity 0 to 1.
   */
  play(note, dur, time, pan = 0, vel = 0.8) {
    const v = this.voices[this.i];
    this.i = (this.i + 1) % this.voices.length;
    // Tone needs each voice's events in time order; never schedule before the last one.
    const t = Math.max(time, (v.last || 0) + 0.004);
    v.last = t;
    v.panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), t);
    v.synth.triggerAttackRelease(note, dur, t, vel);
  }
}

/**
 * Create the audio engine. Nothing makes sound until start() runs inside a user gesture.
 * @returns {object} Audio API.
 */
export function createAudio() {
  let ready = false;
  let muted = false;
  let parts = null;
  let currentChord = [];
  let panFn = () => 0;

  /**
   * The night bed: wind made of filtered noise, high-passed so small classroom speakers carry it,
   * plus a quiet airy fifth an octave up. A storm level opens the wind and adds gusts.
   * @param {object} Tone Tone.js.
   * @param {object} master Master bus.
   * @param {object} verbSend Reverb send.
   * @returns {object} Night bed controls.
   */
  function buildNight(Tone, master, verbSend) {
    const wind = new Tone.Noise({ type: 'pink', volume: -38 });
    const hp = new Tone.Filter({ type: 'highpass', frequency: 120, Q: 0.5 });
    const lp = new Tone.Filter({ type: 'lowpass', frequency: 700, Q: 0.7 });
    const gust = new Tone.LFO({ frequency: 0.07, min: 420, max: 1100 }).start();
    gust.connect(lp.frequency);
    const gain = new Tone.Gain(0).connect(master);
    wind.chain(hp, lp, gain);
    lp.connect(verbSend);
    const air = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 6, decay: 1, sustain: 1, release: 8 }, volume: -40 }).connect(verbSend);
    const air2 = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 7, decay: 1, sustain: 1, release: 8 }, volume: -43 }).connect(verbSend);
    return { wind, gain, lp, gust, air, air2, on: false };
  }

  /** Build the whole graph. Called once, after Tone.start(). */
  async function build() {
    const Tone = T();
    const limiter = new Tone.Limiter(-1.5).toDestination();
    const comp = new Tone.Compressor({ threshold: -20, ratio: 3, attack: 0.02, release: 0.3 }).connect(limiter);
    const master = new Tone.Gain(0.85).connect(comp);
    const reverb = new Tone.Reverb({ decay: 7.5, preDelay: 0.04, wet: 1 });
    await reverb.ready;
    reverb.connect(master);
    const verbSend = new Tone.Gain(0.42).connect(reverb);
    const delay = new Tone.FeedbackDelay({ delayTime: '8n.', feedback: 0.28, wet: 1 }).connect(verbSend);
    const delaySend = new Tone.Gain(0.16).connect(delay);
    // Dry bus that also feeds the sends.
    const bus = new Tone.Gain(1);
    bus.connect(master); bus.connect(verbSend); bus.connect(delaySend);

    const pad = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'fatsawtooth', count: 3, spread: 22 },
      envelope: { attack: 3.5, decay: 1, sustain: 0.85, release: 6 },
      volume: -30,
    });
    const padFilter = new Tone.Filter({ type: 'lowpass', frequency: 900, rolloff: -24, Q: 0.6 });
    const padLfo = new Tone.LFO({ frequency: 0.05, min: 600, max: 1300 }).start();
    padLfo.connect(padFilter.frequency);
    pad.connect(padFilter);
    padFilter.connect(master); padFilter.connect(verbSend);

    const bell = () => new Tone.FMSynth({
      harmonicity: 3.01, modulationIndex: 11, oscillator: { type: 'sine' },
      envelope: { attack: 0.002, decay: 2.2, sustain: 0, release: 2.5 },
      modulation: { type: 'sine' }, modulationEnvelope: { attack: 0.002, decay: 0.35, sustain: 0, release: 0.4 },
      volume: -17,
    });
    const glass = () => new Tone.FMSynth({
      harmonicity: 5.07, modulationIndex: 3.2, oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.45, sustain: 0, release: 0.6 },
      modulationEnvelope: { attack: 0.001, decay: 0.12, sustain: 0, release: 0.2 },
      volume: -24,
    });
    const pluck = () => new Tone.PluckSynth({ attackNoise: 1.1, dampening: 3200, resonance: 0.94, volume: -11 });
    const thud = () => new Tone.MembraneSynth({ pitchDecay: 0.09, octaves: 5, envelope: { attack: 0.002, decay: 0.55, sustain: 0, release: 0.4 }, volume: -12 });
    const sour = () => new Tone.FMSynth({ harmonicity: 1.06, modulationIndex: 6, envelope: { attack: 0.004, decay: 0.5, sustain: 0, release: 0.3 }, volume: -27 });
    const chirp = () => new Tone.FMSynth({ harmonicity: 2, modulationIndex: 8, envelope: { attack: 0.002, decay: 0.06, sustain: 0, release: 0.05 }, volume: -26 });

    const noiseVoice = (type, filterType, freq, q, vol) => () => {
      const n = new Tone.NoiseSynth({ noise: { type }, envelope: { attack: 0.005, decay: 0.2, sustain: 0, release: 0.1 }, volume: vol });
      const f = new Tone.Filter({ type: filterType, frequency: freq, Q: q });
      n.connect(f);
      // Expose the filter so callers can sweep it.
      return { connect: (d) => { f.connect(d); return n; }, n, f };
    };

    /**
     * A pool of noise voices with their own filters (whooshes, ticks, crackles).
     * @param {Function} make Factory from noiseVoice.
     * @param {number} size Pool size.
     * @returns {object} Pool with play(dur, time, pan, opts).
     */
    function noisePool(make, size) {
      const voices = [];
      let i = 0;
      for (let k = 0; k < size; k++) {
        const panner = new Tone.Panner(0).connect(bus);
        const v = make();
        v.connect(panner);
        voices.push({ ...v, panner });
      }
      return {
        play(dur, time, pan = 0, o = {}) {
          const v = voices[i]; i = (i + 1) % voices.length;
          const t = Math.max(time, (v.last || 0) + 0.004);
          v.last = t + dur;
          v.panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), t);
          if (o.from) { v.f.frequency.setValueAtTime(o.from, t); v.f.frequency.exponentialRampToValueAtTime(o.to, t + dur); }
          v.n.envelope.attack = o.attack ?? 0.005;
          v.n.envelope.decay = o.decay ?? dur;
          v.n.triggerAttackRelease(dur, t, o.vel ?? 0.8);
        },
      };
    }

    const sub = new Tone.MembraneSynth({ pitchDecay: 0.6, octaves: 3, envelope: { attack: 0.01, decay: 3.5, sustain: 0, release: 2 }, volume: -8 }).connect(bus);
    const buzzer = new Tone.Synth({ oscillator: { type: 'square' }, envelope: { attack: 0.01, decay: 0.1, sustain: 0.9, release: 0.25 }, volume: -24 });
    const buzzFilter = new Tone.Filter({ type: 'lowpass', frequency: 700, Q: 2 });
    const trem = new Tone.Tremolo({ frequency: 22, depth: 0.9 }).start();
    buzzer.chain(buzzFilter, trem, bus);
    const glideA = new Tone.Synth({ oscillator: { type: 'sine' }, portamento: 0.32, envelope: { attack: 0.02, decay: 0.2, sustain: 0.7, release: 1.2 }, volume: -15 }).connect(bus);
    const glideB = new Tone.Synth({ oscillator: { type: 'sine' }, portamento: 0.32, envelope: { attack: 0.02, decay: 0.2, sustain: 0.7, release: 1.2 }, volume: -15 }).connect(bus);

    parts = {
      Tone, master, pad, padFilter, padLfo, sub, buzzer, glideA, glideB,
      bells: new VoicePool(bell, 10, bus),
      glass: new VoicePool(glass, 10, bus),
      plucks: new VoicePool(pluck, 8, bus),
      thuds: new VoicePool(thud, 4, bus),
      sours: new VoicePool(sour, 4, bus),
      chirps: new VoicePool(chirp, 4, bus),
      whoosh: noisePool(noiseVoice('pink', 'bandpass', 900, 1.4, -20), 6),
      ticks: noisePool(noiseVoice('white', 'bandpass', 4200, 3, -26), 6),
      crackle: noisePool(noiseVoice('white', 'highpass', 2500, 0.7, -19), 4),
      rumble: noisePool(noiseVoice('brown', 'lowpass', 300, 0.8, -16), 2),
      night: buildNight(Tone, master, verbSend),
    };
  }

  /** @param {number} deg Scale degree (any integer). @param {number} oct Base octave. @returns {string} Note. */
  function note(deg, oct) {
    const d = ((deg % SCALE.length) + SCALE.length) % SCALE.length;
    return `${SCALE[d]}${oct + Math.floor(deg / SCALE.length)}`;
  }

  const now = () => T().now();
  const lastSingle = new Map();
  /**
   * A safe start time for a single (non-pooled) instrument: never before its last event.
   * @param {object} inst Instrument.
   * @param {number} t Wanted time.
   * @param {number} [hold] How long the event occupies the instrument.
   * @returns {number} Time to use.
   */
  const slot = (inst, t, hold = 0.01) => { const s = Math.max(t, (lastSingle.get(inst) || 0) + 0.004); lastSingle.set(inst, s + hold); return s; };
  const live = () => ready && !muted && parts;

  const api = {
    /** Allow audio and build the graph. Must run inside a click or key handler. */
    async start() {
      if (ready) return;
      if (!window.Tone) {
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = 'vendor/tone/Tone.js';
          s.onload = resolve; s.onerror = () => reject(new Error('Tone.js failed to load'));
          document.head.appendChild(s);
        });
      }
      await T().start();
      await build();
      ready = true;
    },
    /** @returns {boolean} Whether sound is on. */
    isOn: () => ready && !muted,
    /** @param {number} db Change the master volume by this many decibels (keys - and =). */
    volume(db) { if (!parts) return; const g = parts.master.gain; g.value = Math.max(0.05, Math.min(2.5, g.value * 10 ** (db / 20))); },
    /**
     * Start or stop the night bed (wind and air).
     * @param {boolean} on On or off.
     */
    night(on) {
      if (!live()) return;
      const n = parts.night;
      const t = now();
      if (on && !n.on) { n.wind.start(t); n.gain.gain.rampTo(1, 4); n.air.triggerAttack('A4', t); n.air2.triggerAttack('E5', t + 1); n.on = true; }
      if (!on && n.on) { n.gain.gain.rampTo(0, 3); n.air.triggerRelease(t); n.air2.triggerRelease(t); n.on = false; }
    },
    /** @param {number} k Storm level 0 (clear) to 1 (storm): opens the wind and speeds the gusts. */
    storm(k) {
      if (!live()) return;
      const n = parts.night;
      n.wind.volume.rampTo(-38 + 16 * k, 1.5);
      n.gust.frequency.rampTo(0.07 + 0.5 * k, 1.5);
      n.gust.max = 1100 + 2600 * k;
    },
    /** Toggle mute. @returns {boolean} New muted state. */
    toggleMute() { muted = !muted; if (window.Tone) T().getDestination().mute = muted; return muted; },
    /** @param {(pos:object)=>number} fn Maps a world position to a pan value. */
    setPanner(fn) { panFn = fn; },
    note,
    /**
     * Change the pad to a named chord.
     * @param {string} name Chord name (scene id or a mood).
     */
    chord(name) {
      if (!live()) return;
      const next = CHORDS[name];
      if (!next) return;
      const t = slot(parts.pad, now(), 0.06);
      if (currentChord.length) parts.pad.triggerRelease(currentChord, t);
      parts.pad.triggerAttack(next, t + 0.05, 0.6);
      currentChord = next;
    },
    /** @param {string} id Scene id; sets the act's harmony. */
    scene(id) { api.chord(id); },
    /** Release the pad (silence for dramatic pauses). */
    hush() { if (!live() || !currentChord.length) return; parts.pad.triggerRelease(currentChord, slot(parts.pad, now())); currentChord = []; },
    /** @param {number} b Brightness 0 to 1 (luck dial): opens the pad filter. */
    brightness(b) { if (!live()) return; parts.padLfo.min = 350 + b * 900; parts.padLfo.max = 700 + b * 2200; },

    /**
     * Play a named sound effect at a world position.
     * @param {string} name Effect name.
     * @param {object} [pos] World position (for panning).
     * @param {object} [o] Extra options: deg (scale degree), oct, delay (s), vel.
     */
    sfx(name, pos, o = {}) {
      if (!live()) return;
      const t = now() + (o.delay || 0) + 0.01;
      const pan = pos ? panFn(pos) : (o.pan || 0);
      const vel = o.vel ?? 0.8;
      switch (name) {
        case 'pairBorn':
          parts.bells.play('D4', '2n', t, -0.1, 0.7);
          parts.bells.play('A4', '2n', t + 0.03, 0.1, 0.6);
          break;
        case 'pairSplit':
          parts.bells.play('D5', '1n', t, -0.75, 0.55);
          parts.bells.play('A5', '1n', t + 0.08, 0.75, 0.5);
          break;
        case 'titleHit':
          parts.sub.triggerAttackRelease('D1', '1n', slot(parts.sub, t), 0.9);
          parts.rumble.play(2.6, t, 0, { attack: 0.01, decay: 2.6, vel: 0.6 });
          parts.bells.play('D4', '1n', t + 0.12, -0.2, 0.45);
          parts.bells.play('A4', '1n', t + 0.2, 0.2, 0.4);
          break;
        case 'milestone':
          parts.bells.play(note(o.deg ?? 0, o.oct ?? 4), '1n', t, pan, vel * 0.8);
          parts.sub.triggerAttackRelease(note(o.deg ?? 0, 1), '2n', slot(parts.sub, t), 0.25);
          break;
        case 'flight':
          parts.whoosh.play(o.dur ?? 2.4, t, 0, { from: 220, to: 2400, attack: (o.dur ?? 2.4) * 0.55, decay: (o.dur ?? 2.4) * 0.45, vel: 0.5 });
          break;
        case 'cityTap':
          parts.glass.play(note(o.deg ?? 0, 6), '16n', t, pan, 0.5);
          break;
        case 'launch':
          parts.whoosh.play(0.32, t, pan, { from: 700, to: 3800, attack: 0.04, decay: 0.28, vel: 0.35 });
          break;
        case 'land':
          parts.glass.play(note(o.deg ?? 0, 6), '16n', t, pan, 0.55);
          break;
        case 'miss':
          parts.whoosh.play(0.6, t, pan, { from: 1800, to: 180, attack: 0.02, decay: 0.58, vel: 0.22 });
          break;
        case 'buzzer':
          parts.buzzer.triggerAttackRelease('A2', 0.55, slot(parts.buzzer, t, 0.6), 0.7);
          break;
        case 'evaporate':
          for (let k = 0; k < 7; k++) parts.glass.play(note(12 - k, 5), '16n', t + k * 0.07, pan + (k % 2 ? 0.2 : -0.2), 0.35 - k * 0.03);
          break;
        case 'join': {
          const tj = slot(parts.glideA, t, 1.0);
          lastSingle.set(parts.glideB, tj + 1.0);
          parts.glideA.triggerAttack('D5', tj, 0.6);
          parts.glideB.triggerAttack('A5', tj, 0.6);
          parts.glideB.setNote('D5', tj + 0.35);
          parts.glideA.triggerRelease(tj + 0.9);
          parts.glideB.triggerRelease(tj + 0.9);
          parts.ticks.play(0.02, t + 0.4, pan, { vel: 0.9 });
          parts.bells.play('D6', '4n', t + 0.42, pan, 0.4);
          break;
        }
        case 'chirp':
          parts.chirps.play('A6', '32n', t, pan, 0.6);
          parts.chirps.play('E7', '32n', t + 0.07, pan, 0.5);
          break;
        case 'served':
          (o.voice === 'sp' ? parts.plucks : parts.bells).play(note(o.deg ?? 0, o.voice === 'sp' ? 3 : 5), o.voice === 'sp' ? '8n' : '4n', t, pan, vel);
          break;
        case 'blocked':
          parts.thuds.play(o.voice === 'sp' ? 'E1' : 'D1', '8n', t, pan, 0.75);
          parts.sours.play(o.voice === 'sp' ? 'F2' : 'D#2', '8n', t + 0.01, pan, 0.6);
          break;
        case 'tick':
          parts.ticks.play(0.025, t, pan, { vel });
          break;
        case 'slip':
          parts.ticks.play(0.012, t, pan, { vel: 0.9 });
          parts.thuds.play('A2', '32n', t, pan, 0.25);
          break;
        case 'crackle':
          for (let k = 0; k < 4; k++) parts.crackle.play(0.02 + Math.random() * 0.03, t + k * (0.03 + Math.random() * 0.05), pan, { vel: 0.5 });
          break;
        case 'match':
          parts.glass.play(note(o.deg ?? 3, 6), '32n', t, -0.6, 0.45);
          parts.glass.play(note(o.deg ?? 3, 6), '32n', t + 0.012, 0.6, 0.45);
          break;
        case 'rise':
          parts.bells.play(note(o.deg ?? 0, o.oct ?? 4), '2n', t, pan, vel * 0.7);
          break;
        case 'question':
          parts.bells.play('B4', '2n', t, -0.2, 0.5);
          parts.bells.play('F5', '2n', t + 0.45, 0.2, 0.45);
          break;
        case 'answer':
          parts.bells.play('B4', '2n', t, -0.2, 0.5);
          parts.bells.play('F#5', '2n', t + 0.3, 0.1, 0.5);
          parts.bells.play('B5', '1n', t + 0.6, 0.2, 0.45);
          break;
        case 'cardHit':
          parts.sub.triggerAttackRelease('D1', '2n', slot(parts.sub, t), 0.45);
          parts.bells.play('D4', '1n', t + 0.02, -0.25, 0.42);
          parts.bells.play('A4', '1n', t + 0.06, 0.25, 0.38);
          parts.glass.play('E7', '16n', t + 0.1, 0, 0.25);
          break;
        case 'letterbox':
          parts.sub.triggerAttackRelease('A0', '1n', slot(parts.sub, t, 1.5), 0.8);
          parts.rumble.play(1.8, t, 0, { attack: 0.05, decay: 1.8, vel: 0.5 });
          break;
        case 'hero':
          parts.bells.play('D5', '2n', t, pan, 0.6);
          parts.bells.play('A5', '1n', t + 0.22, pan, 0.55);
          break;
        case 'gold':
          parts.bells.play('A6', '1n', t, pan, 0.4);
          parts.bells.play('E7', '1n', t + 0.25, pan, 0.3);
          break;
        default:
          break;
      }
    },
    /** @returns {object|null} The Tone parts, for the backup recorder. */
    parts: () => parts,
  };
  return api;
}
