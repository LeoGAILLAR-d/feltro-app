var LEVEL = {
  piano: 0.66,
  chaud: 0.74,
  feutre: 0.7,
  ancien: 0.58,
  electrique: 0.71,
  wurli: 0.84,
  nappe: 0.82,
  boite: 0.6
};

var STRINGS = {
  piano: {
    body: [1, 0.5, 0.28], bright: [0, 0, 0, 0.2, 0.17, 0.12, 0.11, 0.08, 0.07, 0.05, 0.045, 0.035, 0.03, 0.022, 0.018, 0.014],
    detune: [-1.2, 1.4], attack: 0.003, cut: 9, cutVel: 24, brightAmt: 1, decay: 1, hammer: 0.22, hammerFreq: 2600
  },
  chaud: {
    body: [1, 0.36, 0.13], bright: [0, 0, 0, 0.06, 0.035, 0.02, 0.01, 0.006],
    detune: [-1.8, 2], attack: 0.007, cut: 2.2, cutVel: 7, brightAmt: 0.8, decay: 1.1, hammer: 0.12, hammerFreq: 1100
  },
  feutre: {
    body: [1, 0.17, 0.045], bright: [0, 0, 0, 0.012, 0.006],
    detune: [-1.5, 1.5], attack: 0.022, cut: 1.1, cutVel: 4.5, brightAmt: 0.5, decay: 0.95, hammer: 0.3, hammerFreq: 320
  },
  ancien: {
    body: [1, 0.62, 0.42], bright: [0, 0, 0, 0.24, 0.12, 0.17, 0.07, 0.11, 0.04, 0.06, 0.02, 0.03],
    detune: [-8, 2, 10], attack: 0.003, cut: 7, cutVel: 14, brightAmt: 0.9, decay: 0.8, hammer: 0.34, hammerFreq: 1800
  }
};

var caches = new WeakMap();

function cacheOf(ctx) {
  var c = caches.get(ctx);
  if (!c) {
    c = { waves: new Map(), noise: null };
    caches.set(ctx, c);
  }
  return c;
}

function wave(ctx, key, amps, seed) {
  key += ":" + seed;
  var c = cacheOf(ctx), w = c.waves.get(key);
  if (w) c.waves.delete(key);
  else {
    var real = new Float32Array(amps.length + 1);
    var imag = new Float32Array(amps.length + 1);
    for (var i = 0; i < amps.length; i++) {
      var phase = 2 * Math.PI * (((seed + 1.37) * (i + 2.11) * 0.6180339887) % 1);
      real[i + 1] = amps[i] * Math.sin(phase);
      imag[i + 1] = amps[i] * Math.cos(phase);
    }
    w = ctx.createPeriodicWave(real, imag, { disableNormalization: true });
    if (c.waves.size >= 128) c.waves.delete(c.waves.keys().next().value);
  }
  c.waves.set(key, w);
  return w;
}

function noise(ctx) {
  var c = cacheOf(ctx);
  if (!c.noise) {
    var n = Math.floor(ctx.sampleRate * 0.06);
    var b = ctx.createBuffer(1, n, ctx.sampleRate);
    var d = b.getChannelData(0);
    var seed = 12345;
    for (var i = 0; i < n; i++) {
      seed = (seed * 16807) % 2147483647;
      var t = i / ctx.sampleRate;
      d[i] = (seed / 1073741823.5 - 1) * Math.min(1, t / 0.001) * Math.exp(-t / 0.009) * (1 - i / n);
    }
    c.noise = b;
  }
  return c.noise;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function freqOf(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function voice(ctx, dest, id, when, dur, vel, releaseTau) {
  var start = Math.max(when, ctx.currentTime);
  var off = start + Math.max(dur, 0.01);
  var end = off + releaseTau * 8;
  var nodes = [];
  var sources = [];
  var live = 0;
  var killedAt = Infinity;

  function node(n) {
    nodes.push(n);
    return n;
  }

  function gain(value, out) {
    var g = node(ctx.createGain());
    g.gain.value = value;
    if (out) g.connect(out);
    return g;
  }

  var kill = gain(1, dest);
  var rel = gain(1, kill);
  var v = clamp(vel, 0, 127) / 127;
  var out = gain(0.16 * LEVEL[id] * Math.pow(v, 1.25), rel);
  rel.gain.setValueAtTime(1, off);
  rel.gain.setTargetAtTime(0, off, releaseTau);
  rel.gain.setValueAtTime(Math.exp(-7), end - releaseTau);
  rel.gain.linearRampToValueAtTime(0, end - 0.005);

  function filter(type, freq, q, to) {
    var f = node(ctx.createBiquadFilter());
    f.type = type;
    f.frequency.value = clamp(freq, 10, ctx.sampleRate * 0.45);
    f.Q.value = q;
    f.connect(to);
    return f;
  }

  function run(src, at, stopAt, offset) {
    sources.push(src);
    live++;
    src.onended = function () {
      if (--live === 0) {
        sources.concat(nodes).forEach(function (n) {
          try { n.disconnect(); } catch (e) {}
        });
        if (k.fin) k.fin();
      }
    };
    if (offset === undefined) src.start(at);
    else src.start(at, offset);
    src.stop(stopAt === undefined ? end : Math.min(stopAt, end));
  }

  function osc(freq, shape, to, detune, stopAt) {
    var o = ctx.createOscillator();
    if (typeof shape === "string") o.type = shape;
    else o.setPeriodicWave(shape);
    o.frequency.value = freq;
    if (detune) o.detune.value = detune;
    if (to) o.connect(to);
    run(o, start, stopAt);
    return o;
  }

  function env(to, attack, peak, stages) {
    var g = gain(0, to);
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(peak, start + attack);
    stages.forEach(function (s) {
      g.gain.setTargetAtTime(peak * s[1], start + attack + s[0], s[2]);
    });
    return g;
  }

  function handle() {
    return {
      stop: function (t) {
        var now = ctx.currentTime;
        var at = typeof t === "number" && isFinite(t) ? Math.max(t, now) : now;
        if (at >= killedAt || at >= end) return;
        killedAt = at;
        try {
          kill.gain.cancelScheduledValues(0);
          kill.gain.setValueAtTime(1, at);
          kill.gain.linearRampToValueAtTime(0, at + 0.05);
        } catch (e) {}
        sources.forEach(function (s) {
          try { s.stop(at + 0.055); } catch (e) {}
        });
      }
    };
  }

  var k = { start: start, off: off, end: end, v: v, out: out, gain: gain, filter: filter, osc: osc, env: env, run: run, handle: handle };
  return k;
}

function strings(k, id, midi, p, level) {
  var ctx = k.ctx;
  var f = freqOf(midi);
  var reg = Math.pow(2, -(midi - 41) / 30);
  var long = 4.6 * reg * p.decay;
  var lp = k.filter("lowpass", f * (p.cut + p.cutVel * k.v * k.v) + 150, 0.5, k.out);
  var body = k.env(lp, p.attack, level / Math.sqrt(p.detune.length), [[0, 0.5, 0.3 * reg], [0.8, 0, long]]);
  p.detune.forEach(function (d) {
    k.osc(f, wave(ctx, id + "b", p.body, midi), body, d);
  });
  var bright = k.env(lp, p.attack, level * p.brightAmt * (0.25 + 1.1 * k.v), [[0, 0.3, 0.22 * reg], [0.5, 0, 1.3 * reg * reg]]);
  k.osc(f, wave(ctx, id + "h", p.bright, midi + 7), bright, 0.6, k.start + p.attack + 0.5 + 1.3 * reg * reg * 11.5);
  var src = ctx.createBufferSource();
  src.buffer = noise(ctx);
  var hg = k.gain(p.hammer * level * (0.4 + k.v), k.out);
  src.connect(k.filter("lowpass", p.hammerFreq * (0.5 + k.v), 0.7, hg));
  k.run(src, k.start, k.start + 0.07);
}

function fm(k, carrier, f, ratio, i0, i1, tau) {
  var m = k.gain(0);
  m.gain.setValueAtTime(f * i0, k.start);
  m.gain.setTargetAtTime(f * i1, k.start, tau);
  m.connect(carrier.frequency);
  k.osc(f * ratio, "sine", m);
}

function tremolo(k, rate, depth, to) {
  var t = k.gain(1, to);
  var d = k.gain(depth);
  d.connect(t.gain);
  k.osc(rate, "sine", d);
  return t;
}

var builders = {
  electrique: function (k, midi) {
    var f = freqOf(midi);
    var reg = Math.pow(2, -(midi - 41) / 30);
    var hp = k.filter("highpass", 35, 0.6, tremolo(k, 4.2, 0.08, k.out));
    var lp = k.filter("lowpass", f * (3 + 7 * k.v) + 300, 0.5, hp);
    var body = k.env(lp, 0.005, 1, [[0, 0.6, 0.45 * reg], [1, 0, 4.2 * reg]]);
    var car = k.osc(f, "sine", body);
    fm(k, car, f, 1, (0.4 + 1.8 * k.v * k.v) * Math.sqrt(reg), 0.22 * reg, 0.5 * reg);
    var tine = k.env(k.out, 0.002, 0.16 * k.v, [[0, 0, 0.07]]);
    k.osc(Math.min(f * 7.02, 9000), "sine", tine, 0, k.start + 0.7);
  },
  wurli: function (k, midi) {
    var f = freqOf(midi);
    var reg = Math.pow(2, -(midi - 41) / 30);
    var hp = k.filter("highpass", 90, 0.7, tremolo(k, 5.6, 0.22, k.out));
    var lp = k.filter("lowpass", f * (5 + 12 * k.v) + 500, 0.8, hp);
    var body = k.env(lp, 0.003, 1, [[0, 0.5, 0.3 * reg], [0.6, 0, 3 * reg]]);
    var car = k.osc(f, "sine", body);
    fm(k, car, f, 2, (0.9 + 2.2 * k.v) * reg, 0.6 * reg, 0.35 * reg);
    fm(k, car, f, 1, 0.9 * k.v * reg, 0.3 * reg, 0.6 * reg);
  },
  boite: function (k, midi) {
    var f = freqOf(midi);
    var reg = Math.pow(2, -(midi - 41) / 36);
    var top = k.ctx.sampleRate * 0.42;
    [[1, 1, 3.6, 0], [1.002, 0.3, 2.8, 0], [3, 0.16 + 0.12 * k.v, 0.7, 0], [6.27, 0.22 * k.v, 0.18, 0], [10.6, 0.08 * k.v, 0.06, 0]].forEach(function (p, i) {
      if (f * p[0] > top) return;
      var e = k.env(k.out, 0.0025, p[1], [[0, 0, p[2] * reg]]);
      k.osc(f * p[0], wave(k.ctx, "bell", [1], midi + (i < 2 ? 0 : 17 * i)), e, 0, k.start + 0.0025 + p[2] * reg * 11.5);
    });
  },
  nappe: function (k, midi) {
    strings(k, "chaud", midi, STRINGS.chaud, 0.8);
    var f = freqOf(midi);
    var lp = k.filter("lowpass", f * 2.5 + 300 + 500 * k.v, 0.4, k.out);
    var pad = k.env(lp, 0.45, 0.2, [[0.5, 0.7, 2.5]]);
    var amps = [1, 0.4, 0.22, 0.12, 0.07, 0.04];
    k.osc(f, wave(k.ctx, "pad", amps, midi + 13), pad, -9);
    k.osc(f, wave(k.ctx, "pad", amps, midi + 13), pad, 8);
  }
};

Object.keys(STRINGS).forEach(function (id) {
  builders[id] = function (k, midi) {
    strings(k, id, midi, STRINGS[id], 1);
  };
});

export function jouerTimbre(ctx, dest, id, midi, when, dur, vel, fin) {
  midi = clamp(Number(midi) || 0, 0, 127);
  when = Number(when) || 0;
  dur = Number(dur) || 0;
  vel = Number(vel) || 0;
  if (!builders.hasOwnProperty(id)) id = "piano";
  var release = id === "nappe" ? 0.22 : id === "boite" ? 0.25 : id === "feutre" ? 0.11 : 0.08;
  var k = voice(ctx, dest, id, when, dur, vel, release);
  k.ctx = ctx;
  k.fin = fin;
  builders[id](k, midi);
  return k.handle();
}
