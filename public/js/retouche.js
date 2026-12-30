import { t as traduire, langue } from './langue.js';

const PAS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const DEMI = [0, 2, 4, 5, 7, 9, 11];
export const TYPES = { whole: 4, half: 2, quarter: 1, eighth: 0.5, '16th': 0.25, '32nd': 0.125, '64th': 0.0625, '128th': 0.03125 };
const ORDRE = ['grace', 'cue', 'chord', 'pitch', 'unpitched', 'rest', 'duration', 'tie', 'instrument', 'footnote', 'level', 'voice', 'type', 'dot', 'accidental', 'time-modification', 'stem', 'notehead', 'notehead-text', 'staff', 'beam', 'notations', 'lyric', 'play', 'listen'];
const ORDRE_ATTR = ['footnote', 'level', 'divisions', 'key', 'time', 'staves', 'part-symbol', 'instruments', 'clef', 'staff-details', 'transpose', 'directive', 'measure-style'];
const SIGNES = { '-2': 'flat-flat', '-1': 'flat', 0: 'natural', 1: 'sharp', 2: 'double-sharp' };
const DATES = ['note', 'direction', 'attributes', 'harmony', 'figured-bass', 'sound', 'grouping', 'link', 'bookmark'];

const enfants = (el, nom) => [...el.children].filter((c) => !nom || c.localName === nom);
const un = (el, nom) => el && enfants(el, nom)[0];
const txt = (el, nom) => un(el, nom)?.textContent.trim();
const nb = (el, nom) => Number(txt(el, nom) ?? 0);
const rond = (x) => Math.round(x * 1e6) / 1e6;
const pgcd = (a, b) => (b ? pgcd(b, a % b) : a);
function creer(doc, nom, texte, attributs) {
  const e = doc.createElement(nom);
  if (texte !== undefined && texte !== null) e.textContent = texte;
  for (const [k, v] of Object.entries(attributs || {})) e.setAttribute(k, v);
  return e;
}
function ranger(parent, el, ordre) {
  const rang = ordre.indexOf(el.localName);
  parent.insertBefore(el, enfants(parent).find((c) => ordre.indexOf(c.localName) > rang) || null);
  return el;
}
const retirer = (el, ...noms) => { for (const c of enfants(el)) if (noms.includes(c.localName)) c.remove(); };
function fixer(note, nom, texte) {
  let e = un(note, nom);
  if (!e) e = ranger(note, creer(note.ownerDocument, nom), ORDRE);
  if (texte !== undefined) e.textContent = texte;
  return e;
}

const estSilence = (n) => !!un(n, 'rest');
const estPetite = (n) => !!un(n, 'grace');
const estAccord = (n) => !!un(n, 'chord');
const voixDe = (n) => txt(n, 'voice') || '1';
const porteeDe = (n) => Number(txt(n, 'staff') || 1);
const liee = (n, type) => enfants(n, 'tie').some((e) => e.getAttribute('type') === type) || enfants(n, 'notations').some((x) => enfants(x, 'tied').some((e) => e.getAttribute('type') === type));
export function hauteurDe(n) {
  const p = un(n, 'pitch');
  if (!p) return null;
  const step = txt(p, 'step'), octave = nb(p, 'octave'), alter = nb(p, 'alter');
  return { step, octave, alter, midi: 12 * (octave + 1) + DEMI[PAS.indexOf(step)] + Math.round(alter), degre: octave * 7 + PAS.indexOf(step) };
}
export function altArmure(step, quintes) {
  const ordre = quintes > 0 ? 'FCGDAEB' : 'BEADGCF';
  const n = Math.abs(quintes), i = ordre.indexOf(step);
  return (Math.floor(n / 7) + (i < n % 7 ? 1 : 0)) * Math.sign(quintes);
}

export function lireXml(texte) {
  const doc = new DOMParser().parseFromString(texte.replace(/^\uFEFF/, ''), 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('Ce fichier est incomplet. Exporte-le ou télécharge-le de nouveau.');
  if (doc.documentElement.localName !== 'score-partwise') throw new Error('Ce format de partition ne se retouche pas ici.');
  return doc;
}
export function ecrireXml(doc, original) {
  const tete = /^[\s\S]*?(?=<score-partwise[\s>])/.exec(original)?.[0].replace(/^\uFEFF/, '').replace(/(encoding=["'])[\w-]+(["'])/, '$1UTF-8$2') ?? '';
  return `${tete}${new XMLSerializer().serializeToString(doc.documentElement)}\n`;
}

const parties = (doc) => enfants(doc.documentElement, 'part');
const mesuresDe = (part) => enfants(part, 'measure');

export function contexte(doc) {
  return parties(doc).map((part) => {
    let div = 1, portees = 1, time = null, quintes = 0;
    const clefs = {};
    return mesuresDe(part).map((el) => {
      const debut = { quintes, clefs: { ...clefs } };
      let touche = null;
      for (const a of enfants(el, 'attributes')) {
        if (un(a, 'divisions')) div = nb(a, 'divisions') || div;
        if (un(a, 'staves')) portees = nb(a, 'staves') || 1;
        const k = un(a, 'key');
        if (k) { quintes = nb(k, 'fifths'); touche = k; }
        const s = un(a, 'time');
        if (s) {
          const n = enfants(s, 'beats').reduce((x, b) => x + b.textContent.split('+').reduce((y, z) => y + Number(z), 0), 0);
          time = n && nb(s, 'beat-type') ? { n, d: nb(s, 'beat-type') } : null;
        }
        for (const c of enfants(a, 'clef')) clefs[c.getAttribute('number') || '1'] = { signe: txt(c, 'sign'), ligne: txt(c, 'line') };
      }
      return { el, div, portees, time, quintes, change: !!touche, avant: debut.quintes, clefs: { ...clefs } };
    });
  });
}

export function chronologie(mesure) {
  let curseur = 0, dernier = 0, fin = 0;
  const items = [];
  for (const el of enfants(mesure)) {
    const nom = el.localName;
    if (nom === 'backup') curseur -= nb(el, 'duration');
    else if (nom === 'forward') { curseur += nb(el, 'duration'); fin = Math.max(fin, curseur); }
    else if (DATES.includes(nom)) {
      const note = nom === 'note';
      const d = note && !estPetite(el) ? nb(el, 'duration') : 0;
      const on = note && estAccord(el) ? dernier : curseur;
      items.push({ el, on, d });
      if (note && !estAccord(el)) { dernier = curseur; curseur += d; fin = Math.max(fin, curseur); }
    }
  }
  return { items, fin };
}

function longueur(ctx, k) {
  let actuelle = 0, nominale = 0;
  for (const p of ctx) {
    const m = p[k];
    if (!m) continue;
    actuelle = Math.max(actuelle, chronologie(m.el).fin / m.div);
    if (m.time) nominale = Math.max(nominale, (m.time.n * 4) / m.time.d);
  }
  const incomplete = ctx[0][k]?.el.getAttribute('implicit') === 'yes';
  return incomplete && actuelle ? actuelle : Math.max(actuelle, nominale);
}

export const notesDe = (mesure) => enfants(mesure, 'note');
export const noteEn = (doc, ref) => notesDe(mesuresDe(parties(doc)[ref.p])[ref.k])[ref.i];
export function refDe(doc, note) {
  const mesure = note.parentNode, part = mesure.parentNode;
  return { p: parties(doc).indexOf(part), k: mesuresDe(part).indexOf(mesure), i: notesDe(mesure).indexOf(note) };
}
function groupeDe(note) {
  const notes = notesDe(note.parentNode);
  let a = notes.indexOf(note);
  while (a > 0 && estAccord(notes[a])) a--;
  let b = a;
  while (notes[b + 1] && estAccord(notes[b + 1])) b++;
  return notes.slice(a, b + 1);
}

export function mains(ctx) {
  const toutes = ctx.flatMap((m, p) => Array.from({ length: Math.max(1, ...m.map((x) => x.portees)) }, (_, s) => ({ p, s: s + 1 })));
  if (toutes.length <= 2) return toutes;
  const piano = toutes.filter((v) => toutes.filter((w) => w.p === v.p).length === 2).slice(0, 2);
  return piano.length === 2 ? piano : toutes.slice(-2);
}

export function ordre(doc, p, portee) {
  return mesuresDe(parties(doc)[p]).flatMap((m, k) => chronologie(m).items
    .filter((x) => x.el.localName === 'note' && porteeDe(x.el) === portee && x.el.getAttribute('print-object') !== 'no')
    .sort((a, b) => a.on - b.on || (estPetite(b.el) - estPetite(a.el)) || voixDe(a.el).localeCompare(voixDe(b.el)) || (hauteurDe(a.el)?.midi ?? 0) - (hauteurDe(b.el)?.midi ?? 0))
    .map((x) => ({ p, k, i: notesDe(m).indexOf(x.el) })));
}

export function verrou(note) {
  if (un(note, 'cue')) return 'Petite note de repère : elle reste telle quelle.';
  if (un(note, 'unpitched')) return 'Note de percussion : elle reste telle quelle.';
  return null;
}
const verrouDuree = (note) => verrou(note)
  || (estPetite(note) ? "Note d'agrément : la hauteur se change, la durée non." : null)
  || (un(note, 'time-modification') ? 'Triolet ou groupe irrégulier : la hauteur se change, la durée et la main non.' : null);
export { verrouDuree };

export function etatNote(doc, ref) {
  const note = noteEn(doc, ref);
  if (!note) return null;
  const ctx = contexte(doc), m = ctx[ref.p][ref.k], deux = mains(ctx);
  const type = txt(note, 'type') || (estSilence(note) ? Object.keys(TYPES).find((x) => TYPES[x] === nb(note, 'duration') / m.div) || (un(note, 'rest').getAttribute('measure') === 'yes' ? 'measure' : '') : '');
  const rang = deux.findIndex((v) => v.p === ref.p && v.s === porteeDe(note));
  return {
    silence: estSilence(note), h: hauteurDe(note), type, point: !!un(note, 'dot'), portee: porteeDe(note), voix: voixDe(note),
    main: deux.length === 2 && rang >= 0 ? 'DG'[rang] : null, lie: liee(note, 'start'), petite: estPetite(note),
    accord: groupeDe(note).length > 1, verrou: verrou(note), verrouDuree: verrouDuree(note), doigt: note.getElementsByTagName('fingering')[0]?.textContent.trim() || '', numero: m.el.getAttribute('number'),
  };
}

function affiner(part) {
  const divs = [...part.getElementsByTagName('divisions')].map((d) => Number(d.textContent));
  const f = divs.reduce((x, d) => { const besoin = 8 / pgcd(d, 8); return (x * besoin) / pgcd(x, besoin); }, 1);
  if (f === 1) return 1;
  for (const nom of ['divisions', 'duration', 'offset']) for (const e of part.getElementsByTagName(nom)) e.textContent = Number(e.textContent) * f;
  return f;
}

export function decouper(pos, len, div, compose) {
  const sortie = [];
  const candidats = Object.entries(TYPES).map(([type, q]) => ({ type, point: false, dur: q * div, pas: q * div }));
  if (compose) for (const [type, q] of [['half', 2], ['quarter', 1], ['eighth', 0.5]]) candidats.push({ type, point: true, dur: q * 1.5 * div, pas: q * 1.5 * div });
  candidats.sort((a, b) => b.dur - a.dur);
  while (len > 1e-6) {
    const c = candidats.find((x) => Number.isInteger(rond(x.dur)) && x.dur <= len + 1e-6 && Math.abs(pos / x.pas - Math.round(pos / x.pas)) < 1e-6);
    if (!c) throw new Error('Le rythme autour de cette note est trop particulier pour être recoupé.');
    sortie.push({ type: c.type, point: c.point, dur: rond(c.dur) });
    pos += c.dur;
    len -= c.dur;
  }
  return sortie;
}
const composee = (time) => !!time && time.d >= 8 && time.n % 3 === 0 && time.n > 3;

function forme(note, { type, point, dur }) {
  fixer(note, 'duration', dur);
  un(note, 'rest')?.removeAttribute('measure');
  retirer(note, 'dot');
  if (type) { fixer(note, 'type', type); if (point) ranger(note, creer(note.ownerDocument, 'dot'), ORDRE); }
  else retirer(note, 'type');
}
function silence(modele, f) {
  const doc = modele.ownerDocument, n = creer(doc, 'note');
  if (modele.getAttribute('print-object') === 'no') n.setAttribute('print-object', 'no');
  n.append(creer(doc, 'rest'), creer(doc, 'duration', 0), creer(doc, 'voice', voixDe(modele)), creer(doc, 'staff', porteeDe(modele)));
  forme(n, f);
  return n;
}
const apres = (ref, el) => ref.parentNode.insertBefore(el, ref.nextSibling);

function recaler(mesure, dates) {
  const doc = mesure.ownerDocument;
  const liste = enfants(mesure).filter((e) => DATES.includes(e.localName));
  const actuelles = new Map(chronologie(mesure).items.map((x) => [x.el, x.on]));
  if (liste.every((e) => !dates.has(e) || (actuelles.has(e) && Math.abs(actuelles.get(e) - dates.get(e)) < 1e-6))) return;
  const cibles = liste.map((e) => dates.get(e) ?? actuelles.get(e));
  retirer(mesure, 'backup', 'forward');
  let curseur = 0;
  liste.forEach((el, i) => {
    const note = el.localName === 'note';
    if (note && estAccord(el)) return;
    const on = cibles[i];
    if (Math.abs(on - curseur) > 1e-6) {
      const e = creer(doc, on < curseur ? 'backup' : 'forward');
      e.append(creer(doc, 'duration', rond(Math.abs(on - curseur))));
      if (on > curseur && note) e.append(creer(doc, 'voice', voixDe(el)), creer(doc, 'staff', porteeDe(el)));
      mesure.insertBefore(e, el);
      curseur = on;
    }
    if (note && !estPetite(el)) curseur += nb(el, 'duration');
  });
}
const dater = (mesure) => new Map(chronologie(mesure).items.map((x) => [x.el, x.on]));

function voix(mesure, v) {
  const groupes = [];
  for (const x of chronologie(mesure).items) {
    if (x.el.localName !== 'note' || voixDe(x.el) !== v || estPetite(x.el)) continue;
    if (estAccord(x.el) && groupes.length) groupes.at(-1).notes.push(x.el);
    else groupes.push({ on: x.on, d: x.d, notes: [x.el] });
  }
  return groupes.sort((a, b) => a.on - b.on);
}

function ligaturer(m, v, a, b) {
  const groupes = voix(m.el, v);
  const porte = (g) => g.notes.map((n) => enfants(n, 'beam')).find((l) => l.length) || [];
  let ouvert = -1, derniere = -1;
  const anciens = [];
  const clore = (i) => { if (ouvert >= 0) anciens.push([groupes[ouvert].on, groupes[i].on + groupes[i].d]); ouvert = -1; };
  groupes.forEach((g, i) => {
    const marque = porte(g).find((e) => (e.getAttribute('number') || '1') === '1')?.textContent;
    // Une note supprimée au milieu ne referme pas le groupe : sa suite doit être ligaturée de nouveau.
    if (marque !== 'begin' && marque !== 'continue' && marque !== 'end') return;
    if (marque === 'begin') clore(derniere);
    derniere = i;
    if (ouvert < 0) ouvert = i;
    if (marque === 'end') clore(i);
  });
  clore(derniere);
  const temps = (composee(m.time) ? 1.5 : 1) * m.div;
  a = Math.floor(a / temps + 1e-6) * temps;
  b = Math.ceil(b / temps - 1e-6) * temps;
  for (const [x, y] of anciens) if (x < b && y > a) { a = Math.min(a, x); b = Math.max(b, y); }
  const zone = groupes.filter((g) => g.on >= a - 1e-6 && g.on < b - 1e-6 && !g.notes.some((n) => un(n, 'time-modification')));
  const niveaux = (g) => (estSilence(g.notes[0]) ? 0 : Math.max(0, Math.round(Math.log2(0.5 / (TYPES[txt(g.notes[0], 'type')] ?? 1))) + 1));
  const lots = [];
  for (const g of zone) {
    for (const n of g.notes) retirer(n, 'beam');
    if (!niveaux(g)) continue;
    const lot = lots.at(-1), avant = lot?.at(-1);
    if (avant && Math.abs(avant.on + avant.d - g.on) < 1e-6 && Math.floor(avant.on / temps + 1e-6) === Math.floor(g.on / temps + 1e-6)) lot.push(g);
    else lots.push([g]);
  }
  for (const lot of lots) {
    if (lot.length < 2) continue;
    lot.forEach((g, i) => {
      for (let n = 1; n <= niveaux(g); n++) {
        const g0 = i > 0 && niveaux(lot[i - 1]) >= n, g1 = i < lot.length - 1 && niveaux(lot[i + 1]) >= n;
        const mot = g0 && g1 ? 'continue' : g1 ? 'begin' : g0 ? 'end' : i ? 'backward hook' : 'forward hook';
        const e = creer(m.el.ownerDocument, 'beam', mot, { number: n });
        ranger(g.notes[0], e, ORDRE);
      }
      for (const x of g.notes) retirer(x, 'stem');
    });
  }
}

function ecrireHauteur(note, h) {
  const doc = note.ownerDocument, p = creer(doc, 'pitch');
  p.append(creer(doc, 'step', h.step));
  if (h.alter) p.append(creer(doc, 'alter', h.alter));
  p.append(creer(doc, 'octave', h.octave));
  un(note, 'pitch')?.remove();
  retirer(note, 'rest');
  ranger(note, p, ORDRE);
}
const touches = (m, portee) => chronologie(m.el).items.filter((x) => x.el.localName === 'note' && porteeDe(x.el) === portee && un(x.el, 'pitch'))
  .sort((a, b) => a.on - b.on || estPetite(b.el) - estPetite(a.el));
function alterationCourante(m, portee, step, octave, on, sauf) {
  let a = altArmure(step, m.quintes);
  for (const x of touches(m, portee)) {
    const h = hauteurDe(x.el);
    if (x.el !== sauf && x.on <= on && h.step === step && h.octave === octave && !liee(x.el, 'stop')) a = h.alter;
  }
  return a;
}
function alterations(m, portee, cles) {
  const etat = new Map();
  for (const { el } of touches(m, portee)) {
    const h = hauteurDe(el), cle = h.step + h.octave;
    if (!cles.has(cle)) continue;
    const ancien = un(el, 'accidental');
    if (liee(el, 'stop')) { ancien?.remove(); continue; }
    if (h.alter !== (etat.get(cle) ?? altArmure(h.step, m.quintes))) {
      if (SIGNES[h.alter] && ancien?.textContent !== SIGNES[h.alter]) { ancien?.remove(); fixer(el, 'accidental', SIGNES[h.alter]); }
      etat.set(cle, h.alter);
    } else if (ancien && !ancien.getAttribute('cautionary') && !ancien.getAttribute('parentheses') && !ancien.getAttribute('editorial')) ancien.remove();
  }
}

function absolues(doc, p, k0, k1) {
  const ctx = contexte(doc), mesures = ctx[p], sortie = [];
  let base = 0;
  for (let k = 0; k < mesures.length && k <= k1; k++) {
    const L = longueur(ctx, k);
    if (k >= k0) for (const x of chronologie(mesures[k].el).items) if (x.el.localName === 'note' && !estPetite(x.el)) sortie.push({ el: x.el, k, on: rond(base + x.on / mesures[k].div), fin: rond(base + (x.on + x.d) / mesures[k].div) });
    base += L;
  }
  return sortie;
}
function liens(doc, p, k0, k1) {
  const notes = absolues(doc, p, Math.max(0, k0), k1).filter((x) => un(x.el, 'pitch'));
  const departs = new Map(), arrivees = new Map();
  for (const a of notes) {
    if (!liee(a.el, 'start')) continue;
    const h = hauteurDe(a.el).midi;
    const l = notes.filter((b) => b.el !== a.el && liee(b.el, 'stop') && hauteurDe(b.el).midi === h && Math.abs(b.on - a.fin) < 1e-4 && !arrivees.has(b.el));
    const b = l.find((x) => voixDe(x.el) === voixDe(a.el)) || l[0];
    if (b) { departs.set(a.el, b.el); arrivees.set(b.el, a.el); }
  }
  return { notes, departs, arrivees };
}
function delier(note, type) {
  for (const e of enfants(note, 'tie')) if (e.getAttribute('type') === type) e.remove();
  for (const x of enfants(note, 'notations')) {
    for (const e of enfants(x, 'tied')) if (e.getAttribute('type') === type) e.remove();
    if (!x.children.length) x.remove();
  }
}
function lier(note, type) {
  const doc = note.ownerDocument;
  ranger(note, creer(doc, 'tie', null, { type }), ORDRE);
  let x = un(note, 'notations');
  if (!x) x = ranger(note, creer(doc, 'notations'), ORDRE);
  x.insertBefore(creer(doc, 'tied', null, { type }), x.firstChild);
}
function orphelines(doc, p, k) {
  const { notes, departs, arrivees } = liens(doc, p, k - 2, k + 2);
  const sortie = [];
  for (const { el, k: j } of notes) {
    if (Math.abs(j - k) > 1) continue;
    if (liee(el, 'start') && !departs.has(el)) sortie.push([el, 'start']);
    if (liee(el, 'stop') && !arrivees.has(el)) sortie.push([el, 'stop']);
  }
  return sortie;
}
function chaine(doc, ref) {
  const note = noteEn(doc, ref), { departs, arrivees } = liens(doc, ref.p, ref.k - 6, ref.k + 6);
  let a = note;
  const vus = new Set();
  while (arrivees.has(a) && !vus.has(a)) { vus.add(a); a = arrivees.get(a); }
  const sortie = [a];
  while (departs.has(a) && !sortie.includes(departs.get(a))) sortie.push(a = departs.get(a));
  return sortie;
}

function oterArcs(note) {
  const part = note.parentNode?.parentNode;
  if (!part) return;
  const toutes = [...part.getElementsByTagName('note')], i = toutes.indexOf(note);
  for (const nom of ['slur', 'glissando', 'slide']) for (const e of [...note.getElementsByTagName(nom)]) {
    const type = e.getAttribute('type'), no = e.getAttribute('number') || '1', sens = type === 'start' ? 1 : type === 'stop' ? -1 : 0;
    for (let j = i + sens; sens && toutes[j]; j += sens) {
      const autre = [...toutes[j].getElementsByTagName(nom)].find((x) => (x.getAttribute('number') || '1') === no);
      if (!autre) continue;
      if (autre.getAttribute('type') !== type) { const parent = autre.parentNode; autre.remove(); if (!parent.children.length) parent.remove(); }
      break;
    }
    e.remove();
  }
}
function enSilence(note) {
  oterArcs(note);
  retirer(note, 'pitch', 'unpitched', 'tie', 'accidental', 'stem', 'notehead', 'notehead-text', 'beam', 'lyric', 'play', 'chord');
  for (const x of enfants(note, 'notations')) {
    for (const c of enfants(x)) if (!['tuplet', 'fermata'].includes(c.localName)) c.remove();
    if (!x.children.length) x.remove();
  }
  if (!un(note, 'rest')) ranger(note, creer(note.ownerDocument, 'rest'), ORDRE);
}
function oterDeLAccord(note) {
  const groupe = groupeDe(note);
  if (groupe[0] === note && groupe[1]) {
    retirer(groupe[1], 'chord', 'beam');
    for (const b of enfants(note, 'beam')) ranger(groupe[1], b, ORDRE);
  }
  oterArcs(note);
  note.remove();
}

function changerDuree(doc, ref, type, point) {
  let note = noteEn(doc, ref);
  const refus = verrouDuree(note);
  if (refus) throw new Error(refus);
  affiner(parties(doc)[ref.p]);
  note = noteEn(doc, ref);
  const ctx = contexte(doc), m = ctx[ref.p][ref.k], L = Math.round(longueur(ctx, ref.k) * m.div);
  const groupe = groupeDe(note), tete = groupe[0], dates = dater(m.el);
  const on = dates.get(tete), ancienne = nb(tete, 'duration'), neuve = rond(TYPES[type] * (point ? 1.5 : 1) * m.div);
  const f = { type, point, dur: neuve };
  if (neuve === ancienne && txt(tete, 'type') === type && !!un(tete, 'dot') === point) return note;
  if (on + neuve > L + 1e-6) throw new Error('La note dépasserait la fin de la mesure.');
  const v = voixDe(tete), fin = on + neuve;
  if (neuve < ancienne) {
    let dernier = groupe.at(-1), q = fin;
    for (const s of decouper(fin, ancienne - neuve, m.div, composee(m.time))) {
      const n = silence(tete, s);
      apres(dernier, n);
      dates.set(n, q);
      q += s.dur;
      dernier = n;
    }
  } else {
    if (chronologie(m.el).items.some((x) => x.el.localName === 'note' && estPetite(x.el) && voixDe(x.el) === v && x.on > on && x.on < fin)) throw new Error("Une note d'agrément se trouve juste après : la durée ne s'allonge pas.");
    for (const g of voix(m.el, v)) {
      if (g.notes[0] === tete || g.on + g.d <= on + 1e-6 || g.on >= fin - 1e-6) continue;
      if (g.on < on - 1e-6) continue;
      if (g.notes.some((n) => un(n, 'time-modification') || un(n, 'cue'))) throw new Error('Un triolet suit cette note : la durée ne peut pas le recouvrir.');
      const reste = g.on + g.d - fin;
      if (reste > 1e-6) {
        let q = fin;
        for (const s of decouper(fin, reste, m.div, composee(m.time))) {
          const n = silence(g.notes[0], s);
          g.notes[0].parentNode.insertBefore(n, g.notes[0]);
          dates.set(n, q);
          q += s.dur;
        }
      }
      for (const n of g.notes) { oterArcs(n); n.remove(); }
    }
  }
  for (const n of groupe) forme(n, f);
  recaler(m.el, dates);
  ligaturer(m, v, on, on + Math.max(neuve, ancienne));
  return note;
}

function changerHauteur(doc, ref, calcul) {
  const note = noteEn(doc, ref);
  const refus = verrou(note) || (estSilence(note) ? 'Un silence n’a pas de hauteur.' : null);
  if (refus) throw new Error(refus);
  const ctx = contexte(doc), m = ctx[ref.p][ref.k], portee = porteeDe(note);
  const avant = hauteurDe(note), on = dater(m.el).get(note);
  const h = calcul(avant, (step, octave) => alterationCourante(m, portee, step, octave, on, note));
  const midi = 12 * (h.octave + 1) + DEMI[PAS.indexOf(h.step)] + h.alter;
  if (midi < 21 || midi > 108) throw new Error('Le piano ne descend ou ne monte pas plus loin.');
  const liees = chaine(doc, ref), cibles = new Map();
  for (const n of liees) {
    const k = refDe(doc, n).k, s = porteeDe(n), cle = `${k}/${s}`;
    if (!cibles.has(cle)) cibles.set(cle, { k, s, cles: new Set() });
    cibles.get(cle).cles.add(avant.step + avant.octave).add(h.step + h.octave);
    ecrireHauteur(n, h);
    retirer(n, 'accidental');
    const seule = new Set(chronologie(n.parentNode).items.filter((x) => x.el.localName === 'note' && porteeDe(x.el) === s).map((x) => voixDe(x.el))).size < 2;
    if (seule && !un(n, 'beam')) for (const x of groupeDe(n)) retirer(x, 'stem');
  }
  for (const c of cibles.values()) alterations(ctx[ref.p][c.k], c.s, c.cles);
  return note;
}

function supprimer(doc, ref) {
  const note = noteEn(doc, ref), m = contexte(doc)[ref.p][ref.k], refus = verrou(note);
  if (refus) throw new Error(refus);
  if (estSilence(note)) throw new Error('C’est déjà un silence.');
  const h = hauteurDe(note), portee = porteeDe(note), v = voixDe(note), on = dater(m.el).get(note), d = nb(note, 'duration');
  const groupe = groupeDe(note);
  let reste = note;
  if (groupe.length > 1) {
    const i = groupe.indexOf(note);
    reste = groupe[i ? i - 1 : 1];
    oterDeLAccord(note);
  } else if (estPetite(note)) {
    const liste = notesDe(m.el);
    reste = liste[liste.indexOf(note) + 1] || liste[liste.indexOf(note) - 1];
    oterArcs(note);
    note.remove();
  } else {
    enSilence(note);
  }
  if (h) alterations(m, portee, new Set([h.step + h.octave]));
  if (!estPetite(note)) ligaturer(m, v, on, on + d);
  return reste;
}

function ajouterAccord(doc, ref) {
  const note = noteEn(doc, ref), m = contexte(doc)[ref.p][ref.k];
  const refus = verrou(note) || (estSilence(note) ? 'Sur un silence, choisis « Mettre une note ».' : null) || (estPetite(note) ? "Note d'agrément : on n'en fait pas un accord." : null);
  if (refus) throw new Error(refus);
  const groupe = groupeDe(note), portee = porteeDe(note), on = dater(m.el).get(groupe[0]);
  const hs = groupe.map(hauteurDe).sort((a, b) => a.midi - b.midi);
  let degre = hs.at(-1).degre + 2;
  if (hs.at(-1).midi > 104) degre = hs[0].degre - 2;
  const step = PAS[degre % 7], octave = Math.floor(degre / 7);
  const h = { step, octave, alter: alterationCourante(m, portee, step, octave, on) };
  const n = note.cloneNode(true);
  retirer(n, 'tie', 'accidental', 'beam', 'notations', 'lyric', 'notehead', 'notehead-text');
  n.removeAttribute('id');
  if (!un(n, 'chord')) ranger(n, creer(doc, 'chord'), ORDRE);
  ecrireHauteur(n, h);
  apres(groupe.at(-1), n);
  alterations(m, portee, new Set([step + octave]));
  return n;
}

function mettreNote(doc, ref) {
  let note = noteEn(doc, ref);
  const refus = verrou(note) || (!estSilence(note) ? 'C’est déjà une note.' : null);
  if (refus) throw new Error(refus);
  affiner(parties(doc)[ref.p]);
  note = noteEn(doc, ref);
  const ctx = contexte(doc), m = ctx[ref.p][ref.k], portee = porteeDe(note), v = voixDe(note), dates = dater(m.el);
  const on = dates.get(note);
  let d = nb(note, 'duration');
  if (!txt(note, 'type') || un(note, 'rest').getAttribute('measure') === 'yes') {
    const exact = Object.entries(TYPES).flatMap(([type, q]) => [{ type, point: false, dur: q * m.div }, { type, point: true, dur: q * 1.5 * m.div }]).find((x) => Math.abs(x.dur - d) < 1e-6);
    const [premier, ...autres] = exact ? [exact] : decouper(on, d, m.div, composee(m.time));
    forme(note, premier);
    let q = on + premier.dur, dernier = note;
    for (const s of autres) {
      const n = silence(note, s);
      apres(dernier, n);
      dates.set(n, q);
      q += s.dur;
      dernier = n;
    }
    d = premier.dur;
  }
  const rang = ordre(doc, ref.p, portee), ici = refDe(doc, note);
  const i = rang.findIndex((r) => r.k === ici.k && r.i === ici.i);
  const voisine = rang.slice(0, i).reverse().map((r) => noteEn(doc, r)).find((n) => un(n, 'pitch')) || rang.slice(i + 1).map((r) => noteEn(doc, r)).find((n) => un(n, 'pitch'));
  const basse = (m.clefs[portee] || m.clefs['1'])?.signe === 'F';
  const h = voisine ? hauteurDe(voisine) : { step: basse ? 'D' : 'B', octave: basse ? 3 : 4 };
  note.removeAttribute('print-object');
  ecrireHauteur(note, { step: h.step, octave: h.octave, alter: alterationCourante(m, portee, h.step, h.octave, on, note) });
  alterations(m, portee, new Set([h.step + h.octave]));
  recaler(m.el, dates);
  ligaturer(m, v, on, on + d);
  return note;
}

function liaison(doc, ref) {
  const note = noteEn(doc, ref), refus = verrou(note) || (estSilence(note) || estPetite(note) ? 'La liaison de prolongation relie deux notes de même hauteur.' : null);
  if (refus) throw new Error(refus);
  if (liee(note, 'start')) {
    const b = liens(doc, ref.p, ref.k - 1, ref.k + 1).departs.get(note);
    delier(note, 'start');
    if (b) {
      delier(b, 'stop');
      const r = refDe(doc, b), h = hauteurDe(b);
      alterations(contexte(doc)[r.p][r.k], porteeDe(b), new Set([h.step + h.octave]));
    }
    return note;
  }
  const { notes } = liens(doc, ref.p, ref.k, ref.k + 1);
  const a = notes.find((x) => x.el === note), midi = hauteurDe(note).midi;
  const l = notes.filter((x) => x.el !== note && Math.abs(x.on - a.fin) < 1e-4 && hauteurDe(x.el).midi === midi && porteeDe(x.el) === porteeDe(note));
  const b = l.find((x) => voixDe(x.el) === voixDe(note)) || l[0];
  if (!b) throw new Error('La note qui suit doit avoir la même hauteur.');
  lier(note, 'start');
  lier(b.el, 'stop');
  retirer(b.el, 'accidental');
  return note;
}

function changerMain(doc, ref, main) {
  let note = noteEn(doc, ref);
  const refus = verrouDuree(note) || (estSilence(note) ? 'Un silence ne change pas de main.' : null);
  if (refus) throw new Error(refus);
  let ctx = contexte(doc);
  const deux = mains(ctx);
  if (deux.length < 2) throw new Error('Cette partition n’a qu’une portée.');
  const cible = deux['DG'.indexOf(main)];
  if (cible.p === ref.p && cible.s === porteeDe(note)) return note;
  affiner(parties(doc)[ref.p]);
  if (cible.p !== ref.p) affiner(parties(doc)[cible.p]);
  note = noteEn(doc, ref);
  ctx = contexte(doc);
  const m = ctx[ref.p][ref.k], n = ctx[cible.p][ref.k];
  if (!n) throw new Error('La portée d’en face n’a pas cette mesure.');
  const datesM = dater(m.el), datesN = cible.p === ref.p ? datesM : dater(n.el);
  const on = datesM.get(note) / m.div, d = nb(note, 'duration') / m.div, q = rond(on * n.div), dur = rond(d * n.div);
  if (!Number.isInteger(q) || !Number.isInteger(dur)) throw new Error('Le rythme autour de cette note est trop particulier pour être recoupé.');
  const items = chronologie(n.el).items.filter((x) => x.el.localName === 'note' && x.el !== note && porteeDe(x.el) === cible.s && !estPetite(x.el));
  const copie = doc.importNode(note, true);
  retirer(copie, 'chord', 'beam', 'stem', 'tie');
  copie.removeAttribute('id');
  delier(copie, 'start');
  delier(copie, 'stop');
  for (const x of enfants(copie, 'notations')) { retirer(x, 'slur'); if (!x.children.length) x.remove(); }
  fixer(copie, 'duration', dur);
  fixer(copie, 'staff', cible.s);
  const memes = items.find((x) => !estSilence(x.el) && Math.abs(x.on - q) < 1e-6 && Math.abs(x.d - dur) < 1e-6 && !un(x.el, 'time-modification'));
  const trou = items.find((x) => estSilence(x.el) && x.on <= q + 1e-6 && x.on + x.d >= q + dur - 1e-6 && !un(x.el, 'time-modification'));
  const occupe = items.some((x) => !estSilence(x.el) && x.on < q + dur - 1e-6 && x.on + x.d > q + 1e-6);
  let porteuse;
  if (memes) {
    fixer(copie, 'voice', voixDe(memes.el));
    ranger(copie, creer(doc, 'chord'), ORDRE);
    apres(groupeDe(memes.el).at(-1), copie);
    porteuse = voixDe(memes.el);
  } else if (trou && !occupe) {
    const r = trou.el, avantL = q - trou.on, apresL = trou.on + trou.d - q - dur;
    porteuse = voixDe(r);
    fixer(copie, 'voice', porteuse);
    const poser = (pos, len) => {
      for (const s of len > 1e-6 ? decouper(pos, len, n.div, composee(n.time)) : []) {
        const x = silence(r, s);
        r.parentNode.insertBefore(x, r);
        datesN.set(x, pos);
        pos += s.dur;
      }
    };
    poser(trou.on, avantL);
    r.parentNode.insertBefore(copie, r);
    datesN.set(copie, q);
    poser(q + dur, apresL);
    r.remove();
  } else {
    if (occupe || items.some((x) => x.on < q + dur - 1e-6 && x.on + x.d > q + 1e-6)) throw new Error('L’autre main joue déjà autre chose à cet endroit.');
    const prises = new Set(notesDe(n.el).map(voixDe));
    porteuse = items[0] ? voixDe(items[0].el) : String(cible.s === 1 ? 1 : 5);
    while (!items[0] && prises.has(porteuse)) porteuse = String(Number(porteuse) + 1);
    fixer(copie, 'voice', porteuse);
    const fin = Math.round(longueur(ctx, ref.k) * n.div);
    const barre = enfants(n.el, 'barline').find((b) => b.getAttribute('location') !== 'left') || null;
    const poser = (pos, len) => {
      for (const s of !items[0] && len > 1e-6 ? decouper(pos, len, n.div, composee(n.time)) : []) {
        const x = silence(copie, s);
        n.el.insertBefore(x, barre);
        datesN.set(x, pos);
        pos += s.dur;
      }
    };
    poser(0, q);
    n.el.insertBefore(copie, barre);
    datesN.set(copie, q);
    poser(q + dur, fin - q - dur);
  }
  if (nb(copie, 'duration') && !txt(copie, 'type')) throw new Error('Le rythme autour de cette note est trop particulier pour être recoupé.');
  const h = hauteurDe(note), v = voixDe(note), portee = porteeDe(note), d0 = nb(note, 'duration'), on0 = datesM.get(note);
  if (groupeDe(note).length > 1) oterDeLAccord(note);
  else enSilence(note);
  recaler(m.el, datesM);
  if (n.el !== m.el) recaler(n.el, datesN);
  const cle = new Set([h.step + h.octave]);
  alterations(m, portee, cle);
  alterations(n, cible.s, cle);
  ligaturer(m, v, on0, on0 + d0);
  ligaturer(n, porteuse, q, q + dur);
  return copie;
}

function renumeroter(part, depuis, pas) {
  for (const m of mesuresDe(part).slice(depuis)) {
    const n = m.getAttribute('number');
    if (/^\d+$/.test(n)) m.setAttribute('number', Number(n) + pas);
  }
}
function mesureVide(doc, m, voixVues) {
  const el = creer(doc, 'measure'), L = m.time ? Math.round((m.time.n * 4 * m.div) / m.time.d) : 4 * m.div;
  for (let s = 1; s <= m.portees; s++) {
    if (s > 1) { const b = creer(doc, 'backup'); b.append(creer(doc, 'duration', L)); el.append(b); }
    const n = creer(doc, 'note');
    n.append(creer(doc, 'rest', null, { measure: 'yes' }), creer(doc, 'duration', L), creer(doc, 'voice', voixVues[s] || (s === 1 ? 1 : 5)), creer(doc, 'staff', s));
    el.append(n);
  }
  return el;
}
function mesurePlus(doc, k, avant) {
  const ctx = contexte(doc);
  parties(doc).forEach((part, p) => {
    const ici = ctx[p][Math.min(k, ctx[p].length - 1)].el, m = ctx[p][Math.max(0, Math.min(k, ctx[p].length - 1) - (avant ? 1 : 0))];
    const vues = {};
    for (const n of notesDe(ici)) if (!estPetite(n)) vues[porteeDe(n)] ??= voixDe(n);
    const neuve = mesureVide(doc, m, vues);
    const no = ici.getAttribute('number');
    neuve.setAttribute('number', /^\d+$/.test(no) ? Number(no) + (avant ? 0 : 1) : no);
    if (avant) {
      part.insertBefore(neuve, ici);
      if (k === 0) {
        ici.removeAttribute('implicit');
        for (const e of enfants(ici).filter((e) => ['print', 'attributes', 'direction', 'sound'].includes(e.localName)).reverse()) neuve.insertBefore(e, neuve.firstChild);
      }
      renumeroter(part, k + 1, 1);
    } else {
      apres(ici, neuve);
      for (const b of enfants(ici, 'barline')) if (b.getAttribute('location') !== 'left' && txt(b, 'bar-style') === 'light-heavy' && !un(b, 'repeat')) neuve.append(b);
      renumeroter(part, k + 2, 1);
    }
  });
  return notesDe(mesuresDe(parties(doc)[0])[avant ? k : k + 1])[0];
}
function mesureMoins(doc, k) {
  if (mesuresDe(parties(doc)[0]).length < 2) throw new Error('Il faut garder au moins une mesure.');
  parties(doc).forEach((part, p) => {
    const liste = mesuresDe(part), m = liste[k], suivante = liste[k + 1];
    if (!m) return;
    for (const n of notesDe(m)) oterArcs(n);
    if (suivante) {
      const heritage = enfants(m, 'attributes').flatMap((a) => enfants(a));
      if (heritage.length) {
        let a = un(suivante, 'attributes');
        if (!a) { a = creer(doc, 'attributes'); suivante.insertBefore(a, enfants(suivante).find((e) => e.localName !== 'print' && e.localName !== 'barline') || null); }
        const cle = (e) => e.localName + (e.getAttribute('number') || '');
        const deja = new Set(enfants(a).map(cle)), garde = new Map(heritage.map((e) => [cle(e), e]));
        for (const [c, e] of garde) if (!deja.has(c)) ranger(a, e, ORDRE_ATTR);
      }
      if (p === 0 && !suivante.querySelector('sound[tempo], metronome')) for (const e of enfants(m, 'direction')) if (e.querySelector('sound[tempo], metronome')) suivante.insertBefore(e, un(suivante, 'note'));
      for (const b of enfants(m, 'barline')) if (b.getAttribute('location') === 'left' && !enfants(suivante, 'barline').some((x) => x.getAttribute('location') === 'left')) suivante.insertBefore(b, suivante.firstChild);
    } else {
      const avant = liste[k - 1];
      for (const b of enfants(m, 'barline')) if (b.getAttribute('location') !== 'left') { for (const x of enfants(avant, 'barline')) if (x.getAttribute('location') !== 'left') x.remove(); avant.append(b); }
    }
    m.remove();
    renumeroter(part, k, -1);
  });
  const reste = mesuresDe(parties(doc)[0]);
  return notesDe(reste[Math.min(k, reste.length - 1)])[0];
}

function attributsDe(mesure) {
  let a = un(mesure, 'attributes');
  const premiere = enfants(mesure).find((e) => ['note', 'backup', 'forward'].includes(e.localName));
  if (!a || (premiere && a.compareDocumentPosition(premiere) & Node.DOCUMENT_POSITION_PRECEDING)) {
    a = creer(mesure.ownerDocument, 'attributes');
    mesure.insertBefore(a, enfants(mesure).find((e) => !['print', 'barline'].includes(e.localName)) || null);
  }
  return a;
}
function armure(doc, k, quintes, suivre) {
  const ctx = contexte(doc);
  parties(doc).forEach((part, p) => {
    const mesures = ctx[p];
    if (!mesures[k]) return;
    let j = k + 1;
    while (mesures[j] && !mesures[j].change) j++;
    const ancienne = mesures[k].quintes;
    for (const a of enfants(mesures[k].el, 'attributes')) retirer(a, 'key');
    const cle = creer(doc, 'key');
    cle.append(creer(doc, 'fifths', quintes));
    ranger(attributsDe(mesures[k].el), cle, ORDRE_ATTR);
    const liees = suivre ? liens(doc, p, k, j - 1) : null, faites = new Map();
    for (let i = k; i < j; i++) {
      const m = { ...mesures[i], quintes };
      for (let s = 1; s <= m.portees; s++) {
        const cles = new Set(), ecrites = new Set();
        for (const { el } of touches(m, s)) {
          const h = hauteurDe(el), c = h.step + h.octave;
          cles.add(c);
          if (!suivre) continue;
          const source = liees.arrivees.get(el);
          if (source && faites.has(source)) { if (faites.get(source) !== h.alter) ecrireHauteur(el, { ...h, alter: faites.get(source) }); faites.set(el, faites.get(source)); continue; }
          if (un(el, 'accidental')) ecrites.add(c);
          let alter = h.alter;
          if (!ecrites.has(c) && h.alter === altArmure(h.step, ancienne)) alter = altArmure(h.step, quintes);
          if (alter !== h.alter) ecrireHauteur(el, { ...h, alter });
          faites.set(el, alter);
        }
        alterations(m, s, cles);
      }
    }
  });
  return null;
}

function completer(m, dernier, q, L, dates) {
  for (const s of decouper(q, L - q, m.div, composee(m.time))) {
    const x = silence(dernier, s);
    apres(dernier, x);
    dates.set(x, q);
    q += s.dur;
    dernier = x;
  }
  return dernier;
}

function chiffrage(doc, k, n, d, forcer) {
  for (const part of parties(doc)) affiner(part);
  const ctx = contexte(doc);
  let perdues = 0;
  parties(doc).forEach((part, p) => {
    const mesures = ctx[p];
    if (!mesures[k]) return;
    let j = k + 1;
    while (mesures[j] && !enfants(mesures[j].el, 'attributes').some((a) => un(a, 'time'))) j++;
    const ancienne = mesures[k].time;
    for (let i = k; i < j; i++) {
      const m = { ...mesures[i], time: { n, d } };
      if (m.el.getAttribute('implicit') === 'yes') continue;
      const L = rond((n * 4 * m.div) / d), vieille = ancienne ? rond((ancienne.n * 4 * m.div) / ancienne.d) : chronologie(m.el).fin;
      if (!Number.isInteger(L)) throw new Error('Ce chiffrage ne convient pas à cette partition.');
      const dates = dater(m.el), voixVues = [...new Set(notesDe(m.el).map(voixDe))];
      const toutes = voixVues.map((v) => voix(m.el, v)), queues = [];
      let atteinte = 0;
      for (const groupes of toutes) {
        let fin = 0, queue = null;
        for (const g of groupes) {
          const tete = g.notes[0];
          if (un(tete, 'rest')?.getAttribute('measure') === 'yes') { fixer(tete, 'duration', L); fin = L; queue = tete; continue; }
          if (g.on + g.d <= L + 1e-6) { fin = Math.max(fin, g.on + g.d); queue = g.notes.at(-1); continue; }
          if (g.notes.some((x) => un(x, 'time-modification'))) throw new Error('Un triolet dépasserait la mesure : corrige-le avant de changer le chiffrage.');
          if (!estSilence(tete)) perdues += g.notes.length;
          if (g.on >= L - 1e-6) { for (const x of g.notes) { oterArcs(x); x.remove(); } continue; }
          const [premier, ...autres] = decouper(g.on, L - g.on, m.div, composee(m.time));
          for (const x of g.notes) forme(x, premier);
          let q = g.on + premier.dur, dernier = g.notes.at(-1);
          for (const s of autres) { const x = silence(tete, s); apres(dernier, x); dates.set(x, q); q += s.dur; dernier = x; }
          queue = dernier;
          fin = L;
        }
        if (queue && fin < L - 1e-6 && Math.abs(fin - vieille) < 1e-6) { queue = completer(m, queue, fin, L, dates); fin = L; }
        queues.push({ queue, fin });
        atteinte = Math.max(atteinte, fin);
      }
      if (atteinte < L - 1e-6 && queues[0]?.queue) completer(m, queues[0].queue, queues[0].fin, L, dates);
      recaler(m.el, dates);
      for (const v of voixVues) ligaturer(m, v, 0, L);
    }
    for (const a of enfants(mesures[k].el, 'attributes')) retirer(a, 'time');
    const temps = creer(doc, 'time');
    temps.append(creer(doc, 'beats', n), creer(doc, 'beat-type', d));
    ranger(attributsDe(mesures[k].el), temps, ORDRE_ATTR);
  });
  if (perdues && !forcer) throw Object.assign(new Error('Des notes dépassent la nouvelle longueur.'), { perdues });
  return null;
}

export function tempoA(doc, k) {
  let bpm = 0;
  for (const m of mesuresDe(parties(doc)[0]).slice(0, k + 1)) for (const e of m.querySelectorAll('sound[tempo], metronome')) {
    if (e.localName === 'sound') bpm = Number(e.getAttribute('tempo'));
    else {
      const q = TYPES[txt(e, 'beat-unit')] * (un(e, 'beat-unit-dot') ? 1.5 : 1), v = parseFloat(txt(e, 'per-minute'));
      if (q && v) bpm = v * q;
    }
  }
  return Math.round(bpm || 120);
}
function tempo(doc, k, bpm, suivants) {
  const effacer = (mesure) => {
    for (const s of [...mesure.getElementsByTagName('sound')]) {
      if (!s.hasAttribute('tempo')) continue;
      s.removeAttribute('tempo');
      if (!s.attributes.length && !s.children.length) s.remove();
    }
    for (const d of enfants(mesure, 'direction')) {
      for (const t of enfants(d, 'direction-type')) { retirer(t, 'metronome'); if (!t.children.length) t.remove(); }
      if (!un(d, 'direction-type')) { const s = un(d, 'sound'); if (s) mesure.insertBefore(s, d); d.remove(); }
    }
  };
  parties(doc).forEach((part) => mesuresDe(part).forEach((m, i) => { if (i === k || (suivants && i > k)) effacer(m); }));
  const m = mesuresDe(parties(doc)[0])[k], dir = creer(doc, 'direction', null, { placement: 'above' }), type = creer(doc, 'direction-type'), met = creer(doc, 'metronome');
  met.append(creer(doc, 'beat-unit', 'quarter'), creer(doc, 'per-minute', bpm));
  type.append(met);
  dir.append(type, creer(doc, 'staff', 1), creer(doc, 'sound', null, { tempo: bpm }));
  m.insertBefore(dir, enfants(m).find((e) => ['note', 'backup', 'forward'].includes(e.localName)) || null);
  return null;
}

function doigter(doc, ref, doigt) {
  const note = noteEn(doc, ref), refus = verrou(note) || (estSilence(note) ? 'Un silence n’a pas de doigté.' : null);
  if (refus) throw new Error(refus);
  for (const e of [...note.getElementsByTagName('fingering')]) {
    const technique = e.parentNode, notations = technique.parentNode;
    e.remove();
    if (!technique.children.length) technique.remove();
    if (!notations.children.length) notations.remove();
  }
  if (doigt) {
    const notations = fixer(note, 'notations');
    const technique = un(notations, 'technical') || notations.appendChild(creer(doc, 'technical'));
    technique.append(creer(doc, 'fingering', doigt));
  }
  return note;
}

export function appliquer(doc, a) {
  const local = a.ref && noteEn(doc, a.ref);
  if (a.ref && !local) throw new Error('Choisis d’abord une note.');
  const p = a.ref?.p ?? 0, k = a.ref?.k ?? a.k;
  const structure = a.type.startsWith('mesure') || ['armure', 'chiffrage', 'tempo'].includes(a.type);
  const avant = structure ? null : orphelines(doc, p, k);
  let note;
  if (a.type === 'degre') note = changerHauteur(doc, a.ref, (h, courante) => {
    const d = h.degre + a.pas, step = PAS[((d % 7) + 7) % 7], octave = Math.floor(d / 7);
    return { step, octave, alter: Math.abs(a.pas) === 7 ? h.alter : courante(step, octave) };
  });
  else if (a.type === 'alteration') note = changerHauteur(doc, a.ref, (h) => ({ ...h, alter: a.alter }));
  else if (a.type === 'duree') note = changerDuree(doc, a.ref, a.base, !!a.point);
  else if (a.type === 'supprimer') note = supprimer(doc, a.ref);
  else if (a.type === 'accord') note = ajouterAccord(doc, a.ref);
  else if (a.type === 'note') note = mettreNote(doc, a.ref);
  else if (a.type === 'liaison') note = liaison(doc, a.ref);
  else if (a.type === 'doigt') note = doigter(doc, a.ref, a.doigt);
  else if (a.type === 'main') note = changerMain(doc, a.ref, a.main);
  else if (a.type === 'mesurePlus') note = mesurePlus(doc, a.k, a.avant);
  else if (a.type === 'mesureMoins') note = mesureMoins(doc, a.k);
  else if (a.type === 'armure') note = armure(doc, a.k, a.quintes, a.suivre);
  else if (a.type === 'chiffrage') note = chiffrage(doc, a.k, a.n, a.d, a.forcer);
  else if (a.type === 'tempo') note = tempo(doc, a.k, a.bpm, a.suivants);
  if (a.type !== 'liaison' && a.type !== 'tempo') {
    const connues = new Set((avant || []).map(([el]) => el));
    const liste = structure ? [] : orphelines(doc, p, k);
    for (const [el, type] of liste) if (!connues.has(el)) delier(el, type);
    if (a.type === 'mesurePlus' || a.type === 'mesureMoins' || a.type === 'chiffrage') parties(doc).forEach((_, i) => {
      const n = mesuresDe(parties(doc)[i]).length;
      for (let j = Math.max(0, a.k - 1); j < (a.type === 'chiffrage' ? n : a.k + 2); j += 3) for (const [el, type] of orphelines(doc, i, j)) delier(el, type);
    });
  }
  return note?.parentNode ? refDe(doc, note) : null;
}

export class Seance {
  constructor(xml) {
    this.depart = xml;
    this.xml = xml;
    this.doc = lireXml(xml);
    this.faits = [];
    this.defaits = [];
  }
  noter(neuf, avant, apresRef) {
    const a = this.xml;
    let p = 0, s = 0;
    const max = Math.min(a.length, neuf.length);
    while (p < max && a[p] === neuf[p]) p++;
    while (s < max - p && a[a.length - 1 - s] === neuf[neuf.length - 1 - s]) s++;
    this.faits.push({ p, vieux: a.slice(p, a.length - s), neuf: neuf.slice(p, neuf.length - s), avant, apres: apresRef });
    this.defaits = [];
    this.xml = neuf;
  }
  faire(action) {
    let ref;
    try { ref = appliquer(this.doc, action); } catch (e) { this.doc = lireXml(this.xml); throw e; }
    const neuf = ecrireXml(this.doc, this.depart);
    const change = neuf !== this.xml && neuf !== ecrireXml(lireXml(this.xml), this.depart);
    if (change) this.noter(neuf, action.ref ?? null, ref);
    return { ref, change };
  }
  remplacer(xml) {
    if (xml === this.xml) return;
    lireXml(xml);
    this.noter(xml, null, null);
    this.doc = lireXml(xml);
  }
  annuler() {
    const h = this.faits.pop();
    if (!h) return null;
    this.xml = this.xml.slice(0, h.p) + h.vieux + this.xml.slice(h.p + h.neuf.length);
    this.doc = lireXml(this.xml);
    this.defaits.push(h);
    return { ref: h.avant };
  }
  retablir() {
    const h = this.defaits.pop();
    if (!h) return null;
    this.xml = this.xml.slice(0, h.p) + h.neuf + this.xml.slice(h.p + h.vieux.length);
    this.doc = lireXml(this.xml);
    this.faits.push(h);
    return { ref: h.apres };
  }
}

export function sons(doc, k) {
  const ctx = contexte(doc), sortie = [], s = 60 / tempoA(doc, k);
  for (const mesures of ctx) {
    const m = mesures[k];
    if (!m) continue;
    const ouvertes = new Map();
    for (const x of chronologie(m.el).items.sort((a, b) => a.on - b.on)) {
      if (x.el.localName !== 'note' || estPetite(x.el) || !un(x.el, 'pitch')) continue;
      const p = hauteurDe(x.el).midi, q = x.on / m.div, d = x.d / m.div;
      const tenue = liee(x.el, 'stop') && ouvertes.get(p);
      const n = tenue || { p, t: q * s, d: 0 };
      n.d = (q + d) * s - n.t;
      if (!tenue) sortie.push(n);
      if (liee(x.el, 'start')) ouvertes.set(p, n); else ouvertes.delete(p);
    }
  }
  return sortie;
}

async function inflater(octets) {
  return new Response(new Blob([octets]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
}
function decoder(tampon) {
  const o = new Uint8Array(tampon);
  const code = o[0] === 0xff && o[1] === 0xfe ? 'utf-16le' : o[0] === 0xfe && o[1] === 0xff ? 'utf-16be' : 'utf-8';
  const dit = code === 'utf-8' && /^[^>]{0,120}encoding=["']([\w-]+)["']/.exec(String.fromCharCode(...o.subarray(0, 160)))?.[1];
  try { return new TextDecoder(dit || code).decode(tampon); } catch { return new TextDecoder(code).decode(tampon); }
}
export async function deplier(contenu) {
  if (typeof contenu === 'string') return contenu;
  const o = new Uint8Array(contenu);
  if (o[0] !== 0x50 || o[1] !== 0x4b) return decoder(contenu);
  const v = new DataView(o.buffer, o.byteOffset, o.byteLength);
  let fin = o.length - 22;
  while (fin >= 0 && v.getUint32(fin, true) !== 0x06054b50) fin--;
  if (fin < 0) throw new Error('Ce fichier est trop gros ou abîmé.');
  const fichiers = new Map();
  for (let n = v.getUint16(fin + 10, true), c = v.getUint32(fin + 16, true); n > 0; n--) {
    const nom = new TextDecoder().decode(o.subarray(c + 46, c + 46 + v.getUint16(c + 28, true)));
    fichiers.set(nom, { methode: v.getUint16(c + 10, true), taille: v.getUint32(c + 20, true), gros: v.getUint32(c + 24, true), ou: v.getUint32(c + 42, true) });
    c += 46 + v.getUint16(c + 28, true) + v.getUint16(c + 30, true) + v.getUint16(c + 32, true);
  }
  const lire = async (nom) => {
    const f = fichiers.get(nom);
    if (!f || f.gros > 40e6) throw new Error('Ce fichier est trop gros ou abîmé.');
    const debut = f.ou + 30 + v.getUint16(f.ou + 26, true) + v.getUint16(f.ou + 28, true), brut = o.slice(debut, debut + f.taille);
    return decoder(f.methode ? await inflater(brut) : brut.buffer);
  };
  const racine = fichiers.has('META-INF/container.xml') && /full-path=["']([^"']+)["']/.exec(await lire('META-INF/container.xml'))?.[1];
  return lire(racine || [...fichiers.keys()].find((n) => !n.startsWith('META-INF') && /\.(musicxml|xml)$/i.test(n)));
}

const COPIE = / \((corrigé|corrected)\)( \(\d+\))?\.musicxml$/i;
export const estCorrige = (nom) => COPIE.test(nom);
export const nomCorrige = (nom) => (COPIE.test(nom) ? nom : `${nom.replace(/\.[^.]+$/, '').slice(0, 150)} (${traduire('corrigé')}).musicxml`);
export async function enregistrerCorrection(stockage, nom, xml) {
  const titre = /<(work-title|movement-title)>([^<]*)<\/\1>/.exec(xml);
  const marque = titre && titre[2].trim() && !/\((corrigé|corrected)\)/.test(titre[2]) ? xml.replace(titre[0], `<${titre[1]}>${titre[2]} (${traduire('corrigé')})</${titre[1]}>`) : xml;
  const tampon = new TextEncoder().encode(marque).buffer;
  if (!estCorrige(nom)) return stockage.ranger(nomCorrige(nom), tampon);
  const double = await stockage.ranger(nom, tampon);
  if (double === nom) return nom;
  await stockage.oter(nom);
  const final = await stockage.ranger(nom, tampon);
  if (final !== double) await stockage.oter(double);
  return final;
}

export function extrait(doc, a, b) {
  const ctx = contexte(doc);
  const copie = doc.implementation.createDocument(null, 'score-partwise');
  const racine = copie.documentElement;
  racine.setAttribute('version', '4.0');
  for (const e of enfants(doc.documentElement)) if (e.localName === 'part-list') racine.append(copie.importNode(e, true));
  parties(doc).forEach((part, p) => {
    const cible = copie.createElement('part');
    cible.setAttribute('id', part.getAttribute('id'));
    mesuresDe(part).slice(a, b + 1).forEach((m, i) => {
      const n = copie.importNode(m, true);
      notesDe(n).forEach((note, j) => note.setAttribute('id', `rn-${p}-${a + i}-${j}`));
      for (const e of enfants(n, 'print')) e.remove();
      if (!i && a) {
        const c = ctx[p][a], at = copie.createElement('attributes');
        at.append(creer(copie, 'divisions', c.div));
        const k = creer(copie, 'key');
        k.append(creer(copie, 'fifths', c.quintes));
        at.append(k);
        if (c.time) { const s = creer(copie, 'time'); s.append(creer(copie, 'beats', c.time.n), creer(copie, 'beat-type', c.time.d)); at.append(s); }
        at.append(creer(copie, 'staves', c.portees));
        for (const [no, cl] of Object.entries(c.clefs)) {
          const e = creer(copie, 'clef', null, { number: no });
          e.append(creer(copie, 'sign', cl.signe));
          if (cl.ligne) e.append(creer(copie, 'line', cl.ligne));
          at.append(e);
        }
        for (const x of enfants(n, 'attributes')) {
          const debut = !x.previousElementSibling || x.previousElementSibling.localName === 'barline';
          if (!debut) continue;
          for (const e of enfants(x)) { for (const f of enfants(at, e.localName)) if ((f.getAttribute('number') || '1') === (e.getAttribute('number') || '1')) f.remove(); ranger(at, e, ORDRE_ATTR); }
          x.remove();
        }
        n.insertBefore(at, n.firstChild);
      }
      cible.append(n);
    });
    racine.append(cible);
  });
  return new XMLSerializer().serializeToString(copie);
}

const ICONES = { whole: [0, 0, 0], half: [0, 1, 0], quarter: [1, 1, 0], eighth: [1, 1, 1], '16th': [1, 1, 2] };
function icone(type) {
  const [plein, hampe, crochets] = ICONES[type];
  const tete = plein ? '<ellipse cx="9" cy="23" rx="5.6" ry="4.2" transform="rotate(-20 9 23)" fill="currentColor"/>' : `<ellipse cx="${hampe ? 9 : 12}" cy="${hampe ? 23 : 18}" rx="5.2" ry="3.8" transform="rotate(-20 ${hampe ? 9 : 12} ${hampe ? 23 : 18})" fill="none" stroke="currentColor" stroke-width="2.4"/>`;
  const queue = hampe ? '<path d="M14 22V4" stroke="currentColor" stroke-width="1.8" fill="none"/>' : '';
  const drapeaux = Array.from({ length: crochets }, (_, i) => `<path d="M14 ${4 + i * 6}c1 4 7 5 5 11" stroke="currentColor" stroke-width="2.2" fill="none"/>`).join('');
  return `<svg viewBox="0 0 24 30" width="22" height="28" aria-hidden="true">${tete}${queue}${drapeaux}</svg>`;
}

function propre(texte) {
  const doc = new DOMParser().parseFromString(texte, 'image/svg+xml');
  for (const el of doc.querySelectorAll('script, foreignObject, image, iframe, a, animate, set')) el.remove();
  for (const el of doc.querySelectorAll('*')) for (const { name, value } of [...el.attributes]) {
    if (/^on/i.test(name) || (/href$/i.test(name) && !value.startsWith('#'))) el.removeAttribute(name);
  }
  return document.importNode(doc.documentElement, true);
}

let outil = null;
async function graveur(tk) {
  if (outil) return outil;
  const { VerovioToolkit } = await import('../vendor/verovio/verovio.mjs');
  const module = tk?.VerovioModule ?? await (await import('../vendor/verovio/verovio-module.mjs')).default();
  return (outil = new VerovioToolkit(module));
}
function habiller() {
  if (document.getElementById('retouche-css')) return Promise.resolve();
  const l = document.createElement('link');
  l.id = 'retouche-css';
  l.rel = 'stylesheet';
  l.href = new URL('../retouche.css', import.meta.url).href;
  return new Promise((ok) => { l.onload = l.onerror = ok; document.head.append(l); });
}

export async function retoucher({ xml, titre = '', mesure = 0, son, t = traduire, enregistrer, origine, tk, avis }) {
  const [texte] = await Promise.all([deplier(xml), habiller()]);
  const seance = new Seance(texte);
  const source = origine ? await deplier(origine) : texte;
  const rendu = await graveur(tk);
  const d = document.createElement('dialog');
  d.id = 'retouche';
  d.setAttribute('aria-labelledby', 'retouche-titre');
  d.tabIndex = -1;
  const NOMS = { C: t('do'), D: t('ré'), E: t('mi'), F: t('fa'), G: t('sol'), A: t('la'), B: t('si') };
  const DUREES = { whole: t('ronde'), half: t('blanche'), quarter: t('noire'), eighth: t('croche'), '16th': t('double croche'), '32nd': t('triple croche'), '64th': t('quadruple croche'), '128th': t('quintuple croche'), breve: t('carrée'), measure: t('toute la mesure') };
  const ARMURES = [t('7 bémols'), t('6 bémols'), t('5 bémols'), t('4 bémols'), t('3 bémols'), t('2 bémols'), t('1 bémol'), t('aucune altération'), t('1 dièse'), t('2 dièses'), t('3 dièses'), t('4 dièses'), t('5 dièses'), t('6 dièses'), t('7 dièses')];
  const b = (nom, contenu, libelle, classe = '') => `<button type="button" data-a="${nom}" class="${classe}" ${libelle ? `aria-label="${libelle}" title="${libelle}"` : ''}>${contenu}</button>`;
  d.innerHTML = `
    <header class="r-tete">
      <div class="r-titre"><h2 id="retouche-titre"></h2><p></p></div>
      <div class="r-actions">
        ${b('annuler', '<span aria-hidden="true">↶</span>', t('Annuler (Ctrl+Z)'), 'r-rond')}
        ${b('retablir', '<span aria-hidden="true">↷</span>', t('Rétablir (Ctrl+Y)'), 'r-rond')}
        ${b('enregistrer', t('Enregistrer'), '', 'principal')}
        ${b('fermer', '<span aria-hidden="true">×</span>', t('Fermer'), 'r-rond r-fermer')}
      </div>
    </header>
    <div class="r-scene">
      <div class="r-bande">
        ${b('page-', '‹', t('Mesures précédentes'), 'r-rond')}
        <span class="r-plage" aria-live="polite"></span>
        ${b('page+', '›', t('Mesures suivantes'), 'r-rond')}
      </div>
      <div class="r-papier" tabindex="0" aria-label="${t('Partition à corriger')}"><div class="r-pages"></div><div class="r-halo" hidden></div></div>
      <p class="r-etat" role="status"></p>
    </div>
    <div class="r-panneau">
      <div class="r-onglets choix" role="group" aria-label="${t('Que corriger ?')}">${b('vue-note', t('La note'))}${b('vue-mesure', t('La mesure'))}</div>
      <section class="r-note">
        <div class="r-choisie">
          ${b('avant', '←', t('Note précédente (flèche gauche)'), 'r-rond')}
          <p><b></b><span></span></p>
          ${b('apres', '→', t('Note suivante (flèche droite)'), 'r-rond')}
        </div>
        <p class="r-verrou" hidden></p>
        <div class="r-rang r-deux">${b('ecouter', t('Écouter la note'))}${b('portee', t('Autre portée'))}</div>
        <h3>${t('Hauteur')}</h3>
        <div class="r-rang r-quatre">
          ${b('haut', '▲', t('Un degré plus haut (flèche haut)'))}
          ${b('bas', '▼', t('Un degré plus bas (flèche bas)'))}
          ${b('octave+', t('+ octave'), t('Une octave plus haut (Maj + flèche haut)'))}
          ${b('octave-', t('− octave'), t('Une octave plus bas (Maj + flèche bas)'))}
        </div>
        <div class="r-rang r-trois r-alter">${b('alt-1', '♭', t('Bémol'))}${b('alt0', '♮', t('Bécarre'))}${b('alt1', '♯', t('Dièse'))}</div>
        <h3>${t('Durée')}</h3>
        <div class="r-rang r-six">
          ${Object.keys(ICONES).map((k, i) => b(`duree-${k}`, icone(k), `${DUREES[k]} (${i + 1})`)).join('')}
          ${b('point', '<span class="r-point" aria-hidden="true"></span>', t('Note pointée'))}
        </div>
        <h3>${t('Main')}</h3>
        <div class="r-rang r-deux">${b('main-G', t('Gauche'))}${b('main-D', t('Droite'))}</div>
        <div class="r-rang r-deux r-gestes">
          ${b('accord', t('Ajouter à l’accord'))}
          ${b('liaison', t('Liaison'), t('Liaison de prolongation avec la note suivante'))}
          ${b('mettre', t('Mettre une note'))}
          ${b('supprimer', t('Supprimer'), t('Supprimer (touche Suppr)'), 'r-danger')}
        </div>
        <details class="r-doigte">
          <summary>${t('Doigté')}</summary>
          <div class="r-rang r-six">${[t('Pouce'), t('Index'), t('Majeur'), t('Annulaire'), t('Auriculaire')].map((x, i) => b(`doigt-${i + 1}`, i + 1, `${i + 1} : ${x}`)).join('')}${b('doigt-', '×', t('Retirer le doigté'))}</div>
        </details>
      </section>
      <section class="r-mesure" hidden>
        <p class="r-laquelle"></p>
        <div class="r-rang r-deux">${b('ecouter-mesure', t('Écouter la mesure'))}${b('taire', t('Arrêter le son'))}</div>
        <div class="r-rang r-trois r-gestes">${b('plus-avant', t('Ajouter avant'))}${b('plus-apres', t('Ajouter après'))}${b('moins', t('Supprimer'), t('Supprimer la mesure'), 'r-danger')}</div>
        <h3>${t('À partir de cette mesure')}</h3>
        <label class="r-champ"><span>${t('Armure')}</span><select data-c="armure">${ARMURES.map((x, i) => `<option value="${i - 7}">${x}</option>`).join('')}</select></label>
        <label class="r-coche"><input type="checkbox" data-c="suivre" checked><span>${t('Les notes suivent la nouvelle armure')}</span></label>
        <div class="r-champ"><span>${t('Chiffrage')}</span><span class="r-chiffrage"><input type="number" min="1" max="32" data-c="n" aria-label="${t('Temps par mesure')}"><i>/</i><select data-c="d" aria-label="${t('Valeur du temps')}"><option>1</option><option>2</option><option>4</option><option>8</option><option>16</option></select>${b('chiffrage', t('Appliquer'))}</span></div>
        <div class="r-champ"><span>${t('Tempo (noires par minute)')}</span><span class="r-chiffrage"><input type="number" min="20" max="300" data-c="tempo" aria-label="${t('Tempo (noires par minute)')}">${b('tempo', t('Appliquer'))}</span></div>
        <label class="r-coche"><input type="checkbox" data-c="suivants"><span>${t('Remplacer aussi les tempos plus loin')}</span></label>
      </section>
      <p class="r-avis" hidden></p>
      ${b('origine', t('Revenir à la partition d’origine'), '', 'lien r-origine')}
    </div>`;
  document.body.append(d);
  const q = (s) => d.querySelector(s), bouton = (a) => d.querySelector(`[data-a="${a}"]`);
  q('#retouche-titre').textContent = t('Modifier la partition');
  q('.r-titre p').textContent = titre;
  if (avis) { q('.r-avis').textContent = avis; q('.r-avis').hidden = false; }
  const total = () => mesuresDe(parties(seance.doc)[0]).length;
  const numero = (k) => { const premier = parseInt(mesuresDe(parties(seance.doc)[0])[0].getAttribute('number'), 10), ecart = Number.isFinite(premier) ? premier : 1; return ecart ? k + ecart : k; };
  const taille = () => (matchMedia('(max-width: 700px)').matches ? 2 : matchMedia('(max-width: 1100px)').matches ? 4 : 8);
  let sel = null, vue = 'note', debut = 0, enregistre = texte, modifie = false, resultat = texte, fini, sortie = false, grave = '';
  const dire = (message, genre = '') => { const e = q('.r-etat'); e.textContent = message; e.dataset.genre = genre; };
  const deux = () => mains(contexte(seance.doc));
  const premiere = (k) => {
    const v = deux();
    for (const x of v) { const l = ordre(seance.doc, x.p, x.s).filter((r) => r.k === k); if (l.length) return l.find((r) => un(noteEn(seance.doc, r), 'pitch')) || l[0]; }
    return null;
  };
  const rang = () => ordre(seance.doc, sel.p, porteeDe(noteEn(seance.doc, sel)));
  const meme = (a, c) => a.p === c.p && a.k === c.k && a.i === c.i;
  const kSel = () => Math.min(sel?.k ?? debut, total() - 1);

  function marquer() {
    for (const e of d.querySelectorAll('.r-pages .choisi')) e.classList.remove('choisi');
    const halo = q('.r-halo');
    halo.hidden = true;
    if (!sel) return;
    const el = q(`#rn-${sel.p}-${sel.k}-${sel.i}`);
    if (!el) return;
    el.classList.add('choisi');
    const papier = q('.r-papier'), corps = el.querySelector('.notehead') || el, o = papier.getBoundingClientRect(), r = corps.getBoundingClientRect();
    halo.hidden = false;
    const l = Math.max(30, r.width + 16), h = Math.max(30, r.height + 16);
    halo.style.cssText = `left:${r.left + r.width / 2 - o.left + papier.scrollLeft - l / 2}px;top:${r.top + r.height / 2 - o.top + papier.scrollTop - h / 2}px;width:${l}px;height:${h}px`;
    const haut = r.top - o.top + papier.scrollTop;
    if (haut < papier.scrollTop + 40 || haut > papier.scrollTop + papier.clientHeight - 60) papier.scrollTop = Math.max(0, haut - papier.clientHeight / 2);
  }

  function graverVue(forcer) {
    const n = taille(), tous = total();
    if (sel && (sel.k < debut || sel.k >= debut + n)) debut = Math.floor(sel.k / n) * n;
    debut = Math.max(0, Math.min(debut, tous - 1));
    const fin = Math.min(tous - 1, debut + n - 1);
    const papier = q('.r-papier'), largeur = Math.max(300, papier.clientWidth - 8), echelle = largeur < 500 ? 38 : 44;
    const cle = `${seance.faits.length}/${seance.defaits.length}/${seance.xml.length}/${debut}/${largeur}`;
    if (!forcer && cle === grave) return marquer();
    grave = cle;
    rendu.setOptions({ scale: echelle, pageWidth: Math.round((largeur * 100) / echelle), pageHeight: 60000, adjustPageHeight: true, breaks: 'auto', inputFrom: 'musicxml', header: 'none', footer: 'none', expandNever: true, pageMarginTop: 60, pageMarginBottom: 60, pageMarginLeft: 40, pageMarginRight: 40, spacingSystem: 8, svgFormatRaw: true });
    const zone = q('.r-pages');
    zone.textContent = '';
    if (!rendu.loadData(extrait(seance.doc, debut, fin))) { dire(t('La partition ne s’affiche pas. Annule la dernière retouche.'), 'erreur'); return; }
    for (let i = 1; i <= rendu.getPageCount(); i++) zone.append(propre(rendu.renderToSVG(i)));
    const nos = mesuresDe(parties(seance.doc)[0]);
    const a = numero(debut), b = numero(fin), dernier = numero(tous - 1);
    q('.r-plage').textContent = a ? t('Mesures {a} à {b} sur {n}', { a, b, n: dernier }) : fin > 1 ? t('Levée et mesures 1 à {b} sur {n}', { b, n: dernier }) : t('Levée et mesure 1 sur {n}', { n: dernier });
    bouton('page-').disabled = debut === 0;
    bouton('page+').disabled = fin >= tous - 1;
    marquer();
  }

  function panneau() {
    const e = sel && etatNote(seance.doc, sel);
    for (const x of ['vue-note', 'vue-mesure']) bouton(x).setAttribute('aria-pressed', x === `vue-${vue}`);
    q('.r-note').hidden = vue !== 'note';
    q('.r-mesure').hidden = vue !== 'mesure';
    bouton('annuler').disabled = !seance.faits.length;
    bouton('retablir').disabled = !seance.defaits.length;
    bouton('enregistrer').disabled = seance.xml === enregistre;
    bouton('origine').disabled = seance.xml === source;
    const nom = q('.r-choisie b'), detail = q('.r-choisie span');
    if (!e) { nom.textContent = t('Aucune note choisie'); detail.textContent = t('Clique une note sur la partition.'); }
    else {
      const alt = e.h && ({ '-2': '𝄫', '-1': '♭', 1: '♯', 2: '𝄪' }[e.h.alter] || '');
      nom.textContent = e.silence ? t('Silence') : `${NOMS[e.h.step]}${alt ? ` ${alt}` : ''} ${e.h.octave - (langue === 'fr' ? 1 : 0)}`;
      const duree = `${DUREES[e.type] || ''}${e.point ? ` ${t('pointée')}` : ''}`;
      detail.textContent = [e.petite ? t('note d’agrément') : duree, numero(sel.k) ? t('mesure {n}', { n: numero(sel.k) }) : t('levée'), e.main && (e.main === 'D' ? t('main droite') : t('main gauche'))].filter(Boolean).join(', ');
    }
    const message = e && (e.verrou || e.verrouDuree);
    q('.r-verrou').textContent = message ? t(message) : '';
    q('.r-verrou').hidden = !message;
    const off = (a, x) => { bouton(a).disabled = !!x; };
    const sansHauteur = !e || e.silence || e.verrou;
    for (const a of ['haut', 'bas', 'octave+', 'octave-', 'alt-1', 'alt0', 'alt1']) off(a, sansHauteur);
    for (const a of [-1, 0, 1]) bouton(`alt${a}`).setAttribute('aria-pressed', !!e?.h && e.h.alter === a);
    for (const k of Object.keys(ICONES)) { off(`duree-${k}`, !e || e.verrouDuree); bouton(`duree-${k}`).setAttribute('aria-pressed', e?.type === k); }
    off('point', !e || e.verrouDuree || !(e.type in ICONES));
    bouton('point').setAttribute('aria-pressed', !!e?.point);
    for (const m of ['G', 'D']) { off(`main-${m}`, sansHauteur || e.verrouDuree || !e.main); bouton(`main-${m}`).setAttribute('aria-pressed', e?.main === m); }
    for (const x of [1, 2, 3, 4, 5]) { off(`doigt-${x}`, sansHauteur); bouton(`doigt-${x}`).setAttribute('aria-pressed', e?.doigt === String(x)); }
    off('doigt-', sansHauteur || !e.doigt);
    off('accord', sansHauteur || e.petite);
    off('liaison', sansHauteur || e.petite);
    bouton('liaison').setAttribute('aria-pressed', !!e?.lie);
    off('supprimer', sansHauteur);
    bouton('mettre').hidden = !e?.silence;
    bouton('accord').hidden = !!e?.silence;
    off('ecouter', sansHauteur);
    off('portee', !e || deux().length < 2);
    for (const a of ['avant', 'apres']) off(a, !e);
    const k = kSel(), c = contexte(seance.doc)[0][k];
    q('.r-laquelle').textContent = numero(k) ? t('Mesure {n}', { n: numero(k) }) : t('Levée');
    q('[data-c=armure]').value = String(Math.max(-7, Math.min(7, c.quintes)));
    q('[data-c=n]').value = c.time?.n ?? 4;
    q('[data-c=d]').value = String(c.time?.d ?? 4);
    q('[data-c=tempo]').value = tempoA(seance.doc, k);
    off('moins', total() < 2);
    if (!d.contains(document.activeElement) || document.activeElement.disabled) d.focus();
  }
  const rafraichir = (forcer) => { graverVue(forcer); panneau(); };

  async function jouer(liste) {
    if (!son || !liste.length) return;
    try {
      son.lancerChargement?.();
      await son.pret();
      const t0 = son.maintenant + 0.05;
      for (const n of liste) son.jouer(n.p, 0.65, t0 + n.t, Math.max(0.15, n.d));
    } catch { dire(t('Le son n’est pas disponible.'), 'erreur'); }
  }
  const entendre = () => { const h = sel && hauteurDe(noteEn(seance.doc, sel)); if (h) { son?.silence(); jouer([{ p: h.midi, t: 0, d: 0.7 }]); } };
  const taire = () => son?.silence?.();

  function choisir(ref, bruit = true) {
    sel = ref;
    dire('');
    rafraichir();
    if (bruit) entendre();
  }
  function faire(action, bruit) {
    try {
      const r = seance.faire(action);
      if (r.ref) sel = r.ref;
      else if (!action.ref && sel && !noteEn(seance.doc, sel)) sel = premiere(Math.min(action.k, total() - 1));
      else if (!action.ref && action.type.startsWith('mesure')) sel = premiere(Math.min(action.k, total() - 1));
      dire('');
      rafraichir(r.change);
      if (bruit) entendre();
      return true;
    } catch (e) {
      if (e.perdues && !action.forcer) {
        if (confirm(t('{n} note(s) dépassent la nouvelle longueur et seront retirées ou raccourcies. Continuer ?', { n: e.perdues }))) return faire({ ...action, forcer: true });
      } else dire(t(e.message), 'erreur');
      rafraichir();
      return false;
    }
  }
  function revenir(sens) {
    const r = sens < 0 ? seance.annuler() : seance.retablir();
    if (!r) return;
    sel = r.ref && noteEn(seance.doc, r.ref) ? r.ref : premiere(Math.min(kSel(), total() - 1));
    dire(sens < 0 ? t('Retouche annulée.') : t('Retouche rétablie.'));
    rafraichir(true);
  }
  function voisine(sens) {
    if (!sel) return choisir(premiere(debut));
    const l = rang(), i = l.findIndex((r) => meme(r, sel)), r = l[i + sens];
    if (r) choisir(r);
  }
  function autrePortee() {
    if (!sel) return;
    const v = deux(), e = etatNote(seance.doc, sel), ici = v.findIndex((x) => x.p === sel.p && x.s === e.portee), x = v[(ici + 1) % v.length];
    const on = dater(mesuresDe(parties(seance.doc)[sel.p])[sel.k]).get(noteEn(seance.doc, sel));
    const m = mesuresDe(parties(seance.doc)[x.p])[sel.k];
    if (!m) return;
    const dates = dater(m);
    const l = ordre(seance.doc, x.p, x.s).filter((r) => r.k === sel.k);
    if (l.length) choisir(l.reduce((a, c) => (Math.abs(dates.get(noteEn(seance.doc, c)) - on) < Math.abs(dates.get(noteEn(seance.doc, a)) - on) ? c : a)));
  }
  async function sauver() {
    if (seance.xml === enregistre) return;
    const aEcrire = seance.xml;
    bouton('enregistrer').disabled = true;
    try {
      await enregistrer(aEcrire);
      enregistre = aEcrire;
      resultat = aEcrire;
      modifie = true;
      dire(t('Enregistré dans une copie. Le fichier d’origine reste intact.'), 'reussi');
    } catch (e) { dire(`${t('Enregistrement impossible.')} ${e?.message ? t(e.message) : ''}`, 'erreur'); }
    panneau();
  }
  const quitter = () => {
    if (seance.xml !== enregistre && !confirm(t('Fermer sans enregistrer les corrections ?'))) return;
    sortie = true;
    d.close();
  };
  const note = (type, plus, bruit) => sel && faire({ type, ref: sel, ...plus }, bruit);
  const champ = (c) => q(`[data-c=${c}]`);
  const ACTIONS = {
    annuler: () => revenir(-1), retablir: () => revenir(1), enregistrer: sauver, fermer: quitter,
    'page-': () => { debut = Math.max(0, debut - taille()); sel = premiere(debut); rafraichir(); },
    'page+': () => { debut = Math.min(total() - 1, debut + taille()); sel = premiere(debut); rafraichir(); },
    'vue-note': () => { vue = 'note'; panneau(); }, 'vue-mesure': () => { vue = 'mesure'; panneau(); },
    avant: () => voisine(-1), apres: () => voisine(1), portee: autrePortee, ecouter: entendre,
    haut: () => note('degre', { pas: 1 }, true), bas: () => note('degre', { pas: -1 }, true),
    'octave+': () => note('degre', { pas: 7 }, true), 'octave-': () => note('degre', { pas: -7 }, true),
    'alt-1': () => note('alteration', { alter: -1 }, true), alt0: () => note('alteration', { alter: 0 }, true), alt1: () => note('alteration', { alter: 1 }, true),
    point: () => { const e = sel && etatNote(seance.doc, sel); if (e) note('duree', { base: e.type, point: !e.point }, true); },
    'main-G': () => note('main', { main: 'G' }, true), 'main-D': () => note('main', { main: 'D' }, true),
    accord: () => note('accord', {}, true), liaison: () => note('liaison'), mettre: () => note('note', {}, true), supprimer: () => note('supprimer'),
    'ecouter-mesure': () => { taire(); jouer(sons(seance.doc, kSel())); }, taire,
    'plus-avant': () => faire({ type: 'mesurePlus', k: kSel(), avant: true }), 'plus-apres': () => faire({ type: 'mesurePlus', k: kSel() }),
    moins: () => faire({ type: 'mesureMoins', k: kSel() }),
    chiffrage: () => {
      const n = Number(champ('n').value), den = Number(champ('d').value);
      if (!Number.isInteger(n) || n < 1 || n > 32) return dire(t('Indique un nombre de temps entre 1 et 32.'), 'erreur');
      faire({ type: 'chiffrage', k: kSel(), n, d: den });
    },
    tempo: () => {
      const bpm = Number(champ('tempo').value);
      if (!(bpm >= 20 && bpm <= 300)) return dire(t('Indique un tempo entre 20 et 300.'), 'erreur');
      faire({ type: 'tempo', k: kSel(), bpm: Math.round(bpm), suivants: champ('suivants').checked });
    },
    origine: () => {
      if (!confirm(t('Revenir à la partition d’origine ? Tu pourras encore annuler.'))) return;
      seance.remplacer(source);
      sel = premiere(Math.min(kSel(), total() - 1));
      rafraichir(true);
    },
  };
  for (const k of Object.keys(ICONES)) ACTIONS[`duree-${k}`] = () => { const e = sel && etatNote(seance.doc, sel); if (e) note('duree', { base: k, point: e.point && e.type === k }, true); };

  for (const x of ['', 1, 2, 3, 4, 5]) ACTIONS[`doigt-${x}`] = () => note('doigt', { doigt: x });

  d.addEventListener('click', (ev) => {
    const x = ev.target.closest('button[data-a]');
    if (x && !x.disabled) ACTIONS[x.dataset.a]?.();
  });
  champ('armure').onchange = () => faire({ type: 'armure', k: kSel(), quintes: Number(champ('armure').value), suivre: champ('suivre').checked });
  q('.r-pages').addEventListener('click', (ev) => {
    let el = ev.target.closest('[id^="rn-"]');
    if (!el || !el.matches('.note, .rest, .mRest')) {
      let mieux = 34;
      for (const c of q('.r-pages').querySelectorAll('[id^="rn-"]:is(.note, .rest, .mRest)')) {
        const r = (c.querySelector('.notehead') || c).getBoundingClientRect();
        const loin = Math.hypot(ev.clientX - r.left - r.width / 2, ev.clientY - r.top - r.height / 2);
        if (loin < mieux) { mieux = loin; el = c; }
      }
    }
    if (!el) return;
    const [, p, k, i] = el.id.split('-').map(Number);
    vue = 'note';
    choisir({ p, k, i });
  });
  d.addEventListener('keydown', (ev) => {
    ev.stopPropagation();
    const commande = ev.ctrlKey || ev.metaKey, saisie = ev.target.matches('input, select');
    const k = ev.key.toLowerCase();
    let a = null;
    if (commande) a = k === 'z' ? (ev.shiftKey ? 'retablir' : 'annuler') : k === 'y' ? 'retablir' : k === 's' ? 'enregistrer' : null;
    else if (k === 'escape') a = 'fermer';
    else if (!saisie && !ev.altKey) a = {
      arrowleft: 'avant', arrowright: 'apres', arrowup: ev.shiftKey ? 'octave+' : 'haut', arrowdown: ev.shiftKey ? 'octave-' : 'bas',
      delete: 'supprimer', backspace: 'supprimer', 1: 'duree-whole', 2: 'duree-half', 3: 'duree-quarter', 4: 'duree-eighth', 5: 'duree-16th', '.': 'point', v: 'portee',
    }[k];
    if (!a) return;
    ev.preventDefault();
    if (a === 'fermer') return quitter();
    if (!bouton(a).disabled) ACTIONS[a]();
  });
  d.addEventListener('keyup', (ev) => ev.stopPropagation());
  for (const type of ['dragover', 'drop']) d.addEventListener(type, (ev) => { ev.preventDefault(); ev.stopPropagation(); });
  d.addEventListener('cancel', (ev) => { ev.preventDefault(); quitter(); });

  let minuterie;
  const redimension = () => { clearTimeout(minuterie); minuterie = setTimeout(() => rafraichir(), 150); };
  addEventListener('resize', redimension);
  const retour = new Promise((ok) => { fini = ok; });
  d.addEventListener('close', () => {
    if (!sortie && seance.xml !== enregistre && !confirm(t('Fermer sans enregistrer les corrections ?'))) { d.showModal(); return; }
    removeEventListener('resize', redimension);
    taire();
    d.remove();
    fini({ modifie, xml: resultat });
  });
  d.showModal();
  d.focus();
  const n = taille();
  debut = Math.floor(Math.max(0, Math.min(mesure, total() - 1)) / n) * n;
  sel = premiere(Math.max(0, Math.min(mesure, total() - 1)));
  rafraichir(true);
  d.dataset.pret = '1';
  return retour;
}
