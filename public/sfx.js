(() => {
  'use strict';

  const STORAGE_KEY = 'vampir_sfx_muted';

  class VampirSFX {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.reverbSend = null;
      this.noiseBuffer = null;
      this.muted = this._loadMuted();

      // Unified background ambience/music mode: 'none' | 'landing' | 'lobby' | 'night'
      this.musicMode = 'none';
      this.activeLoop = null; // { mode, bus, stopList, timers }
      this.listeners = new Set();
      this._unlocked = false;
      this._samples = new Map(); // key -> AudioBuffer
      this._sampleLoading = new Set();
      this._activeSamples = new Set(); // active AudioBufferSourceNodes for instant stop on card switch
      this._boundUnlock = () => this.unlock();

      // iOS 17+ Safari: allow Web Audio even when the iPhone hardware mute switch is ON
      this._enableIosPlaybackSession();

      ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'].forEach((evt) => {
        window.addEventListener(evt, this._boundUnlock, { passive: true });
      });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this._stopLoopInternal();
        } else if (this.musicMode !== 'none' && !this.muted) {
          this._resumeIfNeeded();
          this._startLoopInternal(this.musicMode);
        }
      });
    }

    _enableIosPlaybackSession() {
      try {
        if (navigator.audioSession && navigator.audioSession.type !== 'playback') {
          navigator.audioSession.type = 'playback';
        }
      } catch (_) {
        // ignore unsupported browsers
      }
    }

    _resumeIfNeeded() {
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
        try {
          this.ctx.resume().catch(() => {});
        } catch (_) {}
      }
    }

    _loadMuted() {
      try {
        return localStorage.getItem(STORAGE_KEY) === '1';
      } catch (_) {
        return false;
      }
    }

    _saveMuted() {
      try {
        localStorage.setItem(STORAGE_KEY, this.muted ? '1' : '0');
      } catch (_) {
        // ignore storage restrictions
      }
    }

    isMuted() {
      return this.muted;
    }

    getMusicMode() {
      return this.musicMode;
    }

    onChange(fn) {
      if (typeof fn === 'function') this.listeners.add(fn);
    }

    _emitChange() {
      this.listeners.forEach((fn) => {
        try {
          fn(this.muted, this.musicMode);
        } catch (_) {
          // ignore
        }
      });
    }

    setMuted(flag) {
      this.muted = Boolean(flag);
      this._saveMuted();
      if (this.master && this.ctx) {
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.62, now, 0.04);
      }
      if (this.muted) {
        this._stopLoopInternal();
      } else {
        this.unlock();
        if (this.musicMode !== 'none') this._startLoopInternal(this.musicMode);
      }
      this._emitChange();
    }

    toggleMute() {
      this.setMuted(!this.muted);
      if (!this.muted) this.playClick();
      return this.muted;
    }

    _ensureContext() {
      if (this.ctx) return this.ctx;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        // Use 'playback' latencyHint so Android Chrome allocates a generous audio buffer
        // (eliminates continuous buffer-underrun crackling / cızırtı even at low volume!).
        let ctx;
        try {
          ctx = new AudioCtx({ latencyHint: 'playback' });
        } catch (_) {
          ctx = new AudioCtx();
        }

        const master = ctx.createGain();
        // Clean digital headroom (0.62) prevents inter-sample clipping when loops + SFX stack
        master.gain.value = this.muted ? 0 : 0.62;

        // Remove inaudible sub-bass rumble (<75 Hz) that rattles small Android phone speakers
        const masterSubCut = ctx.createBiquadFilter();
        masterSubCut.type = 'highpass';
        masterSubCut.frequency.value = 75;
        masterSubCut.Q.value = 0.7;

        // Warm studio rolloff to eliminate phone-speaker buzz/aliasing
        const masterWarmth = ctx.createBiquadFilter();
        masterWarmth.type = 'lowpass';
        masterWarmth.frequency.value = 4200;
        masterWarmth.Q.value = 0.5;

        // 100% NOISE-FREE Algorithmic Stereo Velvet Hall Delay (zero ConvolverNode hiss/grain!)
        const reverbSend = ctx.createGain();
        reverbSend.gain.value = 0.85;

        const delayL = ctx.createDelay(1.0);
        delayL.delayTime.value = 0.137;
        const delayR = ctx.createDelay(1.0);
        delayR.delayTime.value = 0.193;

        const dampL = ctx.createBiquadFilter();
        dampL.type = 'lowpass';
        dampL.frequency.value = 1350;
        dampL.Q.value = 0.4;
        const dampR = ctx.createBiquadFilter();
        dampR.type = 'lowpass';
        dampR.frequency.value = 1220;
        dampR.Q.value = 0.4;

        const fbL = ctx.createGain();
        fbL.gain.value = 0.30;
        const fbR = ctx.createGain();
        fbR.gain.value = 0.28;

        const wetGain = ctx.createGain();
        wetGain.gain.value = 0.20;

        reverbSend.connect(delayL);
        reverbSend.connect(delayR);
        delayL.connect(dampL);
        delayR.connect(dampR);
        // Gentle cross-feedback for spacious silky hall tail (pure math, ZERO static!)
        dampL.connect(fbL);
        fbL.connect(delayR);
        dampR.connect(fbR);
        fbR.connect(delayL);
        dampL.connect(wetGain);
        dampR.connect(wetGain);

        // Single clean signal path without harsh DynamicsCompressorNode pumping/crackling on Android
        master.connect(masterSubCut);
        wetGain.connect(masterSubCut);
        masterSubCut.connect(masterWarmth);
        masterWarmth.connect(ctx.destination);

        this.ctx = ctx;
        this.master = master;
        this.reverbSend = reverbSend;
        this.noiseBuffer = this._createNoiseBuffer(ctx, 4.0);
        return ctx;
      } catch (_) {
        return null;
      }
    }

    _createNoiseBuffer(ctx, seconds) {
      const sr = ctx.sampleRate;
      const length = Math.floor(sr * seconds);
      const buffer = ctx.createBuffer(1, length, sr);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.996 * b0 + white * 0.026;
        b1 = 0.980 * b1 + white * 0.030;
        b2 = 0.935 * b2 + white * 0.042;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2) * 1.45));
      }
      // Seamless 300ms crossfade at loop boundaries (zero loop seam clicks!)
      const xf = Math.min(Math.floor(sr * 0.3), Math.floor(length * 0.2));
      for (let i = 0; i < xf; i++) {
        const w = i / xf;
        const tailIdx = length - xf + i;
        data[tailIdx] = data[tailIdx] * (1 - w) + data[i] * w;
      }
      return buffer;
    }

    _createSmoothWindBuffer(ctx, seconds) {
      // Ultra-silky Brownian / deep velvet wind buffer — ZERO white-noise static hiss & ZERO loop click!
      const sr = ctx.sampleRate;
      const length = Math.floor(sr * seconds);
      const buffer = ctx.createBuffer(1, length, sr);
      const data = buffer.getChannelData(0);
      let last = 0;
      let lp1 = 0;
      let lp2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.025 * white) / 1.025;
        lp1 += 0.08 * (last - lp1);
        lp2 += 0.08 * (lp1 - lp2);
        data[i] = Math.max(-1, Math.min(1, lp2 * 5.2));
      }
      // Seamless 1.0s loop crossfade so 6s wind loop is completely imperceptible
      const xf = Math.min(Math.floor(sr * 1.0), Math.floor(length * 0.25));
      for (let i = 0; i < xf; i++) {
        const w = 0.5 - 0.5 * Math.cos((Math.PI * i) / xf);
        const tailIdx = length - xf + i;
        data[tailIdx] = data[tailIdx] * (1 - w) + data[i] * w;
      }
      return buffer;
    }

    _createImpulseBuffer(ctx, duration, decay) {
      const sr = ctx.sampleRate;
      const len = Math.floor(sr * duration);
      const buffer = ctx.createBuffer(2, len, sr);
      const fadeInSamples = Math.floor(sr * 0.028);
      for (let ch = 0; ch < 2; ch++) {
        const out = buffer.getChannelData(ch);
        let lp1 = 0;
        let lp2 = 0;
        for (let i = 0; i < len; i++) {
          const env = Math.pow(1 - i / len, decay) * Math.min(1, i / fadeInSamples);
          const n = (Math.random() * 2 - 1) * env;
          // Heavy 2-pole damping = silky velvet hall reverb, zero metallic grain!
          lp1 += 0.14 * (n - lp1);
          lp2 += 0.14 * (lp1 - lp2);
          out[i] = lp2 * 2.1;
        }
      }
      return buffer;
    }

    unlock() {
      this._enableIosPlaybackSession();
      const ctx = this._ensureContext();
      if (!ctx) return;

      // Play a 1-sample silent buffer synchronously inside gesture to unlock iOS Safari Web Audio
      if (!this._unlocked || ctx.state !== 'running') {
        try {
          const silent = ctx.createBuffer(1, 1, 22050);
          const src = ctx.createBufferSource();
          src.buffer = silent;
          src.connect(ctx.destination);
          src.start(0);
          this._unlocked = true;
        } catch (_) {}
      }

      this._preloadSample('lynch_crowd', '/assets/sfx/lynch-crowd.mp3?v=1');

      if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
        ctx.resume().then(() => {
          if (this.musicMode !== 'none' && !this.muted && !this.activeLoop) {
            this._startLoopInternal(this.musicMode);
          }
        }).catch(() => {});
      } else if (this.musicMode !== 'none' && !this.muted && !this.activeLoop) {
        this._startLoopInternal(this.musicMode);
      }
    }

    _ready() {
      if (this.muted) return null;
      const ctx = this._ensureContext();
      if (!ctx) return null;
      this._resumeIfNeeded();
      return ctx;
    }

    _connect(node, wet = 0.35, targetBus = null) {
      const dest = targetBus || this.master;
      node.connect(dest);
      if (wet > 0 && this.reverbSend) {
        const g = this.ctx.createGain();
        g.gain.value = wet;
        node.connect(g);
        g.connect(this.reverbSend);
      }
    }

    _tone(freq, start, dur, { type = 'sine', gain = 0.18, endFreq = null, attack = 0.015, wet = 0.35, detune = 0, bus = null, lpfFreq = null } = {}) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (detune) osc.detune.setValueAtTime(detune, start);
      if (endFreq && endFreq > 0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(18, endFreq), start + dur);
      }
      g.gain.setValueAtTime(0.0, start);
      g.gain.linearRampToValueAtTime(gain, start + Math.min(attack, dur * 0.45));
      g.gain.exponentialRampToValueAtTime(0.0005, start + dur);
      // Clean true-zero tail so osc.stop NEVER causes a digital click!
      g.gain.linearRampToValueAtTime(0.0, start + dur + 0.025);

      if (lpfFreq && lpfFreq > 0) {
        const lpf = ctx.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.value = lpfFreq;
        lpf.Q.value = 0.6;
        osc.connect(lpf);
        lpf.connect(g);
      } else {
        osc.connect(g);
      }
      this._connect(g, wet, bus);
      osc.start(start);
      osc.stop(start + dur + 0.045);
      return osc;
    }

    _noiseBurst(start, dur, { filterType = 'bandpass', freq = 900, endFreq = null, q = 1.4, gain = 0.2, attack = 0.015, wet = 0.3, bus = null } = {}) {
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(freq, start);
      filter.Q.value = q;
      if (endFreq && endFreq > 0) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + dur);
      }

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(gain, start + Math.min(attack, dur * 0.4));
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      src.connect(filter);
      filter.connect(g);
      this._connect(g, wet, bus);
      src.start(start, Math.random() * 1.5);
      src.stop(start + dur + 0.06);
      return src;
    }

    // ==================== UNIFIED AMBIENT & BACKGROUND MUSIC LOOPS ====================

    startAmbient() {
      this.setMusicMode('landing');
    }

    stopAmbient() {
      this.setMusicMode('none');
    }

    setMusicMode(mode) {
      const normalized = ['landing', 'lobby', 'night'].includes(mode) ? mode : 'none';
      if (this.musicMode === normalized && (normalized === 'none' || this.activeLoop?.mode === normalized)) {
        return;
      }
      this.musicMode = normalized;
      this._stopLoopInternal();
      if (normalized !== 'none' && !this.muted && !document.hidden) {
        const ctx = this._ensureContext();
        if (ctx && ctx.state === 'running') {
          this._startLoopInternal(normalized);
        }
      }
      this._emitChange();
    }

    _startLoopInternal(mode) {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
      if (this.activeLoop?.mode === mode) return;
      this._stopLoopInternal();

      const ctx = this.ctx;
      const now = ctx.currentTime;
      const bus = ctx.createGain();
      bus.gain.setValueAtTime(0.0001, now);
      bus.gain.linearRampToValueAtTime(1.0, now + 1.2);
      bus.connect(this.master);

      const loop = { mode, bus, stopList: [], timers: [] };
      this.activeLoop = loop;

      if (mode === 'landing') {
        this._buildLandingLoop(loop, now);
      } else if (mode === 'lobby') {
        this._buildLobbyMusicLoop(loop, now);
      } else if (mode === 'night') {
        this._buildNightMusicLoop(loop, now);
      }
    }

    _stopLoopInternal() {
      if (!this.activeLoop) return;
      const loop = this.activeLoop;
      this.activeLoop = null;
      loop.timers.forEach((id) => {
        clearTimeout(id);
        clearInterval(id);
      });
      try {
        const now = this.ctx ? this.ctx.currentTime : 0;
        loop.bus.gain.cancelScheduledValues(now);
        loop.bus.gain.setTargetAtTime(0.0001, now, 0.16);
        setTimeout(() => {
          loop.stopList.forEach((n) => {
            try { n.stop(); } catch (_) {}
          });
          try { loop.bus.disconnect(); } catch (_) {}
        }, 650);
      } catch (_) {
        // ignore
      }
    }

    _buildLandingLoop(loop, now) {
      const ctx = this.ctx;
      // 100% NOISE-FREE nocturnal village wind & velvet C-minor atmosphere (zero static/hiss!)
      // Layer 1: Gentle harmonic night breeze swells (pure damped sine tones breathing slowly)
      const windA = ctx.createOscillator();
      windA.type = 'sine';
      windA.frequency.value = 110.0; // A2 breath
      const windLfo = ctx.createOscillator();
      windLfo.frequency.value = 0.075;
      const windLfoG = ctx.createGain();
      windLfoG.gain.value = 26;
      windLfo.connect(windLfoG);
      windLfoG.connect(windA.frequency);

      const windGain = ctx.createGain();
      windGain.gain.value = 0.022;
      const windBreath = ctx.createOscillator();
      windBreath.frequency.value = 0.11;
      const windBreathG = ctx.createGain();
      windBreathG.gain.value = 0.014;
      windBreath.connect(windBreathG);
      windBreathG.connect(windGain.gain);

      windA.connect(windGain);
      this._connect(windGain, 0.45, loop.bus);

      // Layer 2: Soft breathing dark C-minor velvet pad (pure warm sine, zero grit)
      const drone1 = ctx.createOscillator();
      drone1.type = 'sine';
      drone1.frequency.value = 65.41; // C2
      const drone2 = ctx.createOscillator();
      drone2.type = 'sine';
      drone2.frequency.value = 98.0; // G2
      const drone3 = ctx.createOscillator();
      drone3.type = 'sine';
      drone3.frequency.value = 155.56; // Eb3 (subtle moody gothic minor third)
      const gDrone = ctx.createGain();
      gDrone.gain.value = 0.032;
      const gThird = ctx.createGain();
      gThird.gain.value = 0.25;
      drone1.connect(gDrone);
      drone2.connect(gDrone);
      drone3.connect(gThird);
      gThird.connect(gDrone);
      this._connect(gDrone, 0.38, loop.bus);

      windA.start(now);
      windLfo.start(now);
      windBreath.start(now);
      drone1.start(now);
      drone2.start(now);
      drone3.start(now);
      loop.stopList.push(windA, windLfo, windBreath, drone1, drone2, drone3);

      const scheduleBird = (delay) => {
        const tid = setTimeout(() => {
          if (this.activeLoop !== loop) return;
          if (Math.random() < 0.85) this._playOwlHoot(loop.bus);
          else this._playGothicRaven(loop.bus);
          scheduleBird(16000 + Math.random() * 10000);
        }, delay);
        loop.timers.push(tid);
      };
      scheduleBird(3500);
    }

    _buildLobbyMusicLoop(loop, now) {
      // Crystal-clean warm gothic harp & velvet cello pad (ZERO noise, ZERO harsh harmonics!)
      const ctx = this.ctx;
      const padOsc1 = ctx.createOscillator();
      const padOsc2 = ctx.createOscillator();
      padOsc1.type = 'sine';
      padOsc2.type = 'sine';
      padOsc1.frequency.value = 110.0; // A2
      padOsc2.frequency.value = 164.81; // E3
      const padG = ctx.createGain();
      padG.gain.value = 0.038;
      padOsc1.connect(padG);
      padOsc2.connect(padG);
      this._connect(padG, 0.45, loop.bus);
      padOsc1.start(now);
      padOsc2.start(now);
      loop.stopList.push(padOsc1, padOsc2);

      // Calm, warm A-minor gothic harp progression (Am -> F -> Dm -> Em)
      const chords = [
        [220.0, 261.63, 329.63, 440.0, 329.63, 261.63],
        [174.61, 220.0, 261.63, 349.23, 261.63, 220.0],
        [146.83, 220.0, 293.66, 349.23, 293.66, 220.0],
        [164.81, 246.94, 329.63, 392.0, 329.63, 246.94]
      ];
      let step = 0;
      const playStep = () => {
        if (this.activeLoop !== loop || !this.ctx || this.ctx.state !== 'running') return;
        const chord = chords[Math.floor(step / 6) % chords.length];
        const freq = chord[step % 6];
        const t = this.ctx.currentTime + 0.05;
        // Pure silky harp pluck: sine body + warmly lowpass-filtered triangle bloom
        this._tone(freq, t, 1.55, { type: 'sine', gain: 0.048, attack: 0.032, wet: 0.52, bus: loop.bus });
        this._tone(freq, t, 0.9, { type: 'triangle', gain: 0.016, attack: 0.03, wet: 0.42, lpfFreq: 720, bus: loop.bus });
        if (step % 6 === 0) {
          // Warm deep cello root on downbeat
          this._tone(chord[0] * 0.5, t, 4.1, { type: 'sine', gain: 0.056, attack: 0.45, wet: 0.42, bus: loop.bus });
        }
        step += 1;
      };
      playStep();
      const iv = setInterval(playStep, 760);
      loop.timers.push(iv);
    }

    _buildNightMusicLoop(loop, now) {
      // Redesigned Night Action Music: 100% pure, silky, dark gothic nocturnal suspense (ZERO static/crickets!)
      const ctx = this.ctx;

      // 1. Deep velvety breathing D-minor dark cello pad (D2 + A2 + breathing F3)
      const cell1 = ctx.createOscillator();
      const cell2 = ctx.createOscillator();
      const cell3 = ctx.createOscillator();
      cell1.type = 'sine';
      cell2.type = 'sine';
      cell3.type = 'sine';
      cell1.frequency.value = 73.42; // D2
      cell2.frequency.value = 110.0; // A2
      cell3.frequency.value = 174.61; // F3

      const padBaseG = ctx.createGain();
      padBaseG.gain.value = 0.052;
      const breathLfo = ctx.createOscillator();
      breathLfo.frequency.value = 0.11;
      const breathDepth = ctx.createGain();
      breathDepth.gain.value = 0.014;
      breathLfo.connect(breathDepth);
      breathDepth.connect(padBaseG.gain);

      const thirdG = ctx.createGain();
      thirdG.gain.value = 0.25;
      cell1.connect(padBaseG);
      cell2.connect(padBaseG);
      cell3.connect(thirdG);
      thirdG.connect(padBaseG);
      this._connect(padBaseG, 0.46, loop.bus);

      cell1.start(now);
      cell2.start(now);
      cell3.start(now);
      breathLfo.start(now);
      loop.stopList.push(cell1, cell2, cell3, breathLfo);

      // 2. Mysterious dark gothic celesta / muted nocturnal harp motif (smooth, ominous, stealthy!)
      const melody = [
        { bass: 146.83, note: 293.66 }, // D3 + D4
        { bass: 0,      note: 349.23 }, // F4
        { bass: 0,      note: 440.00 }, // A4
        { bass: 146.83, note: 466.16 }, // D3 + Bb4 (dark gothic tension!)
        { bass: 116.54, note: 440.00 }, // Bb2 + A4
        { bass: 0,      note: 349.23 }, // F4
        { bass: 110.00, note: 329.63 }, // A2 + E4
        { bass: 0,      note: 277.18 }  // C#4 (harmonic minor gothic resolve)
      ];
      let beat = 0;
      const tick = () => {
        if (this.activeLoop !== loop || !this.ctx || this.ctx.state !== 'running') return;
        const t = this.ctx.currentTime + 0.05;
        const step = melody[beat % melody.length];

        // Silky muted harp / dark celesta note (pure sine + softly warm-filtered triangle, zero harshness!)
        if (step.note) {
          this._tone(step.note, t, 1.55, { type: 'sine', gain: 0.044, attack: 0.036, wet: 0.58, bus: loop.bus });
          this._tone(step.note * 0.5, t, 1.35, { type: 'triangle', gain: 0.014, attack: 0.036, wet: 0.45, lpfFreq: 600, bus: loop.bus });
        }
        // Soft deep double-bass stealth pulse on phrase accents
        if (step.bass) {
          this._tone(step.bass * 0.5, t, 1.7, { type: 'sine', gain: 0.068, attack: 0.07, wet: 0.38, bus: loop.bus });
        }
        beat += 1;
      };
      tick();
      const iv = setInterval(tick, 920);
      loop.timers.push(iv);
    }

    _playSoftCricket(t, bus = null) {
      // Very gentle distant night cricket pulses (warm filtered ~3.6kHz, ultra-soft)
      [0, 0.09, 0.18].forEach((off) => {
        this._tone(3650, t + off, 0.055, { type: 'sine', gain: 0.014, endFreq: 3520, attack: 0.008, wet: 0.55, bus });
      });
    }

    _playOwlHoot(bus = null) {
      if (!this._ready()) return;
      const t = this.ctx.currentTime;
      const base = 395 + Math.random() * 32;
      const hoot = (offset, dur, fStart, fEnd, vol) => {
        const osc = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const lpf = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc2.type = 'triangle';
        osc.frequency.setValueAtTime(fStart, t + offset);
        osc.frequency.exponentialRampToValueAtTime(fEnd, t + offset + dur);
        osc2.frequency.setValueAtTime(fStart * 2, t + offset);
        osc2.frequency.exponentialRampToValueAtTime(fEnd * 2, t + offset + dur);

        lpf.type = 'lowpass';
        lpf.frequency.value = 720;

        g.gain.setValueAtTime(0.0, t + offset);
        g.gain.linearRampToValueAtTime(vol, t + offset + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0005, t + offset + dur);
        g.gain.linearRampToValueAtTime(0.0, t + offset + dur + 0.02);

        const g2 = this.ctx.createGain();
        g2.gain.value = 0.14;
        osc.connect(lpf);
        osc2.connect(g2);
        g2.connect(lpf);
        lpf.connect(g);
        this._connect(g, 0.85, bus);

        osc.start(t + offset);
        osc2.start(t + offset);
        osc.stop(t + offset + dur + 0.05);
        osc2.stop(t + offset + dur + 0.05);
      };

      hoot(0, 0.42, base, base * 0.91, 0.09);
      hoot(0.62, 0.22, base * 1.03, base * 0.96, 0.065);
      hoot(0.90, 0.58, base * 0.98, base * 0.83, 0.085);
    }

    _playGothicRaven(bus = null) {
      if (!this._ready()) return;
      const t = this.ctx.currentTime;
      const caw = (offset, dur, pitch) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(pitch, t + offset);
        osc.frequency.exponentialRampToValueAtTime(pitch * 0.72, t + offset + dur);

        const vib = this.ctx.createOscillator();
        vib.frequency.value = 28;
        const vibG = this.ctx.createGain();
        vibG.gain.value = 24;
        vib.connect(vibG);
        vibG.connect(osc.frequency);

        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 920;
        bp.Q.value = 2.0;

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0, t + offset);
        g.gain.linearRampToValueAtTime(0.052, t + offset + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0005, t + offset + dur);
        g.gain.linearRampToValueAtTime(0.0, t + offset + dur + 0.02);

        osc.connect(bp);
        bp.connect(g);
        this._connect(g, 0.72, bus);
        osc.start(t + offset);
        vib.start(t + offset);
        osc.stop(t + offset + dur + 0.04);
        vib.stop(t + offset + dur + 0.04);
      };
      caw(0, 0.28, 660);
      caw(0.38, 0.34, 610);
    }

    // Gentle, pleasant sunlit morning songbirds + soft distant rooster (NEVER harsh!)
    playMorningBirds() {
      if (!this._ready()) return;
      const t = this.ctx.currentTime;

      // 1. Warm sunrise harmonic swell
      [392.0, 493.88, 587.33, 783.99].forEach((f, i) => {
        this._tone(f, t + i * 0.09, 1.4, { type: 'sine', gain: 0.085, attack: 0.06, wet: 0.65 });
      });

      // 2. Soft melodic morning songbird chirps (gentle sine warbles, warm frequency range)
      const chirp = (start, f1, f2, dur, vol = 0.055) => {
        this._tone(f1, start, dur * 0.55, { type: 'sine', gain: vol, endFreq: f2, attack: 0.012, wet: 0.65 });
        this._tone(f2, start + dur * 0.52, dur * 0.5, { type: 'sine', gain: vol * 0.85, endFreq: f1 * 1.08, attack: 0.01, wet: 0.65 });
      };
      chirp(t + 0.15, 1680, 2240, 0.17, 0.05);
      chirp(t + 0.36, 1850, 2420, 0.14, 0.045);
      chirp(t + 0.56, 1740, 2180, 0.18, 0.048);
      chirp(t + 1.35, 1920, 2480, 0.15, 0.042);
      chirp(t + 1.56, 1650, 2150, 0.19, 0.045);

      // 3. Soft, distant village rooster crow ("ü-ü-ürüüüü") warmly lowpass-filtered so it's cozy, not shrill!
      const crowStart = t + 0.55;
      const crow = (off, dur, fStart, fPeak, fEnd, vol) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(fStart, crowStart + off);
        osc.frequency.exponentialRampToValueAtTime(fPeak, crowStart + off + dur * 0.45);
        osc.frequency.exponentialRampToValueAtTime(fEnd, crowStart + off + dur);

        const vib = this.ctx.createOscillator();
        vib.frequency.value = 16;
        const vibG = this.ctx.createGain();
        vibG.gain.value = 10;
        vib.connect(vibG);
        vibG.connect(osc.frequency);

        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 840;
        bp.Q.value = 1.9;

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0, crowStart + off);
        g.gain.linearRampToValueAtTime(vol, crowStart + off + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0005, crowStart + off + dur);
        g.gain.linearRampToValueAtTime(0.0, crowStart + off + dur + 0.02);

        osc.connect(bp);
        bp.connect(g);
        this._connect(g, 0.72);
        osc.start(crowStart + off);
        vib.start(crowStart + off);
        osc.stop(crowStart + off + dur + 0.04);
        vib.stop(crowStart + off + dur + 0.04);
      };
      crow(0.0, 0.16, 460, 580, 520, 0.048);
      crow(0.18, 0.15, 540, 680, 610, 0.052);
      crow(0.35, 0.18, 610, 740, 670, 0.056);
      crow(0.55, 0.62, 740, 780, 490, 0.062);
    }

    // ==================== INTERACTIVE UI & PUBLIC EVENT SFX ====================

    playOwlPreview() {
      this._playOwlHoot();
    }

    playRavenPreview() {
      this._playGothicRaven();
    }

    playClick() {
      if (!this._ready()) return;
      const t = this.ctx.currentTime;
      this._tone(520, t, 0.055, { type: 'triangle', gain: 0.055, endFreq: 310, attack: 0.004, wet: 0.1 });
    }

    playTimerTick(remSec = 10) {
      if (!this._ready()) return;
      const t = this.ctx.currentTime;
      const isTick = remSec % 2 === 0;
      const urgent = remSec <= 3;
      const baseFreq = isTick ? 1180 : 880;
      const vol = urgent ? 0.19 : 0.12;
      this._tone(baseFreq, t, 0.055, { type: 'triangle', gain: vol, endFreq: baseFreq * 0.62, attack: 0.002, wet: 0.25 });
      this._noiseBurst(t, 0.028, { filterType: 'bandpass', freq: isTick ? 2800 : 2100, q: 3.5, gain: urgent ? 0.14 : 0.085, attack: 0.002, wet: 0.15 });
      if (urgent) {
        this._tone(110, t, 0.14, { type: 'sine', gain: 0.16, endFreq: 55, attack: 0.004, wet: 0.28 });
      }
    }

    playTimerEnd() {
      if (!this._ready()) return;
      const t = this.ctx.currentTime;
      this._tone(293.66, t, 0.95, { type: 'triangle', gain: 0.22, endFreq: 288, attack: 0.006, wet: 0.72 });
      this._tone(587.33, t, 0.65, { type: 'sine', gain: 0.12, attack: 0.005, wet: 0.65 });
      this._tone(146.83, t, 1.1, { type: 'sine', gain: 0.24, endFreq: 142, attack: 0.006, wet: 0.7 });
      this._tone(220.0, t + 0.18, 1.0, { type: 'triangle', gain: 0.16, endFreq: 215, attack: 0.008, wet: 0.75 });
    }

    playMode(mode, item = {}) {
      // Face-to-face secrecy rule: NEVER play role-specific or personal-slot sounds
      // that could leak a player's hidden role to people sitting next to them!
      if (item && item.silent) return;
      if (item && item.winTeam) {
        return this.playVictory(item.winTeam);
      }
      if (item && item.art === 'no_lynch') {
        return this._playNoLynch();
      }
      if (item && (item.art === 'ended_good' || item.art === 'ended_bad' || item.art === 'ended_neutral')) {
        const team = item.art === 'ended_good' ? 'good' : item.art === 'ended_bad' ? 'bad' : 'neutral';
        return this.playVictory(team);
      }

      // Strictly public, simultaneous village-wide cues ONLY:
      switch (mode) {
        case 'night': return this._playNightfall();
        case 'bomb_explosion': return this._playBombExplosion();
        case 'morning_safe': return this.playMorningBirds();
        case 'suspense': return this._playSuspense(item.durationMs || 2200);
        case 'morning_bam': return this._playMorningBam();
        case 'spy_announce': return this._playSpyWhisper();
        case 'lynch': return this._playLynchToll();
        case 'ended': return this.playVictory('bad');
        default: return; // All personal/role feedback overlays stay completely silent!
      }
    }

    playVictory(team) {
      if (!this._ready()) return;
      const t = this.ctx.currentTime;

      if (team === 'good') {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, i) => {
          this._tone(f, t + i * 0.11, 1.4, { type: 'triangle', gain: 0.15, attack: 0.02, wet: 0.6 });
          this._tone(f * 0.5, t + i * 0.11, 1.5, { type: 'sine', gain: 0.09, attack: 0.04, wet: 0.5 });
        });
        [261.63, 329.63, 392.0, 523.25].forEach((f) => {
          this._tone(f, t + 0.35, 2.2, { type: 'sine', gain: 0.08, attack: 0.25, wet: 0.7 });
        });
      } else if (team === 'bad') {
        this._tone(73.42, t, 2.8, { type: 'sawtooth', gain: 0.11, endFreq: 69.3, attack: 0.22, wet: 0.68, lpfFreq: 420 });
        [146.83, 174.61, 220.0, 277.18].forEach((f, idx) => {
          this._tone(f, t + 0.08 * idx, 2.5, { type: 'triangle', gain: 0.068, detune: idx % 2 ? -5 : 5, attack: 0.18, wet: 0.72, lpfFreq: 860 });
          this._tone(f * 0.5, t + 0.08 * idx, 2.6, { type: 'sine', gain: 0.08, attack: 0.16, wet: 0.65 });
        });
        this._tone(110, t + 0.05, 2.4, { type: 'sine', gain: 0.21, endFreq: 108, attack: 0.02, wet: 0.72 });
        this._tone(303, t + 0.05, 1.5, { type: 'triangle', gain: 0.07, attack: 0.015, wet: 0.68, lpfFreq: 780 });
      } else {
        this._tone(110, t, 2.1, { type: 'triangle', gain: 0.18, endFreq: 98, attack: 0.04, wet: 0.7 });
        [220, 329.63, 466.16, 659.25].forEach((f, i) => {
          this._tone(f, t + 0.12 * i, 1.8, { type: 'triangle', gain: 0.1, attack: 0.03, wet: 0.75 });
        });
        this._noiseBurst(t, 0.55, { filterType: 'bandpass', freq: 1400, endFreq: 420, q: 2.2, gain: 0.08, wet: 0.55 });
      }
    }

    _playNightfall() {
      if (!this._ready()) return;
      const t = this.ctx.currentTime;
      // 100% NOISE-FREE nocturnal nightfall: deep midnight cathedral bell + warm low velvet drop + distant owl!
      this._tone(130.81, t, 2.5, { type: 'sine', gain: 0.24, endFreq: 128, attack: 0.018, wet: 0.76 });
      this._tone(261.63, t, 1.7, { type: 'triangle', gain: 0.072, attack: 0.016, wet: 0.7, lpfFreq: 900 });
      this._tone(392.0, t, 1.15, { type: 'sine', gain: 0.036, attack: 0.014, wet: 0.68 });
      // Smooth sub-bass descending breath (replaces harsh static wind noise burst!)
      this._tone(152, t + 0.05, 1.45, { type: 'sine', gain: 0.09, endFreq: 56, attack: 0.26, wet: 0.58 });
      setTimeout(() => {
        if (!this.muted) this._playOwlHoot();
      }, 480);
    }

    _createAcousticDrumrollBuffer(ctx, totalSec) {
      const sr = ctx.sampleRate;
      const len = Math.floor(sr * (totalSec + 0.15));
      const buf = ctx.createBuffer(2, len, sr);
      const outL = buf.getChannelData(0);
      const outR = buf.getChannelData(1);

      // 1. Deep Orchestral Timpani Roll (warm D2 = 73.42 Hz kettle-drum with felt-mallet physics)
      let t = 0.02;
      let hit = 0;
      const rollEnd = Math.max(0.6, totalSec - 0.06); // crisp 60ms breath right before BAM!
      while (t < rollEnd) {
        const p = Math.min(1, t / rollEnd);
        const vel = (0.10 + Math.pow(p, 1.85) * 0.88) * (hit % 2 === 0 ? 1.0 : 0.86);
        const jitter = (Math.random() - 0.5) * 0.008;
        const startSample = Math.max(0, Math.floor((t + jitter) * sr));
        const durSamples = Math.min(len - startSample, Math.floor(sr * 0.28));
        const f0 = hit % 2 === 0 ? 73.42 : 71.9; // subtle real L/R drumhead zone pitch variance
        const panL = hit % 2 === 0 ? 0.92 : 0.74;
        const panR = hit % 2 === 0 ? 0.74 : 0.92;

        let phase1 = 0;
        let phase2 = 0;
        for (let i = 0; i < durSamples; i++) {
          const dt = i / sr;
          // Realistic drumhead stretch pitch drop on mallet impact
          const pitchEnv = 1 + 0.15 * Math.exp(-dt * 48);
          const fInst = f0 * pitchEnv;
          phase1 += (2 * Math.PI * fInst) / sr;
          phase2 += (2 * Math.PI * fInst * 1.505) / sr; // timpani fifth overtone

          const atk = Math.min(1, dt / 0.0045);
          const body = Math.sin(phase1) * Math.exp(-dt * 10.5);
          const over = Math.sin(phase2) * Math.exp(-dt * 19.0) * 0.34;
          const feltThump = Math.sin(phase1 * 2.4) * Math.exp(-dt * 70) * 0.18;
          const sample = (body + over + feltThump) * atk * vel * 0.42;

          outL[startSample + i] += sample * panL;
          outR[startSample + i] += sample * panR;
        }

        // Organic tightening tempo (14 hits/sec -> 19 hits/sec)
        t += 0.072 - p * 0.020;
        hit += 1;
      }

      // 2. Warm Concert Snare Roll underneath ("trrrrr" wooden sticks + damped snare wires)
      let st = 0.05;
      let sHit = 0;
      while (st < rollEnd) {
        const p = Math.min(1, st / rollEnd);
        const vel = (0.04 + Math.pow(p, 2.0) * 0.56) * (sHit % 2 === 0 ? 1.0 : 0.82);
        const jitter = (Math.random() - 0.5) * 0.005;
        const startSample = Math.max(0, Math.floor((st + jitter) * sr));
        const durSamples = Math.min(len - startSample, Math.floor(sr * 0.095));
        const panL = sHit % 2 === 0 ? 0.88 : 0.68;
        const panR = sHit % 2 === 0 ? 0.68 : 0.88;

        let shellPhase = 0;
        let lp1 = 0;
        let lp2 = 0;
        const shellBase = sHit % 2 === 0 ? 192 : 183;
        for (let i = 0; i < durSamples; i++) {
          const dt = i / sr;
          const fShell = shellBase * (1 + 0.18 * Math.exp(-dt * 75));
          shellPhase += (2 * Math.PI * fShell) / sr;

          // Warm two-pole smoothed noise for natural snare wires (zero metallic static!)
          const n = Math.random() * 2 - 1;
          lp1 += 0.28 * (n - lp1);
          lp2 += 0.24 * (lp1 - lp2);
          const wireBand = lp1 - lp2 * 0.65;

          const atk = Math.min(1, dt / 0.0018);
          const shell = Math.sin(shellPhase) * Math.exp(-dt * 36) * 0.34;
          const wires = wireBand * Math.exp(-dt * 30) * 0.42;
          const sample = (shell + wires) * atk * vel * 0.44;

          outL[startSample + i] += sample * panL;
          outR[startSample + i] += sample * panR;
        }

        st += 0.058 - p * 0.017;
        sHit += 1;
      }

      // Soft peak saturation so the crescendo stays thick, warm, and cinema-clean
      for (let i = 0; i < len; i++) {
        outL[i] = Math.tanh(outL[i] * 1.15);
        outR[i] = Math.tanh(outR[i] * 1.15);
      }

      return buf;
    }

    _playSuspense(durationMs) {
      if (!this._ready()) return;
      const ctx = this.ctx;
      const t = ctx.currentTime;
      const totalSec = Math.min(2.6, Math.max(1.4, durationMs / 1000));

      const rollBuf = this._createAcousticDrumrollBuffer(ctx, totalSec);
      const src = ctx.createBufferSource();
      src.buffer = rollBuf;

      // Warm cinema lowpass sweep opening up smoothly as the drumroll crescendos
      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(580, t);
      lpf.frequency.exponentialRampToValueAtTime(2150, t + Math.max(0.5, totalSec - 0.08));
      lpf.Q.value = 0.7;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.82, t + 0.14);
      g.gain.setValueAtTime(0.88, t + Math.max(0.2, totalSec - 0.08));
      g.gain.linearRampToValueAtTime(0.001, t + totalSec);

      src.connect(lpf);
      lpf.connect(g);
      this._connect(g, 0.56);
      src.start(t);
      src.stop(t + totalSec + 0.08);
    }

    _playMorningBam() {
      if (!this._ready()) return;
      const t = this.ctx.currentTime;
      // Epic cinema BAM!: deep concert bass drum + timpani D2 strike + warm dark bronze gong
      this._tone(110, t, 1.15, { type: 'sine', gain: 0.48, endFreq: 36.71, attack: 0.003, wet: 0.55 });
      this._tone(73.42, t, 1.35, { type: 'triangle', gain: 0.30, endFreq: 55, attack: 0.003, wet: 0.5 });
      // Warm bronze gong / low cymbal body (zero harsh hiss)
      this._noiseBurst(t, 0.72, { filterType: 'bandpass', freq: 1150, endFreq: 320, q: 1.0, gain: 0.24, attack: 0.003, wet: 0.72 });
      this._tone(146.83, t + 0.01, 2.2, { type: 'sine', gain: 0.16, endFreq: 144, attack: 0.008, wet: 0.85 });
      this._tone(220.0, t + 0.03, 1.9, { type: 'triangle', gain: 0.09, attack: 0.01, wet: 0.85 });
    }

    _playBombExplosion() {
      if (!this._ready()) return;
      const t = this.ctx.currentTime;
      // Cinema-grade deep detonation (warm punchy sub-bass + lowpass shockwave + echoing rumble, zero shrill static!)
      this._tone(168, t, 1.15, { type: 'sine', gain: 0.56, endFreq: 26, attack: 0.003, wet: 0.45 });
      this._tone(92, t, 1.75, { type: 'triangle', gain: 0.34, endFreq: 24, attack: 0.006, wet: 0.52, lpfFreq: 260 });
      this._tone(58, t + 0.02, 2.1, { type: 'sine', gain: 0.4, endFreq: 22, attack: 0.012, wet: 0.55 });
      // Initial shockwave blast (heavily lowpass-filtered so it thumps warmly on phones!)
      this._noiseBurst(t, 1.45, { filterType: 'lowpass', freq: 1450, endFreq: 110, q: 0.8, gain: 0.36, attack: 0.004, wet: 0.62 });
      // Secondary echoing debris rumbles
      this._noiseBurst(t + 0.22, 1.05, { filterType: 'lowpass', freq: 620, endFreq: 120, q: 0.9, gain: 0.18, attack: 0.04, wet: 0.68 });
      this._tone(74, t + 0.28, 0.9, { type: 'sine', gain: 0.18, endFreq: 28, attack: 0.02, wet: 0.5 });
      this._noiseBurst(t + 0.58, 0.9, { filterType: 'lowpass', freq: 380, endFreq: 95, q: 0.8, gain: 0.12, attack: 0.06, wet: 0.72 });
    }

    _preloadSample(key, url) {
      if (!this.ctx || this._samples.has(key) || this._sampleLoading.has(key)) return;
      this._sampleLoading.add(key);
      fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((buf) => (buf ? this.ctx.decodeAudioData(buf) : null))
        .then((decoded) => {
          if (decoded) this._samples.set(key, decoded);
        })
        .catch(() => {})
        .finally(() => {
          this._sampleLoading.delete(key);
        });
    }

    stopSamples() {
      this._activeSamples.forEach((src) => {
        try { src.stop(); } catch (_) {}
      });
      this._activeSamples.clear();
    }

    _playSample(key, { gain = 0.34, maxDuration = 4.8, fadeIn = 0.18, fadeOut = 0.9, lpfFreq = 4800 } = {}) {
      const buffer = this._samples.get(key);
      if (!buffer || !this._ready()) return false;
      this.stopSamples();
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(lpfFreq, t);
      filter.Q.setValueAtTime(0.6, t);

      const g = this.ctx.createGain();
      const dur = Math.min(buffer.duration, maxDuration);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(gain, t + fadeIn);
      if (dur > fadeOut + fadeIn) {
        g.gain.setValueAtTime(gain, t + dur - fadeOut);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      }
      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      this._activeSamples.add(src);
      src.onended = () => this._activeSamples.delete(src);
      src.start(t);
      src.stop(t + dur + 0.05);
      return true;
    }

    _playLynchToll() {
      if (!this._ready()) return;
      // Play real angry village crowd recording at subtle, comfortable background volume
      if (this._playSample('lynch_crowd', { gain: 0.075, maxDuration: 4.8, fadeIn: 0.55, fadeOut: 1.1, lpfFreq: 4000 })) {
        const t = this.ctx.currentTime;
        this._tone(128, t + 1.15, 0.45, { type: 'sine', gain: 0.09, endFreq: 75, attack: 0.015, wet: 0.3 });
        return;
      }
      this._preloadSample('lynch_crowd', '/assets/sfx/lynch-crowd.mp3?v=1');
      const t = this.ctx.currentTime;

      // 1. Warm angry village crowd murmur & swelling chants (zero shrill static!)
      const murmurBands = [
        { freq: 290, endFreq: 340, q: 1.8, gain: 0.14, delay: 0.0, dur: 2.3 },
        { freq: 470, endFreq: 540, q: 2.2, gain: 0.11, delay: 0.04, dur: 2.25 },
        { freq: 720, endFreq: 660, q: 2.6, gain: 0.075, delay: 0.08, dur: 2.2 },
        { freq: 960, endFreq: 840, q: 2.8, gain: 0.045, delay: 0.12, dur: 2.05 }
      ];
      murmurBands.forEach((b) => {
        this._noiseBurst(t + b.delay, b.dur, {
          filterType: 'bandpass',
          freq: b.freq,
          endFreq: b.endFreq,
          q: b.q,
          gain: b.gain,
          attack: 0.42,
          wet: 0.48
        });
      });

      // 2. Rhythmic angry crowd shouting swells ("Asın! Asın!") + muffled stomps
      const chants = [0.06, 0.38, 0.70, 1.02];
      chants.forEach((offset, idx) => {
        const swell = 1 + idx * 0.18;
        const ct = t + offset;
        // Vocal formant bursts (filtered warm noise shaped like collective shouts)
        this._noiseBurst(ct, 0.28, {
          filterType: 'bandpass',
          freq: 420 + idx * 35,
          endFreq: 590 + idx * 45,
          q: 2.8,
          gain: 0.11 * swell,
          attack: 0.04,
          wet: 0.42
        });
        this._noiseBurst(ct + 0.02, 0.24, {
          filterType: 'bandpass',
          freq: 780 + idx * 40,
          endFreq: 640 + idx * 30,
          q: 3.1,
          gain: 0.065 * swell,
          attack: 0.04,
          wet: 0.42
        });
        // Muffled crowd chest/vocal low harmonic
        this._tone(118 + idx * 6, ct, 0.22, {
          type: 'triangle',
          gain: 0.055 * swell,
          endFreq: 98 + idx * 4,
          attack: 0.03,
          lpfFreq: 320,
          wet: 0.35
        });
        // Angry foot stomp / low drum thud
        this._tone(88, ct, 0.19, {
          type: 'sine',
          gain: 0.16 * swell,
          endFreq: 36,
          attack: 0.006,
          wet: 0.3
        });
      });

      // 3. Heavy execution drop impact at climax (~1.34s)
      const dropAt = t + 1.34;
      this._tone(132, dropAt, 0.48, { type: 'sine', gain: 0.38, endFreq: 28, attack: 0.004, wet: 0.46 });
      this._noiseBurst(dropAt, 0.26, { filterType: 'lowpass', freq: 640, endFreq: 160, q: 0.9, gain: 0.26, attack: 0.004, wet: 0.44 });

      // 4. Collective crowd roar/gasp swelling right after the drop, then fading into dusk
      this._noiseBurst(dropAt + 0.06, 1.55, {
        filterType: 'bandpass',
        freq: 520,
        endFreq: 310,
        q: 1.9,
        gain: 0.18,
        attack: 0.1,
        wet: 0.58
      });
      this._noiseBurst(dropAt + 0.1, 1.4, {
        filterType: 'bandpass',
        freq: 860,
        endFreq: 420,
        q: 2.3,
        gain: 0.085,
        attack: 0.12,
        wet: 0.62
      });

      // Subtle low somber bell tail beneath the fading crowd
      this._tone(130.81, dropAt + 0.14, 2.2, { type: 'sine', gain: 0.15, endFreq: 128, attack: 0.02, wet: 0.8 });
    }

    _playSpyWhisper() {
      if (!this._ready()) return;
      const t = this.ctx.currentTime;
      // Soft, mysterious ear-to-ear whispered rumor effect (smooth breathy bandpass swells, zero blood/harshness!)
      const puffs = [
        { offset: 0.05, dur: 0.36, f1: 1150, f2: 1850, gain: 0.09 },
        { offset: 0.38, dur: 0.28, f1: 1450, f2: 1050, gain: 0.075 },
        { offset: 0.72, dur: 0.44, f1: 1020, f2: 1720, gain: 0.085 },
        { offset: 1.24, dur: 0.32, f1: 1580, f2: 1180, gain: 0.065 },
        { offset: 1.66, dur: 0.52, f1: 980, f2: 1540, gain: 0.06 }
      ];
      puffs.forEach((p) => {
        this._noiseBurst(t + p.offset, p.dur, {
          filterType: 'bandpass',
          freq: p.f1,
          endFreq: p.f2,
          q: 3.4,
          gain: p.gain,
          attack: 0.09,
          wet: 0.65
        });
      });
      // Delicate neutral chime glint (hints at secret rumor without sounding sinister)
      this._tone(587.33, t + 0.12, 0.9, { type: 'sine', gain: 0.045, endFreq: 582, attack: 0.04, wet: 0.8 });
      this._tone(880.0, t + 0.78, 1.1, { type: 'sine', gain: 0.035, endFreq: 874, attack: 0.06, wet: 0.85 });
    }

    _playNoLynch() {
      if (!this._ready()) return;
      const t = this.ctx.currentTime;
      this._tone(392.0, t, 0.42, { type: 'triangle', gain: 0.12, attack: 0.01, wet: 0.5 });
      this._tone(440.0, t + 0.16, 0.6, { type: 'sine', gain: 0.11, attack: 0.015, wet: 0.55 });
    }
  }

  window.VampirSFX = VampirSFX;
})();
