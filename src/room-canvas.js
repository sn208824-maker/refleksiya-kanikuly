/* 3D-мультяшная казахская новогодняя гостиная: живые эффекты поверх встроенного фона */
(function (global) {
  'use strict';

  var TWO_PI = Math.PI * 2;

  // Точки подвеса украшений на центральной ёлке (доли ширины/высоты фоновой картинки 16:9)
  var TREE_SLOTS = [
    [0.468, 0.150],
    [0.441, 0.212], [0.498, 0.212],
    [0.414, 0.278], [0.466, 0.262], [0.524, 0.278],
    [0.388, 0.345], [0.440, 0.330], [0.494, 0.332], [0.548, 0.346],
    [0.372, 0.412], [0.426, 0.398], [0.472, 0.414], [0.520, 0.398], [0.566, 0.414],
    [0.360, 0.480], [0.412, 0.466], [0.456, 0.482], [0.504, 0.466], [0.548, 0.482], [0.584, 0.470],
    [0.352, 0.548], [0.402, 0.534], [0.446, 0.550], [0.492, 0.534], [0.536, 0.550], [0.584, 0.538],
    [0.440, 0.236], [0.498, 0.300], [0.404, 0.372], [0.532, 0.372], [0.386, 0.444]
  ];

  // Стекло панорамного окна (за бирюзовыми шторами)
  var WIN = { x: 0.6525, y: 0.040, w: 0.2595, h: 0.546 };

  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function RoomScene(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.w = 1280;
    this.h = 720;
    this.dpr = Math.min(global.devicePixelRatio || 1, 2);

    this.warmthTarget = 0.0;
    this.warmth = 0.0;
    this.fireBoost = 0;
    this.steamBoost = 0;
    this.dombraBoost = 0;
    this.garlandMode = 0;
    this.fireworksActive = false;
    this.fireworksUntil = 0;
    this.nextFireworkAt = 0;

    this.bg = new Image();
    this.bgReady = false;
    var self = this;
    this.bg.onload = function () { self.bgReady = true; };
    var bgEl = document.getElementById('room-bg');
    this.bg.src = global.ROOM_BG_DATA || (bgEl ? bgEl.getAttribute('src') : '') || '';

    this.snow = [];
    this.embers = [];
    this.steam = [];
    this.fireworks = [];
    this.sparkles = [];
    this.notes = [];
    this.treeGlints = [];
    this.bokeh = [];
    this.starGlints = [];

    this._initParticles();
    this.resize();
  }

  RoomScene.prototype._initParticles = function () {
    var i;
    for (i = 0; i < 70; i++) {
      this.snow.push({ x: Math.random(), y: Math.random(), r: rnd(1.0, 2.6), vy: rnd(0.05, 0.11), phase: Math.random() * TWO_PI, a: rnd(0.55, 1) });
    }
    for (i = 0; i < 26; i++) {
      this.embers.push({ x: Math.random(), y: Math.random(), vy: rnd(0.25, 0.5), life: Math.random(), r: rnd(1, 2.3) });
    }
    for (i = 0; i < 18; i++) {
      this.steam.push({ x: rnd(-10, 10), y: Math.random(), r: rnd(7, 15), speed: rnd(0.12, 0.22), phase: Math.random() * TWO_PI });
    }
    // Мерцающие огоньки гирлянд на ёлке
    for (i = 0; i < 64; i++) {
      var ty = rnd(0.14, 0.62);
      var half = 0.02 + (ty - 0.10) / 0.53 * 0.105;
      this.treeGlints.push({ x: 0.468 + rnd(-half, half), y: ty, phase: Math.random() * TWO_PI, speed: rnd(1.4, 3.6), hue: i % 5, r: rnd(1.6, 2.8) });
    }
    for (i = 0; i < 7; i++) this.starGlints.push({ a: i / 7 * TWO_PI, phase: Math.random() * TWO_PI });
    // Тёплое боке по комнате
    var spots = [
      [0.08, 0.30], [0.13, 0.22], [0.20, 0.28], [0.27, 0.24], [0.31, 0.33], [0.06, 0.12],
      [0.18, 0.08], [0.30, 0.05], [0.62, 0.06], [0.70, 0.64], [0.86, 0.70], [0.60, 0.70],
      [0.36, 0.70], [0.12, 0.80], [0.45, 0.78], [0.26, 0.66], [0.90, 0.30], [0.56, 0.26],
      [0.22, 0.50], [0.04, 0.55], [0.74, 0.16], [0.40, 0.18], [0.52, 0.14], [0.94, 0.62]
    ];
    for (i = 0; i < spots.length; i++) {
      this.bokeh.push({ x: spots[i][0], y: spots[i][1], r: rnd(10, 26), phase: Math.random() * TWO_PI, speed: rnd(0.5, 1.3), order: Math.random() });
    }
  };

  RoomScene.prototype.resize = function () {
    var rect = this.canvas.getBoundingClientRect();
    this.w = Math.max(320, rect.width || global.innerWidth);
    this.h = Math.max(180, rect.height || global.innerHeight);
    this.dpr = Math.min(global.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
  };

  RoomScene.prototype.setWarmthByCount = function (count) {
    this.warmthTarget = clamp(Math.min(count, 10) / 10, 0, 1);
  };

  RoomScene.prototype.stokeFire = function () {
    this.fireBoost = 1.0;
    var f = this._fireRect();
    for (var i = 0; i < 26; i++) {
      this.sparkles.push({
        x: f.x + f.w * rnd(0.2, 0.8), y: f.y + f.h * rnd(0.55, 0.85),
        vx: rnd(-60, 60), vy: rnd(-150, -60), r: rnd(1.6, 3.4), life: 1.0,
        color: i % 3 === 0 ? '#fff0b0' : (i % 3 === 1 ? '#ffc45a' : '#ff8a3b'), grav: -10
      });
    }
  };

  RoomScene.prototype.puffSamovar = function () {
    this.steamBoost = 1.0;
    var s = this._samovarTop();
    for (var i = 0; i < 14; i++) {
      this.sparkles.push({
        x: s.x + rnd(-18, 18), y: s.y + rnd(-10, 10),
        vx: rnd(-30, 30), vy: rnd(-80, -30), r: rnd(1.6, 2.8), life: 1.0, color: '#fff1c4', grav: -20
      });
    }
  };

  RoomScene.prototype.playDombra = function () {
    this.dombraBoost = 1.0;
    var d = this._dombraCenter();
    var glyphs = ['♪', '♫', '♬', '♩'];
    for (var i = 0; i < 9; i++) {
      this.notes.push({ x: d.x + rnd(-10, 30), y: d.y + rnd(-20, 20), vx: rnd(10, 45), vy: rnd(-70, -35), life: 1.0, g: glyphs[i % glyphs.length], size: rnd(18, 30), phase: Math.random() * TWO_PI });
    }
    for (var k = 0; k < 16; k++) {
      this.sparkles.push({ x: d.x + rnd(-20, 30), y: d.y + rnd(-30, 30), vx: rnd(-40, 60), vy: rnd(-70, -10), r: rnd(1.5, 3), life: 1.0, color: k % 2 ? '#8fe3d6' : '#ffe39a', grav: 10 });
    }
  };

  RoomScene.prototype.cycleGarlandMode = function () {
    this.garlandMode = (this.garlandMode + 1) % 3;
    return this.garlandMode;
  };

  RoomScene.prototype.burstAtSlot = function (slotIdx) {
    var pt = this.getSlotPoint(slotIdx);
    var colors = ['#ffe596', '#ffbd59', '#ffffff', '#7fe0cf', '#ff8e99'];
    var cy = pt.y + this.h * 0.035;
    for (var i = 0; i < 26; i++) {
      var ang = (i / 26) * TWO_PI + Math.random() * 0.2;
      var spd = rnd(35, 120);
      this.sparkles.push({ x: pt.x, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 15, r: rnd(2, 3.4), life: 1.0, color: colors[i % colors.length], grav: 60 });
    }
  };

  RoomScene.prototype.triggerFireworks = function (durationMs) {
    var now = performance.now();
    if (this.fireworksActive && durationMs === 'toggle') {
      this.fireworksActive = false;
      this.fireworksUntil = 0;
      return false;
    }
    this.fireworksActive = true;
    this.fireworksUntil = now + (typeof durationMs === 'number' ? durationMs : 22000);
    this.nextFireworkAt = now;
    this._spawnFirework();
    var self = this;
    setTimeout(function () { if (self.fireworksActive) self._spawnFirework(); }, 420);
    return true;
  };

  RoomScene.prototype._spawnFirework = function () {
    var palettes = [
      ['#ffe8a3', '#ffc65e', '#fff6dc'],
      ['#ffd0e0', '#ff8fb1', '#fff2f7'],
      ['#bff0e8', '#5fd3c4', '#effffc'],
      ['#d5ffd9', '#8ff0b0', '#f4ffdf'],
      ['#e3d4ff', '#b89bff', '#f6f1ff']
    ];
    var pal = palettes[Math.floor(Math.random() * palettes.length)];
    var cx = rnd(0.14, 0.86);
    var cy = rnd(0.12, 0.36);
    var parts = [];
    var n = 40 + Math.floor(Math.random() * 16);
    for (var i = 0; i < n; i++) {
      var a = (i / n) * TWO_PI + rnd(-0.08, 0.08);
      var ring = i % 2 ? 1 : 0.62;
      var sp = rnd(0.24, 0.40) * ring;
      parts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.9, color: pal[i % pal.length], r: rnd(1.8, 3.0) });
    }
    this.fireworks.push({ cx: cx, cy: cy, age: 0, maxAge: rnd(2.4, 3.1), parts: parts });
    if (global.RoomSound) global.RoomSound.playSoftFirework();
  };

  RoomScene.prototype._fireRect = function () {
    return { x: this.w * 0.112, y: this.h * 0.445, w: this.w * 0.15, h: this.h * 0.225 };
  };
  RoomScene.prototype._samovarTop = function () {
    return { x: this.w * 0.8155, y: this.h * 0.505 };
  };
  RoomScene.prototype._dombraCenter = function () {
    return { x: this.w * 0.082, y: this.h * 0.56 };
  };

  RoomScene.prototype.getLayout = function () {
    var W = this.w, H = this.h;
    return {
      fireplace: { x: W * 0.10, y: H * 0.43, w: W * 0.175, h: H * 0.27 },
      win: { x: W * WIN.x, y: H * WIN.y, w: W * WIN.w, h: H * WIN.h },
      samovar: { x: W * 0.768, y: H * 0.49, w: W * 0.10, h: H * 0.25 },
      dombra: { x: W * 0.028, y: H * 0.365, w: W * 0.10, h: H * 0.43 },
      star: { x: W * 0.443, y: H * 0.028, w: W * 0.05, h: H * 0.088 }
    };
  };

  RoomScene.prototype.getSlotPoint = function (idx) {
    var s = TREE_SLOTS[idx % TREE_SLOTS.length];
    return { x: s[0] * this.w, y: s[1] * this.h };
  };

  RoomScene.prototype.step = function (dt, now) {
    this.warmth = lerp(this.warmth, this.warmthTarget, Math.min(1, dt * 1.8));
    this.fireBoost = Math.max(0, this.fireBoost - dt * 0.32);
    this.steamBoost = Math.max(0, this.steamBoost - dt * 0.38);
    this.dombraBoost = Math.max(0, this.dombraBoost - dt * 0.3);
    var i;

    for (i = 0; i < this.snow.length; i++) {
      var s = this.snow[i];
      s.y += s.vy * dt;
      s.x += Math.sin(now * 0.0009 + s.phase) * 0.02 * dt;
      if (s.y > 1.03) { s.y = -0.03; s.x = Math.random(); }
    }
    for (i = 0; i < this.embers.length; i++) {
      var em = this.embers[i];
      em.life += dt * (0.5 + this.fireBoost * 0.6);
      em.y -= em.vy * dt * (1 + this.fireBoost);
      if (em.life >= 1 || em.y < 0) { em.life = 0; em.y = rnd(0.75, 0.95); em.x = rnd(0.2, 0.8); }
    }
    for (i = 0; i < this.steam.length; i++) {
      var sm = this.steam[i];
      sm.y += sm.speed * dt * (1 + this.steamBoost * 1.5);
      if (sm.y > 1) sm.y = 0;
    }
    if (this.fireworksActive) {
      if (now > this.fireworksUntil) this.fireworksActive = false;
      else if (now >= this.nextFireworkAt) {
        this._spawnFirework();
        this.nextFireworkAt = now + rnd(900, 1900);
      }
    }
    for (var f = this.fireworks.length - 1; f >= 0; f--) {
      var fw = this.fireworks[f];
      fw.age += dt;
      if (fw.age >= fw.maxAge) { this.fireworks.splice(f, 1); continue; }
      for (var p = 0; p < fw.parts.length; p++) {
        var pt = fw.parts[p];
        pt.vx *= 0.982; pt.vy = pt.vy * 0.982 + 0.03 * dt;
        pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      }
    }
    for (var sp = this.sparkles.length - 1; sp >= 0; sp--) {
      var sk = this.sparkles[sp];
      sk.life -= dt * 0.8;
      if (sk.life <= 0) { this.sparkles.splice(sp, 1); continue; }
      sk.x += sk.vx * dt; sk.y += sk.vy * dt; sk.vy += (sk.grav || 0) * dt;
    }
    for (var n = this.notes.length - 1; n >= 0; n--) {
      var nt = this.notes[n];
      nt.life -= dt * 0.38;
      if (nt.life <= 0) { this.notes.splice(n, 1); continue; }
      nt.x += (nt.vx + Math.sin(now * 0.004 + nt.phase) * 18) * dt;
      nt.y += nt.vy * dt;
    }
  };

  RoomScene.prototype.render = function (now) {
    var ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    this._drawEffects(ctx, this.w, this.h, now || performance.now());
  };

  RoomScene.prototype._drawEffects = function (ctx, W, H, now) {
    var t = now * 0.001;
    var warmth = this.warmth;

    this._drawWindowEffects(ctx, W, H, t);
    this._drawFireplaceEffects(ctx, W, H, t, warmth);
    this._drawDombraGlow(ctx, W, H, t);
    this._drawSamovarSteam(ctx, W, H, t);
    this._drawTreeGlints(ctx, W, H, t, warmth);
    this._drawStarGlow(ctx, W, H, t, warmth);
    this._drawBokeh(ctx, W, H, t, warmth);
    this._drawRoomWarmth(ctx, W, H, warmth);
    this._drawSparklesAndNotes(ctx, W, H);
  };

  RoomScene.prototype._drawWindowEffects = function (ctx, W, H, t) {
    var x = WIN.x * W, y = WIN.y * H, w = WIN.w * W, h = WIN.h * H;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    // Тихий салют в ночном небе над Алатау
    for (var f = 0; f < this.fireworks.length; f++) {
      var fw = this.fireworks[f];
      var prog = fw.age / fw.maxAge;
      var alpha = prog < 0.12 ? prog / 0.12 : Math.max(0, 1 - (prog - 0.12) / 0.88);
      var fx = x + fw.cx * w, fy = y + fw.cy * h;
      // светящиеся лучи от центра к искрам
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var q = 0; q < fw.parts.length; q += 1) {
        var rp = fw.parts[q];
        var ex = x + rp.x * w, ey = y + rp.y * h;
        var lg = ctx.createLinearGradient(fx, fy, ex, ey);
        lg.addColorStop(0, 'rgba(255, 240, 200, 0)');
        lg.addColorStop(1, rp.color);
        ctx.globalAlpha = alpha * 0.55;
        ctx.strokeStyle = lg;
        ctx.lineWidth = Math.max(1, 1.4 * (W / 1280));
        ctx.beginPath();
        ctx.moveTo(fx + (ex - fx) * 0.25, fy + (ey - fy) * 0.25);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
      ctx.restore();
      var halo = ctx.createRadialGradient(fx, fy, 2, fx, fy, w * 0.22);
      halo.addColorStop(0, 'rgba(255, 236, 180, ' + (alpha * 0.6).toFixed(3) + ')');
      halo.addColorStop(1, 'rgba(255, 236, 180, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(fx, fy, w * 0.22, 0, TWO_PI); ctx.fill();

      for (var p = 0; p < fw.parts.length; p++) {
        var pt = fw.parts[p];
        var px = x + pt.x * w, py = y + pt.y * h;
        var tw = 0.7 + 0.3 * Math.sin(t * 16 + p * 1.7);
        var a = clamp(alpha * tw, 0, 1);
        ctx.globalAlpha = a * 0.7;
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(1, pt.r * 0.8 * (W / 1920));
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - pt.vx * w * 0.12, py - pt.vy * h * 0.12);
        ctx.stroke();
        var rr = pt.r * (W / 1280) * 1.05;
        var pg = ctx.createRadialGradient(px, py, 0, px, py, rr * 2.2);
        pg.addColorStop(0, pt.color);
        pg.addColorStop(0.45, pt.color);
        pg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = a;
        ctx.fillStyle = pg;
        ctx.beginPath(); ctx.arc(px, py, rr * 2.2, 0, TWO_PI); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = a * 0.85;
        ctx.beginPath(); ctx.arc(px, py, rr * 0.55, 0, TWO_PI); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Падающий снег за окном
    for (var i = 0; i < this.snow.length; i++) {
      var s = this.snow[i];
      var sx = x + s.x * w, sy = y + s.y * h;
      var sr = s.r * (W / 1280 + 0.35);
      ctx.fillStyle = 'rgba(235, 245, 255, ' + (0.75 * s.a).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TWO_PI); ctx.fill();
    }
    ctx.restore();
  };

  RoomScene.prototype._drawFireplaceEffects = function (ctx, W, H, t, warmth) {
    var f = { x: W * 0.112, y: H * 0.445, w: W * 0.15, h: H * 0.225 };
    var flick = 0.85 + Math.sin(t * 8.3) * 0.08 + Math.sin(t * 13.7) * 0.05;
    var boost = 1 + this.fireBoost * 0.9;
    var cx = f.x + f.w * 0.5, cy = f.y + f.h * 0.72;

    // Мерцающее свечение огня
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    var g = ctx.createRadialGradient(cx, cy, 4, cx, cy, f.w * (1.25 + this.fireBoost * 0.6));
    var a = clamp((0.16 + warmth * 0.12) * flick * boost, 0, 0.75);
    g.addColorStop(0, 'rgba(255, 190, 90, ' + a.toFixed(3) + ')');
    g.addColorStop(0.5, 'rgba(255, 130, 40, ' + (a * 0.45).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(255, 110, 30, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, f.w * (1.25 + this.fireBoost * 0.6), 0, TWO_PI); ctx.fill();

    // Подсветка пламени внутри топки
    var fg = ctx.createRadialGradient(cx, cy, 2, cx, cy, f.w * 0.42);
    fg.addColorStop(0, 'rgba(255, 225, 140, ' + clamp(0.18 * flick * boost, 0, 0.6).toFixed(3) + ')');
    fg.addColorStop(1, 'rgba(255, 150, 50, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(cx, cy, f.w * 0.42, 0, TWO_PI); ctx.fill();

    // Тёплый отблеск на полу и ковре перед камином
    var fl = ctx.createRadialGradient(cx - f.w * 0.2, H * 0.76, 4, cx - f.w * 0.2, H * 0.76, f.w * 1.6);
    fl.addColorStop(0, 'rgba(255, 160, 70, ' + (0.14 * flick * boost).toFixed(3) + ')');
    fl.addColorStop(1, 'rgba(255, 140, 50, 0)');
    ctx.fillStyle = fl;
    ctx.save();
    ctx.translate(cx - f.w * 0.2, H * 0.76); ctx.scale(1, 0.35);
    ctx.beginPath(); ctx.arc(0, 0, f.w * 1.6, 0, TWO_PI); ctx.fill();
    ctx.restore();

    // Искры, поднимающиеся в топке
    for (var i = 0; i < this.embers.length; i++) {
      var em = this.embers[i];
      var ex = f.x + em.x * f.w + Math.sin(t * 3 + i) * 3;
      var ey = f.y + em.y * f.h;
      ctx.fillStyle = 'rgba(255, 205, 110, ' + ((1 - em.life) * 0.9).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(ex, ey, em.r * (W / 1400 + 0.3), 0, TWO_PI); ctx.fill();
    }
    ctx.restore();
  };

  RoomScene.prototype._drawDombraGlow = function (ctx, W, H, t) {
    if (this.dombraBoost <= 0) return;
    var d = this._dombraCenter();
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    var g = ctx.createRadialGradient(d.x, d.y, 4, d.x, d.y, W * 0.11);
    g.addColorStop(0, 'rgba(255, 220, 140, ' + (0.42 * this.dombraBoost).toFixed(3) + ')');
    g.addColorStop(0.6, 'rgba(90, 210, 195, ' + (0.16 * this.dombraBoost).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(90, 210, 195, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(d.x, d.y, W * 0.11, 0, TWO_PI); ctx.fill();
    ctx.restore();
  };

  RoomScene.prototype._drawSamovarSteam = function (ctx, W, H, t) {
    var s = this._samovarTop();
    var scale = W / 1280;
    var base = 0.42 + this.steamBoost * 0.4;
    for (var i = 0; i < this.steam.length; i++) {
      var sm = this.steam[i];
      var rise = (95 + this.steamBoost * 60) * scale;
      var py = s.y - sm.y * rise;
      var px = s.x + sm.x * scale + Math.sin(t * 1.6 + sm.phase + sm.y * 4) * 11 * scale + sm.y * 14 * scale;
      var r = sm.r * scale * (0.7 + sm.y * 1.2);
      var a = Math.sin(sm.y * Math.PI) * base;
      var g = ctx.createRadialGradient(px, py, 1, px, py, r);
      g.addColorStop(0, 'rgba(255, 250, 240, ' + a.toFixed(3) + ')');
      g.addColorStop(0.6, 'rgba(240, 248, 255, ' + (a * 0.45).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(240, 248, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(px, py, r, 0, TWO_PI); ctx.fill();
    }
  };

  RoomScene.prototype._drawTreeGlints = function (ctx, W, H, t, warmth) {
    var modes = [
      ['#ffe9a6', '#ffd36b', '#fff6d6', '#ffbf5c', '#ffe9a6'],
      ['#fff6d6', '#ffe39a', '#fff0c0', '#ffd27a', '#fff6d6'],
      ['#ffe08a', '#ff7a8a', '#6fe3cf', '#7fc4ff', '#ffd36b']
    ][this.garlandMode];
    var count = Math.round(this.treeGlints.length * clamp(0.35 + warmth * 0.65, 0, 1));
    var scale = W / 1280;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (var i = 0; i < count; i++) {
      var gl = this.treeGlints[i];
      var tw = 0.5 + 0.5 * Math.sin(t * (this.garlandMode === 1 ? 5.0 : 2.2) * gl.speed / 2 + gl.phase);
      var x = gl.x * W, y = gl.y * H;
      var rad = (2.5 + tw * 4.5 + warmth * 2) * scale;
      var col = modes[gl.hue];
      var g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, col);
      g.addColorStop(0.35, col);
      g.addColorStop(1, 'rgba(255, 210, 110, 0)');
      ctx.globalAlpha = clamp(0.25 + tw * 0.6, 0, 1);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, rad, 0, TWO_PI); ctx.fill();
      if (tw > 0.82) {
        ctx.globalAlpha = (tw - 0.82) * 4;
        ctx.strokeStyle = '#fffbe8';
        ctx.lineWidth = 1.1 * scale;
        var L = rad * 1.3;
        ctx.beginPath();
        ctx.moveTo(x - L, y); ctx.lineTo(x + L, y);
        ctx.moveTo(x, y - L); ctx.lineTo(x, y + L);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  RoomScene.prototype._drawStarGlow = function (ctx, W, H, t, warmth) {
    var x = W * 0.468, y = H * 0.073;
    var pulse = 1 + Math.sin(t * 2.4) * 0.08;
    var r = W * (0.035 + warmth * 0.03) * pulse;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    var g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(255, 240, 180, ' + (0.35 + warmth * 0.4).toFixed(3) + ')');
    g.addColorStop(0.5, 'rgba(255, 205, 100, ' + (0.14 + warmth * 0.2).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(255, 190, 80, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TWO_PI); ctx.fill();
    ctx.restore();
  };

  RoomScene.prototype._drawBokeh = function (ctx, W, H, t, warmth) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (var i = 0; i < this.bokeh.length; i++) {
      var b = this.bokeh[i];
      var vis = clamp((warmth - b.order * 0.85) / 0.2, 0, 1);
      if (vis <= 0) continue;
      var tw = 0.7 + 0.3 * Math.sin(t * b.speed + b.phase);
      var x = b.x * W, y = b.y * H + Math.sin(t * 0.4 + b.phase) * 6;
      var r = b.r * (W / 1280);
      var g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255, 214, 130, ' + (0.34 * vis * tw).toFixed(3) + ')');
      g.addColorStop(0.7, 'rgba(255, 190, 100, ' + (0.16 * vis * tw).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(255, 180, 90, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TWO_PI); ctx.fill();
    }
    ctx.restore();
  };

  RoomScene.prototype._drawRoomWarmth = function (ctx, W, H, warmth) {
    // Сумеречный вечер в начале → тёплое золотое сияние по мере появления шаров
    var dusk = 0.30 * (1 - warmth);
    if (dusk > 0.005) {
      ctx.fillStyle = 'rgba(10, 14, 38, ' + dusk.toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }
    if (warmth > 0.005) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      var g = ctx.createRadialGradient(W * 0.47, H * 0.42, 20, W * 0.47, H * 0.45, W * 0.6);
      g.addColorStop(0, 'rgba(255, 196, 110, ' + (0.17 * warmth).toFixed(3) + ')');
      g.addColorStop(0.6, 'rgba(230, 140, 60, ' + (0.07 * warmth).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(200, 120, 50, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  };

  RoomScene.prototype._drawSparklesAndNotes = function (ctx, W, H) {
    var i;
    for (i = 0; i < this.sparkles.length; i++) {
      var s = this.sparkles[i];
      ctx.save();
      ctx.globalAlpha = clamp(s.life, 0, 1);
      ctx.fillStyle = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TWO_PI); ctx.fill();
      ctx.restore();
    }
    for (i = 0; i < this.notes.length; i++) {
      var n = this.notes[i];
      ctx.save();
      ctx.globalAlpha = clamp(n.life, 0, 1);
      ctx.font = 'bold ' + Math.round(n.size * (W / 1280 + 0.2)) + 'px Georgia, serif';
      ctx.fillStyle = i % 2 ? '#ffe39a' : '#9ff0e2';
      ctx.shadowColor = 'rgba(255, 220, 140, 0.9)';
      ctx.shadowBlur = 12;
      ctx.fillText(n.g, n.x, n.y);
      ctx.restore();
    }
  };

  // Открытка: фон 3D-комнаты + живые эффекты + все шары и фото-медальоны
  RoomScene.prototype.exportSnapshot = function (ornaments, callback) {
    var self = this;
    var outW = 1920, outH = 1080;
    var off = document.createElement('canvas');
    off.width = outW; off.height = outH;
    var ctx = off.getContext('2d');

    function drawBg(done) {
      if (self.bgReady) { ctx.drawImage(self.bg, 0, 0, outW, outH); done(); return; }
      var img = new Image();
      img.onload = function () { ctx.drawImage(img, 0, 0, outW, outH); done(); };
      img.onerror = function () { ctx.fillStyle = '#1a100c'; ctx.fillRect(0, 0, outW, outH); done(); };
      var bgEl2 = document.getElementById('room-bg');
      img.src = global.ROOM_BG_DATA || (bgEl2 ? bgEl2.getAttribute('src') : '') || '';
    }

    function loadImg(src) {
      return new Promise(function (resolve) {
        var im = new Image();
        im.onload = function () { resolve(im); };
        im.onerror = function () { resolve(null); };
        im.src = src;
      });
    }

    var PAL = {
      gold: ['#fff6cf', '#f6bf4f', '#b8741a', '#6e3f08'],
      ruby: ['#ffc0c4', '#e0404f', '#9a1c2c', '#4f0a15'],
      emerald: ['#b8f7da', '#2fa977', '#14643f', '#07301e'],
      frost: ['#e0f5ff', '#5fb0ee', '#2a64a0', '#12325a'],
      amber: ['#ffe9bf', '#f59a3a', '#b5570f', '#5e2a05']
    };
    var TURQ = '#1fb3a6';

    function drawBall(x, y, R, color) {
      var pal = PAL[color] || PAL.gold;
      var top = y + 10, cy = top + R;
      // лента-петелька
      ctx.strokeStyle = '#e9c36a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, top - 7); ctx.stroke();
      // золотой колпачок
      var cap = ctx.createLinearGradient(x - 8, 0, x + 8, 0);
      cap.addColorStop(0, '#9e6e1b'); cap.addColorStop(0.5, '#ffe49b'); cap.addColorStop(1, '#8a5d14');
      ctx.fillStyle = cap;
      ctx.fillRect(x - 8, top - 8, 16, 9);
      // тень
      ctx.save();
      ctx.shadowColor = pal[1]; ctx.shadowBlur = 22;
      var g = ctx.createRadialGradient(x - R * 0.35, cy - R * 0.4, R * 0.08, x, cy, R * 1.05);
      g.addColorStop(0, pal[0]); g.addColorStop(0.35, pal[1]); g.addColorStop(0.8, pal[2]); g.addColorStop(1, pal[3]);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, cy, R, 0, TWO_PI); ctx.fill();
      ctx.restore();
      // казахский орнамент-поясок
      ctx.save();
      ctx.beginPath(); ctx.arc(x, cy, R, 0, TWO_PI); ctx.clip();
      ctx.strokeStyle = 'rgba(255, 236, 180, 0.55)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (var k = -3; k <= 3; k++) {
        var dx = k * R * 0.3;
        ctx.moveTo(x + dx - R * 0.12, cy + R * 0.05);
        ctx.lineTo(x + dx, cy - R * 0.1);
        ctx.lineTo(x + dx + R * 0.12, cy + R * 0.05);
        ctx.lineTo(x + dx, cy + R * 0.2);
        ctx.closePath();
      }
      ctx.stroke();
      ctx.restore();
      // блик стекла
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.ellipse(x - R * 0.38, cy - R * 0.45, R * 0.26, R * 0.14, -0.6, 0, TWO_PI); ctx.fill();
      ctx.strokeStyle = 'rgba(255, 244, 210, 0.5)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, cy, R, 0, TWO_PI); ctx.stroke();
    }

    function drawPhoto(x, y, R, img) {
      var top = y + 10, cy = top + R;
      ctx.strokeStyle = '#e9c36a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, top - 7); ctx.stroke();
      var cap = ctx.createLinearGradient(x - 8, 0, x + 8, 0);
      cap.addColorStop(0, '#9e6e1b'); cap.addColorStop(0.5, '#ffe49b'); cap.addColorStop(1, '#8a5d14');
      ctx.fillStyle = cap;
      ctx.fillRect(x - 8, top - 8, 16, 9);
      ctx.save();
      ctx.shadowColor = 'rgba(255, 212, 118, 0.9)'; ctx.shadowBlur = 20;
      var rim = ctx.createLinearGradient(x - R, cy - R, x + R, cy + R);
      rim.addColorStop(0, '#fff2be'); rim.addColorStop(0.5, '#d99b32'); rim.addColorStop(1, '#8c5a14');
      ctx.fillStyle = rim;
      ctx.beginPath(); ctx.arc(x, cy, R, 0, TWO_PI); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = TURQ; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, cy, R - 6, 0, TWO_PI); ctx.stroke();
      if (img) {
        ctx.save();
        ctx.beginPath(); ctx.arc(x, cy, R - 8, 0, TWO_PI); ctx.clip();
        ctx.drawImage(img, x - (R - 8), cy - (R - 8), (R - 8) * 2, (R - 8) * 2);
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.ellipse(x - R * 0.45, cy - R * 0.55, R * 0.22, R * 0.1, -0.6, 0, TWO_PI); ctx.fill();
    }

    drawBg(function () {
      var prevW = self.w, prevH = self.h;
      self.w = outW; self.h = outH;
      self._drawEffects(ctx, outW, outH, performance.now());

      var scale = prevH / 1080;
      var ballR = Math.round(27 * Math.min(1.15, Math.max(0.7, scale))) * (outW / prevW) * 0.98;
      ballR = Math.max(24, Math.min(32, ballR));
      var photoR = ballR * 1.24;

      var jobs = ornaments.map(function (orn, idx) {
        var pt = self.getSlotPoint(orn.slot != null ? orn.slot : idx);
        if (orn.photo) {
          return loadImg(orn.photo).then(function (img) { drawPhoto(pt.x, pt.y, photoR, img); });
        }
        drawBall(pt.x, pt.y, ballR, orn.color);
        return Promise.resolve();
      });
      self.w = prevW; self.h = prevH;

      Promise.all(jobs).then(function () {
        ctx.save();
        ctx.font = 'bold 34px Georgia, serif';
        ctx.textAlign = 'left';
        ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 10;
        ctx.fillStyle = 'rgba(255, 240, 200, 0.95)';
        ctx.fillText('✨ Уютная новогодняя комната · Наши пожелания', 36, outH - 34);
        ctx.restore();
        callback(off.toDataURL('image/png'));
      });
    });
  };

  global.RoomScene = RoomScene;
  global.TREE_SLOTS_COUNT = TREE_SLOTS.length;
})(window);
