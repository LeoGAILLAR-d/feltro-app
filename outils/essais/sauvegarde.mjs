// Une sauvegarde abîmée ou modifiée ne doit jamais empêcher l'appli de démarrer.
import assert from 'node:assert/strict';
import fs from 'node:fs';
globalThis.document = { querySelector: () => null };
const charger = (f) => import(`data:text/javascript,${encodeURIComponent(fs.readFileSync(new URL(`../../public/js/${f}`, import.meta.url), 'utf8'))}`);
const { assainir } = await charger('stockage.js'), { parMorceau, serie, record } = await charger('journal.js');
const modele = { profil: null, volume: 80, source: 'midi', noms: true };
for (const x of [null, 3, [], 'a', {}, { morceaux: null, journal: null, prefs: null, licence: 3 }]) {
  const d = assainir(x, modele);
  assert.deepEqual([d.morceaux, d.journal, d.prefs, d.licence], [{}, {}, {}, undefined]);
}
const d = assainir({
  morceaux: { a: 'x', b: { recital: 1 } }, journal: { '2026-12-29': { s: 100 }, '2026-12-28': 4, '2026-12-27': { s: 'z', m: {} }, '2026-12-26': { s: 70, m: { b: 70, c: null }, n: 3 } },
  licence: { genre: 'achat' }, compte: { jeton: 'j', email: 'a@b.fr' }, essai: { e: 1 }, prefs: { volume: 'fort', noms: false, source: 'orgue', profil: 'jouer', mains: 'D', petit: true },
}, modele);
assert.deepEqual(d.morceaux, { b: { recital: 1 } });
assert.deepEqual(d.journal, { '2026-12-29': { s: 100, m: {} }, '2026-12-26': { s: 70, m: { b: 70 }, n: 3 } });
assert.deepEqual(d.prefs, { noms: false, profil: 'jouer', mains: 'D', petit: true });
assert.ok(!d.licence && d.compte.jeton === 'j' && d.essai.e === 1);
parMorceau(d.journal); serie(d.journal); record(d.journal);
console.log('sauvegarde : tout passe');
