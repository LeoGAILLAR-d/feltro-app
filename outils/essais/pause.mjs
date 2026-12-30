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
// Écoute et « attends-moi » : la reprise se fait au même endroit, sans perdre ni répéter une note.
for (const mode of ['ecoute', 'attente']) {
  const e = new Moteur(son), sorties = [];
  Object.assign(e.r, { mode, mains: mode === 'ecoute' ? 'DG' : 'G', m0: 0, m1: 7, vitesse: 1, metronome: false, accompagnement: true });
  e.charger({ ...piece, notes: [...notes, { q: 28, fin: 29, p: 40, main: 'G', mesure: 7 }].sort((a, b) => a.q - b.q) });
  son.jouer = (p, v, t) => sorties.push(t);
  await e.demarrer();
  const avancer = (ms) => { for (let k = 0; k < ms; k += 5) { ici += 5; e.battre(); } };
  avancer(4300);
  const place = e.position(), avant = sorties.length;
  e.suspendre();
  ici += 60000;
  assert.equal(e.position(), place, `${mode} : figé pendant la pause`);
  e.reprendreJeu();
  assert.ok(Math.abs(e.position() - place) < 0.55, `${mode} : même endroit`);
  avancer(4000);
  const pas = sorties.slice(1).map((t, i) => t - sorties[i]).filter((d) => d > 0.01);
  assert.ok(sorties.length > avant + 6 && pas.every((d) => Math.abs(d - 0.5) < 0.01 || d > 59), `${mode} : les notes restent en rythme`);
}
console.log('Pause et reprise : tout passe');
