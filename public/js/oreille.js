const LONG = 8192;
const COURT = 1024;
const BRUIT = 300;
const RIVAL = 2.5;
const DESSOUS = 0.2;
const DOUZIEME = 0.3;
const DESSUS = 0.16;
const ESSAIS = 2;
const AIGU = 74;

class Fourier {
  constructor(n, chute) {
    this.n = n;
    this.cos = Float32Array.from({ length: n / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / n));
    this.sin = Float32Array.from({ length: n / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / n));
    const montee = n - chute;
    this.fenetre = Float32Array.from({ length: n }, (_, i) => (i < montee ? 0.5 - 0.5 * Math.cos((Math.PI * i) / montee) : 0.5 + 0.5 * Math.cos((Math.PI * (i - montee)) / chute)));
    this.inverse = new Uint32Array(n);
    for (let i = 0, j = 0; i < n; i++) { this.inverse[i] = j; let m = n >> 1; while (m && j & m) { j ^= m; m >>= 1; } j |= m; }
    this.re = new Float32Array(n);
    this.im = new Float32Array(n);
  }
  module(x, debut, mag) {
    const { n, re, im, cos, sin, inverse, fenetre } = this;
    for (let i = 0; i < n; i++) { const j = inverse[i]; re[i] = x[debut + j] * fenetre[j]; im[i] = 0; }
    for (let a = 0; a < n; a += 2) { const b = a + 1, r = re[b]; re[b] = re[a] - r; re[a] += r; }
    for (let t = 4; t <= n; t <<= 1) {
      const m = t >> 1, pas = n / t;
      for (let i = 0; i < n; i += t) for (let k = 0; k < m; k++) {
        const c = cos[k * pas], s = sin[k * pas], a = i + k, b = a + m;
        const r = re[b] * c + im[b] * s, q = im[b] * c - re[b] * s;
        re[b] = re[a] - r; im[b] = im[a] - q; re[a] += r; im[a] += q;
      }
    }
    for (let i = 0; i < mag.length; i++) mag[i] = (Math.hypot(re[i], im[i]) * 4) / n;
    return mag;
  }
}

class Fond {
  constructor(n) { this.v = new Float32Array(n).fill(1); this.vu = 0; }
  suivre(m) {
    const { v } = this, vite = this.vu++ < 12;
    for (let k = 0; k < v.length; k++) v[k] = vite ? Math.min(v[k], Math.max(m[k], 1e-6)) : v[k] * (m[k] < v[k] ? 0.94 : 1.006);
  }
}

const tri = new Float64Array(32);
const mediane = (l) => {
  const n = l.length;
  for (let i = 0; i < n; i++) { const v = l[i]; let j = i; while (j && tri[j - 1] > v) { tri[j] = tri[j - 1]; j--; } tri[j] = v; }
  return n ? tri[n >> 1] : 0;
};

export class Oreille {
  constructor(cadence) {
    this.cadence = cadence;
    this.taille = LONG;
    this.long = new Fourier(LONG, Math.round(cadence * 0.02));
    this.court = new Fourier(COURT, COURT / 4);
    this.raies = new Map();
    this.series = new Map();
    const raie = (h, f) => { const k = (f * LONG) / cadence; return { h, k, a: Math.floor(k * 0.983), b: Math.ceil(k * 1.019), bas: Math.floor(k * 0.955), haut: Math.ceil(k * 1.045) }; };
    for (let p = 16; p <= 112; p++) {
      const f0 = 440 * 2 ** ((p - 69) / 12), l = [];
      for (let h = 1; h <= 16; h++) {
        const f = f0 * h * Math.sqrt(1 + 0.0002 * h * h);
        if (f > 5200) break;
        l.push(f < 125 ? null : raie(h, f));
      }
      this.series.set(p, l);
    }
    for (let p = 28; p <= 100; p++) {
      const f0 = 440 * 2 ** ((p - 69) / 12), l = [];
      for (let h = 1; h <= 18 && l.length < 8; h++) {
        const f = f0 * h * Math.sqrt(1 + 0.0002 * h * h);
        if (f < 230 && !(h === 1 && p >= 53)) continue;
        if (f > 5200) break;
        l.push(raie(h, f));
      }
      this.raies.set(p, l);
    }
    this.remettre();
  }
  remettre() {
    this.spectres = [];
    this.logs = [new Float32Array(220), new Float32Array(220)];
    this.libre = null;
    this.neuf = new Float32Array(LONG / 2);
    this.mag = new Float32Array(220);
    this.flux = [];
    this.sommet = 0.0003;
    this.fondLong = new Fond(900);
    this.fondCourt = new Fond(220);
    this.attaque = null;
    this.refus = new Map();
    this.egaree = null;
  }

  battement(bloc, t) {
    const m = this.court.module(bloc, LONG - COURT, this.mag);
    this.fondCourt.suivre(m);
    const fond = this.fondCourt.v;
    let haut = 0;
    for (let k = 3; k < 220; k++) { m[k] = Math.max(0, m[k] - fond[k] * 5); if (m[k] > haut) haut = m[k]; }
    this.sommet = Math.max(this.sommet * 0.997, haut, 0.00008);
    const log = this.logs.shift(), suite = this.fondCourt.vu > 2;
    let f = 0;
    for (let k = 3; k < 220; k++) {
      const avant = log[k];
      log[k] = Math.log1p((60 * m[k]) / this.sommet);
      if (suite) f += Math.max(0, log[k] - avant);
    }
    f /= 217;
    this.logs.push(log);
    const base = mediane(this.flux);
    const ancien = this.flux.at(-1) ?? 0;
    this.flux.push(f);
    if (this.flux.length > 32) this.flux.shift();
    return haut > 0.00006 && f > base * 1.7 + 0.075 && f > ancien;
  }

  analyser(bloc, t, possibles, voulues, presentes = []) {
    const frappe = this.battement(bloc, t);
    const mag = this.long.module(bloc, 0, this.libre ?? new Float32Array(1024));
    this.libre = null;
    this.fondLong.suivre(mag);
    if (frappe && (!this.attaque || t - this.attaque.t > 45)) {
      const proche = this.attaque && t - this.attaque.t < 75;
      if (proche) this.attaque.t = t;
      else {
        this.clore();
        this.attaque = { t0: t, t, avant: this.spectres[0] ?? new Float32Array(1024), vises: voulues && new Set(voulues), presentes: [...presentes], dites: new Set(), rivales: new Map() };
      }
    }
    this.spectres.push(mag);
    if (this.spectres.length > 3) { const vieux = this.spectres.shift(); if (vieux !== this.attaque?.avant) this.libre = vieux; }
    const a = this.attaque;
    if (a && t - a.t > 190) this.clore();
    if (!a || t - a.t < 38 || t - a.t > 190) return [];

    const neuf = this.neuf;
    let pic = 0;
    for (let k = 20; k < 900; k++) {
      neuf[k] = Math.max(0, mag[k] - Math.max(a.avant[k - 1], a.avant[k], a.avant[k + 1]) * 1.02 - this.fondLong.v[k] * 3);
      if (neuf[k] > pic) pic = neuf[k];
    }
    if (pic < 0.00004) return [];
    let pleines = 0;
    for (let k = 20; k < 900; k++) if (neuf[k] > pic * 0.1) pleines++;
    if (pleines > BRUIT) return [];
    const dire = (p, force) => { a.dites.add(p); return { p, t: a.t0 - 12, v: Math.min(1, 0.3 + force * 5) }; };
    if (a.vises) return this.verifier(a, neuf, mag, pic).map(([p, f]) => dire(p, f));
    if (a.fini || t - a.t < 62) return [];
    a.fini = true;
    return this.deviner(neuf, pic, possibles).map(([p, f]) => dire(p, f));
  }

  clore() {
    const a = this.attaque;
    if (!a?.vises || a.close) return;
    a.close = true;
    const suite = new Map();
    for (const p of a.vises) {
      if (a.dites.has(p)) continue;
      const q = a.rivales.get(p), n = (this.refus.get(p) ?? 0) + (q && Math.abs(p - q) > 2 ? 1 : 0);
      if (n) suite.set(p, n);
      if (n === ESSAIS && q && Math.abs(p - q) === 12) this.egaree = { p, q };
    }
    this.refus = suite;
  }

  raie(neuf, { a, b, bas, haut }, seuil) {
    let k = -1, large = 0;
    for (let i = bas; i <= haut; i++) if (neuf[i] > large) large = neuf[i];
    for (let i = a; i <= b; i++) if (neuf[i] >= neuf[i - 1] && neuf[i] >= neuf[i + 1] && (k < 0 || neuf[i] > neuf[k])) k = i;
    return k >= 0 && neuf[k] > seuil && neuf[k] > large * 0.16 ? neuf[k] : 0;
  }
  accord(neuf, p, seuil, mag, part) {
    let n = 0, impaires = 0, nImpaires = 0, force = 0, base = 0, plus = 0;
    const l = this.raies.get(p);
    for (const r of l) {
      let v = this.raie(neuf, r, seuil);
      if (v && mag) { let m = 0; for (let i = r.a; i <= r.b; i++) if (mag[i] > m) m = mag[i]; if (v < m * part) v = 0; }
      if (r.h % 2) nImpaires++;
      if (r.h === 1) base = v;
      if (v > plus) plus = v;
      if (!v) continue;
      n++;
      if (r.h % 2) impaires++;
      force += v / Math.sqrt(r.h);
    }
    if (p >= 60 && base < plus * 0.1) return { taux: 0, impair: 0, force: 0 };
    return { taux: n / l.length, impair: nImpaires ? impaires / nImpaires : 1, force, base };
  }
  verifier(a, neuf, mag, pic) {
    let oui = [];
    const seuil = Math.max(0.000012, pic * 0.012), tient = (p) => {
      const r = this.accord(neuf, p, seuil, mag, 0.18);
      return (r.taux >= 0.5 && r.impair >= 0.5) || (p >= AIGU && r.taux >= 0.25 && r.base > pic * 0.15) ? r.force : 0;
    };
    a.rivales.clear();
    for (const p of a.vises) {
      if (a.dites.has(p) || !this.raies.has(p)) continue;
      const force = tient(p);
      if (force) oui.push([p, force]);
      else if (this.raies.has(p + 12) && !a.vises.has(p + 12) && !a.presentes.includes(p + 12) && tient(p + 12)) a.rivales.set(p, p + 12);
    }
    for (let tour = 0; tour < 3; tour++) {
      const sources = [...new Set([...a.vises].map((p) => a.rivales.get(p) ?? p).concat(a.presentes))], avant = oui.length;
      oui = oui.filter(([p]) => {
        const q = this.rivale(neuf, p, sources, pic);
        if (!q || (Math.abs(p - q) > 2 && this.refus.get(p) >= ESSAIS)) return true;
        a.rivales.set(p, q);
        return false;
      });
      if (oui.length === avant) break;
    }
    return oui;
  }
  rivale(neuf, p, sources, pic) {
    const { cadence } = this, autres = sources.filter((v) => v !== p), hauteur = (v) => (440 * 2 ** ((v - 69) / 12) * LONG) / cadence;
    const tombe = (k, v) => { const x = k / hauteur(v), n = Math.round(x); return n > 0 && Math.abs(x / n - 1) < 0.02; };
    const touche = (k, v) => { const f = hauteur(v); return Math.abs(k - Math.max(1, Math.round(k / f)) * f) < Math.max(3.5, k * 0.02); };
    const force = (r) => (r ? this.raie(neuf, r, 0) : 0);
    const entre = (l, pas) => {
      let s = 0, total = 0, n = 0;
      for (const r of l) {
        if (!r || r.h % pas === 0 || autres.some((v) => touche(r.k, v))) continue;
        const bas = r.h - (r.h % pas), g = force(l[bas - 1]), d = force(l[bas + pas - 1]), ref = g && d ? Math.sqrt(g * d) : Math.max(g, d) / 2;
        if (ref < pic * 0.01) continue;
        n++;
        total += ref;
        s += Math.min(ref, force(r));
      }
      return { n, part: n ? s / total : 0 };
    };
    for (const [ecart, pas, seuil] of [[12, 2, DESSOUS], [19, 3, DOUZIEME]]) if (!autres.includes(p - ecart) && this.series.has(p - ecart) && entre(this.series.get(p - ecart), pas).part > seuil) return p - ecart;
    if (!autres.includes(p + 12)) { const { n, part } = entre(this.series.get(p), 2); if (n >= 2 && part < DESSUS) return p + 12; }
    const plus = (l) => l.reduce((s, r) => Math.max(s, force(r)), 0), libres = (q) => this.raies.get(q).filter((r) => !autres.some((v) => tombe(r.k, v))), propres = libres(p);
    if (propres.length < 2) return 0;
    for (const q of [p - 2, p - 1, p + 1, p + 2]) {
      if (autres.includes(q) || !this.raies.has(q)) continue;
      const l = libres(q).filter((r) => !tombe(r.k, p)), siennes = propres.filter((r) => !tombe(r.k, q));
      if (l.length >= 2 && siennes.length >= 2 && plus(l) > RIVAL * plus(siennes)) return q;
    }
    return 0;
  }
  deviner(neuf, pic, possibles) {
    const oui = [];
    let premier = 0;
    for (let tour = 0; tour < 7; tour++) {
      let choix = null;
      for (const p of possibles) {
        if (!this.raies.has(p) || oui.some(([q]) => q === p)) continue;
        const r = this.accord(neuf, p, Math.max(0.000012, pic * 0.02));
        const s = r.force * r.taux * r.impair;
        if (r.taux >= 0.5 && r.impair >= 0.5 && (!choix || s > choix.s)) choix = { p, s, force: r.force };
      }
      if (!choix || choix.s < premier * 0.14) break;
      premier ||= choix.s;
      oui.push([choix.p, choix.force]);
      for (const r of this.raies.get(choix.p)) for (let i = r.a - 1; i <= r.b + 1; i++) neuf[i] *= 0.12;
    }
    return oui;
  }
}
