'use strict';

const crypto = require('crypto');

// 17 Roles: 7 Good + 5 Bad (Vampir + Feign-style Corrupted variants) + 5 Neutral
const ROLE_DEFS = {
  // GOOD (İyi / Masum)
  deli: {
    id: 'deli',
    artId: 'deli',
    name: 'Deli',
    team: 'good',
    shortDesc: 'Kendini başka bir iyi rol sanır ama yeteneği işlemez ve yanlış/rastgele bilgi alır.',
    actionType: 'none',
    canDisguiseAs: false
  },
  polis: {
    id: 'polis',
    artId: 'polis',
    name: 'Polis',
    team: 'good',
    shortDesc: 'Gece seçtiği oyuncunun yeteneğini engeller. Üst üste aynı kişiyi engelleyemez; Seri Katil\'i durduramaz.',
    actionType: 'target_other',
    actionLabel: 'Kimi engelleyeceksin?',
    canDisguiseAs: true
  },
  gozcu: {
    id: 'gozcu',
    artId: 'gozcu',
    name: 'Gözcü',
    team: 'good',
    shortDesc: 'Gece seçtiği oyuncunun evini izler ve o eve kimlerin uğradığını görür.',
    actionType: 'target_other',
    actionLabel: 'Kimin evini izleyeceksin?',
    canDisguiseAs: true
  },
  buyucu: {
    id: 'buyucu',
    artId: 'buyucu',
    name: 'Büyücü',
    team: 'good',
    shortDesc: 'Seçtiği oyuncuyu gece koruma kalkanına alır (+1). Kendisi dahil üst üste aynı kişiyi koruyamaz; Polis onu engelleyemez.',
    actionType: 'target_any',
    actionLabel: 'Kimi koruyacaksın?',
    canDisguiseAs: true
  },
  avci: {
    id: 'avci',
    artId: 'avci',
    name: 'Avcı',
    team: 'good',
    shortDesc: 'Gece bir oyuncuyu sorgular; hedef Kötü (Vampir/Hain) veya Soytarı ise Pozitif, değilse Negatif alır.',
    actionType: 'target_other',
    actionLabel: 'Kimi sorgulayacaksın?',
    canDisguiseAs: true
  },
  doktor: {
    id: 'doktor',
    artId: 'doktor',
    name: 'Doktor',
    team: 'good',
    shortDesc: 'Gece seçtiği başka bir oyuncuyu saldırıya uğrarsa kurtarıp hayata döndürür (kendini koruyamaz, bombayı önleyemez).',
    actionType: 'target_other',
    actionLabel: 'Kimi kurtaracaksın?',
    canDisguiseAs: true
  },
  ispiyoncu: {
    id: 'ispiyoncu',
    artId: 'ispiyoncu',
    name: 'İspiyoncu',
    team: 'good',
    shortDesc: 'Tüm oyun boyunca yalnızca 1 kez gece seçtiği bir oyuncunun rolünü gizlice öğrenir (istediği gece pas geçebilir).',
    actionType: 'optional_target_other',
    actionLabel: 'Kimin rolünü öğreneceksin? (Oyun başına 1 hak)',
    canDisguiseAs: true
  },

  // BAD (Kötü — Vampir / Hain Takımı; hepsi birbirini görür, gece fısıldaşır, bağımsız saldırabilir)
  vampir: {
    id: 'vampir',
    artId: 'vampir',
    name: 'Vampir',
    team: 'bad',
    shortDesc: 'Kötü takımın saf avcısı. Her gece bağımsız olarak bir hedef seçip saldırır.',
    actionType: 'target_other',
    actionLabel: 'Bu gece kimi avlayacaksın?',
    canDisguiseAs: false
  },
  kotu_polis: {
    id: 'kotu_polis',
    artId: 'kotu_polis',
    baseRole: 'polis',
    name: 'Kötü Polis',
    team: 'bad',
    shortDesc: 'Kötü takım üyesi. Gece ister birini öldürür, ister hedefi engeller (üst üste aynı kişiyi engelleyemez).',
    actionType: 'bad_dual',
    abilityLabel: '⛓️ Engelle',
    allowSelfAbility: false,
    actionLabel: 'Hedef seç: Öldür veya Engelle',
    canDisguiseAs: false
  },
  kotu_gozcu: {
    id: 'kotu_gozcu',
    artId: 'kotu_gozcu',
    baseRole: 'gozcu',
    name: 'Kötü Gözcü',
    team: 'bad',
    shortDesc: 'Kötü takım üyesi. Gece ister birini öldürür, ister bir evi izleyip gelenleri görür.',
    actionType: 'bad_dual',
    abilityLabel: '👁️ İzle',
    allowSelfAbility: false,
    actionLabel: 'Hedef seç: Öldür veya İzle',
    canDisguiseAs: false
  },
  kotu_buyucu: {
    id: 'kotu_buyucu',
    artId: 'kotu_buyucu',
    baseRole: 'buyucu',
    name: 'Kötü Büyücü',
    team: 'bad',
    shortDesc: 'Kötü takım üyesi. Gece ister öldürür, ister koruma verir (kendisi dahil üst üste aynı kişiyi koruyamaz).',
    actionType: 'bad_dual',
    abilityLabel: '✦ Koru',
    allowSelfAbility: true,
    actionLabel: 'Hedef seç: Öldür veya Koru',
    canDisguiseAs: false
  },
  kotu_ispiyoncu: {
    id: 'kotu_ispiyoncu',
    artId: 'kotu_ispiyoncu',
    baseRole: 'ispiyoncu',
    name: 'Kötü İspiyoncu',
    team: 'bad',
    shortDesc: 'Kötü takım üyesi. Gece ister öldürür, ister oyun boyunca yalnızca 1 kez birinin rolünü öğrenir.',
    actionType: 'bad_dual',
    abilityLabel: '📜 Rol Öğren',
    allowSelfAbility: false,
    actionLabel: 'Hedef seç: Öldür veya Rol Öğren',
    canDisguiseAs: false
  },

  // NEUTRAL (Tarafsız)
  serikatil: {
    id: 'serikatil',
    artId: 'serikatil',
    name: 'Seri Katil',
    team: 'neutral',
    shortDesc: 'Her gece tek başına birini öldürür; kurbanının rolü gizli kalır (Bilinmiyor). Polis onu durduramaz.',
    actionType: 'target_other',
    actionLabel: 'Bu gece kimi öldüreceksin?',
    canDisguiseAs: false
  },
  survivor: {
    id: 'survivor',
    artId: 'survivor',
    name: 'Survivor',
    team: 'neutral',
    shortDesc: 'Sınırlı kalkan hakkıyla kendini korur. Oyun sonuna kadar hayatta kalırsa kazananla birlikte kazanır.',
    actionType: 'shield_or_skip',
    actionLabel: 'Bu gece kalkanını kullanacak mısın?',
    canDisguiseAs: false
  },
  hirsiz: {
    id: 'hirsiz',
    artId: 'hirsiz',
    name: 'Hırsız',
    team: 'neutral',
    shortDesc: 'İstediği gece birini öldürüp rolünü çalar (Deli hariç); kurbanının rolü gizli kalır (Bilinmiyor).',
    actionType: 'optional_target_other',
    actionLabel: 'Kimin rolünü çalacaksın? (İstersen pas geç)',
    canDisguiseAs: false
  },
  bombaci: {
    id: 'bombaci',
    artId: 'bombaci',
    name: 'Bombacı',
    team: 'neutral',
    shortDesc: 'Evlere dinamit yerleştirir veya istediği gece tüm bombaları patlatarak herkesi yok eder.',
    actionType: 'bomb_or_detonate',
    actionLabel: 'Bomba mı yerleştireceksin, yoksa patlatacak mısın?',
    canDisguiseAs: false
  },
  soytari: {
    id: 'soytari',
    artId: 'soytari',
    name: 'Soytarı',
    team: 'neutral',
    shortDesc: 'Amacı gündüz oylamasında kendini köye astırmaktır; asılırsa anında kazanır! Avcı sorgusunda Kötü görünür.',
    actionType: 'none',
    actionLabel: 'Gece hamlen yok — gündüzü bekle',
    canDisguiseAs: false
  }
};

// 4 Simultaneous Resolution Phases
const NIGHT_PHASES = [
  '1. Engellemeler (Polis / Kötü Polis — eşzamanlı; Seri Katil ve koruma yapan Büyücü/Survivor etkilenmez)',
  '2. Korumalar (Survivor, Büyücü / Kötü Büyücü — eşzamanlı)',
  '3. Saldırılar & Çalma (Seri Katil, Vampir / Kötüler, Hırsız, Bombacı — bağımsız ve eşzamanlı)',
  '4. Kurtarma & Bilgi (Doktor, Avcı, Gözcü / Kötü Gözcü, İspiyoncu / Kötü İspiyoncu)'
];

const GOOD_ROLE_IDS = Object.values(ROLE_DEFS).filter((r) => r.team === 'good').map((r) => r.id);
const BAD_ROLE_IDS = Object.values(ROLE_DEFS).filter((r) => r.team === 'bad').map((r) => r.id);
const NEUTRAL_ROLE_IDS = Object.values(ROLE_DEFS).filter((r) => r.team === 'neutral').map((r) => r.id);
const DISGUISE_CANDIDATES = Object.values(ROLE_DEFS).filter((r) => r.canDisguiseAs).map((r) => r.id);
const SINGLETON_PREFERRED_ROLES = new Set([
  'deli',
  'ispiyoncu',
  'kotu_ispiyoncu',
  'soytari',
  'bombaci',
  'hirsiz',
  'serikatil'
]);

const AVATAR_COLORS = [
  '#dc2626', '#ea580c', '#d97706', '#16a34a', '#0d9488',
  '#2563eb', '#7c3aed', '#c026d3', '#e11d48', '#4f46e5',
  '#0891b2', '#65a30d'
];

const BOT_NAMES = [
  'Mine', 'Emre', 'Zeynep', 'Kerem', 'Elif', 'Mert', 'Derya', 'Ozan',
  'Selin', 'Barış', 'Ece', 'Can', 'Aslı', 'Burak', 'Deniz', 'Yağmur',
  'Eren', 'Defne', 'Arda', 'Ceren', 'Yiğit', 'Buse', 'Umut', 'Duru'
];

const TIMING = {
  CARD_SWAP_MS: 320,
  STAGE_EXIT_MS: 400,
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

function revealTransitionOverhead(cardCount) {
  if (cardCount <= 0) return 0;
  return Math.max(0, cardCount - 1) * TIMING.CARD_SWAP_MS + TIMING.STAGE_EXIT_MS;
}

function randInt(max) {
  return crypto.randomInt(0, max);
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function weightedPickIndex(items, weightFn) {
  if (items.length <= 1) return 0;
  const weights = items.map((item, idx) => Math.max(0, Number(weightFn(item, idx)) || 0));
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return randInt(items.length);
  const roll = (crypto.randomInt(0, 0x100000000) / 0x100000000) * total;
  let acc = 0;
  for (let i = 0; i < weights.length; i++) {
    acc += weights[i];
    if (roll < acc) return i;
  }
  return weights.length - 1;
}

function trailingStreak(history, value) {
  let count = 0;
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i] === value) count += 1;
    else break;
  }
  return count;
}

function shuffle(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function isBadRole(roleId) {
  return ROLE_DEFS[roleId]?.team === 'bad';
}

function defaultSettingsForCount(playerCount) {
  const n = Math.max(4, Math.min(16, playerCount || 5));
  const fixedRoles = {};
  for (const id of Object.keys(ROLE_DEFS)) fixedRoles[id] = 0;

  // All fixed roles start at 0 (no forced Doktor/Deli) and every role in all 3 teams
  // (including İspiyoncu) starts enabled in the random pool.
  const randomBad = n >= 12 ? 3 : n >= 7 ? 2 : 1;
  const randomNeutral = n >= 13 ? 3 : n >= 9 ? 2 : n >= 6 ? 1 : 0;
  const randomGood = Math.max(0, n - randomBad - randomNeutral);

  return {
    nightDuration: 35,
    dayDuration: 90,
    cardBonusSec: 3,
    revealRoleOnDeath: true,
    showVotesPublicly: true,
    singleBadKill: false,
    survivorShields: 2,
    fixedRoles,
    randomCounts: {
      good: randomGood,
      bad: randomBad,
      neutral: randomNeutral
    },
    randomPool: {
      good: Object.values(ROLE_DEFS).filter((r) => r.team === 'good').map((r) => r.id),
      bad: Object.values(ROLE_DEFS).filter((r) => r.team === 'bad').map((r) => r.id),
      neutral: Object.values(ROLE_DEFS).filter((r) => r.team === 'neutral').map((r) => r.id)
    }
  };
}

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) code += chars[randInt(chars.length)];
  return code;
}

class VampirRoom {
  constructor(code, onBroadcast) {
    this.code = code;
    this.onBroadcast = onBroadcast;
    this.players = new Map();
    this.hostId = null;
    this.mayorId = null;
    this.phase = 'lobby'; // lobby | mayor | night | day | ended
    this.round = 0;
    this.phaseActiveAt = null;
    this.phaseEndsAt = null;
    this.revealDurationMs = 0;
    this.phaseTimer = null;
    this.settings = defaultSettingsForCount(5);

    this.nightActions = new Map(); // playerId -> { type, targetId }
    this.nightPreviews = new Map(); // badPlayerId -> targetId (live pre-lock hover/selection)
    this.votes = new Map();
    this.publicLog = [];
    this.chatMessages = [];
    this.lastMorningSummary = null;
    this._morningSpyActors = [];
    this.lastDaySummary = null;
    this.winner = null;
    this.gamesPlayed = 0;
    this.lastDeckRoleCounts = new Map();
    this.createdAt = Date.now();
    this.lastActivityAt = Date.now();
  }

  touch() {
    this.lastActivityAt = Date.now();
  }

  getPlayerList() {
    return Array.from(this.players.values());
  }

  getAlivePlayers() {
    return this.getPlayerList().filter((p) => p.alive);
  }

  addPlayer({ name, isBot = false }) {
    this.touch();
    const cleanName = String(name || '').trim().slice(0, 20);
    if (!cleanName) throw new Error('Geçerli bir oyuncu adı girmelisin.');
    if (this.phase !== 'lobby') throw new Error('Oyun başlamış, yeni oyuncu katılamaz.');
    if (this.players.size >= 16) throw new Error('Oda dolu (en fazla 16 oyuncu).');

    const exists = this.getPlayerList().some(
      (p) => p.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (exists) throw new Error('Bu isimde bir oyuncu zaten odada var.');

    const id = crypto.randomBytes(8).toString('hex');
    const token = crypto.randomBytes(16).toString('hex');
    const color = AVATAR_COLORS[this.players.size % AVATAR_COLORS.length];

    const player = {
      id,
      token,
      name: cleanName,
      color,
      isBot,
      connected: !isBot,
      ready: isBot,
      alive: true,
      role: null,
      displayRole: null,
      isDeli: false,
      shieldsLeft: 0,
      spyUsesLeft: 0,
      lastProtectedTargetId: null,
      lastBlockedTargetId: null,
      roleHiddenOnDeath: false,
      plantedBombs: new Set(),
      privateNotes: [],
      lastPrivateResult: null,
      lastPersonalEvent: null,
      gamesPlayedInRoom: 0,
      teamHistory: [],
      roleHistory: [],
      teamTotals: { good: 0, bad: 0, neutral: 0 },
      photo: null,
      photoVer: 0
    };

    this.players.set(id, player);
    if (!this.hostId && !isBot) {
      this.hostId = id;
      player.ready = true;
    }

    this._autoFitRoleTotal();
    return player;
  }

  addBot() {
    if (this.phase !== 'lobby') throw new Error('Sadece lobide bot eklenebilir.');
    // The pool exceeds the 16 seats. Also match Turkish dotted and dotless I.
    const key = (name) => name.normalize('NFC').toLocaleLowerCase('tr').replace(/ı/g, 'i');
    const used = new Set(this.getPlayerList().map((p) => key(p.name)));
    const chosen = BOT_NAMES.find((name) => !used.has(key(name)));
    return this.addPlayer({ name: chosen, isBot: true });
  }

  setAvatar(playerId, photoData) {
    const p = this.players.get(playerId);
    if (!p) throw new Error('Oyuncu bulunamadı.');
    if (p.isBot) throw new Error('Botlara fotoğraf eklenemez.');
    if (photoData === null || photoData === '') {
      p.photo = null;
      p.photoVer += 1;
      this.touch();
      return;
    }
    const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(photoData));
    if (!match) throw new Error('Geçersiz fotoğraf formatı.');
    const buf = Buffer.from(match[2], 'base64');
    if (buf.length < 64) throw new Error('Fotoğraf okunamadı.');
    if (buf.length > 160 * 1024) throw new Error('Fotoğraf çok büyük (en fazla 160 KB).');
    p.photo = { mime: `image/${match[1]}`, buf };
    p.photoVer += 1;
    this.touch();
  }

  getAvatar(playerId) {
    const p = this.players.get(playerId);
    return p && p.photo ? p.photo : null;
  }

  toggleReady(playerId) {
    if (this.phase !== 'lobby') throw new Error('Sadece lobide hazır durumu değiştirilebilir.');
    const p = this.players.get(playerId);
    if (!p) throw new Error('Oyuncu bulunamadı.');
    p.ready = !p.ready;
    this.touch();
  }

  removePlayer(playerId) {
    this.touch();
    const player = this.players.get(playerId);
    if (!player) return;

    if (this.phase === 'lobby') {
      this.players.delete(playerId);
      if (this.hostId === playerId) {
        const nextHost = this.getPlayerList().find((p) => !p.isBot);
        this.hostId = nextHost ? nextHost.id : null;
        if (nextHost) nextHost.ready = true;
      }
      this._autoFitRoleTotal();
      return;
    }

    player.connected = false;
    if (this.hostId === playerId) {
      const nextHost = this.getPlayerList().find((p) => !p.isBot && p.id !== playerId);
      if (nextHost) {
        this.hostId = nextHost.id;
        this._addSystemLog(`👑 ${nextHost.name} yeni oda kurucusu oldu.`);
      }
    }

    if ((this.phase === 'night' || this.phase === 'day' || this.phase === 'mayor') && player.alive) {
      player.alive = false;
      player.leftGame = true;
      this.nightActions.delete(playerId);
      this.nightPreviews.delete(playerId);
      this.votes.delete(playerId);

      const reveal = this.settings.revealRoleOnDeath;
      const roleName = reveal ? (ROLE_DEFS[player.role]?.name || null) : null;
      const roleLabel = roleName ? ` (${roleName})` : '';
      this._addSystemLog(`🚪 ${player.name}${roleLabel} oyundan ayrıldı ve ölü sayıldı.`);

      if (!this._checkWinCondition()) {
        if (this.phase === 'night') {
          this._checkAllNightActionsSubmitted();
        } else if (this.phase === 'day' || this.phase === 'mayor') {
          this._checkAllVotesSubmitted();
        }
      }
    }
  }

  setConnected(playerId, connected) {
    const p = this.players.get(playerId);
    if (!p) return;
    p.connected = connected;
    this.touch();
  }

  findByToken(token) {
    for (const p of this.players.values()) {
      if (p.token === token) return p;
    }
    return null;
  }

  getMaxRoleSlots() {
    return Math.max(4, this.players.size);
  }

  _autoFitRoleTotal() {
    const count = this.players.size;
    if (count === 0) return;
    const target = this.getMaxRoleSlots();
    const total = this.getConfiguredRoleTotal();
    if (total === target) return;

    if (total < target) {
      this.settings.randomCounts.good += target - total;
      return;
    }

    // Trim excess down to target (prefer trimming random slots first, then fixed)
    let excess = total - target;
    for (const team of ['good', 'neutral', 'bad']) {
      if (excess <= 0) break;
      const take = Math.min(this.settings.randomCounts[team], excess);
      this.settings.randomCounts[team] -= take;
      excess -= take;
    }
    if (excess > 0) {
      for (const roleId of Object.keys(this.settings.fixedRoles)) {
        if (excess <= 0) break;
        const take = Math.min(this.settings.fixedRoles[roleId], excess);
        this.settings.fixedRoles[roleId] -= take;
        excess -= take;
      }
    }
  }

  getConfiguredRoleTotal() {
    const fixedSum = Object.values(this.settings.fixedRoles).reduce((a, b) => a + (Number(b) || 0), 0);
    const randSum =
      (Number(this.settings.randomCounts.good) || 0) +
      (Number(this.settings.randomCounts.bad) || 0) +
      (Number(this.settings.randomCounts.neutral) || 0);
    return fixedSum + randSum;
  }

  applyRecommendedSettings() {
    this.settings = defaultSettingsForCount(Math.max(4, this.players.size));
    this.touch();
  }

  updateSettings(actorId, patch) {
    if (actorId !== this.hostId) throw new Error('Sadece oda kurucusu ayarları değiştirebilir.');
    if (this.phase !== 'lobby') throw new Error('Oyun başladıktan sonra ayarlar değiştirilemez.');
    this.touch();

    if (patch.nightDuration !== undefined) {
      this.settings.nightDuration = Math.max(15, Math.min(180, Number(patch.nightDuration) || 35));
    }
    if (patch.dayDuration !== undefined) {
      this.settings.dayDuration = Math.max(20, Math.min(300, Number(patch.dayDuration) || 90));
    }
    if (patch.cardBonusSec !== undefined) {
      const val = Number(patch.cardBonusSec);
      this.settings.cardBonusSec = Number.isFinite(val) ? Math.max(0, Math.min(8, Math.round(val))) : 3;
    }
    if (patch.revealRoleOnDeath !== undefined) {
      this.settings.revealRoleOnDeath = Boolean(patch.revealRoleOnDeath);
    }
    if (patch.showVotesPublicly !== undefined) {
      this.settings.showVotesPublicly = Boolean(patch.showVotesPublicly);
    }
    if (patch.singleBadKill !== undefined) {
      this.settings.singleBadKill = Boolean(patch.singleBadKill);
    }
    if (patch.survivorShields !== undefined) {
      this.settings.survivorShields = Math.max(1, Math.min(5, Number(patch.survivorShields) || 2));
    }
    const maxSlots = this.getMaxRoleSlots();
    // Apply decreases first so simultaneous decrease+increase patches always succeed cleanly
    if (patch.fixedRoles && typeof patch.fixedRoles === 'object') {
      for (const roleId of Object.keys(ROLE_DEFS)) {
        if (patch.fixedRoles[roleId] !== undefined) {
          const desired = Math.max(0, Math.min(maxSlots, Number(patch.fixedRoles[roleId]) || 0));
          if (desired < (this.settings.fixedRoles[roleId] || 0)) {
            this.settings.fixedRoles[roleId] = desired;
          }
        }
      }
    }
    if (patch.randomCounts && typeof patch.randomCounts === 'object') {
      for (const team of ['good', 'bad', 'neutral']) {
        if (patch.randomCounts[team] !== undefined) {
          const desired = Math.max(0, Math.min(maxSlots, Number(patch.randomCounts[team]) || 0));
          if (desired < (this.settings.randomCounts[team] || 0)) {
            this.settings.randomCounts[team] = desired;
          }
        }
      }
    }
    // Then apply increases clamped to maxSlots (current player count, min 4)
    if (patch.fixedRoles && typeof patch.fixedRoles === 'object') {
      for (const roleId of Object.keys(ROLE_DEFS)) {
        if (patch.fixedRoles[roleId] !== undefined) {
          const desired = Math.max(0, Math.min(maxSlots, Number(patch.fixedRoles[roleId]) || 0));
          if (desired > (this.settings.fixedRoles[roleId] || 0)) {
            const otherTotal = this.getConfiguredRoleTotal() - (this.settings.fixedRoles[roleId] || 0);
            this.settings.fixedRoles[roleId] = Math.min(desired, Math.max(0, maxSlots - otherTotal));
          }
        }
      }
    }
    if (patch.randomCounts && typeof patch.randomCounts === 'object') {
      for (const team of ['good', 'bad', 'neutral']) {
        if (patch.randomCounts[team] !== undefined) {
          const desired = Math.max(0, Math.min(maxSlots, Number(patch.randomCounts[team]) || 0));
          if (desired > (this.settings.randomCounts[team] || 0)) {
            const otherTotal = this.getConfiguredRoleTotal() - (this.settings.randomCounts[team] || 0);
            this.settings.randomCounts[team] = Math.min(desired, Math.max(0, maxSlots - otherTotal));
          }
        }
      }
    }
    if (patch.randomPool && typeof patch.randomPool === 'object') {
      const validByTeam = { good: GOOD_ROLE_IDS, bad: BAD_ROLE_IDS, neutral: NEUTRAL_ROLE_IDS };
      for (const team of ['good', 'bad', 'neutral']) {
        if (Array.isArray(patch.randomPool[team])) {
          const filtered = patch.randomPool[team].filter((id) => validByTeam[team].includes(id));
          if (filtered.length > 0) {
            this.settings.randomPool[team] = Array.from(new Set(filtered));
          }
        }
      }
    }
  }

  _buildRoleDeck() {
    const playerCount = this.players.size;
    if (playerCount < 4) {
      throw new Error('Oyunu başlatmak için en az 4 oyuncu gerekli (test için Bot ekleyebilirsin).');
    }

    const total = this.getConfiguredRoleTotal();
    if (total !== playerCount) {
      throw new Error(
        `Toplam rol sayısı (${total}) oyuncu sayısına (${playerCount}) eşit olmalı.`
      );
    }

    const deck = [];
    const inDeckCount = new Map();
    const pushRole = (roleId) => {
      deck.push(roleId);
      inDeckCount.set(roleId, (inDeckCount.get(roleId) || 0) + 1);
    };

    for (const [roleId, qty] of Object.entries(this.settings.fixedRoles)) {
      for (let i = 0; i < qty; i++) pushRole(roleId);
    }

    const pools = {
      good: Array.from(new Set(this.settings.randomPool.good.length ? this.settings.randomPool.good : GOOD_ROLE_IDS)),
      bad: Array.from(new Set(this.settings.randomPool.bad.length ? this.settings.randomPool.bad : BAD_ROLE_IDS)),
      neutral: Array.from(new Set(this.settings.randomPool.neutral.length ? this.settings.randomPool.neutral : NEUTRAL_ROLE_IDS))
    };

    const remainingCounts = {
      good: this.settings.randomCounts.good || 0,
      bad: this.settings.randomCounts.bad || 0,
      neutral: this.settings.randomCounts.neutral || 0
    };

    // Ensure a deck with neutral random slots and zero bad slots does not fail purely by luck
    if (
      !deck.some((r) => isBadRole(r) || r === 'serikatil' || r === 'bombaci') &&
      remainingCounts.bad === 0 &&
      remainingCounts.neutral > 0
    ) {
      const neutralThreats = pools.neutral.filter((r) => r === 'serikatil' || r === 'bombaci');
      if (neutralThreats.length > 0) {
        const threatIdx = weightedPickIndex(neutralThreats, (roleId) =>
          (this.lastDeckRoleCounts.get(roleId) || 0) === 0 ? 1.25 : 1.0
        );
        pushRole(neutralThreats[threatIdx]);
        remainingCounts.neutral -= 1;
      }
    }

    const pickRoleFromPool = (pool) => {
      const chosenIdx = weightedPickIndex(pool, (roleId) => {
        const count = inDeckCount.get(roleId) || 0;
        const isSpecial = SINGLETON_PREFERRED_ROLES.has(roleId);
        let copyWeight;
        if (count === 0) copyWeight = 1.0;
        else if (count === 1) copyWeight = isSpecial ? 0.20 : 0.35;
        else if (count === 2) copyWeight = isSpecial ? 0.04 : 0.08;
        else copyWeight = 0.02;
        const rotationWeight = (this.lastDeckRoleCounts.get(roleId) || 0) === 0 ? 1.25 : 1.0;
        return copyWeight * rotationWeight;
      });
      return pool[chosenIdx];
    };

    for (const team of ['good', 'bad', 'neutral']) {
      const count = remainingCounts[team];
      const pool = pools[team];
      for (let i = 0; i < count; i++) {
        pushRole(pickRoleFromPool(pool));
      }
    }

    const hasThreat = deck.some((r) => isBadRole(r) || r === 'serikatil' || r === 'bombaci');
    if (!hasThreat) {
      throw new Error('En az bir Kötü rol (Vampir/Hain), Seri Katil veya Bombacı bulunmalı.');
    }

    return shuffle(deck);
  }

  _assignDeckToPlayers(deck, players) {
    const shuffledPlayers = shuffle(players);
    const shuffledDeck = shuffle(deck);
    const assignments = new Map();

    if (this.gamesPlayed === 0) {
      shuffledPlayers.forEach((p, idx) => {
        assignments.set(p.id, shuffledDeck[idx]);
      });
      return assignments;
    }

    const byTeam = { bad: [], neutral: [], good: [] };
    for (const roleId of shuffledDeck) {
      const team = ROLE_DEFS[roleId]?.team || 'good';
      byTeam[team].push(roleId);
    }

    const experienced = players.filter((p) => p.gamesPlayedInRoom > 0);
    const totalPlayerGames = experienced.reduce((sum, p) => sum + p.gamesPlayedInRoom, 0);
    const avgBadRate = totalPlayerGames > 0
      ? experienced.reduce((sum, p) => sum + p.teamTotals.bad, 0) / totalPlayerGames
      : byTeam.bad.length / players.length;
    const avgNeutralRate = totalPlayerGames > 0
      ? experienced.reduce((sum, p) => sum + p.teamTotals.neutral, 0) / totalPlayerGames
      : byTeam.neutral.length / players.length;

    const unassigned = shuffledPlayers.slice();
    const takePlayerForTeam = (team) => {
      const idx = weightedPickIndex(unassigned, (p) => {
        if (team === 'bad') {
          const streak = trailingStreak(p.teamHistory, 'bad');
          const streakFactor = streak >= 3 ? 0.18 : streak === 2 ? 0.40 : streak === 1 ? 0.75 : 1.0;
          const rate = p.gamesPlayedInRoom > 0 ? p.teamTotals.bad / p.gamesPlayedInRoom : avgBadRate;
          const fairFactor = clamp(Math.exp(-0.95 * (rate - avgBadRate)), 0.60, 1.65);
          return streakFactor * fairFactor;
        }
        if (team === 'neutral') {
          const streak = trailingStreak(p.teamHistory, 'neutral');
          const streakFactor = streak >= 2 ? 0.38 : streak === 1 ? 0.72 : 1.0;
          const rate = p.gamesPlayedInRoom > 0 ? p.teamTotals.neutral / p.gamesPlayedInRoom : avgNeutralRate;
          const fairFactor = clamp(Math.exp(-0.85 * (rate - avgNeutralRate)), 0.65, 1.55);
          return streakFactor * fairFactor;
        }
        return 1.0;
      });
      return unassigned.splice(idx, 1)[0];
    };

    const teamBuckets = { bad: [], neutral: [], good: [] };
    for (let i = 0; i < byTeam.bad.length; i++) teamBuckets.bad.push(takePlayerForTeam('bad'));
    for (let i = 0; i < byTeam.neutral.length; i++) teamBuckets.neutral.push(takePlayerForTeam('neutral'));
    teamBuckets.good = unassigned;

    for (const team of ['bad', 'neutral', 'good']) {
      const remainingRoles = byTeam[team].slice();
      const bucketPlayers = shuffle(teamBuckets[team]);
      for (const p of bucketPlayers) {
        const lastRole = p.roleHistory.length > 0 ? p.roleHistory[p.roleHistory.length - 1] : null;
        const secondLastRole = p.roleHistory.length > 1 ? p.roleHistory[p.roleHistory.length - 2] : null;
        const rIdx = weightedPickIndex(remainingRoles, (roleId) => {
          let w = 1.0;
          if (lastRole === roleId) w *= 0.45;
          else if (secondLastRole === roleId) w *= 0.75;
          const countInHist = p.roleHistory.reduce((acc, h) => acc + (h === roleId ? 1 : 0), 0);
          w *= 1 / (1 + 0.22 * countInHist);
          return w;
        });
        assignments.set(p.id, remainingRoles.splice(rIdx, 1)[0]);
      }
    }

    return assignments;
  }

  startGame(actorId) {
    if (actorId !== this.hostId) throw new Error('Sadece oda kurucusu oyunu başlatabilir.');
    if (this.phase !== 'lobby') throw new Error('Oyun zaten devam ediyor.');

    const deck = this._buildRoleDeck();
    const players = this.getPlayerList();
    const assignments = this._assignDeckToPlayers(deck, players);

    this.round = 0;
    this.mayorId = null;
    this.publicLog = [];
    this.chatMessages = [];
    this.winner = null;
    this.lastMorningSummary = null;
    this._morningSpyActors = [];
    this.lastDaySummary = null;

    const goodPoolForDeli = this.settings.randomPool.good.filter((r) => ROLE_DEFS[r]?.canDisguiseAs);
    const deliChoices = goodPoolForDeli.length > 0 ? goodPoolForDeli : DISGUISE_CANDIDATES;

    const nextDeckCounts = new Map();
    for (const r of deck) nextDeckCounts.set(r, (nextDeckCounts.get(r) || 0) + 1);
    this.lastDeckRoleCounts = nextDeckCounts;
    this.gamesPlayed += 1;

    players.forEach((p) => {
      const assigned = assignments.get(p.id);
      const assignedTeam = ROLE_DEFS[assigned]?.team || 'good';
      const lastRole = p.roleHistory.length > 0 ? p.roleHistory[p.roleHistory.length - 1] : null;
      p.alive = true;
      p.role = assigned;
      p.isDeli = assigned === 'deli';
      if (p.isDeli) {
        const dIdx = weightedPickIndex(deliChoices, (roleId) => (lastRole === roleId ? 0.45 : 1.0));
        p.displayRole = deliChoices[dIdx];
      } else {
        p.displayRole = assigned;
      }
      p.shieldsLeft = assigned === 'survivor' ? this.settings.survivorShields : 0;
      const effRole = p.isDeli ? p.displayRole : assigned;
      p.spyUsesLeft = effRole === 'ispiyoncu' || effRole === 'kotu_ispiyoncu' ? 1 : 0;
      p.lastProtectedTargetId = null;
      p.lastBlockedTargetId = null;
      p.roleHiddenOnDeath = false;
      p.plantedBombs = new Set();
      p.privateNotes = [];
      p.lastPrivateResult = null;
      p.lastPersonalEvent = null;

      p.gamesPlayedInRoom = (p.gamesPlayedInRoom || 0) + 1;
      if (!p.teamTotals) p.teamTotals = { good: 0, bad: 0, neutral: 0 };
      p.teamTotals[assignedTeam] = (p.teamTotals[assignedTeam] || 0) + 1;
      p.teamHistory = [...(p.teamHistory || []), assignedTeam].slice(-8);
      p.roleHistory = [...(p.roleHistory || []), assigned].slice(-8);
    });

    this._addSystemLog('Oyun başladı! Roller gizlice dağıtıldı. Önce Muhtar seçimi yapılıyor...');
    this._startMayorElection();
  }

  _getTiming() {
    const raw = Number(this.settings?.cardBonusSec);
    const bonusMs = (Number.isFinite(raw) ? Math.max(0, Math.min(8, Math.round(raw))) : 3) * 1000;
    return {
      CARD_SWAP_MS: TIMING.CARD_SWAP_MS,
      STAGE_EXIT_MS: TIMING.STAGE_EXIT_MS,
      ROLE_REVEAL_MS: TIMING.ROLE_REVEAL_MS + bonusMs,
      MAYOR_INTRO_MS: TIMING.MAYOR_INTRO_MS + bonusMs,
      MAYOR_ELECTED_MS: TIMING.MAYOR_ELECTED_MS + bonusMs,
      NIGHT_FALL_MS: TIMING.NIGHT_FALL_MS + bonusMs,
      PERSONAL_FEEDBACK_MS: TIMING.PERSONAL_FEEDBACK_MS + bonusMs,
      EXPLOSION_MS: TIMING.EXPLOSION_MS + bonusMs,
      SPY_ANNOUNCE_MS: TIMING.SPY_ANNOUNCE_MS + bonusMs,
      SUSPENSE_MS: TIMING.SUSPENSE_MS,
      MORNING_REVEAL_MS: TIMING.MORNING_REVEAL_MS + bonusMs,
      DAY_DECISION_MS: TIMING.DAY_DECISION_MS + bonusMs
    };
  }

  _startMayorElection() {
    this.phase = 'mayor';
    this.mayorId = null;
    this.votes.clear();
    this.lastMorningSummary = null;
    this._morningSpyActors = [];
    this.lastDaySummary = null;
    const T = this._getTiming();
    const revealMs = T.ROLE_REVEAL_MS + T.MAYOR_INTRO_MS + revealTransitionOverhead(2);
    const mayorDurationSec = 45;
    this._scheduleBotMayorVotes();
    this._schedulePhaseEnd(mayorDurationSec, revealMs, () => this._resolveMayorElection());
    this.onBroadcast();
    this._checkAllVotesSubmitted();
  }

  _scheduleBotMayorVotes() {
    const alive = this.getAlivePlayers();
    for (const bot of alive) {
      if (!bot.isBot) continue;
      if (alive.length === 0) continue;
      this.votes.set(bot.id, alive[randInt(alive.length)].id);
    }
  }

  _resolveMayorElection() {
    if (this.phase !== 'mayor') return;
    this._clearTimer();

    const alive = this.getAlivePlayers();
    const tally = new Map();
    for (const p of alive) {
      const v = this.votes.get(p.id);
      if (!v || v === 'skip') continue;
      const target = this.players.get(v);
      if (!target || !target.alive) continue;
      tally.set(v, (tally.get(v) || 0) + 1);
    }

    let topVotes = 0;
    let tied = [];
    for (const [targetId, count] of tally.entries()) {
      if (count > topVotes) {
        topVotes = count;
        tied = [targetId];
      } else if (count === topVotes) {
        tied.push(targetId);
      }
    }

    let chosen = null;
    if (tied.length > 0) {
      chosen = this.players.get(tied[randInt(tied.length)]);
    } else if (alive.length > 0) {
      chosen = alive[randInt(alive.length)];
    }

    if (chosen) {
      this.mayorId = chosen.id;
      this._addSystemLog(`👑 ${chosen.name} köyün Muhtarı seçildi! Oyunu konuşarak yönetecek.`);
    }

    this._startNight(false, true);
  }

  returnToLobby(actorId) {
    if (actorId !== this.hostId) throw new Error('Sadece oda kurucusu lobiye dönebilir.');
    this._clearTimer();
    this.phase = 'lobby';
    this.round = 0;
    this.mayorId = null;
    this.winner = null;
    this.nightActions.clear();
    this.nightPreviews.clear();
    this.votes.clear();
    this.lastMorningSummary = null;
    this._morningSpyActors = [];
    this.lastDaySummary = null;
    for (const p of this.players.values()) {
      p.alive = true;
      p.ready = p.isBot || p.id === this.hostId;
      p.role = null;
      p.displayRole = null;
      p.isDeli = false;
      p.shieldsLeft = 0;
      p.spyUsesLeft = 0;
      p.lastProtectedTargetId = null;
      p.lastBlockedTargetId = null;
      p.roleHiddenOnDeath = false;
      p.plantedBombs = new Set();
      p.privateNotes = [];
      p.lastPrivateResult = null;
      p.lastPersonalEvent = null;
    }
    this.onBroadcast();
  }

  _clearTimer() {
    if (this.phaseTimer) {
      clearTimeout(this.phaseTimer);
      this.phaseTimer = null;
    }
    this.phaseActiveAt = null;
    this.phaseEndsAt = null;
    this.revealDurationMs = 0;
  }

  _schedulePhaseEnd(seconds, revealDurationMs, callback) {
    this._clearTimer();
    const delayMs = Math.max(0, Number(revealDurationMs) || 0);
    this.revealDurationMs = delayMs;
    this.phaseActiveAt = Date.now() + delayMs;
    this.phaseEndsAt = this.phaseActiveAt + seconds * 1000;
    this.phaseTimer = setTimeout(() => {
      this.phaseTimer = null;
      callback();
    }, delayMs + seconds * 1000);
    if (this.phaseTimer.unref) this.phaseTimer.unref();
  }

  _addSystemLog(text, onlyForId = null) {
    const entry = { round: this.round, phase: this.phase, text, ts: Date.now() };
    if (onlyForId) entry.onlyForId = onlyForId;
    this.publicLog.push(entry);
    if (this.publicLog.length > 80) this.publicLog.shift();
  }

  _startNight(fromDay = false, fromMayor = false) {
    this.round += 1;
    this.phase = 'night';
    this.nightActions.clear();
    this.nightPreviews.clear();
    this.votes.clear();
    for (const p of this.players.values()) {
      p.lastPrivateResult = null;
      p.lastPersonalEvent = null;
    }

    const T = this._getTiming();
    const revealMs = fromDay
      ? T.DAY_DECISION_MS + T.NIGHT_FALL_MS + revealTransitionOverhead(2)
      : fromMayor
        ? T.MAYOR_ELECTED_MS + T.NIGHT_FALL_MS + revealTransitionOverhead(2)
        : T.NIGHT_FALL_MS + revealTransitionOverhead(1);
    this._addSystemLog(`${this.round}. Gece başladı. Herkes gizlice aksiyonunu seçiyor.`);
    this._scheduleBotNightActions();
    this._schedulePhaseEnd(this.settings.nightDuration, revealMs, () => this._resolveNight());
    this.onBroadcast();
    this._checkAllNightActionsSubmitted();
  }

  _scheduleBotNightActions() {
    const alive = this.getAlivePlayers();
    for (const bot of alive) {
      if (!bot.isBot) continue;
      const effRole = bot.isDeli ? bot.displayRole : bot.role;
      const def = ROLE_DEFS[effRole];
      const others = alive.filter((p) => p.id !== bot.id);
      if (others.length === 0) continue;

      let action = { type: 'skip', targetId: null };
      if (effRole === 'survivor') {
        action = bot.shieldsLeft > 0 && randInt(2) === 0 ? { type: 'shield' } : { type: 'skip' };
      } else if (effRole === 'bombaci') {
        const aliveBombed = Array.from(bot.plantedBombs).filter((id) => this.players.get(id)?.alive);
        if (aliveBombed.length >= 2 || (aliveBombed.length >= 1 && alive.length <= 3)) {
          action = { type: 'detonate' };
        } else {
          const unbombed = others.filter((p) => !bot.plantedBombs.has(p.id));
          const pool = unbombed.length ? unbombed : others;
          action = { type: 'bomb', targetId: pool[randInt(pool.length)].id };
        }
      } else if (effRole === 'hirsiz') {
        action = randInt(3) === 0
          ? { type: 'skip' }
          : { type: 'target', targetId: others[randInt(others.length)].id };
      } else if (effRole === 'ispiyoncu') {
        if (bot.spyUsesLeft > 0 && (randInt(2) === 0 || this.round >= 2)) {
          action = { type: 'target', targetId: others[randInt(others.length)].id };
        } else {
          action = { type: 'skip', targetId: null };
        }
      } else if (effRole === 'buyucu') {
        const pool = alive.filter((p) => p.id !== bot.lastProtectedTargetId);
        action = pool.length ? { type: 'target', targetId: pool[randInt(pool.length)].id } : { type: 'skip', targetId: null };
      } else if (effRole === 'polis') {
        const pool = others.filter((p) => p.id !== bot.lastBlockedTargetId);
        action = pool.length ? { type: 'target', targetId: pool[randInt(pool.length)].id } : { type: 'skip', targetId: null };
      } else if (def?.actionType === 'bad_dual') {
        const nonBad = others.filter((p) => !isBadRole(p.role));
        const badAllies = alive.filter((p) => isBadRole(p.role));
        const killPool = nonBad.length ? nonBad : others;
        const canUseAbility = effRole !== 'kotu_ispiyoncu' || bot.spyUsesLeft > 0;
        if (!canUseAbility || randInt(2) === 0) {
          action = { type: 'kill', targetId: killPool[randInt(killPool.length)].id };
        } else {
          let abPool = effRole === 'kotu_buyucu' ? badAllies : killPool;
          if (effRole === 'kotu_buyucu') {
            abPool = abPool.filter((p) => p.id !== bot.lastProtectedTargetId);
          } else if (effRole === 'kotu_polis') {
            abPool = abPool.filter((p) => p.id !== bot.lastBlockedTargetId);
          }
          if (abPool.length > 0) {
            action = { type: 'ability', targetId: abPool[randInt(abPool.length)].id };
          } else {
            action = { type: 'kill', targetId: killPool[randInt(killPool.length)].id };
          }
        }
      } else if (effRole === 'vampir') {
        const nonBad = others.filter((p) => !isBadRole(p.role));
        const pool = nonBad.length ? nonBad : others;
        action = { type: 'kill', targetId: pool[randInt(pool.length)].id };
      } else if (def && def.actionType === 'target_any') {
        action = { type: 'target', targetId: alive[randInt(alive.length)].id };
      } else if (def && def.actionType === 'target_other') {
        action = { type: 'target', targetId: others[randInt(others.length)].id };
      }
      this.nightActions.set(bot.id, action);
    }
  }

  setNightPreview(playerId, targetId) {
    if (this.phase !== 'night') return;
    const player = this.players.get(playerId);
    if (!player || !player.alive || !isBadRole(player.role)) return;
    this.touch();
    if (!targetId) {
      this.nightPreviews.delete(playerId);
      return;
    }
    const target = this.players.get(targetId);
    if (!target || !target.alive) {
      this.nightPreviews.delete(playerId);
      return;
    }
    this.nightPreviews.set(playerId, targetId);
  }

  submitNightAction(playerId, payload) {
    if (this.phase !== 'night') throw new Error('Şu an gece fazında değiliz.');
    const player = this.players.get(playerId);
    if (!player || !player.alive) throw new Error('Hayatta olmayan oyuncular aksiyon alamaz.');
    this.touch();
    this.nightPreviews.delete(playerId);

    const effRole = player.isDeli ? player.displayRole : player.role;
    const def = ROLE_DEFS[effRole];
    if (!def) throw new Error('Geçersiz rol.');

    const type = payload?.type || 'target';
    const targetId = payload?.targetId || null;

    if (type === 'skip') {
      this.nightActions.set(playerId, { type: 'skip', targetId: null });
    } else if (effRole === 'soytari' || def.actionType === 'none') {
      this.nightActions.set(playerId, { type: 'skip', targetId: null });
    } else if (effRole === 'survivor') {
      if (type === 'shield') {
        if (player.shieldsLeft <= 0) throw new Error('Kalkan hakkın kalmadı.');
        this.nightActions.set(playerId, { type: 'shield', targetId: playerId });
      } else {
        this.nightActions.set(playerId, { type: 'skip', targetId: null });
      }
    } else if (effRole === 'bombaci') {
      if (type === 'detonate') {
        const aliveBombed = Array.from(player.plantedBombs).filter((id) => this.players.get(id)?.alive);
        if (aliveBombed.length === 0) throw new Error('Henüz patlatılacak bir bomba yerleştirmedin.');
        this.nightActions.set(playerId, { type: 'detonate', targetId: null });
      } else {
        this._validateTarget(playerId, targetId, false);
        this.nightActions.set(playerId, { type: 'bomb', targetId });
      }
    } else if (def.actionType === 'bad_dual') {
      if (type === 'ability') {
        if (effRole === 'kotu_ispiyoncu' && player.spyUsesLeft <= 0) {
          throw new Error('Rol öğrenme hakkını bu oyunda zaten kullandın.');
        }
        this._validateTarget(playerId, targetId, Boolean(def.allowSelfAbility));
        if (effRole === 'kotu_buyucu' && player.lastProtectedTargetId && targetId === player.lastProtectedTargetId) {
          throw new Error('Üst üste aynı oyuncuyu koruyamazsın.');
        }
        if (effRole === 'kotu_polis' && player.lastBlockedTargetId && targetId === player.lastBlockedTargetId) {
          throw new Error('Üst üste aynı oyuncuyu engelleyemezsin.');
        }
        this.nightActions.set(playerId, { type: 'ability', targetId });
      } else {
        // Default or 'kill'
        this._validateTarget(playerId, targetId, false);
        this.nightActions.set(playerId, { type: 'kill', targetId });
      }
    } else if (effRole === 'vampir') {
      this._validateTarget(playerId, targetId, false);
      this.nightActions.set(playerId, { type: 'kill', targetId });
    } else {
      if (effRole === 'ispiyoncu' && player.spyUsesLeft <= 0) {
        throw new Error('Rol öğrenme hakkını bu oyunda zaten kullandın.');
      }
      const allowSelf = def.actionType === 'target_any';
      this._validateTarget(playerId, targetId, allowSelf);
      if (effRole === 'buyucu' && player.lastProtectedTargetId && targetId === player.lastProtectedTargetId) {
        throw new Error('Üst üste aynı oyuncuyu koruyamazsın.');
      }
      if (effRole === 'polis' && player.lastBlockedTargetId && targetId === player.lastBlockedTargetId) {
        throw new Error('Üst üste aynı oyuncuyu engelleyemezsin.');
      }
      this.nightActions.set(playerId, { type: 'target', targetId });
    }

    this.onBroadcast();
    this._checkAllNightActionsSubmitted();
  }

  _validateTarget(actorId, targetId, allowSelf) {
    const target = this.players.get(targetId);
    if (!target || !target.alive) throw new Error('Geçerli ve yaşayan bir hedef seçmelisin.');
    if (!allowSelf && targetId === actorId) throw new Error('Kendini hedef seçemezsin.');
  }

  _scheduleBotOnlyResolution(callback) {
    // Prevent synchronous mutual recursion (_startNight <-> _startDay) and card-flashing
    // when all remaining alive players are bots (e.g., human player died in a bot game).
    const delayMs = Math.max(1500, this.revealDurationMs || 0);
    this._clearTimer();
    this.revealDurationMs = delayMs;
    this.phaseActiveAt = Date.now() + delayMs;
    this.phaseEndsAt = this.phaseActiveAt;
    this.phaseTimer = setTimeout(() => {
      this.phaseTimer = null;
      callback();
    }, delayMs);
    if (this.phaseTimer.unref) this.phaseTimer.unref();
  }

  _checkAllNightActionsSubmitted() {
    if (this.phase !== 'night') return;
    const alive = this.getAlivePlayers();
    const allSubmitted = alive.every((p) => this.nightActions.has(p.id));
    if (!allSubmitted) return;
    const hasLivingHuman = alive.some((p) => !p.isBot);
    if (!hasLivingHuman) {
      this._scheduleBotOnlyResolution(() => this._resolveNight());
      return;
    }
    this._clearTimer();
    this._resolveNight();
  }

  _addPrivateResult(player, text) {
    player.lastPrivateResult = text;
    player.privateNotes.push({ round: this.round, text });
    if (player.privateNotes.length > 30) player.privateNotes.shift();
  }

  // 4-Phase Simultaneous Night Resolution Engine
  // Phase 1: Simultaneous Police Blocks (Seri Katil immune; mutual Police blocks cancel BOTH fairly)
  // Phase 2: Simultaneous Shields (Survivor, Büyücü, Kötü Büyücü ability)
  // Phase 3: Simultaneous Attacks, Steals & Bombs (Seri Katil, independent Bad kills, Hırsız, Bombacı)
  // Phase 4: Simultaneous Revives & Intel (Doktor, Avcı, Gözcü/Kötü Gözcü, İspiyoncu/Kötü İspiyoncu)
  _resolveNight() {
    if (this.phase !== 'night') return;
    this._clearTimer();

    const alive = this.getAlivePlayers();
    const health = new Map();
    const attacked = new Set();
    const shielded = new Set();
    const selfShielded = new Set();
    const blocked = new Set();
    const visits = new Map();
    const savedByDoctor = new Set();
    const bombedToDeath = new Set();
    const hiddenKillVictims = new Set(); // Victims of Seri Katil or Hırsız stay "Bilinmiyor"
    const pendingRoleSteals = [];
    const gozcuWatchers = [];
    const spyActorsWhoActed = [];
    const intelHighlights = new Map();

    for (const p of alive) {
      health.set(p.id, 0);
      visits.set(p.id, new Set());
    }

    const recordVisit = (visitorId, targetId) => {
      if (!targetId || visitorId === targetId) return;
      const visitor = this.players.get(visitorId);
      if (visitor && visitor.role !== 'serikatil' && blocked.has(visitorId)) return;
      if (visits.has(targetId)) visits.get(targetId).add(visitorId);
    };

    const getEffRole = (p) => (p.isDeli ? p.displayRole : p.role);

    const canPoliceBlockTarget = (target) => {
      if (!target) return false;
      const targetAct = this.nightActions.get(target.id);
      const targetEff = getEffRole(target);
      // Serial killers evade detection as well as the block. Stay-home roles cannot be blocked.
      return (
        target.role !== 'serikatil' &&
        targetEff !== 'survivor' &&
        targetEff !== 'soytari' &&
        targetEff !== 'buyucu' &&
        !(targetEff === 'kotu_buyucu' && targetAct?.type === 'ability')
      );
    };

    // =========================================================
    // PHASE 1: POLICE BLOCKS (Topological chain peeling + fair cycle break)
    // =========================================================
    const realPoliceIntents = []; // { actor, targetId }
    const deliPoliceIntents = []; // { actor, targetId }
    for (const actor of alive) {
      const eff = getEffRole(actor);
      const act = this.nightActions.get(actor.id);
      if (!act || act.type === 'skip') continue;

      const isPoliceBlock =
        eff === 'polis' || (eff === 'kotu_polis' && act.type === 'ability');
      if (isPoliceBlock && act.targetId && health.has(act.targetId)) {
        if (actor.isDeli) deliPoliceIntents.push({ actor, targetId: act.targetId });
        else realPoliceIntents.push({ actor, targetId: act.targetId });
      }
    }

    // Shuffle before resolving so seat/join order never biases mutual holds or cycles.
    const shuffledRealPolice = shuffle(realPoliceIntents);
    const unresolved = new Map(shuffledRealPolice.map((intent) => [intent.actor.id, intent]));
    const incomingCount = new Map();
    for (const intent of shuffledRealPolice) {
      if (unresolved.has(intent.targetId)) {
        incomingCount.set(intent.targetId, (incomingCount.get(intent.targetId) || 0) + 1);
      }
    }

    const activePoliceIntents = [];
    const activePoliceIds = new Set();
    while (unresolved.size > 0) {
      let chosen = null;
      for (const intent of shuffledRealPolice) {
        if (!unresolved.has(intent.actor.id)) continue;
        if ((incomingCount.get(intent.actor.id) || 0) === 0) {
          chosen = intent;
          break;
        }
      }
      if (!chosen) {
        for (const intent of shuffledRealPolice) {
          if (unresolved.has(intent.actor.id)) {
            chosen = intent;
            break;
          }
        }
      }

      unresolved.delete(chosen.actor.id);
      activePoliceIntents.push(chosen);
      activePoliceIds.add(chosen.actor.id);

      const target = this.players.get(chosen.targetId);
      if (target && canPoliceBlockTarget(target) && !activePoliceIds.has(target.id)) {
        blocked.add(target.id);
        if (unresolved.has(target.id)) {
          const stoppedIntent = unresolved.get(target.id);
          unresolved.delete(target.id);
          if (unresolved.has(stoppedIntent.targetId)) {
            incomingCount.set(
              stoppedIntent.targetId,
              Math.max(0, (incomingCount.get(stoppedIntent.targetId) || 0) - 1)
            );
          }
        }
      }
    }

    // Only unblocked (active) real Police visit their target and receive arrest/quiet reports.
    for (const { actor, targetId } of activePoliceIntents) {
      const target = this.players.get(targetId);
      recordVisit(actor.id, targetId);

      const targetAct = this.nightActions.get(targetId);
      const reportArrest =
        blocked.has(targetId) &&
        Boolean(targetAct && targetAct.type !== 'skip' && targetAct.type !== 'shield');
      if (reportArrest) {
        this._addPrivateResult(actor, `${target.name} gece evden çıkmaya çalıştı ama sen onu engelledin!`);
        intelHighlights.set(actor.id, {
          kind: 'police_arrest',
          scene: 'police_arrest',
          title: 'EVDEN ÇIKMAYA ÇALIŞTI!',
          subtitle: `${target.name} gece evinden çıkmaya çalıştı ama sen onu engelledin!`
        });
      } else {
        this._addPrivateResult(actor, `${target.name} gece boyunca evden çıkmaya çalışmadı.`);
        intelHighlights.set(actor.id, {
          kind: 'police_quiet',
          scene: 'police_quiet',
          title: 'EVDEN ÇIKMADI',
          subtitle: `${target.name} gece boyunca evinden dışarı çıkmaya çalışmadı.`
        });
      }
    }

    // Deli disguised as Polis cannot leave home if blocked by a real Police officer.
    for (const { actor, targetId } of deliPoliceIntents) {
      if (blocked.has(actor.id)) continue;
      const target = this.players.get(targetId);
      recordVisit(actor.id, targetId);

      const reportArrest = randInt(2) === 0;
      if (reportArrest) {
        this._addPrivateResult(actor, `${target.name} gece evden çıkmaya çalıştı ama sen onu engelledin!`);
        intelHighlights.set(actor.id, {
          kind: 'police_arrest',
          scene: 'police_arrest',
          title: 'EVDEN ÇIKMAYA ÇALIŞTI!',
          subtitle: `${target.name} gece evinden çıkmaya çalıştı ama sen onu engelledin!`
        });
      } else {
        this._addPrivateResult(actor, `${target.name} gece boyunca evden çıkmaya çalışmadı.`);
        intelHighlights.set(actor.id, {
          kind: 'police_quiet',
          scene: 'police_quiet',
          title: 'EVDEN ÇIKMADI',
          subtitle: `${target.name} gece boyunca evinden dışarı çıkmaya çalışmadı.`
        });
      }
    }

    // Notify blocked players (except those who didn't act at all, still notify they were blocked!)
    for (const pid of blocked) {
      const p = this.players.get(pid);
      if (p) {
        this._addPrivateResult(p, 'Bu gece Polis tarafından engellendin, yeteneğini kullanamadın!');
      }
    }

    // =========================================================
    // PHASE 2: SIMULTANEOUS SHIELDS (Survivor, Büyücü, Kötü Büyücü ability)
    // =========================================================
    for (const actor of alive) {
      if (blocked.has(actor.id)) continue;
      const eff = getEffRole(actor);
      const act = this.nightActions.get(actor.id);
      if (!act || act.type === 'skip') continue;

      if (eff === 'survivor' && act.type === 'shield' && actor.shieldsLeft > 0) {
        actor.shieldsLeft -= 1;
        shielded.add(actor.id);
        selfShielded.add(actor.id);
        health.set(actor.id, health.get(actor.id) + 1);
        this._addPrivateResult(
          actor,
          `Kalkanını kullandın! Kalan kalkan hakkın: ${actor.shieldsLeft}.`
        );
        intelHighlights.set(actor.id, {
          kind: 'survivor_shield',
          scene: 'survivor_shield',
          title: 'KALKAN KULLANILDI',
          subtitle: `Kalkanını kuşanıp kendini korumaya aldın. Kalan kalkan: ${actor.shieldsLeft}.`
        });
      } else if (
        (eff === 'buyucu' || (eff === 'kotu_buyucu' && act.type === 'ability')) &&
        act.targetId &&
        health.has(act.targetId)
      ) {
        const target = this.players.get(act.targetId);
        // Stay-home rule: Büyücü and Kötü Büyücü (ability) protect without leaving home,
        // so neither Police nor Gözcü should detect a visit. (Kötü Büyücü kill still records a visit.)
        if (!actor.isDeli) {
          shielded.add(target.id);
          health.set(target.id, health.get(target.id) + 1);
        }
        this._addPrivateResult(actor, `Bu gece ${target.name} üzerine koruma büyüsü yaptın.`);
        intelHighlights.set(actor.id, {
          kind: 'wizard_cast',
          roleId: actor.role === 'kotu_buyucu' ? 'kotu_buyucu' : 'buyucu',
          title: 'BÜYÜ YAPILDI',
          subtitle: `${target.name} üzerine gece koruma kalkanı kuruldu.`
        });
      }
    }

    // =========================================================
    // PHASE 3: SIMULTANEOUS ATTACKS, ROLE STEALS & BOMBS
    // Pass 3A: Standard attacks & bombs (order-independent)
    // Pass 3B: Thief role steals evaluated AFTER standard attacks break shields
    // =========================================================
    const badKillVotes = [];
    const thiefIntents = [];
    for (const actor of alive) {
      const eff = getEffRole(actor);
      const act = this.nightActions.get(actor.id);
      if (!act || act.type === 'skip') {
        if (!blocked.has(actor.id) && !actor.lastPrivateResult) {
          this._addPrivateResult(actor, 'Bu gece evinde kaldın.');
        }
        continue;
      }

      // Seri Katil is immune to Police block; everyone else obeys blocked
      if (actor.role !== 'serikatil' && blocked.has(actor.id)) continue;

      const target = act.targetId ? this.players.get(act.targetId) : null;

      if (eff === 'serikatil' && target && health.has(target.id)) {
        recordVisit(actor.id, target.id);
        attacked.add(target.id);
        hiddenKillVictims.add(target.id);
        health.set(target.id, health.get(target.id) - 1);
        this._addPrivateResult(actor, `Bu gece ${target.name} hedefine gizlice saldırdın.`);
        intelHighlights.set(actor.id, {
          kind: 'attack_strike',
          scene: 'attack_strike',
          title: 'SALDIRI DÜZENLENDİ',
          subtitle: `Karanlıkta ${target.name} hedefine saldırdın.`
        });
      } else if (
        isBadRole(eff) &&
        (act.type === 'kill' || (eff === 'vampir' && act.type === 'target')) &&
        target &&
        health.has(target.id)
      ) {
        if (this.settings.singleBadKill) {
          badKillVotes.push({ actor, target });
        } else {
          // Every Bad player acts and kills independently!
          recordVisit(actor.id, target.id);
          attacked.add(target.id);
          health.set(target.id, health.get(target.id) - 1);
          this._addPrivateResult(actor, `Bu gece ${target.name} hedefine saldırdın.`);
          intelHighlights.set(actor.id, {
            kind: 'attack_strike',
            scene: 'attack_strike',
            title: 'SALDIRI DÜZENLENDİ',
            subtitle: `Karanlıkta ${target.name} hedefine saldırdın.`
          });
        }
      } else if (eff === 'hirsiz' && target && health.has(target.id)) {
        thiefIntents.push({ actor, target });
      } else if (eff === 'bombaci') {
        if (act.type === 'bomb' && target && health.has(target.id)) {
          recordVisit(actor.id, target.id);
          actor.plantedBombs.add(target.id);
          this._addPrivateResult(
            actor,
            `${target.name} evine dinamit yerleştirdin. Toplam bombalı ev: ${actor.plantedBombs.size}.`
          );
          intelHighlights.set(actor.id, {
            kind: 'bomb_planted',
            roleId: 'bombaci',
            title: 'BOMBA YERLEŞTİRİLDİ',
            subtitle: `${target.name} evine dinamit yerleştirdin (Toplam: ${actor.plantedBombs.size}).`
          });
        } else if (act.type === 'detonate') {
          let detonatedCount = 0;
          for (const bombedId of actor.plantedBombs) {
            if (health.has(bombedId)) {
              health.set(bombedId, -99);
              bombedToDeath.add(bombedId);
              detonatedCount += 1;
            }
          }
          actor.plantedBombs.clear();
          this._addPrivateResult(
            actor,
            `BOOM! Tüm bombaları patlattın (${detonatedCount} ev havaya uçtu).`
          );
          intelHighlights.set(actor.id, {
            kind: 'died_bomb',
            roleId: 'bombaci',
            title: 'BOMBALAR PATLATILDI!',
            subtitle: `BOOM! ${detonatedCount} ev gece havaya uçtu.`
          });
        }
      }
    }

    // Resolve Bad-team single shared kill by majority vote (when singleBadKill is enabled)
    if (this.settings.singleBadKill && badKillVotes.length > 0) {
      const tally = new Map();
      for (const v of badKillVotes) {
        tally.set(v.target.id, (tally.get(v.target.id) || 0) + 1);
      }
      let topVotes = 0;
      let tiedIds = [];
      for (const [tid, count] of tally.entries()) {
        if (count > topVotes) {
          topVotes = count;
          tiedIds = [tid];
        } else if (count === topVotes) {
          tiedIds.push(tid);
        }
      }
      const chosenId = tiedIds[randInt(tiedIds.length)];
      const chosenTarget = this.players.get(chosenId);
      if (chosenTarget && health.has(chosenTarget.id)) {
        attacked.add(chosenTarget.id);
        health.set(chosenTarget.id, health.get(chosenTarget.id) - 1);
        for (const v of badKillVotes) {
          if (v.target.id === chosenTarget.id) {
            recordVisit(v.actor.id, chosenTarget.id);
            this._addPrivateResult(v.actor, `Ortak hedef olarak ${chosenTarget.name} seçildi ve saldırı düzenlendi.`);
          } else {
            this._addPrivateResult(v.actor, `Kötü takım çoğunluğu ${chosenTarget.name} hedefine saldırdı.`);
          }
          intelHighlights.set(v.actor.id, {
            kind: 'attack_strike',
            scene: 'attack_strike',
            title: 'SALDIRI DÜZENLENDİ',
            subtitle: `Ortak hedef: ${chosenTarget.name}`
          });
        }
      }
    }

    // Pass 3B: Resolve Thief steals AFTER all standard attacks so player join order never changes outcome
    for (const { actor, target } of thiefIntents) {
      recordVisit(actor.id, target.id);
      attacked.add(target.id);
      if (health.get(target.id) <= 0) {
        hiddenKillVictims.add(target.id);
        health.set(target.id, health.get(target.id) - 1);
        const stolenRole = target.isDeli ? target.displayRole : target.role;
        pendingRoleSteals.push({ thiefId: actor.id, newRole: stolenRole, victimId: target.id });
      } else {
        const noteText = `Bu gece ${target.name}'nin rolünü çalamadın. Başka bir gece tekrar deneyebilirsin.`;
        this._addPrivateResult(actor, noteText);
        intelHighlights.set(actor.id, {
          kind: 'thief_fail',
          scene: 'thief_fail',
          title: 'ROL ÇALINAMADI',
          subtitle: noteText
        });
      }
    }

    // =========================================================
    // PHASE 4: SIMULTANEOUS DOCTOR REVIVES & INTEL ROLES
    // =========================================================
    for (const actor of alive) {
      if (blocked.has(actor.id)) continue;
      const eff = getEffRole(actor);
      const act = this.nightActions.get(actor.id);
      if (!act || act.type === 'skip') continue;

      const target = act.targetId ? this.players.get(act.targetId) : null;
      if (!target || !health.has(target.id)) continue;

      if (eff === 'doktor') {
        recordVisit(actor.id, target.id);
        if (!actor.isDeli) {
          if (health.get(target.id) < 0 && !bombedToDeath.has(target.id)) {
            health.set(target.id, 0);
            savedByDoctor.add(target.id);
            this._addPrivateResult(actor, `${target.name} ağır yaralıydı — onu hayata döndürdün!`);
            intelHighlights.set(actor.id, {
              kind: 'doctor_heal',
              scene: 'doctor_heal',
              title: 'HAYATA DÖNDÜRDÜN!',
              subtitle: `${target.name} ağır yaralıydı — yaralarını sarıp onu kurtardın!`
            });
          } else {
            this._addPrivateResult(actor, `${target.name} için müdahale gerekmedi, çay içip döndün.`);
            intelHighlights.set(actor.id, {
              kind: 'doctor_tea',
              scene: 'doctor_tea',
              title: 'ÇAY İÇİP DÖNDÜN',
              subtitle: `${target.name} için müdahale gerekmedi — sakin bir çay içip döndün.`
            });
          }
        } else {
          const fakeSaved = randInt(3) === 0;
          this._addPrivateResult(
            actor,
            fakeSaved
              ? `${target.name} ağır yaralıydı — onu hayata döndürdün!`
              : `${target.name} için müdahale gerekmedi, çay içip döndün.`
          );
          intelHighlights.set(
            actor.id,
            fakeSaved
              ? {
                  kind: 'doctor_heal',
                  scene: 'doctor_heal',
                  title: 'HAYATA DÖNDÜRDÜN!',
                  subtitle: `${target.name} ağır yaralıydı — yaralarını sarıp onu kurtardın!`
                }
              : {
                  kind: 'doctor_tea',
                  scene: 'doctor_tea',
                  title: 'ÇAY İÇİP DÖNDÜN',
                  subtitle: `${target.name} için müdahale gerekmedi — sakin bir çay içip döndün.`
                }
          );
        }
      } else if (eff === 'avci') {
        recordVisit(actor.id, target.id);
        const isPositive = actor.isDeli ? randInt(2) === 0 : (isBadRole(target.role) || target.role === 'soytari');
        this._addPrivateResult(
          actor,
          `${target.name} sorgu sonucu: ${isPositive ? 'POZİTİF (Vampir tespit edildi!)' : 'NEGATİF (Vampir değil)'}.`
        );
        intelHighlights.set(actor.id, {
          kind: isPositive ? 'intel_positive' : 'intel_negative',
          title: isPositive ? 'VAMPİR / KÖTÜ!' : 'VAMPİR DEĞİL',
          subtitle: isPositive
            ? `${target.name} üzerinde karanlık Vampir/Hain izi tespit edildi!`
            : `${target.name} — Vampir değil.`,
          roleId: isPositive ? 'vampir' : 'avci'
        });
      } else if (eff === 'ispiyoncu' || (eff === 'kotu_ispiyoncu' && act.type === 'ability')) {
        if (actor.spyUsesLeft <= 0) continue;
        actor.spyUsesLeft = Math.max(0, actor.spyUsesLeft - 1);
        recordVisit(actor.id, target.id);
        spyActorsWhoActed.push(actor);
        let revealedRoleId;
        if (actor.isDeli) {
          const allIds = Object.keys(ROLE_DEFS);
          revealedRoleId = allIds[randInt(allIds.length)];
        } else {
          revealedRoleId = target.role;
        }
        const roleDef = ROLE_DEFS[revealedRoleId];
        const roleName = roleDef?.name || revealedRoleId;
        this._addPrivateResult(actor, `${target.name} rolünü öğrendin: ${roleName}.`);
        intelHighlights.set(actor.id, {
          kind: 'intel_info',
          title: `GİZLİ BİLGİ: ${roleName.toLocaleUpperCase('tr-TR')}`,
          subtitle: `${target.name} oyuncusunun rolünü öğrendin: ${roleName}.`,
          roleId: roleDef?.artId || revealedRoleId
        });
      } else if (eff === 'gozcu' || (eff === 'kotu_gozcu' && act.type === 'ability')) {
        recordVisit(actor.id, target.id);
        gozcuWatchers.push({ player: actor, targetId: target.id });
      }
    }

    // Resolve Gözcü & Kötü Gözcü after all visits are recorded
    for (const { player: gozcu, targetId } of gozcuWatchers) {
      const target = this.players.get(targetId);
      const gRoleId = gozcu.role === 'kotu_gozcu' ? 'kotu_gozcu' : 'gozcu';
      if (gozcu.isDeli) {
        const fakePool = alive.filter((p) => p.id !== gozcu.id && p.id !== targetId);
        if (fakePool.length > 0 && randInt(2) === 0) {
          const fakeVisitor = fakePool[randInt(fakePool.length)];
          const txt = `${target.name} evini izledin. Gece uğrayanlar: ${fakeVisitor.name}.`;
          this._addPrivateResult(gozcu, txt);
          intelHighlights.set(gozcu.id, {
            kind: 'intel_info',
            roleId: gRoleId,
            title: 'ZİYARETÇİ GÖRÜLDÜ',
            subtitle: txt
          });
        } else {
          const txt = `${target.name} evini izledin. Gece kimse uğramadı.`;
          this._addPrivateResult(gozcu, txt);
          intelHighlights.set(gozcu.id, {
            kind: 'intel_info',
            roleId: gRoleId,
            title: 'SAKİN GECE',
            subtitle: txt
          });
        }
      } else {
        const visitorIds = Array.from(visits.get(targetId) || []).filter((vid) => vid !== gozcu.id);
        if (visitorIds.length === 0) {
          const txt = `${target.name} evini izledin. Gece kimse uğramadı.`;
          this._addPrivateResult(gozcu, txt);
          intelHighlights.set(gozcu.id, {
            kind: 'intel_info',
            roleId: gRoleId,
            title: 'SAKİN GECE',
            subtitle: txt
          });
        } else {
          const names = visitorIds.map((vid) => this.players.get(vid)?.name).filter(Boolean);
          const txt = `${target.name} evini izledin. Gece uğrayanlar: ${names.join(', ')}.`;
          this._addPrivateResult(gozcu, txt);
          intelHighlights.set(gozcu.id, {
            kind: 'intel_info',
            roleId: gRoleId,
            title: 'ZİYARETÇİ GÖRÜLDÜ',
            subtitle: txt
          });
        }
      }
    }

    // Update consecutive-night cooldowns for Büyücü & Polis (including Kötü variants)
    for (const actor of alive) {
      const eff = getEffRole(actor);
      const act = this.nightActions.get(actor.id);
      if (eff === 'buyucu' || eff === 'kotu_buyucu') {
        const usedProtect =
          !blocked.has(actor.id) &&
          act &&
          act.type !== 'skip' &&
          (eff === 'buyucu' || act.type === 'ability') &&
          act.targetId;
        actor.lastProtectedTargetId = usedProtect ? act.targetId : null;
      }
      if (eff === 'polis' || eff === 'kotu_polis') {
        const usedBlock =
          !blocked.has(actor.id) &&
          act &&
          act.type !== 'skip' &&
          (eff === 'polis' || act.type === 'ability') &&
          act.targetId;
        actor.lastBlockedTargetId = usedBlock ? act.targetId : null;
      }
    }

    // Apply Deaths & Role Steals
    const deaths = [];
    for (const p of alive) {
      if (health.get(p.id) < 0) {
        p.alive = false;
        p.roleHiddenOnDeath = hiddenKillVictims.has(p.id);
        deaths.push({
          id: p.id,
          name: p.name,
          roleName: this.settings.revealRoleOnDeath
            ? (p.roleHiddenOnDeath ? 'Bilinmiyor' : ROLE_DEFS[p.role]?.name)
            : null,
          roleTeam: (this.settings.revealRoleOnDeath && !p.roleHiddenOnDeath)
            ? (ROLE_DEFS[p.role]?.team || null)
            : null,
          roleUnknown: p.roleHiddenOnDeath && this.settings.revealRoleOnDeath,
          bombed: bombedToDeath.has(p.id)
        });
      }
    }

    for (const steal of pendingRoleSteals) {
      const thief = this.players.get(steal.thiefId);
      const victim = this.players.get(steal.victimId);
      if (!thief) continue;
      if (victim && !victim.alive && thief.alive) {
        thief.role = steal.newRole;
        thief.displayRole = steal.newRole;
        thief.isDeli = false;
        thief.lastProtectedTargetId = null;
        thief.lastBlockedTargetId = null;
        thief.spyUsesLeft = steal.newRole === 'ispiyoncu' || steal.newRole === 'kotu_ispiyoncu' ? 1 : 0;
        thief.shieldsLeft = steal.newRole === 'survivor' ? this.settings.survivorShields : 0;
        const stolenDef = ROLE_DEFS[steal.newRole];
        this._addPrivateResult(
          thief,
          `${victim.name} rolünü çaldın! Yeni rolün: ${stolenDef?.name}.`
        );
        intelHighlights.set(thief.id, {
          kind: 'role_stolen',
          title: `YENİ ROLÜN: ${stolenDef?.name.toLocaleUpperCase('tr-TR')}`,
          subtitle: `${victim.name} rolünü çaldın! Artık yeni rolün: ${stolenDef?.name}.`,
          roleId: stolenDef?.artId || steal.newRole
        });
      } else if (thief.alive) {
        const targetName = victim?.name || 'hedefin';
        const noteText = `Bu gece ${targetName}'nin rolünü çalamadın. Başka bir gece tekrar deneyebilirsin.`;
        this._addPrivateResult(thief, noteText);
        intelHighlights.set(thief.id, {
          kind: 'thief_fail',
          scene: 'thief_fail',
          title: 'ROL ÇALINAMADI',
          subtitle: noteText
        });
      }
    }

    // Assign personalized morning screen event per player
    for (const p of alive) {
      if (!p.alive) {
        if (bombedToDeath.has(p.id)) {
          p.lastPersonalEvent = {
            round: this.round,
            kind: 'died_bomb',
            title: 'HAVAYA UÇTUN!',
            subtitle: 'Bombacı gece evindeki dinamiti patlattı. Artık hayalet olarak izliyorsun.',
            roleId: 'bombaci'
          };
        } else {
          p.lastPersonalEvent = {
            round: this.round,
            kind: 'died_murder',
            title: 'ÖLDÜN!',
            subtitle: 'Karanlıkta saldırıya uğradın ve hayatını kaybettin. Artık hayalet olarak izliyorsun.',
            roleId: null
          };
        }
      } else if (savedByDoctor.has(p.id)) {
        p.lastPersonalEvent = {
          round: this.round,
          kind: 'saved_doctor',
          scene: 'doctor_heal',
          title: 'KURTARILDIN!',
          subtitle: 'Gece ağır saldırıya uğradın ama Doktor seni son anda hayata döndürdü!',
          roleId: 'doktor'
        };
      } else if (attacked.has(p.id) && shielded.has(p.id)) {
        const isSelfShield = selfShielded.has(p.id);
        p.lastPersonalEvent = {
          round: this.round,
          kind: 'protected_shield',
          ...(isSelfShield
            ? {
                scene: 'survivor_shield',
                title: 'KALKANIN SENİ KURTARDI!',
                subtitle: `Gece sana saldırıldı ama kalkanını tam zamanında kaldırıp darbeyi sektirdin! Kalan kalkan: ${p.shieldsLeft}.`,
                roleId: 'survivor'
              }
            : {
                title: 'KORUNDUN!',
                subtitle: 'Gece sana yapılan saldırı koruma kalkanından sekip boşa gitti!',
                roleId: 'buyucu'
              })
        };
      } else if (blocked.has(p.id)) {
        p.lastPersonalEvent = {
          round: this.round,
          kind: 'blocked_police',
          scene: 'police_arrest',
          title: 'ENGELLENDİN!',
          subtitle: 'Polis gece evini gözetim altında tuttu — yeteneğini kullanamadın.',
          roleId: 'polis'
        };
      } else if (intelHighlights.has(p.id)) {
        p.lastPersonalEvent = {
          round: this.round,
          ...intelHighlights.get(p.id)
        };
      }
    }

    this._morningSpyActors = spyActorsWhoActed
      .filter((p) => p.alive)
      .map((p) => ({
        id: p.id,
        name: p.name,
        onlyForId: p.isDeli ? p.id : null
      }));
    const spyAnnouncements = this._morningSpyActors
      .filter((s) => !s.onlyForId)
      .map(({ id, name }) => ({ id, name }));
    for (const s of this._morningSpyActors) {
      this._addSystemLog(`🕵️ ${s.name} gece İspiyonculuk yaptı (birinin rolünü öğrendi)!`, s.onlyForId);
    }

    const hasPersonalMorningSlot = alive.some((p) => Boolean(p.lastPersonalEvent));
    this.lastMorningSummary = {
      round: this.round,
      deaths,
      explosionOccurred: bombedToDeath.size > 0,
      spyAnnouncements,
      hasPersonalSlot: hasPersonalMorningSlot
    };

    if (deaths.length === 0) {
      this._addSystemLog(`Sabah oldu (${this.round}. Gün): Bu gece kimse ölmedi!`);
    } else {
      const names = deaths.map((d) => (d.roleName ? `${d.name} (${d.roleName})` : d.name)).join(', ');
      this._addSystemLog(`Sabah oldu (${this.round}. Gün): Gece hayatını kaybedenler: ${names}.`);
    }

    if (this._checkWinCondition()) {
      this.onBroadcast();
      return;
    }

    const explosionOccurred = bombedToDeath.size > 0;
    const T = this._getTiming();
    const morningCardCount =
      (hasPersonalMorningSlot ? 1 : 0) +
      (explosionOccurred ? 1 : 0) +
      2 + // suspense + morning_safe / morning_bam
      spyAnnouncements.length;
    const morningRevealMs =
      (hasPersonalMorningSlot ? T.PERSONAL_FEEDBACK_MS : 0) +
      (explosionOccurred ? T.EXPLOSION_MS : 0) +
      T.SUSPENSE_MS +
      T.MORNING_REVEAL_MS +
      spyAnnouncements.length * T.SPY_ANNOUNCE_MS +
      revealTransitionOverhead(morningCardCount);
    this._startDay(morningRevealMs);
  }

  _startDay(revealMs = null) {
    const T = this._getTiming();
    const effectiveRevealMs = revealMs === null ? (T.SUSPENSE_MS + T.MORNING_REVEAL_MS) : revealMs;
    this.phase = 'day';
    this.lastDaySummary = null;
    this.votes.clear();
    this._scheduleBotDayVotes();
    this._schedulePhaseEnd(this.settings.dayDuration, effectiveRevealMs, () => this._resolveDayVote());
    this.onBroadcast();
    this._checkAllVotesSubmitted();
  }

  _scheduleBotDayVotes() {
    const alive = this.getAlivePlayers();
    for (const bot of alive) {
      if (!bot.isBot) continue;
      const others = alive.filter((p) => p.id !== bot.id);
      if (others.length === 0 || randInt(4) === 0) {
        this.votes.set(bot.id, 'skip');
      } else {
        const pool = isBadRole(bot.role)
          ? others.filter((p) => !isBadRole(p.role))
          : others;
        const pickFrom = pool.length ? pool : others;
        this.votes.set(bot.id, pickFrom[randInt(pickFrom.length)].id);
      }
    }
  }

  submitVote(playerId, targetId) {
    if (this.phase !== 'day' && this.phase !== 'mayor') {
      throw new Error('Şu an oylamada değiliz.');
    }
    const voter = this.players.get(playerId);
    if (!voter || !voter.alive) throw new Error('Sadece hayatta olan oyuncular oy verebilir.');
    this.touch();

    if (targetId === 'skip' || targetId === null) {
      this.votes.set(playerId, 'skip');
    } else {
      const target = this.players.get(targetId);
      if (!target || !target.alive) throw new Error('Geçerli ve yaşayan bir oyuncuya oy vermelisin.');
      this.votes.set(playerId, targetId);
    }

    this.onBroadcast();
    this._checkAllVotesSubmitted();
  }

  _checkAllVotesSubmitted() {
    if (this.phase !== 'day' && this.phase !== 'mayor') return;
    const alive = this.getAlivePlayers();
    const allVoted = alive.every((p) => this.votes.has(p.id));
    if (!allVoted) return;
    const resolveFn = () => {
      if (this.phase === 'mayor') {
        this._resolveMayorElection();
      } else {
        this._resolveDayVote();
      }
    };
    const hasLivingHuman = alive.some((p) => !p.isBot);
    if (!hasLivingHuman) {
      this._scheduleBotOnlyResolution(resolveFn);
      return;
    }
    this._clearTimer();
    resolveFn();
  }

  _resolveDayVote() {
    if (this.phase !== 'day') return;
    this._clearTimer();

    const alive = this.getAlivePlayers();
    const tally = new Map();
    for (const p of alive) {
      const v = this.votes.get(p.id) || 'skip';
      tally.set(v, (tally.get(v) || 0) + 1);
    }

    let topTarget = null;
    let topVotes = 0;
    let isTie = false;

    for (const [targetId, count] of tally.entries()) {
      if (count > topVotes) {
        topVotes = count;
        topTarget = targetId;
        isTie = false;
      } else if (count === topVotes) {
        isTie = true;
      }
    }

    let lynched = null;
    let lynchedVictim = null;
    if (!isTie && topTarget && topTarget !== 'skip') {
      const victim = this.players.get(topTarget);
      if (victim && victim.alive) {
        victim.alive = false;
        lynchedVictim = victim;
        const forceReveal = victim.role === 'soytari';
        lynched = {
          id: victim.id,
          name: victim.name,
          roleName: (this.settings.revealRoleOnDeath || forceReveal) ? ROLE_DEFS[victim.role]?.name : null,
          roleTeam: (this.settings.revealRoleOnDeath || forceReveal) ? (ROLE_DEFS[victim.role]?.team || null) : null
        };
        const label = lynched.roleName ? `${lynched.name} (${lynched.roleName})` : lynched.name;
        this._addSystemLog(`Gündüz oylaması: ${label} köy kararıyla asıldı (${topVotes} oy).`);
      }
    } else {
      this._addSystemLog('Gündüz oylaması: Oylar eşit veya pas ağırlıklı — kimse asılmadı.');
    }

    this.lastDaySummary = { round: this.round, lynched, isTie };

    if (lynchedVictim && lynchedVictim.role === 'soytari') {
      this._endGame(
        'neutral',
        'Soytarı Kazandı!',
        [lynchedVictim.id],
        `${lynchedVictim.name} köy halkını kandırıp kendini astırmayı başardı!`,
        'soytari'
      );
      this.onBroadcast();
      return;
    }

    if (this._checkWinCondition()) {
      this.onBroadcast();
      return;
    }

    this._startNight(true);
  }

  _checkWinCondition() {
    const alive = this.getAlivePlayers();
    const aliveSurvivors = alive.filter((p) => p.role === 'survivor');
    const nonSurvivors = alive.filter((p) => p.role !== 'survivor');

    const badTeam = nonSurvivors.filter((p) => isBadRole(p.role));
    const serialKillers = nonSurvivors.filter((p) => p.role === 'serikatil');
    const bombers = nonSurvivors.filter((p) => p.role === 'bombaci');
    const others = nonSurvivors.filter(
      (p) => !isBadRole(p.role) && p.role !== 'serikatil' && p.role !== 'bombaci'
    );

    const addSurvivors = (list) =>
      Array.from(new Set([...list.map((p) => p.id), ...aliveSurvivors.map((p) => p.id)]));

    if (alive.length === 0) {
      this._endGame('draw', 'Berabere — Köyde Kimse Kalmadı', [], 'Herkes hayatını kaybetti.');
      return true;
    }

    if (nonSurvivors.length === 0 && aliveSurvivors.length > 0) {
      this._endGame(
        'neutral',
        'Survivor Kazandı!',
        aliveSurvivors.map((p) => p.id),
        'Köyde sadece hayatta kalanlar kaldı.'
      );
      return true;
    }

    if (serialKillers.length > 0 && badTeam.length === 0 && bombers.length === 0 && others.length === 0) {
      this._endGame(
        'neutral',
        'Seri Katil Kazandı!',
        addSurvivors(serialKillers),
        'Seri Katil tüm rakiplerini ortadan kaldırdı.'
      );
      return true;
    }

    if (bombers.length > 0 && badTeam.length === 0 && serialKillers.length === 0 && others.length === 0) {
      this._endGame(
        'neutral',
        'Bombacı Kazandı!',
        addSurvivors(bombers),
        'Bombacı köyü küle çevirdi ve tek başına ayakta kaldı.'
      );
      return true;
    }

    if (
      badTeam.length > 0 &&
      serialKillers.length === 0 &&
      bombers.length === 0 &&
      badTeam.length >= others.length
    ) {
      const allBadPlayers = this.getPlayerList().filter((p) => isBadRole(p.role));
      this._endGame(
        'bad',
        'Kötüler Kazandı!',
        addSurvivors(allBadPlayers),
        'Kötü takım köyde sayısal üstünlüğü ele geçirdi.'
      );
      return true;
    }

    if (badTeam.length === 0 && serialKillers.length === 0 && bombers.length === 0) {
      const goodWinners = this.getPlayerList().filter((p) => ROLE_DEFS[p.role]?.team === 'good');
      if (goodWinners.length > 0) {
        this._endGame(
          'good',
          'İyiler Kazandı!',
          addSurvivors(goodWinners),
          'Tüm karanlık tehditler köyden temizlendi.'
        );
        return true;
      }
      if (aliveSurvivors.length > 0) {
        this._endGame(
          'neutral',
          'Survivor Kazandı!',
          aliveSurvivors.map((p) => p.id),
          'Tüm tehditler yok oldu ve hayatta kalanlar kazandı.'
        );
        return true;
      }
      this._endGame(
        'draw',
        'Berabere — Kimse Kazanamadı',
        [],
        'Tüm tehditler yok oldu ama Soytarı kendini astıramadı.'
      );
      return true;
    }

    return false;
  }

  _endGame(team, title, winnerIds, reason, winnerRole = null) {
    this._clearTimer();
    this.phase = 'ended';
    this.winner = { team, title, winners: winnerIds, reason, ...(winnerRole ? { winnerRole } : {}) };
    this._addSystemLog(`OYUN BİTTİ: ${title} — ${reason}`);
  }

  addChatMessage(playerId, text) {
    const player = this.players.get(playerId);
    if (!player) throw new Error('Oyuncu bulunamadı.');
    const clean = String(text || '').trim().slice(0, 240);
    if (!clean) return;
    this.touch();

    const deadOnly = this.phase !== 'lobby' && this.phase !== 'ended' && !player.alive;
    let vampOnly = false;

    if (this.phase === 'night' && player.alive) {
      if (isBadRole(player.role)) {
        vampOnly = true;
      } else {
        throw new Error('Gece boyunca sadece Kötü takım üyeleri gizlice fısıldaşabilir!');
      }
    }

    this.chatMessages.push({
      id: crypto.randomBytes(6).toString('hex'),
      senderId: player.id,
      senderName: player.name,
      senderColor: player.color,
      text: clean,
      deadOnly,
      vampOnly,
      ts: Date.now()
    });
    if (this.chatMessages.length > 100) this.chatMessages.shift();
    this.onBroadcast();
  }

  getStateFor(viewerId) {
    const viewer = this.players.get(viewerId);
    const isEnded = this.phase === 'ended';
    const viewerIsBad = Boolean(viewer && isBadRole(viewer.role));
    const viewerIsDeadSpectator = Boolean(viewer && !viewer.alive && this.phase !== 'lobby');
    const canSeeAllRoles = isEnded || viewerIsDeadSpectator;

    const players = this.getPlayerList().map((p) => {
      const isSelf = p.id === viewerId;
      const isFellowBad = viewerIsBad && isBadRole(p.role) && this.phase !== 'lobby';

      let revealedRole = null;
      let revealedRoleUnknown = false;
      let revealedIsDeli = false;

      if (canSeeAllRoles) {
        revealedRole = p.role;
        revealedIsDeli = p.isDeli;
      } else if (!p.alive && this.settings.revealRoleOnDeath && this.phase !== 'lobby') {
        if (p.roleHiddenOnDeath) {
          revealedRoleUnknown = true;
        } else {
          revealedRole = p.role;
        }
      } else if (isFellowBad && !isSelf) {
        revealedRole = p.role;
      }

      const rawVote = this.phase === 'day' || this.phase === 'mayor' ? (this.votes.get(p.id) || null) : null;
      const hasVotedDay = Boolean(rawVote);
      const voteTarget = rawVote && (this.phase === 'mayor' || this.settings.showVotesPublicly || isSelf) ? rawVote : null;
      const hasSubmittedNight = this.phase === 'night' && p.alive && this.nightActions.has(p.id);

      return {
        id: p.id,
        name: p.name,
        color: p.color,
        photoVer: p.photo ? p.photoVer : 0,
        isBot: p.isBot,
        isHost: p.id === this.hostId,
        isMayor: p.id === this.mayorId,
        ready: p.ready,
        connected: p.connected,
        alive: p.alive,
        leftGame: Boolean(p.leftGame),
        revealedRole,
        revealedRoleUnknown,
        revealedDisplayRole: canSeeAllRoles && p.isDeli ? p.displayRole : null,
        revealedIsDeli,
        voteTarget,
        hasVotedDay,
        hasSubmittedNight,
        vampTargetId:
          isFellowBad && this.phase === 'night'
            ? this.nightActions.get(p.id)?.targetId || null
            : null,
        vampActionType:
          isFellowBad && this.phase === 'night'
            ? this.nightActions.get(p.id)?.type || null
            : null,
        vampPreviewTargetId:
          isFellowBad && this.phase === 'night'
            ? this.nightPreviews.get(p.id) || null
            : null
      };
    });

    let me = null;
    if (viewer) {
      const shownRoleId = canSeeAllRoles ? viewer.role : viewer.displayRole;
      const shownDef = shownRoleId ? ROLE_DEFS[shownRoleId] : null;
      me = {
        id: viewer.id,
        name: viewer.name,
        isHost: viewer.id === this.hostId,
        ready: viewer.ready,
        alive: viewer.alive,
        roleId: shownRoleId,
        artId: shownDef ? shownDef.artId : shownRoleId,
        roleName: shownDef ? shownDef.name : null,
        roleTeam: shownDef ? shownDef.team : null,
        roleDesc: shownDef ? shownDef.shortDesc : null,
        actionType: shownDef ? shownDef.actionType : null,
        abilityLabel: shownDef ? shownDef.abilityLabel || null : null,
        allowSelfAbility: Boolean(shownDef?.allowSelfAbility),
        actionLabel: shownDef ? shownDef.actionLabel : null,
        actualRoleId: canSeeAllRoles ? viewer.role : null,
        disguiseRoleId: canSeeAllRoles && viewer.isDeli ? viewer.displayRole : null,
        wasDeli: canSeeAllRoles ? viewer.isDeli : false,
        shieldsLeft: viewer.shieldsLeft,
        spyUsesLeft: viewer.spyUsesLeft,
        lastProtectedTargetId:
          shownRoleId === 'buyucu' || shownRoleId === 'kotu_buyucu'
            ? viewer.lastProtectedTargetId || null
            : null,
        lastBlockedTargetId:
          shownRoleId === 'polis' || shownRoleId === 'kotu_polis'
            ? viewer.lastBlockedTargetId || null
            : null,
        plantedBombs: Array.from(viewer.plantedBombs),
        currentNightAction: this.phase === 'night' ? this.nightActions.get(viewer.id) || null : null,
        currentVote: this.phase === 'day' || this.phase === 'mayor' ? this.votes.get(viewer.id) || null : null,
        privateNotes: viewer.privateNotes,
        lastPrivateResult: viewer.lastPrivateResult,
        lastPersonalEvent: viewer.lastPersonalEvent
      };
    }

    const visibleChat = this.chatMessages.filter((msg) => {
      if (msg.vampOnly) {
        return isEnded || viewerIsBad;
      }
      if (!msg.deadOnly) return true;
      return isEnded || (viewer && !viewer.alive);
    });

    const aliveCount = this.getAlivePlayers().length;
    const submittedCount =
      this.phase === 'night'
        ? this.getAlivePlayers().filter((p) => this.nightActions.has(p.id)).length
        : this.phase === 'day' || this.phase === 'mayor'
          ? this.getAlivePlayers().filter((p) => this.votes.has(p.id)).length
          : 0;

    return {
      code: this.code,
      phase: this.phase,
      mayorId: this.mayorId,
      round: this.round,
      phaseActiveAt: this.phaseActiveAt,
      phaseEndsAt: this.phaseEndsAt,
      revealDurationMs: this.revealDurationMs,
      timing: this._getTiming(),
      serverNow: Date.now(),
      settings: this.settings,
      configuredRoleTotal: this.getConfiguredRoleTotal(),
      players,
      me,
      aliveCount,
      submittedCount,
      lastMorningSummary: this.lastMorningSummary
        ? {
            ...this.lastMorningSummary,
            spyAnnouncements: this._morningSpyActors
              .filter((s) => !s.onlyForId || s.onlyForId === viewerId)
              .map(({ id, name }) => ({ id, name }))
          }
        : null,
      lastDaySummary: this.lastDaySummary,
      winner: this.winner,
      publicLog: this.publicLog
        .filter((entry) => !entry.onlyForId || entry.onlyForId === viewerId)
        .slice(-25)
        .map(({ round, phase, text, ts }) => ({ round, phase, text, ts })),
      chat: visibleChat.slice(-50)
    };
  }
}

module.exports = {
  ROLE_DEFS,
  NIGHT_PHASES,
  GOOD_ROLE_IDS,
  BAD_ROLE_IDS,
  NEUTRAL_ROLE_IDS,
  isBadRole,
  VampirRoom,
  generateRoomCode,
  defaultSettingsForCount
};
