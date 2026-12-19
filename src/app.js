/* Main application logic: Big Screen Living Room + Mobile Phone Controller */
(function (global) {
  'use strict';

  var PUBLIC_URL = 'https://sn208824-maker.github.io/refleksiya-kanikuly/';
  var IG_URL = 'https://www.instagram.com/skaibynadezhda/';
  var WA_URL = 'https://wa.me/77760221292';
  var PEER_PREFIX = 'refleksiya-kanikuly-';
  var STORAGE_ORNAMENTS = 'refleksiya-kanikuly-ornaments-v1';
  var STORAGE_ROOM = 'refleksiya-kanikuly-room-v1';
  var ALPH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

  var STARTER_CHIPS = [
    'Сегодня вечером я обниму ребёнка без повода',
    'Сегодня вечером я попью чай и просто поговорю по душам',
    'Сегодня вечером я отложу телефон и выслушаю до конца',
    'Сегодня вечером я вспомню себя в 14 лет',
    'Сегодня вечером я поблагодарю своего ребёнка за то, что мы есть друг у друга',
    'Желаю всем семьям тепла, уюта и добрых каникул!'
  ];

  var TEA_WHISPERS = [
    '☕ Горячий чай из самовара и баурсаки на дастархане — самое время для тёплых слов',
    '☕ Самые важные разговоры случаются за чашкой горячего чая',
    '☕ Пусть в вашем доме всегда пахнет уютом и мандаринами',
    '☕ Тёплый вечер начинается с внимания друг к другу'
  ];

  var FIRE_WHISPERS = [
    '🔥 Камин разгорелся теплее и уютнее…',
    '🔥 В комнате стало ещё светлее от живого огня',
    '🔥 Искры камина согревают этот зимний вечер'
  ];

  var DOMBRA_WHISPERS = [
    '🎶 Домбра тихо зазвучала — пусть в каждом доме звучат добрые слова',
    '🎶 Мелодия домбры согревает этот зимний вечер',
    '🎶 Пусть в вашем доме всегда звучат смех и музыка'
  ];

  var GARLAND_LABELS = [
    '✨ Гирлянды: мягкое тёплое сияние',
    '✨ Гирлянды: нежное зимнее мерцание',
    '✨ Гирлянды: праздничный перелив огней'
  ];

  var COLORS = [
    { id: 'gold', label: 'Золотой', glyph: '✨' },
    { id: 'ruby', label: 'Рубиновый', glyph: '❤️' },
    { id: 'emerald', label: 'Изумрудный', glyph: '🎄' },
    { id: 'frost', label: 'Снежно-голубой', glyph: '❄️' },
    { id: 'amber', label: 'Янтарная звезда', glyph: '⭐' }
  ];

  var PEER_OPTS = {
    debug: 1,
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        {
          urls: [
            'turn:eu-0.turn.peerjs.com:3478',
            'turn:us-0.turn.peerjs.com:3478',
            'turn:eu-0.turn.peerjs.com:3478?transport=tcp',
            'turn:us-0.turn.peerjs.com:3478?transport=tcp'
          ],
          username: 'peerjs',
          credential: 'peerjsp'
        }
      ]
    }
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid() {
    var a = new Uint8Array(8);
    if (global.crypto && crypto.getRandomValues) crypto.getRandomValues(a);
    else for (var i = 0; i < 8; i++) a[i] = Math.floor(Math.random() * 256);
    return Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  }
  function genRoomCode() {
    var s = '';
    var a = new Uint8Array(5);
    if (global.crypto && crypto.getRandomValues) crypto.getRandomValues(a);
    else for (var i = 0; i < 5; i++) a[i] = Math.floor(Math.random() * 256);
    for (var j = 0; j < 5; j++) s += ALPH[a[j] % ALPH.length];
    return s;
  }

  function qrSvg(text, dark) {
    var q = global.qrcode(0, 'M');
    q.addData(text);
    q.make();
    var n = q.getModuleCount(), m = 2, d = '';
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        if (q.isDark(r, c)) d += 'M' + (c + m) + ' ' + (r + m) + 'h1v1h-1z';
      }
    }
    return '<svg viewBox="0 0 ' + (n + 2 * m) + ' ' + (n + 2 * m) + '" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="100%" height="100%" fill="#ffffff"/>' +
      '<path d="' + d + '" fill="' + (dark || '#1a1017') + '"/></svg>';
  }

  // Center-crop and compress an uploaded image File to 260x260 JPEG (~15-30 KB base64)
  function processPhotoFile(file, callback) {
    if (!file) return callback(null);
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var size = 260;
        var c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        var ctx = c.getContext('2d');
        var minSide = Math.min(img.width, img.height);
        var sx = Math.floor((img.width - minSide) / 2);
        var sy = Math.floor((img.height - minSide) / 2);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        try {
          var dataUrl = c.toDataURL('image/jpeg', 0.75);
          callback(dataUrl);
        } catch (e) {
          callback(null);
        }
      };
      img.onerror = function () { callback(null); };
      img.src = reader.result;
    };
    reader.onerror = function () { callback(null); };
    reader.readAsDataURL(file);
  }

  /* =====================================================================
     BroadcastChannel mock PeerJS transport for ?transport=bc E2E testing
     ===================================================================== */
  function BusPeer(id) {
    var self = this;
    this.id = id || ('bc-' + uid());
    this.destroyed = false;
    this.disconnected = false;
    this._ev = {};
    this._conns = {};
    this._ch = new BroadcastChannel('refleksiya-bc-v1');
    this._ch.onmessage = function (ev) {
      var msg = ev.data;
      if (!msg || msg.to !== self.id) return;
      if (msg.kind === 'connect') {
        var conn = self._makeConn(msg.from);
        self._conns[msg.from] = conn;
        self._ch.postMessage({ kind: 'open', from: self.id, to: msg.from });
        self._emit('connection', conn);
        setTimeout(function () { conn._emit('open'); }, 15);
      } else if (msg.kind === 'open') {
        var c1 = self._conns[msg.from];
        if (c1) c1._emit('open');
      } else if (msg.kind === 'data') {
        var c2 = self._conns[msg.from];
        if (c2) c2._emit('data', msg.payload);
      }
    };
    setTimeout(function () { self._emit('open', self.id); }, 25);
  }
  BusPeer.prototype.on = function (ev, fn) { (this._ev[ev] = this._ev[ev] || []).push(fn); };
  BusPeer.prototype._emit = function (ev, arg) { (this._ev[ev] || []).forEach(function (fn) { fn(arg); }); };
  BusPeer.prototype._makeConn = function (peerId) {
    var self = this;
    var evs = {};
    return {
      peer: peerId,
      open: true,
      on: function (e, fn) { (evs[e] = evs[e] || []).push(fn); },
      _emit: function (e, arg) { (evs[e] || []).forEach(function (fn) { fn(arg); }); },
      send: function (payload) { self._ch.postMessage({ kind: 'data', from: self.id, to: peerId, payload: payload }); },
      close: function () {}
    };
  };
  BusPeer.prototype.connect = function (targetId) {
    var conn = this._makeConn(targetId);
    this._conns[targetId] = conn;
    this._ch.postMessage({ kind: 'connect', from: this.id, to: targetId });
    return conn;
  };
  BusPeer.prototype.destroy = function () { this.destroyed = true; try { this._ch.close(); } catch (e) {} };
  BusPeer.prototype.reconnect = function () {};

  /* =====================================================================
     Router: Phone view (?room=XXXX) vs Big Screen Living Room
     ===================================================================== */
  var params = new URLSearchParams(location.search);
  var roomParam = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  var useBc = params.get('transport') === 'bc';
  var PeerCtor = useBc ? BusPeer : global.Peer;

  if (roomParam) {
    initPhoneMode(roomParam);
  } else {
    initRoomMode();
  }

  /* =====================================================================
     BIG SCREEN LIVING ROOM MODE
     ===================================================================== */
  function initRoomMode() {
    document.body.classList.add('mode-room');
    $('#room-view').classList.remove('hidden');

    var canvas = $('#room-canvas');
    var scene = new global.RoomScene(canvas);
    var ornamentLayer = $('#ornament-layer');
    var toastEl = $('#toast-banner');
    var toastTimer = null;

    var roomCode = '';
    try { roomCode = localStorage.getItem(STORAGE_ROOM) || ''; } catch (e) {}
    if (!roomCode || !/^[A-Z0-9]{4,6}$/.test(roomCode)) {
      roomCode = genRoomCode();
      try { localStorage.setItem(STORAGE_ROOM, roomCode); } catch (e) {}
    }

    var ornaments = loadOrnaments();
    scene.setWarmthByCount(ornaments.length);

    function loadOrnaments() {
      try {
        var raw = localStorage.getItem(STORAGE_ORNAMENTS);
        if (!raw) return [];
        var arr = JSON.parse(raw);
        return Array.isArray(arr) ? arr : [];
      } catch (e) { return []; }
    }

    function saveOrnaments() {
      try {
        localStorage.setItem(STORAGE_ORNAMENTS, JSON.stringify(ornaments));
      } catch (e) {
        // If quota exceeded due to many photos, keep most recent items
        if (ornaments.length > 1) {
          try {
            localStorage.setItem(STORAGE_ORNAMENTS, JSON.stringify(ornaments.slice(-12)));
          } catch (e2) {}
        }
      }
    }

    function showToast(msg, ms) {
      toastEl.textContent = msg;
      toastEl.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        toastEl.classList.remove('show');
      }, ms || 3800);
    }

    function updateWarmthUI() {
      var n = ornaments.length;
      scene.setWarmthByCount(n);
      $('#warmth-count').textContent = n;
      var pct = Math.min(100, Math.round(8 + Math.min(n, 8) * 11.5));
      $('#warmth-fill').style.width = pct + '%';
    }

    function pickFreeSlot() {
      var used = {};
      ornaments.forEach(function (o) { if (o.slot != null) used[o.slot] = true; });
      var total = global.TREE_SLOTS_COUNT || 28;
      var free = [];
      for (var i = 0; i < total; i++) if (!used[i]) free.push(i);
      if (free.length) return free[Math.floor(Math.random() * free.length)];
      return ornaments.length % total;
    }

    function renderOrnaments(animateId) {
      ornamentLayer.innerHTML = '';
      var scale = Math.min(1.15, Math.max(0.55, scene.h / 1080));
      var ballPx = Math.round(54 * scale);
      var photoPx = Math.round(66 * scale);

      ornaments.forEach(function (orn, idx) {
        var slot = orn.slot != null ? orn.slot : (idx % (global.TREE_SLOTS_COUNT || 28));
        var pt = scene.getSlotPoint(slot);
        var el = document.createElement('div');
        el.className = 'ornament' + (animateId && orn.id === animateId ? ' arriving' : '');
        el.style.left = pt.x + 'px';
        el.style.top = pt.y + 'px';
        el.style.setProperty('--sway-dur', (3.4 + (idx % 5) * 0.55) + 's');
        el.style.setProperty('--sway-delay', ((idx % 7) * -0.5) + 's');
        el.style.setProperty('--orn-size', ballPx + 'px');
        el.style.setProperty('--orn-photo-size', photoPx + 'px');
        el.setAttribute('data-id', orn.id);

        var labelText = orn.name ? orn.name : (orn.text ? orn.text.slice(0, 26) : 'Фото на ёлке');
        var colorObj = COLORS.filter(function (c) { return c.id === orn.color; })[0] || COLORS[0];

        if (orn.photo) {
          el.innerHTML =
            '<div class="orn-string"></div>' +
            '<div class="orn-cap"></div>' +
            '<div class="orn-ribbon"></div>' +
            '<div class="orn-photo-frame">' +
              '<img src="' + orn.photo + '" alt="Фото на ёлке">' +
              (orn.text ? '<span class="orn-photo-badge">✨</span>' : '') +
            '</div>' +
            '<div class="orn-label">' + esc(labelText) + '</div>';
        } else {
          el.innerHTML =
            '<div class="orn-string"></div>' +
            '<div class="orn-cap"></div>' +
            '<div class="orn-ribbon"></div>' +
            '<div class="orn-ball c-' + esc(colorObj.id) + '">' +
              '<span class="orn-glyph">' + colorObj.glyph + '</span>' +
            '</div>' +
            '<div class="orn-label">' + esc(labelText) + '</div>';
        }

        el.addEventListener('click', function (ev) {
          ev.stopPropagation();
          openZoomModal(orn.id);
        });
        ornamentLayer.appendChild(el);
      });
    }

    function addOrnament(data, fromPhone) {
      if (!data) return;
      if (data.id && ornaments.some(function (o) { return o.id === data.id; })) return;
      var orn = {
        id: data.id || uid(),
        name: String(data.name || '').trim().slice(0, 60),
        text: String(data.text || '').trim().slice(0, 240),
        color: COLORS.some(function (c) { return c.id === data.color; }) ? data.color : 'gold',
        photo: (typeof data.photo === 'string' && data.photo.indexOf('data:image/') === 0) ? data.photo : null,
        slot: pickFreeSlot(),
        ts: Date.now()
      };
      if (!orn.text && !orn.photo) return;

      ornaments.push(orn);
      saveOrnaments();
      updateWarmthUI();
      renderOrnaments(orn.id);
      scene.burstAtSlot(orn.slot);
      if (global.RoomSound) global.RoomSound.playOrnamentArrival();

      var who = orn.name ? (orn.name + ': ') : '';
      var what = orn.photo && orn.text
        ? '📸 Фото и пожелание на ёлке!'
        : (orn.photo ? '📸 Новое фото зажглось на ёлке!' : '✨ ' + who + orn.text.slice(0, 64) + (orn.text.length > 64 ? '…' : ''));
      showToast(what, 4400);
    }

    function removeOrnament(id) {
      ornaments = ornaments.filter(function (o) { return o.id !== id; });
      saveOrnaments();
      updateWarmthUI();
      renderOrnaments();
    }

    /* Hotspots positioning */
    function positionHotspots() {
      var lay = scene.getLayout();
      setRect($('#hs-fireplace'), lay.fireplace);
      setRect($('#hs-window'), lay.win);
      setRect($('#hs-samovar'), lay.samovar);
      setRect($('#hs-dombra'), lay.dombra);
      setRect($('#hs-star'), lay.star);
    }
    function setRect(el, r) {
      el.style.left = r.x + 'px';
      el.style.top = r.y + 'px';
      el.style.width = r.w + 'px';
      el.style.height = r.h + 'px';
    }

    var fireIdx = 0, teaIdx = 0;
    $('#hs-fireplace').addEventListener('click', function () {
      scene.stokeFire();
      if (global.RoomSound) global.RoomSound.playFireStoke();
      showToast(FIRE_WHISPERS[fireIdx++ % FIRE_WHISPERS.length], 3000);
    });
    $('#hs-samovar').addEventListener('click', function () {
      scene.puffSamovar();
      if (global.RoomSound) global.RoomSound.playTeaChime();
      showToast(TEA_WHISPERS[teaIdx++ % TEA_WHISPERS.length], 3600);
    });
    var dombraIdx = 0;
    $('#hs-dombra').addEventListener('click', function () {
      scene.playDombra();
      if (global.RoomSound) global.RoomSound.playDombra();
      showToast(DOMBRA_WHISPERS[dombraIdx++ % DOMBRA_WHISPERS.length], 3600);
    });
    $('#hs-star').addEventListener('click', function () {
      var m = scene.cycleGarlandMode();
      if (global.RoomSound) global.RoomSound.playTeaChime();
      showToast(GARLAND_LABELS[m], 2800);
    });
    $('#hs-window').addEventListener('click', function () {
      toggleFireworks();
    });

    function toggleFireworks() {
      var active = scene.triggerFireworks('toggle');
      $('#btn-fireworks').classList.toggle('active', active);
      showToast(active ? '🎆 Тихий праздничный салют за окном…' : '❄️ Салют стих — снова тихий зимний снег', 3200);
    }

    /* Toolbar buttons */
    $('#btn-fireworks').addEventListener('click', toggleFireworks);

    $('#btn-sound').addEventListener('click', function () {
      var on = global.RoomSound.toggle();
      this.textContent = on ? '🔊 Звук вкл' : '🔇 Звук выкл';
    });

    $('#btn-save-photo').addEventListener('click', function () {
      showToast('💾 Сохраняем открытку с вашей ёлкой…', 2500);
      scene.exportSnapshot(ornaments, function (dataUrl) {
        var a = document.createElement('a');
        a.href = dataUrl;
        a.download = 'uyutnaya-elka.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
      });
    });

    $('#btn-fullscreen').addEventListener('click', function () {
      try {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen();
        else document.exitFullscreen();
      } catch (e) {}
    });

    $('#btn-clear').addEventListener('click', function () {
      if (!ornaments.length) {
        showToast('Ёлка пока без шаров — можно повесить первый!', 2600);
        return;
      }
      $('#modal-clear').classList.remove('hidden');
    });
    $('#confirm-clear-btn').addEventListener('click', function () {
      ornaments = [];
      saveOrnaments();
      updateWarmthUI();
      renderOrnaments();
      $('#modal-clear').classList.add('hidden');
      showToast('🎄 Ёлка очищена и готова к новым пожеланиям', 2800);
    });

    /* QR Code URL & Dock */
    var baseShareUrl = (location.protocol === 'file:')
      ? PUBLIC_URL
      : (location.origin + location.pathname);
    var joinUrl = baseShareUrl + '?' + (useBc ? 'transport=bc&' : '') + 'room=' + roomCode;

    $('#qr-room-code').textContent = roomCode;
    $('#qr-small-box').innerHTML = qrSvg(joinUrl);
    $('#qr-big-box').innerHTML = qrSvg(joinUrl);
    $('#qr-big-code').textContent = roomCode;
    $('#qr-big-url').textContent = joinUrl;

    $('#btn-qr-expand').addEventListener('click', function () { $('#modal-qr').classList.remove('hidden'); });
    $('#qr-small-box').addEventListener('click', function () { $('#modal-qr').classList.remove('hidden'); });
    $('#btn-qr-collapse').addEventListener('click', function () {
      $('#qr-card').classList.add('hidden');
      $('#qr-pill').classList.remove('hidden');
    });
    $('#qr-pill').addEventListener('click', function () {
      $('#qr-pill').classList.add('hidden');
      $('#qr-card').classList.remove('hidden');
    });

    /* Contacts Modal */
    $('#qr-ig').innerHTML = qrSvg(IG_URL);
    $('#qr-wa').innerHTML = qrSvg(WA_URL);
    $('#btn-contacts').addEventListener('click', function () {
      $('#modal-contacts').classList.remove('hidden');
    });

    /* Zoom Ornament Modal */
    var currentZoomId = null;
    function openZoomModal(id) {
      var orn = ornaments.filter(function (o) { return o.id === id; })[0];
      if (!orn) return;
      currentZoomId = id;
      var body = $('#zoom-body');
      var colorObj = COLORS.filter(function (c) { return c.id === orn.color; })[0] || COLORS[0];
      var html = '';
      if (orn.photo) {
        html += '<div class="zoom-photo-wrap"><img src="' + orn.photo + '" alt="Фото на ёлке"></div>';
      } else {
        html += '<div class="zoom-ball-preview"><div class="orn-ball c-' + esc(colorObj.id) + '" style="--orn-size:82px;"><span class="orn-glyph" style="font-size:32px;">' + colorObj.glyph + '</span></div></div>';
      }
      if (orn.text) {
        html += '<div class="zoom-text">«' + esc(orn.text) + '»</div>';
      }
      if (orn.name) {
        html += '<div class="zoom-author">— ' + esc(orn.name) + '</div>';
      }
      body.innerHTML = html;
      $('#modal-zoom').classList.remove('hidden');
    }
    $('#btn-delete-ornament').addEventListener('click', function () {
      if (currentZoomId) {
        removeOrnament(currentZoomId);
        currentZoomId = null;
        $('#modal-zoom').classList.add('hidden');
      }
    });

    /* Local Add Modal ("+ Повесить с экрана" — 100% offline capable) */
    var localColor = 'gold';
    var localPhotoData = null;
    renderChips($('#local-chips'), $('#local-text'));
    renderColorSwatches($('#local-colors'), function (c) { localColor = c; });

    $('#btn-add-local').addEventListener('click', function () {
      $('#local-error').classList.add('hidden');
      $('#modal-add').classList.remove('hidden');
    });

    $('#local-photo-input').addEventListener('change', function () {
      var f = this.files && this.files[0];
      if (!f) return;
      processPhotoFile(f, function (dataUrl) {
        if (!dataUrl) return;
        localPhotoData = dataUrl;
        $('#local-photo-img').src = dataUrl;
        $('#local-photo-preview').classList.remove('hidden');
      });
    });

    $('#local-photo-clear').addEventListener('click', function () {
      localPhotoData = null;
      $('#local-photo-input').value = '';
      $('#local-photo-preview').classList.add('hidden');
    });

    $('#local-submit').addEventListener('click', function () {
      var name = $('#local-name').value.trim();
      var text = $('#local-text').value.trim();
      if (!text && !localPhotoData) {
        $('#local-error').textContent = 'Напишите пожелание или добавьте фотографию на ёлку.';
        $('#local-error').classList.remove('hidden');
        return;
      }
      addOrnament({ name: name, text: text, color: localColor, photo: localPhotoData }, false);
      $('#local-name').value = '';
      $('#local-text').value = '';
      localPhotoData = null;
      $('#local-photo-input').value = '';
      $('#local-photo-preview').classList.add('hidden');
      $('#modal-add').classList.add('hidden');
    });

    /* Generic modal close handlers */
    $$('[data-close-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        btn.closest('.modal-backdrop').classList.add('hidden');
      });
    });
    $$('.modal-backdrop').forEach(function (bg) {
      bg.addEventListener('click', function (ev) {
        if (ev.target === bg) bg.classList.add('hidden');
      });
    });

    /* PeerJS Host Connection */
    function setHostStatus(cls, text) {
      var dot = $('#host-status-dot');
      dot.className = 'status-dot ' + cls;
      $('#host-status-text').textContent = text;
    }

    function startHostPeer() {
      if (!PeerCtor) {
        setHostStatus('offline', 'Офлайн-режим (с экрана)');
        return;
      }
      setHostStatus('', 'Подключение…');
      var peer;
      try {
        peer = new PeerCtor(PEER_PREFIX + roomCode.toLowerCase(), PEER_OPTS);
      } catch (e) {
        setHostStatus('offline', 'Офлайн-режим');
        return;
      }
      peer.on('open', function () {
        setHostStatus('online', 'Комната открыта');
      });
      peer.on('connection', function (conn) {
        conn.on('open', function () {
          try { conn.send({ type: 'hello', count: ornaments.length }); } catch (e) {}
        });
        conn.on('data', function (msg) {
          if (msg && msg.type === 'ornament') {
            addOrnament(msg, true);
            try { conn.send({ type: 'ack', id: msg.id }); } catch (e) {}
          }
        });
      });
      peer.on('disconnected', function () {
        setHostStatus('', 'Переподключение…');
        if (!peer.destroyed) {
          setTimeout(function () {
            try { if (!peer.destroyed && peer.disconnected) peer.reconnect(); } catch (e) {}
          }, 2200);
        }
      });
      peer.on('error', function (err) {
        if (err && err.type === 'unavailable-id') {
          // Room code already taken on PeerJS server, generate a fresh one
          roomCode = genRoomCode();
          try { localStorage.setItem(STORAGE_ROOM, roomCode); } catch (e) {}
          joinUrl = baseShareUrl + '?' + (useBc ? 'transport=bc&' : '') + 'room=' + roomCode;
          $('#qr-room-code').textContent = roomCode;
          $('#qr-small-box').innerHTML = qrSvg(joinUrl);
          $('#qr-big-box').innerHTML = qrSvg(joinUrl);
          $('#qr-big-code').textContent = roomCode;
          $('#qr-big-url').textContent = joinUrl;
          try { peer.destroy(); } catch (e) {}
          setTimeout(startHostPeer, 600);
        } else {
          setHostStatus('offline', 'Офлайн-режим (с экрана)');
        }
      });
    }

    startHostPeer();

    /* Resize & Animation Loop */
    function onResize() {
      scene.resize();
      positionHotspots();
      renderOrnaments();
    }
    window.addEventListener('resize', onResize);
    onResize();
    updateWarmthUI();

    var lastTime = performance.now();
    function tick(now) {
      var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      scene.step(dt, now);
      scene.render(now);
      if ($('#btn-fireworks').classList.contains('active') && !scene.fireworksActive) {
        $('#btn-fireworks').classList.remove('active');
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* =====================================================================
     MOBILE PHONE CONTROLLER MODE (?room=XXXX)
     ===================================================================== */
  function initPhoneMode(code) {
    document.body.classList.add('mode-phone');
    $('#phone-view').classList.remove('hidden');
    $('#phone-room-label').textContent = code;

    var selectedColor = 'gold';
    var photoData = null;
    var conn = null;
    var isConnected = false;
    var pendingQueue = [];
    var ackTimers = {};

    renderChips($('#phone-chips'), $('#phone-text'));
    renderColorSwatches($('#phone-colors'), function (c) { selectedColor = c; });

    function setPhoneStatus(cls, text) {
      $('#phone-status-dot').className = 'status-dot ' + cls;
      $('#phone-status-text').textContent = text;
    }

    function connectPhone() {
      if (!PeerCtor) {
        setPhoneStatus('offline', 'Нет соединения с сервером');
        return;
      }
      setPhoneStatus('', 'Подключаемся к комнате ' + code + '…');
      var peer = new PeerCtor(undefined, PEER_OPTS);

      function openConn() {
        var c = peer.connect(PEER_PREFIX + code.toLowerCase(), { reliable: true });
        conn = c;
        c.on('open', function () {
          isConnected = true;
          setPhoneStatus('online', 'Подключено к комнате ' + code);
          flushQueue();
        });
        c.on('data', function (msg) {
          if (msg && msg.type === 'ack' && msg.id) {
            if (ackTimers[msg.id]) {
              clearTimeout(ackTimers[msg.id]);
              delete ackTimers[msg.id];
            }
            onSentSuccess();
          }
        });
        c.on('close', function () {
          isConnected = false;
          setPhoneStatus('', 'Переподключаемся…');
          setTimeout(openConn, 2000);
        });
        c.on('error', function () {
          isConnected = false;
          setPhoneStatus('offline', 'Не удалось подключиться, пробуем ещё раз…');
          setTimeout(openConn, 2600);
        });
      }

      peer.on('open', openConn);
      peer.on('error', function () {
        setPhoneStatus('offline', 'Проверьте интернет и обновите страницу');
      });
    }

    function flushQueue() {
      if (!isConnected || !conn) return;
      while (pendingQueue.length) {
        var payload = pendingQueue.shift();
        try { conn.send(payload); } catch (e) {}
      }
    }

    function onSentSuccess() {
      $('#phone-submit').disabled = false;
      $('#phone-submit').textContent = '✨ Повесить на ёлку';
      $('#phone-success').classList.remove('hidden');
      $('#phone-text').value = '';
      photoData = null;
      $('#phone-photo-input').value = '';
      $('#phone-photo-preview').classList.add('hidden');
    }

    $('#phone-photo-input').addEventListener('change', function () {
      var f = this.files && this.files[0];
      if (!f) return;
      processPhotoFile(f, function (dataUrl) {
        if (!dataUrl) return;
        photoData = dataUrl;
        $('#phone-photo-img').src = dataUrl;
        $('#phone-photo-preview').classList.remove('hidden');
      });
    });

    $('#phone-photo-clear').addEventListener('click', function () {
      photoData = null;
      $('#phone-photo-input').value = '';
      $('#phone-photo-preview').classList.add('hidden');
    });

    $('#phone-submit').addEventListener('click', function () {
      var name = $('#phone-name').value.trim();
      var text = $('#phone-text').value.trim();
      $('#phone-error').classList.add('hidden');
      $('#phone-success').classList.add('hidden');

      if (!text && !photoData) {
        $('#phone-error').textContent = 'Напишите пожелание или выберите фотографию для ёлочки.';
        $('#phone-error').classList.remove('hidden');
        return;
      }

      var msgId = uid();
      var payload = {
        type: 'ornament',
        id: msgId,
        name: name,
        text: text,
        color: selectedColor,
        photo: photoData
      };

      $('#phone-submit').disabled = true;
      $('#phone-submit').textContent = '✨ Отправляем на ёлку…';

      if (isConnected && conn) {
        try { conn.send(payload); } catch (e) { pendingQueue.push(payload); }
      } else {
        pendingQueue.push(payload);
      }

      ackTimers[msgId] = setTimeout(function () {
        delete ackTimers[msgId];
        if (isConnected) {
          onSentSuccess();
        } else {
          $('#phone-submit').disabled = false;
          $('#phone-submit').textContent = '✨ Повесить на ёлку';
          $('#phone-error').textContent = 'Комната ещё подключается — подождите пару секунд и нажмите снова.';
          $('#phone-error').classList.remove('hidden');
        }
      }, 4500);
    });

    connectPhone();
  }

  /* =====================================================================
     Shared Form Helpers
     ===================================================================== */
  function renderChips(container, textarea) {
    container.innerHTML = '';
    STARTER_CHIPS.forEach(function (phrase) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = phrase;
      b.addEventListener('click', function () {
        textarea.value = phrase;
        textarea.focus();
      });
      container.appendChild(b);
    });
  }

  function renderColorSwatches(container, onChange) {
    container.innerHTML = '';
    COLORS.forEach(function (col, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'color-swatch c-' + col.id + (i === 0 ? ' selected' : '');
      b.title = col.label;
      b.setAttribute('aria-label', col.label);
      b.addEventListener('click', function () {
        $$('.color-swatch', container).forEach(function (x) { x.classList.remove('selected'); });
        b.classList.add('selected');
        onChange(col.id);
      });
      container.appendChild(b);
    });
  }
})(window);
