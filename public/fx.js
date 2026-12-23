(() => {
  'use strict';

  // Zero-dependency 60fps Canvas 2D Motion & VFX Engine for Vampir
  // Renders choreographed intros (blade slashes, X cuts, explosions, embers, blood drips,
  // arcane shield clash, police bars slam, flying bats, sunrise rays, lynch stamp dust).

  class VampirFX {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.rafId = null;
      this.mode = null;
      this.startTime = 0;
      this.particles = [];
      this.drips = [];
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
      this.drips = [];
      this.bats = [];
      if (this.ctx) this.ctx.clearRect(0, 0, this.width, this.height);
    }

    start(mode) {
      this.stop();
      this._resize();
      this.mode = mode;
      this.startTime = performance.now();
      this._seed(mode);
      this.rafId = requestAnimationFrame(this._tick);
    }

    _seed(mode) {
      const w = this.width;
      const h = this.height;
      const cx = w / 2;
      const cy = h / 2;

      if (mode === 'died_murder') {
        // Blood droplets & sparks exploding from X slash
        for (let i = 0; i < 65; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 2.5 + Math.random() * 8.5;
          this.particles.push({
            x: cx + (Math.random() - 0.5) * 90,
            y: cy + (Math.random() - 0.5) * 90,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 1.5,
            r: 2 + Math.random() * 5,
            alpha: 0.95,
            delay: i < 32 ? 120 : 340,
            color: Math.random() > 0.25 ? '#dc2626' : '#fca5a5',
            gravity: 0.22
          });
        }
        // Top viscous blood drips
        const count = Math.max(12, Math.floor(w / 28));
        for (let i = 0; i < count; i++) {
          this.drips.push({
            x: (i + 0.5) * (w / count) + (Math.random() - 0.5) * 14,
            w: 6 + Math.random() * 14,
            len: 0,
            maxLen: 70 + Math.random() * (h * 0.34),
            speed: 0.7 + Math.random() * 1.9,
            delay: 280 + Math.random() * 500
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
      } else if (mode === 'saved_doctor') {
        // Rising luminous emerald/gold healing motes & '+' crosses
        for (let i = 0; i < 52; i++) {
          this.particles.push({
            x: Math.random() * w,
            y: h + Math.random() * 160,
            vx: (Math.random() - 0.5) * 0.8,
            vy: -(1.4 + Math.random() * 2.6),
            size: 10 + Math.random() * 14,
            isCross: i % 3 === 0,
            alpha: 0.4 + Math.random() * 0.6,
            wobble: Math.random() * Math.PI * 2,
            color: i % 4 === 0 ? '#fde68a' : '#34d399'
          });
        }
      } else if (mode === 'protected_shield') {
        // Deflected crimson sparks bursting off the arcane dome
        for (let i = 0; i < 75; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 3 + Math.random() * 7;
          this.particles.push({
            x: cx,
            y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            r: 2 + Math.random() * 4,
            alpha: 1,
            delay: 320,
            color: i % 2 === 0 ? '#a78bfa' : '#fde68a',
            gravity: 0.06
          });
        }
      } else if (mode === 'blocked_police') {
        // Impact dust when iron bars slam
        for (let i = 0; i < 40; i++) {
          this.particles.push({
            x: Math.random() * w,
            y: h * 0.88,
            vx: (Math.random() - 0.5) * 3,
            vy: -(1 + Math.random() * 3.5),
            r: 4 + Math.random() * 10,
            alpha: 0.5,
            delay: 280,
            color: '#93c5fd',
            gravity: 0.04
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

    _drawSlash(ctx, x1, y1, x2, y2, progress, color, glow) {
      if (progress <= 0) return;
      const p = Math.min(1, progress);
      const ex = x1 + (x2 - x1) * p;
      const ey = y1 + (y2 - y1) * p;
      const fade = progress > 1 ? Math.max(0, 1 - (progress - 1) * 0.9) : 1;
      if (fade <= 0.01) return;

      ctx.save();
      ctx.globalAlpha = fade;
      ctx.lineCap = 'round';
      ctx.shadowColor = glow;
      ctx.shadowBlur = 24;

      // Outer crimson glow stroke
      ctx.strokeStyle = glow;
      ctx.lineWidth = 14 * (1 - p * 0.25);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Razor bright core
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(ex, ey);
      ctx.stroke();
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

      if (this.mode === 'died_murder') {
        // 1) First diagonal slash (0ms - 280ms)
        const s1 = elapsed / 240;
        this._drawSlash(ctx, cx - 150, cy - 150, cx + 150, cy + 150, s1, '#fff5f5', '#ef4444');
        // 2) Second crossing slash forming dramatic X (260ms - 520ms)
        if (elapsed > 250) {
          const s2 = (elapsed - 250) / 240;
          this._drawSlash(ctx, cx + 150, cy - 150, cx - 150, cy + 150, s2, '#fff5f5', '#dc2626');
        }
        // Flash on impact
        if (elapsed > 140 && elapsed < 260) {
          ctx.fillStyle = `rgba(220, 38, 38, ${(1 - (elapsed - 140) / 120) * 0.35})`;
          ctx.fillRect(0, 0, w, h);
        }
        if (elapsed > 360 && elapsed < 500) {
          ctx.fillStyle = `rgba(239, 68, 68, ${(1 - (elapsed - 360) / 140) * 0.42})`;
          ctx.fillRect(0, 0, w, h);
        }
        // Dripping blood streaks from top
        ctx.save();
        for (const d of this.drips) {
          if (elapsed < d.delay) continue;
          d.len = Math.min(d.maxLen, d.len + d.speed);
          const grad = ctx.createLinearGradient(d.x, 0, d.x, d.len + 12);
          grad.addColorStop(0, 'rgba(127, 29, 29, 0.92)');
          grad.addColorStop(0.75, 'rgba(220, 38, 38, 0.85)');
          grad.addColorStop(1, 'rgba(153, 27, 27, 0.92)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.roundRect(d.x - d.w / 2, -6, d.w, d.len, d.w / 2);
          ctx.fill();
        }
        ctx.restore();
        // Flying blood splatter particles
        for (const p of this.particles) {
          if (elapsed < p.delay || p.alpha <= 0.02) continue;
          p.x += p.vx;
          p.y += p.vy;
          p.vy += p.gravity;
          p.vx *= 0.985;
          p.alpha *= 0.982;
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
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
      } else if (this.mode === 'saved_doctor') {
        // Rotating emerald light rays + rising glowing + particles
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(elapsed * 0.00045);
        for (let i = 0; i < 8; i++) {
          ctx.rotate(Math.PI / 4);
          const g = ctx.createLinearGradient(0, 0, 0, -Math.max(w, h) * 0.6);
          g.addColorStop(0, 'rgba(16, 185, 129, 0.22)');
          g.addColorStop(1, 'rgba(16, 185, 129, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(-18, 0);
          ctx.lineTo(18, 0);
          ctx.lineTo(54, -Math.max(w, h) * 0.55);
          ctx.lineTo(-54, -Math.max(w, h) * 0.55);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        for (const p of this.particles) {
          p.y += p.vy;
          p.x += Math.sin(elapsed * 0.003 + p.wobble) * 0.6 + p.vx;
          if (p.y < -40) p.y = h + 30;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 12;
          if (p.isCross) {
            ctx.font = `800 ${Math.round(p.size)}px system-ui, sans-serif`;
            ctx.fillText('+', p.x, p.y);
          } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * 0.24, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      } else if (this.mode === 'protected_shield') {
        // Incoming crimson strike deflected at 320ms by glowing violet hex shield!
        if (elapsed < 460) {
          this._drawSlash(ctx, cx - 180, cy - 160, cx - 15, cy - 10, elapsed / 300, '#fff', '#ef4444');
        }
        const domeP = Math.min(1, elapsed / 450);
        const pulse = 1 + Math.sin(elapsed * 0.008) * 0.04;
        ctx.save();
        ctx.strokeStyle = 'rgba(167, 139, 250, 0.85)';
        ctx.shadowColor = '#8b5cf6';
        ctx.shadowBlur = 28;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, 130 * domeP * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        for (const p of this.particles) {
          if (elapsed < p.delay || p.alpha <= 0.02) continue;
          p.x += p.vx;
          p.y += p.vy;
          p.vy += p.gravity;
          p.alpha *= 0.968;
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else if (this.mode === 'blocked_police') {
        // Sweeping Red & Blue police siren beams + heavy iron bars slamming down!
        const sweep = Math.sin(elapsed * 0.007);
        const g1 = ctx.createRadialGradient(w * (0.2 + sweep * 0.15), 0, 20, w * 0.25, h * 0.4, w * 0.7);
        g1.addColorStop(0, 'rgba(37, 99, 235, 0.45)');
        g1.addColorStop(1, 'rgba(37, 99, 235, 0)');
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, w, h);

        const g2 = ctx.createRadialGradient(w * (0.8 - sweep * 0.15), 0, 20, w * 0.75, h * 0.4, w * 0.7);
        g2.addColorStop(0, 'rgba(239, 68, 68, 0.4)');
        g2.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = g2;
        ctx.fillRect(0, 0, w, h);

        // Slamming steel bars (drop from top 0-300ms)
        const drop = Math.min(1, Math.pow(elapsed / 290, 2));
        const barCount = Math.max(5, Math.floor(w / 72));
        const barH = h * drop;
        ctx.save();
        for (let i = 1; i < barCount; i++) {
          const bx = (i * w) / barCount;
          const bg = ctx.createLinearGradient(bx - 6, 0, bx + 6, 0);
          bg.addColorStop(0, 'rgba(30, 41, 59, 0.78)');
          bg.addColorStop(0.5, 'rgba(148, 163, 184, 0.55)');
          bg.addColorStop(1, 'rgba(15, 23, 42, 0.82)');
          ctx.fillStyle = bg;
          ctx.fillRect(bx - 5, 0, 10, barH);
        }
        ctx.restore();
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
