/* Illustrated cozy New Year living room Canvas renderer */
(function (global) {
  'use strict';

  var TWO_PI = Math.PI * 2;

  // 28 aesthetically spaced ornament slots normalized to tree bounding triangle:
  // tx: -1..1 horizontal ratio of tree half-width at that tier, ty: 0 (top) .. 1 (bottom)
  var TREE_SLOTS = [
    { tx: 0.00, ty: 0.16 },
    { tx: -0.34, ty: 0.25 }, { tx: 0.34, ty: 0.25 },
    { tx: -0.10, ty: 0.34 }, { tx: 0.48, ty: 0.35 }, { tx: -0.52, ty: 0.36 },
    { tx: 0.18, ty: 0.43 }, { tx: -0.30, ty: 0.45 }, { tx: 0.62, ty: 0.47 },
    { tx: -0.64, ty: 0.48 }, { tx: 0.00, ty: 0.53 }, { tx: 0.38, ty: 0.55 },
    { tx: -0.42, ty: 0.57 }, { tx: 0.72, ty: 0.59 }, { tx: -0.72, ty: 0.60 },
    { tx: -0.14, ty: 0.64 }, { tx: 0.20, ty: 0.66 }, { tx: 0.54, ty: 0.68 },
    { tx: -0.55, ty: 0.69 }, { tx: 0.80, ty: 0.72 }, { tx: -0.80, ty: 0.73 },
    { tx: 0.02, ty: 0.75 }, { tx: -0.30, ty: 0.77 }, { tx: 0.35, ty: 0.78 },
    { tx: -0.64, ty: 0.81 }, { tx: 0.66, ty: 0.82 }, { tx: -0.12, ty: 0.85 },
    { tx: 0.18, ty: 0.86 }
  ];

  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function RoomScene(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.w = 1280;
    this.h = 720;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.warmthTarget = 0.08;
    this.warmth = 0.08;
    this.fireBoost = 0;
    this.steamBoost = 0;
    this.garlandMode = 0; // 0: soft warm glow, 1: gentle twinkle, 2: festive gold-ruby-emerald
    this.fireworksActive = false;
    this.fireworksUntil = 0;
    this.nextFireworkAt = 0;

    this.snow = [];
    this.stars = [];
    this.embers = [];
    this.steam = [];
    this.fireworks = [];
    this.sparkles = [];
    this.treeLights = [];

    this._initParticles();
    this.resize();
  }

  RoomScene.prototype._initParticles = function () {
    var i;
    for (i = 0; i < 65; i++) {
      this.snow.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.1 + Math.random() * 2.4,
        vy: 0.035 + Math.random() * 0.06,
        vx: (Math.random() - 0.5) * 0.025,
        phase: Math.random() * TWO_PI
      });
    }
    for (i = 0; i < 42; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random() * 0.72,
        r: 0.7 + Math.random() * 1.6,
        phase: Math.random() * TWO_PI,
        speed: 1.2 + Math.random() * 2.4
      });
    }
    for (i = 0; i < 24; i++) {
      this.embers.push({
        x: Math.random(),
        y: Math.random(),
        vy: 0.25 + Math.random() * 0.45,
        vx: (Math.random() - 0.5) * 0.2,
        r: 1 + Math.random() * 2.2,
        life: Math.random()
      });
    }
    for (i = 0; i < 16; i++) {
      this.steam.push({
        x: (Math.random() - 0.5) * 14,
        y: Math.random(),
        r: 6 + Math.random() * 12,
        speed: 0.14 + Math.random() * 0.14,
        phase: Math.random() * TWO_PI
      });
    }
    // Draped tree garland bulb positions (normalized to tree triangle)
    var tiers = [0.22, 0.36, 0.50, 0.64, 0.78, 0.90];
    for (var t = 0; t < tiers.length; t++) {
      var ty = tiers[t];
      var count = 5 + t * 2;
      for (var k = 0; k < count; k++) {
        var frac = count === 1 ? 0.5 : k / (count - 1);
        var tx = lerp(-0.82, 0.82, frac);
        var sag = Math.sin(frac * Math.PI) * 0.045;
        this.treeLights.push({
          tx: tx,
          ty: ty + sag,
          phase: Math.random() * TWO_PI,
          hueIdx: (t + k) % 4
        });
      }
    }
  };

  RoomScene.prototype.resize = function () {
    var rect = this.canvas.getBoundingClientRect();
    this.w = Math.max(320, rect.width || window.innerWidth);
    this.h = Math.max(320, rect.height || window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
  };

  RoomScene.prototype.setWarmthByCount = function (count) {
    // 0 ornaments -> 0.08, 1 -> 0.24, 4 -> 0.60, 8+ -> 1.0
    this.warmthTarget = clamp(0.08 + Math.min(count, 8) * 0.115, 0.08, 1.0);
  };

  RoomScene.prototype.stokeFire = function () {
    this.fireBoost = 1.0;
    var lay = this.getLayout();
    for (var i = 0; i < 16; i++) {
      this.sparkles.push({
        x: lay.fireplace.x + lay.fireplace.w * (0.25 + Math.random() * 0.5),
        y: lay.fireplace.y + lay.fireplace.h * (0.68 + Math.random() * 0.16),
        vx: (Math.random() - 0.5) * 70,
        vy: -55 - Math.random() * 95,
        r: 2 + Math.random() * 3,
        life: 1.0,
        color: i % 2 === 0 ? '#ffd87a' : '#ff8c3b'
      });
    }
  };

  RoomScene.prototype.puffSamovar = function () {
    this.steamBoost = 1.0;
    var lay = this.getLayout();
    var sx = lay.samovar.x + lay.samovar.w * 0.5;
    var sy = lay.samovar.y + lay.samovar.h * 0.15;
    for (var i = 0; i < 14; i++) {
      this.sparkles.push({
        x: sx + (Math.random() - 0.5) * 34,
        y: sy + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 40,
        vy: -35 - Math.random() * 65,
        r: 2 + Math.random() * 2.5,
        life: 1.0,
        color: '#fff1c4'
      });
    }
  };

  RoomScene.prototype.cycleGarlandMode = function () {
    this.garlandMode = (this.garlandMode + 1) % 3;
    return this.garlandMode;
  };

  RoomScene.prototype.burstAtSlot = function (slotIdx) {
    var pt = this.getSlotPoint(slotIdx);
    var colors = ['#ffe596', '#ffbd59', '#ffffff', '#ff8e99'];
    for (var i = 0; i < 22; i++) {
      var ang = (i / 22) * TWO_PI + Math.random() * 0.2;
      var spd = 35 + Math.random() * 95;
      this.sparkles.push({
        x: pt.x,
        y: pt.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 15,
        r: 2 + Math.random() * 3.2,
        life: 1.0,
        color: colors[i % colors.length]
      });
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
    this.fireworksUntil = now + (typeof durationMs === 'number' ? durationMs : 18000);
    this.nextFireworkAt = now;
    this._spawnFirework();
    setTimeout(function () { if (this.fireworksActive) this._spawnFirework(); }.bind(this), 360);
    return true;
  };

  RoomScene.prototype._spawnFirework = function () {
    var palettes = [
      ['#ffe8a3', '#ffb94e', '#fff6dc'],
      ['#ffd0e0', '#ff8fb1', '#fff2f7'],
      ['#bde4ff', '#7ac4ff', '#eef8ff'],
      ['#d5ffd9', '#7ef0a6', '#f4ffdf']
    ];
    var pal = palettes[Math.floor(Math.random() * palettes.length)];
    var cx = 0.16 + Math.random() * 0.68;
    var cy = 0.16 + Math.random() * 0.42;
    var parts = [];
    var n = 28 + Math.floor(Math.random() * 14);
    for (var i = 0; i < n; i++) {
      var a = (i / n) * TWO_PI + (Math.random() - 0.5) * 0.15;
      var sp = 0.08 + Math.random() * 0.16;
      parts.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        color: pal[i % pal.length],
        r: 1.3 + Math.random() * 1.9,
        drag: 0.965
      });
    }
    this.fireworks.push({
      cx: cx,
      cy: cy,
      color: pal[0],
      age: 0,
      maxAge: 2.3 + Math.random() * 0.7,
      parts: parts
    });
    if (global.RoomSound) global.RoomSound.playSoftFirework();
  };

  RoomScene.prototype.getLayout = function () {
    var W = this.w, H = this.h;
    var floorY = H * 0.77;

    var tree = {
      cx: W * 0.505,
      topY: H * 0.135,
      bottomY: H * 0.805,
      halfW: Math.min(W * 0.165, H * 0.275)
    };

    var fireplace = {
      x: W * 0.155,
      y: H * 0.405,
      w: Math.min(W * 0.19, H * 0.30),
      h: floorY - H * 0.405 + H * 0.02
    };

    var win = {
      x: W * 0.685,
      y: H * 0.145,
      w: W * 0.255,
      h: H * 0.425
    };

    var table = {
      cx: W * 0.815,
      y: H * 0.705,
      rx: Math.min(W * 0.115, H * 0.19),
      ry: H * 0.044
    };

    var samovar = {
      x: table.cx - table.rx * 0.42,
      y: table.y - H * 0.185,
      w: table.rx * 0.84,
      h: H * 0.205
    };

    var star = {
      x: tree.cx - 34,
      y: tree.topY - 34,
      w: 68,
      h: 68
    };

    return {
      floorY: floorY,
      tree: tree,
      fireplace: fireplace,
      win: win,
      table: table,
      samovar: samovar,
      star: star
    };
  };

  RoomScene.prototype.getSlotPoint = function (idx) {
    var lay = this.getLayout();
    var t = lay.tree;
    var slot = TREE_SLOTS[idx % TREE_SLOTS.length];
    var y = lerp(t.topY + 26, t.bottomY - 26, slot.ty);
    var halfWAtY = t.halfW * (0.14 + 0.86 * slot.ty);
    var x = t.cx + slot.tx * halfWAtY;
    return { x: x, y: y };
  };

  RoomScene.prototype.step = function (dt, now) {
    this.warmth = lerp(this.warmth, this.warmthTarget, Math.min(1, dt * 2.2));
    this.fireBoost = Math.max(0, this.fireBoost - dt * 0.35);
    this.steamBoost = Math.max(0, this.steamBoost - dt * 0.42);

    // Snow
    for (var i = 0; i < this.snow.length; i++) {
      var s = this.snow[i];
      s.y += s.vy * dt;
      s.x += (s.vx + Math.sin(now * 0.001 + s.phase) * 0.015) * dt;
      if (s.y > 1.04) { s.y = -0.04; s.x = Math.random(); }
      if (s.x < -0.04) s.x = 1.04;
      if (s.x > 1.04) s.x = -0.04;
    }

    // Embers
    for (var e = 0; e < this.embers.length; e++) {
      var em = this.embers[e];
      em.life += dt * (0.55 + this.fireBoost * 0.55);
      em.y -= em.vy * dt * (1 + this.fireBoost * 0.9);
      em.x += Math.sin(now * 0.004 + e) * 0.08 * dt + em.vx * dt;
      if (em.life >= 1 || em.y < 0) {
        em.life = 0;
        em.y = 0.85 + Math.random() * 0.15;
        em.x = 0.2 + Math.random() * 0.6;
      }
    }

    // Steam
    for (var st = 0; st < this.steam.length; st++) {
      var sm = this.steam[st];
      sm.y += sm.speed * dt * (1 + this.steamBoost * 1.4);
      if (sm.y > 1) sm.y = 0;
    }

    // Fireworks
    if (this.fireworksActive) {
      if (now > this.fireworksUntil) {
        this.fireworksActive = false;
      } else if (now >= this.nextFireworkAt) {
        this._spawnFirework();
        this.nextFireworkAt = now + 1100 + Math.random() * 1400;
      }
    }
    for (var f = this.fireworks.length - 1; f >= 0; f--) {
      var fw = this.fireworks[f];
      fw.age += dt;
      if (fw.age >= fw.maxAge) {
        this.fireworks.splice(f, 1);
        continue;
      }
      for (var p = 0; p < fw.parts.length; p++) {
        var pt = fw.parts[p];
        pt.vx *= pt.drag;
        pt.vy = pt.vy * pt.drag + 0.05 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
      }
    }

    // Sparkles
    for (var sp = this.sparkles.length - 1; sp >= 0; sp--) {
      var sk = this.sparkles[sp];
      sk.life -= dt * 0.95;
      if (sk.life <= 0) {
        this.sparkles.splice(sp, 1);
        continue;
      }
      sk.x += sk.vx * dt;
      sk.y += sk.vy * dt;
      sk.vy += 65 * dt;
    }
  };

  RoomScene.prototype.render = function (now, targetCtx, targetW, targetH) {
    var ctx = targetCtx || this.ctx;
    var W = targetW || this.w;
    var H = targetH || this.h;
    var dpr = targetCtx ? 1 : this.dpr;
    var prevW = this.w, prevH = this.h;
    if (targetCtx) { this.w = W; this.h = H; }
    var lay = this.getLayout();
    var t = (now || performance.now()) * 0.001;
    var warmth = this.warmth;

    ctx.save();
    ctx.scale(dpr, dpr);

    this._drawWallsAndFloor(ctx, W, H, lay, warmth, t);
    this._drawWindow(ctx, W, H, lay.win, t, warmth);
    this._drawOverheadGarlands(ctx, W, H, warmth, t);
    this._drawFloorLamp(ctx, W, H, lay.floorY, warmth, t);
    this._drawFireplace(ctx, lay.fireplace, warmth, t);
    this._drawChristmasTree(ctx, lay.tree, warmth, t);
    this._drawTeaTableAndSamovar(ctx, lay.table, lay.samovar, warmth, t);
    this._drawSparkles(ctx);
    this._drawAmbientVignette(ctx, W, H, warmth);

    ctx.restore();
    if (targetCtx) { this.w = prevW; this.h = prevH; }
  };

  RoomScene.prototype._drawWallsAndFloor = function (ctx, W, H, lay, warmth, t) {
    var floorY = lay.floorY;

    // Upper cozy wallpaper gradient (shifts from deep twilight plum-indigo to warm chocolate-burgundy)
    var wallGrad = ctx.createLinearGradient(0, 0, 0, floorY);
    wallGrad.addColorStop(0, warmth > 0.5 ? '#261420' : '#181020');
    wallGrad.addColorStop(0.55, warmth > 0.5 ? '#351c22' : '#241624');
    wallGrad.addColorStop(1, '#261519');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, W, floorY);

    // Subtle warm wallpaper stripes
    ctx.fillStyle = 'rgba(255, 210, 145, ' + (0.018 + warmth * 0.022).toFixed(3) + ')';
    var stripeW = Math.max(28, W / 42);
    for (var sx = 0; sx < W; sx += stripeW * 2) {
      ctx.fillRect(sx, 0, stripeW * 0.45, floorY);
    }

    // Warm golden ambient glow across the room wall as warmth increases
    var roomGlow = ctx.createRadialGradient(W * 0.48, H * 0.42, 20, W * 0.48, H * 0.45, W * 0.62);
    roomGlow.addColorStop(0, 'rgba(255, 196, 108, ' + (0.09 + warmth * 0.22).toFixed(3) + ')');
    roomGlow.addColorStop(0.55, 'rgba(220, 128, 56, ' + (0.03 + warmth * 0.09).toFixed(3) + ')');
    roomGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = roomGlow;
    ctx.fillRect(0, 0, W, floorY);

    // Wainscoting wooden lower wall
    var wainY = H * 0.56;
    var wainGrad = ctx.createLinearGradient(0, wainY, 0, floorY);
    wainGrad.addColorStop(0, '#331e18');
    wainGrad.addColorStop(1, '#21120e');
    ctx.fillStyle = wainGrad;
    ctx.fillRect(0, wainY, W, floorY - wainY);

    // Chair rail molding
    ctx.fillStyle = '#4f3023';
    ctx.fillRect(0, wainY - 5, W, 8);
    ctx.fillStyle = 'rgba(255, 214, 150, 0.16)';
    ctx.fillRect(0, wainY - 5, W, 2);

    // Wainscoting panels
    var panelCount = 12;
    var pw = W / panelCount;
    ctx.strokeStyle = 'rgba(255, 200, 130, 0.08)';
    ctx.lineWidth = 1.5;
    for (var i = 0; i < panelCount; i++) {
      ctx.strokeRect(i * pw + 14, wainY + 16, pw - 28, floorY - wainY - 30);
    }

    // Wooden floor
    var floorGrad = ctx.createLinearGradient(0, floorY, 0, H);
    floorGrad.addColorStop(0, '#2a1811');
    floorGrad.addColorStop(0.5, '#3b2217');
    floorGrad.addColorStop(1, '#1e100a');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, W, H - floorY);

    // Baseboard
    ctx.fillStyle = '#190d09';
    ctx.fillRect(0, floorY - 4, W, 7);

    // Floorboard perspective lines
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.lineWidth = 1.2;
    for (var p = -6; p <= 18; p++) {
      ctx.beginPath();
      ctx.moveTo(W * (p / 12), floorY);
      ctx.lineTo(W * 0.5 + (W * (p / 12) - W * 0.5) * 1.65, H);
      ctx.stroke();
    }

    // Cozy oval woven rug in front of fireplace & tree
    ctx.save();
    ctx.translate(W * 0.44, floorY + (H - floorY) * 0.44);
    ctx.scale(1, 0.28);
    var rugR = W * 0.27;
    var rugGrad = ctx.createRadialGradient(0, 0, rugR * 0.1, 0, 0, rugR);
    rugGrad.addColorStop(0, '#7c2b35');
    rugGrad.addColorStop(0.65, '#591e27');
    rugGrad.addColorStop(0.84, '#b8863d');
    rugGrad.addColorStop(0.92, '#4a1820');
    rugGrad.addColorStop(1, 'rgba(40, 12, 16, 0)');
    ctx.fillStyle = rugGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rugR, 0, TWO_PI);
    ctx.fill();
    ctx.restore();

    // Warm fireplace glow cast onto the rug/floor
    var fpGlow = ctx.createRadialGradient(
      lay.fireplace.x + lay.fireplace.w * 0.5,
      floorY + 18,
      10,
      lay.fireplace.x + lay.fireplace.w * 0.5,
      floorY + 34,
      lay.fireplace.w * 1.55
    );
    var flicker = 0.88 + Math.sin(t * 7.5) * 0.08 + this.fireBoost * 0.25;
    fpGlow.addColorStop(0, 'rgba(255, 148, 56, ' + (0.32 * flicker).toFixed(3) + ')');
    fpGlow.addColorStop(0.55, 'rgba(255, 112, 34, ' + (0.12 * flicker).toFixed(3) + ')');
    fpGlow.addColorStop(1, 'rgba(255, 100, 30, 0)');
    ctx.fillStyle = fpGlow;
    ctx.fillRect(0, floorY - 20, W * 0.6, H - floorY + 20);
  };

  RoomScene.prototype._drawWindow = function (ctx, W, H, win, t, warmth) {
    var x = win.x, y = win.y, w = win.w, h = win.h;

    // Outer window shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#2d1c16';
    ctx.fillRect(x - 12, y - 12, w + 24, h + 28);
    ctx.restore();

    // Clip inside window glass
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    // Starry winter night sky
    var sky = ctx.createLinearGradient(x, y, x, y + h);
    sky.addColorStop(0, '#071026');
    sky.addColorStop(0.55, '#102247');
    sky.addColorStop(1, '#1d3763');
    ctx.fillStyle = sky;
    ctx.fillRect(x, y, w, h);

    // Subtle aurora shimmer
    var aur = ctx.createRadialGradient(x + w * 0.65, y + h * 0.25, 10, x + w * 0.6, y + h * 0.3, w * 0.7);
    aur.addColorStop(0, 'rgba(110, 195, 255, 0.14)');
    aur.addColorStop(1, 'rgba(110, 195, 255, 0)');
    ctx.fillStyle = aur;
    ctx.fillRect(x, y, w, h);

    // Twinkling stars
    for (var i = 0; i < this.stars.length; i++) {
      var st = this.stars[i];
      var a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * st.speed + st.phase));
      ctx.fillStyle = 'rgba(255, 248, 224, ' + a.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(x + st.x * w, y + st.y * h, st.r, 0, TWO_PI);
      ctx.fill();
    }

    // Soft crescent moon
    var mx = x + w * 0.76, my = y + h * 0.2;
    var moonGlow = ctx.createRadialGradient(mx, my, 4, mx, my, 42);
    moonGlow.addColorStop(0, 'rgba(255, 243, 196, 0.42)');
    moonGlow.addColorStop(1, 'rgba(255, 243, 196, 0)');
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(mx, my, 42, 0, TWO_PI);
    ctx.fill();

    ctx.fillStyle = '#fff5cf';
    ctx.beginPath();
    ctx.arc(mx, my, 15, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#0c1b3b';
    ctx.beginPath();
    ctx.arc(mx + 6, my - 3, 13, 0, TWO_PI);
    ctx.fill();

    // Quiet Fireworks behind the window glass!
    for (var f = 0; f < this.fireworks.length; f++) {
      var fw = this.fireworks[f];
      var prog = fw.age / fw.maxAge;
      var alpha = prog < 0.2 ? prog / 0.2 : Math.max(0, 1 - (prog - 0.2) / 0.8);
      // Center soft halo
      var fwg = ctx.createRadialGradient(
        x + fw.cx * w, y + fw.cy * h, 2,
        x + fw.cx * w, y + fw.cy * h, 56
      );
      fwg.addColorStop(0, 'rgba(255, 232, 168, ' + (alpha * 0.35).toFixed(3) + ')');
      fwg.addColorStop(1, 'rgba(255, 232, 168, 0)');
      ctx.fillStyle = fwg;
      ctx.beginPath();
      ctx.arc(x + fw.cx * w, y + fw.cy * h, 56, 0, TWO_PI);
      ctx.fill();

      for (var p = 0; p < fw.parts.length; p++) {
        var pt = fw.parts[p];
        var px = x + pt.x * w, py = y + pt.y * h;
        var aPart = clamp(alpha * (0.85 + 0.15 * Math.sin(t * 14 + p)), 0, 1);
        ctx.globalAlpha = aPart * 0.72;
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(1.3, pt.r * 0.9);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - pt.vx * w * 0.16, py - pt.vy * h * 0.16);
        ctx.stroke();
        ctx.globalAlpha = aPart;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(px, py, pt.r * 1.35, 0, TWO_PI);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Distant snowy hills & pine silhouettes outside
    ctx.fillStyle = '#183055';
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.quadraticCurveTo(x + w * 0.3, y + h * 0.78, x + w * 0.6, y + h * 0.86);
    ctx.quadraticCurveTo(x + w * 0.85, y + h * 0.92, x + w, y + h * 0.81);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();

    // Snowy ground outside
    ctx.fillStyle = '#cfe4f8';
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.quadraticCurveTo(x + w * 0.5, y + h * 0.88, x + w, y + h * 0.94);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();

    // Pine silhouettes
    var pines = [0.12, 0.24, 0.84, 0.94];
    for (var pi = 0; pi < pines.length; pi++) {
      var px = x + w * pines[pi];
      var ph = h * (0.16 + (pi % 2) * 0.06);
      var py = y + h * 0.93;
      ctx.fillStyle = '#10243d';
      ctx.beginPath();
      ctx.moveTo(px, py - ph);
      ctx.lineTo(px - ph * 0.36, py);
      ctx.lineTo(px + ph * 0.36, py);
      ctx.closePath();
      ctx.fill();
    }

    // Falling snowflakes outside
    ctx.fillStyle = 'rgba(240, 248, 255, 0.85)';
    for (var sn = 0; sn < this.snow.length; sn++) {
      var sf = this.snow[sn];
      ctx.beginPath();
      ctx.arc(x + sf.x * w, y + sf.y * h, sf.r, 0, TWO_PI);
      ctx.fill();
    }

    // Soft frost corners on glass
    var corners = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]];
    for (var c = 0; c < corners.length; c++) {
      var fg = ctx.createRadialGradient(corners[c][0], corners[c][1], 2, corners[c][0], corners[c][1], 55);
      fg.addColorStop(0, 'rgba(220, 242, 255, 0.28)');
      fg.addColorStop(1, 'rgba(220, 242, 255, 0)');
      ctx.fillStyle = fg;
      ctx.fillRect(x, y, w, h);
    }

    ctx.restore();

    // Wooden muntins (window grid)
    ctx.fillStyle = '#3d241b';
    ctx.fillRect(x + w * 0.5 - 4, y, 8, h);
    ctx.fillRect(x, y + h * 0.45 - 4, w, 8);

    // Outer wooden frame & windowsill
    ctx.strokeStyle = '#4f2f22';
    ctx.lineWidth = 10;
    ctx.strokeRect(x - 4, y - 4, w + 8, h + 8);
    ctx.fillStyle = '#5c3828';
    ctx.fillRect(x - 18, y + h + 4, w + 36, 14);
    ctx.fillStyle = 'rgba(255, 224, 175, 0.22)';
    ctx.fillRect(x - 18, y + h + 4, w + 36, 3);

    // Draped velvet curtains on both sides
    this._drawCurtain(ctx, x - 20, y - 16, 44, h + 46, true);
    this._drawCurtain(ctx, x + w - 24, y - 16, 44, h + 46, false);

    // Curtain rod
    ctx.fillStyle = '#c9933b';
    ctx.fillRect(x - 32, y - 18, w + 64, 6);
    ctx.beginPath();
    ctx.arc(x - 32, y - 15, 6, 0, TWO_PI);
    ctx.arc(x + w + 32, y - 15, 6, 0, TWO_PI);
    ctx.fill();
  };

  RoomScene.prototype._drawCurtain = function (ctx, x, y, w, h, isLeft) {
    ctx.save();
    var grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, '#5a1624');
    grad.addColorStop(0.5, '#7e2133');
    grad.addColorStop(1, '#43101a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    if (isLeft) {
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.quadraticCurveTo(x + w * 0.55, y + h * 0.55, x + w * 0.25, y + h * 0.65);
      ctx.quadraticCurveTo(x + w * 0.68, y + h * 0.85, x + w * 0.55, y + h);
      ctx.lineTo(x, y + h);
    } else {
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x + w * 0.45, y + h);
      ctx.quadraticCurveTo(x + w * 0.32, y + h * 0.85, x + w * 0.75, y + h * 0.65);
      ctx.quadraticCurveTo(x + w * 0.45, y + h * 0.55, x, y);
    }
    ctx.closePath();
    ctx.fill();

    // Gold tieback
    ctx.strokeStyle = '#f2c15c';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    if (isLeft) {
      ctx.moveTo(x, y + h * 0.63);
      ctx.lineTo(x + w * 0.3, y + h * 0.66);
    } else {
      ctx.moveTo(x + w, y + h * 0.63);
      ctx.lineTo(x + w * 0.7, y + h * 0.66);
    }
    ctx.stroke();
    ctx.restore();
  };

  RoomScene.prototype._drawOverheadGarlands = function (ctx, W, H, warmth, t) {
    var spans = [
      { x1: 0, y1: H * 0.05, x2: W * 0.36, y2: H * 0.08, sag: H * 0.065, count: 10 },
      { x1: W * 0.36, y1: H * 0.08, x2: W * 0.70, y2: H * 0.06, sag: H * 0.055, count: 10 },
      { x1: W * 0.70, y1: H * 0.06, x2: W, y2: H * 0.09, sag: H * 0.06, count: 9 }
    ];
    var totalBulbs = 29;
    var litRatio = clamp(0.28 + warmth * 0.72, 0.28, 1.0);
    var bulbIdx = 0;

    for (var s = 0; s < spans.length; s++) {
      var sp = spans[s];
      ctx.strokeStyle = 'rgba(25, 15, 18, 0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sp.x1, sp.y1);
      ctx.quadraticCurveTo((sp.x1 + sp.x2) * 0.5, (sp.y1 + sp.y2) * 0.5 + sp.sag, sp.x2, sp.y2);
      ctx.stroke();

      for (var k = 1; k <= sp.count; k++) {
        bulbIdx++;
        var u = k / (sp.count + 1);
        var bx = lerp(sp.x1, sp.x2, u);
        var by = (1 - u) * (1 - u) * sp.y1 + 2 * (1 - u) * u * ((sp.y1 + sp.y2) * 0.5 + sp.sag) + u * u * sp.y2;

        // Progressive illumination as warmth grows
        var isLit = ((bulbIdx * 7) % totalBulbs) / totalBulbs <= litRatio;
        var pulse = 0.78 + 0.22 * Math.sin(t * (this.garlandMode === 1 ? 4.2 : 1.9) + bulbIdx * 0.9);
        var glowA = isLit ? (0.35 + warmth * 0.55) * pulse : 0.08;

        if (isLit) {
          var halo = ctx.createRadialGradient(bx, by + 4, 1, bx, by + 4, 24 + warmth * 14);
          halo.addColorStop(0, 'rgba(255, 224, 138, ' + glowA.toFixed(3) + ')');
          halo.addColorStop(1, 'rgba(255, 200, 90, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(bx, by + 4, 24 + warmth * 14, 0, TWO_PI);
          ctx.fill();
        }

        ctx.fillStyle = isLit ? '#fff1bf' : 'rgba(130, 110, 95, 0.35)';
        ctx.beginPath();
        ctx.arc(bx, by + 4, isLit ? 3.5 : 2.6, 0, TWO_PI);
        ctx.fill();
      }
    }
  };

  RoomScene.prototype._drawFloorLamp = function (ctx, W, H, floorY, warmth, t) {
    var lx = W * 0.075;
    var topY = H * 0.35;
    var baseY = floorY + 12;

    // Warm light pool
    var pool = ctx.createRadialGradient(lx, topY + 28, 12, lx, topY + 55, W * 0.16);
    var pAlpha = 0.14 + warmth * 0.22 + Math.sin(t * 1.4) * 0.015;
    pool.addColorStop(0, 'rgba(255, 214, 128, ' + pAlpha.toFixed(3) + ')');
    pool.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.arc(lx, topY + 55, W * 0.16, 0, TWO_PI);
    ctx.fill();

    // Brass stand
    ctx.strokeStyle = '#9c7130';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(lx, topY + 42);
    ctx.lineTo(lx, baseY);
    ctx.stroke();

    // Base
    ctx.fillStyle = '#73501e';
    ctx.beginPath();
    ctx.ellipse(lx, baseY, 26, 7, 0, 0, TWO_PI);
    ctx.fill();

    // Lampshade
    var shGrad = ctx.createLinearGradient(lx - 34, topY, lx + 34, topY + 54);
    shGrad.addColorStop(0, '#ffe8b0');
    shGrad.addColorStop(0.55, '#e8a84a');
    shGrad.addColorStop(1, '#b56c24');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.moveTo(lx - 20, topY);
    ctx.lineTo(lx + 20, topY);
    ctx.lineTo(lx + 38, topY + 52);
    ctx.lineTo(lx - 38, topY + 52);
    ctx.closePath();
    ctx.fill();
  };

  RoomScene.prototype._drawFireplace = function (ctx, fp, warmth, t) {
    var x = fp.x, y = fp.y, w = fp.w, h = fp.h;

    // Chimney breast
    ctx.fillStyle = '#31201c';
    ctx.fillRect(x + w * 0.1, 0, w * 0.8, y);

    // Main fireplace surround
    var bodyGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    bodyGrad.addColorStop(0, '#4d3228');
    bodyGrad.addColorStop(0.5, '#3b241d');
    bodyGrad.addColorStop(1, '#291713');
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(x, y, w, h);

    // Subtle stone/brick texture
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.lineWidth = 1;
    for (var row = 0; row < 7; row++) {
      var ry = y + 26 + row * ((h - 32) / 7);
      ctx.beginPath();
      ctx.moveTo(x + 4, ry);
      ctx.lineTo(x + w - 4, ry);
      ctx.stroke();
    }

    // Carved mantelpiece shelf
    ctx.fillStyle = '#5e3b2a';
    ctx.fillRect(x - 16, y - 10, w + 32, 18);
    ctx.fillStyle = 'rgba(255, 224, 170, 0.22)';
    ctx.fillRect(x - 16, y - 10, w + 32, 3);

    // Evergreen pine garland on mantle
    ctx.fillStyle = '#1f5434';
    for (var g = 0; g < 11; g++) {
      var gx = x - 4 + (g / 10) * (w + 8);
      ctx.beginPath();
      ctx.ellipse(gx, y - 11 + Math.sin(g) * 2, 14, 7, (g % 2 ? 0.3 : -0.3), 0, TWO_PI);
      ctx.fill();
    }

    // 3 warm flickering pillar candles on mantle
    var candles = [
      { cx: x + w * 0.22, ch: 28 },
      { cx: x + w * 0.33, ch: 20 },
      { cx: x + w * 0.78, ch: 26 }
    ];
    for (var c = 0; c < candles.length; c++) {
      var cd = candles[c];
      ctx.fillStyle = '#fff1d4';
      ctx.fillRect(cd.cx - 5, y - 10 - cd.ch, 10, cd.ch);
      var flY = y - 15 - cd.ch;
      var cg = ctx.createRadialGradient(cd.cx, flY, 1, cd.cx, flY, 22);
      cg.addColorStop(0, 'rgba(255, 222, 130, 0.65)');
      cg.addColorStop(1, 'rgba(255, 180, 70, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cd.cx, flY, 22, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#ffdf78';
      ctx.beginPath();
      ctx.ellipse(cd.cx + Math.sin(t * 9 + c) * 1.1, flY, 3, 6, 0, 0, TWO_PI);
      ctx.fill();
    }

    // 2 knitted Christmas stockings hanging from mantle
    var stPos = [x + w * 0.14, x + w * 0.86];
    for (var s = 0; s < stPos.length; s++) {
      var sx = stPos[s], sy = y + 8;
      ctx.fillStyle = s === 0 ? '#b82838' : '#246b48';
      ctx.beginPath();
      ctx.roundRect(sx - 8, sy, 16, 28, 5);
      ctx.roundRect(sx - 8, sy + 20, 24, 12, 6);
      ctx.fill();
      ctx.fillStyle = '#fff2d8';
      ctx.fillRect(sx - 9, sy, 18, 7);
    }

    // Arched firebox opening
    var fx = x + w * 0.18;
    var fy = y + h * 0.34;
    var fw = w * 0.64;
    var fh = h * 0.62;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(fx, fy + fh);
    ctx.lineTo(fx, fy + fw * 0.35);
    ctx.quadraticCurveTo(fx + fw * 0.5, fy - 12, fx + fw, fy + fw * 0.35);
    ctx.lineTo(fx + fw, fy + fh);
    ctx.closePath();
    ctx.fillStyle = '#120806';
    ctx.fill();
    ctx.clip();

    // Inner warm fire glow
    var boost = 1 + this.fireBoost * 0.55;
    var innerGlow = ctx.createRadialGradient(fx + fw * 0.5, fy + fh * 0.85, 6, fx + fw * 0.5, fy + fh * 0.65, fw * 0.9);
    innerGlow.addColorStop(0, 'rgba(255, 195, 78, ' + clamp(0.75 * boost, 0, 1).toFixed(2) + ')');
    innerGlow.addColorStop(0.5, 'rgba(235, 86, 22, 0.48)');
    innerGlow.addColorStop(1, 'rgba(60, 15, 5, 0)');
    ctx.fillStyle = innerGlow;
    ctx.fillRect(fx, fy, fw, fh);

    // Logs
    ctx.fillStyle = '#33170d';
    ctx.beginPath();
    ctx.ellipse(fx + fw * 0.38, fy + fh - 10, fw * 0.28, 8, 0.18, 0, TWO_PI);
    ctx.ellipse(fx + fw * 0.62, fy + fh - 10, fw * 0.28, 8, -0.2, 0, TWO_PI);
    ctx.fill();

    // Dancing layered flames
    var flameBaseY = fy + fh - 14;
    var flameCount = 5;
    for (var fl = 0; fl < flameCount; fl++) {
      var u = (fl + 0.5) / flameCount;
      var flX = fx + fw * (0.22 + u * 0.56);
      var flH = (32 + Math.sin(t * 7 + fl * 1.9) * 10 + (fl === 2 ? 14 : 0)) * boost;
      var sway = Math.sin(t * 6.5 + fl * 2.1) * 6;

      var fg = ctx.createLinearGradient(flX, flameBaseY, flX + sway, flameBaseY - flH);
      fg.addColorStop(0, '#fff2ad');
      fg.addColorStop(0.45, '#ff9c2a');
      fg.addColorStop(1, 'rgba(220, 48, 15, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(flX - 13, flameBaseY);
      ctx.quadraticCurveTo(flX - 12, flameBaseY - flH * 0.5, flX + sway, flameBaseY - flH);
      ctx.quadraticCurveTo(flX + 12, flameBaseY - flH * 0.5, flX + 13, flameBaseY);
      ctx.closePath();
      ctx.fill();
    }

    // Rising embers
    for (var e = 0; e < this.embers.length; e++) {
      var em = this.embers[e];
      var ex = fx + em.x * fw;
      var ey = fy + em.y * fh;
      ctx.fillStyle = 'rgba(255, 214, 118, ' + (1 - em.life).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(ex, ey, em.r, 0, TWO_PI);
      ctx.fill();
    }

    ctx.restore();

    // Hearth stone base
    ctx.fillStyle = '#402820';
    ctx.fillRect(x - 14, y + h - 8, w + 28, 14);
  };

  RoomScene.prototype._drawChristmasTree = function (ctx, tree, warmth, t) {
    var cx = tree.cx, topY = tree.topY, botY = tree.bottomY, halfW = tree.halfW;
    var treeH = botY - topY;

    // Soft golden halo behind tree as warmth grows
    var halo = ctx.createRadialGradient(cx, topY + treeH * 0.45, 20, cx, topY + treeH * 0.5, halfW * 1.75);
    halo.addColorStop(0, 'rgba(255, 210, 110, ' + (0.08 + warmth * 0.24).toFixed(3) + ')');
    halo.addColorStop(1, 'rgba(255, 190, 80, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, topY + treeH * 0.5, halfW * 1.75, 0, TWO_PI);
    ctx.fill();

    // Tree trunk & festive skirt
    ctx.fillStyle = '#3d2215';
    ctx.fillRect(cx - 18, botY - 68, 36, 94);

    ctx.fillStyle = '#8b1e2d';
    ctx.beginPath();
    ctx.ellipse(cx, botY + 24, halfW * 0.62, 16, 0, 0, TWO_PI);
    ctx.fill();
    ctx.strokeStyle = '#e8ba58';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Layered lush evergreen boughs (7 tiers from bottom to top)
    var tiers = 7;
    for (var i = tiers - 1; i >= 0; i--) {
      var uTop = i / tiers;
      var uBot = (i + 1.38) / tiers;
      var y1 = topY + uTop * treeH * 0.88;
      var y2 = Math.min(botY + 12, topY + uBot * treeH * 0.91);
      var w2 = halfW * (0.24 + (i / (tiers - 1)) * 0.82);

      var boughGrad = ctx.createLinearGradient(cx - w2, y1, cx + w2, y2);
      boughGrad.addColorStop(0, '#0d3623');
      boughGrad.addColorStop(0.45, '#195c3b');
      boughGrad.addColorStop(0.8, '#13472e');
      boughGrad.addColorStop(1, '#0b2b1c');

      ctx.fillStyle = boughGrad;
      ctx.beginPath();
      ctx.moveTo(cx, y1);
      ctx.quadraticCurveTo(cx + w2 * 0.62, lerp(y1, y2, 0.58), cx + w2, y2 - 6);
      // Scalloped pine branch bottom edge
      var scallops = 5 + i;
      for (var sc = scallops; sc >= 0; sc--) {
        var sx = lerp(cx - w2, cx + w2, sc / scallops);
        var sy = y2 + (sc % 2 === 0 ? -2 : 9);
        ctx.lineTo(sx, sy);
      }
      ctx.quadraticCurveTo(cx - w2 * 0.62, lerp(y1, y2, 0.58), cx, y1);
      ctx.closePath();
      ctx.fill();

      // Subtle warm highlight on upper pine needles
      ctx.strokeStyle = 'rgba(130, 220, 165, 0.14)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // Draped golden tinsel/garland arcs
    ctx.strokeStyle = 'rgba(247, 206, 118, ' + (0.25 + warmth * 0.35).toFixed(2) + ')';
    ctx.lineWidth = 2;
    var arcTiers = [0.22, 0.36, 0.50, 0.64, 0.78, 0.90];
    for (var a = 0; a < arcTiers.length; a++) {
      var ay = lerp(topY + 26, botY - 20, arcTiers[a]);
      var aw = halfW * (0.15 + 0.84 * arcTiers[a]) * 0.84;
      ctx.beginPath();
      ctx.moveTo(cx - aw, ay);
      ctx.quadraticCurveTo(cx, ay + 22, cx + aw, ay);
      ctx.stroke();
    }

    // Twinkling tree fairy lights
    var modeColors = [
      ['#ffe89e', '#ffd06b', '#fff5d1', '#ffba52'],
      ['#fff4cc', '#ffd978', '#ffe6a3', '#ffb94e'],
      ['#ffe48f', '#ff6e7f', '#66e6a8', '#78c6ff']
    ][this.garlandMode];

    for (var l = 0; l < this.treeLights.length; l++) {
      var tl = this.treeLights[l];
      var ly = lerp(topY + 26, botY - 20, tl.ty);
      var lhw = halfW * (0.15 + 0.84 * tl.ty);
      var lx = cx + tl.tx * lhw;
      var tw = 0.55 + 0.45 * Math.sin(t * (this.garlandMode === 1 ? 5.2 : 2.3) + tl.phase);
      var col = modeColors[tl.hueIdx];
      var rad = (8 + warmth * 10) * tw;

      var lg = ctx.createRadialGradient(lx, ly, 0.5, lx, ly, rad);
      lg.addColorStop(0, col);
      lg.addColorStop(1, 'rgba(255, 210, 110, 0)');
      ctx.globalAlpha = clamp(0.45 + warmth * 0.55, 0, 1);
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, rad, 0, TWO_PI);
      ctx.fill();

      ctx.fillStyle = '#fff9e6';
      ctx.beginPath();
      ctx.arc(lx, ly, 2.3, 0, TWO_PI);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Wrapped gifts under the tree
    this._drawGift(ctx, cx - halfW * 0.48, botY + 2, 42, 30, '#b5283a', '#f5c762');
    this._drawGift(ctx, cx + halfW * 0.22, botY + 4, 48, 32, '#226b52', '#f7cf72');
    this._drawGift(ctx, cx - 14, botY + 12, 36, 26, '#c9882b', '#8e1c2c');

    // Golden 8-pointed Christmas Star on top
    var starPulse = 1 + Math.sin(t * 2.8) * 0.08 + warmth * 0.22;
    var starGlow = ctx.createRadialGradient(cx, topY, 3, cx, topY, 44 * starPulse);
    starGlow.addColorStop(0, 'rgba(255, 245, 195, ' + clamp(0.65 + warmth * 0.35, 0, 1).toFixed(2) + ')');
    starGlow.addColorStop(0.45, 'rgba(255, 200, 82, ' + clamp(0.32 + warmth * 0.35, 0, 1).toFixed(2) + ')');
    starGlow.addColorStop(1, 'rgba(255, 180, 60, 0)');
    ctx.fillStyle = starGlow;
    ctx.beginPath();
    ctx.arc(cx, topY, 44 * starPulse, 0, TWO_PI);
    ctx.fill();

    ctx.save();
    ctx.translate(cx, topY);
    ctx.fillStyle = '#ffe58f';
    ctx.beginPath();
    for (var sp = 0; sp < 10; sp++) {
      var r = sp % 2 === 0 ? 18 * (0.95 + warmth * 0.14) : 7.5;
      var ang = (sp * Math.PI) / 5 - Math.PI / 2;
      if (sp === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
      else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fff9df';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  };

  RoomScene.prototype._drawGift = function (ctx, x, y, w, h, bodyCol, ribCol) {
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 4);
    ctx.fill();
    ctx.fillStyle = ribCol;
    ctx.fillRect(x + w * 0.44, y, w * 0.12, h);
    ctx.fillRect(x, y + h * 0.42, w, h * 0.14);
    // Bow
    ctx.beginPath();
    ctx.ellipse(x + w * 0.43, y - 3, 6, 4, -0.35, 0, TWO_PI);
    ctx.ellipse(x + w * 0.57, y - 3, 6, 4, 0.35, 0, TWO_PI);
    ctx.fill();
  };

  RoomScene.prototype._drawTeaTableAndSamovar = function (ctx, table, sam, warmth, t) {
    var cx = table.cx, ty = table.y, rx = table.rx, ry = table.ry;

    // Table pedestal & legs
    ctx.fillStyle = '#2d1810';
    ctx.fillRect(cx - 12, ty + 10, 24, 115);
    ctx.beginPath();
    ctx.ellipse(cx, ty + 125, rx * 0.55, 12, 0, 0, TWO_PI);
    ctx.fill();

    // Draped tablecloth
    ctx.fillStyle = '#6f1d2c';
    ctx.beginPath();
    ctx.moveTo(cx - rx, ty);
    ctx.quadraticCurveTo(cx - rx * 1.04, ty + 52, cx - rx * 0.78, ty + 62);
    ctx.quadraticCurveTo(cx, ty + 78, cx + rx * 0.78, ty + 62);
    ctx.quadraticCurveTo(cx + rx * 1.04, ty + 52, cx + rx, ty);
    ctx.closePath();
    ctx.fill();

    // Tabletop oval with warm lacy runner
    ctx.fillStyle = '#8a2538';
    ctx.beginPath();
    ctx.ellipse(cx, ty, rx, ry, 0, 0, TWO_PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 224, 155, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Cream lacy doily in center
    ctx.fillStyle = 'rgba(255, 244, 220, 0.85)';
    ctx.beginPath();
    ctx.ellipse(cx, ty - 1, rx * 0.72, ry * 0.68, 0, 0, TWO_PI);
    ctx.fill();

    // Gleaming Golden Russian Samovar
    var sx = cx - rx * 0.08;
    var baseY = ty - 4;
    var sH = sam.h * 0.78;
    var sW = Math.min(sam.w * 0.56, 62);

    // Rising warm steam from samovar
    var steamIntensity = 0.25 + this.steamBoost * 0.5;
    for (var i = 0; i < this.steam.length; i++) {
      var sm = this.steam[i];
      var py = baseY - sH - 18 - sm.y * (78 + this.steamBoost * 45);
      var px = sx + sm.x + Math.sin(t * 1.8 + sm.phase + sm.y * 4) * 10;
      var a = Math.sin(sm.y * Math.PI) * steamIntensity;
      var sg = ctx.createRadialGradient(px, py, 1, px, py, sm.r * (0.8 + sm.y * 0.9));
      sg.addColorStop(0, 'rgba(255, 246, 228, ' + a.toFixed(3) + ')');
      sg.addColorStop(1, 'rgba(255, 246, 228, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(px, py, sm.r * (0.8 + sm.y * 0.9), 0, TWO_PI);
      ctx.fill();
    }

    // Samovar base foot
    var brassGrad = ctx.createLinearGradient(sx - sW * 0.5, baseY - sH, sx + sW * 0.5, baseY);
    brassGrad.addColorStop(0, '#96641b');
    brassGrad.addColorStop(0.32, '#ffe59c');
    brassGrad.addColorStop(0.58, '#e3a53b');
    brassGrad.addColorStop(1, '#7a4d11');

    ctx.fillStyle = brassGrad;
    ctx.fillRect(sx - sW * 0.36, baseY - 10, sW * 0.72, 10);
    ctx.fillRect(sx - sW * 0.16, baseY - 22, sW * 0.32, 14);

    // Samovar urn body
    ctx.beginPath();
    ctx.moveTo(sx - sW * 0.34, baseY - 22);
    ctx.quadraticCurveTo(sx - sW * 0.56, baseY - sH * 0.55, sx - sW * 0.36, baseY - sH * 0.85);
    ctx.lineTo(sx + sW * 0.36, baseY - sH * 0.85);
    ctx.quadraticCurveTo(sx + sW * 0.56, baseY - sH * 0.55, sx + sW * 0.34, baseY - 22);
    ctx.closePath();
    ctx.fill();

    // Handles
    ctx.strokeStyle = '#d49633';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(sx - sW * 0.44, baseY - sH * 0.56, 10, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx + sW * 0.44, baseY - sH * 0.56, 10, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();

    // Spigot / tap
    ctx.fillStyle = '#f2c15c';
    ctx.fillRect(sx - 4, baseY - sH * 0.34, 8, 12);
    ctx.fillRect(sx - 9, baseY - sH * 0.36, 18, 4);

    // Crown & little porcelain teapot on top
    ctx.fillStyle = brassGrad;
    ctx.fillRect(sx - sW * 0.24, baseY - sH, sW * 0.48, sH * 0.16);
    ctx.fillStyle = '#fff5e4';
    ctx.beginPath();
    ctx.ellipse(sx, baseY - sH - 9, 14, 10, 0, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#c83446';
    ctx.beginPath();
    ctx.arc(sx, baseY - sH - 19, 3.5, 0, TWO_PI);
    ctx.fill();

    // Two cozy teacups
    this._drawTeacup(ctx, cx - rx * 0.56, ty + 2);
    this._drawTeacup(ctx, cx + rx * 0.44, ty + 4);

    // Plate with bright New Year tangerines
    ctx.fillStyle = '#fff3db';
    ctx.beginPath();
    ctx.ellipse(cx + rx * 0.18, ty + 14, 26, 9, 0, 0, TWO_PI);
    ctx.fill();
    var tangs = [[cx + rx * 0.10, ty + 10], [cx + rx * 0.22, ty + 11], [cx + rx * 0.16, ty + 5]];
    for (var tg = 0; tg < tangs.length; tg++) {
      ctx.fillStyle = '#f07418';
      ctx.beginPath();
      ctx.arc(tangs[tg][0], tangs[tg][1], 8.5, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#ffb35c';
      ctx.beginPath();
      ctx.arc(tangs[tg][0] - 2.5, tangs[tg][1] - 2.5, 2.5, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#2c8a47';
      ctx.beginPath();
      ctx.ellipse(tangs[tg][0] + 3, tangs[tg][1] - 8, 4, 2, -0.4, 0, TWO_PI);
      ctx.fill();
    }
  };

  RoomScene.prototype._drawTeacup = function (ctx, x, y) {
    ctx.fillStyle = '#fff4e0';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 14, 4.5, 0, 0, TWO_PI);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(x - 9, y - 7, 18, 13, [2, 2, 7, 7]);
    ctx.fill();
    ctx.strokeStyle = '#d49a3a';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 9, y - 1, 4.5, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();
  };

  RoomScene.prototype._drawSparkles = function (ctx) {
    for (var i = 0; i < this.sparkles.length; i++) {
      var s = this.sparkles[i];
      ctx.save();
      ctx.globalAlpha = clamp(s.life, 0, 1);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TWO_PI);
      ctx.fill();
      ctx.restore();
    }
  };

  RoomScene.prototype._drawAmbientVignette = function (ctx, W, H, warmth) {
    var vig = ctx.createRadialGradient(W * 0.5, H * 0.48, Math.min(W, H) * 0.25, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(7, 4, 10, ' + (0.48 - warmth * 0.18).toFixed(3) + ')');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  };

  // Export PNG keepsake snapshot including all baubles & circular photo ornaments!
  RoomScene.prototype.exportSnapshot = function (ornaments, callback) {
    var outW = 1600, outH = 900;
    var off = document.createElement('canvas');
    off.width = outW;
    off.height = outH;
    var ctx = off.getContext('2d');

    this.render(performance.now(), ctx, outW, outH);

    // Temporarily compute slot positions at outW x outH
    var prevW = this.w, prevH = this.h;
    this.w = outW; this.h = outH;

    var colorMap = {
      gold: ['#fff1b8', '#f2b749', '#9e6211'],
      ruby: ['#ff9ea6', '#d93549', '#730f1e'],
      emerald: ['#9ff5cc', '#289c6c', '#0e4a31'],
      frost: ['#d4f0ff', '#54a5e8', '#1d4c82'],
      amber: ['#ffe6b3', '#f08a2c', '#8f3e08']
    };

    var tasks = ornaments.map(function (orn, idx) {
      var pt = this.getSlotPoint(orn.slot != null ? orn.slot : idx);
      return new Promise(function (resolve) {
        if (orn.photo) {
          var img = new Image();
          img.onload = function () {
            ctx.save();
            ctx.shadowColor = 'rgba(255, 212, 118, 0.85)';
            ctx.shadowBlur = 18;
            ctx.fillStyle = '#e5ae43';
            ctx.beginPath();
            ctx.arc(pt.x, pt.y + 12, 30, 0, TWO_PI);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y + 12, 26, 0, TWO_PI);
            ctx.clip();
            ctx.drawImage(img, pt.x - 26, pt.y - 14, 52, 52);
            ctx.restore();
            resolve();
          };
          img.onerror = function () { resolve(); };
          img.src = orn.photo;
        } else {
          var pal = colorMap[orn.color] || colorMap.gold;
          ctx.save();
          ctx.shadowColor = pal[1];
          ctx.shadowBlur = 16;
          var g = ctx.createRadialGradient(pt.x - 7, pt.y + 4, 3, pt.x, pt.y + 12, 23);
          g.addColorStop(0, pal[0]);
          g.addColorStop(0.55, pal[1]);
          g.addColorStop(1, pal[2]);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y + 12, 23, 0, TWO_PI);
          ctx.fill();
          ctx.restore();
          resolve();
        }
      });
    }, this);

    this.w = prevW; this.h = prevH;

    Promise.all(tasks).then(function () {
      // Subtle title watermark on keepsake
      ctx.fillStyle = 'rgba(255, 240, 200, 0.9)';
      ctx.font = 'bold 28px Georgia, serif';
      ctx.fillText('Уютная новогодняя комната · Наши пожелания', 34, 48);
      callback(off.toDataURL('image/png'));
    });
  };

  global.RoomScene = RoomScene;
  global.TREE_SLOTS_COUNT = TREE_SLOTS.length;
})(window);
