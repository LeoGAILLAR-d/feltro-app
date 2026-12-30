// Pièces difficiles en version courte : seulement le passage connu, gravé à la main d'après les saisies du Mutopia Project (voir LICENCES-TIERCES.txt).
const seize = (s) => s.split(' ').map((n) => `${n}:16`).join(' ');
const nocturne = (b, a, c) => `${b}:8 [${a}]:8 [${c}]:8`;
export default [
  { f: 'clair-de-lune-debussy', titre: 'Clair de lune (début)', en: 'Clair de lune (opening)', auteur: 'Claude Debussy', niveau: 4, tempo: 66, mesure: [9, 8], armure: -5, aigu: 7,
    d: 'r:4 [F5 Ab5]:8~ [F5 Ab5]:4. [Db5 F5]:4.~ | [Db5 F5]:8 [C5 Eb5]:8 [Db5 F5]:8 [C5 Eb5]:2.~ | [C5 Eb5]:8 [Bb4 Db5]:8 [C5 Eb5]:8 Db5:8. F5:8.~ F5:8. Db5:8.~ | Db5:8 [Ab4 C5]:8 [Bb4 Db5]:8 [Ab4 C5]:2. | r:8 Bb4:8 C5:8 Bb4:8 Eb5:8 Bb4:8 Ab4:8 Bb4:8 Ab4:8~ | Ab4:8 Gb4:8 Ab4:8 Gb4:4. F4:4. | r:8 F4:8 Gb4:8 F4:8 Bb4:8 F4:8 Eb4:8 F4:8 Eb4:8~ | Eb4:8 Db4:8 Eb4:8 Db4:4. C4:4. | [F4 Ab4 Db5]:2.~ [F4 Ab4 Db5]:4.',
    d2: 'r:2. r:4. | r:2. r:4. | r:2. r:4. | r:2. r:4. | Gb4:2. Gb4:4. | Eb4:2. Eb4:4. | Db4:2.~ Db4:4. | Bb3:2. Ab3:4. | r:2. r:4.',
    g: 'r:8 [F4 Ab4]:4~ [F4 Ab4]:2. | [Gb4 A4]:2.~ [Gb4 A4]:4. | [F4 Ab4]:2.~ [F4 Ab4]:4. | [Eb4 Gb4]:2.~ [Eb4 Gb4]:4. | [Db4 Eb4]:2. [C4 Eb4]:4. | [Bb3 Db4]:2. [A3 C4]:4. | [Ab3 Bb3]:2. [Gb3 Bb3]:4. | [F3 Ab3]:2. [Ab2 Gb3]:4. | [Db2 Ab2]:2.~ [Db2 Ab2]:4.' },
  { f: 'nocturne-op9-2', titre: 'Nocturne op. 9 n° 2 (thème)', en: 'Nocturne Op. 9 No. 2 (theme)', auteur: 'Frédéric Chopin', niveau: 4, tempo: 66, mesure: [12, 8], armure: -3, levee: true,
    d: 'Bb4:8 | G5:4.~ G5:8 F5:8 G5:8 F5:4. Eb5:4 Bb4:8 | G5:4 C5:8 C6:4 G5:8 Bb5:4. Ab5:4 G5:8 | F5:4. G5:4 D5:8 Eb5:4. C5:4. | Bb4:8 D6:8 C6:8 Bb5:16 Ab5:16 G5:16 Ab5:16 C5:16 D5:16 Eb5:4.~ Eb5:4. | [G4 Bb4 Eb5]:1.',
    g: ['r:8', [[['Eb2', 'G3 Eb4', 'Bb3 Eb4 G4'], ['Eb3', 'Ab3 D4', 'B3 D4 Ab4'], ['Eb2', 'G3 Eb4', 'Bb3 Eb4 G4'], ['D2', 'G3 Eb4', 'Bb3 Eb4 G4']],
      [['C2', 'G3 E4', 'Bb3 E4 G4'], ['C3', 'G3 E4', 'C4 E4 Bb4'], ['F2', 'F3 Db4', 'Bb3 Db4 E4'], ['F2', 'F3 C4', 'Ab3 C4 F4']],
      [['Bb2', 'F3 D4', 'Bb3 D4 Ab4'], ['B2', 'G3 F4', 'D4 F4 G4'], ['C3', 'G3 Eb4', 'C4 Eb4 G4'], ['A2', 'Gb3 Eb4', 'C4 Eb4 Gb4']],
      [['Bb2', 'F3 Eb4', 'Bb3 Eb4 Ab4'], ['Bb1', 'F3 D4', 'Bb3 Ab4'], ['Eb2', 'G3 Eb4', 'Bb3 Eb4 G4'], ['Eb3', 'G3 Eb4', 'Bb3 Eb4 G4']]].map((m) => m.map((t) => nocturne(...t)).join(' ')).join(' | '), '[Eb2 Bb2 Eb3]:1.'].join(' | ') },
  { f: 'fantaisie-impromptu', titre: 'Fantaisie-Impromptu, op. 66 (thème)', en: 'Fantaisie-Impromptu, Op. 66 (theme)', auteur: 'Frédéric Chopin', niveau: 4, tempo: 132, mesure: [4, 4], armure: 4, mineur: true,
    d: ['r:16 ' + seize('G#4 A4 G#4 G4 G#4 C#5 E5 D#5 C#5 D#5 C#5 B#4 C#5 E5 G#5') + '~', seize('G#5 G#4 A4 G#4 G4 G#4 C#5 E5 D#5 C#5 D#5 C#5 B#4 C#5 E5 G#5') + '~',
      seize('G#5 A4 C#5 D#5 F#5 A5 C#6 D#6 B6 A6 G#6 F#6 E6 D#6 F#6 C#6'), seize('B#5 D#6 A5 G#5 F#5 A5 E5 D#5 F#5 C#5 B#4 D#5 A4 G#4 B4 A4') + '~',
      seize('A4 G#4 A4 G#4 G4 G#4 C#5 E5 D#5 C#5 D#5 C#5 B#4 C#5 E5 G#5') + '~', seize('G#5 G#4 A#4 G#4 G4 G#4 C#5 E5 D#5 C#5 D#5 C#5 B#4 C#5 E5 G#5'),
      seize('D#5 E5 D#5 D5 D#5 B5 A#5 G#5 G5 E6 D#6 C#6 B5 A#5 G#5 G5'), seize('A#5 G#5 B5 D5 E5 D#5 G#5 A#4 C#5 B4 D#5 G4 A#4 G#4 G4 G#4'), '[E4 G#4 C#5]:1'].join(' | '),
    g: ['C#3 G#3 C#4 E4 C#4 G#3 E3 G#3', 'C#3 G#3 C#4 E4 C#4 G#3 E3 G#3', 'D#3 A3 C#4 F#4 D#4 C#4 A3 F#3', 'G#2 D#3 F#3 B#3 F#3 D#3 G#2 D#3', 'C#3 G#3 C#4 E4 C#4 G#3 E3 G#3',
      'C#3 G#3 A#3 E4 A#3 G#3 E3 G#3', 'D#3 G#3 B3 D#4 G4 C#4 A#3 D#3', 'G#2 D#3 G#3 B3 G#3 D#3 G#2 D#3'].map((m) => m.split(' ').map((n) => `${n}:8`).join(' ')).join(' | ') + ' | [C#2 C#3]:1' },
];
