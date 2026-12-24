(() => {
  'use strict';

  const TEAM_LABELS = {
    good: 'İyi',
    bad: 'Kötü',
    neutral: 'Tarafsız'
  };

  // Crisp custom SVG icons for all 12 Vampir / Feign roles
  const ROLE_ICONS = {
    vampir: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10c2-4 5-5 8-2 3-3 6-2 8 2-2 2-3 4-4 7l-4-3-4 3c-1-3-2-5-4-7Z"/><path d="M9 12l1.5 4L12 12M12 12l1.5 4L15 12"/></svg>`,
    doktor: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>`,
    deli: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 9.5c.8-1 2.2-1 3 0M13.5 10.5l2-2M8 15.5c2 2 6 2 8-1"/></svg>`,
    polis: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6l7-3Z"/><path d="M12 8l1.2 2.4 2.6.4-1.9 1.8.5 2.6L12 14l-2.4 1.2.5-2.6-1.9-1.8 2.6-.4L12 8Z"/></svg>`,
    gozcu: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>`,
    buyucu: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3Z"/><path d="M18 4l.8 2L21 6.8l-2.2.8L18 9.8l-.8-2.2L15 6.8l2.2-.8L18 4Z"/></svg>`,
    avci: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="2"/></svg>`,
    ispiyoncu: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h11l3 3v13H5V4Z"/><path d="M9 10h6M9 14h6M9 18h4"/></svg>`,
    serikatil: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19 3l-9.5 9.5M19 3c-3 0-7 2-9.5 4.5L7 10l4 4 2.5-2.5C16 9 19 6 19 3Z"/><path d="M7 14l-3.5 3.5a1.8 1.8 0 0 0 2.5 2.5L9.5 16.5"/></svg>`,
    survivor: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7l8-4Z"/><path d="M12 7v10M8 12h8"/></svg>`,
    hirsiz: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11c2-3 5-4 9-4s7 1 9 4c-2 3-5 4-9 4s-7-1-9-4Z"/><circle cx="9" cy="11" r="1.4"/><circle cx="15" cy="11" r="1.4"/></svg>`,
    bombaci: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="14" r="6.5"/><path d="M15 9l2-2c1-1 2.5-1 3.5 0"/><path d="M19 3v2M21 5h-2"/></svg>`
  };

  const ROLE_FX_LABEL = {
    vampir: '🩸 Hedef',
    kotu_polis: '🩸/⛓️ Hedef',
    kotu_gozcu: '🩸/👁️ Hedef',
    kotu_buyucu: '🩸/✦ Hedef',
    kotu_ispiyoncu: '🩸/📜 Hedef',
    serikatil: '🔪 Hedef',
    doktor: '+ Müdahale',
    buyucu: '✦ Koruma',
    polis: '⛓️ Engel',
    gozcu: '👁️ İzleniyor',
    avci: '◎ Sorgu',
    bombaci: '💣 Bomba',
    hirsiz: '🎭 Çalınacak',
    ispiyoncu: '📜 İnceleniyor',
    survivor: '🛡️ Kalkan'
  };

  const FALLBACK_ROLES = {
    deli: { id: 'deli', artId: 'deli', name: 'Deli', team: 'good', shortDesc: 'Kendini başka bir iyi rol sanır ama yeteneği işlemez ve yanlış/rastgele bilgi alır.' },
    polis: { id: 'polis', artId: 'polis', name: 'Polis', team: 'good', shortDesc: 'Gece seçtiği oyuncunun yeteneğini engeller. Üst üste aynı kişiyi engelleyemez; Seri Katil\'i durduramaz.' },
    gozcu: { id: 'gozcu', artId: 'gozcu', name: 'Gözcü', team: 'good', shortDesc: 'Gece seçtiği evi izler ve oraya kimlerin uğradığını görür.' },
    buyucu: { id: 'buyucu', artId: 'buyucu', name: 'Büyücü', team: 'good', shortDesc: 'Gece seçtiği bir oyuncuyu koruma kalkanına alır. Kendisi dahil üst üste aynı kişiyi koruyamaz.' },
    avci: { id: 'avci', artId: 'avci', name: 'Avcı', team: 'good', shortDesc: 'Gece bir oyuncuyu sorgular; Kötü takımdansa Pozitif, değilse Negatif bilgi alır.' },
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
    bombaci: { id: 'bombaci', artId: 'bombaci', name: 'Bombacı', team: 'neutral', shortDesc: 'Evlere dinamit yerleştirir ve seçtiği gece hepsini patlatır.' }
  };

  let ws = null;
  let reconnectTimer = null;
  let entryMode = 'create'; // create | join
  let session = { roomCode: null, playerId: null, token: null };
  let gameState = null;
  let clockOffsetMs = 0;
  let selectedTargetId = null;
  let roleHidden = false;
  let roleExpanded = false;
  let activeSideTab = 'chat';
  let drawerOpen = false;
  let lastSeenChatCount = 0;
  let cinematicTimeout = null;
  const openLobbyAccordions = new Set(['slots']);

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
    const defs = Object.values(gameState?.roleDefs || FALLBACK_ROLES);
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

  function roleArtId(roleId) {
    const defs = gameState?.roleDefs || FALLBACK_ROLES;
    return defs[roleId]?.artId || roleId;
  }

  function roleIcon(roleId) {
    const defs = gameState?.roleDefs || FALLBACK_ROLES;
    const def = defs[roleId];
    return ROLE_ICONS[roleId] || ROLE_ICONS[def?.baseRole] || ROLE_ICONS[def?.artId] || ROLE_ICONS.deli;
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
    skull: `<svg class="skull-pulse" viewBox="0 0 100 100" width="92" height="92" fill="none"><path d="M50 14c-19 0-33 13-33 30 0 11 6 20 14 25v11c0 3 2 5 5 5h28c3 0 5-2 5-5V69c8-5 14-14 14-25 0-17-14-30-33-30Z" fill="#f1f5f9" stroke="#ef4444" stroke-width="2.5"/><circle cx="38" cy="46" r="7.5" fill="#090a10"/><circle cx="62" cy="46" r="7.5" fill="#090a10"/><path d="M46 60l4-6 4 6h-8Z" fill="#090a10"/><path d="M39 74v10M50 74v10M61 74v10" stroke="#090a10" stroke-width="3" stroke-linecap="round"/></svg>`,
    ended: `<svg viewBox="0 0 100 100" width="94" height="94" fill="none"><g class="celestial-rise"><path d="M50 14c0 0-24 27-24 44a24 24 0 0 0 48 0C74 41 50 14 50 14Z" fill="#dc2645" stroke="#fda4af" stroke-width="2.5"/></g></svg>`,
    ended_bad: `<svg viewBox="0 0 100 100" width="94" height="94" fill="none"><g class="celestial-rise"><path d="M50 14c0 0-24 27-24 44a24 24 0 0 0 48 0C74 41 50 14 50 14Z" fill="#dc2645" stroke="#fda4af" stroke-width="2.5"/></g></svg>`,
    ended_good: `<svg viewBox="0 0 100 100" width="94" height="94" fill="none"><g class="celestial-rise"><path d="M50 12l28 11v21c0 20-12 34-28 42-16-8-28-22-28-42V23l28-11Z" fill="rgba(16,185,129,0.28)" stroke="#34d399" stroke-width="3.2"/><path d="M36 50l10 10 19-20" stroke="#fde68a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`,
    ended_neutral: `<svg viewBox="0 0 100 100" width="94" height="94" fill="none"><g class="celestial-rise"><path d="M18 70l8-34 24 18 24-18 8 34H18Z" fill="rgba(245,158,11,0.34)" stroke="#fbbf24" stroke-width="3" stroke-linejoin="round"/><circle cx="26" cy="30" r="4.5" fill="#fde68a"/><circle cx="50" cy="22" r="5.5" fill="#fbbf24"/><circle cx="74" cy="30" r="4.5" fill="#fde68a"/><rect x="20" y="74" width="60" height="7" rx="3.5" fill="#f59e0b"/></g></svg>`,
    bomb_blast: `<svg class="bomb-blast-svg" viewBox="0 0 100 100" width="98" height="98" fill="none"><circle cx="50" cy="52" r="42" fill="rgba(249,115,22,0.28)"/><path d="M50 6l9 22 24-11-10 23 23 11-24 8 10 24-24-11-8 22-9-22-24 11 10-24-23-8 23-11-10-23 24 11Z" fill="#f97316" stroke="#fde047" stroke-width="2.2" stroke-linejoin="round"/><circle cx="50" cy="52" r="18" fill="#fef08a"/><circle cx="50" cy="52" r="9" fill="#ffffff"/></svg>`,
    no_lynch: `<svg viewBox="0 0 100 100" width="94" height="94" fill="none"><g class="celestial-rise"><line x1="50" y1="18" x2="50" y2="78" stroke="#cbd5e1" stroke-width="3.5" stroke-linecap="round"/><line x1="30" y1="78" x2="70" y2="78" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"/><line x1="20" y1="30" x2="80" y2="30" stroke="#fde68a" stroke-width="3.2" stroke-linecap="round"/><path d="M20 30l-9 22h18l-9-22Z" stroke="#fde68a" stroke-width="2.4" fill="rgba(253,230,138,0.16)"/><path d="M80 30l-9 22h18l-9-22Z" stroke="#fde68a" stroke-width="2.4" fill="rgba(253,230,138,0.16)"/></g></svg>`
  };

  const BLOOD_DRIP_SVG = `
    <svg class="blood-drip-svg" viewBox="0 0 400 220" preserveAspectRatio="none">
      <defs>
        <linearGradient id="bloodGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#7f1d1d" stop-opacity="0.96"/>
          <stop offset="65%" stop-color="#dc2626" stop-opacity="0.88"/>
          <stop offset="100%" stop-color="#991b1b" stop-opacity="0.8"/>
        </linearGradient>
      </defs>
      <path d="M0,0 L400,0 L400,45 Q388,45 388,92 Q388,108 378,108 Q368,108 368,62 Q355,48 342,60 Q338,145 326,145 Q314,145 314,72 Q298,42 280,55 Q272,188 260,188 Q248,188 248,66 Q230,44 214,58 Q206,122 195,122 Q184,122 184,56 Q165,40 150,58 Q144,174 132,174 Q120,174 120,66 Q104,48 90,62 Q82,132 71,132 Q60,132 60,55 Q42,40 28,58 Q22,110 12,110 Q0,110 0,48 Z" fill="url(#bloodGrad)"/>
    </svg>`;

  const HEAL_PARTICLES_HTML = `
    <div class="heal-particles">
      <span class="heal-plus" style="left:14%;animation-delay:0s">+</span>
      <span class="heal-plus" style="left:32%;animation-delay:0.45s">+</span>
      <span class="heal-plus" style="left:54%;animation-delay:0.2s">+</span>
      <span class="heal-plus" style="left:72%;animation-delay:0.7s">+</span>
      <span class="heal-plus" style="left:86%;animation-delay:0.35s">+</span>
    </div>`;

  let cinematicQueue = [];
  let stageRunId = 0;
  const sfx = window.VampirSFX ? new window.VampirSFX() : null;
  const fxEngine = window.VampirFX ? new window.VampirFX($('event-fx-canvas')) : null;
  const landingFx = window.VampirLandingFX ? new window.VampirLandingFX($('landing-fx-canvas')) : null;
  if (landingFx) landingFx.start();
  if (sfx) sfx.startAmbient();

  function syncSfxButtons() {
    const muted = sfx ? sfx.isMuted() : true;
    document.querySelectorAll('[data-sfx-toggle]').forEach((btn) => {
      const icon = muted ? '🔇' : '🔊';
      const label = muted ? 'Sesi Aç' : 'Sesi Kapat';
      if (btn.dataset.menuLabel === 'true') {
        const iconEl = btn.querySelector('.menu-item-icon');
        const labelEl = btn.querySelector('.menu-item-label');
        if (iconEl) iconEl.textContent = icon;
        if (labelEl) labelEl.textContent = label;
      } else {
        btn.textContent = icon;
      }
      btn.classList.toggle('is-muted', muted);
      btn.setAttribute('aria-pressed', String(!muted));
      btn.title = label;
    });
  }
  document.querySelectorAll('[data-sfx-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (sfx) sfx.toggleMute();
    });
  });
  if (sfx) sfx.onChange(syncSfxButtons);
  syncSfxButtons();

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
    const inGameScreen = !$('screen-game')?.classList.contains('hidden');
    if (inGameScreen) {
      sfx.setMusicMode(gameState?.phase === 'night' ? 'night' : 'none');
    }
  }

  function preloadGameAssets() {
    const roles = [
      'vampir', 'doktor', 'polis', 'gozcu', 'deli', 'survivor',
      'avci', 'buyucu', 'ispiyoncu', 'serikatil', 'hirsiz', 'bombaci',
      'kotu_buyucu', 'kotu_polis', 'kotu_gozcu', 'kotu_ispiyoncu'
    ];
    const scenes = [
      'attack_strike', 'doctor_heal', 'doctor_tea',
      'police_arrest', 'police_quiet', 'survivor_shield', 'thief_fail'
    ];
    const urls = [
      ...roles.map((r) => `/assets/roles/${r}.png?v=3`),
      ...scenes.map((sc) => `/assets/scenes/${sc}.png?v=1`)
    ];
    const run = () => {
      urls.forEach((src) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
      });
    };
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(run, { timeout: 1500 });
    } else {
      setTimeout(run, 400);
    }
  }
  preloadGameAssets();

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
      }, 320);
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
        // Resume phase music ONLY after all transition cards have completely finished!
        syncGameMusic();
      }, 400);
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
      item.mode === 'died_murder' ||
      item.mode === 'died_bomb' ||
      item.mode === 'blocked_police' ||
      item.mode === 'lynch' ||
      item.mode === 'morning_bam' ||
      item.mode === 'attack_strike';
    stage.className = `event-stage mode-${item.mode}${isExplosion ? ' shake-explosion' : shouldShake ? ' shake-impact' : ''}`;
    if (isExplosion && navigator.vibrate) {
      try { navigator.vibrate([120, 45, 220, 60, 140]); } catch (_) {}
    } else if (item.mode === 'spy_announce' && navigator.vibrate) {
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
      police_fail: 'KAÇTI',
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
      police_fail: 'blocked_police',
      police_quiet: 'night',
      doctor_heal: 'saved_doctor',
      doctor_tea: 'day',
      morning_safe: 'day',
      morning_bam: 'died_murder',
      bomb_explosion: 'died_bomb',
      suspense: 'night',
      attack_strike: 'died_murder',
      thief_fail: 'protected_shield',
      wizard_cast: 'protected_shield',
      survivor_shield: 'protected_shield',
      intel_negative: 'day',
      bomb_planted: 'night',
      spy_announce: 'protected_shield',
      role_reveal: 'day',
      mayor_intro: 'day',
      mayor_elected: 'saved_doctor'
    };
    fxLayer.innerHTML = '';
    if (fxEngine) fxEngine.start(fxModeMap[item.mode] || item.mode);
    if (sfx) sfx.playMode(item.mode, item);

    // Center visual: custom ComfyUI scene, role portrait, or custom SVG
    visualEl.innerHTML = '';
    visualEl.classList.toggle('is-scene', Boolean(item.scene));
    if (item.scene) {
      const img = document.createElement('img');
      img.src = `/assets/scenes/${item.scene}.png?v=1`;
      img.alt = '';
      img.onerror = () => {
        visualEl.classList.remove('is-scene');
        visualEl.innerHTML = STAGE_ART[item.fallbackArt || 'ended'] || STAGE_ART.ended;
      };
      visualEl.appendChild(img);
    } else if (item.roleId) {
      const img = document.createElement('img');
      img.src = `/assets/roles/${item.roleId}.png?v=3`;
      img.alt = '';
      img.onerror = () => {
        visualEl.innerHTML = STAGE_ART[item.fallbackArt || 'ended'] || STAGE_ART.ended;
      };
      visualEl.appendChild(img);
    } else {
      visualEl.innerHTML = STAGE_ART[item.art || item.mode] || STAGE_ART.ended;
    }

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
          // 2-step attack -> Doctor rescue combo summing cleanly to PERSONAL_FEEDBACK_MS
          const hitMs = Math.round(T.PERSONAL_FEEDBACK_MS * 0.4);
          const healMs = T.PERSONAL_FEEDBACK_MS - hitMs;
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
            police_fail: 'POLİS RAPORU',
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
      cinematicQueue.push({
        mode: winTeam === 'good' ? 'saved_doctor' : winTeam === 'neutral' ? 'day' : 'ended',
        art: winTeam === 'good' ? 'ended_good' : winTeam === 'bad' ? 'ended_bad' : 'ended_neutral',
        winTeam: winTeam || 'bad',
        kicker: 'OYUN SONA ERDİ',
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

  function clearSession() {
    const prevCode = session.roomCode || urlRoom;
    session = { roomCode: null, playerId: null, token: null };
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

  // WebSocket management
  function connectSocket(onOpenCallback) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      if (onOpenCallback) onOpenCallback();
      return;
    }
    if (ws && ws.readyState === WebSocket.CONNECTING) {
      if (onOpenCallback) ws.addEventListener('open', onOpenCallback, { once: true });
      return;
    }

    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocket(`${proto}//${location.host}`);

    ws.addEventListener('open', () => {
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (onOpenCallback) {
        onOpenCallback();
      } else if (session.roomCode && session.token) {
        send({ type: 'join_room', roomCode: session.roomCode, token: session.token });
      }
    });

    ws.addEventListener('message', (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch (_) {
        return;
      }
      handleServerMessage(msg);
    });

    ws.addEventListener('close', () => {
      if (session.roomCode && session.token) {
        reconnectTimer = setTimeout(() => connectSocket(), 2000);
      }
    });
  }

  function send(payload) {
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      connectSocket(() => ws.send(JSON.stringify(payload)));
      return;
    }
    ws.send(JSON.stringify(payload));
  }

  function handleServerMessage(msg) {
    if (msg.type === 'error') {
      showToast(msg.message || 'Bir hata oluştu.');
      return;
    }

    if (msg.type === 'kicked') {
      showToast(msg.message || 'Odadan çıkarıldın.');
      clearSession();
      gameState = null;
      showScreen('landing');
      return;
    }

    if (msg.type === 'joined') {
      session.roomCode = msg.roomCode;
      session.playerId = msg.playerId;
      session.token = msg.token;
      saveSession();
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
      if (phaseChanged) {
        selectedTargetId = null;
      }

      document.body.dataset.phase = gameState.phase;
      if (gameState.phase === 'lobby') {
        clearEventStageAll();
        showScreen('lobby');
        renderLobby();
      } else {
        showScreen('game');
        renderGame(phaseChanged, prevPhase === 'lobby');
        if (phaseChanged && prevPhase) {
          triggerPhaseCinematic(gameState, prevPhase);
        } else {
          syncGameMusic();
        }
      }
    }
  }

  function showScreen(name) {
    $('screen-landing').classList.toggle('hidden', name !== 'landing');
    $('screen-lobby').classList.toggle('hidden', name !== 'lobby');
    $('screen-game').classList.toggle('hidden', name !== 'game');
    if (name === 'landing') {
      document.body.dataset.phase = 'lobby';
      if (landingFx) landingFx.start();
      if (sfx) sfx.setMusicMode('landing');
    } else if (name === 'lobby') {
      if (landingFx) landingFx.stop();
      if (sfx) sfx.setMusicMode('lobby');
    } else {
      if (landingFx) landingFx.stop();
      syncGameMusic();
    }
  }

  // Entry mode switching
  function setEntryMode(mode) {
    entryMode = mode;
    $('tab-create').classList.toggle('active', mode === 'create');
    $('tab-join').classList.toggle('active', mode === 'join');
    $('tab-create').setAttribute('aria-selected', String(mode === 'create'));
    $('tab-join').setAttribute('aria-selected', String(mode === 'join'));
    $('field-room-code').classList.toggle('hidden', mode !== 'join');
    $('input-room-code').required = mode === 'join';
    $('btn-submit-entry').textContent = mode === 'create' ? 'Yeni Lobi Oluştur' : 'Odaya Katıl';
  }

  $('tab-create').addEventListener('click', () => setEntryMode('create'));
  $('tab-join').addEventListener('click', () => setEntryMode('join'));

  $('form-entry').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('input-name').value.trim();
    if (!name) return showToast('Lütfen bir oyuncu adı gir.');
    const photoPayload = savedAvatarData || undefined;

    if (entryMode === 'create') {
      send({ type: 'create_room', name, photoData: photoPayload });
    } else {
      const code = $('input-room-code').value.trim().toUpperCase();
      if (code.length < 4) return showToast('Geçerli bir oda kodu gir.');
      send({ type: 'join_room', name, roomCode: code, photoData: photoPayload });
    }
  });

  // Lobby actions
  $('btn-copy-link').addEventListener('click', async () => {
    if (!gameState) return;
    const shareUrl = `${location.origin}/?room=${gameState.code}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Davet linki kopyalandı! Arkadaşlarına gönder.', 'success');
    } catch (_) {
      prompt('Davet linkini kopyala:', shareUrl);
    }
  });

  function leaveCurrentRoom() {
    send({ type: 'leave_room' });
    clearSession();
    gameState = null;
    const url = new URL(location.href);
    url.searchParams.delete('room');
    history.replaceState(null, '', url.toString());
    showScreen('landing');
  }

  $('btn-leave-room').addEventListener('click', leaveCurrentRoom);
  $('btn-game-leave')?.addEventListener('click', () => {
    if (!gameState) return;
    if (gameState.phase !== 'ended' && !confirm('Oyundan ayrılmak istediğine emin misin? Canlıysan ölü sayılacaksın.')) {
      return;
    }
    leaveCurrentRoom();
  });

  $('btn-add-bot').addEventListener('click', () => send({ type: 'add_bot' }));
  $('btn-toggle-ready').addEventListener('click', () => send({ type: 'toggle_ready' }));
  $('btn-recommend-settings').addEventListener('click', () => send({ type: 'recommend_settings' }));
  $('btn-start-game').addEventListener('click', () => send({ type: 'start_game' }));
  $('btn-return-lobby').addEventListener('click', () => send({ type: 'return_lobby' }));
  $('btn-topbar-lobby').addEventListener('click', () => {
    if (!gameState?.me?.isHost) return;
    if (gameState.phase !== 'ended' && !confirm('Aktif oyunu sonlandırıp lobiye dönmek istiyor musun?')) {
      return;
    }
    send({ type: 'return_lobby' });
  });

  // Random team count steppers
  document.querySelectorAll('[data-random-team]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!gameState || !gameState.me?.isHost) return;
      const team = btn.dataset.randomTeam;
      const delta = Number(btn.dataset.delta);
      const current = gameState.settings.randomCounts[team] || 0;
      const next = Math.max(0, Math.min(16, current + delta));
      send({ type: 'update_settings', settings: { randomCounts: { [team]: next } } });
    });
  });

  // Rule inputs
  $('setting-night-duration').addEventListener('change', (e) => {
    if (!gameState?.me?.isHost) return;
    send({ type: 'update_settings', settings: { nightDuration: Number(e.target.value) } });
  });
  $('setting-day-duration').addEventListener('change', (e) => {
    if (!gameState?.me?.isHost) return;
    send({ type: 'update_settings', settings: { dayDuration: Number(e.target.value) } });
  });
  $('setting-card-bonus')?.addEventListener('change', (e) => {
    if (!gameState?.me?.isHost) return;
    send({ type: 'update_settings', settings: { cardBonusSec: Number(e.target.value) } });
  });
  $('setting-survivor-shields').addEventListener('change', (e) => {
    if (!gameState?.me?.isHost) return;
    send({ type: 'update_settings', settings: { survivorShields: Number(e.target.value) } });
  });
  $('setting-reveal-death').addEventListener('change', (e) => {
    if (!gameState?.me?.isHost) return;
    send({ type: 'update_settings', settings: { revealRoleOnDeath: e.target.checked } });
  });
  $('setting-show-votes').addEventListener('change', (e) => {
    if (!gameState?.me?.isHost) return;
    send({ type: 'update_settings', settings: { showVotesPublicly: e.target.checked } });
  });
  $('setting-single-bad-kill')?.addEventListener('change', (e) => {
    if (!gameState?.me?.isHost) return;
    send({ type: 'update_settings', settings: { singleBadKill: e.target.checked } });
  });

  // Chats
  $('form-lobby-chat').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = $('input-lobby-chat').value.trim();
    if (!text) return;
    send({ type: 'chat', text });
    $('input-lobby-chat').value = '';
  });

  $('form-game-chat').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = $('input-game-chat').value.trim();
    if (!text) return;
    send({ type: 'chat', text });
    $('input-game-chat').value = '';
  });

  // Role privacy & expand toggles
  function syncRoleExpandUi() {
    $('my-role-card').classList.toggle('expanded', roleExpanded && !roleHidden);
    $('my-role-body').classList.toggle('hidden', !roleExpanded || roleHidden);
    $('btn-expand-role').textContent = roleExpanded ? 'Kapat' : 'Detay';
  }

  $('btn-expand-role').addEventListener('click', () => {
    roleExpanded = !roleExpanded;
    if (roleExpanded && roleHidden) {
      roleHidden = false;
      $('btn-toggle-role-privacy').textContent = '👁️';
    }
    syncRoleExpandUi();
    if (gameState) {
      renderRoleCard(false);
      renderStatusAndActions();
    }
  });

  $('my-role-portrait-wrap').addEventListener('click', () => {
    $('btn-expand-role').click();
  });

  $('btn-toggle-role-privacy').addEventListener('click', () => {
    roleHidden = !roleHidden;
    $('btn-toggle-role-privacy').textContent = roleHidden ? '🙈' : '👁️';
    syncRoleExpandUi();
    if (gameState) {
      renderRoleCard(false);
      renderStatusAndActions();
    }
  });

  // Collapsible Drawer (Chat / Notes / Log)
  function openDrawer(tabName = 'chat') {
    drawerOpen = true;
    setSideTab(tabName);
    $('drawer-backdrop').classList.remove('hidden');
    $('side-drawer').classList.remove('hidden');
    if (tabName === 'chat' && gameState) {
      lastSeenChatCount = (gameState.chat || []).length;
      $('chat-unread-dot').classList.add('hidden');
    }
  }

  function closeDrawer() {
    drawerOpen = false;
    $('drawer-backdrop').classList.add('hidden');
    $('side-drawer').classList.add('hidden');
  }

  function setSideTab(tabName) {
    activeSideTab = tabName;
    document.querySelectorAll('[data-side-tab]').forEach((t) => {
      t.classList.toggle('active', t.dataset.sideTab === activeSideTab);
    });
    $('side-panel-chat').classList.toggle('hidden', activeSideTab !== 'chat');
    $('side-panel-notes').classList.toggle('hidden', activeSideTab !== 'notes');
    $('side-panel-log').classList.toggle('hidden', activeSideTab !== 'log');
    if (tabName === 'chat' && gameState) {
      lastSeenChatCount = (gameState.chat || []).length;
      $('chat-unread-dot').classList.add('hidden');
    }
  }

  // Header Settings Popover Menus (Lobby & Game)
  function bindSettingsMenu(btnId, menuId) {
    const btn = $(btnId);
    const menu = $(menuId);
    if (!btn || !menu) return () => {};

    const close = () => {
      menu.classList.add('hidden');
      btn.setAttribute('aria-expanded', 'false');
      btn.classList.remove('is-open');
    };

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = menu.classList.contains('hidden');
      closeAllSettingsMenus();
      if (willOpen) {
        menu.classList.remove('hidden');
        btn.setAttribute('aria-expanded', 'true');
        btn.classList.add('is-open');
      }
    });

    menu.addEventListener('click', (e) => {
      if (e.target.closest('.settings-menu-item')) {
        close();
      }
    });

    return close;
  }

  const menuClosers = [
    bindSettingsMenu('btn-game-settings-menu', 'game-settings-menu'),
    bindSettingsMenu('btn-lobby-settings-menu', 'lobby-settings-menu')
  ];

  function closeAllSettingsMenus() {
    menuClosers.forEach((fn) => fn());
  }

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.settings-menu-wrap')) {
      closeAllSettingsMenus();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllSettingsMenus();
  });

  $('btn-open-drawer-chat').addEventListener('click', () => openDrawer('chat'));
  $('btn-open-drawer-log')?.addEventListener('click', () => openDrawer('log'));
  $('btn-close-drawer').addEventListener('click', closeDrawer);
  $('drawer-backdrop').addEventListener('click', closeDrawer);

  document.querySelectorAll('[data-side-tab]').forEach((tab) => {
    tab.addEventListener('click', () => setSideTab(tab.dataset.sideTab));
  });

  // Role Guide Modal (with team filter tabs)
  let activeGuideTeam = 'all';

  function renderGuideRoles() {
    const defs = Object.values(gameState?.roleDefs || FALLBACK_ROLES);
    const filtered = activeGuideTeam === 'all' ? defs : defs.filter((r) => r.team === activeGuideTeam);
    const html = filtered
      .map(
        (r) => `
        <div class="guide-role-card ${r.team}">
          <div class="guide-role-art">
            <img class="guide-role-thumb" src="/assets/roles/${r.artId || r.id}.png?v=3" alt="${escapeHtml(r.name)}" onerror="this.parentElement.style.display='none'" />
          </div>
          <div class="guide-role-head">
            <strong>${escapeHtml(r.name)}</strong>
            <span class="team-pill ${r.team}">${TEAM_LABELS[r.team]}</span>
          </div>
          <p>${escapeHtml(r.shortDesc)}</p>
        </div>`
      )
      .join('');
    $('guide-roles-list').innerHTML = html;
    document.querySelectorAll('[data-guide-team]').forEach((b) => {
      b.classList.toggle('active', b.dataset.guideTeam === activeGuideTeam);
    });
  }

  function openGuide() {
    activeGuideTeam = 'all';
    const orderAcc = $('guide-order-acc');
    if (orderAcc) orderAcc.open = false;
    renderGuideRoles();
    $('dialog-guide').showModal();
  }

  document.querySelectorAll('[data-guide-team]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeGuideTeam = btn.dataset.guideTeam;
      renderGuideRoles();
    });
  });

  $('btn-open-guide-landing').addEventListener('click', openGuide);
  $('btn-open-guide-lobby').addEventListener('click', openGuide);
  $('btn-open-guide-guest').addEventListener('click', openGuide);
  $('btn-open-guide-game').addEventListener('click', openGuide);
  $('btn-close-guide').addEventListener('click', () => $('dialog-guide').close());
  $('dialog-guide').addEventListener('click', (e) => {
    if (e.target === $('dialog-guide')) $('dialog-guide').close();
  });

  // Render Lobby
  function renderLobby() {
    const s = gameState;
    const isHost = Boolean(s.me?.isHost);

    $('lobby-room-code').textContent = s.code;
    $('lobby-player-count').textContent = `${s.players.length} / 16`;

    $('lobby-grid').classList.toggle('guest-mode', !isHost);
    $('guest-lobby-banner').classList.toggle('hidden', isHost);
    $('guest-how-to-play')?.classList.toggle('hidden', isHost);
    if (!isHost) {
      const readyCount = s.players.filter((p) => p.ready).length;
      $('guest-lobby-summary').textContent =
        `${readyCount} / ${s.players.length} oyuncu hazır • Gece ${s.settings.nightDuration}sn / Gündüz ${s.settings.dayDuration}sn`;
      const readyBtn = $('btn-toggle-ready');
      const amReady = Boolean(s.me?.ready);
      readyBtn.textContent = amReady ? '✓ Hazır' : 'Hazır';
      readyBtn.classList.toggle('btn-ready-active', amReady);
      readyBtn.classList.toggle('btn-primary', !amReady);
    }

    document.querySelectorAll('.host-only').forEach((el) => {
      el.classList.toggle('hidden', !isHost);
    });
    $('waiting-host-msg').classList.toggle('hidden', isHost);
    $('settings-mode-note').textContent = isHost
      ? 'Kurucusun — rolleri ve süreleri düzenleyebilirsin'
      : 'Kurucunun yaptığı ayarları canlı görüyorsun';

    const listHtml = s.players
      .map((p) => {
        const initials = escapeHtml(p.name.slice(0, 2).toUpperCase());
        const isSelf = p.id === s.me?.id;
        const photoUrl = playerAvatarUrl(p);
        const badges = [
          p.isHost ? '<span class="tag tag-host">Kurucu</span>' : '',
          p.isBot ? '<span class="tag tag-bot">Bot</span>' : '',
          isSelf ? '<span class="tag">Sen</span>' : '',
          p.ready && !p.isHost ? '<span class="tag tag-ready">✓ Hazır</span>' : '',
          !p.isBot && !p.connected ? '<span class="tag tag-offline">Bağlantı Koptu</span>' : ''
        ].join('');

        const innerAvatar = photoUrl
          ? `<img class="avatar-photo-img" src="${photoUrl}" alt="${escapeHtml(p.name)}" onerror="this.remove()" />`
          : initials;

        const avatarEl = isSelf
          ? `<button class="avatar-dot is-self-editable ${photoUrl ? 'has-photo' : ''}" style="background:${p.color}" data-open-photo="1" type="button" title="Profil fotoğrafı ekle veya değiştir" aria-label="Profil fotoğrafı ekle veya değiştir">${innerAvatar}<span class="avatar-cam-badge" aria-hidden="true">📷</span></button>`
          : `<div class="avatar-dot ${photoUrl ? 'has-photo' : ''}" style="background:${p.color}">${innerAvatar}</div>`;

        const rightAction =
          !isSelf && isHost
            ? `<button class="btn btn-danger-ghost btn-xs" data-kick-id="${p.id}" type="button">Çıkar</button>`
            : '';

        return `
          <li class="player-row ${isSelf ? 'is-self-row' : ''}">
            <div class="player-row-left">
              ${avatarEl}
              <span class="player-name">${escapeHtml(p.name)}</span>
              ${badges}
            </div>
            ${rightAction}
          </li>`;
      })
      .join('');
    $('lobby-players-list').innerHTML = listHtml;

    $('lobby-players-list').querySelectorAll('[data-open-photo]').forEach((btn) => {
      btn.addEventListener('click', () => openPhotoSourceModal());
    });
    $('lobby-players-list').querySelectorAll('[data-kick-id]').forEach((btn) => {
      btn.addEventListener('click', () => send({ type: 'kick_player', targetId: btn.dataset.kickId }));
    });

    const totalBadge = $('role-total-badge');
    const matched = s.configuredRoleTotal === s.players.length && s.players.length >= 4;
    totalBadge.textContent = `${s.configuredRoleTotal} / ${s.players.length} Rol`;
    totalBadge.className = `badge ${matched ? 'badge-ok' : 'badge-warn'}`;

    const maxSlots = Math.max(4, s.players.length);
    const atCap = s.configuredRoleTotal >= maxSlots;

    $('rand-count-good').textContent = s.settings.randomCounts.good;
    $('rand-count-bad').textContent = s.settings.randomCounts.bad;
    $('rand-count-neutral').textContent = s.settings.randomCounts.neutral;
    document.querySelectorAll('[data-random-team]').forEach((btn) => {
      const team = btn.dataset.randomTeam;
      const delta = Number(btn.dataset.delta);
      const curVal = s.settings.randomCounts[team] || 0;
      btn.disabled = !isHost || (delta > 0 && atCap) || (delta < 0 && curVal <= 0);
    });

    const defs = Object.values(s.roleDefs || FALLBACK_ROLES);

    // Compute exact Team Totals (Fixed + Random per team) & proactive balance hint
    const fixedByTeam = { good: 0, bad: 0, neutral: 0 };
    for (const r of defs) {
      fixedByTeam[r.team] = (fixedByTeam[r.team] || 0) + (s.settings.fixedRoles[r.id] || 0);
    }
    const totalGood = fixedByTeam.good + (s.settings.randomCounts.good || 0);
    const totalBad = fixedByTeam.bad + (s.settings.randomCounts.bad || 0);
    const totalNeutral = fixedByTeam.neutral + (s.settings.randomCounts.neutral || 0);

    $('total-team-good').textContent = fixedByTeam.good > 0 ? `Toplam: ${totalGood} (${fixedByTeam.good} sabit)` : `Toplam: ${totalGood}`;
    $('total-team-bad').textContent = fixedByTeam.bad > 0 ? `Toplam: ${totalBad} (${fixedByTeam.bad} sabit)` : `Toplam: ${totalBad}`;
    $('total-team-neutral').textContent = fixedByTeam.neutral > 0 ? `Toplam: ${totalNeutral} (${fixedByTeam.neutral} sabit)` : `Toplam: ${totalNeutral}`;
    $('team-totals-summary').innerHTML =
      `<span class="tot-good">${totalGood} İyi</span> · <span class="tot-bad">${totalBad} Kötü</span> · <span class="tot-neutral">${totalNeutral} Tarafsız</span>`;

    const warnBar = $('balance-warning-bar');
    const pCount = Math.max(4, s.players.length);
    const recommendedMaxBad = pCount <= 6 ? 1 : pCount <= 11 ? 2 : 3;
    if (totalBad > recommendedMaxBad) {
      warnBar.textContent = `⚠️ Denge Uyarısı: Her Kötü bağımsız saldırabildiği için ${pCount} kişide ${totalBad} Kötü çok güçlü olabilir (önerilen: en fazla ${recommendedMaxBad}).`;
      warnBar.classList.remove('hidden');
    } else if (totalBad > 0 && totalGood < totalBad * 2) {
      warnBar.textContent = `⚠️ Denge Uyarısı: İyi sayısı (${totalGood}) Kötü sayısına (${totalBad}) göre düşük — oyun 1-2 turda bitebilir.`;
      warnBar.classList.remove('hidden');
    } else {
      warnBar.classList.add('hidden');
    }
    const groups = [
      { key: 'good', icon: '🛡️', label: 'İyi Roller' },
      { key: 'bad', icon: '🩸', label: 'Kötü Roller' },
      { key: 'neutral', icon: '⚖️', label: 'Tarafsız Roller' }
    ];

    $('roles-config-container').innerHTML = groups
      .map((g) => {
        const teamDefs = defs.filter((r) => r.team === g.key);
        const poolCount = (s.settings.randomPool[g.key] || []).length;
        const fixedCount = fixedByTeam[g.key] || 0;
        const accKey = `role-${g.key}`;
        const isOpen = openLobbyAccordions.has(accKey);

        const items = teamDefs
          .map((r) => {
            const count = s.settings.fixedRoles[r.id] || 0;
            const inPool = (s.settings.randomPool[g.key] || []).includes(r.id);
            return `
              <div class="role-config-item" title="${escapeHtml(r.shortDesc)}">
                <label class="role-config-left">
                  <input type="checkbox" data-pool-team="${g.key}" data-pool-role="${r.id}" ${inPool ? 'checked' : ''} ${!isHost ? 'disabled' : ''} />
                  <span class="role-mini-icon">${roleIcon(r.id)}</span>
                  <span class="role-config-name">${escapeHtml(r.name)}</span>
                </label>
                <div class="stepper">
                  <button class="step-btn" data-fixed-role="${r.id}" data-delta="-1" type="button" ${!isHost || count <= 0 ? 'disabled' : ''}>−</button>
                  <span class="step-val">${count}</span>
                  <button class="step-btn" data-fixed-role="${r.id}" data-delta="1" type="button" ${!isHost || atCap ? 'disabled' : ''}>+</button>
                </div>
              </div>`;
          })
          .join('');

        return `
          <details class="settings-acc team-${g.key}" data-acc="${accKey}" ${isOpen ? 'open' : ''}>
            <summary class="settings-acc-head">
              <span class="acc-title">${g.icon} ${g.label}</span>
              <span class="acc-right">
                <span class="acc-summary-pill team-${g.key}">${fixedCount} sabit · ${poolCount}/${teamDefs.length} havuz</span>
                <span class="acc-chevron" aria-hidden="true">▾</span>
              </span>
            </summary>
            <div class="settings-acc-body">
              <div class="acc-hint-row">Tik = Rastgele havuzda olsun · +/- = Kesin eklenecek adet</div>
              <div class="roles-config-grid">${items}</div>
            </div>
          </details>`;
      })
      .join('');

    $('roles-config-container').querySelectorAll('details[data-acc]').forEach((det) => {
      det.addEventListener('toggle', () => {
        if (det.open) openLobbyAccordions.add(det.dataset.acc);
        else openLobbyAccordions.delete(det.dataset.acc);
      });
    });

    const rulesSummaryEl = $('rules-summary-pill');
    if (rulesSummaryEl) {
      const revealTxt = s.settings.revealRoleOnDeath ? 'Rol Açık' : 'Rol Gizli';
      const voteTxt = s.settings.showVotesPublicly !== false ? 'Oy Açık' : 'Oy Gizli';
      const killTxt = s.settings.singleBadKill ? ' · Tekli Kötü' : '';
      const bonusSec = s.settings.cardBonusSec ?? 3;
      const bonusTxt = bonusSec > 0 ? ` · +${bonusSec}sn kart` : '';
      rulesSummaryEl.textContent = `${s.settings.nightDuration}sn / ${s.settings.dayDuration}sn · ${revealTxt} · ${voteTxt}${killTxt}${bonusTxt}`;
    }

    $('roles-config-container').querySelectorAll('[data-fixed-role]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!isHost) return;
        const roleId = btn.dataset.fixedRole;
        const delta = Number(btn.dataset.delta);
        const cur = s.settings.fixedRoles[roleId] || 0;
        const next = Math.max(0, Math.min(16, cur + delta));
        send({ type: 'update_settings', settings: { fixedRoles: { [roleId]: next } } });
      });
    });

    $('roles-config-container').querySelectorAll('[data-pool-role]').forEach((chk) => {
      chk.addEventListener('change', () => {
        if (!isHost) return;
        const team = chk.dataset.poolTeam;
        const roleId = chk.dataset.poolRole;
        const set = new Set(s.settings.randomPool[team] || []);
        if (chk.checked) set.add(roleId);
        else if (set.size > 1) set.delete(roleId);
        else {
          chk.checked = true;
          return showToast('Her takımın rastgele havuzunda en az 1 rol kalmalı.');
        }
        send({ type: 'update_settings', settings: { randomPool: { [team]: Array.from(set) } } });
      });
    });

    $('setting-night-duration').value = s.settings.nightDuration;
    $('setting-day-duration').value = s.settings.dayDuration;
    if ($('setting-card-bonus')) $('setting-card-bonus').value = s.settings.cardBonusSec ?? 3;
    $('setting-survivor-shields').value = s.settings.survivorShields;
    $('setting-reveal-death').checked = s.settings.revealRoleOnDeath;
    $('setting-show-votes').checked = s.settings.showVotesPublicly !== false;
    if ($('setting-single-bad-kill')) $('setting-single-bad-kill').checked = Boolean(s.settings.singleBadKill);
    ['setting-night-duration', 'setting-day-duration', 'setting-card-bonus', 'setting-survivor-shields', 'setting-reveal-death', 'setting-show-votes', 'setting-single-bad-kill'].forEach((id) => {
      if ($(id)) $(id).disabled = !isHost;
    });

    $('btn-start-game').disabled = !matched;
    renderChatInto($('lobby-chat-messages'), s.chat);
  }

  // Render Game
  function renderGame(phaseChanged = false, justDealt = false) {
    const s = gameState;
    const isHost = Boolean(s.me?.isHost);

    $('btn-topbar-lobby').classList.toggle('hidden', !isHost);
    $('btn-game-leave')?.classList.toggle('hidden', isHost);
    if (s.phase === 'mayor') {
      $('phase-icon').textContent = '👑';
      $('phase-title').textContent = 'Muhtar Seçimi';
      $('progress-pill').textContent = `${s.submittedCount}/${s.aliveCount} oy`;
      $('progress-pill').classList.toggle('hidden', Boolean(s.me?.alive));
    } else if (s.phase === 'night') {
      $('phase-icon').textContent = '🌙';
      $('phase-title').textContent = `${s.round}. Gece`;
      $('progress-pill').textContent = `${s.submittedCount}/${s.aliveCount}`;
      $('progress-pill').classList.toggle('hidden', Boolean(s.me?.alive));
    } else if (s.phase === 'mayor') {
      $('village-heading').textContent = '👑 Köyün Muhtarını Seçin';
      const myVote = me.currentVote;
      const votedName = myVote && myVote !== 'skip' ? s.players.find((p) => p.id === myVote)?.name : null;
      hintText = myVote
        ? myVote === 'skip'
          ? 'Oyun: Pas'
          : `Muhtar oyun: ${votedName}`
        : 'Oyunu konuşarak yönetecek kişiyi seçin (kendine oy verebilirsin)';

      const skipCount = s.players.filter((p) => p.alive && p.voteTarget === 'skip').length;
      const skipBadgeHtml = `<span class="btn-count-badge" aria-label="${skipCount} kişi pas geçti">${skipCount}</span>`;
      const voteProgressHtml = `<span class="action-progress-pill" title="Toplam kullanılan oy"><strong>${s.submittedCount}</strong><span class="pill-sep">/</span><span>${s.aliveCount}</span><small>oy</small></span>`;

      actionConfig = {
        html: `
          <button data-act="vote-mayor" class="btn btn-primary btn-sm" type="button" ${!selectedTargetId ? 'disabled' : ''}>Muhtar Seç</button>
          <button data-act="skip-mayor" class="btn btn-secondary btn-sm btn-with-badge" type="button"><span>Pas</span>${skipBadgeHtml}</button>
          ${voteProgressHtml}
        `,
        bindings: {
          '[data-act="vote-mayor"]': () => {
            if (selectedTargetId) send({ type: 'day_vote', targetId: selectedTargetId });
          },
          '[data-act="skip-mayor"]': () => send({ type: 'day_vote', targetId: 'skip' })
        }
      };
    } else if (s.phase === 'day') {
      $('phase-icon').textContent = '☀️';
      $('phase-title').textContent = `${s.round}. Gün`;
      $('progress-pill').textContent = `${s.submittedCount}/${s.aliveCount} oy`;
      $('progress-pill').classList.toggle('hidden', Boolean(s.me?.alive));
    } else if (s.phase === 'ended') {
      const winTeam = s.winner?.team;
      $('phase-icon').textContent = winTeam === 'good' ? '🛡️' : winTeam === 'bad' ? '🩸' : '👑';
      $('phase-title').textContent = 'Oyun Bitti';
      $('progress-pill').classList.add('hidden');
    }

    const winBanner = $('winner-banner');
    const winBottomActions = $('winner-bottom-actions');
    if (s.phase === 'ended' && s.winner) {
      winBanner.classList.remove('hidden', 'team-good', 'team-bad', 'team-neutral', 'team-draw');
      winBanner.classList.add(`team-${s.winner.team}`);
      const emblemEl = $('winner-emblem');
      if (emblemEl) {
        emblemEl.textContent = s.winner.team === 'good' ? '🛡️' : s.winner.team === 'bad' ? '🩸' : s.winner.team === 'neutral' ? '👑' : '⚖️';
      }
      const cleanTitle =
        s.winner.team === 'good'
          ? 'İyiler Kazandı!'
          : s.winner.team === 'bad'
            ? 'Kötüler Kazandı!'
            : s.winner.title;
      $('winner-title').textContent = cleanTitle;
      $('winner-reason').textContent = s.winner.reason;

      const winPlayers = (s.winner.winners || [])
        .map((id) => s.players.find((p) => p.id === id))
        .filter(Boolean);
      const avatarsEl = $('winner-avatars');
      if (avatarsEl) {
        avatarsEl.innerHTML = winPlayers.length
          ? winPlayers
              .map((wp) => {
                const initials = escapeHtml(wp.name.slice(0, 2).toUpperCase());
                const photoUrl = playerAvatarUrl(wp);
                const roleDef = wp.revealedRole ? (s.roleDefs || FALLBACK_ROLES)[wp.revealedRole] : null;
                const inner = photoUrl
                  ? `<img class="avatar-photo-img" src="${photoUrl}" alt="${escapeHtml(wp.name)}" onerror="this.remove()" />`
                  : initials;
                return `
                  <div class="winner-avatar-card">
                    <div class="winner-avatar-circle ${photoUrl ? 'has-photo' : ''}" style="background:${wp.color}">${inner}</div>
                    <span class="winner-avatar-name">${escapeHtml(wp.name)}</span>
                    ${roleDef ? `<span class="winner-avatar-role team-pill ${roleDef.team}">${escapeHtml(roleDef.name)}</span>` : ''}
                  </div>`;
              })
              .join('')
          : '<span class="winner-empty-note">Bu oyunda kazanan yok.</span>';
      }

      if (winBottomActions) winBottomActions.classList.toggle('hidden', !isHost);
      $('btn-return-lobby').classList.toggle('hidden', !isHost);
    } else {
      winBanner.classList.add('hidden');
      if (winBottomActions) winBottomActions.classList.add('hidden');
      $('btn-return-lobby').classList.add('hidden');
    }

    $('council-badge').classList.toggle('hidden', s.phase !== 'day');
    renderRoleCard(justDealt);
    renderStatusAndActions();
    renderVillageGrid(phaseChanged);
    renderSidebar();
  }

  function renderRoleCard(justDealt) {
    const s = gameState;
    const me = s.me;
    if (!me) return;

    const card = $('my-role-card');
    if (s.phase === 'ended') {
      card.classList.add('hidden');
      return;
    }
    const isHiddenNow = roleHidden && s.phase !== 'ended';
    card.classList.remove('hidden', 'team-good', 'team-bad', 'team-neutral', 'role-just-dealt', 'is-role-hidden');
    if (isHiddenNow) {
      card.classList.add('is-role-hidden');
    } else {
      if (me.roleTeam) card.classList.add(`team-${me.roleTeam}`);
      if (justDealt) {
        void card.offsetWidth;
        card.classList.add('role-just-dealt');
      }
    }

    const portraitImg = $('my-role-portrait-img');
    const emblemEl = $('my-role-emblem');

    if (isHiddenNow) {
      portraitImg.classList.add('hidden');
      emblemEl.classList.remove('hidden');
      emblemEl.innerHTML = '<span>?</span>';
      $('my-role-name').textContent = '••••••';
      $('my-role-team').textContent = 'Gizli';
      $('my-role-team').className = 'team-pill';
      $('my-role-mini-note').textContent = 'Görmek için dokun';
      syncRoleExpandUi();
      return;
    }

    const showRealRole = s.phase === 'ended' || !me.alive;
    const artRoleId = roleArtId(showRealRole && me.actualRoleId ? me.actualRoleId : me.roleId);
    emblemEl.innerHTML = roleIcon(artRoleId);
    if (artRoleId) {
      const targetSrc = `/assets/roles/${artRoleId}.png?v=3`;
      if (portraitImg.dataset.roleSrc !== targetSrc) {
        portraitImg.dataset.roleSrc = targetSrc;
        portraitImg.onload = () => {
          portraitImg.classList.remove('hidden');
          emblemEl.classList.add('hidden');
        };
        portraitImg.onerror = () => {
          portraitImg.classList.add('hidden');
          emblemEl.classList.remove('hidden');
        };
        portraitImg.src = targetSrc;
        portraitImg.alt = me.roleName || artRoleId;
      } else if (portraitImg.complete && portraitImg.naturalWidth > 0) {
        portraitImg.classList.remove('hidden');
        emblemEl.classList.add('hidden');
      }
    }
    const displayName = showRealRole && me.wasDeli
      ? `Deli (${s.roleDefs[me.disguiseRoleId]?.name || 'Bilinmiyor'} sanıyordun)`
      : me.roleName || '---';

    $('my-role-name').textContent = displayName;
    const teamPill = $('my-role-team');
    teamPill.textContent = TEAM_LABELS[me.roleTeam] || '';
    teamPill.className = `team-pill ${me.roleTeam || ''}`;
    $('my-role-desc').textContent = me.roleDesc || '';

    const extras = [];
    if (!me.alive) {
      extras.push('💀 Hayatını kaybettin — İzleyici modundasın: tüm roller açık (yüz yüze oyunda ipucu verme!).');
    }
    if (me.roleId === 'survivor') extras.push(`🛡️ Kalan kalkan hakkın: ${me.shieldsLeft}`);
    if (me.roleId === 'ispiyoncu' || me.roleId === 'kotu_ispiyoncu') {
      extras.push(
        (me.spyUsesLeft ?? 0) > 0
          ? `📜 Rol öğrenme hakkın: ${me.spyUsesLeft} (oyun boyunca 1 kez)`
          : '📜 Rol öğrenme hakkını bu oyunda kullandın (0 hak).'
      );
    }
    if (me.roleId === 'bombaci') {
      const bombedNames = (me.plantedBombs || [])
        .map((id) => s.players.find((p) => p.id === id && p.alive)?.name)
        .filter(Boolean);
      extras.push(
        bombedNames.length
          ? `💣 Bombalı evler (${bombedNames.length}): ${bombedNames.join(', ')}`
          : '💣 Henüz yerleştirdiğin canlı bomba yok.'
      );
    }
    if (me.roleTeam === 'bad') {
      const allies = s.players
        .filter((p) => p.revealedRole && s.roleDefs[p.revealedRole]?.team === 'bad' && p.id !== me.id)
        .map((p) => `${p.name} (${s.roleDefs[p.revealedRole]?.name || 'Kötü'})`);
      if (allies.length) extras.push(`🦇 Kötü Takım: ${allies.join(', ')}`);
    }

    const extraEl = $('my-role-extra');
    if (extras.length) {
      extraEl.innerHTML = extras.map((t) => `<div>${escapeHtml(t)}</div>`).join('');
      extraEl.classList.remove('hidden');
      $('my-role-mini-note').textContent = extras[0];
    } else {
      extraEl.classList.add('hidden');
      $('my-role-mini-note').textContent = me.roleDesc || '';
    }
    syncRoleExpandUi();
  }

  function renderActionButtonsInto(container, config) {
    container.innerHTML = config.html;
    for (const [selector, handler] of Object.entries(config.bindings)) {
      const el = container.querySelector(selector);
      if (el) el.addEventListener('click', handler);
    }
  }

  function renderStatusAndActions() {
    const s = gameState;
    const me = s.me;

    // Structured compact Gothic Night/Council summary card (respects roleHidden privacy toggle!)
    const stripEl = $('compact-status-strip');
    const summaryBadges = [];
    let stripHeading = '';

    if (s.lastMorningSummary && s.phase === 'day') {
      stripHeading = '☀️ Dün Gece Özeti';
      const m = s.lastMorningSummary;
      if (m.deaths.length === 0) {
        summaryBadges.push('<span class="ns-chip ns-chip-safe">✨ Gece kimse ölmedi</span>');
      } else {
        m.deaths.forEach((d) => {
          let rolePart = '';
          if (d.roleName) {
            const bm = roleBadgeMeta(d.roleName, d.roleTeam, d.roleUnknown);
            rolePart = `<span class="ns-role ${bm.cls}">${escapeHtml(d.roleName)}</span>`;
          }
          summaryBadges.push(
            `<span class="ns-chip ns-chip-death">💀 <strong>${escapeHtml(d.name)}</strong>${rolePart}</span>`
          );
        });
      }
    } else if (s.lastDaySummary && s.phase === 'night') {
      stripHeading = '⚖️ Son Konsey';
      const d = s.lastDaySummary;
      if (d.lynched) {
        summaryBadges.push(`<span class="ns-chip ns-chip-death">🪢 Asılan: <strong>${escapeHtml(d.lynched.name)}</strong></span>`);
      } else {
        summaryBadges.push('<span class="ns-chip ns-chip-neutral">⚖️ Kimse asılmadı</span>');
      }
    }

    const privateNoteHtml =
      me?.lastPrivateResult && s.phase === 'day'
        ? roleHidden
          ? '<div class="ns-private is-masked"><span class="ns-private-ico">🔒</span><span>Kişisel gece sonucun gizli (görmek için göz simgesine dokun)</span></div>'
          : `<div class="ns-private"><span class="ns-private-ico">🔎</span><span>${escapeHtml(me.lastPrivateResult)}</span></div>`
        : '';

    if (summaryBadges.length > 0 || privateNoteHtml) {
      stripEl.innerHTML = `
        <div class="ns-top">
          <span class="ns-label">${stripHeading || '📜 Özet'}</span>
          <button type="button" class="ns-log-link" data-open-log>Günlük ›</button>
        </div>
        ${summaryBadges.length ? `<div class="ns-chips">${summaryBadges.join('')}</div>` : ''}
        ${privateNoteHtml}
      `;
      const logBtn = stripEl.querySelector('[data-open-log]');
      if (logBtn) {
        logBtn.addEventListener('click', () => openDrawer('log'));
      }
      stripEl.classList.remove('hidden');
    } else {
      stripEl.innerHTML = '';
      stripEl.classList.add('hidden');
    }

    const deskBar = $('action-bar-desktop');
    const mobBar = $('action-bar-mobile');
    const mobDock = $('mobile-action-dock');
    const mobHint = $('mobile-dock-hint');

    deskBar.innerHTML = '';
    mobBar.innerHTML = '';
    mobDock.classList.add('hidden');

    if (s.phase === 'ended') {
      $('village-heading').textContent = 'Gerçek Roller';
      return;
    }

    if (!me?.alive) {
      $('village-heading').textContent = 'Köy (İzleyici 💀)';
      return;
    }

    let actionConfig = null;
    let hintText = '';

    if (s.phase === 'night') {
      const promptHeading =
        me.actionType === 'bomb_or_detonate'
          ? 'Bomba yerleştir veya patlat'
          : me.roleId === 'ispiyoncu' && (me.spyUsesLeft ?? 0) <= 0
            ? 'Rol öğrenme hakkın bitti'
            : me.actionLabel || 'Bir oyuncu seç';
      $('village-heading').textContent = `🌙 ${promptHeading}`;
      const submitted = me.currentNightAction;

      if (me.actionType === 'shield_or_skip') {
        hintText = submitted
          ? `Kilitlendi: ${submitted.type === 'shield' ? 'Kalkan' : 'Pas'}`
          : '';
        actionConfig = {
          html: `
            <button data-act="shield" class="btn btn-primary btn-sm" type="button" ${me.shieldsLeft <= 0 ? 'disabled' : ''}>🛡️ Kalkan (${me.shieldsLeft})</button>
            <button data-act="skip" class="btn btn-secondary btn-sm" type="button">Pas</button>
          `,
          bindings: {
            '[data-act="shield"]': () => send({ type: 'night_action', action: { type: 'shield' } }),
            '[data-act="skip"]': () => send({ type: 'night_action', action: { type: 'skip' } })
          }
        };
      } else if (me.actionType === 'bomb_or_detonate') {
        const aliveBombedCount = (me.plantedBombs || []).filter((id) => s.players.find((p) => p.id === id && p.alive)).length;
        hintText = submitted
          ? `Kilitlendi: ${submitted.type === 'detonate' ? 'PATLAT' : s.players.find((p) => p.id === submitted.targetId)?.name || 'Bomba'}`
          : '';
        actionConfig = {
          html: `
            <button data-act="bomb" class="btn btn-primary btn-sm" type="button" ${!selectedTargetId ? 'disabled' : ''}>💣 Bomba</button>
            <button data-act="detonate" class="btn btn-warning btn-sm" type="button" ${aliveBombedCount <= 0 ? 'disabled' : ''}>💥 Patlat (${aliveBombedCount})</button>
            <button data-act="skip" class="btn btn-ghost btn-sm" type="button">Pas</button>
          `,
          bindings: {
            '[data-act="bomb"]': () => {
              if (selectedTargetId) send({ type: 'night_action', action: { type: 'bomb', targetId: selectedTargetId } });
            },
            '[data-act="detonate"]': () => send({ type: 'night_action', action: { type: 'detonate' } }),
            '[data-act="skip"]': () => send({ type: 'night_action', action: { type: 'skip' } })
          }
        };
      } else if (me.actionType === 'bad_dual') {
        const chosenName = submitted?.targetId
          ? s.players.find((p) => p.id === submitted.targetId)?.name
          : null;
        const canKillTarget = Boolean(selectedTargetId && selectedTargetId !== me.id);
        const blockedCooldown =
          (me.roleId === 'kotu_buyucu' && me.lastProtectedTargetId && selectedTargetId === me.lastProtectedTargetId) ||
          (me.roleId === 'kotu_polis' && me.lastBlockedTargetId && selectedTargetId === me.lastBlockedTargetId);
        const spyExhausted = me.roleId === 'kotu_ispiyoncu' && (me.spyUsesLeft ?? 0) <= 0;
        const canAbilityTarget = Boolean(
          selectedTargetId &&
          (me.allowSelfAbility || selectedTargetId !== me.id) &&
          !blockedCooldown &&
          !spyExhausted
        );
        const abLabel =
          me.roleId === 'kotu_ispiyoncu'
            ? `${me.abilityLabel || 'Yetenek'} (${me.spyUsesLeft ?? 0})`
            : (me.abilityLabel || 'Yetenek');
        hintText = submitted
          ? submitted.type === 'skip'
            ? 'Kilitlendi: Pas geçtin'
            : `Kilitlendi: ${chosenName} (${submitted.type === 'ability' ? (me.abilityLabel || 'Yetenek') : '🩸 Öldür'})`
          : blockedCooldown
            ? 'Dün yetenek kullandın — öldürebilir veya başka hedef seçebilirsin'
            : s.settings.singleBadKill
              ? 'Tekli Saldırı: Kötüler çoğunluk oyuyla 1 kişi öldürür'
              : '';
        actionConfig = {
          html: `
            <button data-act="kill" class="btn btn-primary btn-sm" type="button" ${!canKillTarget ? 'disabled' : ''}>🩸 Öldür</button>
            <button data-act="ability" class="btn btn-secondary btn-sm" type="button" ${!canAbilityTarget ? 'disabled' : ''}>${escapeHtml(abLabel)}</button>
            <button data-act="skip" class="btn btn-ghost btn-sm" type="button">Pas</button>
          `,
          bindings: {
            '[data-act="kill"]': () => {
              if (canKillTarget) send({ type: 'night_action', action: { type: 'kill', targetId: selectedTargetId } });
            },
            '[data-act="ability"]': () => {
              if (canAbilityTarget) send({ type: 'night_action', action: { type: 'ability', targetId: selectedTargetId } });
            },
            '[data-act="skip"]': () => send({ type: 'night_action', action: { type: 'skip' } })
          }
        };
      } else if (me.roleId === 'ispiyoncu' && (me.spyUsesLeft ?? 0) <= 0) {
        hintText = submitted ? 'Kilitlendi: Pas geçtin' : '';
        actionConfig = {
          html: `<button data-act="skip" class="btn btn-secondary btn-sm" type="button">Pas (Hakkın bitti)</button>`,
          bindings: {
            '[data-act="skip"]': () => send({ type: 'night_action', action: { type: 'skip' } })
          }
        };
      } else {
        const chosenName = submitted?.targetId
          ? s.players.find((p) => p.id === submitted.targetId)?.name
          : null;
        hintText = submitted
          ? submitted.type === 'skip'
            ? 'Kilitlendi: Pas geçtin'
            : `Kilitlendi: ${chosenName}`
          : s.settings.singleBadKill && me.roleTeam === 'bad'
            ? 'Tekli Saldırı: Kötüler çoğunluk oyuyla 1 kişi öldürür'
            : '';

        actionConfig = {
          html: `
            <button data-act="confirm" class="btn btn-primary btn-sm" type="button" ${!selectedTargetId ? 'disabled' : ''}>Onayla</button>
            <button data-act="skip" class="btn btn-secondary btn-sm" type="button">Pas</button>
          `,
          bindings: {
            '[data-act="confirm"]': () => {
              if (selectedTargetId) send({ type: 'night_action', action: { type: 'target', targetId: selectedTargetId } });
            },
            '[data-act="skip"]': () => send({ type: 'night_action', action: { type: 'skip' } })
          }
        };
      }
    } else if (s.phase === 'mayor') {
      $('village-heading').textContent = '👑 Köyün Muhtarını Seçin';
      const myVote = me.currentVote;
      const votedName = myVote && myVote !== 'skip' ? s.players.find((p) => p.id === myVote)?.name : null;
      hintText = myVote
        ? myVote === 'skip'
          ? 'Oyun: Pas'
          : `Muhtar oyun: ${votedName}`
        : 'Oyunu konuşarak yönetecek kişiyi seçin (kendine oy verebilirsin)';

      const skipCount = s.players.filter((p) => p.alive && p.voteTarget === 'skip').length;
      const skipBadgeHtml = `<span class="btn-count-badge" aria-label="${skipCount} kişi pas geçti">${skipCount}</span>`;
      const voteProgressHtml = `<span class="action-progress-pill" title="Toplam kullanılan oy"><strong>${s.submittedCount}</strong><span class="pill-sep">/</span><span>${s.aliveCount}</span><small>oy</small></span>`;

      actionConfig = {
        html: `
          <button data-act="vote-mayor" class="btn btn-primary btn-sm" type="button" ${!selectedTargetId ? 'disabled' : ''}>Muhtar Seç</button>
          <button data-act="skip-mayor" class="btn btn-secondary btn-sm btn-with-badge" type="button"><span>Pas</span>${skipBadgeHtml}</button>
          ${voteProgressHtml}
        `,
        bindings: {
          '[data-act="vote-mayor"]': () => {
            if (selectedTargetId) send({ type: 'day_vote', targetId: selectedTargetId });
          },
          '[data-act="skip-mayor"]': () => send({ type: 'day_vote', targetId: 'skip' })
        }
      };
    } else if (s.phase === 'day') {
      const secretVotes = s.settings.showVotesPublicly === false;
      $('village-heading').textContent = secretVotes ? '⚖️ Gizli Oylama — Kimi Asalım?' : '⚖️ Kimi Asalım?';
      const myVote = me.currentVote;
      const votedName = myVote && myVote !== 'skip' ? s.players.find((p) => p.id === myVote)?.name : null;
      hintText = myVote
        ? myVote === 'skip'
          ? 'Oyun: Pas (Kimseyi asma)'
          : `Oyun: ${votedName}`
        : '';

      const skipCount = secretVotes
        ? 0
        : s.players.filter((p) => p.alive && p.voteTarget === 'skip').length;
      const skipBadgeHtml = secretVotes
        ? ''
        : `<span class="btn-count-badge" aria-label="${skipCount} kişi pas geçti">${skipCount}</span>`;
      const voteProgressHtml = `<span class="action-progress-pill" title="Toplam kullanılan oy"><strong>${s.submittedCount}</strong><span class="pill-sep">/</span><span>${s.aliveCount}</span><small>oy</small></span>`;

      actionConfig = {
        html: `
          <button data-act="vote" class="btn btn-primary btn-sm" type="button" ${!selectedTargetId ? 'disabled' : ''}>Oy Ver</button>
          <button data-act="skip-vote" class="btn btn-secondary btn-sm btn-with-badge" type="button"><span>Pas</span>${skipBadgeHtml}</button>
          ${voteProgressHtml}
        `,
        bindings: {
          '[data-act="vote"]': () => {
            if (selectedTargetId) send({ type: 'day_vote', targetId: selectedTargetId });
          },
          '[data-act="skip-vote"]': () => send({ type: 'day_vote', targetId: 'skip' })
        }
      };
    }

    if (actionConfig) {
      if (s.phase === 'night') {
        actionConfig.html += `<span class="action-progress-pill is-night" title="Aksiyon tamamlayan oyuncu"><strong>${s.submittedCount}</strong><span class="pill-sep">/</span><span>${s.aliveCount}</span></span>`;
      }
      renderActionButtonsInto(deskBar, actionConfig);
      renderActionButtonsInto(mobBar, actionConfig);
      mobHint.textContent = hintText;
      mobHint.classList.toggle('hidden', !hintText);
      mobDock.classList.remove('hidden');
    }
  }

  function renderVillageGrid(phaseChanged = false) {
    const s = gameState;
    const me = s.me;

    const showVotesPublicly = s.settings.showVotesPublicly !== false;
    const voteCounts = new Map();
    if ((s.phase === 'day' && showVotesPublicly) || s.phase === 'mayor') {
      for (const p of s.players) {
        if (p.alive && p.voteTarget && p.voteTarget !== 'skip') {
          voteCounts.set(p.voteTarget, (voteCounts.get(p.voteTarget) || 0) + 1);
        }
      }
    }

    const morningDeathMap = new Map();
    if ((s.phase === 'day' || s.phase === 'ended') && s.lastMorningSummary?.round === s.round) {
      for (const d of s.lastMorningSummary.deaths || []) morningDeathMap.set(d.id, d);
    }

    const isSpyEmpty = me?.roleId === 'ispiyoncu' && (me.spyUsesLeft ?? 0) <= 0;
    const canSelectNight =
      s.phase === 'night' &&
      me?.alive &&
      me.actionType !== 'shield_or_skip' &&
      !isSpyEmpty;
    const allowSelfNight = me?.actionType === 'target_any' || (me?.actionType === 'bad_dual' && me?.allowSelfAbility);
    const canSelectDay = s.phase === 'day' && me?.alive;
    const canSelectMayor = s.phase === 'mayor' && me?.alive;

    const myNightAct = s.phase === 'night' ? me?.currentNightAction : null;

    const html = s.players
      .map((p) => {
        const isSelf = p.id === me?.id;
        const blockedSameProtect = s.phase === 'night' && me?.roleId === 'buyucu' && me.lastProtectedTargetId === p.id;
        const blockedSamePolice = s.phase === 'night' && me?.roleId === 'polis' && me.lastBlockedTargetId === p.id;
        const selectable =
          p.alive &&
          ((canSelectNight && (allowSelfNight || !isSelf) && !blockedSameProtect && !blockedSamePolice) ||
            (canSelectDay && !isSelf) ||
            canSelectMayor);

        const isSelected =
          selectedTargetId === p.id ||
          (myNightAct?.targetId === p.id) ||
          ((s.phase === 'day' || s.phase === 'mayor') && me?.currentVote === p.id);

        // Compute role-matched card FX class and badge
        const fxClasses = [];
        let fxBadgeHtml = '';

        if (s.phase === 'night' && myNightAct && me?.roleId) {
          const targetedByMe =
            myNightAct.targetId === p.id ||
            (myNightAct.type === 'shield' && isSelf);
          if (targetedByMe) {
            const fxBase = s.roleDefs?.[me.roleId]?.baseRole || roleArtId(me.roleId);
            const fxClass = myNightAct.type === 'kill' ? 'fx-vampir' : `fx-${fxBase}`;
            const fxLabel =
              myNightAct.type === 'kill'
                ? '🩸 Öldür'
                : myNightAct.type === 'ability' && me.abilityLabel
                  ? me.abilityLabel
                  : ROLE_FX_LABEL[me.roleId] || '✓ Seçildi';
            fxClasses.push(fxClass);
            fxBadgeHtml = `<span class="card-fx-badge">${escapeHtml(fxLabel)}</span>`;
          }
        }

        if (!fxBadgeHtml && me?.roleId === 'bombaci' && (me.plantedBombs || []).includes(p.id) && p.alive) {
          fxClasses.push('fx-bombed');
          fxBadgeHtml = `<span class="card-fx-badge">💣 Bombalı</span>`;
        }

        if (morningDeathMap.has(p.id) && phaseChanged) {
          fxClasses.push('fx-newly-dead');
        }

        const votes = voteCounts.get(p.id) || 0;
        const roleDef = p.revealedRole ? s.roleDefs[p.revealedRole] : null;
        const disguiseDef = p.revealedDisplayRole ? s.roleDefs[p.revealedDisplayRole] : null;
        const initials = escapeHtml(p.name.slice(0, 2).toUpperCase());

        const tags = [];
        if (isSelf) tags.push('<span class="tag">Sen</span>');
        if (p.isMayor) tags.push('<span class="tag tag-mayor">👑 Muhtar</span>');
        if (p.isBot) tags.push('<span class="tag tag-bot">Bot</span>');
        if (!p.alive) {
          const bombed = morningDeathMap.get(p.id)?.bombed;
          tags.push(`<span class="tag tag-offline">${bombed ? 'Patladı 💥' : 'Ölü 💀'}</span>`);
        }
        if (roleDef) {
          tags.push(`<span class="team-pill ${roleDef.team}">${escapeHtml(roleDef.name)}</span>`);
        } else if (p.revealedRoleUnknown) {
          tags.push('<span class="tag tag-unknown">Bilinmiyor</span>');
        }
        if (s.phase === 'night' && p.alive && me?.lastProtectedTargetId === p.id) {
          tags.push('<span class="tag tag-cooldown">⏳ Dün korundu</span>');
        }
        if (s.phase === 'night' && p.alive && me?.lastBlockedTargetId === p.id) {
          tags.push('<span class="tag tag-cooldown">⏳ Dün engellendi</span>');
        }
        if (s.phase === 'night' && me?.roleTeam === 'bad') {
          // Show fellow Bad-team players currently eyeing OR locked onto THIS target card!
          const lookingVamps = s.players.filter(
            (x) => x.id !== me.id && x.alive && !x.vampTargetId && x.vampPreviewTargetId === p.id
          );
          const lockedVamps = s.players.filter(
            (x) => x.id !== me.id && x.alive && x.vampTargetId === p.id
          );
          if (s.settings.singleBadKill) {
            const totalKillVotes = s.players.filter((x) => {
              if (!x.alive) return false;
              const isSelfX = x.id === me.id;
              const actType = isSelfX ? myNightAct?.type : x.vampActionType;
              const actTarget = isSelfX ? myNightAct?.targetId : x.vampTargetId;
              return actTarget === p.id && (actType === 'kill' || (actType === 'target' && (isSelfX ? me.roleId === 'vampir' : x.revealedRole === 'vampir')));
            }).length;
            if (totalKillVotes > 0) {
              tags.push(`<span class="tag tag-vamp-lock">🤝 Ortak Oy: ${totalKillVotes}</span>`);
            }
          }
          lockedVamps.forEach((lv) => {
            const actWord = lv.vampActionType === 'ability' ? 'Yetenek' : 'Öldür';
            tags.push(`<span class="tag tag-vamp-lock">🔒 ${escapeHtml(lv.name)}: ${actWord}</span>`);
          });
          lookingVamps.forEach((lp) => {
            tags.push(`<span class="tag tag-vamp-preview">👀 ${escapeHtml(lp.name)}</span>`);
          });
          if (lockedVamps.length > 0 && !fxClasses.length) {
            fxClasses.push('fx-vamp-teammate-lock');
          } else if (lookingVamps.length > 0 && !fxClasses.length) {
            fxClasses.push('fx-vamp-teammate-preview');
          }
        }

        const deliLine =
          p.revealedIsDeli && disguiseDef
            ? `<div class="deli-reveal">Kendini ${escapeHtml(disguiseDef.name)} sanıyordu!</div>`
            : '';

        const votedForLabel =
          s.phase === 'day' && p.alive && p.voteTarget
            ? `<div class="tiny-hint">Oy: ${p.voteTarget === 'skip' ? 'Pas' : escapeHtml(s.players.find((x) => x.id === p.voteTarget)?.name || '')}</div>`
            : s.phase === 'day' && p.alive && !showVotesPublicly && p.hasVotedDay
              ? '<div class="tiny-hint">✓ Oy verdi</div>'
              : '';

        const photoUrl = playerAvatarUrl(p);
        const fallbackText = !p.alive ? '💀' : initials;
        const avatarHtml =
          s.phase === 'ended' && roleDef
            ? `<div class="house-role-frame ${roleDef.team}"><img class="house-role-thumb" src="/assets/roles/${roleDef.artId || roleDef.id}.png?v=3" alt="${escapeHtml(roleDef.name)}" onerror="this.parentElement.outerHTML='<div class=house-avatar style=background:${p.color}>${fallbackText}</div>'" /></div>`
            : photoUrl
              ? `<div class="house-avatar has-photo ${!p.alive ? 'is-dead-photo' : ''}" style="background:${p.color}"><img class="avatar-photo-img" src="${photoUrl}" alt="${escapeHtml(p.name)}" onerror="this.parentElement.innerHTML='${fallbackText}'" />${!p.alive ? '<span class="dead-avatar-skull" aria-hidden="true">💀</span>' : ''}</div>`
              : `<div class="house-avatar" style="background:${p.color}">${fallbackText}</div>`;

        return `
          <div class="house-card ${selectable ? 'selectable' : ''} ${isSelected ? 'selected' : ''} ${!p.alive ? 'is-dead' : ''} ${isSelf ? 'is-self' : ''} ${fxClasses.join(' ')}" data-player-id="${p.id}" data-selectable="${selectable ? '1' : '0'}">
            ${p.hasSubmittedNight || (s.phase === 'day' && p.hasVotedDay) ? '<span class="ready-dot" title="Seçimini yaptı"></span>' : ''}
            ${votes > 0 ? `<span class="vote-badge" title="${votes} oy">${votes}</span>` : ''}
            ${avatarHtml}
            <div class="house-name">${escapeHtml(p.name)}</div>
            <div class="house-meta">${tags.join('')}</div>
            ${fxBadgeHtml}
            ${deliLine}
            ${votedForLabel}
          </div>`;
      })
      .join('');

    const grid = $('village-grid');
    grid.innerHTML = html;

    grid.querySelectorAll('.house-card[data-selectable="1"]').forEach((card) => {
      card.addEventListener('click', () => {
        selectedTargetId = card.dataset.playerId;
        if (gameState?.phase === 'night' && gameState?.me?.roleTeam === 'bad' && gameState?.me?.alive) {
          send({ type: 'night_preview', targetId: selectedTargetId });
        }
        renderStatusAndActions();
        renderVillageGrid(false);
      });
    });
  }

  function renderSidebar() {
    const s = gameState;
    const me = s.me;

    const isVampNight = s.phase === 'night' && me?.alive && me?.roleTeam === 'bad';
    const chatLocked = s.phase === 'night' && me?.alive && !isVampNight;
    const chatBtn = $('btn-open-drawer-chat');
    chatBtn.classList.toggle('vamp-pulse', Boolean(isVampNight));
    $('drawer-chat-label').textContent = isVampNight ? '🦇' : '💬';

    const chatLen = (s.chat || []).length;
    if (drawerOpen && activeSideTab === 'chat') {
      lastSeenChatCount = chatLen;
      $('chat-unread-dot').classList.add('hidden');
    } else if (chatLen > lastSeenChatCount) {
      $('chat-unread-dot').classList.remove('hidden');
    }
    $('input-game-chat').disabled = Boolean(chatLocked);
    $('btn-send-game-chat').disabled = Boolean(chatLocked);
    $('input-game-chat').placeholder = isVampNight
      ? 'Diğer vampirlere fısılda...'
      : 'Mesaj yaz...';

    if (isVampNight) {
      $('chat-status-hint').textContent = '🦇 Vampir Fısıltısı — sadece Vampirler görebilir.';
    } else if (chatLocked) {
      $('chat-status-hint').textContent = '🌙 Gece boyunca köy sessiz — sohbet sabah açılır.';
    } else if (!me?.alive && s.phase !== 'ended') {
      $('chat-status-hint').textContent = '👻 Hayalet Sohbeti — sadece ölen oyuncular görür.';
    } else {
      $('chat-status-hint').textContent = '💬 Köy Sohbeti — yüz yüze veya uzaktan konuşmak için.';
    }

    renderChatInto($('game-chat-messages'), s.chat);

    const notes = me?.privateNotes || [];
    $('private-notes-list').innerHTML = notes.length
      ? notes
          .slice()
          .reverse()
          .map((n) => `<li class="log-item"><strong>${n.round}. Gece:</strong> ${escapeHtml(n.text)}</li>`)
          .join('')
      : '<li class="log-item">Henüz kişisel gece notun yok.</li>';

    const logs = s.publicLog || [];
    $('public-log-list').innerHTML = logs.length
      ? logs
          .slice()
          .reverse()
          .map((l) => `<li class="log-item">${escapeHtml(l.text)}</li>`)
          .join('')
      : '<li class="log-item">Oyun günlüğü boş.</li>';
  }

  function renderChatInto(container, messages) {
    const wasAtBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 40;
    container.innerHTML = (messages || [])
      .map(
        (m) => `
        <div class="chat-msg ${m.deadOnly ? 'dead-only' : ''} ${m.vampOnly ? 'vamp-only' : ''}">
          <span class="chat-sender" style="color:${m.senderColor || '#f8fafc'}">${m.vampOnly ? '🦇 ' : m.deadOnly ? '👻 ' : ''}${escapeHtml(m.senderName)}:</span>
          <span>${escapeHtml(m.text)}</span>
        </div>`
      )
      .join('');
    if (wasAtBottom) container.scrollTop = container.scrollHeight;
  }

  // Live countdown timer loop (holds full duration while synced reveal overlays play!)
  // Plays synchronized public tick-tock in final 10s + time's up bell at 00:00 (both Night & Day!)
  let lastTimerCueKey = null;
  setInterval(() => {
    const timerEl = $('timer-text');
    if (!gameState || !gameState.phaseEndsAt) {
      timerEl.textContent = '--:--';
      timerEl.classList.remove('timer-urgent');
      $('timer-fill').style.width = '0%';
      lastTimerCueKey = null;
      return;
    }
    const nowServer = Date.now() + clockOffsetMs;
    const totalSec = gameState.phase === 'night' ? gameState.settings.nightDuration : gameState.settings.dayDuration;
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
    const imgEl = $('landing-avatar-img');
    const initEl = $('landing-avatar-initials');
    const ctaEl = $('btn-landing-photo-cta');
    const nameVal = ($('input-name')?.value || '').trim();
    if (initEl) initEl.textContent = nameVal ? nameVal.slice(0, 2).toUpperCase() : '?';
    if (savedAvatarData) {
      if (imgEl) {
        imgEl.src = savedAvatarData;
        imgEl.classList.remove('hidden');
      }
      initEl?.classList.add('hidden');
      if (ctaEl) ctaEl.textContent = '📷 Fotoğrafı Değiştir';
    } else {
      if (imgEl) {
        imgEl.removeAttribute('src');
        imgEl.classList.add('hidden');
      }
      initEl?.classList.remove('hidden');
      if (ctaEl) ctaEl.textContent = '📷 Fotoğraf Ekle / Çek';
    }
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

    $('btn-landing-avatar')?.addEventListener('click', openPhotoSourceModal);
    $('btn-landing-photo-cta')?.addEventListener('click', openPhotoSourceModal);
    $('input-name')?.addEventListener('input', syncLandingAvatarUi);
    syncLandingAvatarUi();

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

  // Render.com Free plan uyku önleme (oyun/lobi açıkken her 4dk /health pingi)
  function sendKeepAlivePing() {
    try {
      fetch('/health', { method: 'GET', cache: 'no-store' }).catch(() => {});
    } catch (_) {}
  }
  setInterval(() => {
    if (gameState || session.roomCode) sendKeepAlivePing();
  }, 4 * 60 * 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && (gameState || session.roomCode)) {
      sendKeepAlivePing();
    }
  });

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

  const saved = loadSession();

  if (saved && (!urlRoom || saved.roomCode === urlRoom)) {
    session = saved;
    connectSocket(() => {
      send({ type: 'join_room', roomCode: session.roomCode, token: session.token });
    });
  } else if (urlRoom) {
    setEntryMode('join');
    $('input-room-code').value = urlRoom;
  }
})();
