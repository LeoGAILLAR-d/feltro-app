// Exemples des guides de lecture. Notes en hauteur réelle (C4 = do central) ; outils/lecture.mjs les dessine et les contrôle.
// « F#4/8. » : fa dièse, croche pointée. « + » : accord. « r/4 » : silence. « s/4 » : vide. « ~ » : liaison de prolongation. « ( » et « ) » : liaison d'expression.
// « :1 » : doigt. « !s !t !a !f » : staccato, tenuto, accent, point d'orgue. « ^D5 » : petite note. « 3[ … ] » : triolet. « | » : barre de mesure.
import fs from 'node:fs';

const FR = { C: 'do', D: 'ré', E: 'mi', F: 'fa', G: 'sol', A: 'la', B: 'si' }, SIGNE = { '#': '♯', b: '♭', '': '' };
export const nomNote = (h, l) => { const [, n, a] = h.match(/^([A-G])([#b]?)/); return (l === 'fr' ? FR[n] : n) + SIGNE[a]; };

const lettre = (x) => `<dir staff="1" tstamp="1" place="below" vgrp="1"><rend fontstyle="normal">${x}</rend></dir>`;

export const EXEMPLES = {
  // De zéro
  'lignes-sol': { sol: 'E4/4 G4/4 B4/4 D5/4 F5/4', noms: 1 },
  'interlignes-sol': { sol: 'F4/4 A4/4 C5/4 E5/4', noms: 1 },
  'lignes-fa': { fa: 'G2/4 B2/4 D3/4 F3/4 A3/4', noms: 1 },
  'interlignes-fa': { fa: 'A2/4 C3/4 E3/4 G3/4', noms: 1 },
  'do-central': { sol: 'C4/4 s/4', fa: 's/4 C4/4', noms: 1 },
  'deux-octaves': { sol: 's/4 s/4 s/4 s/4 s/4 s/4 s/4 C4/4 D4/4 E4/4 F4/4 G4/4 A4/4 B4/4 C5/4', fa: 'C3/4 D3/4 E3/4 F3/4 G3/4 A3/4 B3/4 s/4 s/4 s/4 s/4 s/4 s/4 s/4 s/4', noms: 1 },
  'clavier-octave': { clavier: ['C4', 'C5'], marques: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'] },
  'exo-portee': { sol: 'G4/4 E4/4 C5/4 F5/4 C4/4 A4/4' },
  'exo-portee-fa': { fa: 'F3/4 C3/4 A3/4 G2/4 C4/4 E3/4' },
  'reperes': { sol: 's/4 s/4 C4/4 G4/4 C5/4', fa: 'C3/4 F3/4 s/4 s/4 s/4', noms: 1 },
  'clavier-reperes': { clavier: ['C3', 'C5'], marques: ['C3', 'F3', 'C4', 'G4', 'C5'] },
  'depuis-sol': { sol: 'G4/4 A4/4 G4/4 F4/4 G4/4 B4/4 G4/4 E4/4', noms: 1 },
  'depuis-fa': { fa: 'F3/4 G3/4 F3/4 E3/4 F3/4 A3/4 F3/4 D3/4', noms: 1 },
  'exo-reperes': { sol: 'G4/4 F4/4 B4/4 C5/4 D5/4 E4/4 D4/4 E5/4' },
  'exo-reperes-fa': { fa: 'F3/4 E3/4 A3/4 C3/4 B2/4 D3/4 G3/4 B3/4' },
  'valeurs': { mesure: '4/4', sol: 'A4/1 | A4/2 A4/2 | A4/4 A4/4 A4/4 A4/4 | A4/8 A4/8 A4/8 A4/8 A4/8 A4/8 A4/8 A4/8' },
  'silences': { sol: 'r/1 r/2 r/4 r/8 r/16', espace: 0.5 },
  'compter': { mesure: '4/4', sol: 'G4/4 G4/8 A4/8 B4/4 r/4 | A4/2 G4/4 r/4', compte: { fr: '1 et 2 et 3 et 4 et', en: '1 & 2 & 3 & 4 &' } },
  'exo-rythme': { mesure: '4/4', sol: 'C4/4 E4/8 F4/8 G4/2 | A4/8 G4/8 F4/4 r/4 E4/4 | D4/2 r/2 | C4/1' },
  'deux-quatre': { mesure: '2/4', sol: 'C4/4 E4/4 | G4/8 F4/8 E4/4 | D4/4 E4/4 | C4/2', compte: { fr: '1 2', en: '1 2' } },
  'trois-quatre': { mesure: '3/4', sol: 'C4/4 E4/4 G4/4 | A4/2 G4/4 | F4/4 E4/4 D4/4 | C4/2.', compte: { fr: '1 2 3', en: '1 2 3' } },
  'ode': { mesure: '4/4', sol: 'E4/4 E4/4 F4/4 G4/4 | G4/4 F4/4 E4/4 D4/4 | C4/4 C4/4 D4/4 E4/4 | E4/4. D4/8 D4/2', compte: { fr: '1 2 3 4', en: '1 2 3 4' } },
  'anacrouse': { mesure: '3/4', levee: 1, sol: 'G4/4 | C5/4 B4/4 A4/4 | G4/2 E4/4 | F4/4 D4/4 B3/4 | C4/2', compte: { fr: '1 2 3', en: '1 2 3' } },
  'exo-mesure-a': { muet: '3/4', sol: 'E4/4 F4/8 G4/8 A4/4 | G4/2.' },
  'exo-mesure-b': { muet: '2/4', sol: 'G4/8 G4/8 E4/4 | C4/2' },
  'exo-mesure-c': { muet: '4/4', sol: 'C5/2 A4/4 F4/4 | G4/4. F4/8 E4/2' },
  // Intermédiaire
  'clavier-noires': { clavier: ['C4', 'B4'], marques: ['C#4', 'D#4', 'F#4', 'G#4', 'A#4'], double: 1 },
  'trois-signes': { sol: 'F4/4 F#4/4 s/4 B4/4 Bb4/4 s/4 F#4/4 F4/4', noms: 1 },
  'portee-alteration': { mesure: '4/4', sol: 'F#4/4 G4/4 F#4/4 A4/4 | F4/4 G4/4 A4/2', noms: 1 },
  'becarre': { mesure: '4/4', sol: 'B4/4 Bb4/4 A4/4 Bb4/4 | B4/4 C5/4 Bb4/4 B4/4', noms: 1 },
  'exo-alterations': { mesure: '4/4', sol: 'G4/4 G#4/4 A4/4 G#4/4 | G4/4 F#4/4 F#4/4 F4/4 | E4/4 Eb4/4 D4/4 Eb4/4 | E4/1' },
  'armure-dieses': { armure: 7, sol: 's/4', fa: 's/4' },
  'armure-bemols': { armure: -7, sol: 's/4', fa: 's/4' },
  'armure-sol': { armure: 1, mesure: '4/4', sol: 'G4/4 A4/4 B4/4 C5/4 | D5/4 E5/4 F#5/4 G5/4', noms: 1 },
  'armure-mim': { armure: 1, mesure: '4/4', sol: 'E4/4 G4/4 F#4/4 E4/4 | B4/4 A4/8 G4/8 F#4/4 D#4/4 | E4/1', fa: 'E3/2 A2/2 | G2/2 B2/2 | E2/1' },
  'exo-armure-a': { armure: 2, mesure: '3/4', sol: 'F#4/4 A4/4 D5/4 | C#5/4 E5/4 A4/4 | D5/2.', fa: 'D3/2. | A2/2. | D3/2.' },
  'exo-armure-b': { armure: -1, mesure: '3/4', sol: 'A4/4 D5/4 F5/4 | E5/4 C#5/4 A4/4 | D5/2.', fa: 'D3/2. | A2/2. | D3/2.' },
  'intervalles': { sol: 'C4+D4/2 C4+E4/2 C4+F4/2 C4+G4/2 C4+A4/2 C4+B4/2 C4+C5/2', paroles: { fr: ['2de', '3ce', '4te', '5te', '6te', '7e', '8ve'], en: ['2nd', '3rd', '4th', '5th', '6th', '7th', '8ve'] } },
  'pas-et-sauts': { mesure: '4/4', sol: 'C4/4 D4/4 E4/4 G4/4 | F4/4 D4/4 E4/4 C4/4', noms: 1 },
  'tierces': { sol: 'C4+E4/2 D4+F4/2 E4+G4/2 F4+A4/2 G4+B4/2' },
  'exo-intervalles': { sol: 'G4/4 B4/4 s/4 A4/4 G4/4 s/4 C4/4 G4/4 s/4 F4/4 B4/4 s/4 E4/4 C5/4 s/4 D4/4 D5/4', paires: 1 },
  'deux-mains': { mesure: '4/4', sol: 'E4/4 F4/4 G4/2 | A4/4 G4/4 F4/4 D4/4 | E4/4 G4/4 F4/4 D4/4 | C4/1', fa: 'C3/2 E3/2 | F3/2 G3/2 | C3/2 G3/2 | C3/1', compte: { fr: '1 2 3 4', en: '1 2 3 4' } },
  'mouvements': { mesure: '4/4', sol: 'C4/4 D4/4 E4/4 F4/4 | G4/4 F4/4 E4/4 D4/4 | C4/4 D4/4 E4/4 F4/4 | G4/1', fa: 'C3/4 D3/4 E3/4 F3/4 | C3/4 D3/4 E3/4 F3/4 | G3/1 | C3/1' },
  'exo-deux-mains': { mesure: '3/4', sol: 'G4/4 E4/4 C4/4 | D4/2 E4/4 | F4/4 A4/4 B4/4 | C5/2.', fa: 'C3/2. | B2/2 C3/4 | F3/2 G3/4 | C3/2.' },
  'pointees': { mesure: '4/4', sol: 'G4/2. E4/4 | G4/4. A4/8 B4/2', compte: { fr: '1 et 2 et 3 et 4 et', en: '1 & 2 & 3 & 4 &' } },
  'liaisons': { mesure: '4/4', sol: 'G4/2 G4/2~ | G4/4 (A4/4 B4/4 C5)/4 | G4/1' },
  'triolets': { espace: 0.5, mesure: '4/4', sol: 'C4/4 D4/8 E4/8 3[ F4/8 E4/8 D4/8 ] C4/4', paroles: { fr: ['1', '2', 'et', 'tri', 'o', 'let', '4'], en: ['1', '2', '&', '3', 'trip', 'let', '4'] } },
  'exo-durees': { mesure: '4/4', sol: 'E4/4. F4/8 G4/2~ | G4/4 A4/4 3[ G4/8 F4/8 E4/8 ] D4/4 | C4/2. r/4' },
  'nuances': { mesure: '4/4', sol: 'C4/4 D4/4 E4/4 F4/4 | G4/2 E4/2 | F4/4 E4/4 D4/4 B3/4 | C4/1', mei: { 0: '<dynam staff="1" tstamp="1" place="below">p</dynam><hairpin staff="1" form="cres" tstamp="2" tstamp2="0m+4.8" place="below"/>', 1: '<dynam staff="1" tstamp="1" place="below">f</dynam>', 2: '<hairpin staff="1" form="dim" tstamp="1" tstamp2="0m+4.8" place="below"/>', 3: '<dynam staff="1" tstamp="1" place="below">pp</dynam>' } },
  'articulations': { mesure: '4/4', sol: 'G4/4!s A4/4!s G4/4!t A4/4!t | G4/4!a E4/4 C4/2!f' },
  'pedale': { espace: 0.6, mesure: '4/4', sol: 'E4+G4/2 F4+A4/2 | D4+G4/2 C4+E4/2', fa: 'C3/2 F3/2 | G2/2 C3/2', mei: { 0: '<pedal staff="2" vgrp="2" dir="down" tstamp="1" place="below"/><pedal staff="2" vgrp="2" dir="up" tstamp="2.8" place="below"/><pedal staff="2" vgrp="2" dir="down" tstamp="3" place="below"/><pedal staff="2" vgrp="2" dir="up" tstamp="4.8" place="below"/>', 1: '<pedal staff="2" vgrp="2" dir="down" tstamp="1" place="below"/><pedal staff="2" vgrp="2" dir="up" tstamp="2.8" place="below"/><pedal staff="2" vgrp="2" dir="down" tstamp="3" place="below"/><pedal staff="2" vgrp="2" dir="up" tstamp="4.8" place="below"/>' } },
  'reprises': { mesure: '4/4', sol: 'C4/4 E4/4 G4/2 | A4/4 G4/4 F4/2 | E4/4 F4/4 D4/2 | E4/4 D4/4 C4/2', barres: { 0: 'left="rptstart"', 2: 'right="rptend"', 3: 'right="end"' }, fins: { 2: 1, 3: 2 }, mei: { 0: lettre('A'), 1: lettre('B'), 2: lettre('C'), 3: lettre('D') } },
  'exo-reprises': { mesure: '3/4', sol: 'G4/4 A4/4 B4/4 | C5/2. | B4/4 A4/4 F4/4 | G4/2. | E4/4 F4/4 D4/4 | C4/2.', barres: { 1: 'right="rptend"', 2: 'left="rptstart"', 4: 'right="rptend"', 5: 'right="end"' }, fins: { 4: 1, 5: 2 }, mei: { 0: lettre('A'), 1: lettre('B'), 2: lettre('C'), 3: lettre('D'), 4: lettre('E'), 5: lettre('F') } },
  'gamme-droite': { sol: 'C4/4:1 D4/4:2 E4/4:3 F4/4:1 G4/4:2 A4/4:3 B4/4:4 C5/4:5', noms: 1 },
  'gamme-gauche': { fa: 'C3/4:5 D3/4:4 E3/4:3 F3/4:2 G3/4:1 A3/4:3 B3/4:2 C4/4:1', noms: 1 },
  'cinq-doigts': { sol: 'C4/4:1 D4/4:2 E4/4:3 F4/4:4 G4/4:5', fa: 'C3/4:5 D3/4:4 E3/4:3 F3/4:2 G3/4:1' },
  'exo-doigtes': { mesure: '4/4', sol: 'G4/4:1 A4/4 B4/4 C5/4 | D5/4:5 B4/4 G4/2 | A4/4:2 B4/4 C5/4 A4/4 | G4/1:1' },
  // Avancé
  'renversements': { sol: 'C4+E4+G4/2 E4+G4+C5/2 G4+C5+E5/2', paroles: { fr: ['fondamental', '1er renv.', '2e renv.'], en: ['root position', '1st inv.', '2nd inv.'] } },
  'majeur-mineur': { sol: 'C4+E4+G4/2 D4+F4+A4/2 E4+G4+B4/2 F4+A4+C5/2 G4+B4+D5/2 A4+C5+E5/2 B4+D5+F5/2', paroles: { fr: ['do', 'ré m', 'mi m', 'fa', 'sol', 'la m', 'si dim'], en: ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim'] } },
  'enchainement': { mesure: '4/4', sol: 'C4+E4+G4/2 C4+F4+A4/2 | B3+D4+G4/2 C4+E4+G4/2', fa: 'C3/2 F3/2 | G3/2 C3/2' },
  'accords-brises': { mesure: '4/4', sol: 'E4/2 G4/2 | F4/2 D4/2 | C4/1', fa: 'C3/8 G3/8 E3/8 G3/8 C3/8 G3/8 E3/8 G3/8 | B2/8 G3/8 D3/8 G3/8 B2/8 G3/8 D3/8 G3/8 | C3+E3+G3/1' },
  'exo-accords': { sol: 'F4+A4+C5/2 D4+G4+B4/2 C4+E4+A4/2 B3+D4+G4/2 A4+D5+F5/2' },
  'six-huit': { mesure: '6/8', sol: 'C4/8 E4/8 G4/8 A4/4 G4/8 | F4/4. D4/4. | E4/8 F4/8 D4/8 C4/4.', compte: { fr: '1 2 3 4 5 6', en: '1 2 3 4 5 6' } },
  'six-contre-trois-a': { mesure: '3/4', sol: 'C4/8 E4/8 G4/8 E4/8 G4/8 E4/8' },
  'six-contre-trois-b': { mesure: '6/8', sol: 'C4/8 E4/8 G4/8 E4/8 G4/8 E4/8' },
  'syncopes': { mesure: '4/4', sol: 'E4/8 G4/4 G4/8 A4/4 G4/4 | E4/4 G4/4 A4/4 C5/4~ | C5/4 A4/4 G4/2', compte: { fr: '1 et 2 et 3 et 4 et', en: '1 & 2 & 3 & 4 &' } },
  'contretemps': { mesure: '2/4', sol: 'r/8 E4+G4/8 r/8 E4+G4/8 | r/8 F4+A4/8 r/8 D4+F4/8 | E4+G4/2', fa: 'C3/4 G3/4 | F3/4 G3/4 | C3/2', compte: { fr: '1 et 2 et', en: '1 & 2 &' } },
  'exo-syncopes': { mesure: '4/4', sol: 'C4/8 E4/4 G4/8 F4/8 E4/8 D4/4~ | D4/8 E4/8 F4/4 E4/2 | r/8 G4/8 r/8 F4/8 E4/4 C4/4' },
  'deux-voix': { mesure: '4/4', sol: ['E5/4 D5/4 C5/4 D5/4 | E5/2 D5/2 | C5/1', 'C5/2 G4/2 | G4/4 A4/4 B4/2 | E4/1'] },
  'note-tenue': { mesure: '3/4', sol: ['B4/2. | C5/2. | B4/2.', 'r/8 D4/8 G4/8 D4/8 G4/8 D4/8 | r/8 E4/8 G4/8 E4/8 G4/8 E4/8 | r/8 D4/8 G4/4 G4/4'], armure: 1, fa: 'G3/2. | C3/2. | G2/2.' },
  'exo-voix': { mesure: '4/4', sol: ['G4/2. A4/4 | B4/2 C5/2', 'E4/4 D4/4 C4/4 F4/4 | D4/4 G4/4 E4/2'] },
  'ornements-signes': { espace: 0.4, sol: 'C5/2 s/8 C5/2 s/8 C5/2 s/8 C5/2', orne: ['<trill/>', '<mordent form="upper"/>', '<mordent form="lower"/>', '<turn/>'], paroles: { fr: ['trille', 'mordant sup.', 'mordant inf.', 'gruppetto'], en: ['trill', 'upper mordent', 'lower mordent', 'turn'] } },
  'ornements-joues': { mesure: '4/4', sol: 'D5/16 C5/16 D5/16 C5/16 D5/16 C5/16 D5/16 C5/16 C5/32 D5/32 C5/16~ C5/8 C5/32 B4/32 C5/16~ C5/8 | D5/16 C5/16 B4/16 C5/16 C5/4 r/2' },
  'petites-notes': { mesure: '4/4', sol: '^B4 C5/4 D5/4 ^^D5 C5/2 | C5/4 D5/4 D5/4 C5/4' },
  'arpege': { mesure: '4/4', sol: 'C4+E4+G4+C5/2 F4+A4+C5/2', arpeges: 1 },
  'exo-ornements': { mesure: '3/4', sol: 'G4/4 A4/4 B4/4 | A4/2.', mei: { 0: '<mordent form="lower" staff="1" tstamp="1"/><mordent form="upper" staff="1" tstamp="2"/><turn staff="1" tstamp="3"/>' } },
  'dechiffrer': { armure: 1, mesure: '3/4', sol: 'B4/4 A4/4 G4/4 | A4/4 F#4/4 D4/4 | G4/4 A4/8 B4/8 C5/4 | B4/2. | B4/4 A4/4 G4/4 | A4/4 F#4/4 D4/4 | E4/4 F#4/4 A4/4 | G4/2.', fa: 'G3/2. | D3/2. | E3/2 C3/4 | G3/2. | G3/2. | D3/2. | C3/2 D3/4 | G2/2.', numeros: 1 },
  'motifs': { armure: 1, mesure: '3/4', sol: 'G4/4 B4/4 D5/4 | D5/8 C5/8 B4/8 A4/8 G4/4 | A4/8 B4/8 C5/4 A4/4 | G4/2.' },
  // Parcours
  'test-niveau': { armure: 2, mesure: '6/8', sol: 'D4/8 F#4/8 A4/8 D5/4. | C#5/8 B4/8 A4/8 F#4/4.', fa: 'D3+F#3+A3/4. D3+F#3+B3/4. | C#3+E3+A3/4. D3+F#3+A3/4.' },
};

const traduit = (x) => !!(x.noms || x.paroles || x.compte || x.clavier);
export const fichierDe = (nom, l) => `${nom}${traduit(EXEMPLES[nom]) ? `-${l}` : ''}.svg`;
const jetons = (nom, main) => [EXEMPLES[nom][main]].flat()[0].split(/\s+/).filter((x) => /^\(?\^{0,2}[A-G]/.test(x));
const hauteurs = (x) => [...x.split('/')[0].matchAll(/[A-G][#b]?\d/g)].map((y) => y[0]);
const rang = (h) => 'CDEFGAB'.indexOf(h[0]) + 7 * Number(h.at(-1));

/** Les noms des notes d'un exemple, pour les réponses : ils viennent de la même source que le dessin. */
export const noms = (nom, l, main = 'sol') => [EXEMPLES[nom][main]].flat()[0].split('|').map((m) => m.split(/\s+/).filter((x) => /^\(?[A-G]/.test(x)).map((x) => hauteurs(x).map((h) => nomNote(h, l)).join('-')).join(', ')).join(' | ');
/** Les intervalles, note à note, d'un exemple écrit par paires. */
export const ecarts = (nom) => { const n = jetons(nom, 'sol').map((x) => rang(hauteurs(x)[0])); return n.flatMap((x, i) => (i % 2 ? [Math.abs(x - n[i - 1]) + 1] : [])); };

/** La figure d'un exemple. Le texte de remplacement décrit ce que l'image montre. */
export const figure = (b, l, nom, alt) => {
  const f = fichierDe(nom, l), [, , w, h] = fs.readFileSync(new URL(`./images/lecture/${f}`, import.meta.url), 'utf8').match(/viewBox="([^"]*)"/)[1].split(/\s+/).map(Number);
  return `<figure class="portee juste"><div tabindex="0" role="group" aria-label="${l === 'fr' ? 'Exemple' : 'Example'}"><img src="${b}images/lecture/${f}" width="${Math.round(w)}" height="${Math.round(h)}" loading="lazy" alt="${alt}"></div></figure>`;
};
