import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mesurer, nommer } from './mesures.mjs';
import { TEXTES as PREMIERS } from './morceaux.mjs';
import { tableau } from './outils.mjs';

const LOTS = path.join(path.dirname(fileURLToPath(import.meta.url)), 'lots');
const TEXTES = Object.assign({}, PREMIERS, ...(await Promise.all(fs.readdirSync(LOTS).filter((f) => f.endsWith('.mjs')).sort().map((f) => import(pathToFileURL(path.join(LOTS, f)).href)))).map((m) => m.default));
export const NIVEAUX = { fr: ['', 'Débutant', 'Facile', 'Moyen', 'Difficile'], en: ['', 'Beginner', 'Easy', 'Intermediate', 'Advanced'] };
const MAJEUR = { fr: { '-1': 'fa majeur', 0: 'do majeur', 1: 'sol majeur', 2: 'ré majeur' }, en: { '-1': 'F major', 0: 'C major', 1: 'G major', 2: 'D major' } };
const MINEUR = { fr: { '-1': 'ré mineur', 0: 'la mineur', 1: 'mi mineur', 2: 'si mineur', 4: 'do dièse mineur' }, en: { '-1': 'D minor', 0: 'A minor', 1: 'E minor', 2: 'B minor', 4: 'C sharp minor' } };
const MINEURS = ['greensleeves', 'lettre-a-elise', 'lac-des-cygnes', 'antre-du-roi-de-la-montagne', 'sonate-clair-de-lune', 'prelude-chopin-mi-mineur', 'marche-turque', 'fantaisie-impromptu'];
const TONS = { 'scarborough-fair': { fr: 'ré dorien', en: 'D Dorian' }, 'habanera-carmen': { fr: 'ré mineur, refrain en ré majeur', en: 'D minor, chorus in D major' }, 'clair-de-lune-debussy': { fr: 'ré bémol majeur', en: 'D flat major' }, 'nocturne-op9-2': { fr: 'mi bémol majeur', en: 'E flat major' } };
const ton = (nom, quintes, l) => { const x = TONS[nom]?.[l] ?? (MINEURS.includes(nom) ? MINEUR : MAJEUR)[l][quintes]; if (!x) throw new Error(`tonalité de ${nom}`); return x; };
const M = {
  fr: { titre: 'Morceaux de piano à travailler', h1: 'Trente-trois morceaux, du plus simple au plus long', intro: "Chaque morceau se travaille dans Feltro main par main, avec la partition qui suit et un récital noté sur 100. Quatre sont gratuits, les autres font partie de la licence. Chaque fiche donne les premières mesures, les notes de départ, la taille de clavier qu'il faut et un plan de travail, avec des chiffres mesurés sur la partition jouée dans Feltro.", description: 'Trente morceaux de piano du domaine public : premières notes, niveau, taille de clavier nécessaire et façon de les travailler.',
    fiche: 'La fiche du morceau', debut: 'Les premières notes', plan: 'Comment le travailler', clavier: 'Quel clavier il faut', histoire: "D'où il vient", feltro: 'Le jouer dans Feltro', autres: 'Un autre morceau', tous: 'Tous les morceaux', guides: 'Pour aller plus loin',
    lignes: ['Auteur', 'Niveau dans Feltro', 'Longueur', 'Mesure', 'Tonalité', 'Tempo proposé', 'Main droite', 'Main gauche', 'Notes en même temps, par main'], tetes: ['', ''], mesure: 'mesures', noire: 'à la noire', croche: 'à la croche', de: (a, b) => `de ${a} à ${b}`, notes: 'notes', vide: 'silence', repere: 'Le do du milieu est noté do3, comme sur la plupart des partitions françaises.', mains: ['Mesure', 'Main droite', 'Main gauche'], plus: "Le signe + réunit les notes à jouer ensemble." },
  en: { titre: 'Piano pieces to practise', h1: 'Thirty-three pieces, from the simplest to the longest', intro: 'Each piece can be practised in Feltro one hand at a time, with the score following you and a recital marked out of 100. Four are free, the others come with the licence. Each page gives the first bars, the starting notes, the keyboard size you need and a practice plan, with figures measured on the score played in Feltro.', description: 'Thirty public domain piano pieces: first notes, level, keyboard size needed and how to practise each one.',
    fiche: 'The piece at a glance', debut: 'The first notes', plan: 'How to practise it', clavier: 'Which keyboard you need', histoire: 'Where it comes from', feltro: 'Play it in Feltro', autres: 'Another piece', tous: 'All the pieces', guides: 'Going further',
    lignes: ['Composer', 'Level in Feltro', 'Length', 'Time signature', 'Key', 'Suggested tempo', 'Right hand', 'Left hand', 'Notes at once, per hand'], tetes: ['', ''], mesure: 'bars', noire: 'quarter notes a minute', croche: 'eighth notes a minute', de: (a, b) => `from ${a} to ${b}`, notes: 'notes', vide: 'rest', repere: 'Middle C is written C4, as in most English-language software.', mains: ['Bar', 'Right hand', 'Left hand'], plus: 'A + sign joins notes played together.' },
};
const DEBUT = {
  fr: ['Dans Feltro, ce morceau est gratuit et sans compte : il se travaille main par main, avec la partition qui suit, puis un récital noté sur 100.', 'Dans Feltro, avec la licence, ce morceau se travaille main par main, avec la partition qui suit, puis un récital noté sur 100.'],
  en: ['This piece is free in Feltro, with no account: you practise it one hand at a time, with the score following you, then play a recital marked out of 100.', 'In Feltro, with the licence, you practise this piece one hand at a time, with the score following you, then play a recital marked out of 100.'],
};
const tient = (z, n) => [24, 36, 48, 60].some((d) => z.bas.p >= d && z.haut.p <= d + n - 1);
const auteur = (a, l) => (l === 'fr' ? a : a.replace('Traditionnel', 'Traditional').replace('arrangement Feltro', 'arranged for Feltro'));

function claviers(x, l) {
  const a = [tient(x.tout, 25), tient(x.D, 25), tient(x.G, 25)], n = tient(x.tout, 49) ? 49 : 61;
  if (l === 'fr') return `<p>${a[0] ? 'À deux mains, un clavier de 25 touches suffit, à condition de bien régler l\'octave.' : `À deux mains, il faut au moins ${n} touches : le morceau y tient en entier, au besoin en décalant l\'octave.`}</p><p>${a[0] ? '' : a[1] && a[2] ? 'Sur 25 touches, chaque main se travaille séparément, en changeant d\'octave entre les deux.' : a[1] ? 'Sur 25 touches, la main droite tient, pas la main gauche.' : 'Sur 25 touches, aucune des deux mains ne tient en entier.'} Avec un clavier de moins de 61 touches, Feltro accepte chaque note dans n'importe quelle octave.</p>`;
  return `<p>${a[0] ? 'With both hands, a 25-key keyboard is enough, as long as you set the octave correctly.' : `With both hands, you need at least ${n} keys: the whole piece then fits, shifting the octave if needed.`}</p><p>${a[0] ? '' : a[1] && a[2] ? 'On 25 keys you can practise each hand separately, changing octave between the two.' : a[1] ? 'On 25 keys the right hand fits, the left does not.' : 'On 25 keys neither hand fits completely.'} With a keyboard of fewer than 61 keys, Feltro accepts each note in any octave.</p>`;
}

const serre = (h) => h.replace('class="tableau"', 'class="tableau court"');

export function fiches(ICI, offerts) {
  const pages = offerts.map((m) => {
    const nom = m.fichier.replace('.musicxml', ''), x = mesurer(fs.readFileSync(path.join(ICI, '..', 'public', 'morceaux', m.fichier), 'utf8')), g = { cle: `morceau-${nom}`, nom, libre: !!m.libre, niveau: m.niveau };
    for (const l of ['fr', 'en']) {
      const [chemin, sous, accroche, histoire, conseils] = TEXTES[nom][l], t = M[l], titre = l === 'en' ? m.en || m.titre : m.titre, court = titre.replace(/ \(.*\)$/, ''), h = (y) => `${t.de(nommer(y.bas, l, true), nommer(y.haut, l, true))}, ${y.notes} ${t.notes}`;
      const ecrire = (groupes) => groupes.map((a) => a.map((n) => nommer(n, l)).join('+')).join(' ') || t.vide, d = x.debut('D'), gauche = x.debut('G');
      g[l] = {
        chemin: `${l === 'fr' ? 'morceaux' : 'pieces'}/${chemin}/`, lien: titre, sous, niveau: NIVEAUX[l][m.niveau], court,
        titre: l === 'fr' ? `${court} au piano : ${sous}` : `${court} on piano: ${sous}`,
        description: l === 'fr' ? `${court} au piano : les premières notes des deux mains, le clavier qu'il faut et un plan de travail en trois étapes.` : `${court} on piano: the first notes for both hands, the keyboard you need and a three-step practice plan.`,
        h1: l === 'fr' ? `${court} au piano` : `${court} on piano`, chapeau: `${accroche} ${DEBUT[l][m.libre ? 0 : 1]}`,
        corps: (b, lien) => `<figure class="portee"><div><img src="${b}images/extraits/${nom}.svg" width="960" height="184" alt="${l === 'fr' ? `Les premières mesures de la partition : ${titre}` : `The first bars of the score: ${titre}`}"></div></figure>`
          + `<h2>${t.debut}</h2>${serre(tableau(t.mains, d.map((k, i) => [i + 1, ecrire(k), ecrire(gauche[i])])))}<p>${t.plus} ${t.repere}</p>`
          + `<h2>${t.plan}</h2><ol>${conseils.map((c) => `<li>${c}</li>`).join('')}</ol>`
          + `<h2>${t.clavier}</h2>${claviers(x, l)}`
          + `<h2>${t.fiche}</h2>${serre(tableau(t.tetes, [[t.lignes[0], auteur(m.auteur, l)], [t.lignes[1], NIVEAUX[l][m.niveau]], [t.lignes[2], `${x.mesures} ${t.mesure}`], [t.lignes[3], x.temps], [t.lignes[4], ton(nom, x.quintes, l)], [t.lignes[5], /\/8$/.test(x.temps) ? `${x.bpm * 2} ${t.croche}` : `${x.bpm} ${t.noire}`], [t.lignes[6], h(x.D)], [t.lignes[7], h(x.G)], [t.lignes[8], l === 'fr' ? `${x.D.ensemble} à droite, ${x.G.ensemble} à gauche` : `${x.D.ensemble} right, ${x.G.ensemble} left`]])).replace(/<thead>.*?<\/thead>/, '')}`
          + `<h2>${t.histoire}</h2><p>${histoire}</p>`
          + `<h2>${t.feltro}</h2><p>${m.libre ? (l === 'fr' ? 'Ce morceau est dans la version gratuite.' : 'This piece is in the free version.') : (l === 'fr' ? 'Ce morceau fait partie des trente-trois de la licence. La version gratuite en contient quatre autres, dont l\'Ode à la joie, et accepte aussi une partition personnelle.' : 'This piece is one of the thirty-three in the licence. The free version has four others, including Ode to Joy, and also takes one score of your own.')} ${l === 'fr' ? 'Depuis la bibliothèque, en mode Attends-moi, la partition ne bouge pas avant la bonne note.' : 'Open it from the library, choose Wait for me, and the score does not move until you play the right note.'}</p><p><a href="${b}app/?morceau=${m.libre ? nom : 'ode-a-la-joie'}">${m.libre ? (l === 'fr' ? 'Jouer ce morceau' : 'Play this piece') : (l === 'fr' ? 'Essayer l\'Ode à la joie' : 'Try Ode to Joy')}</a>, ${l === 'fr' ? 'gratuit et sans compte' : 'free and with no account'}.</p>`,
      };
    }
    return g;
  });
  for (const l of ['fr', 'en']) pages.forEach((g, i) => {
    const t = M[l], voisins = [1, 2, 3].map((n) => pages[(i + n) % pages.length]), avant = g[l].corps;
    g[l].corps = (b, lien) => `${avant(b, lien)}<h2>${t.autres}</h2><ul>${voisins.map((v) => `<li><a href="${lien(v.cle)}">${v[l].lien}</a>, ${v[l].niveau.toLowerCase()}</li>`).join('')}<li><a href="${lien('morceaux')}">${t.tous}</a></li></ul><h2>${t.guides}</h2><ul>${['mains', 'passage', 'tempo'].filter((k) => lien.connu(k)).map((k) => `<li><a href="${lien(k)}">${lien.connu(k)}</a></li>`).join('')}</ul>`;
  });
  const sommaire = (l) => (b, lien) => `<div class="in texte"><h1>${M[l].h1}</h1><p>${M[l].intro}</p></div><div class="in"><ul class="couvertures">${pages.map((g) => `<li><a href="${lien(g.cle)}"><img src="${b}images/c-${g.nom}.webp" width="260" height="346" loading="lazy" alt=""><span>${g[l].lien}</span></a><small>${g[l].niveau}</small></li>`).join('')}</ul></div>`;
  return { pages, textes: M, sommaire };
}
