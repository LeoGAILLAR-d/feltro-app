import assert from 'node:assert/strict';
import fs from 'node:fs';

process.env.TZ = 'Europe/Paris';
const lire = (f) => fs.readFileSync(new URL(`../../public/js/${f}`, import.meta.url), 'utf8');
const module = (code) => import(`data:text/javascript,${encodeURIComponent(code)}`);
const { record, serie, joursJoues, semaine, noter, noterJustesse, justesse, cleJour } = await module(lire('journal.js'));
// compte.js importe d'autres modules et lit document : seule la partie fusion est chargée.
const source = lire('compte.js');
const { fusionner, dUnAutre, changerProprietaire, fermerSession } = await module(`const completion = (f) => f?.pct ?? 0;\n${lire('score.js').replace(/^export /gm, '')}\n${source.slice(source.indexOf('const rang'), source.indexOf('export async function synchroniser'))}`);

const jour = (a, m, j) => new Date(a, m - 1, j, 12);
const joues = (...cles) => Object.fromEntries(cles.map((k) => [k, { s: 60 }]));

assert.equal(record({}), 0);
assert.equal(joursJoues({}), 0);
assert.equal(justesse({}), null);
assert.equal(semaine({}).length, 7);

const coupe = { ...joues('2026-03-01', '2026-03-02', '2026-03-03', '2026-03-09', '2026-03-10'), '2026-03-04': { s: 59 }, '2026-03-05': {}, '2026-03-06': { f: 1 } };
assert.equal(serie(coupe, jour(2026, 3, 10)), 2, 'série coupée');
assert.equal(record(coupe), 3, 'record plus ancien que la série en cours');
assert.equal(joursJoues(coupe), 6);
assert.equal(record(joues('2026-02-27', '2026-02-28', '2026-03-01')), 3, 'mois');
assert.equal(record(joues('2027-01-01', '2026-12-31', '2026-12-30')), 3, 'année');
for (const cles of [['2026-03-28', '2026-03-29', '2026-03-30'], ['2026-10-24', '2026-10-25', '2026-10-26']]) {
  assert.equal(record(joues(...cles)), 3, 'changement d\'heure');
  assert.equal(serie(joues(...cles), new Date(`${cles[2]}T00:30`)), 3);
}

const s = semaine(joues('2026-03-23', '2026-03-29'), jour(2026, 3, 29));
assert.deepEqual(s.map((d) => cleJour(d.date)), [23, 24, 25, 26, 27, 28, 29].map((j) => `2026-03-${j}`), 'du lundi au dimanche');
assert.deepEqual(s.map((d) => d.joue), [true, false, false, false, false, false, true]);
const courante = semaine({});
assert.equal(courante.filter((d) => d.aujourdhui).length, 1);
assert.deepEqual(courante.map((d) => d.futur), courante.map((d) => cleJour(d.date) > cleJour()));

const j = {};
noterJustesse(j, 0, 0, '2026-03-30');
assert.deepEqual(j, {}, 'rien à juger');
noterJustesse(j, 2, 3, '2026-03-30');
assert.deepEqual(j['2026-03-30'], { s: 0, m: {}, ok: 2, n: 3 });
noter(j, 'ode', 10, '2026-03-30');
noterJustesse(j, 0, 100, '2026-02-28');
assert.equal(justesse(j, 30, jour(2026, 3, 30)), 66, '31e jour exclu, arrondi vers le bas');
assert.equal(justesse(j, 31, jour(2026, 3, 30)), 1);

const local = { journal: { a: { s: 10, m: { x: 10 }, ok: 9, n: 10 }, b: { s: 5 } } };
const distant = { journal: { a: { s: 20, m: { x: 5 }, f: 1, ok: 15, n: 20 }, b: { s: 1 }, c: { s: 0, m: {}, f: 1 } } };
const une = fusionner(local, distant);
assert.deepEqual(une.journal.a, { s: 20, m: { x: 10 }, f: 1, ok: 15, n: 20 });
assert.deepEqual(Object.keys(une.journal.b), ['s', 'm'], 'pas de clé undefined');
assert.deepEqual(fusionner(distant, local).journal.a, une.journal.a);
assert.deepEqual(fusionner(une, distant), une, 'idempotente');
assert.deepEqual(fusionner(une, une), une);
assert.equal(fusionner({ journal: { a: { s: 600, m: { x: 600 } } } }, { journal: { a: { s: 600, m: { y: 600 } } } }).journal.a.s, 1200, 'deux appareils, deux morceaux : rien ne se perd');
// Deux appareils : la fiche la plus avancée gagne, sans effacer le meilleur de l'autre.
const A = { morceaux: { ode: { pct: 40, dore: [1, 0, 0.5], records: { a: { points: 5, etoiles: { 0: 2 }, notes: { 0: 80 } } }, recital: { note: 60, reussi: false, essais: 2 } } } };
const B = { morceaux: { ode: { pct: 10, dore: [0, 1, 0], records: { a: { points: 9, etoiles: { 0: 1 }, notes: { 0: 60 } }, b: { points: 3, etoiles: { 100: 3 }, notes: { 100: 100 } } }, recital: { note: 95, reussi: true, date: '2026-12-01', essais: 1 } }, seul: { pct: 1 } } };
const ab = fusionner(A, B), ode = ab.morceaux.ode;
assert.deepEqual([ode.dore, ode.records.a.points, ode.records.a.etoiles, ode.records.b.notes, ode.recital], [[1, 1, 0.5], 9, { 0: 2 }, { 100: 100 }, { note: 95, reussi: true, date: '2026-12-01', essais: 2 }]);
assert.deepEqual(fusionner(B, A), ab, 'même résultat dans les deux sens');
assert.deepEqual(fusionner(ab, B), ab, 'répétée, elle ne change rien');
assert.deepEqual(ab.morceaux.seul, { pct: 1 });

// Appareil partagé : les progrès d'un compte ne passent jamais dans l'autre.
const p = { morceaux: { 'morceaux/ode': { pct: 40 }, 'perso.mid': { titre: 'Perso', dessin: 'd', pct: 50 } }, journal: { x: { s: 5, m: {} } }, compte: { email: 'Ana@x.fr' }, licence: { parCompte: true, avant: { cle: 'main' } } };
assert.equal(changerProprietaire(p, 'Ana@x.fr'), false, 'premier compte : les progrès faits avant lui restent');
fermerSession(p);
assert.ok(!p.compte && p.licence.cle === 'main', 'la clé saisie à la main revient');
assert.equal(changerProprietaire(p, 'ana@x.fr'), false);
assert.equal(changerProprietaire(p, 'leo@x.fr'), true);
assert.deepEqual([p.morceaux, p.journal], [{ 'perso.mid': { titre: 'Perso', dessin: 'd' } }, {}]);
assert.equal(changerProprietaire(p, 'ANA@x.fr'), true);
assert.deepEqual([p.morceaux['morceaux/ode'], p.morceaux['perso.mid'].pct, p.journal.x.s], [{ pct: 40 }, 50, 5], 'retrouvés au retour');
// Le joueur peut aussi emporter dans le nouveau compte ce qu'il a joué sur l'appareil.
assert.deepEqual([dUnAutre(p, 'leo@x.fr'), dUnAutre(p, 'ANA@x.fr'), dUnAutre({ proprietaire: 'ana@x.fr', morceaux: { z: { titre: 'Z' } } }, 'leo@x.fr'), dUnAutre({ morceaux: p.morceaux }, 'leo@x.fr')], [true, false, false, false]);
assert.equal(changerProprietaire(p, 'leo@x.fr', true), true);
assert.deepEqual([p.morceaux['morceaux/ode'].pct, p.morceaux['perso.mid'].pct, p.journal.x.s, p.autres['ana@x.fr'].morceaux['morceaux/ode'].pct], [40, 50, 5, 40], 'ajoutés au nouveau, gardés pour l’ancien');
p.morceaux['morceaux/ode'].pct = 90;
assert.equal(p.autres['ana@x.fr'].morceaux['morceaux/ode'].pct, 40, 'deux fiches séparées');

// Synchro : un autre appareil écrit pendant la fusion, ou le compte change pendant l'attente.
const { synchroniser, brancher } = await module(`let appeler; export const brancher = (f) => { appeler = f; };\nconst completion = (f) => f?.pct ?? 0;\n${lire('score.js').replace(/^export /gm, '')}\n${source.slice(source.indexOf('const rang'))}`);
let serveur = { maj: 1, progres: { morceaux: { a: { pct: 1 } } } }, tour = 0;
brancher(async (_, d) => {
  if (!d.progres) return structuredClone(serveur);
  if (++tour === 1) serveur = { maj: 2, progres: { morceaux: { b: { pct: 2 } } } };
  if (d.base !== serveur.maj) throw Object.assign(new Error(), { code: 'conflit' });
  serveur = { maj: 3, progres: structuredClone(d.progres) };
  return { maj: 3 };
});
const q = { morceaux: { c: { pct: 3 } }, journal: {}, compte: { email: 'a@x.fr', jeton: 'j' } };
assert.equal(await synchroniser(q), true);
assert.deepEqual([Object.keys(serveur.progres.morceaux).sort(), Object.keys(q.morceaux).sort()], [['a', 'b', 'c'], ['a', 'b', 'c']], 'aucun appareil ne perd ses progrès');
assert.ok(q.compte.synchro > 0 && q.compte.synchro <= Date.now());
const lente = { morceaux: {}, journal: {}, compte: { email: 'a@x.fr', jeton: 'j' } };
let joue;
brancher(async (_, d) => { if (!d.progres) return { maj: 1 }; await new Promise((ok) => setTimeout(ok, 30)); joue = Date.now(); return { maj: 2 }; });
await synchroniser(lente);
assert.ok(lente.compte.synchro < joue, 'un résultat obtenu pendant l’envoi reste à envoyer');
const autre = { email: 'b@x.fr', jeton: 'k' }, z = { morceaux: {}, journal: {}, compte: { email: 'a@x.fr', jeton: 'j' } };
brancher(async () => { z.compte = autre; return { maj: 1, progres: { morceaux: { prive: { pct: 9 } } } }; });
assert.equal(await synchroniser(z), false);
assert.deepEqual([z.morceaux, z.compte], [{}, autre], 'rien ne passe dans le compte ouvert entre-temps');
brancher(async () => { z.compte = autre; throw Object.assign(new Error(), { code: 'session' }); });
z.compte = { email: 'a@x.fr', jeton: 'j' };
await synchroniser(z);
assert.equal(z.compte, autre, 'la fin d\'une session ne ferme pas la suivante');
console.log('journal : tout passe');
