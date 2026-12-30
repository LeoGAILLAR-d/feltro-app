const GRILLE = 64;
const LARGEUR = 12;
const MAINS = ['D', 'G', 'DG'];

const pas = (x) => Math.round(x * GRILLE);

export function signer(piece) {
  const parMesure = piece.mesures.map(() => []);
  for (const n of piece.notes) if (n.main === 'D' || n.main === 'G') parMesure[n.mesure]?.push(n);
  return piece.mesures.map((m, k) => {
    const q1 = m.q1 ?? piece.mesures[k + 1]?.q0 ?? m.q0;
    const tete = `${pas(q1 - m.q0)};${m.chiffrage?.n ?? 4}/${m.chiffrage?.d ?? 4};`;
    const notes = parMesure[k].map((n) => ({ main: n.main, d: pas(n.q - m.q0), l: pas(n.fin - n.q), p: n.p })).sort((a, b) => a.d - b.d || a.p - b.p || a.l - b.l || (a.main < b.main ? -1 : a.main > b.main ? 1 : 0));
    const texte = (mains) => tete + notes.filter((n) => mains.includes(n.main)).map((n) => `${n.main}${n.p}:${n.d}:${n.l}`).join(' ');
    return { D: texte('D'), G: texte('G'), DG: texte('DG') };
  });
}

export function habituel(n, taille) {
  const t = [];
  for (let m = 0; m < n; m += taille) t.push({ m0: m, m1: Math.min(n, m + taille) - 1 });
  if (t.length > 1 && t.at(-1).m1 - t.at(-1).m0 + 1 < taille / 2) {
    const reste = t.pop();
    t.at(-1).m1 = reste.m1;
  }
  return t;
}

const numeroter = (textes) => {
  const vus = new Map();
  return textes.map((x) => vus.get(x) ?? vus.set(x, vus.size).get(x));
};

function pleines(piece) {
  const p = new Uint8Array(piece.mesures.length);
  for (const n of piece.notes) if (n.main === 'D' || n.main === 'G') p[n.mesure] = 1;
  return p;
}

function repete(ids, plein, long) {
  const n = ids.length;
  for (let d = long; d <= n - long; d++) {
    let suite = 0, notes = 0;
    for (let k = 0; k + d < n; k++) {
      if (ids[k] !== ids[k + d]) { suite = 0; notes = 0; continue; }
      suite++;
      notes += plein[k];
      if (suite >= long && notes) return true;
    }
  }
  return false;
}

function chercher(ids, plein, taille) {
  const n = ids.length, bas = Math.max(2, Math.ceil(taille / 2)), haut = Math.floor(taille * 1.5);
  const numeros = new Map(), ou = [], cles = [];
  for (let a = 0; a < n; a++) {
    cles[a] = [];
    let texte = '', notes = 0;
    for (let l = 1; l <= haut && a + l <= n; l++) {
      texte += `${ids[a + l - 1]},`;
      notes += plein[a + l - 1];
      if (l < bas) continue;
      let c = numeros.get(texte);
      if (c === undefined) { numeros.set(texte, (c = ou.length)); ou.push([]); }
      ou[c].push(a);
      cles[a][l] = { c, notes };
    }
  }
  for (let a = 0; a < n; a++) for (let l = bas; l <= haut && a + l <= n; l++) {
    const k = cles[a][l];
    k.suite = [];
    let libre = a + l;
    const liste = ou[k.c];
    let g = 0, d = liste.length;
    while (g < d) { const m = (g + d) >> 1; if (liste[m] < libre) g = m + 1; else d = m; }
    for (; g < liste.length; g++) if (liste[g] >= libre) { k.suite.push(liste[g]); libre = liste[g] + l; }
    k.utile = k.notes > 0 && k.suite.length > 0;
  }
  let rangs = 0;
  const rang = ou.map((liste, c) => (liste.at(-1) - liste[0] >= bas ? rangs++ : -1));
  for (let a = 0; a < n; a++) for (const k of cles[a]) if (k) k.r = rang[k.c];
  const couvert = new Int32Array(n + 1);
  const seaux = Array.from({ length: n + 1 }, () => []);
  seaux[0].push({ score: 0, neuves: 0, ecart: 0, avant: null, a: 0 });
  const ordre = (x, y) => x.score - y.score || x.ecart - y.ecart || x.neuves - y.neuves;
  for (let a = 0; a <= n; a++) {
    const seau = seaux[a].sort(ordre);
    if (seau.length > LARGEUR) seau.length = LARGEUR;
    for (const e of seau) {
      const p = e.avant;
      if (!p) { e.connues = new Uint8Array(rangs); e.promis = new Uint8Array(n); }
      else {
        e.connues = p.connues.slice();
        e.promis = p.promis.slice();
        e.promis.fill(0, p.a, a);
        if (e.neuf) {
          const l = a - p.a;
          if (cles[p.a][l].r >= 0) e.connues[cles[p.a][l].r] = 1;
          for (const x of cles[p.a][l].suite) e.promis.fill(1, x, x + l);
        }
      }
    }
    if (a === n) return seau.sort((x, y) => x.neuves - y.neuves || x.ecart - y.ecart)[0];
    for (const e of seau) {
      couvert[a] = 0;
      for (let x = a; x < n; x++) couvert[x + 1] = couvert[x] + e.promis[x];
      let perdu = 0, vu = a;
      for (let l = bas; l <= haut && a + l <= n; l++) {
        const { r, notes, utile } = cles[a][l], connue = notes > 0 && r >= 0 && e.connues[r] === 1;
        const neuves = e.neuves + (connue ? 0 : l);
        while (vu < a + l) perdu += e.promis[vu++];
        let gain = 0;
        if (utile && !connue) for (const x of cles[a][l].suite) gain += l - couvert[x + l] + couvert[x];
        seaux[a + l].push({ score: neuves - 0.999 * (couvert[n] - perdu + gain), neuves, ecart: e.ecart + (l - taille) ** 2, avant: e, a: a + l, neuf: !connue && notes > 0 });
      }
    }
  }
}

export function decouper(piece, taille) {
  taille = [2, 4, 8].includes(taille) ? taille : 4;
  const n = piece.mesures.length, base = habituel(n, taille);
  const ids = numeroter(signer(piece).map((s) => s.DG)), plein = pleines(piece);
  if (!repete(ids, plein, Math.max(4, taille))) return base;
  let e = chercher(ids, plein, taille);
  if (!e || e.neuves >= bilan(piece, base).nouvelles) return base;
  const tranches = [];
  for (; e.avant; e = e.avant) tranches.push({ m0: e.avant.a, m1: e.a - 1 });
  return tranches.reverse();
}

export function jumeaux(piece, tranches) {
  const signes = signer(piece), res = {};
  for (const mains of MAINS) {
    const joue = new Uint8Array(piece.mesures.length);
    for (const n of piece.notes) if ((n.main === 'D' || n.main === 'G') && mains.includes(n.main)) joue[n.mesure] = 1;
    const vus = new Map();
    res[mains] = tranches.map(({ m0, m1 }, i) => {
      let notes = 0;
      const texte = [];
      for (let k = m0; k <= m1; k++) { notes += joue[k]; texte.push(signes[k][mains]); }
      if (!notes) return i;
      const cle = texte.join('|');
      if (!vus.has(cle)) vus.set(cle, i);
      return vus.get(cle);
    });
  }
  return res;
}

export function bilan(piece, tranches) {
  const { DG } = jumeaux(piece, tranches);
  return { mesures: piece.mesures.length, nouvelles: tranches.reduce((s, { m0, m1 }, i) => s + (DG[i] === i ? m1 - m0 + 1 : 0), 0) };
}
