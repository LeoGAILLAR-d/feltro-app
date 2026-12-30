const PLANCHER = -9;
const SAUT = 5.5;
const ACCORD = 70;

export class Suivi {
  constructor(etapes) {
    this.etapes = etapes;
    this.scores = new Float64Array(etapes.length);
    this.suite = new Float64Array(etapes.length);
    this.masques = new Map();
    this.partir(0);
  }
  partir(i) {
    this.scores.fill(PLANCHER);
    this.scores[Math.max(0, i)] = 0;
    this.i = i - 1;
    this.neuf = true;
    this.dernier = -Infinity;
  }
  masque(p) {
    let m = this.masques.get(p);
    if (!m) {
      m = Uint8Array.from(this.etapes, (e) => (e.pitches.has(p) ? 1 : 0));
      this.masques.set(p, m);
    }
    return m;
  }
  note(p, t) {
    const { scores, suite } = this;
    const n = this.etapes.length, masque = this.masque(p);
    const ensemble = t - this.dernier < ACCORD;
    this.dernier = t;
    let mieux = -Infinity;
    for (let j = 0; j < n; j++) {
      const juste = masque[j];
      let s = scores[j] + (juste ? (ensemble ? 1.5 : 0.9) : -1);
      if (this.neuf && juste) s = scores[j] + 1.2;
      if (juste) {
        for (let k = 1; k <= 6 && k <= j; k++) s = Math.max(s, scores[j - k] + 1.2 - 0.45 * (k - 1) - (ensemble ? 0.9 : 0));
        s = Math.max(s, 1 - SAUT);
      } else if (j) s = Math.max(s, scores[j - 1] - 1.8);
      suite[j] = s;
      if (s > mieux) mieux = s;
    }
    let choix = this.i, valeur = -Infinity;
    for (let j = 0; j < n; j++) {
      suite[j] = Math.max(PLANCHER, suite[j] - mieux);
      const d = j - this.i;
      const v = suite[j] - (d < -1 || d > 6 ? 1.4 : 0) - Math.abs(d) * 0.002;
      if (v > valeur) { valeur = v; choix = j; }
    }
    this.scores = suite;
    this.suite = scores;
    this.neuf = false;
    const juste = masque[choix] === 1;
    const avant = this.i;
    if (juste || choix > this.i) this.i = choix;
    return { i: this.i, juste, saut: this.i < avant || this.i > avant + 6 };
  }
}

export class Allure {
  constructor() { this.raz(); }
  raz() { this.v = null; this.q = null; }
  avancer(s, t) {
    if (this.q !== null && s > this.q && t > this.t) {
      const v = (s - this.q) / ((t - this.t) / 1000);
      if (v > 0.1 && v < 4) this.v = this.v === null ? v : this.v * 0.65 + v * 0.35;
    }
    if (this.q === null || s !== this.q) { this.q = s; this.t = t; }
  }
}

const COUT_SAUT = 2, COUT_DEBUT = 1.5, COUT_TARD = 0.3, COUT_LAISSEE = 0.1;

// Range après coup chaque note à son étape, par le chemin le moins coûteux : une fausse note ou une étape oubliée
// coûte 1, un saut coûte 2 où qu'il mène, une note d'accord laissée 0,1. Suivi place le curseur sans attendre ; Jugement peut se raviser.
export class Jugement {
  constructor(etapes) { this.etapes = etapes; this.notes = []; this.venues = []; this.couts = null; this.recues = []; }
  noter(p) {
    const { etapes, couts, notes } = this, n = etapes.length, neufs = new Float64Array(n), venue = new Int32Array(n), avant = this.recues, recues = new Array(n);
    let saut = 0;
    if (couts) for (let j = 1; j < n; j++) if (couts[j] < couts[saut]) saut = j;
    for (let j = 0; j < n; j++) {
      const { pitches } = etapes[j], juste = pitches.has(p);
      let c = couts ? couts[saut] + COUT_SAUT : j ? COUT_DEBUT : 0, d = couts ? -1 - saut : j;
      if (couts) {
        for (let k = 1; k <= COUT_SAUT && k <= j; k++) {
          const x = couts[j - k] + k - 1 + (juste ? COUT_LAISSEE * (etapes[j - k].pitches.size - (avant[j - k]?.length ?? 0)) : 0);
          if (x <= c) { c = x; d = j - k; }
        }
        // La même note deux fois dans un accord : c'est sans doute l'accord suivant.
        const reste = juste ? (avant[j]?.includes(p) ? 1 : avant[j]?.length ? 0 : 0.01) : etapes[j - 1]?.pitches.has(p) ? COUT_TARD - 1 : 0;
        if (couts[j] + reste <= c) { c = couts[j] + reste; d = j; }
      }
      neufs[j] = c + (juste ? 0 : 1);
      venue[j] = d;
      const garde = couts && d === j ? avant[j] ?? [] : [];
      recues[j] = juste ? [...garde, p] : garde;
    }
    this.couts = neufs;
    this.recues = recues;
    this.venues.push(venue);
    notes.push(p);
  }
  // Une étape rejouée ne garde que son dernier passage. enCours : une faute attend les deux notes justes suivantes, car elle peut annoncer un saut.
  lire(enCours = false) {
    const { etapes, notes, venues, couts } = this, jugees = new Map(), parties = [[]];
    if (!notes.length) return jugees;
    let j = couts.indexOf(Math.min(...couts));
    for (let k = notes.length - 1; k >= 0; k--) {
      parties.at(-1).push({ i: j, p: notes[k] });
      if (k && venues[k][j] < 0) { parties.push([]); j = -1 - venues[k][j]; } else j = venues[k][j];
    }
    parties.reverse().forEach((l) => l.reverse());
    const derniere = parties.at(-1);
    const sures = (l) => l.every(({ i, p }, k) => etapes[i].pitches.has(p) && (!k || i - l[k - 1].i < 2));
    if (enCours) while (derniere.length && !sures(derniere.slice(-2))) derniere.pop();
    for (const partie of parties) {
      if (!partie.length) continue;
      const debut = partie[0].i, fin = partie.at(-1).i, vu = new Map();
      for (let e = debut; e <= fin; e++) vu.set(e, { vues: new Set(), fausses: [] });
      const juste = ({ i, p }) => etapes[i].pitches.has(p);
      for (const x of partie) if (juste(x)) vu.get(x.i).vues.add(x.p);
      for (const x of partie) if (!juste(x)) {
        const voisine = [x.i - 1, x.i + 1].find((e) => vu.has(e) && etapes[e].pitches.has(x.p) && !vu.get(e).vues.has(x.p));
        if (voisine === undefined) vu.get(x.i).fausses.push(x.p); else vu.get(voisine).vues.add(x.p);
      }
      // L'accord d'après un saut et le dernier ont pu être coupés : ils ne comptent que complets.
      for (const e of partie === parties[0] ? [fin] : [debut, fin]) if (vu.has(e) && [...etapes[e].pitches.keys()].some((p) => !vu.get(e).vues.has(p))) vu.delete(e);
      for (const [e, x] of vu) { jugees.delete(e); jugees.set(e, x); }
    }
    return jugees;
  }
}
