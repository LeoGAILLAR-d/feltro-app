const lh = (l) => l.join(' | ');
const theme = ['E4:4.=3 G4:8 G4:2', 'E4:4. D4:8 C4:2', 'D4:4. E4:8 G4:4. E4:8', 'D4:1'];
const milieu = ['A4:4.=2 C5:8=4 C5:2', 'B4:4 G4:4=1 A4:2', 'A4:4 C5:4 B4:4 G4:4', 'A4:1'];
const fa = { C: 'C3:4=5 E3:4=3 G3:4=1', G: 'G2:4=5 D3:4=2 F3:4=1', F: 'F2:4=5 C3:4=2 F3:4=1' };
const sapinD = ['F4:8.=3 F4:16 F4:4. G4:8', 'A4:8. A4:16 A4:4. A4:8', 'G4:8=3 A4:8 Bb4:4 E4:4=1'];

export default [
  { f: 'largo-nouveau-monde', titre: 'Largo du Nouveau Monde', en: 'Largo from the New World', auteur: 'Antonín Dvořák', niveau: 1, tempo: 92, mesure: [4, 4], armure: 0, feutre: 'petrole',
    d: lh([...theme, ...theme.slice(0, 2), 'D4:4 E4:4 D4:4. C4:8', 'C4:1', ...milieu, ...milieu, 'E4:4.=1 G4:8 G4:2', 'C5:4.=3 D5:8 E5:2', 'D5:4.=4 C5:8 D5:4 A4:4=1', 'C5:1=3']),
    g: 'C3:1=1 | C3:1 | G2:1=4 | G2:1 | C3:1=1 | C3:1 | G2:1=4 | C3:1=1 | F2:1=5 | G2:2=4 F2:2=5 | F2:2 G2:2 | F2:1 | F2:1 | G2:2=4 F2:2=5 | F2:2 G2:2 | F2:1 | C3:1=1 | C3:1 | F2:1=5 | C3:1=1' },
  { f: 'mon-beau-sapin', titre: 'Mon beau sapin', en: 'O Christmas Tree', auteur: 'Traditionnel', niveau: 1, tempo: 92, mesure: [3, 4], armure: -1, levee: true, feutre: 'vert',
    d: lh(['C4:8=1', ...sapinD, 'G4:4=3 F4:4=2 r:8 C5:8=3', 'C5:8 A4:8=1 D5:4.=4 C5:8', 'C5:8. Bb4:16 Bb4:4. Bb4:8', 'Bb4:8=3 G4:8=1 C5:4.=4 Bb4:8', 'Bb4:8. A4:16 A4:4 r:8 C4:8=1', ...sapinD, 'G4:4=3 F4:4=2 r:8']),
    g: 'r:8 | F2:2=5 C3:4=1 | F2:2. | G2:2=4 C3:4=1 | C3:4 F2:2=5 | F2:4 Bb2:2=2 | C3:2.=1 | C3:2. | F2:2.=5 | F2:2 C3:4=1 | F2:2.=5 | G2:2=4 C3:4=1 | C3:4 F2:4=5 r:8' },
  { f: 'berceuse-brahms', titre: 'Berceuse', en: "Brahms's Lullaby", auteur: 'Johannes Brahms', niveau: 2, tempo: 76, mesure: [3, 4], armure: 0, levee: true, feutre: 'bleu',
    d: lh(['E4:8=1 E4:8', 'G4:4.=3 E4:8=1 G4:4', 'G4:4 r:4 E4:8=1 G4:8', 'C5:4=5 B4:4. A4:8', 'A4:4 G4:4 D4:8=1 E4:8', 'F4:4 D4:4 D4:8 E4:8', 'F4:4 r:4 D4:8=1 F4:8', 'B4:8=5 A4:8 G4:4 B4:4', 'C5:4 r:4 C4:8=1 C4:8', 'C5:2=5 A4:8=3 F4:8=1', 'G4:2=4 E4:8=2 C4:8=1', 'F4:4=2 G4:4 A4:4', 'G4:2=3 C4:8=1 C4:8', 'C5:2=5 A4:8=3 F4:8=1', 'G4:2=4 E4:8=2 C4:8=1', 'F4:4=3 E4:4 D4:4', 'C4:2=1']),
    g: lh(['r:4', fa.C, fa.C, fa.C, fa.G, fa.G, fa.G, fa.G, fa.C, fa.F, fa.C, 'F2:4=5 G2:4=4 D3:4=1', fa.C, fa.F, fa.C, fa.G, '[C3 E3 G3]:2']) },
  { f: 'scarborough-fair', titre: 'Scarborough Fair', en: 'Scarborough Fair', auteur: 'Traditionnel', niveau: 2, tempo: 108, mesure: [3, 4], armure: 0, mineur: true, feutre: 'prune',
    d: lh(['D4:2=1 D4:4', 'A4:2=5 A4:4', 'E4:4.=2 F4:8 E4:4', 'D4:2.=1', 'r:4 A4:4=2 C5:4=4', 'D5:2=5 C5:4', 'A4:4=2 B4:4 G4:4=1', 'A4:2=2 D5:4=5', 'D5:2 D5:4', 'C5:2=4 A4:4=2', 'A4:4=5 G4:4 F4:4', 'E4:4=2 C4:2=1', 'D4:2=2 A4:4=5', 'G4:2=4 F4:4', 'E4:4=3 D4:4 C4:4=1', 'D4:2.=2']),
    g: lh(['D3:4=5 F3:4=3 A3:4=1', 'D3:4 F3:4 A3:4', 'A2:4=5 E3:4=2 A3:4=1', 'D3:4=5 F3:4=3 A3:4=1', 'A2:4=5 E3:4=2 A3:4=1', 'D3:4=5 F3:4=3 A3:4=1', 'D3:4 G3:4=2 B3:4=1', 'D3:4=5 F3:4=3 A3:4=1', 'D3:4 F3:4 A3:4', 'A2:4=5 C3:4=3 E3:4=1', 'D3:4=5 F3:4=3 A3:4=1', 'A2:4=5 C3:4=3 E3:4=1', 'D3:4=5 F3:4=3 A3:4=1', 'C3:4=5 E3:4=3 G3:4=1', 'A2:4=5 C3:4=3 E3:4=1', '[D3 A3]:2.']) },
];
