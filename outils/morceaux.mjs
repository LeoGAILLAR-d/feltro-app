import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url)), option = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : path.resolve(process.argv[i + 1]); };
const SEUL = option('--lot'), SORTIE = option('--vers') ?? path.join(ICI, '../public/morceaux'), LOTS = path.join(ICI, 'lots');
const VALEURS = { 1: 'whole', 2: 'half', 4: 'quarter', 8: 'eighth', 16: '16th' };
const fois = (n, s) => Array(n).fill(s).join(' ');
const bach = [
  'C4 E4 G4 C5 E5', 'C4 D4 A4 D5 F5', 'B3 D4 G4 D5 F5', 'C4 E4 G4 C5 E5', 'C4 E4 A4 E5 A5', 'C4 D4 F#4 A4 D5', 'B3 D4 G4 D5 G5', 'B3 C4 E4 G4 C5',
  'A3 C4 E4 G4 C5', 'D3 A3 D4 F#4 C5', 'G3 B3 D4 G4 B4', 'G3 Bb3 E4 G4 C#5', 'F3 A3 D4 A4 D5', 'F3 Ab3 D4 F4 B4', 'E3 G3 C4 G4 C5', 'E3 F3 A3 C4 F4',
  'D3 F3 A3 C4 F4', 'G2 D3 G3 B3 F4', 'C3 E3 G3 C4 E4', 'C3 G3 Bb3 C4 E4', 'F2 F3 A3 C4 E4', 'F#2 C3 A3 C4 Eb4', 'Ab2 F3 B3 C4 D4', 'G2 F3 G3 B3 D4',
  'G2 E3 G3 C4 E4', 'G2 D3 G3 C4 F4', 'G2 D3 G3 B3 F4', 'G2 Eb3 A3 C4 F#4', 'G2 E3 G3 C4 G4', 'G2 D3 G3 C4 F4', 'G2 D3 G3 B3 F4', 'C2 C3 G3 Bb3 E4',
].map((l) => l.split(' '));
const arpege = (r, q, o) => `${r}:4 ${q}:8 ${o}:4.`;

const MORCEAUX = [
  { f: 'premiers-pas', titre: 'Premiers pas', en: 'First steps', auteur: 'Feltro', niveau: 1, tempo: 80, mesure: [4, 4], armure: 0,
    d: 'C4:4=1 D4:4=2 E4:4=3 F4:4=4 | G4:2=5 E4:2=3 | F4:4 E4:4 D4:4 E4:4 | C4:1 | r:1 | r:1 | C4:4=1 E4:4 G4:4 E4:4 | [C4 E4]:1',
    g: 'r:1 | r:1 | r:1 | r:1 | C3:4=5 D3:4=4 E3:4=3 F3:4=2 | G3:2=1 E3:2=3 | C3:2 G3:2 | C3:1' },
  { f: 'au-clair-de-la-lune', titre: 'Au clair de la lune', en: 'Au clair de la lune', auteur: 'Traditionnel', niveau: 1, tempo: 104, mesure: [4, 4], armure: 0,
    d: 'C5:4=3 C5:4 C5:4 D5:4 | E5:2 D5:2 | C5:4 E5:4 D5:4 D5:4 | C5:1 | C5:4 C5:4 C5:4 D5:4 | E5:2 D5:2 | C5:4 E5:4 D5:4 D5:4 | C5:1 | D5:4=5 D5:4 D5:4 D5:4 | A4:2=2 A4:2 | D5:4 C5:4 B4:4 A4:4 | G4:1=1 | C5:4=3 C5:4 C5:4 D5:4 | E5:2 D5:2 | C5:4 E5:4 D5:4 D5:4 | C5:1',
    g: 'C3:1=5 | C3:2 G3:2=1 | C3:2 G3:2 | C3:1 | C3:1 | C3:2 G3:2 | C3:2 G3:2 | C3:1 | G3:1=1 | F3:1=2 | D3:1=4 | G3:1 | C3:1=5 | C3:2 G3:2 | C3:2 G3:2 | C3:1' },
  { f: 'frere-jacques', titre: 'Frère Jacques', en: 'Frère Jacques', auteur: 'Traditionnel', niveau: 1, tempo: 108, mesure: [4, 4], armure: 0,
    d: 'C5:4=1 D5:4 E5:4 C5:4 | C5:4 D5:4 E5:4 C5:4 | E5:4=3 F5:4 G5:2 | E5:4 F5:4 G5:2 | G5:8=4 A5:8=5 G5:8 F5:8 E5:4 C5:4 | G5:8 A5:8 G5:8 F5:8 E5:4 C5:4 | C5:4=2 G4:4=1 C5:2 | C5:4 G4:4 C5:2',
    g: fois(7, 'C3:2 G3:2 |') + ' C3:2 C3:2' },
  { f: 'ah-vous-dirai-je-maman', titre: 'Ah ! vous dirai-je, maman', en: 'Twinkle, twinkle, little star', auteur: 'Traditionnel', niveau: 1, tempo: 112, mesure: [4, 4], armure: 0,
    d: ['C5:4=1 C5:4 G5:4=4 G5:4 | A5:4=5 A5:4 G5:2 | F5:4=4 F5:4 E5:4=3 E5:4 | D5:4=2 D5:4 C5:2=1', 'G5:4=5 G5:4 F5:4 F5:4 | E5:4 E5:4 D5:2 | G5:4 G5:4 F5:4 F5:4 | E5:4 E5:4 D5:2', 'C5:4=1 C5:4 G5:4=4 G5:4 | A5:4=5 A5:4 G5:2 | F5:4=4 F5:4 E5:4=3 E5:4 | D5:4=2 D5:4 C5:2=1'].join(' | '),
    g: ['C3:4 C4:4 E4:4 C4:4 | F4:4 C4:4 E4:4 C4:4 | D4:4 B3:4 C4:4 A3:4 | F3:4 G3:4 C3:2', 'E4:4 C4:4 D4:4 B3:4 | C4:4 G3:4 B3:4 G3:4 | E4:4 C4:4 D4:4 B3:4 | C4:4 G3:4 B3:4 G3:4', 'C3:4 C4:4 E4:4 C4:4 | F4:4 C4:4 E4:4 C4:4 | D4:4 B3:4 C4:4 A3:4 | F3:4 G3:4 C3:2'].join(' | ') },
  { f: 'ode-a-la-joie', titre: 'Ode à la joie', en: 'Ode to Joy', auteur: 'Ludwig van Beethoven', niveau: 1, tempo: 112, mesure: [4, 4], armure: 0,
    d: 'E4:4=3 E4:4 F4:4 G4:4 | G4:4 F4:4 E4:4 D4:4 | C4:4=1 C4:4 D4:4 E4:4 | E4:4. D4:8 D4:2 | E4:4 E4:4 F4:4 G4:4 | G4:4 F4:4 E4:4 D4:4 | C4:4 C4:4 D4:4 E4:4 | D4:4. C4:8 C4:2 | D4:4=2 D4:4 E4:4 C4:4 | D4:4 E4:8 F4:8 E4:4 C4:4 | D4:4 E4:8 F4:8 E4:4 D4:4 | C4:4=2 D4:4=3 G3:2=1 | E4:4=3 E4:4 F4:4 G4:4 | G4:4 F4:4 E4:4 D4:4 | C4:4 C4:4 D4:4 E4:4 | D4:4. C4:8 C4:2',
    g: 'C3:1=2 | G2:1=5 | C3:1 | C3:2 G2:2 | C3:1 | G2:1 | C3:1 | G2:2 C3:2 | G2:1 | G2:1 | G2:1 | C3:2 G2:2 | C3:1 | G2:1 | C3:1 | G2:2 C3:2' },
  { f: 'jingle-bells', titre: 'Jingle Bells', en: 'Jingle Bells', auteur: 'James Pierpont', niveau: 1, tempo: 132, mesure: [4, 4], armure: 0,
    d: 'E4:4=3 E4:4 E4:2 | E4:4 E4:4 E4:2 | E4:4 G4:4=5 C4:4.=1 D4:8 | E4:1 | F4:4 F4:4 F4:4. F4:8 | F4:4 E4:4 E4:4 E4:8 E4:8 | E4:4 D4:4 D4:4 E4:4 | D4:2 G4:2 | E4:4 E4:4 E4:2 | E4:4 E4:4 E4:2 | E4:4 G4:4 C4:4. D4:8 | E4:1 | F4:4 F4:4 F4:4. F4:8 | F4:4 E4:4 E4:4 E4:8 E4:8 | G4:4 G4:4 F4:4 D4:4 | C4:1',
    g: '[C3 E3 G3]:1 | [C3 E3 G3]:1 | [C3 E3 G3]:1 | [C3 E3 G3]:1 | [C3 F3 A3]:1 | [C3 E3 G3]:1 | [B2 F3 G3]:1 | [B2 F3 G3]:1 | [C3 E3 G3]:1 | [C3 E3 G3]:1 | [C3 E3 G3]:1 | [C3 E3 G3]:1 | [C3 F3 A3]:1 | [C3 E3 G3]:1 | [B2 F3 G3]:1 | [C3 E3 G3]:1' },
  { f: 'douce-nuit', titre: 'Douce nuit', en: 'Silent Night', auteur: 'Franz Xaver Gruber', niveau: 2, tempo: 66, mesure: [6, 8], armure: 0,
    d: 'G4:8. A4:16 G4:8 E4:4. | G4:8. A4:16 G4:8 E4:4. | D5:4 D5:8 B4:4. | C5:4 C5:8 G4:4. | A4:4 A4:8 C5:8. B4:16 A4:8 | G4:8. A4:16 G4:8 E4:4. | A4:4 A4:8 C5:8. B4:16 A4:8 | G4:8. A4:16 G4:8 E4:4. | D5:4 D5:8 F5:8. D5:16 B4:8 | C5:4. E5:4. | C5:8. G4:16 E4:8 G4:8. F4:16 D4:8 | C4:2.',
    g: ['C', 'C', 'G', 'C', 'F', 'C', 'F', 'C', 'G', 'C', 'CG'].map((a) => a.split('').map((x) => ({ C: 'C3:8 E3:8 G3:8', G: 'B2:8 F3:8 G3:8', F: 'F2:8 C3:8 A3:8' })[x]).join(' ')).map((m) => (m.split(' ').length === 3 ? `${m} ${m}` : m)).join(' | ') + ' | [C3 G3]:2.' },
  { f: 'amazing-grace', titre: 'Amazing Grace', en: 'Amazing Grace', auteur: 'Traditionnel', niveau: 2, tempo: 84, mesure: [3, 4], armure: 1, levee: true,
    d: 'D4:4 | G4:2 B4:8 G4:8 | B4:2 A4:4 | G4:2 E4:4 | D4:2 D4:4 | G4:2 B4:8 G4:8 | B4:2 A4:4 | D5:2.~ | D5:2 B4:4 | D5:2 B4:8 G4:8 | B4:2 A4:4 | G4:2 E4:4 | D4:2 D4:4 | G4:2 B4:8 G4:8 | B4:2 A4:4 | G4:2.~ | G4:2',
    g: 'r:4 | ' + 'GGCGGEDDGGCGGDG'.split('').map((a) => ({ G: 'G2:4 D3:4 B3:4', C: 'C3:4 G3:4 C4:4', E: 'E2:4 B2:4 G3:4', D: 'D3:4 F#3:4 A3:4' })[a]).join(' | ') + ' | [G2 D3 G3]:2' },
  { f: 'greensleeves', titre: 'Greensleeves', en: 'Greensleeves', auteur: 'Traditionnel', niveau: 2, tempo: 96, mesure: [6, 8], armure: 0, levee: true,
    d: 'A4:8 | C5:4 D5:8 E5:8. F5:16 E5:8 | D5:4 B4:8 G4:8. A4:16 B4:8 | C5:4 A4:8 A4:8. G#4:16 A4:8 | B4:4 G#4:8 E4:4 A4:8 | C5:4 D5:8 E5:8. F5:16 E5:8 | D5:4 B4:8 G4:8. A4:16 B4:8 | C5:8. B4:16 A4:8 G#4:8. F#4:16 G#4:8 | A4:4. A4:4. | G5:4. G5:8. F#5:16 E5:8 | D5:4 B4:8 G4:8. A4:16 B4:8 | C5:4 A4:8 A4:8. G#4:16 A4:8 | B4:4 G#4:8 E4:4. | G5:4. G5:8. F#5:16 E5:8 | D5:4 B4:8 G4:8. A4:16 B4:8 | C5:8. B4:16 A4:8 G#4:8. F#4:16 G#4:8 | A4:2.',
    g: ['r:8', ...['A2 E3 A3', 'G2 D3 G3', 'F2 C3 A3', 'E2 B2 G#3', 'A2 E3 A3', 'G2 D3 G3', 'E2 B2 G#3', 'A2 E3 A3', 'C3 G3 C4', 'G2 D3 G3', 'F2 C3 A3', 'E2 B2 G#3', 'C3 G3 C4', 'G2 D3 G3', 'E2 B2 G#3'].map((a) => arpege(...a.split(' '))), '[A2 E3]:2.'].join(' | ') },
  { f: 'canon-pachelbel', titre: 'Canon en ré', en: 'Canon in D', auteur: 'Johann Pachelbel, arrangement Feltro', niveau: 3, tempo: 72, mesure: [4, 4], armure: 2,
    d: ['F#5:2 E5:2 | D5:2 C#5:2 | B4:2 A4:2 | B4:2 C#5:2', '[D5 F#5]:2 [C#5 E5]:2 | [B4 D5]:2 [A4 C#5]:2 | [G4 B4]:2 [F#4 A4]:2 | [G4 B4]:2 [A4 C#5]:2', 'F#5:4 D5:4 E5:4 C#5:4 | D5:4 B4:4 C#5:4 A4:4 | B4:4 G4:4 A4:4 F#4:4 | B4:4 G4:4 C#5:4 E5:4',
      'A5:8 F#5:16 G5:16 A5:8 F#5:16 G5:16 A5:16 A4:16 B4:16 C#5:16 D5:16 E5:16 F#5:16 G5:16 | F#5:8 D5:16 E5:16 F#5:8 F#4:16 G4:16 A4:16 B4:16 A4:16 G4:16 A4:16 F#4:16 G4:16 A4:16 | G4:8 B4:16 A4:16 G4:8 F#4:16 E4:16 F#4:16 E4:16 D4:16 E4:16 F#4:16 G4:16 A4:16 B4:16 | G4:8 B4:16 A4:16 B4:8 C#5:16 D5:16 A4:16 B4:16 C#5:16 D5:16 E5:16 F#5:16 G5:16 A5:16', '[D5 F#5 A5]:1'].join(' | '),
    g: Array(4).fill('D3:2 A2:2 | B2:2 F#2:2 | G2:2 D3:2 | G2:2 A2:2').join(' | ') + ' | [D2 D3]:1' },
  { f: 'gymnopedie-1', titre: 'Gymnopédie n° 1 (début)', en: 'Gymnopédie No. 1 (opening)', auteur: 'Erik Satie', niveau: 3, tempo: 70, mesure: [3, 4], armure: 2,
    d: 'r:2. | r:2. | r:2. | r:2. | r:4 F#5:4 A5:4 | G5:4 F#5:4 C#5:4 | B4:4 C#5:4 D5:4 | A4:2. | F#4:2.~ | F#4:2.~ | F#4:2.~ | F#4:2.',
    g: [...Array(4).fill('G2:4 [B3 D4 F#4]:2 | D2:4 [A3 C#4 F#4]:2'), ...Array(2).fill('G2:4 [B3 D4]:2 | D2:4 [A3 C#4]:2')].join(' | ') },
  { f: 'lettre-a-elise', titre: 'Lettre à Élise (premier thème)', en: 'Für Elise (first theme)', auteur: 'Ludwig van Beethoven', niveau: 3, tempo: 66, mesure: [3, 8], armure: 0, levee: true,
    d: 'E5:16 D#5:16 | E5:16 D#5:16 E5:16 B4:16 D5:16 C5:16 | A4:8 r:16 C4:16 E4:16 A4:16 | B4:8 r:16 E4:16 G#4:16 B4:16 | C5:8 r:16 E4:16 E5:16 D#5:16 | E5:16 D#5:16 E5:16 B4:16 D5:16 C5:16 | A4:8 r:16 C4:16 E4:16 A4:16 | B4:8 r:16 E4:16 C5:16 B4:16 | A4:4.',
    g: 'r:8 | r:4. | A2:16 E3:16 A3:16 r:8. | E2:16 E3:16 G#3:16 r:8. | A2:16 E3:16 A3:16 r:8. | r:4. | A2:16 E3:16 A3:16 r:8. | E2:16 E3:16 G#3:16 r:8. | A2:16 E3:16 A3:16 r:8.' },
  { f: 'prelude-en-do', titre: 'Prélude en do majeur, BWV 846', en: 'Prelude in C major, BWV 846', auteur: 'Johann Sebastian Bach', niveau: 3, tempo: 66, mesure: [4, 4], armure: 0,
    d: [...bach.map(([, , c, d, e]) => fois(2, `r:8 ${fois(2, `${c}:16 ${d}:16 ${e}:16`)}`)),
      'r:8 F3:16 A3:16 C4:16 F4:16 C4:16 A3:16 C4:16 A3:16 F3:16 A3:16 F3:16 D3:16 F3:16 D3:16', 'r:8 G4:16 B4:16 D5:16 F5:16 D5:16 B4:16 D5:16 B4:16 G4:16 B4:16 D4:16 F4:16 E4:16 D4:16', '[E4 G4 C5]:1'].join(' | '),
    g: [...bach.map(([, b]) => fois(2, `r:16 ${b}:8.~ ${b}:4`)), 'r:16 C3:8.~ C3:4~ C3:2', 'r:16 B2:8.~ B2:4~ B2:2', 'C3:1'].join(' | '),
    g2: [...bach.map(([a]) => fois(2, `${a}:2`)), 'C2:1', 'C2:1', 'C2:1'].join(' | ') },
];

const LETTRES = 'FCGDAEB';
const DEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const lireNote = (s) => { const [, l, a, o] = /^([A-G])(#|b)?(\d)$/.exec(s) || (() => { throw new Error(`note ${s}`); })(); return { l, alt: a === '#' ? 1 : a === 'b' ? -1 : 0, o: Number(o) }; };
function lireVoix(texte) {
  return texte.split('|').map((m) => (m.trim().match(/(\[[^\]]+\]|\S+?):\d+\.?~?(=\d)?/g) || []).map((mot) => {
    const [, hauteurs, v, point, lien, doigt] = /^(\[[^\]]+\]|[^:]+):(\d+)(\.?)(~?)(?:=(\d))?$/.exec(mot);
    return { notes: hauteurs === 'r' ? [] : hauteurs.replace(/[[\]]/g, '').split(' ').map(lireNote), v: Number(v), point: !!point, lien: !!lien, doigt, d: (192 / v) * (point ? 1.5 : 1) };
  }));
}
const echapper = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function graver(m) {
  const [n, u] = m.mesure, pleine = (192 / u) * n;
  const armure = Object.fromEntries([...LETTRES].map((l, i) => [l, m.armure > 0 && i < m.armure ? 1 : m.armure < 0 && 6 - i < -m.armure ? -1 : 0]));
  const voix = [{ portee: 1, num: 1, mesures: lireVoix(m.d) }, ...(m.d2 ? [{ portee: 1, num: 2, mesures: lireVoix(m.d2) }] : []), { portee: 2, num: 5, mesures: lireVoix(m.g) }, ...(m.g2 ? [{ portee: 2, num: 6, mesures: lireVoix(m.g2) }] : [])];
  const nb = voix[0].mesures.length;
  for (const v of voix) {
    if (v.mesures.length !== nb) throw new Error(`${m.f} : ${v.mesures.length} mesures en voix ${v.num}, ${nb} attendues`);
    v.mesures.forEach((x, k) => { const d = x.reduce((t, e) => t + e.d, 0); if (d !== pleine && !(m.levee && (k === 0 || k === nb - 1) && d === voix[0].mesures[k].reduce((t, e) => t + e.d, 0))) throw new Error(`${m.f} mesure ${k + 1} voix ${v.num} : ${d} au lieu de ${pleine}`); });
  }
  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<score-partwise version="4.0"><work><work-title>${echapper(m.titre)}</work-title></work><identification><creator type="composer">${echapper(m.auteur)}</creator><rights>Œuvre du domaine public, gravure Feltro</rights></identification><part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list><part id="P1">`;
  const groupe = u === 8 ? 72 : 48;
  const tenus = new Map();
  for (let k = 0; k < nb; k++) {
    xml += `\n<measure number="${m.levee ? k : k + 1}"${m.levee && k === 0 ? ' implicit="yes"' : ''}>`;
    if (!k) xml += `<attributes><divisions>48</divisions><key><fifths>${m.armure}</fifths></key><time><beats>${n}</beats><beat-type>${u}</beat-type></time><staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2">${m.aigu ? '<sign>G</sign><line>2</line>' : '<sign>F</sign><line>4</line>'}</clef></attributes><direction placement="above"><direction-type><metronome>${u === 8 && n === 6 ? `<beat-unit>quarter</beat-unit><beat-unit-dot/><per-minute>${Math.round(m.tempo / 1.5)}</per-minute>` : `<beat-unit>quarter</beat-unit><per-minute>${m.tempo}</per-minute>`}</metronome></direction-type><staff>1</staff><sound tempo="${m.tempo}"/></direction>`;
    if (m.aigu && k === m.aigu) xml += '<attributes><clef number="2"><sign>F</sign><line>4</line></clef></attributes>'; // aigu : mesures du bas en clé de sol avant le retour en clé de fa
    const etats = [new Map(), new Map()];
    let ecoule = 0;
    const deux = m.d2 && voix[1].mesures[k].some((e) => e.notes.length);
    voix.forEach((v, iv) => {
      const tige = v.num === 1 ? deux && 'up' : v.num === 2 ? 'down' : m.g2 && (v.num === 6 ? 'down' : 'up');
      if (iv) xml += `<backup><duration>${ecoule}</duration></backup>`;
      ecoule = 0;
      const suite = v.mesures[k];
      let t = 0;
      const pos = suite.map((e) => { const p = t; t += e.d; return p; });
      const decal = m.levee && !k ? pleine - t : 0;
      const g = (i) => Math.floor((pos[i] + decal) / groupe);
      const liee = (i, j) => suite[j] && suite[i].v >= 8 && suite[j].v >= 8 && suite[i].notes.length && suite[j].notes.length && g(i) === g(j);
      suite.forEach((e, i) => {
        const forme = `<type>${VALEURS[e.v]}</type>${e.point ? '<dot/>' : ''}`;
        if (!e.notes.length) { xml += `<note${v.num === 2 ? ' print-object="no"' : ''}><rest${e.d === pleine ? ' measure="yes"' : ''}/><duration>${e.d}</duration><voice>${v.num}</voice>${e.d === pleine ? '' : forme}<staff>${v.portee}</staff></note>`; return; }
        const avant = liee(i - 1 < 0 ? i : i - 1, i) && i > 0, apres = liee(i, i + 1);
        let poutre = '';
        if (avant || apres) {
          poutre = `<beam number="1">${avant && apres ? 'continue' : avant ? 'end' : 'begin'}</beam>`;
          if (e.v === 16) { const a = avant && suite[i - 1].v === 16, b = apres && suite[i + 1].v === 16; poutre += `<beam number="2">${a && b ? 'continue' : a ? 'end' : b ? 'begin' : avant ? 'backward hook' : 'forward hook'}</beam>`; }
        }
        e.notes.forEach((h, j) => {
          const cle = h.l + h.o, id = `${v.num}.${cle}`, etat = etats[v.portee - 1];
          const tenue = tenus.get(id) === h.alt;
          tenus.delete(id);
          let signe = '';
          if (!tenue && (etat.get(cle) ?? armure[h.l]) !== h.alt) { signe = `<accidental>${{ '-1': 'flat', 0: 'natural', 1: 'sharp' }[h.alt]}</accidental>`; etat.set(cle, h.alt); }
          if (e.lien) tenus.set(id, h.alt);
          const liens = (tenue ? '<tied type="stop"/>' : '') + (e.lien ? '<tied type="start"/>' : '');
          const doigt = e.doigt && !j ? `<technical><fingering>${e.doigt}</fingering></technical>` : '';
          xml += `<note>${j ? '<chord/>' : ''}<pitch><step>${h.l}</step>${h.alt ? `<alter>${h.alt}</alter>` : ''}<octave>${h.o}</octave></pitch><duration>${e.d}</duration>${tenue ? '<tie type="stop"/>' : ''}${e.lien ? '<tie type="start"/>' : ''}<voice>${v.num}</voice>${forme}${signe}${tige ? `<stem>${tige}</stem>` : ''}<staff>${v.portee}</staff>${j ? '' : poutre}${liens || doigt ? `<notations>${liens}${doigt}</notations>` : ''}</note>`;
        });
      });
      ecoule = t;
    });
    if (k === nb - 1) xml += '<barline location="right"><bar-style>light-heavy</bar-style></barline>';
    xml += '</measure>';
  }
  return `${xml}</part></score-partwise>\n`;
}

const TEINTES = { 'joyeux-anniversaire': 'rouge', 'a-la-claire-fontaine': 'terre', 'when-the-saints': 'petrole', 'sur-le-pont-d-avignon': 'bleu', 'largo-nouveau-monde': 'prune', 'mon-beau-sapin': 'vert', 'berceuse-brahms': 'bleu', 'scarborough-fair': 'rouge', 'lac-des-cygnes': 'petrole', 'habanera-carmen': 'rouge', 'antre-du-roi-de-la-montagne': 'terre', 'beau-danube-bleu': 'bleu', 'sonate-clair-de-lune': 'bleu', 'prelude-chopin-mi-mineur': 'prune', 'the-entertainer': 'terre', 'marche-turque': 'rouge', 'clair-de-lune-debussy': 'petrole', 'nocturne-op9-2': 'prune', 'fantaisie-impromptu': 'terre' };
const charger = async (f) => (await import(pathToFileURL(f).href)).default;
const lots = SEUL ? [await charger(SEUL)] : await Promise.all((fs.existsSync(LOTS) ? fs.readdirSync(LOTS) : []).filter((f) => f.endsWith('.mjs')).sort().map((f) => charger(path.join(LOTS, f))));
const ecrire = (m) => { fs.writeFileSync(path.join(SORTIE, `${m.f}.musicxml`), graver(m)); return { fichier: `${m.f}.musicxml`, titre: m.titre, en: m.en, auteur: m.auteur, niveau: m.niveau, ...(TEINTES[m.f] && { feutre: TEINTES[m.f] }) }; };
fs.mkdirSync(SORTIE, { recursive: true });
if (SEUL) {
  for (const m of lots.flat()) { ecrire(m); console.log(m.f, lireVoix(m.d).length, 'mesures'); }
} else {
  const index = path.join(SORTIE, 'index.json'), avant = fs.existsSync(index) ? JSON.parse(fs.readFileSync(index, 'utf8')) : [];
  const menuet = { fichier: 'menuet-en-sol.musicxml', titre: 'Menuet en sol majeur', en: 'Minuet in G major', auteur: 'Christian Petzold', niveau: 2 };
  const liste = [...MORCEAUX.map(ecrire), menuet, ...lots.flat().map(ecrire)].map((m) => ({ ...avant.find((x) => x.fichier === m.fichier), ...m })).sort((a, b) => a.niveau - b.niveau);
  fs.writeFileSync(index, `[\n${liste.map((l) => `  ${JSON.stringify(l)}`).join(',\n')}\n]\n`);
  console.log(`${liste.length} morceaux écrits`);
}
