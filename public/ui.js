'use strict';
// Live view. Player visibility, actions, timings and results come from the server.
function createGameUI({
  send,
  enterRoom,
  leaveCurrentRoom,
  playerAvatarUrl,
  showToast,
  sfx,
  toggleFullscreen,
  openPhotoSourceModal,
  roles,
  getPhoto,
  saveCrest,
  motionChanged,
}) {
  const $ = (id) => document.getElementById(id),
    app = $('app'),
    layer = $('overlay'),
    APP_VERSION = 'v1.1.0';
  const img = (path) => '/assets/' + path + '.webp?v=4';
  const esc = (s) =>
    String(s)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const I = (n, w = 20) =>
    n
      ? `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[n]}</svg>`
      : '';
  const B = (a, t, n = '', c = 'btn', disabled = false) =>
    `<button class="${c}" data-a="${a}" ${disabled ? 'disabled' : ''}>${I(n)}<span>${t}</span></button>`;
  const icon = (a, n, title) =>
    `<button class="icon" data-a="${a}" title="${title}" aria-label="${title}">${I(n)}</button>`;
  const primary = (a, t, n = 'arrow-right', disable = false) => B(a, t, n, 'btn primary', disable);
  const line = `<div class="line" aria-hidden="true"><i></i></div>`;
  const cap = (t) => `<div class="cap">${t}</div>`,
    head = (t, d = '') => `<h1>${t}</h1>${d ? `<p>${d}</p>` : ''}`;
  const list = (a, n, t, d = '', trail = I('chevron-right', 18)) =>
    `<button class="item" data-a="${a}">${I(n, 22)}<span>${t}${d ? `<small>${d}</small>` : ''}</span>${trail}</button>`;
  const team = { good: 'İyi', bad: 'Kötü', neutral: 'Tarafsız' },
    color = { good: 'shield', bad: 'droplet', neutral: 'scale' };
  const badge = (t) => `<span class="badge ${t}">${I(color[t], 14)}${team[t]}</span>`;
  const sounds = () =>
    sfx
      ? icon('sound', sfx.isMuted() ? 'volume-x' : 'volume-2', sfx.isMuted() ? 'Sesi aç' : 'Sesi kapat')
      : '';
  const bar = (title = '', back = 'home', more = 'settings') =>
    `<header>${back ? icon(back, 'arrow-left', 'Geri') : sounds()}<b>${title}</b>${more === 'settings' ? icon('settings', 'settings', 'Ayarlar') : more}</header>`;
  const foot = (s) => `<footer>${s}</footer>`;
  const section = (title, extra = '') => `<div class="section"><h2>${title}</h2>${extra}</div>`;
  const frame = (content, footbar = '', header = '') =>
    header +
    `<div class="scroll"><div class="content">${content}</div></div>` +
    (footbar ? foot(footbar) : '');
  const row = (...parts) => '<div class="row">' + parts.join('') + '</div>';
  const crest = (k, size = 44) =>
    `<i class="crest" style="width:${size}px;height:${size}px;background-position:${((k % 4) * 100) / 3}% ${(Math.floor(k / 4) * 100) / 3}%"></i>`;
  const animal = [
    'Kuzgun',
    'Baykuş',
    'Kurt',
    'Tilki',
    'Geyik',
    'Kedi',
    'Aslan',
    'Tavşan',
    'Kartal',
    'Yaban domuzu',
    'Koç',
    'Yılan',
    'Vaşak',
    'At',
    'Ayı',
    'Güve',
  ];
  const intro = [
    [
      'layers',
      'Rolünü öğren',
      'Kartını sadece sen gör. İyiysen kötüleri bul, kötüysen kimliğini gizle. Tarafsızsan kartındaki hedefi izle.',
    ],
    ['crown', 'Muhtarı seç', 'Bir oyuncuya oy ver. Muhtar tartışmayı yönetir, fazladan oy hakkı yoktur.'],
    ['moon', 'Gece hamleni yap', 'Rolündeki görevi oku, bir hedef seç ve onayla. İstersen pas geç.'],
    [
      'sunrise',
      'Gündüz tartış ve oy ver',
      'Gece raporunu incele. Köyle konuş ve kimden şüphelendiğini oylamada belirt.',
    ],
  ];
  const order = [
    ['lock-keyhole', 'Engelleme', 'Polis ve Kötü Polis bir oyuncuyu durdurur. Seri Katil ve koruma yapan Büyücü/Survivor engellenemez.'],
    ['shield', 'Koruma', 'Survivor kendi kalkanını açar. Büyücüler bir kişiyi korur.'],
    ['swords', 'Saldırı ve çalma', 'Seri Katil, Kötüler, Hırsız ve Bombacı hamlelerini yapar.'],
    ['eye', 'Kurtarma ve bilgi', 'Doktor müdahale eder. Avcı, Gözcü ve İspiyoncu bilgi toplar.'],
  ];
  function tabs(items, v, a) {
    return `<div class="tabs">${items.map(([k, t]) => B(a + ':' + k, t, '', v == k ? 'on' : '')).join('')}</div>`;
  }
  const roleFace = (id) => {
    let r = roles[id];
    return `<div class="tarot ${r.team}"><div class="rim"></div><img src="${img('roles/' + id)}" alt="${r.name}"><div class="under">${badge(r.team)}<h1>${r.name}</h1>${line}<p>${id === 'avci' ? 'Her gece bir kişiyi sorgula. Kötü takımda veya Soytarı olup olmadığını yalnızca sen görürsün.' : r.shortDesc}</p></div></div>`;
  };
  const moves = {
    avci: ['Sorgula', 'Kimi sorgulayacaksın?', 'Bir oyuncu seç. Sonucu sadece sen göreceksin.'],
    doktor: ['Kurtar', 'Kime gideceksin?', 'Ziyaret ettiğin kişi saldırıya uğrarsa onu kurtarırsın.'],
    polis: ['Engelle', 'Kimi engelleyeceksin?', 'Seçtiğin oyuncunun bu geceki hamlesini engelle.'],
    buyucu: ['Koru', 'Kimi koruyacaksın?', 'Kendini de seçebilirsin. Üst üste aynı kişiyi koruyamazsın; Polis korumanı engelleyemez.'],
    gozcu: ['Gözetle', 'Hangi evi izleyeceksin?', 'O eve gece kimlerin gittiğini öğren.'],
    ispiyoncu: [
      'Öğren',
      'Kimin rolünü öğreneceksin?',
      'Bu hakkı oyun boyunca yalnızca bir kez kullanabilirsin.',
    ],
    vampir: ['Saldır', 'Kime saldıracaksın?', 'Kötü takımla konuşup bir hedef seç.'],
    serikatil: ['Saldır', 'Kime saldıracaksın?', 'Kurbanının rolü köyden gizli kalacak.'],
    hirsiz: ['Rolü çal', 'Kimin rolünü çalacaksın?', 'Başarılı olursan oyuna onun rolüyle devam edersin.'],
    survivor: ['Kalkanı kullan', 'Kalkanını açacak mısın?', 'Bu gece sadece kendini koruyabilirsin.'],
    bombaci: ['Yerleştir', 'Nereye bomba koyacaksın?', 'Bir ev seç veya önceden kurduğun bombaları patlat.'],
    patlat: ['Patlat', 'Bombaları patlat?', 'İşaretli evlerdeki bombalar bu gece patlayacak.'],
    soytari: ['Geceyi bekle', 'Gece hamlen yok', 'Amacın gündüz oylamasında kendini köye astırmak. Beklemek için onayla.'],
  };
  const adjust = (id, val) =>
    `<div class="adjust">${icon('adjust:' + id + ':-1', 'minus', 'Azalt')}<b>${val}</b>${icon('adjust:' + id + ':1', 'plus', 'Artır')}</div>`;
  const option = (a, t, yes) => list(a, '', t, '', `<i class="switch ${yes ? 'active' : ''}"></i>`);
  function sheet(title, body, close = 'close') {
    app.inert = true;
    layer.innerHTML = `<div class="shade" data-a="${close}"></div><section class="sheet" role="dialog" aria-label="${title}"><div class="section"><h2>${title}</h2>${icon(close, 'x', 'Kapat')}</div><div class="inside">${body}</div></section>`;
  }

  let state = null,
    page = 'home',
    view = '',
    previous = 'home',
    panel = '',
    filter = 'all',
    group = 'good';
  let selected = null,
    alternate = false,
    editing = false,
    privateMode = false,
    seenChatKeys = new Set(),
    seenRoomKey = '';
  let nickname = '',
    room = '',
    activePlayer = '',
    personalNotes = [];
  const teams = Object.keys(team);
  const members = (t) => Object.values(roles).filter((r) => r.team === t);
  const fixed = (t) => members(t).reduce((n, r) => n + state.settings.fixedRoles[r.id], 0);
  const total = (t) => fixed(t) + state.settings.randomCounts[t];
  const who = (id) => state.players.find((p) => p.id === id);
  const name = (id) => esc(who(id)?.name || '—');
  const shortName = (id) =>
    esc((who(id)?.name || '').length > 12 ? who(id).name.slice(0, 11) + '…' : who(id)?.name || '');
  const openGame = () => state && state.phase !== 'lobby';
  const reduced = () =>
    document.body.classList.contains('reduce') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    document.body.classList.toggle('reduce', localStorage.getItem('kg_min_motion') === '1');
  } catch {}
  const ruleInputs = {
    nightDuration: ['Gece · sn', 15, 180, 5],
    dayDuration: ['Gündüz · sn', 20, 300, 10],
    cardBonusSec: ['Ek kart süresi · sn', 0, 8, 1],
    survivorShields: ['Survivor kalkanı', 1, 5, 1],
  };
  const switches = {
    revealRoleOnDeath: 'Ölenlerin rollerini göster',
    showVotesPublicly: 'Oyları herkese göster',
    singleBadKill: 'Kötüler tek kişiye saldırsın',
  };

  function face(p, size = 42) {
    const src = playerAvatarUrl(p);
    return src
      ? `<i class="photo" style="height:${size}px;width:${size}px"><img src="${src}" alt=""></i>`
      : crest(state.players.indexOf(p) % 16, size);
  }
  function refreshPhoto() {
    const btn = $('btn-landing-avatar');
    if (btn)
      btn.innerHTML =
        (getPhoto()
          ? `<i class="photo entry-photo"><img src="${esc(getPhoto())}" alt=""></i>`
          : crest(0, 84)) + `<b>${I('camera', 16)}</b>`;
  }
  $('crests').innerHTML = animal
    .map((t, i) => `<button aria-label="${t}" data-a="animal:${i}">${crest(i, 54)}</button>`)
    .join('');
  async function chooseCrest(i) {
    const sprite = new Image();
    sprite.src = '/assets/arma.webp';
    try {
      await sprite.decode();
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 192;
      const w = sprite.width / 4,
        h = sprite.height / 4;
      canvas.getContext('2d').drawImage(sprite, (i % 4) * w, Math.floor(i / 4) * h, w, h, 0, 0, 192, 192);
      saveCrest(canvas.toDataURL('image/jpeg', 0.9));
    } catch {
      showToast('Arma yüklenemedi. Lütfen tekrar dene.');
    }
  }
  function home() {
    return (
      bar('', '', icon('settings', 'settings', 'Ayarlar')) +
      `<div class="landing">
<div class="brand"><h1>Kızıl Gece</h1>${cap('VAMPİR & KÖYLÜ')}${line}</div>
<div class="menu">${primary('join', 'Odaya katıl', 'door-open')}${B('create', 'Oda kur', 'plus')}
<nav>${B('how', 'Nasıl oynanır?', 'circle-help', 'text')}${B('guide', 'Roller', 'book-open', 'text')}</nav></div>
<div class="index"><span>${I('users', 16)} 4–16 oyuncu</span><span id="app-version" class="app-version">${APP_VERSION}</span></div></div>`
    );
  }
  function entry() {
    const join = page === 'join';
    return frame(
      `<div class="intro">${cap(join ? 'DAVET' : 'YENİ OYUN')}${head(join ? 'Odaya katıl' : 'Oda kur', join ? 'Arkadaşının paylaştığı kodu gir.' : 'Oda kodunu birazdan arkadaşlarınla paylaşabilirsin.')}</div>
<div class="form"><button id="btn-landing-avatar" class="avatar" data-a="avatar" aria-label="Profil fotoğrafı"></button>${B('avatar', 'Avatarı değiştir', '', 'text')}
<form id="form-entry"><label>Oyuncu adın<input id="input-name" maxlength="20" value="${esc(nickname)}" autocomplete="nickname" required placeholder="Adını yaz"></label>
${join ? `<label>Oda kodu<input id="input-room-code" maxlength="5" class="code" placeholder="5 karakter" autocomplete="off" required value="${esc(room)}"></label>` : `<aside>${I('users')}4–16 oyuncu · Kurucu sensin</aside>`}</form></div>`,
      `<button id="btn-submit-entry" class="btn primary" form="form-entry" type="submit">${I('arrow-right')} ${join ? 'Lobiye katıl' : 'Odayı oluştur'}</button>`,
      bar('', 'home', sounds()),
    );
  }
  function guide() {
    return frame(
      `<div class="intro">${head('Rol rehberi')}</div>${list('order', 'moon', 'Gece sırası', 'Hamleler hangi sırayla işliyor?')}
${tabs([['all', 'Tümü'], ...Object.entries(team)], filter, 'filter')}<div class="roles">
${Object.values(roles)
  .filter((r) => filter === 'all' || r.team === filter)
  .map(
    (r) =>
      `<button data-a="detail:${r.id}"><img src="${img('roles/' + r.id)}" alt=""><span>${r.name}</span>${badge(r.team)}</button>`,
  )
  .join('')}</div>`,
      '',
      bar(Object.keys(roles).length + ' rol', 'back'),
    );
  }
  function lessons() {
    const first = page === 'how';
    return frame(
      `<div class="intro">${cap(first ? 'İLK OYUN' : 'ROL REHBERİ')}${head(first ? 'Nasıl oynanır?' : 'Gece sırası')}</div>
<div class="steps">${(first ? intro : order).map(([i, t, d], j) => `<article><b>${I(i, 23)}</b><div><h3>${j + 1}. ${t}</h3><p>${d}</p></div></article>`).join('')}</div>
${first ? '<p>Bir taraf kazanana kadar gece ve gündüz sırayla devam eder.</p>' : ''}`,
      primary(first ? 'back' : 'guide', first ? 'Anladım' : 'Rollere dön', 'check'),
      bar('', first ? 'back' : 'guide'),
    );
  }
  const chatKey = (m) => m.id || `${m.ts || 0}:${m.senderId || m.senderName || ''}:${m.text}`;
  const chatStorageKey = (rk) => 'kg_chat_seen_' + rk;
  function loadSeenChat(rk) {
    try {
      const raw = sessionStorage.getItem(chatStorageKey(rk));
      if (!raw) return null;
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : null;
    } catch {
      return null;
    }
  }
  function saveSeenChat(rk, keys) {
    if (!rk || rk === ':') return;
    try {
      sessionStorage.setItem(chatStorageKey(rk), JSON.stringify(Array.from(keys).slice(-150)));
    } catch {}
  }
  function syncChatTracking(prev, next) {
    const chat = Array.isArray(next?.chat) ? next.chat : [];
    const rk = `${next?.code || ''}:${next?.me?.id || ''}`;
    let dirty = false;
    if (rk !== seenRoomKey) {
      seenRoomKey = rk;
      const saved = rk !== ':' ? loadSeenChat(rk) : null;
      if (saved !== null) {
        seenChatKeys = new Set(saved);
      } else {
        seenChatKeys = new Set(chat.map(chatKey));
        dirty = true;
      }
    }
    if (prev && prev.phase === 'lobby' && next.phase !== 'lobby' && chat.length === 0) {
      seenChatKeys = new Set();
      dirty = true;
    }
    if (prev?.code === next.code && prev.me?.alive && next.me && !next.me.alive) {
      for (const m of chat) {
        if (m.deadOnly) {
          seenChatKeys.add(chatKey(m));
          dirty = true;
        }
      }
    }
    if (prev?.code === next.code && prev.phase !== 'ended' && next.phase === 'ended') {
      for (const m of chat) {
        if (m.vampOnly || m.deadOnly) {
          seenChatKeys.add(chatKey(m));
          dirty = true;
        }
      }
    }
    if (next?.me?.id) {
      for (const m of chat) {
        if (m.senderId === next.me.id) {
          const k = chatKey(m);
          if (!seenChatKeys.has(k)) {
            seenChatKeys.add(k);
            dirty = true;
          }
        }
      }
    }
    if (dirty) saveSeenChat(rk, seenChatKeys);
  }
  function unreadChatCount() {
    if (!Array.isArray(state?.chat) || !state.chat.length || panel === 'chat') return 0;
    const myId = state.me?.id;
    let count = 0;
    for (const m of state.chat) {
      if (myId && m.senderId === myId) continue;
      if (!seenChatKeys.has(chatKey(m))) count++;
    }
    return count;
  }
  function chatBadgeHtml(n = unreadChatCount()) {
    return n > 0
      ? `<b class="chat-badge" aria-label="${n} okunmamış mesaj">${n > 99 ? '99+' : n}</b>`
      : '';
  }
  function chatBtn() {
    const n = unreadChatCount();
    return `<button class="text${n ? ' has-unread' : ''}" data-a="chat">${I('message-circle')}<span>Sohbet</span>${chatBadgeHtml(n)}</button>`;
  }
  function syncChatButtons() {
    const n = unreadChatCount();
    const badge = chatBadgeHtml(n);
    document.querySelectorAll('[data-a="chat"]').forEach((el) => {
      el.classList.toggle('has-unread', n > 0);
      el.querySelector('.chat-badge')?.remove();
      if (badge) el.insertAdjacentHTML('beforeend', badge);
    });
    document.querySelectorAll('[data-a="tab:chat"] span').forEach((el) => {
      el.innerHTML = 'Sohbet' + badge;
    });
  }
  function markChatRead() {
    if (Array.isArray(state?.chat)) {
      let dirty = false;
      for (const m of state.chat) {
        const k = chatKey(m);
        if (!seenChatKeys.has(k)) {
          seenChatKeys.add(k);
          dirty = true;
        }
      }
      if (dirty) saveSeenChat(seenRoomKey, seenChatKeys);
    }
    document.querySelectorAll('[data-a="chat"]').forEach((el) => {
      el.classList.remove('has-unread');
      el.querySelector('.chat-badge')?.remove();
    });
    document.querySelectorAll('[data-a="tab:chat"] span').forEach((el) => {
      el.textContent = 'Sohbet';
    });
    app.lastPaint = '';
  }
  function lobby() {
    const { players, me, code, configuredRoleTotal } = state,
      n = players.length,
      host = me.isHost;
    const ready = n >= 4 && n === configuredRoleTotal;
    return frame(
      `<div class="invite">${cap('ODA KODU')}<button id="lobby-room-code" data-a="copy" aria-label="Kodu kopyala">${esc(code)} ${I('copy', 19)}</button>
<div>${B('invite', 'Davet bağlantısı', 'link-2', 'text')}</div></div>
${section('Oyuncular', row(`<strong>${n} / 16</strong>`, host && n < 16 ? B('bot', 'Bot', 'plus', 'text') : ''))}
<div id="lobby-players-list" class="people ${n > 10 ? 'dense' : ''}">${players
        .map((p) => {
          const mine = p.id === me.id,
            offline = !p.isBot && !p.connected,
            manage = host && !mine;
          let label = offline ? 'Çevrimdışı' : p.isHost ? 'Kurucu' : p.ready ? 'Hazır' : 'Bekliyor';
          return `<button class="person" data-a="${mine ? 'avatar' : 'manage:' + p.id}" ${!mine && !host ? 'disabled' : ''} title="${esc(p.name)}">${face(p, n > 10 ? 32 : 42)}
<span>${esc(p.name)}${mine ? ' · Sen' : ''}${p.isBot ? '' : `<small class="${offline ? 'bad' : p.isHost ? 'gold' : p.ready ? 'good' : ''}">${p.isHost ? I('crown', 13) : p.ready && !offline ? I('check', 13) : ''}${label}</small>`}</span>${manage ? '<i class="dots">⋮</i>' : ''}</button>`;
        })
        .join('')}</div>
<div class="box">${list(host ? 'config' : 'overview', 'settings', host ? 'Oyun ayarları' : 'Oda kuralları', teams.map((t) => total(t) + ' ' + team[t].toLocaleLowerCase('tr')).join(' · '))}${host ? '' : list('how', 'circle-help', 'İlk kez mi oynuyorsun?', 'Dört adımda oyunu öğren')}</div>
${!host ? '<p class="hint">Kurucunun oyunu başlatması bekleniyor.</p>' : ''}`,
      row(chatBtn(), B('guide', 'Roller', 'book-open', 'text')) +
        (host
          ? primary(
              'start',
              n < 4 ? 'En az 4 oyuncu gerekli' : ready ? 'Oyunu başlat' : 'Rol sayısını eşitle',
              'play',
              !ready,
            )
          : primary('ready', me.ready ? 'Hazırım · Vazgeç' : 'Hazırım', 'check')),
      bar('Lobi', 'leave'),
    );
  }
  function overview() {
    const s = state.settings;
    const times = Object.entries(ruleInputs)
      .map(([k, [label]]) => row(label, String(s[k])))
      .join('');
    const rules = Object.entries(switches)
      .map(([k, label]) => row(label, s[k] ? 'Açık' : 'Kapalı'))
      .join('');
    return (
      '<div class="box">' +
      times +
      rules +
      '</div>' +
      teams
        .map((t) => {
          const fixedList = members(t)
            .filter((r) => s.fixedRoles[r.id])
            .map((r) => r.name + ' × ' + s.fixedRoles[r.id]);
          const poolList = s.randomPool[t].map((id) => roles[id].name);
          return (
            section(team[t], String(total(t))) +
            (fixedList.length ? '<p>Sabit · ' + fixedList.join(', ') + '</p>' : '') +
            (s.randomCounts[t]
              ? '<p>' + s.randomCounts[t] + ' rastgele · ' + poolList.join(', ') + '</p>'
              : '')
          );
        })
        .join('')
    );
  }
  function config() {
    const n = state.players.length,
      count = state.configuredRoleTotal,
      settings = state.settings,
      rule = page === 'rules';
    let warn = '';
    if (n !== count) warn = 'Başlamak için oyuncu sayısı ile rol sayısını eşitle.';
    else if (!settings.singleBadKill && total('bad') > (n <= 6 ? 1 : n <= 11 ? 2 : 3))
      warn = 'Bağımsız saldırı için kötü sayısı yüksek. Otomatik dengelemeyi deneyebilirsin.';
    else if (total('good') <= total('bad')) warn = 'İyi sayısı az. Oyun erken bitebilir.';
    else if (!total('bad')) warn = 'Destede en az bir kötü, Seri Katil ya da Bombacı bulunmalı.';
    const distribution = teams
      .map((t) =>
        row(
          `<div>${badge(t)}<small>${fixed(t)} sabit · ${settings.randomCounts[t]} rastgele</small></div>`,
          adjust(t, total(t)),
        ),
      )
      .join('');
    return frame(
      `<div class="intro">${cap(rule ? 'ODA AYARLARI' : 'KURUCU')}${head(rule ? 'Süre ve kurallar' : 'Oyun ayarları', 'Değişiklikler anında kaydedilir.')}</div>` +
        (rule
          ? `<div class="box">${Object.entries(ruleInputs)
              .map(([k, [t, lo, hi]]) =>
                row(
                  t,
                  `<div class="adjust">${icon('adjust:' + k + ':-1', 'minus', 'Azalt')}<input type="number" inputmode="numeric" data-rule="${k}" aria-label="${t}" min="${lo}" max="${hi}" value="${settings[k]}">${icon('adjust:' + k + ':1', 'plus', 'Artır')}</div>`,
                ),
              )
              .join('')}</div>
<div class="box">${Object.entries(switches)
              .map(([k, t]) => option('toggle:' + k, t, settings[k]))
              .join('')}</div>`
          : `${section('Rol dağılımı', count + ' / ' + n)}<div class="box">${distribution}${B('balance', 'Otomatik dengele', 'sparkles', 'text')}</div>${warn ? '<p class="warn">' + warn + '</p>' : ''}
<div class="box">${list('pool', 'layers', 'Rol havuzunu düzenle', 'Sabit adetler ve rastgele seçim')}${list('rules', 'timer', 'Süre ve kurallar', settings.nightDuration + ' sn gece · ' + settings.dayDuration + ' sn gündüz')}</div>`),
      primary(rule ? 'config' : 'lobby', 'Tamam', 'check'),
      bar('', rule ? 'config' : 'lobby', sounds()),
    );
  }
  function pool() {
    const { randomCounts, randomPool, fixedRoles } = state.settings;
    return (
      tabs(Object.entries(team), group, 'group') +
      `<div class="poolhead">${total(group)} ${team[group].toLocaleLowerCase('tr')}　·　${fixed(group)} sabit　·　${randomCounts[group]} rastgele</div>
<p class="hint">İşaretli roller çekilişe girer. Artı ve eksi ile sabit adedi belirle.</p>` +
      members(group)
        .map((r) => {
          const active = randomPool[group].includes(r.id);
          return `<div class="poolrow"><button class="poolpick" data-a="include:${r.id}" aria-pressed="${active}">${I(active ? 'circle-check' : 'circle-minus', 19)}<img class="thumb" src="${img('roles/' + r.id)}" alt="">${r.name}</button>${adjust(r.id, fixedRoles[r.id])}</div>`;
        })
        .join('') +
      primary('close', 'Tamam', 'check')
    );
  }
  function patch(settings) {
    if (state?.me.isHost && state.phase === 'lobby') send({ type: 'update_settings', settings });
  }
  function adjustRule(k, d) {
    const s = state.settings;
    if (ruleInputs[k]) {
      const [, lo, hi, inc] = ruleInputs[k];
      return patch({ [k]: Math.max(lo, Math.min(hi, s[k] + d * inc)) });
    }
    if (teams.includes(k)) {
      if (d > 0 && state.configuredRoleTotal >= Math.max(4, state.players.length))
        return showToast('Önce başka takımdan bir rol azalt.');
      if (d < 0 && !s.randomCounts[k]) return showToast('Önce sabit rol sayısını azalt.');
      return patch({ randomCounts: { [k]: s.randomCounts[k] + d } });
    }
    const t = roles[k].team;
    if (d < 0 && !s.fixedRoles[k]) return;
    if (d > 0 && !s.randomCounts[t]) return showToast('Önce takım için rastgele bir yer aç.');
    patch({ fixedRoles: { [k]: s.fixedRoles[k] + d }, randomCounts: { [t]: s.randomCounts[t] - d } });
  }

  // Keep the intended action separate from the server-confirmed action.
  function intent() {
    const { me, phase, settings } = state;
    if (!me.alive)
      return {
        title: 'Köyü izliyorsun',
        help: 'Elendin. Yalnızca elenenlerle yazışabilirsin.',
        readOnly: true,
      };
    if (phase === 'mayor')
      return {
        title: 'Muhtarı seç',
        help: 'Tartışmayı yönetecek kişiyi seç. Kendine de oy verebilirsin.',
        allowSelf: true,
        label: 'Oy ver',
      };
    if (phase === 'day')
      return {
        title: settings.showVotesPublicly ? 'Kimden şüpheleniyorsun?' : 'Gizli oylama',
        help: 'Köyle konuş. En çok oyu alan asılır. Eşitlikte kimse elenmez.',
        allowSelf: true,
        label: 'Oy ver',
      };
    const dual = me.actionType === 'bad_dual',
      bombing = me.actionType === 'bomb_or_detonate',
      passive = me.actionType === 'none';
    const ability = dual && !alternate;
    const kind = dual
      ? ability
        ? roles[me.roleId].baseRole
        : 'vampir'
      : bombing && alternate
        ? 'patlat'
        : me.roleId;
    let [label, title, help] = moves[kind] || ['Onayla', me.actionLabel, 'Bir oyuncu seç.'];
    const bombs = state.players.filter((p) => p.alive && me.plantedBombs.includes(p.id));
    const type = passive
      ? 'skip'
      : dual
        ? ability
          ? 'ability'
          : 'kill'
        : bombing
          ? alternate
            ? 'detonate'
            : 'bomb'
          : me.actionType === 'shield_or_skip'
            ? 'shield'
            : 'target';
    const exhausted = (kind === 'ispiyoncu' && !me.spyUsesLeft) || (type === 'shield' && !me.shieldsLeft);
    if (exhausted)
      help = dual
        ? 'Hakkın kalmadı. Saldırabilir ya da pas geçebilirsin.'
        : 'Hakkın kalmadı. Pas geçebilirsin.';
    if (kind === 'ispiyoncu' && !exhausted) help = 'Rol öğrenmek için oyun boyunca tek hakkın var.';
    if (settings.singleBadKill && me.roleTeam === 'bad' && kind === 'vampir')
      help = 'Kötü takımın en çok oy verdiği kişiye tek saldırı yapılır.';
    if (bombing)
      help = alternate
        ? 'İşaretli evlerdeki tüm bombalar patlayacak.'
        : bombs.length
          ? 'Bir ev seç veya kurduğun bombaları patlat.'
          : 'Önce bir eve bomba yerleştir.';
    const actions =
      dual || bombing
        ? tabs(
            [
              ['first', dual ? moves[roles[me.roleId].baseRole][0] : 'Yerleştir'],
              ['second', dual ? 'Saldır' : 'Patlat (' + bombs.length + ')'],
            ],
            alternate ? 'second' : 'first',
            'verb',
          )
        : '';
    return {
      label,
      title,
      help,
      actions,
      kind,
      type,
      bombs,
      exhausted,
      allowSelf: me.actionType === 'target_any' || (ability && me.allowSelfAbility),
      solo: type === 'detonate' || type === 'shield' || passive,
    };
  }
  function canSelect(p, act) {
    if (!p?.alive || act.readOnly || act.solo || act.exhausted || (!act.allowSelf && p.id === state.me.id))
      return false;
    if (act.kind === 'polis' && state.me.lastBlockedTargetId === p.id) return false;
    if (act.kind === 'buyucu' && state.me.lastProtectedTargetId === p.id) return false;
    return true;
  }
  const publicVotes = () =>
    state.phase === 'mayor' || (state.phase === 'day' && state.settings.showVotesPublicly);
  function playerCard(p, act, locked) {
    const { players, me, phase, lastMorningSummary } = state;
    const night = phase === 'night',
      mine = p.id === me.id,
      marked = p.id === selected;
    const tags = [];
    if (mine) tags.push('Sen');
    if (p.isMayor) tags.push(I('crown', 13) + ' Muhtar');
    if (!p.alive) {
      const bombed =
        lastMorningSummary?.round === state.round &&
        lastMorningSummary.deaths.some((d) => d.id === p.id && d.bombed);
      tags.push(bombed ? 'Patladı' : 'Elendi');
    }
    if (!privateMode && p.revealedRole)
      tags.push(
        roles[p.revealedRole].name +
          (p.revealedDisplayRole ? ' (' + roles[p.revealedDisplayRole].name + ')' : ''),
      );
    if (p.revealedRoleUnknown) tags.push('Bilinmiyor');
    if (publicVotes() && p.alive)
      tags.push(players.filter((x) => x.alive && x.voteTarget === p.id).length + ' oy');
    if (night && p.alive && !privateMode) {
      if (p.id === me.lastProtectedTargetId) tags.push('Dün korundu');
      if (p.id === me.lastBlockedTargetId) tags.push('Dün engellendi');
      if (me.roleId === 'bombaci' && me.plantedBombs.includes(p.id)) tags.push('Bomba var');
      if (me.roleTeam === 'bad' && me.alive) {
        let votes = 0;
        for (const ally of players.filter((a) => a.alive)) {
          const target = ally.id === me.id ? me.currentNightAction?.targetId : ally.vampTargetId;
          const type = ally.id === me.id ? me.currentNightAction?.type : ally.vampActionType;
          if (target === p.id) {
            const kill =
              type === 'kill' ||
              (type === 'target' && (ally.id === me.id ? me.roleId : ally.revealedRole) === 'vampir');
            if (kill) votes++;
            if (ally.id !== me.id) tags.push(shortName(ally.id) + (kill ? ' · Saldırı' : ' · Yetenek'));
          } else if (ally.id !== me.id && !target && ally.vampPreviewTargetId === p.id)
            tags.push(shortName(ally.id) + ' bakıyor');
        }
        if (state.settings.singleBadKill && votes) tags.push('Ortak oy · ' + votes);
      }
    }
    const done = p.hasSubmittedNight || p.hasVotedDay;
    return `<button class="person ${marked ? 'marked' : ''} ${p.alive ? '' : 'gone'}" title="${esc(p.name)}" data-a="pick:${p.id}" data-player-id="${p.id}" ${!canSelect(p, act) || locked ? 'disabled' : ''} aria-pressed="${marked}">
${face(p, players.length > 10 ? 32 : 42)}<span>${esc(p.name)}<small class="${p.isMayor ? 'gold' : ''}">${tags.join(' · ')}</small></span>${marked ? I('circle-check', 18) : done ? '<i class="ready" title="Seçimini yaptı"></i>' : ''}</button>`;
  }
  function board() {
    const { phase, me, round, players, submittedCount, aliveCount } = state;
    const night = phase === 'night',
      mayor = phase === 'mayor',
      act = intent();
    const submitted = night ? me.currentNightAction : me.currentVote;
    const locked = submitted && !editing;
    const pass = night ? submitted?.type === 'skip' : submitted === 'skip';
    const progress = `<small>${submittedCount} / ${aliveCount} ${night ? 'hazır' : 'oy'}</small>`;
    let buttons = '';
    if (locked) {
      const target = night ? submitted.targetId : submitted;
      const label = pass
        ? me.actionType === 'none' && !privateMode && night
          ? 'Geceyi bekliyorsun'
          : 'Pas geçtin'
        : privateMode
          ? 'Seçimin kaydedildi'
          : night
            ? { shield: 'Kalkanını açtın', detonate: 'Patlatmayı seçtin' }[submitted.type] ||
              name(target) + ' · ' + act.label
            : name(target) + ' için oy verdin';
      buttons = `<div class="confirmation">${I('circle-check')}<span>${label}</span>${B('edit', 'Değiştir', 'rotate-ccw', 'text')}</div>`;
    } else if (!act.readOnly) {
      const skip = publicVotes()
        ? 'Pas · ' + players.filter((p) => p.alive && p.voteTarget === 'skip').length
        : 'Pas geç';
      const label = privateMode ? 'Onayla' : act.label;
      const disabled =
        act.exhausted ||
        (act.solo ? act.type === 'detonate' && !act.bombs.length : !canSelect(who(selected), act));
      buttons = row(
        B('pass', skip),
        primary(
          'commit',
          (selected ? shortName(selected) + ' · ' : '') + label,
          night ? 'crosshair' : 'vote',
          disabled,
        ),
      );
    }
    const nav = row(
      B('myrole', 'Rolüm', privateMode ? 'eye-off' : 'eye', 'text'),
      B('journal', 'Günlük', 'scroll-text', 'text'),
      chatBtn(),
    );
    const header = `<header>${icon('settings', 'settings', 'Ayarlar')}<b id="phase-title">${mayor ? 'Muhtar seçimi' : round + (night ? '. Gece' : '. Gün · Konsey')}</b><strong id="timer-text">--:--</strong></header><div class="track"><i id="timer-fill"></i></div>`;
    const veil = privateMode && night && !act.readOnly;
    const task = `<div class="task">${I(mayor ? 'crown' : night ? 'moon' : 'sun', 30)}${head(veil ? 'Gece hamlesi' : act.title, veil ? 'Rolün gizli. Ayrıntılar için Rolüm’e dokun.' : act.help)}</div>`;
    const solo = act.solo && !veil;
    const body = solo
      ? `<div class="solo">${act.type === 'shield' ? I('shield-check', 52) + '<h2>' + me.shieldsLeft + ' kalkan kaldı</h2>' : act.type === 'detonate' ? I('bomb', 44) + '<h2>' + act.bombs.map((p) => esc(p.name)).join(', ') + '</h2>' : I('drama', 52) + '<h2>Gündüz konseyini bekle</h2>'}${progress}</div>`
      : `<div id="village-grid" class="people ${players.length > 10 ? 'dense' : ''}">${players.map((p) => playerCard(p, act, locked)).join('')}</div>`;
    let summary = '';
    if (!mayor) {
      const d = state.lastDaySummary,
        m = state.lastMorningSummary;
      const result = night
        ? d && d.round === round - 1
          ? d.lynched
            ? esc(d.lynched.name) + ' asıldı.'
            : 'Kimse asılmadı.'
          : ''
        : m?.round === round
          ? m.deaths.length
            ? 'Gece kaybı · ' + m.deaths.map((x) => esc(x.name)).join(', ')
            : 'Gece kimse ölmedi.'
          : '';
      if (result)
        summary = `<div class="summary-note">${result}${!night && me.lastPrivateResult && !privateMode ? '<small>' + esc(me.lastPrivateResult) + '</small>' : ''}</div>`;
    }
    const votes = publicVotes() ? B('votes', 'Oy dökümü', 'vote', 'text') : '';
    const heading = solo ? '' : section('Köy meydanı', row(votes, progress));
    const info = summary
      ? `<button class="round-note" data-a="summary">${summary}${I('chevron-right', 16)}</button>`
      : '';
    return (
      header +
      `<div class="board-head">${task}${(!veil && !locked && act.actions) || ''}${heading}</div>
      <div class="scroll board-list" tabindex="0" role="region" aria-label="${solo ? 'Hamle' : 'Oyuncular'}">${body}</div>` +
      foot(info + buttons + nav)
    );
  }
  function end() {
    const { players, me, winner, round } = state;
    const won = (p) => winner.winners.includes(p.id);
    const portraits = players
      .filter(won)
      .slice(0, 3)
      .map((p) => `<img src="${img('roles/' + p.revealedRole)}" alt="${esc(p.name)}">`)
      .join('');
    return frame(
      `<div class="result ${winner.team}${winner.winnerRole ? ' role-' + esc(winner.winnerRole) : ''}">${cap(round + '. TUR · OYUN SONU')}<div class="trio">${portraits ? portraits + '<b>' + I('crown', 31) + '</b>' : I('scale', 74)}</div>
${head(esc(winner.title), esc(winner.reason))}</div>
${section('Tüm roller', B('log', 'Tur özeti', 'scroll-text', 'text'))}
<div class="results">${players
        .map((p) => {
          const r = roles[p.revealedRole];
          return `<button class="${won(p) ? 'won' : ''}" data-a="detail:${p.revealedRole}">${face(p, 32)}<span>${esc(p.name)}<small class="${r.team}">${r.name}${p.revealedDisplayRole ? ' (' + roles[p.revealedDisplayRole].name + ')' : ''}</small></span>${won(p) ? I('crown', 16) : ''}</button>`;
        })
        .join('')}</div>
${me.isHost ? '' : '<p class="hint">Yeni oyun için kurucu bekleniyor.</p>'}`,
      row(chatBtn(), B('guide', 'Roller', 'book-open', 'text')) +
        row(
          B('leave', 'Ana menü'),
          me.isHost ? primary('restart', 'Lobiye dön', 'rotate-ccw') : B('log', 'Günlük', 'scroll-text'),
        ),
      bar('', null),
    );
  }
  function choose(id) {
    selected = id;
    if (state.phase === 'night' && state.me.roleTeam === 'bad') send({ type: 'night_preview', targetId: id });
    paint();
  }
  function submit(skip) {
    const { me, phase } = state,
      act = intent();
    if (!me.alive || phase === 'ended') return;
    if (!skip && (act.exhausted || (!act.solo && !canSelect(who(selected), act)))) return;
    editing = false;
    if (phase === 'night') {
      const action = skip
        ? { type: 'skip' }
        : act.solo
          ? { type: act.type }
          : { type: act.type, targetId: selected };
      send({ type: 'night_action', action });
    } else send({ type: 'day_vote', targetId: skip ? 'skip' : selected });
  }

  function roleInfo() {
    const { me, players } = state;
    let lines = [];
    if (!me.alive) lines.push('Elendin. Tüm rolleri görebilirsin. Masaya ipucu verme.');
    if (me.wasDeli && me.disguiseRoleId)
      lines.push('Kendini ' + roles[me.disguiseRoleId].name + ' sanıyordun.');
    if (me.roleTeam === 'bad')
      lines.push(
        'Takımın · ' +
          (players
            .filter((p) => p.id !== me.id && roles[p.revealedRole]?.team === 'bad')
            .map((p) => esc(p.name) + ' (' + roles[p.revealedRole].name + ')')
            .join(', ') || 'Tek başınasın.'),
      );
    if (me.roleId.includes('ispiyoncu')) lines.push('Rol öğrenme hakkı · ' + me.spyUsesLeft);
    if (me.roleId === 'survivor') lines.push('Kalan kalkan · ' + me.shieldsLeft);
    if (me.roleId === 'buyucu')
      lines.push('Not · Evden çıkmadan büyü yaptığın için Polis kapına gelse bile rolünü kullanmanı engelleyemez.');
    if (me.roleId === 'kotu_buyucu')
      lines.push('Not · Koruma büyüsü yaparken evden çıkmadığın için Polis seni engelleyemez (saldırıya çıkarsan engellenirsin).');
    if (me.roleId === 'soytari')
      lines.push('Hedefin · Gündüz oylamasında kendini köye astır (kendine de oy verebilirsin). Gece ölürsen kazanamazsın; Avcı seni Kötü görür.');
    if (me.roleId === 'bombaci')
      lines.push(
        'Bombalı evler · ' +
          (me.plantedBombs
            .filter((id) => who(id)?.alive)
            .map(name)
            .join(', ') || 'Yok'),
      );
    return (
      roleFace(me.roleId) +
      lines.map((l) => '<p class="hint">' + l + '</p>').join('') +
      primary('hide', 'Rolümü gizle', 'eye-off') +
      (privateMode ? B('show', 'Hamle ayrıntılarını göster', 'eye', 'text') : '')
    );
  }
  function journal(tab) {
    const { phase, me } = state,
      night = phase === 'night' && me.alive;
    const nav =
      phase === 'lobby'
        ? ''
        : tabs(
            [
              ['chat', 'Sohbet' + chatBadgeHtml()],
              ['journal', 'Notlarım'],
              ['log', 'Günlük'],
            ],
            tab,
            'tab',
          );
    const input = `<form id="message-form"><input id="message" maxlength="240" autocomplete="off" placeholder="${tab === 'chat' ? 'Mesaj yaz…' : 'Not ekle…'}"><button aria-label="Kaydet" class="icon" type="submit">${I(tab === 'chat' ? 'send' : 'plus')}</button></form>`;
    if (tab === 'chat') {
      const locked = night && me.roleTeam !== 'bad';
      const title =
        phase === 'lobby'
          ? 'Lobi sohbeti'
          : night
            ? locked
              ? 'Gece sohbet kapalı'
              : 'Kötü takım · Gizli'
            : !me.alive && phase !== 'ended'
              ? 'Yalnızca elenenler'
              : 'Köy sohbeti';
      return (
        nav +
        cap(title) +
        '<div id="messages" aria-live="polite"></div>' +
        (locked ? '<p>Gece sadece kötü takım kendi arasında yazışabilir.</p>' : input)
      );
    }
    const notes = tab === 'journal',
      entries = notes ? [...me.privateNotes, ...personalNotes] : state.publicLog;
    return (
      nav +
      (notes ? '<p class="hint">Bu notları yalnızca sen görebilirsin.</p>' + input : '') +
      (entries.length
        ? entries
            .slice()
            .reverse()
            .map((n) => `<p>${notes ? '<strong>' + n.round + '. tur · </strong>' : ''}${esc(n.text)}</p>`)
            .join('')
        : '<p>Henüz kayıt yok.</p>')
    );
  }
  function messages() {
    const el = $('messages');
    if (!el) return;
    const bottom = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
    const html =
      state.chat
        .map(
          (m) =>
            `<article><span><strong>${m.deadOnly ? 'Hayalet · ' : m.vampOnly ? 'Fısıltı · ' : ''}${esc(m.senderName)}</strong><p>${esc(m.text)}</p></span></article>`,
        )
        .join('') || '<p>İlk mesajı sen yaz.</p>';
    if (el.innerHTML !== html) el.innerHTML = html;
    if (bottom) el.scrollTop = el.scrollHeight;
    markChatRead();
  }
  function open(key, v) {
    panel = key;
    switch (key) {
      case 'summary':
        sheet('Tur bilgisi', app.querySelector('.summary-note').innerHTML);
        break;
      case 'chat':
      case 'journal':
      case 'log':
        sheet(state.phase === 'lobby' ? 'Lobi sohbeti' : 'Köy defteri', journal(key));
        messages();
        break;
      case 'pool':
        sheet('Rol havuzu', pool());
        break;
      case 'overview':
        sheet('Oda kuralları', overview());
        break;
      case 'votes':
        if (publicVotes())
          sheet(
            'Kim kime oy verdi?',
            state.players
              .filter((p) => p.alive)
              .map((p) =>
                row(
                  face(p, 32),
                  esc(p.name),
                  I('arrow-right', 15),
                  p.voteTarget === 'skip' ? 'Pas' : name(p.voteTarget),
                ),
              )
              .join(''),
          );
        break;
      case 'manage':
        activePlayer = v;
        sheet('Oyuncu işlemleri', row(face(who(v)), name(v)) + list('kick', 'log-out', 'Odadan çıkar'));
        break;
      case 'kick':
        sheet(
          'Oyuncuyu çıkar?',
          '<p>' +
            name(activePlayer) +
            ' bu masadan ayrılacak.</p>' +
            row(B('close', 'Vazgeç'), primary('remove', 'Çıkar', 'log-out')),
        );
        break;
      case 'pass':
        sheet(
          'Pas geçmek istiyor musun?',
          '<p>' +
            (state.phase === 'night' ? 'Bu gece hamle yapmayacaksın.' : 'Bu tur kimseye oy vermeyeceksin.') +
            '</p>' +
            row(B('close', 'Vazgeç'), primary('skip', 'Pas geç', 'check')),
        );
        break;
      case 'myrole':
        sheet('Sadece sana özel', roleInfo());
        break;
      case 'detail':
        sheet('Rol kartı', roleFace(v) + primary('close', 'Kapat', 'check'));
        break;
      case 'settings':
        sheet(
          'Ayarlar',
          (sfx ? option('sound', 'Ses ve müzik', !sfx.isMuted()) : '') +
            option('motion', 'Hareketi azalt', reduced()) +
            list('full', 'maximize', document.fullscreenElement ? 'Tam ekrandan çık' : 'Tam ekran') +
            (state?.phase === 'lobby' ? list('avatar', 'camera', 'Profil fotoğrafı') : '') +
            list('guide', 'book-open', 'Rol rehberi') +
            (openGame() && state.me.isHost ? list('restart', 'rotate-ccw', 'Lobiye dön') : '') +
            (state && (!openGame() || !state.me.isHost || state.phase === 'ended')
              ? list('leave', 'log-out', 'Odadan ayrıl')
              : ''),
        );
        break;
      case 'leave':
        sheet(
          'Odadan ayrıl?',
          `<p>${openGame() && state.phase !== 'ended' && state.me.alive ? 'Ayrılırsan ölü sayılacaksın.' : 'Ana menüye döneceksin.'}</p>` +
            row(B('close', 'Vazgeç'), primary('quit', 'Ayrıl', 'log-out')),
        );
        break;
      case 'restart':
        sheet(
          'Lobiye dön?',
          '<p>Mevcut oyun herkes için sona erecek. Oda korunacak.</p>' +
            row(B('close', 'Vazgeç'), primary('return', 'Lobiye dön', 'rotate-ccw')),
        );
        break;
    }
  }
  function close() {
    panel = '';
    layer.replaceChildren();
    app.inert = !$('event-stage').classList.contains('hidden');
  }
  async function copy(link) {
    const value = link ? location.origin + '/?room=' + state.code : state.code;
    try {
      await navigator.clipboard.writeText(value);
      showToast(link ? 'Davet bağlantısı kopyalandı.' : 'Kod kopyalandı.', 'success');
    } catch {
      prompt('Kopyala', value);
    }
  }
  function setPage(next) {
    close();
    page = next;
    paint();
  }
  function act(action) {
    const [a, v, d] = action.split(':');
    switch (a) {
      case 'close':
        return close();
      case 'sound':
        sfx.toggleMute();
        if (panel === 'settings') open('settings');
        document.querySelectorAll('[data-a="sound"].icon').forEach((el) => (el.outerHTML = sounds()));
        return;
      case 'motion':
        document.body.classList.toggle('reduce');
        try {
          localStorage.setItem('kg_min_motion', document.body.classList.contains('reduce') ? '1' : '0');
        } catch {}
        motionChanged(reduced());
        return open('settings');
      case 'full':
        close();
        return toggleFullscreen();
      case 'avatar':
        close();
        return openPhotoSourceModal();
      case 'animal':
        return chooseCrest(+v);
      case 'create':
      case 'join':
      case 'config':
      case 'rules':
      case 'lobby':
      case 'home':
      case 'order':
        return setPage(a);
      case 'how':
      case 'guide':
        if (!['guide', 'how', 'order'].includes(page)) previous = page;
        return setPage(a);
      case 'back':
        return setPage(previous);
      case 'filter':
        filter = v;
        return paint();
      case 'copy':
      case 'invite':
        return copy(a === 'invite');
      case 'bot':
        return send({ type: 'add_bot' });
      case 'ready':
        return send({ type: 'toggle_ready' });
      case 'remove':
        close();
        return send({ type: 'kick_player', targetId: activePlayer });
      case 'balance':
        return send({ type: 'recommend_settings' });
      case 'adjust':
        return adjustRule(v, +d);
      case 'group':
        group = v;
        return open('pool');
      case 'toggle':
        return patch({ [v]: !state.settings[v] });
      case 'include': {
        const ids = new Set(state.settings.randomPool[group]);
        ids.has(v) ? ids.delete(v) : ids.add(v);
        if (!ids.size) return showToast('Her takımın havuzunda en az bir rol kalmalı.');
        return patch({ randomPool: { [group]: [...ids] } });
      }
      case 'start':
        return send({ type: 'start_game' });
      case 'quit':
        close();
        return leaveCurrentRoom();
      case 'restart':
        if (state.phase !== 'ended') return open('restart');
      case 'return':
        close();
        return send({ type: 'return_lobby' });
      case 'pick':
        if (canSelect(who(v), intent())) choose(v === selected ? null : v);
        return;
      case 'edit':
        editing = true;
        selected = null;
        return paint();
      case 'verb':
        if (v === 'second' && state.me.roleId === 'bombaci' && !intent().bombs.length)
          return showToast('Önce bomba yerleştir.');
        if (v === 'first' && state.me.roleId === 'kotu_ispiyoncu' && !state.me.spyUsesLeft)
          return showToast('Rol öğrenme hakkın kalmadı.');
        alternate = v === 'second';
        return choose(null);
      case 'skip':
        close();
        return submit(true);
      case 'commit':
        return submit(false);
      case 'hide':
      case 'show':
        privateMode = a === 'hide';
        close();
        return paint();
      case 'tab':
        return open(v);
      default:
        return open(a, v);
    }
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (b && !b.disabled) {
      e.preventDefault();
      act(b.dataset.a);
    }
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'input-name') nickname = e.target.value;
    if (e.target.id === 'input-room-code')
      room = e.target.value = e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, '');
  });
  document.addEventListener('change', (e) => {
    const k = e.target.dataset.rule;
    if (k) {
      const [, min, max] = ruleInputs[k];
      patch({ [k]: Math.max(min, Math.min(max, Math.round(Number(e.target.value)))) });
    }
  });
  document.addEventListener('submit', (e) => {
    e.preventDefault();
    if (e.target.id === 'form-entry')
      return enterRoom(page, $('input-name').value.trim(), $('input-room-code')?.value.trim().toUpperCase());
    if (e.target.id !== 'message-form') return;
    const text = $('message').value.trim();
    if (!text) return;
    $('message').value = '';
    if (panel === 'chat') send({ type: 'chat', text });
    else {
      personalNotes.push({ text, round: state.round });
      open('journal');
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panel) close();
  });

  function paint() {
    const same = view === page;
    const scroll = app.querySelector('.scroll')?.scrollTop || 0;
    const previousTimer = $('timer-text')?.textContent,
      progress = $('timer-fill')?.style.width;
    view = page;
    document.body.dataset.page = page === 'lobby' ? (state.me.isHost ? 'host' : 'guest') : page;
    $('scene').className =
      page === 'home'
        ? 'home'
        : ['mayor', 'day'].includes(page) || (page === 'end' && state.winner.team === 'good')
          ? 'day'
          : ['join', 'create', 'night'].includes(page) || (page === 'end' && state.winner.team === 'bad')
            ? 'night'
            : 'hall';
    const render = {
      home,
      create: entry,
      join: entry,
      guide,
      how: lessons,
      order: lessons,
      lobby,
      config,
      rules: config,
      night: board,
      day: board,
      mayor: board,
      end,
    };
    const markup = render[page]();
    if (app.lastPaint === markup && same) return;
    app.lastPaint = markup;
    app.innerHTML = markup;
    if (page === 'join' || page === 'create') refreshPhoto();
    if (same) {
      const sc = app.querySelector('.scroll');
      if (sc) {
        sc.scrollTop = scroll;
        sc.firstElementChild.style.animation = 'none';
      }
      if (previousTimer && $('timer-text')) {
        $('timer-text').textContent = previousTimer;
        $('timer-fill').style.width = progress;
      }
    }
  }
  function update(s, changed) {
    const prevState = state;
    const wasHost = state?.me?.isHost;
    state = s;
    syncChatTracking(prevState, s);
    if (s.roleDefs) roles = s.roleDefs;
    if (changed) {
      close();
      selected = null;
      editing = false;
      alternate = false;
      page = s.phase === 'ended' ? 'end' : s.phase;
      if (s.phase === 'lobby') {
        privateMode = false;
        personalNotes = [];
      }
    }
    if (wasHost && !s.me.isHost && ['config', 'rules'].includes(page)) setPage('lobby');
    const action = s.me.currentNightAction;
    if (!editing && (changed || action || s.me.currentVote)) {
      selected = action?.targetId || s.me.currentVote || null;
      if (selected === 'skip' || action?.type === 'shield') selected = null;
      if (action) alternate = action.type === 'detonate' || action.type === 'kill';
      else if (changed && s.me.roleId === 'kotu_ispiyoncu' && !s.me.spyUsesLeft) alternate = true;
    }
    if (panel === 'chat') messages();
    else if (panel === 'journal' || panel === 'log') syncChatButtons();
    if (panel === 'pool' || panel === 'votes' || panel === 'overview') {
      const pos = layer.querySelector('.inside')?.scrollTop || 0;
      open(panel);
      layer.querySelector('.inside').scrollTop = pos;
    }
    if (!['guide', 'how', 'order'].includes(page)) paint();
  }
  function reset() {
    state = null;
    previous = 'home';
    room = '';
    personalNotes = [];
    seenChatKeys = new Set();
    seenRoomKey = '';
    setPage('home');
  }
  function decorateStage(item) {
    const card = $('event-stage-card'),
      visual = $('event-stage-visual');
    card.querySelector('.deck')?.remove();
    if (item.mode === 'role_reveal' && roles[item.roleId]) {
      card.insertAdjacentHTML(
        'afterbegin',
        `<div class="deck flip"><div class="rotate"><div class="back"></div><div class="front">${roleFace(item.roleId)}</div></div></div>`,
      );
    } else {
      const symbol = item.winnerRole === 'soytari'
        ? 'drama'
        : item.winTeam
          ? 'crown'
          : {
            night: 'moon',
            morning_bam: 'sunrise',
            morning_safe: 'sunrise',
            lynch: 'scale',
            mayor_intro: 'crown',
            mayor_elected: 'crown',
            suspense: 'hourglass',
            saved_doctor: 'heart',
            spy_announce: 'eye',
            died_murder: 'skull',
            attack_strike: 'droplet',
            doctor_heal: 'heart',
            police_arrest: 'lock-keyhole',
            blocked_police: 'lock-keyhole',
            wizard_cast: 'shield',
            protected_shield: 'shield',
            survivor_shield: 'shield',
            died_bomb: 'bomb',
            bomb_explosion: 'bomb',
          }[item.mode] || 'sparkles';
      visual.insertAdjacentHTML('beforeend', `<b>${I(symbol, 23)}</b>`);
    }
  }
  return {
    update,
    reset,
    decorateStage,
    refreshPhoto,
    reduced,
    invite(code) {
      room = code;
      setPage('join');
    },
  };
}
