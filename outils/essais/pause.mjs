// Récital coupé au milieu d'une mesure puis repris : une prise juste garde sa note. Touches au hasard : rythme non fiable.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = (f) => fs.readFileSync(new URL(`../../public/js/${f}`, import.meta.url), 'utf8'), adresse = (code) => `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`;
const { Moteur } = await import(adresse(source('moteur.js').replace('./suivi.js', adresse(source('suivi.js'))))), { jugerRecital } = await import(adresse(source('jugement.js'))), { Temps } = await import(adresse(source('temps.js')));

let ici = 1000;
performance.now = () => ici;
globalThis.setInterval = () => 0;
const son = { get maintenant() { return ici / 1000; }, entendu: (t) => t / 1000, pret: async () => {}, silence() {}, jouer() {}, clic() {} };
const mesures = Array.from({ length: 8 }, (_, k) => ({ q0: k * 4, q1: k * 4 + 4, chiffrage: { n: 4, d: 4 }, tolerees: new Set() }));
const notes = Array.from({ length: 32 }, (_, q) => ({ q, fin: q + 1, p: 60 + (q * 5) % 12, main: 'D', mesure: q >> 2 }));
const piece = { notes, mesures, temps: new Temps([{ q: 0, bpm: 120 }]) };

const m = new Moteur(son);
Object.assign(m.r, { mode: 'tempo', mains: 'DG', m0: 0, m1: 7, vitesse: 1, metronome: true });
m.charger(piece);
let fin = null, prise = [];
m.addEventListener('fin', ({ detail }) => { fin = detail; });
await m.demarrer();
const jouerJusqua = (arret) => { // joue chaque note à l'heure, jusqu'à la position donnée
  while (!fin && m.position() < arret) {
    ici += 5;
    m.battre();
    const a = m.attendues.find((x) => !x.etat && Math.abs(x.t - ici / 1000) < 0.003);
    if (a && !m.tropTot(ici)) { prise.push({ p: a.note.p, t: ici }); m.jouer(a.note.p, ici); }
  }
};
jouerJusqua(13.5);
m.suspendre();
assert.equal(m.decompte, 0);
const fige = m.position();
ici += 60000;
assert.equal(m.position(), fige, 'la partition attend');
assert.ok(m.tropTot(ici), 'une note jouée pendant la pause ne compte pas');
const { debut, decalage } = m.reprendreJeu();
assert.equal(m.decompte, 4, 'décompte à la reprise');
prise = prise.filter((n) => n.t < debut - 100).map((n) => ({ ...n, t: n.t + decalage }));
assert.equal(prise.length, 12, 'la mesure entamée est rejouée');
jouerJusqua(99);
assert.equal(fin.note, 100);
assert.equal(prise.length, 32);
const j = jugerRecital(piece, prise);
assert.equal(j.note, 100, 'la pause ne coûte rien');
assert.ok(j.fiable && !j.arrets.length);
assert.equal(j.entendues.length, j.jugees.length);
const abandon = jugerRecital(piece, prise.slice(0, 12)), finie = Math.max(...abandon.entendues.map((x) => x.note.mesure));
assert.ok(finie < piece.mesures.length - 1 && abandon.entendues.every((x) => x.etat === 'juste'), 'récital abandonné : pas de conseil sur les mesures jamais jouées');

const hasard = [];
for (let t = 0; t < 16000; t += 80) for (let p = 48; p < 85; p++) hasard.push({ p, t });
const h = jugerRecital(piece, hasard);
assert.equal(h.note, 0);
assert.equal(h.fiable, false);
console.log('Pause et reprise : tout passe');
