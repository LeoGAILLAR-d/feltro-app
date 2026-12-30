import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = (f) => fs.readFileSync(new URL(`../../public/js/${f}`, import.meta.url), 'utf8'), adresse = (code) => `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`;
const SUIVI = adresse(source('suivi.js')), { Jugement } = await import(SUIVI), { Moteur } = await import(adresse(source('moteur.js').replace('./suivi.js', SUIVI)));

// Ode à la joie : une basse au début de chaque mesure, comme dans la bibliothèque.
const chant = [64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64, 64, 62, 62, 64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64, 62, 60, 60, 62, 62, 64, 60, 62, 64, 65, 64, 60, 62, 64, 65, 64, 62, 60, 62, 55];
const etapes = chant.map((p, i) => ({ pitches: new Map((i % 4 ? [p] : [p, i % 8 ? 43 : 48]).map((x) => [x, []])) }));
const bilan = (jugement, enCours) => {
  const manque = [], faux = [];
  for (const [j, { vues, fausses }] of jugement.lire(enCours)) { if ([...etapes[j].pitches.keys()].some((p) => !vues.has(p))) manque.push(j); faux.push(...fausses.map(() => j)); }
  return { manque, faux };
};
let alertes = 0;
const jouer = (...parties) => {
  const jugement = new Jugement(etapes);
  alertes = 0;
  for (const [de, a, change = {}] of parties) for (let i = de; i <= a; i++) for (const p of change[i] ?? etapes[i].pitches.keys()) {
    jugement.noter(p);
    const { manque, faux } = bilan(jugement, true);
    alertes = Math.max(alertes, manque.length + faux.length);
  }
  return bilan(jugement);
};
const fin = etapes.length - 1, rien = { manque: [], faux: [] };
assert.deepEqual(jouer([0, fin]), rien, 'sans faute');
assert.deepEqual(jouer([0, 11], [31, fin]), rien, 'un saut en avant n\'est pas une faute');
assert.deepEqual(jouer([0, 45], [30, fin]), rien, 'une reprise n\'est pas une faute');
assert.deepEqual(jouer([0, fin, { 16: [64] }]), { manque: [16], faux: [] }, 'basse oubliée');
assert.deepEqual(jouer([0, fin, { 0: [64] }]), { manque: [0], faux: [] }, 'basse oubliée au tout début');
assert.deepEqual(jouer([16, fin]), rien, 'commencer au milieu n\'est pas une faute');
const r = jouer([0, fin, { 20: [66, 43] }]);
assert(r.manque.every((j) => Math.abs(j - 20) <= 1) && r.faux.length === 1 && Math.abs(r.faux[0] - 20) <= 1 && r.manque.length, 'fausse note au bon endroit');
assert.deepEqual(jouer([0, 40, { 36: [65 + 1, 43] }], [28, fin]), rien, 'un passage repris juste efface la faute');
jouer([0, fin]);
assert.equal(alertes, 0, 'sans faute : aucune alerte en jouant');
let sauts = 0, comptes = 0;
for (let de = 8; de < 44; de += 4) for (let a = 0; a < 40; a += 4) if (de !== a) { const s = jouer([0, de - 1], [a, fin]); sauts++; if (s.manque.length + s.faux.length) comptes++; }
assert(comptes <= 3, `${comptes} sauts sur ${sauts} pris pour des fautes`);

// Accords répétés et notes communes d'un accord à l'autre, plaqués dans n'importe quel ordre : ni oubli ni fausse note inventés.
const accords = [[40, 55, 59, 64], [40, 55, 59, 64], [42, 57, 60, 64], [42, 57, 60, 64], [42, 57, 60, 66], [67], [67], [43, 67], [43, 59, 67], [43, 59, 67], [40, 55, 59, 64], [71], [40, 55, 59, 64]];
let graine = 7;
const melanger = (l) => l.map((x) => [(graine = (graine * 1103515245 + 12345) & 0x7fffffff), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x), pieces = accords.map((l) => ({ pitches: new Map(l.map((p) => [p, []])) }));
const juger = (l) => { const j = new Jugement(pieces); for (const x of l) for (const p of x) j.noter(p); let manque = 0, faux = 0; for (const [e, x] of j.lire()) { manque += [...pieces[e].pitches.keys()].filter((p) => !x.vues.has(p)).length; faux += x.fausses.length; } return [manque, faux]; };
for (const ordre of [(l) => l, (l) => [...l].reverse(), ...Array(50).fill(melanger)]) assert.deepEqual(juger(accords.map(ordre)), [0, 0], 'accords justes');
for (let k = 0; k < 10; k++) if (accords[k].length > 1) assert.deepEqual(juger(accords.map((l, i) => (i === k ? l.slice(1) : l))), [1, 0], `une note oubliée, accord ${k}`);

// La première note juste fait avancer la partition tout de suite ; une fausse, non.
const pause = (ms) => new Promise((r) => setTimeout(r, ms)), moteur = new Moteur({ silence() {} });
moteur.charger({ temps: { sec: (q) => q / 2, q: (s) => s * 2, bpm: () => 120 }, mesures: [{ q0: 0, q1: 4, tolerees: new Set(), chiffrage: { n: 4, d: 4 } }], notes: [64, 65, 67, 69].map((p, q) => ({ p, q, fin: q + 1, mesure: 0, main: 'D' })) });
moteur.r.mode = 'live';
for (const [p, avance] of [[61, false], [64, true]]) {
  await moteur.demarrer();
  assert.equal(moteur.position(), 0);
  moteur.jouer(p, performance.now());
  await pause(60);
  assert.equal(moteur.position() > 0, avance, `première note ${p}`);
  if (avance) { await pause(600); assert.equal(moteur.position(), 1, 'attend à la deuxième note'); moteur.jugerLive(); assert.equal(moteur.attendues[0].etat, 'juste', 'première note comptée'); }
  moteur.arreter();
}

// Le score en direct sort du même jugement que le bilan.
const { Score } = await import(adresse(source('score.js'))), score = new Score();
let direct = [];
moteur.addEventListener('jugement', ({ detail }) => { direct = detail; });
await moteur.demarrer();
for (const p of [64, 61, 65, 67, 69]) moteur.jouer(p, performance.now());
score.rejouer(direct);
moteur.jugerLive();
assert.deepEqual([score.points, score.serie, moteur.fausses.length, moteur.attendues.filter((x) => x.etat === 'juste').length], [400, 4, 1, 4], 'score et bilan d\'accord');
moteur.arreter();
console.log('suivi : tout passe');
