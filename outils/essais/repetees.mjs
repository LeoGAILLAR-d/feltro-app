// Une touche qui rebondit, ou un bruit de mécanique entendu au micro, ne valide jamais la note répétée suivante.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = (f) => fs.readFileSync(new URL(`../../public/js/${f}`, import.meta.url), 'utf8'), adresse = (code) => `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`;
const { Moteur } = await import(adresse(source('moteur.js').replace('./suivi.js', adresse(source('suivi.js'))))), { Temps } = await import(adresse(source('temps.js')));
let ici = 1000;
performance.now = () => ici;
globalThis.setInterval = () => 0;
const son = { get maintenant() { return ici / 1000; }, entendu: (t) => t / 1000, pret: async () => {}, silence() {}, jouer() {}, clic() {} };

async function partie(mode, pas, ecart, rebond) {
  const notes = Array.from({ length: 8 }, (_, k) => ({ q: k * pas, fin: (k + 1) * pas, p: 65, main: 'D', mesure: 0 }));
  const m = new Moteur(son);
  Object.assign(m.r, { mode, mains: 'D', m0: 0, m1: 0, vitesse: 1, metronome: false });
  m.charger({ notes, mesures: [{ q0: 0, q1: 8 * pas, chiffrage: { n: 4, d: 4 }, tolerees: new Set() }], temps: new Temps([{ q: 0, bpm: 76 }]) });
  await m.demarrer();
  if (mode === 'tempo') ici = m.debut * 1000;
  const vues = [], valides = () => (mode === 'live' ? m.i + 1 : m.attendues.filter((a) => a.etat).length);
  for (let k = 0; k < 4; k++) {
    const t = ici;
    m.jouer(65, ici);
    if (rebond) { ici += rebond; m.jouer(65, ici); }
    vues.push(valides());
    m.relacher(65);
    ici = t + ecart;
  }
  m.arreter();
  return vues;
}
for (const mode of ['attente', 'tempo', 'live']) for (const rebond of [0, 8, 100, 190]) assert.deepEqual(await partie(mode, 1, 60000 / 76, rebond), [1, 2, 3, 4], `${mode}, rebond à ${rebond} ms : un appui par note`);
// Notes répétées écrites très vite (doubles croches) : chaque vrai appui compte.
for (const mode of ['attente', 'tempo', 'live']) assert.deepEqual(await partie(mode, 0.25, 15000 / 76, 0), [1, 2, 3, 4], `${mode} : répétition rapide`);
console.log('notes répétées : un appui par note, rebonds ignorés');
