const fois = (n, s) => Array(n).fill(s).join(' | ');
const suite = (...m) => m.join(' | ');

const cygne = [
  'F#5:2=5 B4:8=1 C#5:8 D5:8 E5:8',
  'F#5:4. D5:8 F#5:4. D5:8',
  'F#5:4.=5 B4:8=2 D5:8 B4:8 G4:8=1 D5:8',
  'B4:2~ B4:8 E5:8 D5:8 C#5:8',
  'F#5:2=5 B4:8=1 C#5:8 D5:8 E5:8',
  'F#5:4. D5:8 F#5:4. D5:8',
  'F#5:4.=5 B4:8=2 D5:8 B4:8 G4:8=1 D5:8',
];
const harpe = 'B2:8 F#3:8 B3:8 F#3:8 B2:8 F#3:8 B3:8 F#3:8';
const harpeSol = 'B2:8 F#3:8 B3:8 F#3:8 G2:8 D3:8 B3:8 D3:8';
const noires = 'B2:4 F#3:4 B3:4 F#3:4';

const couplet = [
  'C5:8=3 C5:16 C5:16 B4:8=2 Bb4:8=1',
  'A4:8=3 A4:16 A4:16 G#4:8=2 G4:8=1',
  'F4:16=2 G4:16 F4:16 E4:16=1 G4:8=3 F4:8',
];
const second = [
  'C5:8=3 C5:16 C5:16 B4:8=2 Bb4:8=1',
  'A4:16=3 A4:16 r:16 A4:16 G4:8=2 F4:8=1',
];
const re = 'D2:8=5 r:16 A2:16=2 F3:8=1 A2:8';
const reMaj = 'D2:8 r:16 A2:16 F#3:8 A2:8';
const solRe = 'D2:8 r:16 Bb2:16 G3:8 Bb2:8';
const laRe = 'D2:8 r:16 A2:16 G3:8 A2:8';
const reMin = 'D2:8 r:16 A2:16 F3:8 A2:8';
const solMin = 'D2:8 r:16 B2:16 G3:8 B2:8';

const antre = (a, b) => [
  `B${a}:8 C#${b}:8 D${b}:8 E${b}:8 F#${b}:8 D${b}:8 F#${b}:4`,
  `E#${b}:8 C#${b}:8 E#${b}:4 E${b}:8 C${b}:8 E${b}:4`,
  `B${a}:8 C#${b}:8 D${b}:8 E${b}:8 F#${b}:8 D${b}:8 F#${b}:8 B${b}:8`,
];
const bas = antre(3, 4), haut = antre(4, 5);
const dominante = [
  'F#4:8=1 G#4:8 A#4:8 B4:8 C#5:8=5 A#4:8=3 C#5:4=5',
  'D5:8 A#4:8 D5:4 C#5:8 A#4:8 C#5:4',
  'F#4:8=1 G#4:8 A#4:8 B4:8 C#5:8=5 A#4:8=3 C#5:4=5',
  'D5:8 A#4:8 D5:4 C#5:2',
];
const si = 'B2:4 F#3:4 B2:4 F#3:4';
const fa = 'F#2:4 C#3:4 F#2:4 C#3:4';
const faRe = 'D2:4 A#2:4 F#2:4 C#3:4';

const valse = (b, h) => `${b}:4 ${h}:4 ${h}:4`;
const ut = valse('C3', '[E3 G3]'), sol = valse('D3', '[F3 G3]'), utMi = valse('E3', '[G3 C4]'), reFa = valse('F3', '[A3 C4]');

export default [
  { f: 'lac-des-cygnes', titre: 'Le Lac des cygnes (thème)', en: 'Swan Lake (theme)', auteur: 'Piotr Ilitch Tchaïkovski', niveau: 2, tempo: 80, mesure: [4, 4], armure: 2, mineur: true, feutre: 'bleu',
    d: suite(...cygne, 'B4:2. B4:4', ...cygne, 'B4:1'),
    g: suite('B2:4=5 F#3:4=2 B3:4=1 F#3:4', noires, 'B2:4 F#3:4 G2:4 D3:4', noires, noires, noires, 'B2:4 F#3:4 G2:4 D3:4', noires, harpe, harpe, harpeSol, harpe, harpe, harpe, harpeSol, '[B2 F#3 B3]:1') },
  { f: 'habanera-carmen', titre: 'Habanera de Carmen', en: 'Habanera from Carmen', auteur: 'Georges Bizet', niveau: 2, tempo: 66, mesure: [2, 4], armure: -1, levee: true, mineur: true, feutre: 'rouge',
    d: suite('D5:8=5 C#5:8', ...couplet, 'E4:8 r:8 D5:8=5 C#5:8', ...second, 'E4:16=2 F4:16 E4:16 D4:16=1 F4:8=3 E4:8', 'D4:8.=1 A4:16=4 D4:8=1 E4:8',
      'F#4:8.=3 A4:16=5 F#4:8 E4:8', 'D4:8.=1 E4:16 F#4:8 G4:8', 'A4:16=4 A4:16 A4:16 A4:16 B4:8 A4:8', 'G4:8.=3 B4:16=5 E4:8 F#4:8', 'G4:8.=2 B4:16 G4:8 F#4:8', 'E4:8.=1 F#4:16 G4:16 r:16 A4:8', 'B4:16=3 B4:16 B4:16 B4:16 C#5:8 B4:8', 'A4:4=2 D5:8=5 C#5:8',
      ...couplet, 'E4:8 r:8 D5:8=5 C#5:8', ...second, 'E4:16=2 F4:16 E4:16 D4:16=1 F4:8=3 E4:8', 'D4:4'),
    g: suite('r:4', re, reMin, reMin, 'D2:8=5 r:16 Bb2:16=2 G3:8=1 Bb2:8', solRe, solRe, laRe, reMaj, reMaj, reMaj, reMaj, solMin, solMin, solMin, 'D2:8 r:16 C#3:16 A3:8 A2:8', reMaj, re, reMin, reMin, solRe, solRe, solRe, laRe, 'D2:4') },
  { f: 'antre-du-roi-de-la-montagne', titre: "Dans l'antre du roi de la montagne", en: 'In the Hall of the Mountain King', auteur: 'Edvard Grieg', niveau: 2, tempo: 112, mesure: [4, 4], armure: 2, mineur: true, feutre: 'prune',
    d: suite(bas[0].replace('B3:8', 'B3:8=1'), bas[1], bas[2], 'A4:8 F#4:8 D4:8 F#4:8 A4:2', ...bas, 'A4:8 F#4:8 D4:8 F#4:8 A4:2', ...dominante, ...dominante,
      haut[0].replace('B4:8', 'B4:8=1'), haut[1], haut[2], 'F#5:8 D5:8 F#5:8 B5:8 B4:2=1'),
    g: suite('B2:4=5 F#3:4=1 B2:4 F#3:4', si, si, 'D3:4=4 A3:4=1 D3:4 A3:4', si, si, si, 'D3:4 A3:4 D3:4 A3:4', 'F#2:4=5 C#3:4=1 F#2:4 C#3:4', 'D2:4=5 A#2:4=2 F#2:4=4 C#3:4=1', fa, faRe, fa, faRe, fa, faRe, 'B2:4=5 F#3:4=1 B2:4 F#3:4', si, si, 'B2:4 F#3:4 B2:2') },
  { f: 'beau-danube-bleu', titre: 'Le Beau Danube bleu', en: 'The Blue Danube', auteur: 'Johann Strauss fils', niveau: 2, tempo: 150, mesure: [3, 4], armure: 0, levee: true, feutre: 'petrole',
    d: suite('C4:4=1', 'C4:4 E4:4=2 G4:4=4', 'G4:2 G5:4=5', 'G5:4 r:4 E5:4=3', 'E5:4 r:4 C4:4=1', 'C4:4 E4:4=2 G4:4=4', 'G4:2 G5:4=5', 'G5:4 r:4 F5:4=4', 'F5:4 r:4 B3:4=1',
      'B3:4 D4:4=2 A4:4=5', 'A4:2 A5:4=5', 'A5:4 r:4 F5:4=3', 'F5:4 r:4 B3:4=1', 'B3:4 D4:4=2 A4:4=5', 'A4:2 A5:4=5', 'A5:4 r:4 E5:4=2', 'E5:4 r:4 C4:4=1',
      'C4:4 E4:4=2 G4:4=4', 'C5:2 C6:4=5', 'C6:4 r:4 G5:4=2', 'G5:4 r:4 C4:4=1', 'C4:4 E4:4=2 G4:4=4', 'C5:2 C6:4=5', 'C6:4 r:4 A5:4=3', 'A5:4 r:4 D4:4=1',
      'D4:4 F4:4=2 A4:4=4', 'A4:2.~', 'A4:4 F#4:4=2 G4:4=3', 'E5:2.~=5', 'E5:4 C5:4=3 E4:4=1', 'E4:2=2 D4:4=1', 'A4:2=5 G4:4=4', 'C4:4.=1 C5:8=5 C5:4', 'C5:4 r:4'),
    g: suite('r:4', 'r:2.', 'C3:4=5 [E3 G3]:4 [E3 G3]:4', ut, ut, ut, sol, sol, sol, sol, sol, sol, sol, sol, ut, ut, ut, ut, ut, ut, ut, ut, reFa, reFa, '[F3 A3]:2.', 'A3:4=1 F3:4=3 D3:4=5', sol, valse('B2', '[F3 G3]'), ut, utMi, '[F3 A3 C4]:2.', '[D3 G3 B3]:2.', '[C3 E3 G3]:2 [C3 E3 G3]:4', '[C3 E3 G3]:4 r:4') },
];
