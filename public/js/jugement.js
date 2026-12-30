const SEUIL = 90, TROP_VITE = 1.3, TROP_LENT = 0.6, POIDS_FAUSSE = 0.5, REBOND = 350;

export function aligner(groupes, prise) {
  const J = prise.length, I = groupes.length, L = I + 1, trace = new Uint8Array(Math.ceil(((J + 1) * L) / 4));
  let avant = new Int32Array(L), ici = new Int32Array(L);
  const masques = new Map(), aucun = new Uint8Array(L);
  groupes.forEach((g, i) => {
    for (const p of g.pitches.keys()) {
      if (!masques.has(p)) masques.set(p, new Uint8Array(L));
      masques.get(p)[i + 1] = 1;
    }
  });
  const lire = (k) => (trace[k >> 2] >> ((k & 3) << 1)) & 3;
  const dejaPrise = (j, i, p) => {
    for (const fin = Math.max(0, j - 48); j > fin; j--) {
      const d = lire(j * L + i);
      if (!d) return false;
      if (d > 1 && prise[j - 1].p === p) return true;
      if (d === 3) return false;
    }
    return false;
  };
  for (let j = 1; j <= J; j++) {
    const p = prise[j - 1].p, masque = masques.get(p) ?? aucun;
    let gauche = 0, coin = avant[0];
    for (let i = 1, k = j * L + 1; i <= I; i++, k++) {
      const haut = avant[i];
      let v = gauche, d = 0;
      if (haut > v) { v = haut; d = 1; }
      if (masque[i]) {
        if (coin === haut) { v = haut + 1; d = 3; }
        else {
          if (haut + 1 > v && !dejaPrise(j - 1, i, p)) { v = haut + 1; d = 2; }
          if (coin + 1 >= v) { v = coin + 1; d = 3; }
        }
      }
      ici[i] = gauche = v;
      coin = haut;
      if (d) trace[k >> 2] |= d << ((k & 3) << 1);
    }
    [avant, ici] = [ici, avant];
  }
  const lien = new Int32Array(J).fill(-1);
  for (let j = J, i = avant.indexOf(avant[I]); j > 0 && i > 0;) {
    const d = lire(j * L + i);
    if (d === 0) i--;
    else if (d === 1) j--;
    else { lien[--j] = i - 1; if (d === 3) i--; }
  }
  return lien;
}

export function jugerRecital(piece, prise, { micro = false } = {}) {
  const notes = piece.notes.filter((n) => n.main !== 'A'), groupes = [];
  for (const n of notes) {
    if (groupes.at(-1)?.q !== n.q) groupes.push({ q: n.q, mesure: n.mesure, pitches: new Map(), t: null });
    const g = groupes.at(-1);
    if (!g.pitches.has(n.p)) g.pitches.set(n.p, []);
    g.pitches.get(n.p).push(n);
  }
  const lien = aligner(groupes, prise), trouvees = new Set(), fausses = [], tenues = new Map(), duree = (l) => 1000 * Math.max(...l.map((n) => piece.temps.sec(n.fin) - piece.temps.sec(n.q)));
  let dernier = 0;
  prise.forEach(({ p, t }, j) => {
    const g = groupes[lien[j]];
    if (g) {
      dernier = lien[j];
      const n = g.pitches.get(p);
      if (!trouvees.has(n[0])) {
        n.forEach((x) => trouvees.add(x));
        g.t ??= t;
        tenues.set(p, t + Math.max(REBOND, duree(n)));
        return;
      }
    }
    if (t < tenues.get(p)) return;
    const k = groupes[dernier].mesure;
    if (!micro && !piece.mesures[k].tolerees.has(p)) fausses.push(k);
  });
  const jugees = notes.map((note) => ({ note, etat: trouvees.has(note) ? 'juste' : 'manquee' }));
  const sec = (q) => piece.temps.sec(q), vus = groupes.filter((g) => g.t !== null), ecarts = [];
  for (let i = 1; i < vus.length; i++) {
    const prevu = sec(vus[i].q) - sec(vus[i - 1].q), reel = (vus[i].t - vus[i - 1].t) / 1000;
    if (prevu > 0.01 && reel > 0) ecarts.push({ prevu, reel, r: reel / prevu, mesure: vus[i].mesure });
  }
  const tries = ecarts.map((e) => e.r).sort((a, b) => a - b), allure = tries[tries.length >> 1] || 1;
  const arrets = ecarts.filter((e) => e.reel > 2.2 * e.prevu * allure && e.reel - e.prevu * allure > 0.7).map((e) => e.mesure);
  const justes = trouvees.size, total = notes.length, joue = vus.length ? (vus.at(-1).q - groupes[0].q) / Math.max(0.01, groupes.at(-1).q - groupes[0].q) : 0;
  const base = total ? (100 * justes) / (total + fausses.length * POIDS_FAUSSE) : 0;
  const longs = ecarts.filter((e) => e.prevu * allure > 0.09), rythme = longs.length ? Math.round((100 * longs.filter((e) => e.r > 0.62 * allure && e.r < 1.6 * allure).length) / longs.length) : 100;
  const tempo = 1 / allure, presse = tempo > TROP_VITE ? 1 : tempo < TROP_LENT ? -1 : 0;
  const retraits = {
    tempo: presse ? Math.round(11 + Math.min(25, 45 * ((presse > 0 ? tempo / TROP_VITE : TROP_LENT / tempo) - 1))) : 0,
    arrets: Math.min(15, 2 * arrets.length),
    rythme: Math.round(Math.max(0, 90 - rythme) * 0.3),
  };
  const note = Math.max(0, Math.round(base) - retraits.tempo - retraits.arrets - retraits.rythme);
  // Des touches au hasard finissent par tomber juste : le rythme mesuré ne veut alors rien dire.
  const fiable = justes >= total / 2 && fausses.length <= justes;
  const derniere = joue > 0.95 ? Infinity : vus.at(-1)?.mesure ?? -1, entendues = jugees.filter((x) => x.note.mesure <= derniere);
  return { jugees, entendues, fausses, arrets, justes, total, fiable, note, retraits, joue, bpm: Math.round(piece.temps.bpm(groupes[0].q) / allure), vise: Math.round(piece.temps.bpm(groupes[0].q)), presse, rythme, reussi: note >= SEUIL && joue > 0.95 };
}

export function conseiller({ piece, jugees, fausses = [], arrets = [], mains = 'DG', mode = 'live', vitesse = 1, decalage = 0, rythmePct = null }) {
  const err = new Float32Array(piece.mesures.length), ratees = jugees.filter((j) => j.etat === 'manquee' || !j.etat).map((j) => j.note);
  for (const n of ratees) err[n.mesure]++;
  for (const k of fausses) err[k]++;
  for (const k of arrets) err[k]++;
  const total = ratees.length + fausses.length + arrets.length, dernier = err.length - 1;
  if (mode === 'tempo' && total <= jugees.length * 0.08 && rythmePct !== null && rythmePct < 75 && Math.abs(decalage) > 0.03) {
    return { cas: decalage < 0 ? 'avance' : 'retard', valeurs: { n: Math.round(Math.abs(decalage) * 1000) }, action: { mode: 'tempo', mains, vitesse: Math.max(0.4, Math.round((vitesse - 0.2) * 20) / 20), entier: true } };
  }
  if (!total) return null;
  let m0 = 0, pire = -1;
  for (let k = 0; k <= Math.max(0, dernier - 1); k++) {
    const s = err[k] + (err[k + 1] || 0);
    if (s > pire) { pire = s; m0 = k; }
  }
  let m1 = Math.min(dernier, m0 + 1);
  if (m1 > m0 && !err[m1]) m1 = m0;
  if (m1 > m0 && !err[m0]) m0 = m1;
  const zone = { m0, m1 }, action = (plus) => ({ mode: 'attente', mains, vitesse: 0.6, ...zone, ...plus });
  if (arrets.length && arrets.length >= 0.4 * total) {
    const compte = {};
    for (const k of arrets) compte[k] = (compte[k] || 0) + 1;
    const k = Number(Object.entries(compte).sort((a, b) => b[1] - a[1])[0][0]);
    return { cas: 'arret', mesure: k, action: action({ m0: Math.max(0, k - 1), m1: k }) };
  }
  if (ratees.length >= 3) {
    const accords = new Map(), cle = (n) => `${n.q}${n.main}`;
    for (const { note: n, etat } of jugees) { const a = accords.get(cle(n)) ?? { n: 0, ok: 0 }; a.n++; if (etat && etat !== 'manquee') a.ok++; accords.set(cle(n), a); }
    const part = (f) => ratees.filter(f).length / ratees.length;
    if (part((n) => accords.get(cle(n)).n >= 3 && accords.get(cle(n)).ok) >= 0.6) return { cas: 'accords', ...zone, action: action() };
    const avant = new Map(), sauts = new Set();
    for (const { note: n } of jugees) {
      const p = avant.get(n.main);
      if (p && p.q < n.q && Math.abs(p.p - n.p) >= 10) sauts.add(n);
      if (!p || p.q < n.q) avant.set(n.main, n);
    }
    if (part((n) => sauts.has(n)) >= 0.5) return { cas: 'sauts', ...zone, action: action() };
    const noire = (n) => [1, 3, 6, 8, 10].includes(n.p % 12);
    if (part(noire) >= 0.6 && jugees.filter((j) => noire(j.note)).length < 0.45 * jugees.length) return { cas: 'noires', ...zone, action: action() };
  }
  const taux = (main) => { const n = jugees.filter((j) => j.note.main === main).length; return n ? ratees.filter((x) => x.main === main).length / n : 0; };
  if (mains === 'DG' && ratees.length >= 4) for (const [a, b] of [['G', 'D'], ['D', 'G']]) if (taux(a) > 0.08 && taux(a) >= 2.5 * taux(b)) return { cas: `main${a}`, ...zone, action: action({ mains: a }) };
  return { cas: total < 3 ? 'peu' : 'zone', ...zone, action: action() };
}

export const MOTS = {
  avance: 'Un peu en avance. Attends chaque battement.',
  retard: 'Un peu en retard. Prépare tes doigts.',
  arret: 'Tu hésites à la mesure {k}.',
  mainG: 'Main gauche à revoir, {zone}.',
  mainD: 'Main droite à revoir, {zone}.',
  accords: 'Accords à compléter, {zone}.',
  sauts: 'Grands sauts à revoir, {zone}.',
  noires: 'Touches noires à revoir, {zone}.',
  peu: 'À revoir : {zone}.',
  zone: 'À revoir lentement : {zone}.',
};

export function completion(f) {
  if (!f) return 0;
  if (f.recital?.reussi) return 100;
  const etapes = f.dore?.length ? (90 * f.dore.reduce((s, v) => s + v, 0)) / f.dore.length : f.etoiles?.total ? (90 * f.etoiles.gagnees) / f.etoiles.total : 0;
  return Math.max(0, Math.min(99, Math.round(Math.max(etapes, f.recital?.note || 0))));
}
