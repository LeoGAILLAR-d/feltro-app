import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import creer from '../node_modules/verovio/dist/verovio-module.mjs';
import { VerovioToolkit } from '../node_modules/verovio/dist/verovio.mjs';

const P = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const { empreindre } = await import(`data:text/javascript,${encodeURIComponent(fs.readFileSync(path.join(P, 'js', 'couverture.js'), 'utf8'))}`);
const { graverIncipit } = await import(`data:text/javascript,${encodeURIComponent(fs.readFileSync(path.join(P, 'js', 'incipit.js'), 'utf8'))}`);
const tk = new VerovioToolkit(await creer()), glyphes = {}, portees = {};
const fichier = path.join(P, 'morceaux', 'index.json');
const liste = JSON.parse(fs.readFileSync(fichier, 'utf8'));
for (const m of liste) {
  tk.resetOptions();
  tk.setOptions({ inputFrom: 'musicxml', xmlIdSeed: 1 });
  tk.loadData(fs.readFileSync(path.join(P, 'morceaux', m.fichier), 'utf8'));
  const portee = new Map();
  let n = '1';
  const mei = tk.getMEI();
  for (const [, balise, attributs] of mei.matchAll(/<(staff|note)\b([^>]*)/g)) {
    if (balise === 'staff') n = /\bn="(\d+)"/.exec(attributs)?.[1] ?? n;
    else portee.set(/xml:id="([^"]+)"/.exec(attributs)?.[1], n);
  }
  const notes = [], ouvertes = new Map();
  let mesures = 0;
  const temps = tk.renderToTimemap({ includeMeasures: true });
  for (const e of temps) {
    if (e.measureOn) mesures++;
    for (const id of e.off ?? []) if (ouvertes.has(id)) ouvertes.get(id).fin = e.qstamp;
    for (const id of e.on ?? []) {
      const x = { p: tk.getMIDIValuesForElement(id).pitch, q: e.qstamp, fin: e.qstamp + 0.25, main: portee.get(id) === '2' ? 'G' : 'D' };
      ouvertes.set(id, x);
      notes.push(x);
    }
  }
  Object.assign(m, { mesures, notes: notes.length, dessin: empreindre(notes), duree: Math.round(temps.at(-1).tstamp / 1000) });
  const { glyphes: siens, ...portee1 } = graverIncipit(tk, mei, 1);
  Object.assign(glyphes, siens);
  portees[m.fichier] = portee1;
  console.log(m.titre.padEnd(34), mesures, 'mesures', notes.length, 'notes', m.dessin.length, 'signes');
}
fs.writeFileSync(fichier, `[\n${liste.map((m) => `  ${JSON.stringify(m)}`).join(',\n')}\n]\n`);
fs.writeFileSync(path.join(P, 'morceaux', 'portees.json'), `${JSON.stringify({ glyphes, portees })}\n`);
