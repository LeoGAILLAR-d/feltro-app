const DEGRES = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const CLOCHE = [[1, 1, 1], [1.0016, 0.55, 0.9], [2.004, 0.3, 0.55], [2.76, 0.16, 0.36], [4.07, 0.06, 0.2]];
const NIVEAUX = {
  toucher: 0.305, ouvrir: 0.232, importer: 0.237, basculer: 0.178, brancher: 0.153, etoile0: 0.301, etoile1: 0.176, etoile2: 0.384, passage0: 0.251, passage1: 0.254, passage2: 0.272, passage3: 0.234,
  compter: 0.245, reussite: 0.431, parfait: 0.462, record: 0.275, presque: 0.299, objectif: 0.407, licence: 0.462, merci: 0.295, erreur: 0.266,
  signature: 0.25, degre: 0.25, cran: 0.315, appui: 0.4, montee: 0.31, sceau: 0.25, vague: 0.25, dorure: 0.25
};
const GAMME = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16];
const PLAFOND = Float32Array.from({ length: 4097 }, (_, i) => { const x = i / 2048 - 1, a = Math.abs(x); return a < 0.34 ? x : Math.sign(x) * (0.34 + 0.095 * Math.tanh((a - 0.34) / 0.095)); });
const salles = new WeakMap(), bruits = new WeakMap(), cretes = new WeakMap();

function hasard(graine) {
  return () => (graine = (graine * 16807) % 2147483647) / 1073741823.5 - 1;
}

function salle(ctx) {
  if (!salles.has(ctx)) {
    const sr = ctx.sampleRate, n = Math.round(sr * 1.2), b = ctx.createBuffer(2, n, sr);
    for (let v = 0; v < 2; v++) {
      const c = b.getChannelData(v), alea = hasard(7919 + v * 104729);
      let bas = 0;
      for (let i = 0; i < n; i++) {
        const x = i / n;
        bas += (alea() - bas) * (0.32 - 0.24 * x);
        c[i] = bas * Math.exp(-5.2 * x) * Math.min(1, i / (sr * 0.012)) * Math.min(1, (1 - x) * 8);
      }
    }
    salles.set(ctx, b);
  }
  return salles.get(ctx);
}

function bruit(ctx) {
  if (!bruits.has(ctx)) {
    const n = Math.round(ctx.sampleRate * 0.6), b = ctx.createBuffer(1, n, ctx.sampleRate), c = b.getChannelData(0), alea = hasard(12345);
    for (let i = 0; i < n; i++) c[i] = alea();
    bruits.set(ctx, b);
  }
  return bruits.get(ctx);
}

function crete(tampon) {
  if (!cretes.has(tampon)) {
    const c = tampon.getChannelData(0), n = Math.min(c.length, tampon.sampleRate);
    let m = 0;
    for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(c[i]));
    cretes.set(tampon, m || 1);
  }
  return cretes.get(tampon);
}

const frequence = (p) => 440 * 2 ** ((p - 69) / 12);
const base = (quintes = 0) => 54 + ((((quintes * 7 - 6) % 12) + 12) % 12);

export class Bruitages {
  constructor(son) {
    this.son = son;
    this.actif = true;
    this.gain = 1;
    this.bus = null;
    this.quintes = 0;
  }
  tonique(quintes = this.quintes) {
    this.quintes = quintes;
    return base(quintes);
  }
  get volume() { return this.gain; }
  set volume(v) {
    this.gain = Math.max(0, Math.min(1, v));
    for (const g of this.bus ? [this.bus.entree, this.bus.sec] : []) g.gain.setTargetAtTime(this.gain, this.son.ctx.currentTime, 0.02);
  }
  monter() {
    if (this.bus) return this.bus;
    const ctx = this.son.ctx, entree = ctx.createGain(), sortie = ctx.createBiquadFilter(), creux = ctx.createBiquadFilter(), doux = ctx.createBiquadFilter(), echo = ctx.createConvolver(), envoi = ctx.createGain(), plafond = ctx.createWaveShaper(), sec = ctx.createGain();
    entree.gain.value = this.gain;
    sec.gain.value = this.gain;
    creux.type = 'peaking';
    creux.frequency.value = 3200;
    creux.Q.value = 0.8;
    creux.gain.value = -5;
    doux.type = 'lowpass';
    doux.frequency.value = 6500;
    doux.Q.value = -3;
    sortie.type = 'highpass';
    sortie.frequency.value = 45;
    sortie.Q.value = -3;
    plafond.curve = PLAFOND;
    echo.buffer = salle(ctx);
    envoi.gain.value = 0.22;
    entree.connect(creux).connect(doux).connect(sortie).connect(plafond).connect(this.son.maitre);
    doux.connect(envoi).connect(echo).connect(sortie);
    sec.connect(sortie);
    return (this.bus = { entree, sec, plafond });
  }
  taire() {
    const bus = this.bus;
    if (!bus) return;
    this.bus = null;
    for (const g of [bus.entree, bus.sec]) g.gain.setTargetAtTime(0, this.son.ctx.currentTime, 0.04);
    setTimeout(() => { for (const g of [bus.entree, bus.sec, bus.plafond]) g.disconnect(); }, 300);
  }
  preparer(nom, t, sec) {
    if (!this.actif) return null;
    const ctx = this.son.ctx;
    if (ctx.state === 'suspended' && !ctx.startRendering) ctx.resume();
    const g = ctx.createGain();
    g.gain.value = NIVEAUX[nom];
    g.connect(this.monter()[sec ? 'sec' : 'entree']);
    return { ctx, g, t: Math.max(t ?? ctx.currentTime, ctx.currentTime) };
  }
  enveloppe(s, niveau, t, attaque, chute, fin) {
    const g = s.ctx.createGain(), relache = Math.max(t + attaque + 0.002, fin - 0.06);
    g.gain.value = 0;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(niveau, t + attaque);
    g.gain.setTargetAtTime(0, t + attaque, chute);
    g.gain.setValueAtTime(niveau * Math.exp(-(relache - t - attaque) / chute), relache);
    g.gain.linearRampToValueAtTime(0, fin);
    g.connect(s.g);
    return g;
  }
  lancer(source, sorties, t, fin, debut) {
    if (debut === undefined) source.start(t); else source.start(t, debut);
    source.stop(fin + 0.01);
    source.onended = () => { source.disconnect(); for (const n of sorties) n.disconnect(); };
  }
  onde(s, f, niveau, t, attaque, chute, duree, glisse) {
    const o = s.ctx.createOscillator(), fin = t + duree, g = this.enveloppe(s, niveau, t, attaque, chute, fin);
    o.frequency.value = f;
    if (glisse) {
      o.frequency.setValueAtTime(f * glisse, t);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.04);
    }
    o.connect(g);
    this.lancer(o, [g], t, fin);
  }
  souffle(s, niveau, t, attaque, chute, duree, type, f, vers, q = -3) {
    const source = s.ctx.createBufferSource(), filtre = s.ctx.createBiquadFilter(), fin = t + duree, g = this.enveloppe(s, niveau, t, attaque, chute, fin);
    source.buffer = bruit(s.ctx);
    filtre.type = type;
    filtre.Q.value = q;
    filtre.frequency.setValueAtTime(f, t);
    if (vers) filtre.frequency.exponentialRampToValueAtTime(vers, fin);
    source.connect(filtre).connect(g);
    this.lancer(source, [filtre, g], t, fin);
  }
  feutre(s, niveau, t, f = 520) {
    this.souffle(s, niveau, t, 0.004, 0.016, 0.11, 'lowpass', f);
    this.onde(s, 165, niveau * 0.45, t, 0.005, 0.028, 0.16, 1.35);
  }
  bois(s, p, niveau, t) {
    const f = frequence(p);
    this.onde(s, f, niveau, t, 0.004, 0.045, 0.24);
    this.onde(s, f * 2.76, niveau * 0.14, t, 0.003, 0.014, 0.09);
    this.souffle(s, niveau * 0.35, t, 0.002, 0.006, 0.04, 'bandpass', 900, 0, 1);
  }
  page(s, niveau, t) {
    this.souffle(s, niveau, t, 0.05, 0.07, 0.28, 'bandpass', 700, 1700, 0.8);
  }
  note(s, p, niveau, t, duree, chute = duree * 0.42) {
    const e = this.son.echantillons.reduce((a, b) => (a && Math.abs(a.p - p) <= Math.abs(b.p - p) ? a : b), null);
    if (!e) {
      const f = frequence(p);
      this.onde(s, f, niveau * 0.6, t, 0.012, chute, duree);
      this.onde(s, f * 2, niveau * 0.18, t, 0.012, chute * 0.55, duree);
      this.onde(s, f * 3, niveau * 0.06, t, 0.012, chute * 0.3, duree);
      return;
    }
    const source = s.ctx.createBufferSource(), voile = s.ctx.createBiquadFilter(), fin = t + duree, g = this.enveloppe(s, niveau / crete(e.tampon), t, 0.008, chute, fin);
    source.buffer = e.tampon;
    source.playbackRate.value = 2 ** ((p - e.p) / 12);
    voile.type = 'lowpass';
    voile.Q.value = -3;
    voile.frequency.value = Math.min(4200, 1100 + frequence(p) * 3);
    source.connect(voile).connect(g);
    this.lancer(source, [voile, g], t, fin, e.debut);
  }
  laiton(s, p, niveau, t, duree) {
    const f = frequence(p);
    for (const [rapport, force, tenue] of CLOCHE) {
      const h = f * rapport;
      this.onde(s, h, niveau * force * Math.min(1, (1700 / h) ** 2), t, 0.014, duree * 0.3 * tenue, duree * Math.min(1, tenue + 0.1));
    }
  }
  accord(s, notes, niveau, t, duree, ecart = 0) {
    notes.forEach((p, i) => this.note(s, p, niveau, t + i * ecart, duree - i * ecart));
  }
  toucher(t) {
    const s = this.preparer('toucher', t);
    if (s) this.feutre(s, 0.5, s.t);
  }
  ouvrir(quintes, t) {
    const s = this.preparer('ouvrir', t);
    if (!s) return;
    const b = this.tonique(quintes);
    this.page(s, 0.3, s.t);
    this.note(s, b, 0.4, s.t + 0.1, 0.9);
    this.note(s, b + 7, 0.34, s.t + 0.2, 0.9);
  }
  importer(t) {
    const s = this.preparer('importer', t);
    if (!s) return;
    this.page(s, 0.4, s.t);
    this.feutre(s, 0.35, s.t + 0.15, 420);
    this.note(s, 67, 0.34, s.t + 0.2, 0.7);
    this.note(s, 72, 0.38, s.t + 0.31, 0.85);
  }
  basculer(oui, t) {
    const s = this.preparer('basculer', t);
    if (!s) return;
    this.bois(s, oui ? 72 : 79, 0.4, s.t);
    this.bois(s, oui ? 79 : 72, oui ? 0.45 : 0.32, s.t + 0.075);
  }
  brancher(oui, t) {
    const s = this.preparer('brancher', t);
    if (!s) return;
    this.feutre(s, 0.3, s.t, 450);
    this.note(s, oui ? 60 : 67, 0.4, s.t + 0.04, 0.6);
    this.note(s, oui ? 67 : 60, oui ? 0.42 : 0.3, s.t + 0.17, oui ? 0.9 : 0.7);
  }
  etoile(rang, quintes, t) {
    const r = Math.max(0, Math.min(2, rang | 0)), s = this.preparer(`etoile${r}`, t);
    if (!s) return;
    const p = this.tonique(quintes) + 12 + [0, 4, 7][r];
    this.note(s, p, 0.42 + 0.04 * r, s.t, 0.85 + 0.15 * r);
    this.laiton(s, p > 76 ? p : p + 12, 0.07 + 0.015 * r, s.t + 0.012, 0.75 + 0.2 * r);
  }
  passage(etoiles, quintes, t) {
    const n = Math.max(0, Math.min(3, etoiles | 0)), s = this.preparer(`passage${n}`, t);
    if (!s) return;
    const b = this.tonique(quintes), d = s.t;
    if (n === 0) {
      this.feutre(s, 0.22, d, 400);
      this.note(s, b, 0.34, d, 1.2);
      this.note(s, b + 7, 0.3, d + 0.18, 1.1);
      this.note(s, b + 14, 0.24, d + 0.36, 1.1);
      return;
    }
    if (n === 1) {
      this.note(s, b - 5, 0.3, d, 0.8);
      this.note(s, b + 4, 0.34, d + 0.13, 0.8);
      this.accord(s, [b, b + 7, b + 12], 0.27, d + 0.3, 1.2, 0.02);
      return;
    }
    this.note(s, b - 12, 0.34, d, 1.5);
    [0, 4, 7].forEach((x, i) => this.note(s, b + x, 0.3, d + i * 0.1, 0.9));
    this.accord(s, n === 3 ? [b + 4, b + 7, b + 12, b + 16] : [b + 4, b + 7, b + 12], n === 3 ? 0.25 : 0.27, d + 0.32, n === 3 ? 1.8 : 1.35, 0.025);
    this.laiton(s, b + 24, n === 3 ? 0.11 : 0.07, d + 0.36, n === 3 ? 1.6 : 1.1);
    if (n === 3) this.laiton(s, b + 31, 0.06, d + 0.54, 1.3);
  }
  compter(degre, quintes, t) {
    const s = this.preparer('compter', t);
    if (!s) return;
    const p = this.tonique(quintes) + DEGRES[Math.max(0, Math.min(10, Math.round(degre)))];
    this.note(s, p, 0.34, s.t, 0.3, 0.09);
    this.souffle(s, 0.08, s.t, 0.002, 0.006, 0.035, 'bandpass', 800, 0, 1);
  }
  cadence(s, b) {
    const d = s.t;
    this.feutre(s, 0.3, d, 380);
    this.note(s, b - 7, 0.34, d, 0.6);
    this.accord(s, [b + 5, b + 9, b + 12], 0.22, d, 0.55, 0.018);
    this.note(s, b - 5, 0.34, d + 0.36, 0.6);
    this.accord(s, [b + 5, b + 7, b + 11, b + 14], 0.19, d + 0.36, 0.55, 0.018);
    this.feutre(s, 0.45, d + 0.74, 320);
    this.note(s, b - 12, 0.42, d + 0.74, 2.2, 1);
    this.note(s, b, 0.24, d + 0.74, 2.1, 0.95);
    [4, 7, 12, 16].forEach((x, i) => this.note(s, b + x, 0.25 + i * 0.015, d + 0.74 + i * 0.11, 2 - i * 0.11, 0.85));
  }
  reussite(quintes, t) {
    const s = this.preparer('reussite', t);
    if (!s) return;
    const b = this.tonique(quintes), d = s.t;
    this.cadence(s, b);
    this.note(s, b + 24, 0.26, d + 1.2, 1.55, 0.75);
    this.laiton(s, b + 24, 0.12, d + 1.2, 1.7);
    this.laiton(s, b + 31, 0.065, d + 1.36, 1.45);
    this.laiton(s, b + 16, 0.06, d + 1.5, 1.3);
  }
  parfait(quintes, t) {
    const s = this.preparer('parfait', t);
    if (!s) return;
    const b = this.tonique(quintes), d = s.t;
    this.cadence(s, b);
    [19, 24, 28].forEach((x, i) => this.note(s, b + x, 0.23, d + 1.18 + i * 0.11, 1.5, 0.7));
    [24, 28, 31, 36].forEach((x, i) => this.laiton(s, b + x, [0.11, 0.075, 0.065, 0.04][i], d + 1.2 + i * 0.14, 1.9 - i * 0.12));
    this.accord(s, [b + 7, b + 12, b + 16], 0.17, d + 1.85, 1.4, 0.03);
    this.laiton(s, b + 24, 0.06, d + 1.95, 1.4);
  }
  record(quintes, t) {
    const s = this.preparer('record', t);
    if (!s) return;
    const b = this.tonique(quintes), d = s.t;
    this.note(s, b - 5, 0.3, d, 1);
    [7, 12, 16].forEach((x, i) => this.note(s, b + x, 0.3, d + i * 0.085, 0.8));
    this.accord(s, [b, b + 19], 0.3, d + 0.27, 1.2);
    this.laiton(s, b + 24, 0.1, d + 0.28, 1.35);
  }
  presque(quintes, t) {
    const s = this.preparer('presque', t);
    if (!s) return;
    const b = this.tonique(quintes), d = s.t;
    this.note(s, b - 7, 0.34, d, 1);
    this.accord(s, [b + 4, b + 9], 0.25, d + 0.04, 0.9, 0.05);
    this.note(s, b - 12, 0.32, d + 0.5, 1.7);
    this.accord(s, [b + 4, b + 7, b + 14], 0.25, d + 0.5, 1.7, 0.08);
  }
  objectif(quintes, t) {
    const s = this.preparer('objectif', t);
    if (!s) return;
    const b = this.tonique(quintes), d = s.t;
    this.bois(s, b + 19, 0.25, d);
    this.note(s, b + 7, 0.32, d, 0.9);
    this.note(s, b + 12, 0.36, d + 0.16, 1.3);
    this.laiton(s, b + 19, 0.08, d + 0.02, 0.9);
    this.laiton(s, b + 24, 0.1, d + 0.18, 1.4);
  }
  licence(t) {
    const s = this.preparer('licence', t);
    if (!s) return;
    const d = s.t;
    this.feutre(s, 0.3, d, 380);
    this.note(s, 48, 0.36, d, 2);
    [60, 64, 67, 72].forEach((p, i) => this.note(s, p, 0.27, d + i * 0.12, 1.9 - i * 0.12, 0.75));
    this.laiton(s, 84, 0.1, d + 0.5, 1.5);
    this.laiton(s, 79, 0.055, d + 0.66, 1.3);
  }
  merci(t) {
    const s = this.preparer('merci', t);
    if (!s) return;
    this.feutre(s, 0.2, s.t, 450);
    this.note(s, 64, 0.36, s.t + 0.03, 0.7);
    this.note(s, 72, 0.36, s.t + 0.19, 1);
  }
  erreur(t) {
    const s = this.preparer('erreur', t);
    if (!s) return;
    for (const [d, f] of [[0, 140], [0.14, 118]]) {
      this.souffle(s, 0.45, s.t + d, 0.005, 0.02, 0.12, 'lowpass', 300);
      this.onde(s, f, 0.4, s.t + d, 0.006, 0.035, 0.2, 1.25);
    }
  }
  signature(notes, t) {
    const l = (notes || []).slice(0, 6);
    if (!l.length) return this.ouvrir(this.quintes, t);
    const s = this.preparer('signature', t);
    if (!s) return;
    const zero = Math.min(...l.map((x) => x[1])), portee = Math.max(...l.map((x) => x[1] - zero + Math.max(0.25, x[2]))), allure = Math.min(1, 1.2 / portee);
    const milieu = l.reduce((a, x) => a + x[0], 0) / l.length, octave = 12 * (milieu < 55 ? Math.ceil((55 - milieu) / 12) : milieu > 79 ? -Math.ceil((milieu - 79) / 12) : 0);
    this.page(s, 0.22, s.t);
    for (const [p, debut, duree] of l) {
      const d = (debut - zero) * allure, ensemble = l.filter((x) => Math.abs(x[1] - debut) < 0.03).length;
      this.note(s, p + octave, 0.36 / ensemble ** 0.7, s.t + 0.1 + d, Math.min(1.25 - d, Math.max(0.3, duree * allure + 0.15)));
    }
  }
  degre(k, quintes, t) {
    const s = this.preparer('degre', t);
    if (!s) return;
    const p = this.tonique(quintes) + GAMME[Math.max(0, Math.min(7, Math.round(k)))];
    this.note(s, p, 0.4, s.t, 0.28, 0.075);
    this.feutre(s, 0.08, s.t, 450);
  }
  cran(k, n, t) {
    const s = this.preparer('cran', t, true);
    if (!s) return;
    const place = n > 1 ? Math.max(0, Math.min(1, k / (n - 1))) : 0.5, f = frequence(67 + Math.round(place * 12));
    this.onde(s, f, 0.4, s.t, 0.003, 0.018, 0.09);
    this.onde(s, f * 2.76, 0.04, s.t, 0.002, 0.006, 0.035);
    this.souffle(s, 0.1, s.t, 0.002, 0.004, 0.025, 'bandpass', 900, 0, 1);
  }
  appui(t) {
    const s = this.preparer('appui', t, true);
    if (!s) return;
    this.souffle(s, 0.4, s.t, 0.005, 0.016, 0.1, 'lowpass', 340);
    this.onde(s, 104, 0.3, s.t, 0.006, 0.035, 0.17, 1.3);
    this.note(s, this.tonique() - 12, 0.2, s.t + 0.012, 0.19, 0.07);
  }
  montee(de, vers, quintes, t) {
    const s = this.preparer('montee', t);
    if (!s) return;
    const b = this.tonique(quintes), a = Math.max(0, Math.min(100, de)), z = Math.max(0, Math.min(100, vers));
    for (let m = (Math.floor(a / 10) + 1) * 10; m <= z; m += 10) {
      const x = 1 - Math.cbrt(Math.max(0, 1 - (m - a) / (z - a))), d = s.t + x;
      this.note(s, b + GAMME[m / 10 - 1], 0.3, d, 0.13, 0.035);
      this.souffle(s, 0.1, d, 0.002, 0.005, 0.03, 'bandpass', 800, 0, 1);
    }
  }
  sceau(quintes, t) {
    const s = this.preparer('sceau', t);
    if (!s) return;
    const b = this.tonique(quintes), d = s.t;
    this.feutre(s, 0.5, d, 300);
    this.note(s, b - 12, 0.4, d, 1.15, 0.6);
    this.note(s, b - 5, 0.3, d + 0.012, 1.12, 0.55);
    this.note(s, b, 0.24, d + 0.024, 1.1, 0.5);
    this.note(s, b + 7, 0.14, d + 0.036, 1.05, 0.45);
    this.laiton(s, b + 24, 0.06, d + 0.11, 0.95);
  }
  vague(n, quintes, t) {
    const s = this.preparer('vague', t);
    if (!s) return;
    const b = this.tonique(quintes), k = Math.max(2, Math.min(8, n | 0)), fin = s.t + 0.055 * k + 0.04;
    for (let i = 0; i < k; i++) this.note(s, b + DEGRES[i], 0.32 - 0.024 * i, s.t + 0.055 * i, 0.3, 0.09);
    this.accord(s, [b, b + 7, b + 16], 0.14, fin, 0.45, 0.012);
    this.laiton(s, b + 24, 0.035, fin, 0.45);
  }
  dorure(quintes, t) {
    const s = this.preparer('dorure', t);
    if (!s) return;
    const b = this.tonique(quintes), d = s.t;
    this.note(s, b, 0.2, d, 0.6);
    [7, 12, 16, 19, 24].forEach((x, i) => {
      const f = frequence(b + x), depart = d + 0.04 + i * 0.075, force = (0.13 + 0.012 * i) * Math.min(1, (900 / f) ** 2);
      this.onde(s, f, force, depart, 0.045, 0.13, 0.32);
      this.onde(s, f + 7, force * 0.6, depart, 0.045, 0.13, 0.32);
    });
    this.laiton(s, b + 24, 0.04, d + 0.36, 0.34);
  }
}
