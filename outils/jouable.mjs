import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, NOMS = ['do', 'do♯', 'ré', 'mi♭', 'mi', 'fa', 'fa♯', 'sol', 'sol♯', 'la', 'si♭', 'si'];
export const dire = (p) => `${NOMS[p % 12]}${Math.floor(p / 12) - 2}`;
const un = (x, b) => new RegExp(`<${b}>([^<]*)</${b}>`).exec(x)?.[1];

export function lire(xml) {
  const notes = [], tenues = new Map();
  let div = 1, debut = 0, tempo = Number(/<sound[^>]*tempo="([\d.]+)"/.exec(xml)?.[1] ?? un(xml, 'per-minute') ?? 90);
  for (const [, numero, corps] of xml.matchAll(/<measure[^>]*number="([^"]*)"[^>]*>([\s\S]*?)<\/measure>/g)) {
    let t = debut, prec = debut, fin = debut;
    div = Number(un(corps, 'divisions') ?? div);
    for (const [, type, x] of corps.matchAll(/<(note|backup|forward)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
      const d = Number(un(x, 'duration') ?? 0) / div;
      if (type === 'backup') { t -= d; continue; }
      if (type === 'forward') { t += d; continue; }
      const q = /<chord\s*\/>/.test(x) ? prec : t;
      if (!/<chord\s*\/>/.test(x)) { prec = t; t += d; }
      fin = Math.max(fin, t);
      if (/<rest/.test(x)) continue;
      const p = 12 * (Number(un(x, 'octave')) + 1) + DEMI[un(x, 'step')] + Number(un(x, 'alter') ?? 0), main = un(x, 'staff') === '2' ? 'G' : 'D', voix = un(x, 'voice') ?? '1', cle = `${main}${voix}${p}`;
      const doigt = Number(un(x, 'fingering')) || 0;
      if (/<tie type="stop"/.test(x) && tenues.has(cle)) { const n = tenues.get(cle); n.fin = q + d; if (!/<tie type="start"/.test(x)) tenues.delete(cle); continue; }
      const n = { p, main, voix, q, fin: q + d, mesure: numero, doigt };
      if (/<tie type="start"/.test(x)) tenues.set(cle, n);
      notes.push(n);
    }
    debut = fin;
  }
  return { notes: notes.sort((a, b) => a.q - b.q || a.p - b.p), tempo };
}

export function controler(xml, { ecart = 12, doigts = 5 } = {}) {
  const { notes, tempo } = lire(xml), e = 1e-6, fautes = [], vus = new Set();
  const faute = (genre, n, texte) => { const cle = `${genre}|${n.mesure}|${texte}`; if (!vus.has(cle)) { vus.add(cle); fautes.push({ genre, mesure: n.mesure, texte }); } };
  for (const q of new Set(notes.map((n) => n.q))) {
    const la = notes.filter((n) => n.q <= q + e && n.fin > q + e), neufs = la.filter((n) => Math.abs(n.q - q) < e);
    for (const n of neufs) for (const o of la) if (o !== n && o.p === n.p) faute(o.main === n.main ? 'même touche, même main' : 'même touche, deux mains', n, `${dire(n.p)} ${o.q < q - e ? 'tenu puis rejoué' : 'joué deux fois'}`);
    const D = la.filter((n) => n.main === 'D'), G = la.filter((n) => n.main === 'G');
    if (D.length && G.length) { const h = Math.max(...G.map((n) => n.p)), b = Math.min(...D.map((n) => n.p)); if (h > b) faute('mains croisées', neufs[0], `gauche ${dire(h)}, droite ${dire(b)}`); }
    for (const [nom, l] of [['droite', D], ['gauche', G]]) {
      if (!l.length || !neufs.some((n) => l.includes(n))) continue;
      const g = Math.min(...l.map((n) => n.p)), h = Math.max(...l.map((n) => n.p));
      if (h - g > ecart) faute('main trop large', neufs[0], `${nom} ${dire(g)} à ${dire(h)}, ${h - g} demi-tons`);
      if (new Set(l.map((n) => n.p)).size > doigts) faute('trop de notes', neufs[0], `${nom} ${l.length} notes`);
    }
  }
  for (const main of ['D', 'G']) {
    const temps = [...new Set(notes.filter((n) => n.main === main).map((n) => n.q))];
    for (let i = 1; i < temps.length; i++) {
      const a = notes.filter((n) => n.main === main && n.q === temps[i - 1]), b = notes.filter((n) => n.main === main && n.q === temps[i]);
      const saut = Math.min(Math.abs(b[0].p - a[0].p), Math.abs(b.at(-1).p - a.at(-1).p)), s = ((temps[i] - temps[i - 1]) * 60) / tempo;
      if (saut > 12 && s < 0.3) faute('saut trop rapide', b[0], `${main === 'D' ? 'droite' : 'gauche'} ${saut} demi-tons en ${s.toFixed(2)} s`);
    }
  }
  return fautes;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const D = path.resolve(process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '../public/morceaux'));
  const liste = fs.readdirSync(D).filter((f) => f.endsWith('.musicxml'));
  let total = 0;
  for (const f of liste) { const l = controler(fs.readFileSync(path.join(D, f), 'utf8')); total += l.length; if (l.length) console.log(`${f.replace('.musicxml', '')}\n${l.map((x) => `  mes. ${x.mesure} : ${x.genre}, ${x.texte}`).join('\n')}`); }
  console.log(`jouables : ${liste.length} morceaux, échecs : ${total}`);
  process.exitCode = total ? 1 : 0;
}
