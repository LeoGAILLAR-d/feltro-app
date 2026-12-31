import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = (f) => fs.readFileSync(new URL(`../../public/js/${f}`, import.meta.url), 'utf8'), adresse = (code) => `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`;
const T = adresse('export const t = (x, v = {}) => x.replace(/\\{(\\w+)\\}/g, (_, k) => v[k]);'), S = adresse(source('score.js'));
let r = source('reprises.js').replace('./langue.js', T).replace('./score.js', S);
const { Parcours } = await import(adresse(source('parcours.js').replace('./langue.js', T).replace('./score.js', S).replace('./reprises.js', adresse(r))));
const { enregistrer, evolution, cleRecord } = await import(S);

// 16 mesures toutes différentes, deux mains.
const notes = [];
for (let m = 0; m < 16; m++) for (const main of ['D', 'G']) notes.push({ main, mesure: m, p: 40 + m + (main === 'D' ? 24 : 0), q: m * 4, fin: m * 4 + 4 });
const piece = { notes, mesures: Array.from({ length: 16 }, (_, k) => ({ k, q0: k * 4, q1: k * 4 + 4 })) };
const neuf = (f, rec = {}) => new Parcours(piece, 4, f, rec), etats = (p, s = 0) => p.sections[s].etapes.map((_, e) => Number(p.ouverte(s, e))).join('');
const essai = (p, note, vitesse = p.vitesse) => { const { mode, mains, m0, m1 } = p.courante, b = { mode, mains, m0, m1, vitesse, note, trouvees: 9, notesPct: note }; const res = enregistrer(p.records, b, 0); return { ...res, avis: p.juger(b) }; };
const ecouter = (p) => p.juger({ mode: 'ecoute' });

let p = neuf();
assert.equal(etats(p), '1100000', "l'écoute n'est pas notée : la main droite est ouverte d'emblée");
ecouter(p);
for (const note of [40, 60, 89]) { essai(p, note); assert.equal(p.e, 1); assert.equal(etats(p), '1100000', `${note} % n'ouvre rien`); }
essai(p, 90);
assert.equal(p.e, 2);
assert.equal(etats(p), '1110000', '90 % donne 3 étoiles et ouvre une seule étape');
assert.equal(etats(neuf(JSON.parse(JSON.stringify(p.sauver())), p.records)), '1110000', 'rien ne change en rouvrant le morceau');

// Les notes sues, toutes les vitesses sont ouvertes : le ralenti se propose, il ne s'impose pas.
essai(p, 95); essai(p, 95);
assert.equal(p.courante.mode, 'tempo');
assert.equal(etats(p), '1111111', 'le tempo normal est ouvert sans passer par 60 et 80 %');
for (let i = 0; i < 5; i++) { essai(p, 20); assert.equal(p.vitesse, 0.6, 'un échec ne change jamais la vitesse'); assert.equal(p.proposee, i < 2 ? null : 0.5); }
p.ralentir(p.proposee);
assert(p.ralentie && p.proposee === null);
essai(p, 95);
assert.equal(p.e, 4, 'réussir au ralenti ne suffit pas');
assert.equal(p.vitesse, 0.6, 'retour direct à la vitesse demandée');
const direct = neuf(JSON.parse(JSON.stringify(p.sauver())), structuredClone(p.records));
direct.aller(0, 6);
for (let i = 0; i < 3; i++) essai(direct, 20);
assert.equal(direct.proposee, 0.8);
essai(direct, 95);
assert(direct.sectionFaite(0) && direct.s === 1 && !direct.e, 'réussi au tempo : les vitesses lentes sont acquises, on passe au passage suivant');
essai(p, 95);
assert.equal(p.e, 5);

// Aucun passage ne redemande le précédent. L'enchaînement vient à la fin : écoute, rappel, puis le tempo.
for (const s of p.sections) assert(s.etapes.every((e) => e.m0 === s.m0 && e.m1 === s.m1));
p = neuf();
for (let i = 0; i < 99 && !p.sections[p.s].entier; i++) if (p.courante.mode === 'ecoute') ecouter(p); else essai(p, 95);
assert.equal(p.courante.mode, 'ecoute');
ecouter(p);
assert.equal(p.courante.nom, 'Rappel des passages, à ton rythme', 'chaque main seule n’est pas redemandée');
assert.equal(p.aFaire(p.s), 3);
assert.equal(etats(p, p.s), '1111000');
essai(p, 95);
assert.equal(etats(p, p.s), '1111111');
p.aller(p.s, 6);
assert.equal(essai(p, 95).avis.type, 'termine');
assert(p.sections.every((_, i) => p.sectionFaite(i)));

// Ancien profil arrêté sur « Enchaîner » : il passe à la suite, garde ses étoiles, et sa progression ne baisse pas.
const passe = (n) => Array.from({ length: n }, (_, e) => `1.${e}`), etoiles = (l, rec) => l.reduce((n, e) => n + (enregistrees(rec, e) ? 3 : 0), 0), enregistrees = (rec, e) => rec[cleRecord(e)];
p = neuf({ v: 2, taille: 4, s: 1, e: 7, faites: passe(7), ouvertes: [...passe(8)] });
assert.deepEqual([p.s, p.e], [2, 0]);
assert(p.sectionFaite(1));
const lie = {};
enregistrer(lie, { mode: 'tempo', mains: 'DG', m0: 0, m1: 7, vitesse: 0.8, note: 95, trouvees: 9 }, 0);
assert.equal(neuf(undefined, lie).notees.length, neuf().notees.length + 1);
assert.equal(etoiles(neuf(undefined, lie).notees, lie), 3, 'les étoiles d’un ancien enchaînement restent comptées');

// Aller au bout : chaque étape de chaque passage, puis du morceau entier, se débloque avec 3 étoiles.
let termine = false;
for (let i = 0; i < 200 && !termine; i++) {
  assert(p.ouverte(p.s, p.e), `étape courante fermée : ${p.s}.${p.e}`);
  termine = (p.courante.mode === 'ecoute' ? ecouter(p) : essai(p, 92).avis).type === 'termine';
}
assert(termine, 'le parcours arrive au bout');

// Passages regroupés et morceau entier : la même règle, et leur première étape est toujours libre.
p = neuf();
const g = p.grouper(0, 1);
assert.equal(etats(p, g), '1100000');
p.aller(g, 1); essai(p, 91);
assert.equal(etats(p, g), '1110000');
assert.equal(etats(p, p.sections.findIndex((s) => s.entier)), '1100000');

// Trois étoiles gagnées dans l'onglet Jouer comptent aussi.
p = neuf();
enregistrer(p.records, { mode: 'attente', mains: 'D', m0: 0, m1: 3, note: 94, trouvees: 9 }, 0);
assert.equal(etats(p), '1110000');

// Passages identiques : l'étape réussie l'est des deux côtés.
const double = { mesures: piece.mesures, notes: notes.map((n) => ({ ...n, p: 40 + (n.mesure % 4) + (n.main === 'D' ? 24 : 0) })) };
p = new Parcours(double, 4, undefined, {});
ecouter(p); essai(p, 95);
assert.equal(etats(p, 1).slice(0, 4), '1110');

// Sauvegarde d'avant la règle : étapes jouées, position et tout ce qui précède restent ouverts.
const avant = { v: 2, taille: 4, s: 1, e: 4, faites: ['0.0', '0.1'] }, joue = {};
enregistrer(joue, { mode: 'tempo', mains: 'DG', m0: 0, m1: 3, vitesse: 0.8, note: 55, trouvees: 9 }, 0);
enregistrer(joue, { mode: 'attente', mains: 'DG', m0: 0, m1: 7, note: 30, trouvees: 9 }, 0);
p = neuf(avant, joue);
assert.equal(etats(p, 0), '1111110', 'jouée à 1 étoile : elle reste ouverte');
assert.equal(etats(p, 1).slice(0, 7), '1111100', 'la position enregistrée reste ouverte');
assert.equal(etats(p, 2).slice(0, 7), '1100000', 'un passage jamais joué suit la règle');
assert.equal(etats(p, p.grouper(0, 1)), '1111000', 'un groupe déjà joué reste ouvert');
p.aller(1, 4);
const garde = JSON.parse(JSON.stringify(p.sauver()));
assert.equal(etats(neuf(garde, joue), 0), '1111110', "l'ouverture est gardée après sauvegarde");
// Une fois la règle en place, un essai raté ailleurs n'ouvre rien.
enregistrer(joue, { mode: 'tempo', mains: 'DG', m0: 8, m1: 11, vitesse: 1, note: 60, trouvees: 9 }, 0);
assert.equal(etats(neuf(garde, joue), 2).slice(0, 7), '1100000');

// Évolution : seulement d'après les essais enregistrés, à la même vitesse.
const rec = {}, b = { mode: 'tempo', mains: 'D', m0: 0, m1: 3, vitesse: 0.6, trouvees: 9 }, suite = (note, plus = {}) => evolution(enregistrer(rec, { ...b, ...plus, note }, 0), note);
assert.equal(suite(60), null, 'premier essai');
assert.deepEqual(suite(72), ['record', 12]);
assert.deepEqual(suite(50), ['moins', 22]);
assert.deepEqual(suite(51), ['mieux', 1]);
assert.deepEqual(suite(51), ['pareil', 0]);
assert.deepEqual(suite(72), ['mieux', 21], 'record égalé : la comparaison reste avec le dernier essai');
assert.equal(suite(40, { vitesse: 0.8 }), null, 'une autre vitesse est un premier essai');
const zero = { mains: 'G' };
assert.equal(suite(0, zero), null, 'premier essai à 0 %');
assert.deepEqual(suite(0, zero), ['pareil', 0]);
assert.deepEqual(suite(30, zero), ['record', 30]);
assert.deepEqual(suite(0, zero), ['moins', 30]);
delete rec[cleRecord(b)].essais;
assert.equal(suite(30), null, 'ancien profil sans dernier essai : aucune comparaison inventée');
console.log('parcours : déblocage, anciens profils et évolution vérifiés');
