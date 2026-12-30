import { t } from './langue.js';

const D = 24;
const FIN = 1e-6;
const QUINTES = { Cb: -7, Gb: -6, Db: -5, Ab: -4, Eb: -3, Bb: -2, F: -1, C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, 'C#': 7 };
const LETTRES = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const TYPES = { 144: ['whole', 1], 96: ['whole', 0], 72: ['half', 1], 48: ['half', 0], 36: ['quarter', 1], 24: ['quarter', 0], 18: ['eighth', 1], 12: ['eighth', 0], 9: ['16th', 1], 6: ['16th', 0], 3: ['32nd', 0] };
const TRIOLETS = { 16: ['quarter', 0], 12: ['eighth', 1], 8: ['eighth', 0], 4: ['16th', 0] };
const LIES = ['eighth', '16th', '32nd'];
const moyenne = (l) => l.reduce((a, b) => a + b, 0) / l.length;

export function lireMidi(tampon) {
  let m;
  const v = new DataView(tampon);
  for (let o = 0; o + 8 <= v.byteLength; o += 8 + v.getUint32(o + 4)) if (v.getUint32(o) === 0x4d54726b && o + 8 + v.getUint32(o + 4) > v.byteLength) throw new Error('Ce fichier est incomplet. Exporte-le ou télécharge-le de nouveau.');
  try { m = new globalThis.Midi(tampon); } catch { throw new Error('Fichier MIDI illisible ou abîmé.'); }
  const notes = m.tracks.flatMap((p) => p.notes);
  const fin = notes.reduce((x, n) => Math.max(x, n.ticks + n.durationTicks), 0);
  if (notes.length > 30000 || (m.header.ppq && fin / m.header.ppq > 12000)) throw new Error('Ce MIDI est trop long ou trop chargé pour devenir une partition.');
  if (!m.header.ppq) throw new Error('Feltro ne sait pas lire ce type de fichier MIDI. Essaie un autre fichier.');
  return m;
}

function decrireVoies(midi, roles) {
  const voies = midi.tracks
    .map((piste, i) => ({ cle: String(i), piste, nb: piste.notes.length }))
    .filter((v) => v.nb && !v.piste.instrument.percussion && v.piste.channel !== 9)
    .map((v) => ({ ...v, haut: moyenne(v.piste.notes.map((n) => n.midi)), nom: `${v.piste.name.trim() || t('Piste {n}', { n: Number(v.cle) + 1 })} (${v.nb} notes)` }));
  if (!voies.length) throw new Error('Aucune note trouvée dans ce fichier.');
  const nomme = (v, re) => re.test(v.piste.name);
  const droite = voies.filter((v) => nomme(v, /\b(right|droite|rh|md)\b/i)), gauche = voies.filter((v) => nomme(v, /\b(left|gauche|lh|mg)\b/i));
  const pianos = voies.filter((v) => v.piste.instrument.family === 'piano');
  const cibles = droite.length && gauche.length ? [...droite, ...gauche] : pianos.length ? pianos : voies;
  for (const v of voies) {
    if (!cibles.includes(v)) v.role = 'A';
    else if (droite.length && gauche.length) v.role = droite.includes(v) ? 'D' : 'G';
    else if (cibles.length === 2) v.role = v.haut === Math.max(...cibles.map((c) => c.haut)) ? 'D' : 'G';
    else v.role = 'AUTO';
    v.role = roles?.[v.cle] || v.role;
  }
  return voies;
}

function separerMains(notes) {
  notes.sort((a, b) => a.s - b.s || a.p - b.p);
  const groupes = [];
  for (const n of notes) {
    const g = groupes.at(-1);
    if (g && n.s - g[0].s < 3) g.push(n); else groupes.push([n]);
  }
  let etats = [{ cout: 0, g: 48, d: 72, choix: null }];
  for (const g of groupes) {
    g.sort((a, b) => a.p - b.p);
    const nouveaux = [];
    for (let k = 0; k <= g.length; k++) {
      const bas = g.slice(0, k).map((n) => n.p), haut = g.slice(k).map((n) => n.p);
      let local = 0;
      for (const main of [bas, haut]) if (main.length) local += Math.max(0, main.at(-1) - main[0] - 12) * 3 + Math.max(0, main.length - 5) * 10;
      for (const p of bas) local += Math.max(0, p - 60) * 0.3;
      for (const p of haut) local += Math.max(0, 60 - p) * 0.3;
      if (bas.length && haut.length) local -= Math.min(12, haut[0] - bas.at(-1)) * 0.15;
      let mieux = null;
      for (const e of etats) {
        const cout = e.cout + local + (bas.length ? Math.abs(moyenne(bas) - e.g) * 0.25 : 0) + (haut.length ? Math.abs(moyenne(haut) - e.d) * 0.25 : 0);
        if (!mieux || cout < mieux.cout) mieux = { cout, g: bas.length ? moyenne(bas) : e.g, d: haut.length ? moyenne(haut) : e.d, choix: { k, avant: e.choix } };
      }
      nouveaux.push(mieux);
    }
    etats = nouveaux;
  }
  let c = etats.reduce((a, b) => (b.cout < a.cout ? b : a)).choix;
  for (let i = groupes.length - 1; i >= 0; i--, c = c.avant) groupes[i].forEach((n, j) => { n.main = j < c.k ? 'G' : 'D'; });
}

function construireMesures(midi, fin) {
  const ppq = midi.header.ppq;
  const chiffrages = midi.header.timeSignatures.map((t) => ({ s: (t.ticks / ppq) * D, n: t.timeSignature[0], d: t.timeSignature[1] })).sort((a, b) => a.s - b.s);
  const mesures = [];
  let s = 0, actuel = { n: 4, d: 4 };
  while (s < fin - FIN || !mesures.length) {
    while (chiffrages.length && chiffrages[0].s <= s + 1) actuel = chiffrages.shift();
    let long = (actuel.n * D * 4) / actuel.d;
    if (long < 3 || !Number.isInteger(long / 3)) { actuel = { n: 4, d: 4 }; long = 96; }
    const compose = actuel.d >= 8 && actuel.n % 3 === 0 && actuel.n > 3;
    mesures.push({ s, e: s + long, n: actuel.n, d: actuel.d, temps: Math.min(long, compose ? (D * 12) / actuel.d : (D * 4) / actuel.d), compose });
    s += long;
  }
  return mesures;
}

function grillesDe(notes, mesures) {
  const temps = [];
  for (const m of mesures) for (let s = m.s; s < m.e - FIN; s += m.temps) temps.push({ s, e: Math.min(m.e, s + m.temps), m, notes: [] });
  let i = 0;
  for (const n of notes) {
    while (i + 1 < temps.length && n.s >= temps[i].e - FIN) i++;
    temps[i].notes.push(n.s - temps[i].s);
  }
  for (const t of temps) {
    const options = t.e - t.s === 24 && !t.m.compose ? [[6, 0], [8, 0.6], [3, 1], [4, 1.2]] : [[6, 0], [3, 1]];
    let mieux = null;
    for (const [g, biais] of options) {
      if (!Number.isInteger((t.e - t.s) / g)) continue;
      let cout = biais, precedent = null;
      for (const x of t.notes) {
        const c = Math.round(x / g) * g;
        cout += Math.abs(x - c) / t.notes.length;
        if (precedent && precedent.c === c && x - precedent.x > 1.5) cout += 1.5;
        precedent = { x, c };
      }
      if (!mieux || cout < mieux.cout) mieux = { g, cout };
    }
    t.g = mieux?.g ?? 3;
    t.trio = t.g === 8 || t.g === 4;
  }
  return temps;
}

function tempsDe(temps, x) {
  let bas = 0, haut = temps.length - 1;
  while (bas < haut) { const m = (bas + haut + 1) >> 1; if (temps[m].s <= x + FIN) bas = m; else haut = m - 1; }
  return temps[bas];
}

function quantifier(notes, temps) {
  const caler = (x) => { const t = tempsDe(temps, x); return Math.min(t.e, t.s + Math.round((x - t.s) / t.g) * t.g); };
  const vues = new Map();
  for (const n of notes) {
    const s = caler(n.s);
    if (s >= temps.at(-1).e) continue;
    const e = Math.max(caler(n.e), s + tempsDe(temps, s).g);
    const cle = `${s}.${n.p}`;
    if (vues.has(cle)) vues.get(cle).e = Math.max(vues.get(cle).e, e); else vues.set(cle, { p: n.p, s, e });
  }
  return [...vues.values()].sort((a, b) => a.s - b.s || a.p - b.p);
}

function enVoix(notes, temps) {
  const debuts = [...new Set(notes.map((n) => n.s))];
  const suivant = new Map(debuts.map((s, i) => [s, debuts[i + 1] ?? Infinity]));
  const derniere = new Map();
  for (const n of notes) {
    const avant = derniere.get(n.p);
    if (avant && avant.e > n.s) avant.e = n.s;
    derniere.set(n.p, n);
  }
  for (const n of notes) {
    const nx = suivant.get(n.s), ecart = nx - n.s;
    const bout = tempsDe(temps, n.e - 1).e;
    if (n.e < nx && n.e - n.s >= 12 && bout - n.e <= 6) n.e = Math.min(bout, nx);
    if (nx === Infinity) continue;
    if (n.e < nx && nx - n.e <= (ecart <= 48 ? Math.max(6, ecart / 2) : ecart / 5)) n.e = nx;
    else if (n.e > nx && n.e - nx <= Math.max(3, ecart / 4)) n.e = nx;
  }
  const voix = [[], []];
  const libre = (v, s) => !voix[v].length || voix[v].at(-1).e <= s;
  const couper = (v, s) => { const c = voix[v].at(-1); if (c && c.e > s) c.e = s; };
  const parDebut = new Map(debuts.map((s) => [s, []]));
  for (const n of notes) parDebut.get(n.s).push(n);
  for (const s of debuts) {
    const ici = parDebut.get(s);
    const fins = [...new Set(ici.map((n) => n.e))].sort((a, b) => a - b);
    const coupe = fins.length > 1 ? (fins[0] + fins.at(-1)) / 2 : Infinity;
    const lots = [ici.filter((n) => n.e <= coupe), ici.filter((n) => n.e > coupe)].filter((l) => l.length);
    const accords = lots.map((l) => ({ s, e: Math.min(...l.map((n) => n.e)), ps: l.map((n) => n.p).sort((a, b) => a - b) })).sort((a, b) => moyenne(b.ps) - moyenne(a.ps));
    if (accords.length === 2) { couper(0, s); couper(1, s); voix[0].push(accords[0]); voix[1].push(accords[1]); continue; }
    const [c] = accords;
    if (!libre(0, s)) {
      const tenu = voix[0].at(-1);
      const place = !voix[1].length || voix[1].at(-1).e <= tenu.s;
      if (moyenne(tenu.ps) < moyenne(c.ps) && place) { voix[0].pop(); voix[1].push(tenu); voix[0].push(c); }
      else if (libre(1, s)) voix[1].push(c);
      else { couper(0, s); voix[0].push(c); }
    } else voix[0].push(c);
  }
  return voix;
}

function decouper(a, b, m, temps) {
  const morceaux = [];
  while (a < b - FIN) {
    const t = tempsDe(temps, a), dans = a - t.s;
    let d = 0, trio = false;
    if (t.trio && !(dans === 0 && b >= t.e)) {
      const reste = Math.min(b, t.e) - a;
      d = [16, 12, 8, 4].find((x) => x <= reste);
      trio = true;
    } else {
      const max = b - a;
      const propre = (x) => { const f = tempsDe(temps, a + x - 1); return !f.trio || a + x === f.e; };
      if (dans === 0) {
        const l = t.e - t.s;
        d = [144, 96, 72, 48, 36, 24, 18, 12, 9, 6, 3].find((x) => x <= max && propre(x) && (x <= l || (m.compose ? x % l === 0 : x % l === 0 || x === 36)) && (x < 96 || a === m.s));
      } else {
        const r = t.e - a;
        if (max > r && !m.compose && dans === 12 && t.e - t.s === 24 && [24, 48].includes(max) && propre(max)) d = max;
        else d = [18, 12, 9, 6, 3].find((x) => x <= Math.min(max, r));
      }
    }
    if (!d) d = Math.min(b, t.e) - a;
    morceaux.push({ s: a, d, trio, t });
    a += d;
  }
  return morceaux;
}

function armure(midi, notes) {
  const poids = new Array(12).fill(0);
  for (const n of notes) poids[n.p % 12] += Math.min(48, n.e - n.s);
  const total = poids.reduce((a, b) => a + b, 0) || 1;
  const part = (f) => { let s = 0; for (let k = f - 1; k <= f + 5; k++) s += poids[(((k * 7) % 12) + 12) % 12]; return s / total; };
  const k = midi.header.keySignatures[0];
  const annoncee = k ? QUINTES[k.key] : undefined;
  if (annoncee !== undefined && (annoncee !== 0 || part(0) > 0.85)) return annoncee;
  let mieux = 0;
  for (const f of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6]) if (part(f) > part(mieux) + 0.005) mieux = f;
  return mieux;
}

function epeler(p, f) {
  for (let k = f - 3; k <= f + 8; k++) {
    if ((((k * 7) % 12) + 12) % 12 !== p % 12) continue;
    const i = k + 1;
    const lettre = LETTRES[((i % 7) + 7) % 7], alt = Math.floor(i / 7);
    const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[lettre];
    return { lettre, alt, octave: Math.round((p - base - alt) / 12) - 1 };
  }
  return null;
}
const altArmure = (lettre, f) => { const i = LETTRES.indexOf(lettre); return f > 0 ? (i < f ? 1 : 0) + (i < f - 7 ? 1 : 0) : i >= 7 + f ? -1 : 0; };

function entre(v, s, e) {
  let bas = 0, haut = v.length;
  while (bas < haut) { const m = (bas + haut) >> 1; if (v[m].e > s) haut = m; else bas = m + 1; }
  for (haut = bas; haut < v.length && v[haut].s < e; haut++);
  return v.slice(bas, haut);
}

function clefs(portee, voix, mesures) {
  let clef = portee === 1 ? 'G' : 'F';
  return mesures.map((m) => {
    const ps = voix.flatMap((v) => entre(v, m.s, m.e)).flatMap((c) => c.ps);
    if (!ps.length) return clef;
    const moy = moyenne(ps), bas = Math.min(...ps), haut = Math.max(...ps);
    if (clef === 'F' && moy >= 64 && bas >= 57) clef = 'G';
    else if (clef === 'G' && moy <= 54 && haut <= 64) clef = 'F';
    return clef;
  });
}

const echapper = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const CHAMP = 'feltro-accompagnement';
export function lireAccompagnement(xml) {
  const brut = typeof xml === 'string' && new RegExp(`<miscellaneous-field name="${CHAMP}">([\\d.,;-]*)<`).exec(xml)?.[1];
  return brut ? brut.split(';').map((n) => n.split(',').map(Number)).filter((n) => n.length === 3 && n.every(Number.isFinite)).map(([p, q, fin]) => ({ p, q, fin })) : [];
}

export function midiVersXml(midi, roles) {
  const ppq = midi.header.ppq;
  const voies = decrireVoies(midi, roles);
  const brutes = [];
  for (const v of voies) if (v.role !== 'X') for (const n of v.piste.notes) {
    brutes.push({ p: n.midi, s: (n.ticks / ppq) * D, e: ((n.ticks + n.durationTicks) / ppq) * D, main: v.role });
  }
  separerMains(brutes.filter((n) => n.main === 'AUTO'));
  const jouees = brutes.filter((n) => n.main !== 'A' && n.p >= 21 && n.p <= 108);
  if (!jouees.length) throw new Error(brutes.some((n) => n.p >= 21 && n.p <= 108) ? 'Choisis au moins une piste pour une main.' : 'Aucune note jouable au piano dans ce fichier.');
  jouees.sort((a, b) => a.s - b.s);
  const mesures = construireMesures(midi, Math.max(...jouees.map((n) => n.s)) + 1);
  const f = armure(midi, jouees);

  const portees = ['D', 'G'].map((main, i) => {
    const notes = jouees.filter((n) => n.main === main);
    const temps = grillesDe(notes, mesures);
    const voix = enVoix(quantifier(notes, temps), temps);
    return { n: i + 1, temps, voix, clefs: clefs(i + 1, voix, mesures) };
  });

  const secA = (s) => midi.header.ticksToSeconds((s / D) * ppq);
  // Pistes jouées par l'ordinateur : gardées dans le fichier, pour qu'une copie corrigée ne les perde pas.
  const suite = brutes.filter((n) => n.main === 'A').map((n) => [n.p, n.s / D, n.e / D].map((x) => Math.round(x * 1000) / 1000).join(',')).join(';');
  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<score-partwise version="4.0"><work><work-title>${echapper(midi.name || '')}</work-title></work>${suite ? `<identification><miscellaneous><miscellaneous-field name="${CHAMP}">${suite}</miscellaneous-field></miscellaneous></identification>` : ''}<part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">\n`;
  let bpmAvant = 0;
  mesures.forEach((m, k) => {
    const avant = mesures[k - 1];
    xml += `<measure number="${k + 1}">`;
    const nouveauChiffrage = !avant || avant.n !== m.n || avant.d !== m.d;
    const changees = portees.filter((p) => !k || p.clefs[k] !== p.clefs[k - 1]);
    if (nouveauChiffrage || changees.length) {
      xml += '<attributes>';
      if (!k) xml += `<divisions>${D}</divisions><key><fifths>${f}</fifths></key>`;
      if (nouveauChiffrage) xml += `<time><beats>${m.n}</beats><beat-type>${m.d}</beat-type></time>`;
      if (!k) xml += '<staves>2</staves>';
      for (const p of changees) xml += `<clef number="${p.n}"><sign>${p.clefs[k]}</sign><line>${p.clefs[k] === 'G' ? 2 : 4}</line></clef>`;
      xml += '</attributes>';
    }
    const bpm = ((m.e - m.s) / D) * 60 / Math.max(0.01, secA(m.e) - secA(m.s));
    if (Math.abs(bpm - bpmAvant) > bpmAvant * 0.02) {
      if (k) xml += `<sound tempo="${bpm.toFixed(2)}"/>`;
      else xml += `<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${Math.round(bpm)}</per-minute></metronome></direction-type><staff>1</staff><sound tempo="${bpm.toFixed(2)}"/></direction>`;
      bpmAvant = bpm;
    }
    portees.forEach((p, ip) => {
      let couches = p.voix.map((v) => entre(v, m.s, m.e));
      if (!couches[0].length && couches[1].length) couches = [couches[1], []];
      const double = couches[1].length > 0;
      const lignes = (double ? couches : couches.slice(0, 1)).map((accords, iv) => {
        const suite = [];
        let x = m.s;
        const silence = (a, b) => { for (const q of decouper(a, b, m, p.temps)) suite.push({ ...q, ps: null, cache: iv > 0 }); };
        if (!accords.length) return [{ s: m.s, d: m.e - m.s, ps: null, plein: true }];
        for (const c of accords) {
          const a = Math.max(c.s, m.s), b = Math.min(c.e, m.e);
          if (a > x) silence(x, a);
          const morceaux = decouper(a, b, m, p.temps);
          morceaux.forEach((q, i) => suite.push({ ...q, ps: c.ps, tiens: i > 0 || c.s < m.s, tient: i < morceaux.length - 1 || c.e > m.e }));
          x = b;
        }
        if (x < m.e) silence(x, m.e);
        return suite;
      });

      const etat = new Map();
      for (const q of lignes.flat().filter((q) => q.ps).sort((a, b) => a.s - b.s)) {
        q.hauteurs = q.ps.map((pitch) => {
          const h = epeler(pitch, f);
          const cle = h.lettre + h.octave;
          const courant = etat.get(cle) ?? altArmure(h.lettre, f);
          if (courant !== h.alt && !q.tiens) { h.signe = { '-2': 'flat-flat', '-1': 'flat', 0: 'natural', 1: 'sharp', 2: 'double-sharp' }[h.alt]; etat.set(cle, h.alt); }
          return h;
        });
      }

      lignes.forEach((suite, iv) => {
        if (ip || iv) xml += `<backup><duration>${m.e - m.s}</duration></backup>`;
        suite.forEach((q, i) => {
          const [type, point] = q.plein ? [] : (q.trio ? TRIOLETS : TYPES)[q.d] || ['quarter', 0];
          const liable = (o) => o && o.ps && !o.plein && o.t === q.t && LIES.includes(((o.trio ? TRIOLETS : TYPES)[o.d] || [])[0]);
          const avantLie = liable(suite[i - 1]) && liable(q), apresLie = liable(suite[i + 1]) && liable(q);
          const poutre = avantLie && apresLie ? 'continue' : avantLie ? 'end' : apresLie ? 'begin' : null;
          const debutTrio = q.trio && q.s === q.t.s, finTrio = q.trio && q.s + q.d === q.t.e;
          const commun = `<duration>${q.d}</duration>`;
          const forme = q.plein ? '' : `<type>${type}</type>${point ? '<dot/>' : ''}`;
          const modif = q.trio ? '<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes><normal-type>eighth</normal-type></time-modification>' : '';
          const crochet = debutTrio ? `<tuplet type="start" number="${iv + 1}" bracket="${poutre && !finTrio ? 'no' : 'yes'}"/>` : finTrio ? `<tuplet type="stop" number="${iv + 1}"/>` : '';
          const voix = `<voice>${ip * 4 + iv + 1}</voice>`;
          if (!q.ps) {
            xml += `<note${q.cache ? ' print-object="no"' : ''}><rest${q.plein ? ' measure="yes"' : ''}/>${commun}${voix}${forme}${modif}<staff>${p.n}</staff>${crochet ? `<notations>${crochet}</notations>` : ''}</note>`;
            return;
          }
          q.hauteurs.forEach((h, j) => {
            const liens = (q.tiens ? '<tied type="stop"/>' : '') + (q.tient ? '<tied type="start"/>' : '');
            const notations = liens + (j ? '' : crochet);
            xml += `<note>${j ? '<chord/>' : ''}<pitch><step>${h.lettre}</step>${h.alt ? `<alter>${h.alt}</alter>` : ''}<octave>${h.octave}</octave></pitch>${commun}`
              + `${q.tiens ? '<tie type="stop"/>' : ''}${q.tient ? '<tie type="start"/>' : ''}${voix}${forme}${h.signe ? `<accidental>${h.signe}</accidental>` : ''}${modif}`
              + `${double ? `<stem>${iv ? 'down' : 'up'}</stem>` : ''}<staff>${p.n}</staff>${poutre && !j ? `<beam number="1">${poutre}</beam>` : ''}${notations ? `<notations>${notations}</notations>` : ''}</note>`;
          });
        });
      });
    });
    xml += '</measure>\n';
  });
  xml += '</part></score-partwise>';
  return { xml, voies: voies.map(({ cle, nom, role }) => ({ cle, nom, role })) };
}
