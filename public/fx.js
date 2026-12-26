(() => {
  'use strict';

  // Light, metal and accent colours for the moving seal around the scene art.
  const SEALS = {
    attack_strike: ['#cc173f', '#f8b076', '#ff4b46'],
    died_murder: ['#a21230', '#db9b6c', '#ef5656'],
    morning_bam: ['#986441', '#f1d09d', '#e5bc85'],
    protected_shield: ['#62558c', '#ffe0aa', '#c5b7fa'],
    blocked_police: ['#3b5979', '#d6c3aa', '#91acc7'],
    saved_doctor: ['#246252', '#f8de9e', '#9ae1c3'],
    victory: ['#ac6834', '#ffda97', '#ffeabe']
  };
  const TAU = Math.PI * 2;
  const clamp = n => Math.max(0, Math.min(1, n));
  const easeOut = n => 1 - (1 - clamp(n)) ** 3;

  class VampirFX {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.rafId = null;
      this.mode = null;
      this.startTime = 0;
      this.particles = [];
      this.visual = null;
      this.bats = [];
      this.width = 0;
      this.height = 0;
      this._resize = this._resize.bind(this);
      this._tick = this._tick.bind(this);
      window.addEventListener('resize', this._resize);
    }

    _resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    stop() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.mode = null;
      this.particles = [];
      this.visual = null;
      this.bats = [];
      if (this.ctx) this.ctx.clearRect(0, 0, this.width, this.height);
    }

    start(mode, visual) {
      this.stop();
      this._resize();
      this.mode = mode;
      this.visual = visual;
      this.startTime = performance.now();
      this._seed(mode);
      this.rafId = requestAnimationFrame(this._tick);
    }

    _seed(mode) {
      const w = this.width;
      const h = this.height;
      const cx = w / 2;
      const cy = h / 2;

      if (SEALS[mode]) {
        for (let i = 0; i < 60; i++) {
          this.particles.push({
            angle: Math.random() * TAU, length: 0.55 + Math.random() * 1.35,
            speed: 0.65 + Math.random() * 0.55, phase: Math.random(),
            size: 0.7 + Math.random() * 2.2
          });
        }
      } else if (mode === 'died_bomb') {
        // Massive fireball + fiery embers + dark smoke
        for (let i = 0; i < 120; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 2 + Math.random() * 12;
          const isSmoke = i > 85;
          this.particles.push({
            x: cx,
            y: cy,
            vx: Math.cos(ang) * spd * (isSmoke ? 0.55 : 1),
            vy: Math.sin(ang) * spd * (isSmoke ? 0.55 : 1) - (isSmoke ? 1.2 : 0.8),
            r: isSmoke ? 18 + Math.random() * 26 : 2.5 + Math.random() * 6,
            alpha: isSmoke ? 0.55 : 1,
            decay: isSmoke ? 0.008 : 0.013 + Math.random() * 0.01,
            color: isSmoke
              ? '#1f2937'
              : ['#fef08a', '#fb923c', '#f97316', '#ef4444'][Math.floor(Math.random() * 4)],
            gravity: isSmoke ? -0.03 : 0.09,
            delay: 220
          });
        }
      } else if (mode === 'night') {
        // Twinkling stars + flying vampire bats silhouettes
        for (let i = 0; i < 65; i++) {
          this.particles.push({
            x: Math.random() * w,
            y: Math.random() * h * 0.72,
            r: 0.8 + Math.random() * 2.2,
            phase: Math.random() * Math.PI * 2
          });
        }
        for (let i = 0; i < 7; i++) {
          this.bats.push({
            x: -60 - i * 55,
            y: h * (0.14 + Math.random() * 0.34),
            vx: 2.2 + Math.random() * 2.4,
            amp: 8 + Math.random() * 14,
            scale: 0.65 + Math.random() * 0.7,
            phase: Math.random() * Math.PI * 2
          });
        }
      } else if (mode === 'day') {
        // Floating warm golden morning dust motes
        for (let i = 0; i < 50; i++) {
          this.particles.push({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: (Math.random() - 0.5) * 0.6,
            vy: -(0.3 + Math.random() * 0.9),
            r: 1.5 + Math.random() * 3.5,
            alpha: 0.3 + Math.random() * 0.6,
            phase: Math.random() * Math.PI * 2
          });
        }
      } else if (mode === 'lynch' || mode === 'ended' || mode === 'intel_positive' || mode === 'intel_info' || mode === 'role_stolen') {
        // Rising moody embers/sparks
        const palette =
          mode === 'lynch' || mode === 'intel_positive'
            ? ['#ef4444', '#f97316', '#fca5a5']
            : ['#f59e0b', '#fde68a', '#c084fc'];
        for (let i = 0; i < 55; i++) {
          this.particles.push({
            x: Math.random() * w,
            y: h + Math.random() * 120,
            vx: (Math.random() - 0.5) * 1.1,
            vy: -(1.2 + Math.random() * 2.8),
            r: 1.8 + Math.random() * 3.8,
            alpha: 0.55 + Math.random() * 0.45,
            color: palette[i % palette.length],
            phase: Math.random() * Math.PI * 2
          });
        }
      }
    }

    // Each scene uses its own clock, so 60 Hz and 120 Hz phones see the same motion.
    _drawSeal(ctx, elapsed) {
      const [glow, metal, accent] = SEALS[this.mode];
      const attack = this.mode === 'attack_strike';
      const broken = this.mode === 'died_murder';
      const dawn = this.mode === 'morning_bam';
      const gate = this.mode === 'blocked_police';
      const shield = this.mode === 'protected_shield';
      const t = elapsed / 1000;
      const art = this.visual?.getBoundingClientRect();
      const x = art?.width ? art.left + art.width / 2 : this.width / 2;
      const y = art?.width ? art.top + art.height / 2 : this.height / 2;
      const r = (art?.width || Math.min(this.width * 0.48, 220)) / 2 + 12;
      const strike = Math.exp(-(((t - 0.48) / 0.19) ** 2));
      const breakUp = broken ? easeOut((t - 0.48) / 1.25) : 0;
      const intensity = easeOut(t / 0.54) * (0.55 + 0.07 * Math.sin(t * 2.8) + (attack || broken ? 0.37 * strike : 0));

      ctx.save();
      ctx.translate(x, y);
      const aura = ctx.createRadialGradient(0, 0, r * 0.78, 0, 0, r * 2.25);
      aura.addColorStop(0, glow);
      aura.addColorStop(0.4, glow + '66');
      aura.addColorStop(1, glow + '00');
      ctx.globalAlpha = intensity;
      ctx.fillStyle = aura;
      ctx.fillRect(-r * 2.3, -r * 2.3, r * 4.6, r * 4.6);

      // Pointed arches, each on its own pivot so the seal can fracture.
      const reach = attack ? 0.94 * (1 - easeOut(t / 0.54)) : 0;
      const orbit = r * (1 + reach) + 8;
      ctx.save();
      ctx.rotate((dawn ? -0.022 : 0.055) * t);
      for (let i = 0; i < 24; i++) {
        ctx.rotate(TAU / 24);
        ctx.save();
        const shard = this.particles[i];
        ctx.translate(0, -orbit - breakUp * r * shard.length * 0.48);
        ctx.rotate(breakUp * (shard.phase - 0.5) * 4);
        const span = orbit * 0.125;
        const tip = i % 3 === 0 ? 18 : 9;
        ctx.globalAlpha = intensity * (1 - breakUp * 0.91);
        ctx.strokeStyle = metal;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-span, 1);
        ctx.quadraticCurveTo(-3, -1, 0, -tip);
        ctx.quadraticCurveTo(3, -1, span, 1);
        ctx.stroke();
        ctx.fillStyle = i % 3 === 0 ? metal : accent;
        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.lineTo(2.2, -2);
        ctx.lineTo(0, 3);
        ctx.lineTo(-2.2, -2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Two crescents converge to attack. Wards ripple outwards, iron gates close in pairs.
      const sweep = easeOut(t / (dawn ? 1.9 : 0.66));
      ctx.save();
      ctx.rotate(gate ? 0 : (attack ? -1.6 * sweep - 0.28 * t : 0.12 * t));
      ctx.shadowColor = accent;
      ctx.shadowBlur = 9;
      ctx.strokeStyle = metal;
      for (const side of [-1, 1]) {
        ctx.save();
        if (side < 0) ctx.rotate(Math.PI);
        if (gate) ctx.translate((1 - sweep) * this.width * 0.45, 0);
        ctx.globalAlpha = intensity * (1 - breakUp);
        ctx.lineWidth = attack ? 2 : 1.2;
        const angle = (attack ? 1.13 : 1.54) * sweep;
        ctx.beginPath();
        ctx.arc(0, 0, orbit + 1, -angle, angle);
        ctx.stroke();
        if (attack || gate) {
          ctx.fillStyle = accent;
          ctx.beginPath();
          ctx.arc(0, 0, orbit + 5, -angle, angle);
          ctx.arc(0, 0, orbit + 10, angle, -angle, true);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();

      if (shield || attack || broken) {
        const wave = easeOut((t - 0.43) / 1.4);
        ctx.globalAlpha = 0.65 * (1 - wave) * sweep;
        ctx.strokeStyle = accent;
        ctx.lineWidth = shield ? 2 : 1;
        ctx.beginPath();
        ctx.arc(0, 0, r + r * wave * 0.88, 0, TAU);
        ctx.stroke();
      }

      // Bright facets turn into ash on death, drift down at dawn or rise during healing.
      this.particles.forEach((p, i) => {
        const burst = broken && i < 38;
        const age = burst ? clamp((t - 0.48 - p.phase * 0.17) * p.speed / 1.7)
          : (p.phase + t * p.speed * (attack ? 0.48 : 0.22)) % 1;
        const dist = r * (1.02 + p.length * (attack ? 1 - age : burst ? easeOut(age) : age));
        const angle = p.angle + (attack ? age ** 2 * 1.5 : 0.14 * t);
        const dy = burst ? age ** 2 * 115 : (dawn ? 1 : -1) * age * 42;
        const size = p.size * (burst ? 1.7 : 1);
        ctx.save();
        ctx.translate(Math.cos(angle) * dist, Math.sin(angle) * dist + dy);
        ctx.rotate(burst ? p.angle + age * 6 : attack ? angle : 0);
        ctx.globalAlpha = Math.sin(age * Math.PI) * Math.min(1, t * 5) * (burst ? 1 : 0.77);
        ctx.fillStyle = i % 3 ? accent : metal;
        ctx.beginPath();
        ctx.moveTo(0, -size * 1.8);
        ctx.lineTo(size * 0.6, 0);
        ctx.lineTo(0, size * 1.8);
        ctx.lineTo(-size * 0.6, 0);
        ctx.fill();
        ctx.restore();
      });
      ctx.restore();
    }

    _drawBat(ctx, b, t) {
      const flap = Math.sin(t * 0.014 + b.phase) * 9;
      ctx.save();
      ctx.translate(b.x, b.y + Math.sin(t * 0.004 + b.phase) * b.amp);
      ctx.scale(b.scale, b.scale);
      ctx.fillStyle = 'rgba(15, 10, 20, 0.88)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-14, -14 + flap, -28, -4 + flap);
      ctx.quadraticCurveTo(-14, 4, -6, 6);
      ctx.lineTo(0, 2);
      ctx.lineTo(6, 6);
      ctx.quadraticCurveTo(14, 4, 28, -4 + flap);
      ctx.quadraticCurveTo(14, -14 + flap, 0, 0);
      ctx.fill();
      ctx.restore();
    }

    _tick(now) {
      const elapsed = Math.max(0, now - this.startTime);
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const cx = w / 2;
      const cy = h / 2;

      ctx.clearRect(0, 0, w, h);

      if (SEALS[this.mode]) {
        this._drawSeal(ctx, elapsed);
      } else if (this.mode === 'died_bomb') {
        // Lit fuse spark before detonation (0-240ms), then shockwave + explosion
        if (elapsed < 240) {
          const p = elapsed / 240;
          const fx = cx - 90 + p * 90;
          const fy = cy + 60 - p * 60;
          ctx.strokeStyle = '#fb923c';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(cx - 90, cy + 60);
          ctx.lineTo(fx, fy);
          ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.shadowColor = '#f97316';
          ctx.shadowBlur = 22;
          ctx.beginPath();
          ctx.arc(fx, fy, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        } else {
          const dt = elapsed - 240;
          if (dt < 260) {
            ctx.fillStyle = `rgba(254, 240, 138, ${(1 - dt / 260) * 0.72})`;
            ctx.fillRect(0, 0, w, h);
          }
          // Expanding shockwave ring
          if (dt < 1100) {
            const rp = dt / 1100;
            ctx.strokeStyle = `rgba(251, 146, 60, ${1 - rp})`;
            ctx.lineWidth = 10 * (1 - rp);
            ctx.beginPath();
            ctx.arc(cx, cy, 30 + rp * Math.max(w, h) * 0.65, 0, Math.PI * 2);
            ctx.stroke();
          }
          for (const p of this.particles) {
            if (p.alpha <= 0.02) continue;
            p.x += p.vx;
            p.y += p.vy;
            p.vy += p.gravity;
            p.vx *= 0.975;
            p.alpha -= p.decay;
            if (p.alpha <= 0) continue;
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
      } else if (this.mode === 'night') {
        // Twinkling stars + flying vampire bats across the night sky
        for (const s of this.particles) {
          const a = 0.25 + 0.65 * Math.abs(Math.sin(elapsed * 0.002 + s.phase));
          ctx.fillStyle = `rgba(248, 250, 252, ${a})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
        for (const b of this.bats) {
          b.x += b.vx;
          if (b.x > w + 70) b.x = -70;
          this._drawBat(ctx, b, elapsed);
        }
      } else if (this.mode === 'day') {
        // Sweeping golden dawn sunbeams + floating warm dust
        ctx.save();
        ctx.translate(cx, h * 0.12);
        for (let i = -3; i <= 3; i++) {
          const angle = i * 0.22 + Math.sin(elapsed * 0.001 + i) * 0.04;
          ctx.save();
          ctx.rotate(angle);
          const g = ctx.createLinearGradient(0, 0, 0, h * 0.9);
          g.addColorStop(0, 'rgba(253, 230, 138, 0.22)');
          g.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(-24, 0);
          ctx.lineTo(24, 0);
          ctx.lineTo(80, h * 0.9);
          ctx.lineTo(-80, h * 0.9);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();

        for (const p of this.particles) {
          p.y += p.vy;
          p.x += p.vx + Math.sin(elapsed * 0.002 + p.phase) * 0.35;
          if (p.y < -10) p.y = h + 10;
          ctx.fillStyle = `rgba(253, 230, 138, ${p.alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Lynch / Intel / Victory: rising embers & glowing sparks + sweeping reticle on intel_positive
        if (this.mode === 'intel_positive') {
          const r = 135 + Math.sin(elapsed * 0.008) * 10;
          ctx.save();
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([12, 10]);
          ctx.translate(cx, cy);
          ctx.rotate(elapsed * 0.0015);
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        for (const p of this.particles) {
          p.y += p.vy;
          p.x += p.vx + Math.sin(elapsed * 0.004 + p.phase) * 0.65;
          if (p.y < -20) {
            p.y = h + 20;
            p.x = Math.random() * w;
          }
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      this.rafId = requestAnimationFrame(this._tick);
    }
  }

  // Dedicated 60fps Landing Screen Atmospheric FX:
  // Rising glowing fire sparks/embers + sweeping cold wind gusts/mist + gliding night bats
  class VampirLandingFX {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas ? canvas.getContext('2d') : null;
      this.rafId = null;
      this.running = false;
      this.w = 0;
      this.h = 0;
      this.sparks = [];
      this.winds = [];
      this.bats = [];
      this.startTime = 0;
      this._tick = this._tick.bind(this);
      this._onResize = this._resize.bind(this);
    }

    _resize() {
      if (!this.canvas || !this.ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = window.innerWidth;
      this.h = window.innerHeight;
      this.canvas.width = Math.floor(this.w * dpr);
      this.canvas.height = Math.floor(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    _spawnSpark(randomY = false) {
      const palette = ['#fef08a', '#fb923c', '#f97316', '#ef4444', '#fda4af'];
      const speed = 0.65 + Math.random() * 1.9;
      return {
        x: Math.random() * this.w,
        y: randomY ? Math.random() * this.h : this.h + 8 + Math.random() * 60,
        vx: (Math.random() - 0.35) * 0.8,
        vy: -speed,
        r: 1.3 + Math.random() * 2.6,
        alpha: 0.45 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        sway: 0.4 + Math.random() * 1.1,
        color: palette[Math.floor(Math.random() * palette.length)],
        tail: 5 + Math.random() * 12
      };
    }

    _spawnWind(randomX = false) {
      const len = 140 + Math.random() * 220;
      return {
        x: randomX ? Math.random() * (this.w + len) - len : -len - Math.random() * 120,
        y: 60 + Math.random() * (this.h - 120),
        len,
        vx: 1.4 + Math.random() * 2.2,
        amp: 8 + Math.random() * 18,
        freq: 0.014 + Math.random() * 0.012,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.08 + Math.random() * 0.13,
        width: 1.2 + Math.random() * 2.2,
        cold: Math.random() > 0.32
      };
    }

    start() {
      if (!this.canvas || !this.ctx || this.running) return;
      this.running = true;
      this._resize();
      window.addEventListener('resize', this._onResize);
      this.startTime = performance.now();

      const sparkCount = this.w < 600 ? 42 : 60;
      this.sparks = Array.from({ length: sparkCount }, () => this._spawnSpark(true));
      this.winds = Array.from({ length: 6 }, () => this._spawnWind(true));
      // Sparse distant silhouettes high in the sky, well behind the card & above the logo
      this.bats = Array.from({ length: 2 }, (_, i) => ({
        x: -120 - i * Math.max(260, this.w * 0.75),
        y: 18 + Math.random() * 44,
        vx: 0.55 + Math.random() * 0.45,
        scale: 0.36 + Math.random() * 0.18,
        flapOffset: Math.random() * Math.PI * 2
      }));

      this.rafId = requestAnimationFrame(this._tick);
    }

    stop() {
      this.running = false;
      window.removeEventListener('resize', this._onResize);
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (this.ctx) this.ctx.clearRect(0, 0, this.w, this.h);
    }

    _tick(now) {
      if (!this.running || !this.ctx) return;
      const elapsed = Math.max(0, now - this.startTime);
      const ctx = this.ctx;
      const w = this.w;
      const h = this.h;
      ctx.clearRect(0, 0, w, h);

      // 1. Subtle bottom fire-ember glow haze
      const baseGlow = ctx.createLinearGradient(0, h, 0, h * 0.58);
      const breathe = 0.14 + Math.sin(elapsed * 0.0018) * 0.05;
      baseGlow.addColorStop(0, `rgba(220, 38, 69, ${breathe})`);
      baseGlow.addColorStop(0.5, `rgba(180, 60, 20, ${breathe * 0.45})`);
      baseGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = baseGlow;
      ctx.fillRect(0, h * 0.55, w, h * 0.45);

      // 2. Cold drifting wind ribbons / mist gusts
      for (const wg of this.winds) {
        wg.x += wg.vx;
        if (wg.x - 40 > w) Object.assign(wg, this._spawnWind(false));
        ctx.save();
        const grad = ctx.createLinearGradient(wg.x, wg.y, wg.x + wg.len, wg.y);
        const rgb = wg.cold ? '186, 214, 245' : '252, 165, 165';
        grad.addColorStop(0, `rgba(${rgb}, 0)`);
        grad.addColorStop(0.45, `rgba(${rgb}, ${wg.alpha})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = wg.width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let dx = 0; dx <= wg.len; dx += 14) {
          const px = wg.x + dx;
          const py = wg.y + Math.sin(dx * wg.freq + elapsed * 0.0024 + wg.phase) * wg.amp;
          if (dx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 3. Occasional subtle silhouette bats high in upper sky (strictly behind card/logo)
      for (const b of this.bats) {
        b.x += b.vx;
        if (b.x > w + 90) {
          b.x = -180 - Math.random() * Math.max(260, w * 0.65);
          b.y = 18 + Math.random() * 44;
        }
        const flap = Math.sin(elapsed * 0.01 + b.flapOffset) * 7;
        ctx.save();
        ctx.translate(b.x, b.y + Math.sin(elapsed * 0.0022 + b.flapOffset) * 4);
        ctx.scale(b.scale, b.scale);
        ctx.fillStyle = 'rgba(18, 8, 16, 0.55)';
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.24)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-14, -14 + flap, -28, -2 + flap * 0.7);
        ctx.quadraticCurveTo(-15, 6, -5, 4);
        ctx.lineTo(0, 8);
        ctx.lineTo(5, 4);
        ctx.quadraticCurveTo(15, 6, 28, -2 + flap * 0.7);
        ctx.quadraticCurveTo(14, -14 + flap, 0, 0);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 4. Rising glowing fire sparks / embers with fiery motion tails
      for (const p of this.sparks) {
        const driftX = p.vx + Math.sin(elapsed * 0.0028 + p.phase) * p.sway;
        p.x += driftX;
        p.y += p.vy;
        if (p.y < -24 || p.x < -30 || p.x > w + 30) {
          Object.assign(p, this._spawnSpark(false));
          continue;
        }
        const heightFade = Math.min(1, p.y / (h * 0.28));
        const flicker = 0.65 + 0.35 * Math.sin(elapsed * 0.014 + p.phase);
        const a = Math.max(0, Math.min(1, p.alpha * heightFade * flicker));

        ctx.save();
        ctx.globalAlpha = a * 0.55;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, p.r * 0.75);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - driftX * 3.5, p.y - p.vy * (p.tail * 0.55));
        ctx.stroke();

        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      this.rafId = requestAnimationFrame(this._tick);
    }
  }

  window.VampirFX = VampirFX;
  window.VampirLandingFX = VampirLandingFX;
})();
