(() => {
  'use strict';

  const TEAM_LABELS = {
    good: 'İyi',
    bad: 'Kötü',
    neutral: 'Tarafsız'
  };

  const FALLBACK_ROLES = {
    deli: { id: 'deli', artId: 'deli', name: 'Deli', team: 'good', shortDesc: 'Kendini başka bir iyi rol sanır ama yeteneği işlemez ve yanlış/rastgele bilgi alır.' },
    polis: { id: 'polis', artId: 'polis', name: 'Polis', team: 'good', shortDesc: 'Gece seçtiği oyuncunun yeteneğini engeller. Üst üste aynı kişiyi engelleyemez; Seri Katil\'i durduramaz.' },
    gozcu: { id: 'gozcu', artId: 'gozcu', name: 'Gözcü', team: 'good', shortDesc: 'Gece seçtiği evi izler ve oraya kimlerin uğradığını görür.' },
    buyucu: { id: 'buyucu', artId: 'buyucu', name: 'Büyücü', team: 'good', shortDesc: 'Seçtiği oyuncuyu gece koruma kalkanına alır (+1). Kendisi dahil üst üste aynı kişiyi koruyamaz; Polis onu engelleyemez.' },
    avci: { id: 'avci', artId: 'avci', name: 'Avcı', team: 'good', shortDesc: 'Gece bir oyuncuyu sorgular; Kötü takımda veya Soytarı ise Pozitif, değilse Negatif alır.' },
    doktor: { id: 'doktor', artId: 'doktor', name: 'Doktor', team: 'good', shortDesc: 'Gece saldırıya uğrayan başka bir oyuncuyu hayata döndürür (kendini koruyamaz).' },
    ispiyoncu: { id: 'ispiyoncu', artId: 'ispiyoncu', name: 'İspiyoncu', team: 'good', shortDesc: 'Tüm oyun boyunca yalnızca 1 kez gece seçtiği oyuncunun rolünü öğrenir.' },
    vampir: { id: 'vampir', artId: 'vampir', name: 'Vampir', team: 'bad', shortDesc: 'Kötü takımın saf avcısı. Her gece bağımsız hedef seçip saldırır.' },
    kotu_polis: { id: 'kotu_polis', artId: 'kotu_polis', baseRole: 'polis', name: 'Kötü Polis', team: 'bad', shortDesc: 'Kötü takım üyesi. Gece ister öldürür, ister hedefi engeller (üst üste aynı kişiyi engelleyemez).' },
    kotu_gozcu: { id: 'kotu_gozcu', artId: 'kotu_gozcu', baseRole: 'gozcu', name: 'Kötü Gözcü', team: 'bad', shortDesc: 'Kötü takım üyesi. Gece ister öldürür, ister bir evi gözetler.' },
    kotu_buyucu: { id: 'kotu_buyucu', artId: 'kotu_buyucu', baseRole: 'buyucu', name: 'Kötü Büyücü', team: 'bad', shortDesc: 'Kötü takım üyesi. Gece ister öldürür, ister koruma verir (üst üste aynı kişiyi koruyamaz).' },
    kotu_ispiyoncu: { id: 'kotu_ispiyoncu', artId: 'kotu_ispiyoncu', baseRole: 'ispiyoncu', name: 'Kötü İspiyoncu', team: 'bad', shortDesc: 'Kötü takım üyesi. Gece ister öldürür, ister oyun boyunca 1 kez birinin rolünü öğrenir.' },
    serikatil: { id: 'serikatil', artId: 'serikatil', name: 'Seri Katil', team: 'neutral', shortDesc: 'Her gece tek başına birini öldürür; kurbanının rolü gizli kalır (Bilinmiyor). Polis durduramaz.' },
    survivor: { id: 'survivor', artId: 'survivor', name: 'Survivor', team: 'neutral', shortDesc: 'Kalkan hakkıyla kendini korur. Hayatta kalırsa kazananla birlikte kazanır.' },
    hirsiz: { id: 'hirsiz', artId: 'hirsiz', name: 'Hırsız', team: 'neutral', shortDesc: 'İstediği gece birini öldürüp rolünü çalar; kurbanının rolü gizli kalır (Bilinmiyor).' },
    bombaci: { id: 'bombaci', artId: 'bombaci', name: 'Bombacı', team: 'neutral', shortDesc: 'Evlere dinamit yerleştirir ve seçtiği gece hepsini patlatır.' },
    soytari: { id: 'soytari', artId: 'soytari', name: 'Soytarı', team: 'neutral', shortDesc: 'Amacı gündüz oylamasında kendini köye astırmaktır; asılırsa anında kazanır! Avcı sorgusunda Kötü görünür.' }
  };

  let ws = null;
  let reconnectTimer = null;
  let reconnectAttempts = 0;
  let pendingOutbound = [];
  let lastServerPacketAt = 0;
  let probeTimer = null;
  let connBannerTimer = null;
  let wakeLockSentinel = null;
  let assetsPreloaded = false;
  let session = { roomCode: null, playerId: null, token: null };
  let gameState = null;
  let serverRoleDefs = null;
  let clockOffsetMs = 0;
  let cinematicTimeout = null;
  const $ = (id) => document.getElementById(id);

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function playerAvatarUrl(p) {
    if (!p || !p.photoVer || !gameState?.code) return null;
    return `/api/avatar/${encodeURIComponent(gameState.code)}/${encodeURIComponent(p.id)}?v=${p.photoVer}`;
  }

  function resolveRoleTeam(roleName, roleTeam, roleUnknown) {
    if (roleUnknown || roleName === 'Bilinmiyor') return null;
    if (roleTeam && ['good', 'bad', 'neutral'].includes(roleTeam)) return roleTeam;
    if (!roleName) return null;
    const clean = String(roleName).replace(/\s*💥\s*/g, '').trim().toLowerCase();
    const defs = Object.values(serverRoleDefs || gameState?.roleDefs || FALLBACK_ROLES);
    const match = defs.find((r) => r.name.toLowerCase() === clean);
    return match?.team || null;
  }

  function roleBadgeMeta(roleName, roleTeam, roleUnknown) {
    if (roleUnknown || roleName === 'Bilinmiyor') {
      return { cls: 'is-unknown', label: 'Bilinmiyor' };
    }
    const team = resolveRoleTeam(roleName, roleTeam, roleUnknown);
    const cls = team ? `team-${team}` : '';
    const teamWord = team ? ` · ${TEAM_LABELS[team]}` : '';
    return { cls, label: `${roleName}${teamWord}` };
  }

  function showToast(message, kind = 'error') {
    const el = document.createElement('div');
    el.className = `toast ${kind === 'success' ? 'toast-success' : ''}`;
    el.textContent = message;
    $('toast-container').appendChild(el);
    setTimeout(() => el.remove(), 3800);
  }

  const STAGE_ART = {
    night: `<svg viewBox="0 0 100 100" width="94" height="94" fill="none"><path d="M10 82 Q50 64 90 82" stroke="rgba(255,255,255,0.22)" stroke-width="2.2" fill="none"/><g class="celestial-rise"><path d="M58 18c-14 1.5-25 13-25 27 0 14 11 26 25 26 6.5 0 12.5-2.2 17-6-13 2.5-24-7-24-20 0-13 10-23 23-23-4.5-3-10-4.5-16-4Z" fill="#ef4444"/><circle cx="24" cy="28" r="2.2" fill="#fde68a"/><circle cx="78" cy="34" r="2.4" fill="#fde68a"/><circle cx="34" cy="48" r="1.6" fill="#e2e8f0"/></g></svg>`,
    day: `<svg viewBox="0 0 100 100" width="94" height="94" fill="none"><path d="M10 82 Q50 64 90 82" stroke="rgba(253,230,138,0.4)" stroke-width="2.2" fill="none"/><g class="celestial-rise"><circle cx="50" cy="54" r="20" fill="#f59e0b"/><path d="M50 18v10M22 33l7 7M78 33l-7 7M12 56h10M78 56h10" stroke="#fde68a" stroke-width="3" stroke-linecap="round"/></g></svg>`,
    lynch: `<svg viewBox="0 0 100 100" width="94" height="94" fill="none"><path d="M22 86V16h48" stroke="#fca5a5" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><g class="lynch-swing"><line x1="64" y1="16" x2="64" y2="44" stroke="#fca5a5" stroke-width="3"/><circle cx="64" cy="56" r="11" stroke="#ef4444" stroke-width="3.2"/></g></svg>`,
    skull: '<img src="/assets/vanitas.svg?v=1" alt="" width="130" height="130">',
    ended: `<svg viewBox="0 0 100 100" width="94" height="94" fill="none"><g class="celestial-rise"><path d="M50 14c0 0-24 27-24 44a24 24 0 0 0 48 0C74 41 50 14 50 14Z" fill="#dc2645" stroke="#fda4af" stroke-width="2.5"/></g></svg>`,
    ended_bad: `<svg viewBox="0 0 100 100" width="94" height="94" fill="none"><g class="celestial-rise"><path d="M50 14c0 0-24 27-24 44a24 24 0 0 0 48 0C74 41 50 14 50 14Z" fill="#dc2645" stroke="#fda4af" stroke-width="2.5"/></g></svg>`,
    ended_good: `<svg viewBox="0 0 100 100" width="94" height="94" fill="none"><g class="celestial-rise"><path d="M50 12l28 11v21c0 20-12 34-28 42-16-8-28-22-28-42V23l28-11Z" fill="rgba(16,185,129,0.28)" stroke="#34d399" stroke-width="3.2"/><path d="M36 50l10 10 19-20" stroke="#fde68a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`,
    ended_neutral: `<svg viewBox="0 0 100 100" width="94" height="94" fill="none"><g class="celestial-rise"><path d="M18 70l8-34 24 18 24-18 8 34H18Z" fill="rgba(245,158,11,0.34)" stroke="#fbbf24" stroke-width="3" stroke-linejoin="round"/><circle cx="26" cy="30" r="4.5" fill="#fde68a"/><circle cx="50" cy="22" r="5.5" fill="#fbbf24"/><circle cx="74" cy="30" r="4.5" fill="#fde68a"/><rect x="20" y="74" width="60" height="7" rx="3.5" fill="#f59e0b"/></g></svg>`,
    bomb_blast: `<svg class="bomb-blast-svg" viewBox="0 0 100 100" width="98" height="98" fill="none"><circle cx="50" cy="52" r="42" fill="rgba(249,115,22,0.28)"/><path d="M50 6l9 22 24-11-10 23 23 11-24 8 10 24-24-11-8 22-9-22-24 11 10-24-23-8 23-11-10-23 24 11Z" fill="#f97316" stroke="#fde047" stroke-width="2.2" stroke-linejoin="round"/><circle cx="50" cy="52" r="18" fill="#fef08a"/><circle cx="50" cy="52" r="9" fill="#ffffff"/></svg>`,
    no_lynch: `<svg viewBox="0 0 100 100" width="94" height="94" fill="none"><g class="celestial-rise"><line x1="50" y1="18" x2="50" y2="78" stroke="#cbd5e1" stroke-width="3.5" stroke-linecap="round"/><line x1="30" y1="78" x2="70" y2="78" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"/><line x1="20" y1="30" x2="80" y2="30" stroke="#fde68a" stroke-width="3.2" stroke-linecap="round"/><path d="M20 30l-9 22h18l-9-22Z" stroke="#fde68a" stroke-width="2.4" fill="rgba(253,230,138,0.16)"/><path d="M80 30l-9 22h18l-9-22Z" stroke="#fde68a" stroke-width="2.4" fill="rgba(253,230,138,0.16)"/></g></svg>`
  };

  let cinematicQueue = [];
  let stageRunId = 0;
  const sfx = window.VampirSFX ? new window.VampirSFX() : null;
  const fxEngine = window.VampirFX ? new window.VampirFX($('event-fx-canvas')) : null;
  const landingFx = window.VampirLandingFX ? new window.VampirLandingFX($('landing-fx-canvas')) : null;
  if (landingFx && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) landingFx.start();
  if (sfx) sfx.startAmbient();

  const CARD_SWAP_MS = 320;
  const STAGE_EXIT_MS = 400;
  const DEFAULT_TIMING = {
    ROLE_REVEAL_MS: 4200,
    MAYOR_INTRO_MS: 3200,
    MAYOR_ELECTED_MS: 4000,
    NIGHT_FALL_MS: 4400,
    PERSONAL_FEEDBACK_MS: 5400,
    EXPLOSION_MS: 4200,
    SPY_ANNOUNCE_MS: 4400,
    SUSPENSE_MS: 2200,
    MORNING_REVEAL_MS: 5400,
    DAY_DECISION_MS: 4800
  };

  function isEventStageActive() {
    const stage = $('event-stage');
    return Boolean(
      (stage && !stage.classList.contains('hidden')) ||
      cinematicQueue.length > 0
    );
  }

  function syncGameMusic() {
    if (!sfx) return;
    if (isEventStageActive()) {
      sfx.setMusicMode('none');
      return;
    }
    const inGameScreen = gameState && gameState.phase !== 'lobby';
    if (inGameScreen) {
      sfx.setMusicMode(gameState?.phase === 'night' ? 'night' : 'none');
    }
  }

  function preloadGameAssets() {
    if (assetsPreloaded) return;
    assetsPreloaded = true;
    const roles = [
      'vampir', 'doktor', 'polis', 'gozcu', 'deli', 'survivor',
      'avci', 'buyucu', 'ispiyoncu', 'serikatil', 'hirsiz', 'bombaci', 'soytari',
      'kotu_buyucu', 'kotu_polis', 'kotu_gozcu', 'kotu_ispiyoncu'
    ];
    const scenes = [
      'attack_strike', 'doctor_heal', 'doctor_tea',
      'police_arrest', 'police_quiet', 'survivor_shield', 'thief_fail'
    ];
    const urls = [
      ...roles.map((r) => `/assets/roles/${r}.webp?v=4`),
      ...scenes.map((sc) => `/assets/scenes/${sc}.webp?v=2`)
    ];
    let idx = 0;
    const maxConcurrent = 2;
    const pump = () => {
      if (idx >= urls.length) return;
      const src = urls[idx++];
      const img = new Image();
      img.decoding = 'async';
      img.onload = pump;
      img.onerror = pump;
      img.src = src;
    };
    const run = () => {
      for (let i = 0; i < maxConcurrent; i += 1) pump();
    };
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(run, { timeout: 1500 });
    } else {
      setTimeout(run, 400);
    }
  }
  setTimeout(preloadGameAssets, 4000);

  function clearEventStageAll() {
    stageRunId += 1;
    if (cinematicTimeout) {
      clearTimeout(cinematicTimeout);
      cinematicTimeout = null;
    }
    cinematicQueue = [];
    if (fxEngine) fxEngine.stop();
    if (sfx && sfx.stopSamples) sfx.stopSamples();
    $('event-stage-card').classList.remove('card-swapping');
    $('event-stage').classList.remove('is-exiting');
    $('event-stage').classList.add('hidden');
    $('app').inert = false;
  }

  function closeCurrentEventStage(expectedRunId = stageRunId) {
    if (expectedRunId !== stageRunId) return;
    if (cinematicTimeout) {
      clearTimeout(cinematicTimeout);
      cinematicTimeout = null;
    }
    const stage = $('event-stage');
    const card = $('event-stage-card');

    if (cinematicQueue.length > 0) {
      // Silky card crossfade without blinking the blurred backdrop!
      const nextItem = cinematicQueue.shift();
      const myRun = stageRunId;
      card.classList.add('card-swapping');
      cinematicTimeout = setTimeout(() => {
        if (myRun !== stageRunId) return;
        card.classList.remove('card-swapping');
        showEventStageItem(nextItem);
      }, CARD_SWAP_MS);
    } else {
      // Smooth full-stage fade-out into the underlying game screen
      const myRun = stageRunId;
      stage.classList.add('is-exiting');
      cinematicTimeout = setTimeout(() => {
        if (myRun !== stageRunId) return;
        cinematicTimeout = null;
        if (fxEngine) fxEngine.stop();
        stage.classList.remove('is-exiting');
        stage.classList.add('hidden');
        $('app').inert = false;
        // Resume phase music ONLY after all transition cards have completely finished!
        syncGameMusic();
      }, STAGE_EXIT_MS);
    }
  }

  function showEventStageItem(item) {
    const myRun = stageRunId;
    const stage = $('event-stage');
    const card = $('event-stage-card');
    // Silence background music loop & stop any lingering previous card sample while ANY cinematic card plays
    if (sfx) {
      sfx.setMusicMode('none');
      if (item.mode !== 'lynch' && sfx.stopSamples) sfx.stopSamples();
    }
    const stampEl = $('event-stamp');
    const fxLayer = $('event-fx-layer');
    const visualEl = $('event-stage-visual');
    const kickerEl = $('event-stage-kicker');
    const titleEl = $('event-stage-title');
    const rosterEl = $('event-death-roster');
    const subEl = $('event-stage-sub');
    const barEl = $('event-stage-bar');
    const dismissBtn = $('btn-dismiss-event');

    const isExplosion = item.mode === 'bomb_explosion';
    const shouldShake =
      item.mode === 'died_bomb' ||
      item.mode === 'blocked_police' ||
      item.mode === 'lynch';
    $('app').inert = true;
    stage.className = `event-stage mode-${item.mode}${isExplosion ? ' shake-explosion' : shouldShake ? ' shake-impact' : ''}`;
    if (!ui.reduced() && isExplosion && navigator.vibrate) {
      try { navigator.vibrate([120, 45, 220, 60, 140]); } catch (_) {}
    } else if (!ui.reduced() && item.mode === 'spy_announce' && navigator.vibrate) {
      try { navigator.vibrate([35, 45, 55]); } catch (_) {}
    }
    card.classList.remove('card-swapping');
    kickerEl.textContent = item.kicker || '';
    titleEl.textContent = item.title || '';
    subEl.textContent = item.sub || '';

    // Only allow manual early skip in /demo mode; real games use synced fixed durations!
    dismissBtn.classList.toggle('hidden', !isDemoMode);

    // Big bold death roster cards ONLY when 2+ victims; single victim shows clean team-colored role pill right under huge name
    if (Array.isArray(item.deathsList) && item.deathsList.length > 1) {
      rosterEl.innerHTML = item.deathsList
        .map((d) => {
          let roleBadge = '';
          if (d.roleName) {
            const bm = roleBadgeMeta(d.roleName, d.roleTeam, d.roleUnknown);
            const suffix = d.bombed ? ' 💥' : '';
            roleBadge = `<span class="death-reveal-role ${bm.cls}">${escapeHtml(bm.label)}${suffix}</span>`;
          } else if (d.bombed) {
            roleBadge = '<span class="death-reveal-role team-neutral">PATLADI 💥</span>';
          }
          return `<div class="death-reveal-row"><span class="death-reveal-name">${escapeHtml(d.name)}</span>${roleBadge}</div>`;
        })
        .join('');
      rosterEl.classList.remove('hidden');
    } else if (item.singleRoleBadge) {
      const bm = roleBadgeMeta(item.singleRoleBadge, item.singleRoleTeam, item.singleRoleUnknown);
      const text = item.singleRoleUnknown
        ? 'Bilinmiyor'
        : `${item.singleRoleText || item.singleRoleBadge}${!item.singleRoleText && item.singleRoleTeam && TEAM_LABELS[item.singleRoleTeam] ? ` · ${TEAM_LABELS[item.singleRoleTeam]}` : ''}`;
      rosterEl.innerHTML = `<span class="event-single-role ${bm.cls}">${escapeHtml(text)}</span>`;
      rosterEl.classList.remove('hidden');
    } else {
      rosterEl.innerHTML = '';
      rosterEl.classList.add('hidden');
    }

    // Dramatic stamp badge for key moments
    const stampMap = {
      died_murder: 'KATLEDİLDİ',
      died_bomb: 'PATLADI',
      bomb_explosion: 'BOOM!',
      lynch: 'İNFAZ',
      blocked_police: 'ENGELLENDİ',
      police_arrest: 'ENGELLENDİ',
      saved_doctor: 'KURTARILDI',
      doctor_heal: 'KURTARILDI',
      protected_shield: 'KORUNDU',
      survivor_shield: 'KALKAN',
      thief_fail: 'BAŞARISIZ',
      intel_positive: 'VAMPİR!',
      morning_bam: 'KAYIP',
      spy_announce: 'İSPİYON!',
      mayor_elected: 'MUHTAR'
    };
    if (stampMap[item.mode]) {
      stampEl.textContent = stampMap[item.mode];
      stampEl.classList.remove('hidden');
    } else {
      stampEl.classList.add('hidden');
    }

    // Restart 3D card flip entrance cleanly
    card.style.animation = 'none';
    void card.offsetWidth;
    card.style.animation = '';

    // Map new modes cleanly to our 60fps Canvas VFX engine
    const fxModeMap = {
      police_arrest: 'blocked_police',
      police_quiet: 'night',
      doctor_heal: 'saved_doctor',
      doctor_tea: 'day',
      morning_safe: 'day',
      bomb_explosion: 'died_bomb',
      suspense: 'night',
      thief_fail: 'protected_shield',
      wizard_cast: 'protected_shield',
      survivor_shield: 'protected_shield',
      intel_negative: 'day',
      bomb_planted: 'night',
      spy_announce: 'protected_shield',
      role_reveal: 'day',
      mayor_intro: 'day',
      mayor_elected: 'victory'
    };
    fxLayer.innerHTML = '';
    if (fxEngine && !ui.reduced()) fxEngine.start(item.winTeam ? 'victory' : fxModeMap[item.mode] || item.mode, visualEl);
    if (sfx) sfx.playMode(item.mode, item);

    // Center visual: custom ComfyUI scene, role portrait, or custom SVG
    visualEl.innerHTML = '';
    visualEl.classList.toggle('is-scene', Boolean(item.scene));
    if (item.scene) {
      const img = document.createElement('img');
      img.src = `/assets/scenes/${item.scene}.webp?v=2`;
      img.alt = '';
      img.onerror = () => {
        visualEl.classList.remove('is-scene');
        visualEl.innerHTML = STAGE_ART[item.fallbackArt || 'ended'] || STAGE_ART.ended;
      };
      visualEl.appendChild(img);
    } else if (item.roleId) {
      const img = document.createElement('img');
      img.src = `/assets/roles/${item.roleId}.webp?v=4`;
      img.alt = '';
      img.onerror = () => {
        visualEl.innerHTML = STAGE_ART[item.fallbackArt || 'ended'] || STAGE_ART.ended;
      };
      visualEl.appendChild(img);
    } else {
      visualEl.innerHTML = STAGE_ART[item.art || item.mode] || STAGE_ART.ended;
    }

    // Decorate queued events without adding a separate animation timer.
    ui.decorateStage(item);
    const durationMs = item.durationMs || 4800;
    barEl.style.transition = 'none';
    barEl.style.transform = 'scaleX(1)';
    stage.classList.remove('hidden');
    void barEl.offsetWidth;
    barEl.style.transition = `transform ${durationMs}ms linear`;
    barEl.style.transform = 'scaleX(0)';

    cinematicTimeout = setTimeout(() => closeCurrentEventStage(myRun), durationMs);
  }

  function triggerPhaseCinematic(state, prevPhase) {
    clearEventStageAll();
    if (state.phase !== 'ended' && state.phaseActiveAt && (Date.now() + clockOffsetMs) > state.phaseActiveAt + 1200) {
      syncGameMusic();
      return;
    }
    const T = state.timing || DEFAULT_TIMING;

    // 1. Lynch execution or No-Lynch council decision overlay when transitioning out of Day
    // Strict round check guarantees a stale day summary can NEVER leak onto another round/card!
    const expectedDayRound = state.phase === 'ended' ? state.round : state.round - 1;
    const freshDaySummary = state.lastDaySummary && state.lastDaySummary.round === expectedDayRound
      ? state.lastDaySummary
      : null;
    if (prevPhase === 'day' && freshDaySummary?.lynched) {
      const l = freshDaySummary.lynched;
      const lTeam = resolveRoleTeam(l.roleName, l.roleTeam, false);
      cinematicQueue.push({
        mode: 'lynch',
        art: 'lynch',
        kicker: 'KÖY KONSEYİ KARARI',
        title: `${l.name} ASILDI`,
        singleRoleBadge: l.roleName || null,
        singleRoleTeam: lTeam,
        singleRoleText: l.roleName ? `${l.roleName}${lTeam ? ` · ${TEAM_LABELS[lTeam]}` : ''}` : null,
        sub: l.roleName ? '' : 'Köy konseyi infaz kararını verdi',
        durationMs: T.DAY_DECISION_MS
      });
    } else if (prevPhase === 'day' && freshDaySummary && !freshDaySummary.lynched) {
      cinematicQueue.push({
        mode: 'day',
        art: 'no_lynch',
        kicker: 'KÖY KONSEYİ KARARI',
        title: 'KİMSE ASILMADI',
        sub: freshDaySummary.isTie
          ? 'Oylar eşit çıktı — kimse asılmadı, gece başlıyor.'
          : 'Konsey kimseyi asmamaya karar verdi — gece başlıyor.',
        durationMs: T.DAY_DECISION_MS
      });
    }

    // 2. Synced Personal Overnight Feedback Slot (5400ms across all phones!)
    const pEv = state.me?.lastPersonalEvent;
    const hasPersonalSlot = Boolean(state.lastMorningSummary?.hasPersonalSlot);
    if (prevPhase === 'night' && (pEv?.round === state.round || (hasPersonalSlot && (state.phase === 'day' || state.phase === 'ended')))) {
      if (pEv && pEv.round === state.round) {
        if (pEv.kind === 'saved_doctor') {
          // 2-step attack -> Doctor rescue combo: subtract the crossfade swap between the two cards
          // so the rescued player finishes the personal slot at the exact same time as everyone else.
          const availableMs = Math.max(200, T.PERSONAL_FEEDBACK_MS - CARD_SWAP_MS);
          const hitMs = Math.round(availableMs * 0.4);
          const healMs = availableMs - hitMs;
          cinematicQueue.push({
            mode: 'died_murder',
            art: 'skull',
            kicker: 'GECE SALDIRISI',
            title: 'AĞIR DARBE ALDIN...',
            sub: 'Karanlıkta saldırıya uğradın ve yere yığıldın...',
            durationMs: hitMs
          });
          cinematicQueue.push({
            mode: 'saved_doctor',
            scene: pEv.scene || 'doctor_heal',
            roleId: 'doktor',
            kicker: 'DOKTOR MÜDAHALESİ',
            title: 'AMA KURTARILDIN!',
            sub: pEv.subtitle,
            durationMs: healMs
          });
        } else {
          const kickerMap = {
            died_murder: 'GECE SALDIRISI',
            died_bomb: 'BOMBALI PATLAMA',
            protected_shield: 'KORUMA KALKANI',
            blocked_police: 'POLİS GÖZETİMİ',
            police_arrest: 'POLİS RAPORU',
            police_quiet: 'POLİS RAPORU',
            doctor_heal: 'DOKTOR RAPORU',
            doctor_tea: 'DOKTOR RAPORU',
            wizard_cast: 'BÜYÜCÜ RAPORU',
            intel_positive: 'AVCI SORGUSU',
            intel_negative: 'AVCI SORGUSU',
            intel_info: 'GİZLİ İSTİHBARAT',
            role_stolen: 'HIRSIZLIK BAŞARILI',
            thief_fail: 'HIRSIZLIK BAŞARISIZ',
            attack_strike: 'GECE SALDIRISI',
            survivor_shield: 'SURVİVOR KALKANI',
            bomb_planted: 'BOMBACI RAPORU'
          };
          cinematicQueue.push({
            mode: pEv.kind,
            art: pEv.kind === 'died_murder' ? 'skull' : 'ended',
            scene: pEv.scene || null,
            roleId: pEv.roleId || null,
            kicker: kickerMap[pEv.kind] || 'GECE OLAYI',
            title: pEv.title,
            sub: pEv.subtitle,
            durationMs: T.PERSONAL_FEEDBACK_MS
          });
        }
      } else {
        // Synced lead-in for players who passed/skipped — ALWAYS silent so nobody can tell who acted vs passed!
        cinematicQueue.push({
          mode: 'day',
          art: 'day',
          silent: true,
          kicker: `${state.round}. GÜN`,
          title: 'ŞAFAK SÖKÜYOR...',
          sub: 'Köy uyanıyor — birazdan gece yaşananlar açıklanacak.',
          durationMs: T.PERSONAL_FEEDBACK_MS
        });
      }
    }

    // 3. Phase Transition Stage (Nightfall / Dramatic Suspense -> BAM! Morning Reveal / Victory)
    // Helper to enqueue the shared Suspense -> BAM! Morning Reveal (used for BOTH normal Day AND Final Night before Victory!)
    const enqueueMorningReveal = (revealMs) => {
      const deaths = state.lastMorningSummary?.deaths || [];

      if (state.lastMorningSummary?.explosionOccurred) {
        cinematicQueue.push({
          mode: 'bomb_explosion',
          art: 'bomb_blast',
          kicker: `${state.round}. GÜN — ŞAFAKTA ŞOK`,
          title: 'BOMBA PATLADI!',
          sub: 'Gece köyde şiddetli bir patlama yankılandı!',
          durationMs: T.EXPLOSION_MS || 4200
        });
      }

      cinematicQueue.push({
        mode: 'suspense',
        art: 'skull',
        kicker: `${state.round}. GÜN — SABAH RAPORU`,
        title: 'ÖLEN KİŞİ...',
        sub: 'Köy meydanında nefesler tutuldu...',
        durationMs: T.SUSPENSE_MS
      });

      if (deaths.length === 0) {
        cinematicQueue.push({
          mode: 'morning_safe',
          art: 'day',
          kicker: `${state.round}. GÜN — ŞAFAK`,
          title: 'BU GECE KİMSE ÖLMEDİ!',
          sub: 'Köy bu geceyi kayıpsız atlattı!',
          durationMs: revealMs
        });
      } else if (deaths.length === 1) {
        const d = deaths[0];
        const dTeam = resolveRoleTeam(d.roleName, d.roleTeam, d.roleUnknown);
        const roleText = d.roleName
          ? (d.roleUnknown
            ? 'Bilinmiyor'
            : `${d.roleName}${dTeam ? ` · ${TEAM_LABELS[dTeam]}` : ''}${d.bombed ? ' 💥' : ''}`)
          : (d.bombed ? 'PATLADI 💥' : 'HAYATINI KAYBETTİ');
        cinematicQueue.push({
          mode: 'morning_bam',
          art: 'skull',
          kicker: `${state.round}. GÜN — GECE HAYATINI KAYBEDEN`,
          title: d.name.toUpperCase(),
          singleRoleBadge: d.roleName || (d.bombed ? 'PATLADI' : 'HAYATINI KAYBETTİ'),
          singleRoleTeam: dTeam,
          singleRoleText: roleText,
          singleRoleUnknown: Boolean(d.roleUnknown),
          sub: '',
          durationMs: revealMs
        });
      } else {
        cinematicQueue.push({
          mode: 'morning_bam',
          art: 'skull',
          kicker: `${state.round}. GÜN — GECE KAYIPLARI`,
          title: `${deaths.length} KİŞİ ÖLDÜ!`,
          deathsList: deaths,
          sub: '',
          durationMs: revealMs
        });
      }

      // Shared Spy announcement cards (only if Spy/Kötü İspiyoncu survived the night — never leaks target, answer, or evil alignment!)
      const spyList = state.lastMorningSummary?.spyAnnouncements || [];
      for (const spy of spyList) {
        cinematicQueue.push({
          mode: 'spy_announce',
          roleId: 'ispiyoncu',
          fallbackArt: 'night',
          kicker: 'KÖYDE SÖYLENTİ',
          title: `${spy.name} İSPİYONCULUK YAPTI!`,
          sub: 'Gece birinin kimliğini gizlice öğrendi...',
          durationMs: T.SPY_ANNOUNCE_MS || 4400
        });
      }
    };

    if (prevPhase === 'lobby' && state.phase === 'mayor' && state.me?.roleId) {
      const m = state.me;
      const roleTeamLabel = m.roleTeam && TEAM_LABELS[m.roleTeam] ? TEAM_LABELS[m.roleTeam] : '';
      cinematicQueue.push({
        mode: 'role_reveal',
        roleId: m.artId || m.roleId,
        fallbackArt: 'night',
        kicker: 'GİZLİ ROLÜN',
        title: (m.roleName || m.roleId).toUpperCase(),
        singleRoleBadge: roleTeamLabel || m.roleName,
        singleRoleTeam: m.roleTeam,
        singleRoleText: roleTeamLabel || null,
        sub: m.roleDesc || '',
        durationMs: T.ROLE_REVEAL_MS || 4200
      });
      cinematicQueue.push({
        mode: 'mayor_intro',
        art: 'ended_neutral',
        kicker: 'OYUN BAŞLIYOR',
        title: 'MUHTAR SEÇİMİNE GEÇİLİYOR',
        sub: 'Oyunu konuşarak yönetecek Muhtarı oylamayla seçin.',
        durationMs: T.MAYOR_INTRO_MS || 3200
      });
    } else if (state.phase === 'night') {
      if (prevPhase === 'mayor' && state.mayorId) {
        const mayorPlayer = state.players.find((p) => p.id === state.mayorId);
        if (mayorPlayer) {
          cinematicQueue.push({
            mode: 'mayor_elected',
            art: 'ended_neutral',
            kicker: 'MUHTAR SEÇİLDİ',
            title: `${mayorPlayer.name.toUpperCase()}`,
            sub: 'Köyün Muhtarı oldu — tartışmayı konuşarak yönetecek!',
            durationMs: T.MAYOR_ELECTED_MS || 4000
          });
        }
      }
      cinematicQueue.push({
        mode: 'night',
        art: 'night',
        kicker: `${state.round}. GECE`,
        title: 'GECE ÇÖKÜYOR',
        sub: 'Herkes sadece kendi ekranına baksın ve gizlice hamlesini seçsin.',
        durationMs: T.NIGHT_FALL_MS
      });
    } else if (state.phase === 'day') {
      enqueueMorningReveal(T.MORNING_REVEAL_MS);
    } else if (state.phase === 'ended') {
      // Even on the final night, ALWAYS announce who died that night BEFORE the Victory screen!
      if (prevPhase === 'night' && state.lastMorningSummary?.round === state.round) {
        enqueueMorningReveal(4600);
      }
      const winTeam = state.winner?.team;
      const isSoytariWin = state.winner?.winnerRole === 'soytari';
      cinematicQueue.push({
        mode: winTeam === 'good' ? 'saved_doctor' : winTeam === 'neutral' ? 'day' : 'ended',
        art: winTeam === 'good' ? 'ended_good' : winTeam === 'bad' ? 'ended_bad' : 'ended_neutral',
        roleId: isSoytariWin ? 'soytari' : null,
        winnerRole: state.winner?.winnerRole || null,
        winTeam: winTeam || 'bad',
        kicker: isSoytariWin ? 'OYUN SONA ERDİ — SOYTARI ZAFERİ' : 'OYUN SONA ERDİ',
        title: state.winner?.title || 'OYUN BİTTİ',
        sub: state.winner?.reason || 'Tüm gerçek roller açığa çıktı!',
        durationMs: 5200
      });
    }

    if (cinematicQueue.length > 0) {
      showEventStageItem(cinematicQueue.shift());
    } else {
      syncGameMusic();
    }
  }

  $('btn-dismiss-event').addEventListener('click', () => closeCurrentEventStage(stageRunId));

  function saveSession() {
    try {
      sessionStorage.setItem('vampir_session', JSON.stringify(session));
    } catch (_) {}
    try {
      if (session.roomCode && session.token) {
        localStorage.setItem(`vampir_room_${session.roomCode}`, JSON.stringify(session));
      }
    } catch (_) {}
  }

  function clearConnTimers() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (probeTimer) {
      clearTimeout(probeTimer);
      probeTimer = null;
    }
    if (connBannerTimer) {
      clearTimeout(connBannerTimer);
      connBannerTimer = null;
    }
  }

  function releaseWakeLock() {
    if (!wakeLockSentinel) return;
    const s = wakeLockSentinel;
    wakeLockSentinel = null;
    try { s.release().catch(() => {}); } catch (_) {}
  }

  async function syncWakeLock() {
    const wantLock = Boolean((gameState || session.roomCode) && document.visibilityState === 'visible');
    if (!wantLock) {
      releaseWakeLock();
      return;
    }
    if (wakeLockSentinel || !('wakeLock' in navigator)) return;
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      wakeLockSentinel = sentinel;
      sentinel.addEventListener('release', () => {
        if (wakeLockSentinel === sentinel) wakeLockSentinel = null;
      }, { once: true });
    } catch (_) {
      // Unsupported or battery saver blocked — safe to ignore
    }
  }

  function clearSession() {
    const prevCode = session.roomCode || urlRoom;
    session = { roomCode: null, playerId: null, token: null };
    pendingOutbound = [];
    reconnectAttempts = 0;
    clearConnTimers();
    $('connection').hidden = true;
    releaseWakeLock();
    try {
      sessionStorage.removeItem('vampir_session');
    } catch (_) {}
    try {
      if (prevCode) localStorage.removeItem(`vampir_room_${prevCode}`);
    } catch (_) {}
  }

  function loadSession() {
    try {
      const raw = sessionStorage.getItem('vampir_session');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.roomCode && parsed.token) return parsed;
      }
    } catch (_) {}
    if (urlRoom) {
      try {
        const rawLocal = localStorage.getItem(`vampir_room_${urlRoom}`);
        if (rawLocal) {
          const parsed = JSON.parse(rawLocal);
          if (parsed && parsed.roomCode && parsed.token) return parsed;
        }
      } catch (_) {}
    }
    return null;
  }

  // WebSocket management (fast mobile backoff, zombie socket probe, queued outbound messages)
  function scheduleReconnect() {
    if (!session.roomCode || !session.token) return;
    if (reconnectTimer) return;
    if (!connBannerTimer) {
      connBannerTimer = setTimeout(() => {
        connBannerTimer = null;
        if (session.roomCode && session.token && (!ws || ws.readyState !== WebSocket.OPEN)) {
          $('connection').hidden = false;
        }
      }, 800);
    }
    const delay = Math.min(2500, Math.round(350 * Math.pow(1.7, reconnectAttempts)));
    reconnectAttempts += 1;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connectSocket();
    }, delay);
  }

  function connectSocket(onOpenCallback) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      if (onOpenCallback) onOpenCallback();
      return;
    }
    if (ws && ws.readyState === WebSocket.CONNECTING) {
      if (onOpenCallback) {
        const current = ws;
        current.addEventListener('open', () => {
          if (ws === current) onOpenCallback();
        }, { once: true });
      }
      return;
    }

    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(`${proto}//${location.host}`);
    ws = socket;

    socket.addEventListener('open', () => {
      if (socket !== ws) return;
      reconnectAttempts = 0;
      lastServerPacketAt = Date.now();
      clearConnTimers();
      $('connection').hidden = true;

      const queue = pendingOutbound;
      pendingOutbound = [];
      const firstIsAuth = Boolean(queue[0] && (queue[0].type === 'create_room' || queue[0].type === 'join_room'));

      if (session.roomCode && session.token && !firstIsAuth && !onOpenCallback) {
        socket.send(JSON.stringify({ type: 'join_room', roomCode: session.roomCode, token: session.token }));
      }

      if (onOpenCallback) {
        onOpenCallback();
      }
      for (const item of queue) {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify(item));
        }
      }
    });

    socket.addEventListener('message', (ev) => {
      if (socket !== ws) return;
      lastServerPacketAt = Date.now();
      if (probeTimer) {
        clearTimeout(probeTimer);
        probeTimer = null;
      }
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch (_) {
        return;
      }
      handleServerMessage(msg);
    });

    socket.addEventListener('close', () => {
      if (socket !== ws) return;
      ws = null;
      if (probeTimer) {
        clearTimeout(probeTimer);
        probeTimer = null;
      }
      scheduleReconnect();
    });
  }

  function verifyOrReconnectSocket() {
    if (!session.roomCode || !session.token) return;
    if (!ws || ws.readyState === WebSocket.CLOSED || ws.readyState === WebSocket.CLOSING) {
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      connectSocket();
      return;
    }
    if (ws.readyState === WebSocket.OPEN) {
      const probedWs = ws;
      const packetBefore = lastServerPacketAt;
      try {
        probedWs.send(JSON.stringify({ type: 'ping', ts: Date.now() }));
      } catch (_) {
        try { probedWs.close(); } catch (__) {}
        ws = null;
        connectSocket();
        return;
      }
      if (probeTimer) clearTimeout(probeTimer);
      probeTimer = setTimeout(() => {
        probeTimer = null;
        if (ws === probedWs && lastServerPacketAt === packetBefore) {
          ws = null;
          try { probedWs.close(); } catch (_) {}
          connectSocket();
        }
      }, 1500);
    }
  }

  function send(payload) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
      return;
    }
    if (payload && (payload.type === 'create_room' || payload.type === 'join_room')) {
      pendingOutbound = pendingOutbound.filter((m) => m.type !== 'create_room' && m.type !== 'join_room');
      pendingOutbound.unshift(payload);
    } else if (payload) {
      pendingOutbound.push(payload);
      if (pendingOutbound.length > 10) pendingOutbound.shift();
    }
    connectSocket();
  }

  function handleServerMessage(msg) {
    if (msg.type === 'pong') {
      if (typeof msg.serverNow === 'number') {
        clockOffsetMs = msg.serverNow - Date.now();
      }
      return;
    }

    if (msg.type === 'error') {
      if (!gameState && session.token) {
        const code = session.roomCode;
        clearSession();
        if (code) ui.invite(code);
      }
      showToast(msg.message || 'Bir hata oluştu.');
      return;
    }

    if (msg.type === 'kicked') {
      showToast(msg.message || 'Odadan çıkarıldın.');
      clearSession();
      gameState = null;
      returnHome();
      return;
    }

    if (msg.type === 'joined') {
      session.roomCode = msg.roomCode;
      session.playerId = msg.playerId;
      session.token = msg.token;
      if (msg.roleDefs) serverRoleDefs = msg.roleDefs;
      saveSession();
      preloadGameAssets();
      syncWakeLock();
      const url = new URL(location.href);
      url.searchParams.set('room', msg.roomCode);
      history.replaceState(null, '', url.toString());
      return;
    }

    if (msg.type === 'state') {
      const prevPhase = gameState?.phase;
      const prevRound = gameState?.round;
      gameState = msg.state;
      clockOffsetMs = gameState.serverNow - Date.now();

      const phaseChanged = prevPhase !== gameState.phase || prevRound !== gameState.round;
      document.body.dataset.phase = gameState.phase;
      if (landingFx) landingFx.stop();
      if (phaseChanged) {
        closeLiveCameraModal();
        closePhotoSourceModal();
        closePhotoCropModal();
        $('ios-fullscreen-modal').classList.add('hidden');
      }
      if (gameState.phase === 'lobby') {
        if (phaseChanged) clearEventStageAll();
        if (sfx) sfx.setMusicMode('lobby');
      }
      ui.update(gameState, phaseChanged);
      if (gameState.phase !== 'lobby') {
        if (phaseChanged && prevPhase) triggerPhaseCinematic(gameState, prevPhase);
        else syncGameMusic();
      }
    }
  }

  function returnHome() {
    clearEventStageAll();
    document.body.dataset.phase = 'lobby';
    const url = new URL(location.href);
    url.searchParams.delete('room');
    history.replaceState(null, '', url);
    ui.reset();
    if (sfx) sfx.setMusicMode('landing');
    if (landingFx && !ui.reduced()) landingFx.start();
  }

  function leaveCurrentRoom() {
    send({ type: 'leave_room' });
    clearSession();
    gameState = null;
    returnHome();
  }

  function enterRoom(mode, name, roomCode) {
    if (!name) return showToast('Lütfen bir oyuncu adı gir.');
    if (mode === 'join' && roomCode.length < 4) return showToast('Geçerli bir oda kodu gir.');
    send({ type: mode === 'join' ? 'join_room' : 'create_room', name, roomCode, photoData: savedAvatarData || undefined });
  }

  // Live countdown timer loop (holds full duration while synced reveal overlays play!)
  // Plays synchronized public tick-tock in final 10s + time's up bell at 00:00 (both Night & Day!)
  let lastTimerCueKey = null;
  setInterval(() => {
    const timerEl = $('timer-text');
    if (!timerEl) { lastTimerCueKey = null; return; }
    if (!gameState || !gameState.phaseEndsAt) {
      timerEl.textContent = '--:--';
      timerEl.classList.remove('timer-urgent');
      $('timer-fill').style.width = '0%';
      lastTimerCueKey = null;
      return;
    }
    const nowServer = Date.now() + clockOffsetMs;
    const totalSec = Math.max(1, (gameState.phaseEndsAt - gameState.phaseActiveAt) / 1000);
    const activeAt = gameState.phaseActiveAt || 0;
    const counting = nowServer >= activeAt && (gameState.phase === 'night' || gameState.phase === 'day');
    const remMs = nowServer < activeAt
      ? totalSec * 1000
      : Math.max(0, gameState.phaseEndsAt - nowServer);
    const remSec = Math.ceil(remMs / 1000);
    const mm = String(Math.floor(remSec / 60)).padStart(2, '0');
    const ss = String(remSec % 60).padStart(2, '0');
    timerEl.textContent = `${mm}:${ss}`;
    timerEl.classList.toggle('timer-urgent', counting && remSec > 0 && remSec <= 10);
    const pct = totalSec > 0 ? Math.min(100, (remMs / (totalSec * 1000)) * 100) : 0;
    $('timer-fill').style.width = `${pct}%`;

    if (counting && sfx && remSec <= 10) {
      const cueKey = `${gameState.round}:${gameState.phase}:${remSec}`;
      if (cueKey !== lastTimerCueKey) {
        lastTimerCueKey = cueKey;
        if (remSec > 0) {
          sfx.playTimerTick(remSec);
        } else {
          sfx.playTimerEnd();
        }
      }
    }
  }, 250);

  // Boot: inspect URL ?room=CODE, ?demo=1, or restore session
  const params = new URLSearchParams(location.search);
  const urlRoom = (params.get('room') || '').trim().toUpperCase();
  const isDemoMode = params.get('demo') === '1';

  // Interactive Animation Showcase helper (available on ?demo=1)
  function playDemoSequence(key) {
    clearEventStageAll();
    const presets = {
      night: [{ mode: 'night', art: 'night', kicker: '1. GECE', title: 'GECE ÇÖKÜYOR', sub: 'Herkes sadece kendi ekranına baksın ve gizlice hamlesini seçsin.', durationMs: 4400 }],
      morning_bam: [
        { mode: 'suspense', art: 'skull', kicker: '1. GÜN — SABAH RAPORU', title: 'ÖLEN KİŞİ...', sub: 'Köy meydanında nefesler tutuldu...', durationMs: 2200 },
        { mode: 'morning_bam', art: 'skull', kicker: '1. GÜN — GECE HAYATINI KAYBEDEN', title: 'BORAN', singleRoleBadge: 'Büyücü', singleRoleTeam: 'good', singleRoleUnknown: false, sub: '', durationMs: 5400 }
      ],
      morning_bam_unknown: [
        { mode: 'suspense', art: 'skull', kicker: '2. GÜN — SABAH RAPORU', title: 'ÖLEN KİŞİ...', sub: 'Köy meydanında nefesler tutuldu...', durationMs: 2200 },
        { mode: 'morning_bam', art: 'skull', kicker: '2. GÜN — GECE HAYATINI KAYBEDEN', title: 'KEREM', singleRoleBadge: 'Bilinmiyor', singleRoleUnknown: true, sub: '', durationMs: 5400 }
      ],
      morning_bam_multi: [
        { mode: 'suspense', art: 'skull', kicker: '3. GÜN — SABAH RAPORU', title: 'ÖLEN KİŞİ...', sub: 'Köy meydanında nefesler tutuldu...', durationMs: 2200 },
        {
          mode: 'morning_bam',
          art: 'skull',
          kicker: '3. GÜN — GECE KAYIPLARI',
          title: '2 KİŞİ ÖLDÜ!',
          deathsList: [
            { id: '1', name: 'Alucard', roleName: 'Gözcü', roleTeam: 'good', roleUnknown: false },
            { id: '2', name: 'Mina', roleName: 'Bilinmiyor', roleUnknown: true }
          ],
          sub: '',
          durationMs: 5400
        }
      ],
      morning_safe: [
        { mode: 'suspense', art: 'skull', kicker: '1. GÜN — SABAH RAPORU', title: 'ÖLEN KİŞİ...', sub: 'Köy meydanında nefesler tutuldu...', durationMs: 2200 },
        { mode: 'morning_safe', art: 'day', kicker: '1. GÜN — ŞAFAK', title: 'BU GECE KİMSE ÖLMEDİ!', sub: 'Köy bu geceyi kayıpsız atlattı!', durationMs: 5400 }
      ],
      police_arrest: [{ mode: 'police_arrest', scene: 'police_arrest', kicker: 'POLİS RAPORU', title: 'EVDEN ÇIKMAYA ÇALIŞTI!', sub: 'Kerem gece evinden çıkmaya çalıştı ama sen onu engelledin!', durationMs: 5400 }],
      police_quiet: [{ mode: 'police_quiet', scene: 'police_quiet', kicker: 'POLİS RAPORU', title: 'EVDEN ÇIKMADI', sub: 'Kerem gece boyunca evinden dışarı çıkmaya çalışmadı.', durationMs: 5400 }],
      doctor_heal: [{ mode: 'doctor_heal', scene: 'doctor_heal', kicker: 'DOKTOR RAPORU', title: 'HAYATA DÖNDÜRDÜN!', sub: 'Mina ağır yaralıydı — yaralarını sarıp onu kurtardın!', durationMs: 5400 }],
      doctor_tea: [{ mode: 'doctor_tea', scene: 'doctor_tea', kicker: 'DOKTOR RAPORU', title: 'ÇAY İÇİP DÖNDÜN', sub: 'Mina için müdahale gerekmedi — sakin bir çay içip döndün.', durationMs: 5400 }],
      wizard_cast: [{ mode: 'wizard_cast', roleId: 'buyucu', kicker: 'BÜYÜCÜ RAPORU', title: 'BÜYÜ YAPILDI', sub: 'Boran üzerine gece koruma kalkanı kuruldu.', durationMs: 5400 }],
      avci_pos: [{ mode: 'intel_positive', roleId: 'vampir', kicker: 'AVCI SORGUSU', title: 'VAMPİR / KÖTÜ!', sub: 'Kerem üzerinde karanlık Vampir/Hain izi tespit edildi!', durationMs: 5400 }],
      avci_neg: [{ mode: 'intel_negative', roleId: 'avci', kicker: 'AVCI SORGUSU', title: 'VAMPİR DEĞİL', sub: 'Mina — Vampir değil.', durationMs: 5400 }],
      thief_ok: [{ mode: 'role_stolen', roleId: 'doktor', kicker: 'HIRSIZLIK BAŞARILI', title: 'YENİ ROLÜN: DOKTOR', sub: 'Mina rolünü çaldın! Artık yeni rolün: Doktor.', durationMs: 5400 }],
      thief_fail: [{ mode: 'thief_fail', scene: 'thief_fail', kicker: 'HIRSIZLIK BAŞARISIZ', title: 'ROL ÇALINAMADI', sub: 'Alucard korunuyordu! Rolünü çalamadın ama hakkın boşa gitmedi.', durationMs: 5400 }],
      attack_strike: [{ mode: 'attack_strike', scene: 'attack_strike', kicker: 'GECE SALDIRISI', title: 'SALDIRI DÜZENLENDİ', sub: 'Karanlıkta Alucard hedefine saldırdın.', durationMs: 5400 }],
      survivor_shield: [{ mode: 'survivor_shield', scene: 'survivor_shield', kicker: 'SURVİVOR KALKANI', title: 'KALKAN KULLANILDI', sub: 'Kalkanını kuşanıp kendini korumaya aldın. Kalan kalkan: 1.', durationMs: 5400 }],
      revive_combo: [
        { mode: 'died_murder', art: 'skull', kicker: 'GECE SALDIRISI', title: 'AĞIR DARBE ALDIN...', sub: 'Karanlıkta saldırıya uğradın ve yere yığıldın...', durationMs: 2200 },
        { mode: 'saved_doctor', scene: 'doctor_heal', roleId: 'doktor', kicker: 'DOKTOR MÜDAHALESİ', title: 'AMA KURTARILDIN!', sub: 'Gece ağır saldırıya uğradın ama Doktor seni son anda hayata döndürdü!', durationMs: 3200 }
      ],
      no_lynch: [{ mode: 'day', art: 'no_lynch', kicker: 'KÖY KONSEYİ KARARI', title: 'KİMSE ASILMADI', sub: 'Oylar eşit çıktı — kimse asılmadı, gece başlıyor.', durationMs: 4800 }],
      lynch: [{ mode: 'lynch', art: 'lynch', kicker: 'KÖY KONSEYİ KARARI', title: 'Kerem ASILDI', singleRoleBadge: 'Vampir', singleRoleTeam: 'bad', singleRoleText: 'Vampir · Kötü', sub: '', durationMs: 4800 }],
      died_bomb: [{ mode: 'died_bomb', art: 'skull', kicker: 'BOMBALI PATLAMA', title: 'PATLAMA!', sub: 'Evine yerleştirilen dinamit gece yarısı infilak etti!', durationMs: 5200 }],
      bomb_explosion: [{ mode: 'bomb_explosion', art: 'bomb_blast', kicker: '2. GÜN — ŞAFAKTA ŞOK', title: 'BOMBA PATLADI!', sub: 'Gece köyde şiddetli bir patlama yankılandı!', durationMs: 4200 }],
      win_good: [{ mode: 'saved_doctor', art: 'ended_good', winTeam: 'good', kicker: 'OYUN SONA ERDİ', title: 'İyiler Kazandı!', sub: 'Tüm karanlık tehditler köyden temizlendi.', durationMs: 5200 }],
      win_bad: [{ mode: 'ended', art: 'ended_bad', winTeam: 'bad', kicker: 'OYUN SONA ERDİ', title: 'Kötüler Kazandı!', sub: 'Kötü takım köyde sayısal üstünlüğü ele geçirdi.', durationMs: 5200 }],
      win_sk: [
        { mode: 'suspense', art: 'skull', kicker: 'SON GECE — SABAH RAPORU', title: 'ÖLEN KİŞİ...', sub: 'Köy meydanında nefesler tutuldu...', durationMs: 2200 },
        { mode: 'morning_bam', art: 'skull', kicker: 'SON GECE — HAYATINI KAYBEDEN', title: 'BORAN', singleRoleBadge: 'Bilinmiyor', singleRoleUnknown: true, sub: '', durationMs: 4400 },
        { mode: 'day', art: 'ended_neutral', winTeam: 'neutral', kicker: 'OYUN SONA ERDİ', title: 'Seri Katil Kazandı!', sub: 'Seri Katil tüm rakiplerini ortadan kaldırdı.', durationMs: 5200 }
      ],
      win_soytari: [
        { mode: 'lynch', art: 'lynch', kicker: 'KÖY KONSEYİ KARARI', title: 'Mina ASILDI', singleRoleBadge: 'Soytarı', singleRoleTeam: 'neutral', singleRoleText: 'Soytarı · Tarafsız', sub: '', durationMs: 4800 },
        { mode: 'day', art: 'ended_neutral', roleId: 'soytari', winnerRole: 'soytari', winTeam: 'neutral', kicker: 'OYUN SONA ERDİ — SOYTARI ZAFERİ', title: 'Soytarı Kazandı!', sub: 'Mina köy halkını kandırıp kendini astırmayı başardı!', durationMs: 5200 }
      ]
    };
    const list = presets[key];
    if (!list) return;
    cinematicQueue = list.slice(1);
    showEventStageItem(list[0]);
  }

  // --- PROFİL FOTOĞRAFI: CANLI KAMERA (Android/iOS) + DÜŞÜK BELLEKLİ KIRPMA ---
  const cropState = {
    img: null,
    scale: 1,
    baseScale: 1,
    offsetX: 0,
    offsetY: 0,
    dragging: false,
    lastX: 0,
    lastY: 0
  };

  let liveStream = null;
  let liveFacingMode = 'user';

  function hasLiveCameraApi() {
    return Boolean(
      window.isSecureContext &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function'
    );
  }

  function stopLiveCamera() {
    if (liveStream) {
      liveStream.getTracks().forEach((t) => {
        try { t.stop(); } catch (_) {}
      });
      liveStream = null;
    }
    const video = $('photo-camera-video');
    if (video) video.srcObject = null;
  }

  function releaseCropBuffer() {
    if (cropState.img) {
      try {
        cropState.img.width = 0;
        cropState.img.height = 0;
      } catch (_) {}
      cropState.img = null;
    }
  }

  function showLoadedSourceInCropper(sourceImg, width, height) {
    const canvas = $('photo-crop-canvas');
    if (!canvas) return;
    const maxDim = 512;
    const ratio = Math.min(1, maxDim / Math.max(width, height));
    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.round(width * ratio));
    off.height = Math.max(1, Math.round(height * ratio));
    off.getContext('2d').drawImage(sourceImg, 0, 0, off.width, off.height);

    releaseCropBuffer();
    cropState.img = off;
    cropState.baseScale = Math.max(canvas.width / off.width, canvas.height / off.height);
    cropState.scale = 1;
    cropState.offsetX = 0;
    cropState.offsetY = 0;
    const zoomEl = $('photo-zoom-range');
    if (zoomEl) zoomEl.value = '1';
    drawCropCanvas();
    $('photo-crop-modal')?.classList.remove('hidden');
  }

  async function openLiveCameraModal() {
    closePhotoSourceModal();
    if (!hasLiveCameraApi()) return false;
    stopLiveCamera();
    const modal = $('photo-camera-modal');
    const video = $('photo-camera-video');
    if (!modal || !video) return false;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: liveFacingMode },
          width: { ideal: 640 },
          height: { ideal: 640 }
        },
        audio: false
      });
      liveStream = stream;
      video.classList.toggle('is-mirrored', liveFacingMode === 'user');
      video.srcObject = stream;
      await video.play().catch(() => {});
      modal.classList.remove('hidden');
      return true;
    } catch (err) {
      stopLiveCamera();
      const denied = err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError');
      showToast(
        denied
          ? 'Kamera izni reddedildi — Galeriden seçebilirsin.'
          : 'Canlı kamera açılamadı — Galeriden seçebilirsin.'
      );
      return false;
    }
  }

  function closeLiveCameraModal() {
    stopLiveCamera();
    $('photo-camera-modal')?.classList.add('hidden');
  }

  function captureLiveCameraFrame() {
    const video = $('photo-camera-video');
    if (!video || !video.videoWidth || !video.videoHeight) {
      showToast('Kamera henüz hazır değil, tekrar dene.');
      return;
    }
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const maxDim = 512;
    const ratio = Math.min(1, maxDim / Math.max(vw, vh));
    const snap = document.createElement('canvas');
    snap.width = Math.max(1, Math.round(vw * ratio));
    snap.height = Math.max(1, Math.round(vh * ratio));
    const ctx = snap.getContext('2d');
    if (liveFacingMode === 'user') {
      ctx.translate(snap.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, snap.width, snap.height);
    closeLiveCameraModal();
    showLoadedSourceInCropper(snap, snap.width, snap.height);
    snap.width = 0;
    snap.height = 0;
  }

  function clampCropOffsets() {
    if (!cropState.img) return;
    const canvas = $('photo-crop-canvas');
    if (!canvas) return;
    const size = canvas.width;
    const drawW = cropState.img.width * cropState.baseScale * cropState.scale;
    const drawH = cropState.img.height * cropState.baseScale * cropState.scale;
    const maxX = Math.max(0, (drawW - size) / 2);
    const maxY = Math.max(0, (drawH - size) / 2);
    cropState.offsetX = Math.min(maxX, Math.max(-maxX, cropState.offsetX));
    cropState.offsetY = Math.min(maxY, Math.max(-maxY, cropState.offsetY));
  }

  function drawCropCanvas() {
    const canvas = $('photo-crop-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#090a10';
    ctx.fillRect(0, 0, size, size);
    if (!cropState.img) return;
    clampCropOffsets();
    const drawW = cropState.img.width * cropState.baseScale * cropState.scale;
    const drawH = cropState.img.height * cropState.baseScale * cropState.scale;
    const x = (size - drawW) / 2 + cropState.offsetX;
    const y = (size - drawH) / 2 + cropState.offsetY;
    ctx.drawImage(cropState.img, x, y, drawW, drawH);
  }

  let savedAvatarData = null;
  try {
    const rawAv = localStorage.getItem('vampir_saved_avatar');
    if (rawAv && rawAv.startsWith('data:image/')) savedAvatarData = rawAv;
  } catch (_) {}

  function syncLandingAvatarUi() {
    ui.refreshPhoto();
  }

  function openPhotoSourceModal() {
    const meFull = gameState?.me?.id ? gameState.players.find((p) => p.id === gameState.me.id) : null;
    const hasPhoto = Boolean(savedAvatarData || (meFull && meFull.photoVer > 0));
    $('btn-remove-photo')?.classList.toggle('hidden', !hasPhoto);
    $('photo-http-hint')?.classList.toggle('hidden', hasLiveCameraApi());
    $('photo-source-modal')?.classList.remove('hidden');
  }

  function closePhotoSourceModal() {
    $('photo-source-modal')?.classList.add('hidden');
  }

  function closePhotoCropModal() {
    $('photo-crop-modal')?.classList.add('hidden');
    cropState.dragging = false;
    releaseCropBuffer();
  }

  async function openPhotoCropper(file) {
    if (!file) return;
    showToast('Fotoğraf hazırlanıyor...', 'success');
    closePhotoSourceModal();

    // 1) Android Chrome & iOS Safari 15+: Düşük bellekli native downsample decode (512px)
    //    Büyük 12-50MP kamera fotoğraflarının RAM'i şişirip sekmeyi çökertmesini önler.
    if (window.createImageBitmap) {
      try {
        const bmp = await createImageBitmap(file, {
          resizeWidth: 512,
          resizeQuality: 'medium',
          imageOrientation: 'from-image'
        });
        try {
          showLoadedSourceInCropper(bmp, bmp.width, bmp.height);
          return;
        } finally {
          if (bmp.close) bmp.close();
        }
      } catch (_) {
        // Eski tarayıcılar için ObjectURL fallback'ine geç
      }
    }

    // 2) Güvenli ObjectURL + Image fallback (EXIF yönü korunur, sonra bellek temizlenir)
    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      try {
        if (img.decode) await img.decode().catch(() => {});
        showLoadedSourceInCropper(img, img.naturalWidth || img.width, img.naturalHeight || img.height);
      } finally {
        img.src = '';
        URL.revokeObjectURL(objUrl);
      }
    };
    img.onerror = async () => {
      img.src = '';
      URL.revokeObjectURL(objUrl);
      if (window.createImageBitmap) {
        try {
          const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
          try {
            showLoadedSourceInCropper(bmp, bmp.width, bmp.height);
            return;
          } finally {
            if (bmp.close) bmp.close();
          }
        } catch (_) {}
      }
      showToast('Fotoğraf açılamadı, lütfen başka bir görsel seç.');
    };
    img.src = objUrl;
  }

  function exportCroppedAvatarDataUrl() {
    const srcCanvas = $('photo-crop-canvas');
    const out = document.createElement('canvas');
    out.width = 240;
    out.height = 240;
    out.getContext('2d').drawImage(srcCanvas, 0, 0, 240, 240);
    const dataUrl = out.toDataURL('image/jpeg', 0.82);
    out.width = 0;
    out.height = 0;
    return dataUrl;
  }

  function bindAvatarControls() {
    const cropCanvas = $('photo-crop-canvas');
    const fileInput = $('avatar-file-input');
    const cameraInput = $('avatar-camera-input');
    const sourceModal = $('photo-source-modal');
    const cropModal = $('photo-crop-modal');
    const cameraModal = $('photo-camera-modal');
    const zoomRange = $('photo-zoom-range');

    // HTTPS (Render.com) / localhost üzerinde harici kamera yerine uygulama içi canlı kamera aç
    $('btn-choose-camera')?.addEventListener('click', (e) => {
      if (hasLiveCameraApi()) {
        e.preventDefault();
        openLiveCameraModal();
      }
    });

    $('btn-close-photo-camera')?.addEventListener('click', closeLiveCameraModal);
    cameraModal?.addEventListener('click', (e) => {
      if (e.target === cameraModal) closeLiveCameraModal();
    });
    $('btn-flip-camera')?.addEventListener('click', () => {
      liveFacingMode = liveFacingMode === 'user' ? 'environment' : 'user';
      openLiveCameraModal();
    });
    $('btn-capture-camera')?.addEventListener('click', captureLiveCameraFrame);

    if (cropCanvas) {
      cropCanvas.addEventListener('pointerdown', (e) => {
        cropState.dragging = true;
        cropState.lastX = e.clientX;
        cropState.lastY = e.clientY;
        try { cropCanvas.setPointerCapture(e.pointerId); } catch (_) {}
      });
      cropCanvas.addEventListener('pointermove', (e) => {
        if (!cropState.dragging) return;
        cropState.offsetX += e.clientX - cropState.lastX;
        cropState.offsetY += e.clientY - cropState.lastY;
        cropState.lastX = e.clientX;
        cropState.lastY = e.clientY;
        drawCropCanvas();
      });
      cropCanvas.addEventListener('pointerup', () => { cropState.dragging = false; });
      cropCanvas.addEventListener('pointercancel', () => { cropState.dragging = false; });
      // iOS Safari'de parmakla fotoğraf sürüklerken arka sayfanın kaymasını engelle
      cropCanvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    }

    zoomRange?.addEventListener('input', (e) => {
      cropState.scale = Number(e.target.value) || 1;
      drawCropCanvas();
    });

    const handlePickedFile = (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) openPhotoCropper(file);
      e.target.value = '';
    };
    fileInput?.addEventListener('change', handlePickedFile);
    cameraInput?.addEventListener('change', handlePickedFile);

    $('btn-close-photo-source')?.addEventListener('click', closePhotoSourceModal);
    sourceModal?.addEventListener('click', (e) => {
      if (e.target === sourceModal) closePhotoSourceModal();
    });

    $('btn-close-photo-crop')?.addEventListener('click', closePhotoCropModal);
    cropModal?.addEventListener('click', (e) => {
      if (e.target === cropModal) closePhotoCropModal();
    });

    $('btn-pick-another-photo')?.addEventListener('click', () => {
      closePhotoCropModal();
      openPhotoSourceModal();
    });

    $('btn-remove-photo')?.addEventListener('click', () => {
      savedAvatarData = null;
      try { localStorage.removeItem('vampir_saved_avatar'); } catch (_) {}
      syncLandingAvatarUi();
      if (gameState?.me?.id && ws && ws.readyState === WebSocket.OPEN) {
        send({ type: 'update_avatar', photoData: null });
      }
      closePhotoSourceModal();
      showToast('Profil fotoğrafın kaldırıldı.', 'success');
    });

    $('btn-save-cropped-photo')?.addEventListener('click', () => {
      if (!cropState.img) return;
      const photoData = exportCroppedAvatarDataUrl();
      savedAvatarData = photoData;
      try { localStorage.setItem('vampir_saved_avatar', photoData); } catch (_) {}
      syncLandingAvatarUi();
      if (gameState?.me?.id && ws && ws.readyState === WebSocket.OPEN) {
        send({ type: 'update_avatar', photoData });
      }
      closePhotoCropModal();
      showToast(gameState?.me?.id ? 'Profil fotoğrafın güncellendi!' : 'Fotoğrafın hazır! Odaya girince otomatik yüklenecek.', 'success');
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeLiveCameraModal();
        closePhotoSourceModal();
        closePhotoCropModal();
      }
    });
  }

  bindAvatarControls();

  const ui = createGameUI({
    send, enterRoom, leaveCurrentRoom, playerAvatarUrl, showToast, sfx, toggleFullscreen,
    openPhotoSourceModal, roles: FALLBACK_ROLES, getPhoto: () => savedAvatarData,
    motionChanged(reduce) {
      if (reduce) { landingFx?.stop(); fxEngine?.stop(); }
      else if (!gameState) landingFx?.start();
    },
    saveCrest(data) {
      savedAvatarData = data;
      try { localStorage.setItem('vampir_saved_avatar', data); } catch (_) {}
      if (gameState?.me && ws?.readyState === WebSocket.OPEN) send({ type: 'update_avatar', photoData: data });
      closePhotoSourceModal();
      ui.refreshPhoto();
    }
  });

  // Render.com Free plan uyku önleme + 15sn uygulama içi WebSocket ping + mobil ekran uyanma kontrolü
  function sendKeepAlivePing() {
    try {
      fetch('/health', { method: 'GET', cache: 'no-store' }).catch(() => {});
    } catch (_) {}
  }
  setInterval(() => {
    if (gameState || session.roomCode) sendKeepAlivePing();
  }, 4 * 60 * 1000);
  setInterval(() => {
    if (document.visibilityState === 'visible' && ws && ws.readyState === WebSocket.OPEN) {
      try { ws.send(JSON.stringify({ type: 'ping', ts: Date.now() })); } catch (_) {}
    }
  }, 15000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      if (gameState || session.roomCode) {
        sendKeepAlivePing();
        verifyOrReconnectSocket();
      }
      syncWakeLock();
    }
  });
  window.addEventListener('pageshow', () => {
    verifyOrReconnectSocket();
    syncWakeLock();
  });
  window.addEventListener('online', verifyOrReconnectSocket);
  window.addEventListener('focus', verifyOrReconnectSocket);

  // Fullscreen & Installable PWA support (Android native Fullscreen API + iOS Add-to-Home-Screen guide)
  function isStandaloneMode() {
    try {
      return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    } catch (_) {
      return false;
    }
  }

  function isFullscreenActive() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function syncFullscreenUi() {
    const standalone = isStandaloneMode();
    document.body.classList.toggle('is-standalone', standalone);
    const active = isFullscreenActive();
    document.querySelectorAll('[data-fullscreen-toggle]').forEach((btn) => {
      const icon = active ? '⤡' : '⛶';
      const label = active ? 'Tam Ekrandan Çık' : 'Tam Ekran';
      btn.classList.toggle('is-fs-active', active);
      if (btn.dataset.menuLabel === 'true') {
        const iconEl = btn.querySelector('.menu-item-icon');
        const labelEl = btn.querySelector('.menu-item-label');
        if (iconEl) iconEl.textContent = icon;
        if (labelEl) labelEl.textContent = label;
      } else {
        btn.textContent = icon;
      }
      btn.title = label;
      btn.setAttribute('aria-label', label);
    });
  }

  async function toggleFullscreen() {
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    const iosFsModal = $('ios-fullscreen-modal');

    if (isFullscreenActive() && exit) {
      try {
        await exit.call(document);
      } catch (_) {}
      syncFullscreenUi();
      return;
    }

    if (req) {
      try {
        await req.call(el);
        syncFullscreenUi();
        return;
      } catch (_) {
        // Fallback below (e.g., iOS Safari non-video element)
      }
    }

    const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (isIos && iosFsModal) {
      iosFsModal.classList.remove('hidden');
    } else {
      showToast('Tam ekran için tarayıcı menüsünden "Ana Ekrana Ekle" seçeneğini kullanabilirsin.');
    }
  }

  document.querySelectorAll('[data-fullscreen-toggle]').forEach((btn) => {
    btn.addEventListener('click', toggleFullscreen);
  });
  document.addEventListener('fullscreenchange', syncFullscreenUi);
  document.addEventListener('webkitfullscreenchange', syncFullscreenUi);

  const iosFsModal = $('ios-fullscreen-modal');
  $('btn-close-ios-fs')?.addEventListener('click', () => iosFsModal?.classList.add('hidden'));
  $('btn-ok-ios-fs')?.addEventListener('click', () => iosFsModal?.classList.add('hidden'));
  iosFsModal?.addEventListener('click', (e) => {
    if (e.target === iosFsModal) iosFsModal.classList.add('hidden');
  });
  syncFullscreenUi();

  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }

  window.__playVampirDemo = playDemoSequence;

  if (isDemoMode) {
    location.replace('/demo.html');
    return;
  }

  ui.reset();
  const saved = loadSession();

  if (saved && (!urlRoom || saved.roomCode === urlRoom)) {
    session = saved;
    connectSocket();
  } else if (urlRoom) {
    ui.invite(urlRoom);
  }
})();
