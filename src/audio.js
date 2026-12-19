/* Cozy Web Audio API sound engine (no external files, muted by default) */
(function (global) {
  'use strict';

  var SoundEngine = {
    enabled: false,
    ctx: null,
    crackleNode: null,
    crackleGain: null,

    ensureCtx: function () {
      if (!this.ctx) {
        var AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return null;
        try { this.ctx = new AC(); } catch (e) { return null; }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        try { this.ctx.resume(); } catch (e) {}
      }
      return this.ctx;
    },

    toggle: function () {
      this.enabled = !this.enabled;
      if (this.enabled) {
        this.ensureCtx();
        this.startCrackle();
        this.chime(659.25, 0.25);
      } else {
        this.stopCrackle();
      }
      return this.enabled;
    },

    startCrackle: function () {
      var ctx = this.ensureCtx();
      if (!ctx || this.crackleNode) return;
      try {
        var bufSize = ctx.sampleRate * 3;
        var buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        var data = buf.getChannelData(0);
        var last = 0;
        for (var i = 0; i < bufSize; i++) {
          var white = Math.random() * 2 - 1;
          last = (last + 0.02 * white) / 1.02;
          var pop = Math.random() < 0.00045 ? (Math.random() * 0.9 - 0.45) : 0;
          data[i] = last * 0.65 + pop;
        }
        var src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;

        var filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 680;

        var gain = ctx.createGain();
        gain.gain.value = 0.085;

        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start();
        this.crackleNode = src;
        this.crackleGain = gain;
      } catch (e) {}
    },

    stopCrackle: function () {
      if (this.crackleNode) {
        try { this.crackleNode.stop(); } catch (e) {}
        this.crackleNode = null;
        this.crackleGain = null;
      }
    },


    chime: function (freq, dur, delay, vol) {
      if (!this.enabled) return;
      var ctx = this.ensureCtx();
      if (!ctx) return;
      try {
        var t = ctx.currentTime + (delay || 0);
        var osc = ctx.createOscillator();
        var osc2 = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = 'sine';
        osc2.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        osc2.frequency.setValueAtTime(freq * 2, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol || 0.14, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.9));
        osc.connect(g);
        osc2.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc2.start(t);
        osc.stop(t + (dur || 0.9) + 0.05);
        osc2.stop(t + (dur || 0.9) + 0.05);
      } catch (e) {}
    },

    playOrnamentArrival: function () {
      this.chime(587.33, 0.7, 0, 0.13);
      this.chime(880.0, 0.85, 0.11, 0.13);
      this.chime(1174.66, 1.1, 0.22, 0.1);
    },

    playTeaChime: function () {
      this.chime(523.25, 0.55, 0, 0.11);
      this.chime(659.25, 0.65, 0.1, 0.1);
      this.chime(783.99, 0.8, 0.2, 0.09);
    },

    playFireStoke: function () {
      if (!this.enabled) return;
      var ctx = this.ensureCtx();
      if (!ctx) return;
      try {
        var len = Math.floor(ctx.sampleRate * 0.45);
        var buf = ctx.createBuffer(1, len, ctx.sampleRate);
        var d = buf.getChannelData(0);
        for (var i = 0; i < len; i++) {
          var env = Math.sin((i / len) * Math.PI);
          d[i] = (Math.random() * 2 - 1) * env * 0.4;
        }
        var src = ctx.createBufferSource();
        src.buffer = buf;
        var flt = ctx.createBiquadFilter();
        flt.type = 'bandpass';
        flt.frequency.value = 340;
        var g = ctx.createGain();
        g.gain.value = 0.2;
        src.connect(flt); flt.connect(g); g.connect(ctx.destination);
        src.start();
      } catch (e) {}
    },

    playSoftFirework: function () {
      if (!this.enabled) return;
      var ctx = this.ensureCtx();
      if (!ctx) return;
      try {
        var len = Math.floor(ctx.sampleRate * 0.5);
        var buf = ctx.createBuffer(1, len, ctx.sampleRate);
        var d = buf.getChannelData(0);
        for (var i = 0; i < len; i++) {
          var env = Math.pow(1 - i / len, 2.4);
          d[i] = (Math.random() * 2 - 1) * env * 0.35;
        }
        var src = ctx.createBufferSource();
        src.buffer = buf;
        var flt = ctx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.value = 420;
        var g = ctx.createGain();
        g.gain.value = 0.14;
        src.connect(flt); flt.connect(g); g.connect(ctx.destination);
        src.start();
        this.chime(1046.5 + Math.random() * 300, 0.45, 0.04, 0.04);
      } catch (e) {}
    }
  };

  global.RoomSound = SoundEngine;
})(window);
