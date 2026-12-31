import { Partition, propre, deplier } from './partition.js';
import { Clavier } from './clavier.js';
import { Entree } from './entree.js';
import { Son } from './son.js';
import { Bruitages } from './bruitages.js';
import { Moteur } from './moteur.js';
import { Parcours } from './parcours.js';
import { Cascade } from './cascade.js';
import { lireMidi, midiVersXml } from './midi-xml.js';
import { Score, SEUILS, REUSSITE, enregistrer, evolution, etoilesEtape, noteEtape, parfaite, tentee, cleRecord } from './score.js';
import { Effets } from './effets.js';
import { Micro } from './micro.js';
import { Touches } from './touches.js';
import { ouvrirStockage, raccourcir, exporter, restaurer, assainir, version } from './stockage.js';
import { ESSAI, activer, reverifier, empreinte } from './licence.js';
import { adresseAchat, demanderCode, entrer, licenceDuCompte, supprimerCompte, entrerAvec, partirChez, retourExterne, synchroniser, dUnAutre, changerProprietaire, fermerSession } from './compte.js';
import { BOUTIQUE } from './boutique.js';
import { noter, derniers, serie, record, joursJoues, semaine, parMorceau, noterJustesse, justesse, cleJour } from './journal.js';
import { t, langue, nombre, traduirePage } from './langue.js';
import { empreindre, FEUTRES, peindre } from './couverture.js';
import { jugerRecital, conseiller, completion, MOTS } from './jugement.js';

traduirePage();
// Double-clic : si le premier clic a changé l'écran, le second ne doit pas déclencher le bouton arrivé dessous.
let clicAvant = null;
document.addEventListener('click', (e) => {
  const b = e.target.closest('button, a, label, summary');
  if (e.detail > 1 && b && clicAvant && b !== clicAvant && !b.isEqualNode(clicAvant)) { e.preventDefault(); e.stopPropagation(); return; }
  clicAvant = b;
}, true);

document.documentElement.dataset.pret = '';
const $ = (id) => document.getElementById(id);
const son = new Son();
const moteur = new Moteur(son);
const entree = new Entree();
const partition = new Partition($('defile'));
const clavier = new Clavier($('clavier'), { appuyer: (p, v) => appui(p, v, performance.now(), 'ecran'), relacher: (p) => relache(p) });
const cascade = new Cascade($('cascade'), clavier);
const effets = new Effets($('effets'), clavier);
const score = new Score();
const touches = new Touches();
const tactile = matchMedia('(hover: none) and (pointer: coarse)').matches;
document.body.classList.toggle('tactile', tactile);
if (tactile) for (const e of document.querySelectorAll('.sans-piano')) e.textContent = t("Joue avec tes doigts, sur l'écran.");
let ouvrirGravure;
const gravure = new Promise((ok) => { ouvrirGravure = ok; }).then(() => partition.ouvrir());
const chargerLourd = () => { son.lancerChargement(); ouvrirGravure(); };
let essaiMicro = null;
const micro = new Micro(son, () => {
  if (essaiMicro) return essaiMicro.contexte;
  if (!piece || relecture || ecran !== 'jeu' || occupe()) return null;
  if (scene) return { possibles: hauteurs, voulues: null };
  if (moteur.actif) return r.mode === 'live' ? { possibles: moteur.hauteurs, voulues: null } : { possibles: moteur.hauteurs, voulues: new Set(moteur.voulues), presentes: moteur.presentes };
  if (libre()) return { possibles: hauteurs, voulues: null };
  const l = entrees.map((n) => n.p);
  if (l.length && r.mode !== 'ecoute') l.push(48, 60, 72);
  return { possibles: l, voulues: new Set(l) };
});

const montrerBoite = (id) => { $(id).showModal(); $(id).focus(); reveiller(); };
const occupe = () => !!document.querySelector('dialog[open]') || !$('accueil').hidden || !$('resultat').hidden;

let progression = {}, nom = null, piece = null, brut = null, parcours = null, guide = false, vue = 'partition', ecran = 'bibliotheque', onglet = 'apprendre', scene = null, conseil = null, attenteSuite = null, dernier = null, qVue = 0, stockage = null, offerts = [], hauteurs = [], prise = [], relecture = null, entrees = [], propose = false, tampon = null, finie = 0;
const prefs = { profil: null, source: 'midi', onglet: 'apprendre', mode: 'attente', objectif: 10, grand: false, taille: 4, sonDirect: true, noms: true, doigtsTuiles: false, accelerer: true, zoom: 45, volume: 80, latence: 0, vue: 'partition', boucle: true, metronome: true, battue: false, accompagnement: true, effets: true, carillon: true, vitesseEcoute: 1, volumeMetronome: 100 };
const r = moteur.r;
const fiche = () => { const f = (progression.morceaux[nom] ??= {}); f.chaleur ??= {}; return f; };
const etiquette = (k) => (piece.decalage === 0 ? Math.max(1, k) : k + piece.decalage);
const records = () => (fiche().records ??= {});

let minuterie;
let gele = true;
let envoi = 0, enVol = false, boucle = 0, cascadeSale = true, qPeint = null, sommeil;
function reveiller() {
  cascadeSale = true;
  if (boucle) return;
  effets.avant = performance.now() - 16;
  boucle = requestAnimationFrame(image);
}
const garderSecours = () => { progression.ecrit = Date.now(); try { localStorage.secours = JSON.stringify(progression); } catch {} };
const panne = (e) => (e instanceof TypeError ? 'Feltro ne répond plus. Relance-le, puis réessaie.' : e.message);
function ecrire() {
  clearTimeout(minuterie);
  minuterie = null;
  if (gele) return;
  progression.prefs = prefs;
  progression.ecrit = Date.now();
  const n = ++envoi;
  enVol = true;
  stockage.sauver(progression).then(() => { if (n === envoi) { enVol = false; try { localStorage.removeItem('secours'); } catch {} } }, () => { garderSecours(); annoncer('Tes progrès ne sont pas enregistrés. Relance Feltro.', 'erreur', 8000); });
}
function sauver() {
  clearTimeout(minuterie);
  minuterie = setTimeout(ecrire, 400);
}
document.addEventListener('visibilitychange', () => { if (document.hidden && (minuterie || journalSale || enVol)) {
  journalSale = false;
  progression.prefs = prefs;
  if (!gele) garderSecours();
  ecrire();
} });

const verrou = (options) => new Promise((ok) => {
  if (!navigator.locks) return ok(true);
  navigator.locks.request('feltro', options, (l) => { ok(!!l); return l ? new Promise(() => {}) : null; }).catch(() => doublon());
});
function doublon() {
  gele = true;
  if (moteur.actif) arreter();
  micro.fermer();
  montrerBoite('doublon');
}
$('doublon').addEventListener('cancel', (e) => e.preventDefault());
$('prendre').onclick = () => { sessionStorage.prendre = 1; location.reload(); };
const pourcent = (n) => t('{n} %', { n });
const lireA = (texte) => { $('lecteur').textContent = texte; };

// Pendant le jeu, tout message s'écrit à la place du titre, dans la barre du haut. Une annonce passe avant un verdict.
let minuterieMessage;
function ecrireMessage(texte, type, duree) {
  clearTimeout(minuterieMessage);
  $('message').textContent = texte;
  $('message').className = type;
  minuterieMessage = setTimeout(() => { $('message').textContent = ''; }, duree);
}
let minuterieAnnonce;
function taireAnnonce() {
  clearTimeout(minuterieAnnonce);
  if ($('annonce').matches(':popover-open')) $('annonce').hidePopover();
  $('annonce').hidden = true;
  $('message').textContent = '';
}
$('annonce').onclick = taireAnnonce;
function annoncer(texte, type = '', duree = 2600) {
  clearTimeout(minuterieAnnonce);
  $('annonce').textContent = t(texte);
  $('annonce').className = type;
  if (type === 'erreur') sonner('erreur');
  if ($('annonce').matches(':popover-open')) $('annonce').hidePopover();
  $('annonce').hidden = false;
  $('annonce').showPopover?.();
  ecrireMessage(t(texte), type, duree);
  lireA(t(texte));
  minuterieAnnonce = setTimeout(taireAnnonce, duree);
}

function appui(p, v, quand, origine = 'midi') {
  activite = performance.now();
  if (origine === 'ecran' || (origine === 'midi' && prefs.sonDirect)) son.appuyer(p, v);
  clavier.enfoncer(p);
  if (tampon) tampon.push([p, v, quand]);
  else if (!entamer(p, v, quand)) frapper(p, v, quand);
}
const libre = () => r.mode === 'live' && onglet === 'jouer';
const auRepos = () => !!piece && ecran === 'jeu' && !moteur.actif && !attenteSuite && !scene && !relecture && !tampon && !depart;
function premieres() {
  const e = onglet === 'recital' ? { m0: 0, m1: piece.mesures.length - 1, mains: 'DG' } : r.mode !== 'ecoute' ? r : guide ? parcours.sections[parcours.s].etapes[parcours.e + 1] : null;
  const l = e ? piece.notes.filter((n) => n.mesure >= e.m0 && n.mesure <= e.m1 && e.mains.includes(n.main)) : [];
  return l.filter((n) => n.q === l[0].q);
}
function proposer() {
  const pret = auRepos();
  if (!pret && propose) { partition.viser([]); clavier.attendre(new Map()); }
  propose = pret;
  entrees = pret ? premieres() : [];
  if (pret) { partition.viser(entrees); clavier.attendre(new Map(entrees.map((n) => [n.p, n.main]))); }
  const f = piece && fiche().recital;
  const n = parcours?.faites.size ?? 0;
  $('invite').textContent = scene ? '' : onglet === 'jouer' && piece && (prefs.lus?.[r.mode] ?? 0) < 3 ? t({ live: 'Commence à jouer, la partition te suit.', attente: 'La partition attend la bonne note.', tempo: 'Le métronome mène, ton rythme est noté.', ecoute: 'Feltro joue, tu écoutes.' }[r.mode])
    : onglet === 'recital' && piece ? (f ? `${t('Ton record : {n} %.', { n: f.note })} ` : '') + t(f?.reussi ? 'Morceau validé.' : '90 % pour valider le morceau.')
      : guide && parcours && r.mode === 'attente' && n < 4 ? t(n > 1 && vue !== 'cascade' && document.querySelector('#pages .fing') ? 'Le petit chiffre dit quel doigt poser.' : 'Bleu : main droite. Orange : main gauche.') : '';
  $('invite').textContent = $('invite').textContent.replace(' %', '\u00a0%');
  $('invite').hidden = !$('invite').textContent || !pret || !$('carte').hidden;
}
function entamer(p, v, quand) {
  if (!auRepos() || !partition.rects || occupe()) return false;
  const premiere = libre() || entrees.some((n) => n.p === p);
  if (!premiere && (p % 12 || r.mode === 'ecoute' || (choisirApresFin && !$('carte').hidden))) return false;
  if (!$('carte').hidden && performance.now() - finie < 1500) return false;
  repos?.();
  const moi = (tampon = premiere ? [[p, v, quand]] : []);
  if (guide && r.mode === 'ecoute' && parcours.suivante()) { appliquerEtape(); fiche().parcours = parcours.sauver(); sauver(); }
  (onglet === 'recital' ? commencerRecital() : lancer(r.mode === 'tempo' || !premiere ? null : quand)).finally(() => {
    if (tampon !== moi) return;
    tampon = null;
    for (const n of moi) frapper(...n);
    afficherReglages();
  });
  return true;
}
function frapper(p, v, quand) {
  if ((moteur.actif || scene?.fini) && r.mode !== 'ecoute' && !moteur.tropTot(quand)) { prise.push({ p, v, t: quand }); compter(quand); }
  const bon = moteur.jouer(p, quand);
  if (bon !== null && !scene) clavier.juger(p, bon);
}
function relache(p) {
  for (let i = prise.length - 1; i >= Math.max(0, prise.length - 40); i--) if (prise[i].p === p && !prise[i].fin) { prise[i].fin = performance.now(); break; }
  son.relacher(p); clavier.relacher(p); moteur.relacher(p);
}

let derniereNote = 0, journalSale = false;
function compter(quand) {
  const ecart = (quand - derniereNote) / 1000;
  derniereNote = quand;
  if (!nom || ecart <= 0 || ecart > 10) return;
  const vise = prefs.objectif * 60, total = noter(progression.journal, nom, ecart);
  journalSale = true;
  if (total >= vise && total - ecart < vise) { annoncer(t('Objectif du jour atteint : {n} min', { n: prefs.objectif }), 'reussi', 3500); viseAtteinte = true; }
  afficherJour();
}
setInterval(() => { if (journalSale) { journalSale = false; sauver(); } }, 15000);
const minutes = (s) => Math.floor(s / 60);
const partDuJour = () => Math.min(100, Math.round((progression.journal[cleJour()]?.s || 0) / 0.6 / prefs.objectif));
function afficherJour() {
  const n = serie(progression.journal), a = `${minutes(progression.journal[cleJour()]?.s || 0)} / ${prefs.objectif} min`;
  const suite = n > 1 ? t('{n} jours de suite', { n }) : n ? t('1 jour de suite') : '', dit = t("Aujourd'hui {a}", { a });
  $('ouvrir-journal').style.setProperty('--p', `${partDuJour()}%`);
  $('jour').textContent = t('Mon profil');
  $('jour-serie').textContent = suite;
  $('ouvrir-journal').dataset.court = t('Profil');
  $('ouvrir-journal').title = dit;
  $('ouvrir-journal').setAttribute('aria-label', [t('Mon profil'), suite, dit].filter(Boolean).join(', '));
}

entree.diagnostic = async () => (enLigne ? null : (await (await fetch('/api/clavier')).json()).bloque);
entree.addEventListener('appui', ({ detail }) => { $('dernier-midi').textContent = t('Note reçue : {note}. Ton clavier marche.', { note: clavier.nommer(detail.p) }); $('dernier-midi').classList.add('recu'); });
const COURT = /mini|nano|(?<!\d|\bC[AN]-?)(?:25|32|37|49)(?!\d)|MPK2(?:25|49)/i, pliees = new Map();
const reconnu = () => entree.dernier?.type === 'branche' && entree.dernier.texte.split(' + ').every((x) => COURT.test(x));
const petit = () => prefs.petit ?? reconnu();
let decalees = 0;
const prevenus = new Set();
function tropLarge() {
  if (prefs.source !== 'midi' || !petit() || onglet !== 'jouer' || r.mode === 'ecoute' || r.mains !== 'DG' || prevenus.has(nom)) return false;
  const l = piece.notes.filter((n) => n.mesure >= r.m0 && n.mesure <= r.m1 && (n.main === 'D' || n.main === 'G')).map((n) => n.p);
  return l.length > 0 && Math.max(...l) - Math.min(...l) > 24;
}
function plier(p, quand) {
  if (!petit()) return [p];
  const classe = p % 12, l = moteur.actif || scene ? moteur.proches(classe) : entrees.map((n) => n.p).filter((q) => q % 12 === classe);
  if ([...pliees].some(([q, x]) => q !== p && q % 12 === classe && x.l.length > 1 && quand - x.quand < 150)) return [];
  return l.length ? l : [p];
}
entree.addEventListener('appui', ({ detail: { p, v, t: quand } }) => {
  if (prefs.source === 'micro') return;
  const l = plier(p, quand);
  pliees.set(p, { l, quand });
  if (!petit() && prefs.petit === undefined && moteur.actif && r.mode === 'attente') {
    const voulues = moteur.voulues;
    if (!voulues.includes(p) && voulues.some((q) => q % 12 === p % 12) && ++decalees === 3) annoncer('Bonne note, mauvaise octave. Clavier court ? Va dans Mon instrument.', '', 6000);
  }
  for (const q of l) appui(q, v, quand);
});
entree.addEventListener('relache', ({ detail: { p } }) => {
  const { l } = pliees.get(p) ?? { l: [p] };
  pliees.delete(p);
  if (prefs.source !== 'micro') for (const q of l) relache(q);
});
entree.addEventListener('pedale', ({ detail }) => son.pedale(detail.bas));
micro.addEventListener('coupe', () => { if (scene) finirRecital(); else if (moteur.actif) arreterAvecBilan(); afficherInstrument(); annoncer('Le micro a été débranché.', 'erreur', 6000); });
micro.addEventListener('octave', ({ detail: { p, q } }) => {
  if (moteur.actif && r.mode === 'attente') annoncer(q < p ? "Une octave trop bas. Décale ta main à droite." : "Une octave trop haut. Décale ta main à gauche.", '', 5000);
});
micro.addEventListener('note', ({ detail: { p, v, t: quand } }) => {
  if (essaiMicro) return essaiMicro.recus.add(p);
  appui(p, v, quand, 'micro');
  setTimeout(() => clavier.relacher(p), 220);
});
// Test guidé, comme en jeu : Feltro écoute les notes attendues. Le silence mesure les fausses détections.
async function ecouterEssai(notes, duree, fini) {
  essaiMicro = { contexte: { possibles: notes, voulues: new Set(notes) }, recus: new Set() };
  micro.oreille?.remettre();
  const debut = performance.now();
  while (performance.now() - debut < duree && $('instrument').open && micro.ouvert && !fini(essaiMicro.recus)) await new Promise((f) => setTimeout(f, 50));
  const recus = essaiMicro.recus;
  essaiMicro = null;
  return [...recus].filter((p) => notes.includes(p)).length;
}
$('tester-micro').onclick = async (e) => {
  const bouton = e.currentTarget;
  const dire = (x) => { $('test-consigne').textContent = x; };
  bouton.disabled = true;
  dire(t('Silence complet pendant 3 secondes.'));
  const faux = await ecouterEssai([60, 64, 67], 3000, () => false);
  dire(t('Joue le do du milieu, seul.'));
  const seul = await ecouterEssai([60], 8000, (s) => s.has(60));
  dire(t('Joue ensemble do, mi, sol, au milieu du clavier.'));
  const a1 = await ecouterEssai([60, 64, 67], 8000, (s) => [60, 64, 67].every((p) => s.has(p)));
  dire(t('Joue ensemble fa, la, do, juste sous le do du milieu.'));
  const a2 = await ecouterEssai([53, 57, 60], 8000, (s) => [53, 57, 60].every((p) => s.has(p)));
  bouton.disabled = false;
  if (!$('instrument').open || !micro.ouvert) return dire('');
  const accords = a1 + a2;
  const verdict = faux ? t('Fiabilité faible : Feltro entend des notes que tu ne joues pas. Coupe les bruits proches (télévision, ventilateur) et rapproche l’appareil du piano.')
    : seul && accords === 6 ? t('Fiabilité bonne : notes seules et accords sont reconnus.')
    : seul && accords >= 3 ? t('Fiabilité moyenne : {n} notes d’accord reconnues sur 6. Rapproche l’appareil du piano et joue un peu plus fort. Pour les morceaux riches en accords, un piano numérique en USB reste plus sûr.', { n: accords })
    : t('Fiabilité faible : le micro entend mal le piano. Place l’appareil à moins d’un mètre, vérifie le volume du micro dans le système, ou branche un piano numérique en USB.');
  dire(verdict);
  prefs.testMicro = { faux, seul, accords, quand: Date.now() };
  sauver();
};
function afficherInstrument() {
  const e = entree.dernier ?? { type: '', texte: 'Recherche du piano…' };
  const [type, texte] = prefs.source === 'micro' ? (micro.ouvert ? ['branche', 'Micro ouvert'] : ['probleme', 'Micro fermé, clique ici'])
    : e.type === 'branche' ? ['branche', t('Piano branché')]
      : prefs.source === 'touches' ? prefs.sansPiano ? ['proposer', 'Brancher mon piano'] : ['branche', tactile ? "Clavier à l'écran" : "Touches de l'ordinateur"] : [e.type, e.nom ? t(e.texte, { nom: e.nom }) : e.texte];
  $('etat-midi').textContent = $('midi').title = e.type === 'branche' && prefs.source !== 'micro' ? texte : t(texte);
  $('essai-midi').hidden = prefs.source !== 'midi';
  $('petit').checked = petit();
  if (e.type !== 'branche') { $('dernier-midi').textContent = t('Joue une note pour tester.'); $('dernier-midi').classList.remove('recu'); }
  $('midi').className = type;
  $('midi').title = e.type === 'branche' ? e.texte : '';
  $('instrument-resume').textContent = e.type === 'branche' && prefs.source !== 'micro' ? e.texte : t(texte);
  for (const b of document.querySelectorAll('[data-source]')) b.setAttribute('aria-pressed', b.dataset.source === prefs.source);
  $('ecoute').hidden = $('test-micro').hidden = !micro.ouvert;
  $('aide-source').textContent = {
    midi: e.type === 'branche' ? '' : t('Allume ton piano et branche-le.'),
    micro: t("Pose l'appareil près du piano, dans une pièce calme. Feltro ne joue pas l'autre main et coupe le métronome après le décompte, pour ne pas s'entendre lui-même. Si tes notes sont jugées en retard, change le décalage du son dans les réglages."),
    touches: tactile ? t("Joue sur le clavier affiché en bas de l'écran. Il se limite aux notes du morceau.") : t("Les touches {lettres} donnent les notes de do à si. L'octave se choisit toute seule, pour les deux mains. La lettre à presser s'affiche sur le clavier.", { lettres: touches.lettres.filter((_, i) => ![1, 3, 6, 8, 10].includes(i)).join(' ') }),
  }[prefs.source];
  $('aide-source').hidden = !$('aide-source').textContent;
}
let midiDemande = false;
const demanderMidi = () => { if (midiDemande) return; midiDemande = true; entree.ouvrir(); };
async function choisirSource(s) {
  if (s === 'midi') demanderMidi();
  if (s !== prefs.source) entree.toutLacher();
  if (s !== prefs.source && (moteur.actif || attenteSuite || scene)) arreter();
  if (s === 'touches' && s !== prefs.source) prefs.grand = false;
  prefs.source = document.body.dataset.source = s;
  if (s === 'touches' && tactile && innerWidth < 600 && !prefs.mains) r.mains = prefs.mains = 'D';
  r.micro = s === 'micro';
  clavier.lettres = s === 'touches' && !tactile ? touches.lettres : null;
  clavier.etiqueter();
  $('accompagnement').disabled = r.micro;
  $('accompagnement').parentElement.title = t(r.micro ? 'Coupé avec le micro, pour que Feltro ne s\'entende pas lui-même' : "L'ordinateur joue la main que tu ne travailles pas");
  if (s === 'micro') await micro.ouvrir().then(() => { if ($('annonce').classList.contains('erreur')) taireAnnonce(); }).catch((e) => annoncer(e.message, 'erreur', 6000)); else micro.fermer();
  afficherInstrument();
  noterTimbre();
  sauver();
}
let pianoVu = false;
entree.addEventListener('etat', () => {
  afficherInstrument();
  const vu = entree.dernier?.type === 'branche', perdu = pianoVu && !vu;
  if (vu !== pianoVu) { pianoVu = vu; sonner('brancher', vu); }
  if (prefs.source === 'midi' && prefs.petit === undefined && reconnu() && !prefs.petitDit) { prefs.petitDit = true; sauver(); annoncer("Petit clavier reconnu : joue chaque note à l'octave que tu as.", '', 6000); }
  const choisie = son.sortie?.id || '';
  $('sortie').replaceChildren(new Option(t('Cet appareil'), ''), ...entree.sorties.map((s) => new Option(s.name, s.id)));
  $('sortie').value = choisie;
  if (!$('sortie').value) { $('sortie').value = ''; son.sortie = null; }
  noterTimbre();
  if (prefs.source !== 'midi') return;
  if ($('coupure').open) dessinerCoupure();
  else if (perdu && moteur.actif && r.mode !== 'ecoute') couper();
  else if (perdu && scene && !scene.fini) { arreter(); afficherReglages(); couper(); }
});

// Piano débranché, occupé ou refusé : le jeu s'arrête et le dit, au lieu de compter des notes manquées.
const sourd = () => prefs.source === 'midi' && entree.dernier?.type !== 'branche';
let ailleurs = false;
function couper(parti = false) {
  ailleurs = parti;
  moteur.suspendre();
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  taireAnnonce();
  dessinerCoupure();
  montrerBoite('coupure');
}
function dessinerCoupure() {
  const e = entree.dernier, pret = r.mode === 'ecoute' || !sourd(), attend = !!moteur.pause;
  if (pret && attend && r.mode !== 'tempo' && !ailleurs) { reprendreJeu(); return; }
  $('coupure-titre').textContent = pret ? t(ailleurs ? 'Jeu en pause' : 'Piano branché') : e?.type === 'absent' && attend ? t('Piano débranché') : t('Piano non détecté');
  $('coupure-texte').textContent = [attend && r.mode === 'tempo' && !(pret && ailleurs) ? t(scene ? 'Le récital est en pause.' : 'Le jeu est en pause.') : '', pret ? attend ? t(r.mode === 'tempo' ? 'Tu reprends au début de la mesure.' : 'Tu reprends au même endroit.') : '' : !e || e.type === 'absent' ? t(attend ? 'Rebranche ton piano.' : 'Allume ton piano et branche-le.') : `${t(e.texte, { nom: e.nom })}.`].filter(Boolean).join(' ');
  $('coupure-suite').textContent = t(attend ? 'Reprendre' : 'Commencer');
  $('coupure-suite').disabled = !pret;
  if (pret) $('coupure-suite').focus();
}
async function reprendreJeu() {
  if (son.ctx.state !== 'running') await son.pret();
  if (!moteur.pause) return;
  const saut = moteur.reprendreJeu();
  $('coupure').close();
  derniereNote = performance.now();
  reveiller();
  if (!saut) return;
  prise = prise.filter((n) => n.t < saut.debut - 100).map((n) => ({ ...n, t: n.t + saut.decalage }));
  if (scene) return;
  partition.nettoyer();
  cascade.etats.clear();
  score.remettre(r.vitesse);
  for (const a of moteur.attendues.slice(0, moteur.prochaine)) { partition.marquer(a.note, a.etat); cascade.etats.set(a.note, a.etat); if (a.etat === 'manquee') score.rater(); else score.bonne(a.etat); }
}
$('coupure-suite').onclick = () => { if (moteur.pause) return reprendreJeu(); $('coupure').close(); parBouton = true; if (onglet === 'recital') commencerRecital(); else lancer(); };
// Appli quittée : jeu en pause, son et micro coupés tout de suite. Le micro et le son reviennent avec elle, la musique attend « Reprendre ».
let endormir = null, microCoupe = false;
document.addEventListener('visibilitychange', () => {
  clearTimeout(endormir);
  if (!document.hidden) {
    if (endormir) son.ctx.resume();
    if (microCoupe) micro.ouvrir().catch((e) => annoncer(e.message, 'erreur', 6000));
    endormir = null;
    microCoupe = false;
    return;
  }
  if (moteur.actif) { if (!moteur.pause) couper(true); } else if (attenteSuite || relecture || depart || (scene && !scene.fini)) arreter();
  bruits.taire();
  for (const p of [...son.tenues.keys()]) son.couper(p);
  son.silence();
  microCoupe = micro.ouvert;
  micro.fermer();
  if (son.ctx.state === 'running') endormir = setTimeout(() => son.ctx.suspend(), 200);
});
$('coupure-changer').onclick = () => { arreter(); afficherReglages(); $('coupure').close(); $('midi').click(); };
$('coupure').addEventListener('close', () => { if (!moteur.pause) return; if (scene) finirRecital(); else arreterAvecBilan(); });

const bruits = new Bruitages(son);
let viseAtteinte = false;
function sonner(nomDuSon, ...reste) {
  if (moteur.actif || (scene && !scene.fini) || relecture || (micro.ouvert && $('resultat').hidden)) return;
  if (son.ctx.state !== 'running' && !navigator.userActivation?.isActive) return;
  bruits[nomDuSon](...reste);
}
function presenter() {
  bruits.quintes = piece.quintes;
  const l = piece.notes.filter((n) => n.main === 'D'), notes = (l.length ? l : piece.notes.filter((n) => n.main !== 'A')).slice(0, 6), pas = 60 / piece.temps.bpm(notes[0]?.q ?? 0);
  partOuverte = completion(fiche());
  sonner('signature', notes.map((n) => [n.p, (n.q - notes[0].q) * pas, (n.fin - n.q) * pas]));
}
let partOuverte = null, parBouton = false;
const titreOffert = (m) => (langue === 'en' ? m.en : m.titre);
const complet = () => !!progression.licence || !!BOUTIQUE.libre;
const CADENAS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2M3 7h10v7H3z"/></svg>';
const offertDe = (cle) => offerts.find((m) => `morceaux/${m.fichier}` === cle);
const titreDe = (cle) => { const o = offertDe(cle); return o ? titreOffert(o) : (progression.morceaux[cle]?.titre || cle.replace(/\.[^.]+$/, '')).replace(/\((corrigé|corrected)\)/, `(${t('corrigé')})`); };
const TEINTES = ['violet', 'vert', 'bleu', 'terre', 'prune'], NIVEAUX = ['', 'Débutant', 'Facile', 'Moyen', 'Difficile'];
const couverture = (cle) => { const o = offertDe(cle), f = progression.morceaux[cle]; return { dessin: o?.dessin ?? f?.dessin, couleur: FEUTRES[TEINTES[o?.niveau ?? 0]], part: completion(f) / 100 }; };
const ETOILE = '<svg width="15" height="15" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="m10 1 2.7 5.9 6.3.8-4.6 4.4 1.2 6.4L10 15.4l-5.6 3.1 1.2-6.4L1 7.7l6.3-.8z"/></svg>';
const CORBEILLE = '<svg width="18" height="20" viewBox="0 0 18 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 4.5h16M6 4V1.5h6V4M3 4.5l1 14h10l1-14M7 8.5v6M11 8.5v6"/></svg>';
const telephone = matchMedia('(max-width: 700px)');
const compositeur = (a) => (a === 'Feltro' ? '' : a === 'Traditionnel' ? t('Traditionnel') : t(a).split(',')[0].replace(/^.*? (\S+(?: fils| II)?)$/, '$1'));
const enTemps = (s) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}`);
const plat = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').toLowerCase();

// Titre en grand ; la parenthèse finale et le numéro d'œuvre passent en sous-titre.
function titrer(el, texte) {
  const lie = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, '’').replace(/(op\.|n°|BWV) /g, '$1\u00a0').replace(/ ([!?:;])/g, '\u00a0$1').replace(/_/g, '_<wbr>').replace(/(^|\s)([^\s<&]{1,6}-[^\s<&]{1,4})(?=[\s,]|$)/g, '$1<span class="entier">$2</span>');
  let [, corps, note = ''] = /^(.+?)\s*(?:\(([^()]*)\))?$/.exec(texte) ?? [0, texte];
  const oeuvre = /^(.+), ((?:BWV|op\.) .+)$/.exec(corps);
  if (oeuvre) { corps = oeuvre[1]; note = note ? `${oeuvre[2]}, ${note}` : oeuvre[2]; }
  el.innerHTML = lie(corps) + (note ? ` <small>${lie(note)}</small>` : '');
}

const gravures = new Map(), glyphes = document.body.appendChild(propre('<svg xmlns="http://www.w3.org/2000/svg" class="glyphes" aria-hidden="true"><defs/></svg>')).firstChild;
function ajouterGlyphes(l = {}) {
  for (const [id, d] of Object.entries(l)) if (/^\w{4}$/.test(id) && !document.getElementById(`g-${id}`)) {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.id = `g-${id}`;
    p.setAttribute('transform', 'scale(1,-1)');
    p.setAttribute('d', d);
    glyphes.append(p);
  }
}
// Sans portée calculable : cinq lignes vides, jamais de fausses notes.
const VIDE = { x: 0, l: 9000, h: 2000, page: [540, 720, 900, 1080, 1260].map((y) => `<path d="M0 ${y} L9000 ${y}" stroke-width="13"/>`).join('') };
function poserPortee(boite, g) {
  if (boite.gravure === (g ?? VIDE)) return;
  boite.gravure = g ?? VIDE;
  const { x, l, h, page } = g?.page ? g : VIDE;
  boite.replaceChildren(propre(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" class="portee" viewBox="${Number(x)} -250 ${Number(l)} ${Number(h) + 450}" preserveAspectRatio="xMinYMid" aria-hidden="true">${page}</svg>`));
}

let gravuresLancees = 0;
async function graverMiennes(noms) {
  const tour = ++gravuresLancees;
  if (noms.every((n) => gravures.has(n))) return;
  const cache = await globalThis.caches?.open('portees').catch(() => null);
  for (const cle of noms) {
    if (gravures.has(cle)) continue;
    let g = {};
    try {
      const tampon = await stockage.lire(cle), roles = progression.morceaux[cle]?.roles, ou = `portees/1-${await empreinte(tampon)}-${encodeURIComponent(JSON.stringify(roles ?? 0))}`;
      const deja = await cache?.match(ou);
      if (deja) g = await deja.json();
      else {
        await gravure;
        await new Promise((ok) => setTimeout(ok, 30));
        if (tour !== gravuresLancees || ecran !== 'bibliotheque') return;
        const lu = await matiere(cle, tampon);
        g = await partition.incipit(lu.midi ? midiVersXml(lu.midi, roles).xml : lu.donnees, lu.midi ? null : roles);
        await cache?.put(ou, new Response(JSON.stringify(g))).catch(() => {});
      }
    } catch (e) { console.warn(cle, e.message); }
    if (tour !== gravuresLancees) return;
    ajouterGlyphes(g.glyphes);
    gravures.set(cle, g);
    if (ecran === 'bibliotheque') await lister(false);
  }
}

const vignettes = new Map();
function pochette(cle, { clos = false } = {}) {
  const o = offertDe(cle), titre = titreDe(cle), f = progression.morceaux[cle], pct = clos ? 0 : completion(f), recital = !clos && f?.recital?.reussi && f.recital.note, fini = recital || pct === 100, g = gravures.get(cle);
  const auteur = o ? compositeur(o.auteur) : g?.auteur ?? '', duree = o?.duree ?? g?.duree, etat = JSON.stringify([titre, clos, pct, recital, auteur, duree]), deja = vignettes.get(cle);
  if (deja?.etat === etat) { poserPortee(deja.li.querySelector('.notes'), g); return deja.li; }
  const li = document.createElement('li'), b = document.createElement('button');
  li.dataset.cle = cle;
  li.dataset.mots = plat(`${titre} ${o ? `${o.auteur} ${t(o.auteur)}` : g?.auteur ?? ''}`);
  li.className = fini ? '' : pct ? 'entame' : '';
  b.className = `pochette n${o?.niveau ?? 0}${clos ? ' clos' : fini ? ' fini' : pct ? ' commence' : ''}`;
  b.innerHTML = `<b class="titre"></b> <span class="notes"></span><span class="meta"><span></span> <b></b></span>${pct && !fini ? '<i class="part"></i>' : ''}`;
  titrer(b.firstChild, titre);
  poserPortee(b.querySelector('.notes'), g);
  b.querySelector('.meta span').textContent = auteur;
  const etape = b.querySelector('.meta b');
  if (clos) etape.innerHTML = CADENAS;
  else if (fini) etape.innerHTML = ETOILE + (recital ? t('Récital {n} %', { n: recital }) : t('Terminé'));
  else etape.textContent = pct ? pourcent(pct) : duree ? enTemps(duree) : '';
  b.querySelector('.part')?.style.setProperty('--p', `${pct}%`);
  b.setAttribute('aria-label', [titre, auteur, o && t(NIVEAUX[o.niveau]), clos ? t('avec la licence') : fini ? etape.textContent : pct ? pourcent(pct) : ''].filter(Boolean).join(', '));
  b.onclick = () => { if (clos) return montrerLicence(t('« {titre} » fait partie de la bibliothèque complète.', { titre })); ouvrir(cle); };
  li.append(b);
  if (!o) {
    const x = document.createElement('button');
    x.className = 'oter';
    x.innerHTML = CORBEILLE;
    x.setAttribute('aria-label', t('Supprimer {nom}', { nom: titre }));
    x.onclick = () => demanderSuppression(cle, li, x);
    li.append(x);
  }
  vignettes.set(cle, { etat, li });
  return li;
}
function demanderSuppression(cle, li, bouton) {
  document.querySelector('.demande')?.remove();
  const d = document.createElement('li'), s = document.createElement('span'), non = document.createElement('button'), oui = document.createElement('button');
  d.className = 'demande';
  s.textContent = t('Supprimer « {titre} » et sa progression ?', { titre: titreDe(cle) });
  non.textContent = t('Garder');
  oui.textContent = t('Supprimer');
  non.onclick = () => { d.remove(); bouton.focus(); };
  d.onkeydown = (e) => { if (e.key === 'Escape') { e.stopPropagation(); non.click(); } };
  oui.onclick = async () => {
    try { await stockage.oter(cle); } catch (e) { return annoncer(panne(e), 'erreur', 6000); }
    delete progression.morceaux[cle];
    vignettes.delete(cle);
    gravures.delete(cle);
    if (progression.dernier === cle) delete progression.dernier;
    if (nom === cle) { nom = piece = brut = null; }
    sauver();
    d.remove();
    await lister();
    $('liste').querySelector('button').focus();
  };
  d.append(s, non, oui);
  let fin = li; // la question se pose sous le rang, sans couvrir la partition
  while (fin.nextElementSibling && fin.nextElementSibling.offsetTop === li.offsetTop) fin = fin.nextElementSibling;
  fin.after(d);
  non.focus({ preventScroll: true });
  d.scrollIntoView({ block: 'nearest' });
}

let plies = null, toutes = false, clesUne = '';
const cherches = () => plat($('chercher').value).split(/\s+/).filter(Boolean);
async function lister(graver = true) {
  const noms = await stockage.lister(), vu = new Map();
  for (const j of Object.keys(progression.journal ?? {}).sort()) for (const n of Object.keys(progression.journal[j].m ?? {})) vu.set(n, j);
  if (progression.dernier) vu.set(progression.dernier, '9');
  noms.sort((a, b) => (vu.get(b) ?? '').localeCompare(vu.get(a) ?? '') || titreDe(a).localeCompare(titreDe(b)));
  if (!$('ajouter')) {
    const plus = document.createElement('li'), b = document.createElement('button');
    b.id = 'ajouter';
    b.append(Object.assign(document.createElement('b'), { textContent: t('Ajouter une partition') }));
    b.onclick = () => montrerBoite('ajout');
    plus.append(b);
    $('liste').append(plus);
  }
  const demande = $('liste').querySelector('.demande');
  if (!demande) $('liste').replaceChildren($('ajouter').parentNode, ...noms.map((n) => pochette(n)));
  else for (const n of noms) pochette(n);
  dessinerUne(noms);
  for (const l of document.querySelectorAll('#offerts ul')) l.replaceChildren(...offerts.filter((m) => m.niveau === Number(l.dataset.rayon)).sort((x, y) => (complet() ? 0 : !!y.libre - !!x.libre)).map((m) => pochette(`morceaux/${m.fichier}`, { clos: !m.libre && !complet() })));
  $('miennes').classList.toggle('neuves', !noms.length);
  if (!noms.length) $('miennes').classList.remove('gere');
  $('a-debloquer').hidden = complet();
  $('a-debloquer-dit').textContent = t('{n} morceaux offerts, {m} avec la licence.', { n: offerts.filter((m) => m.libre).length, m: offerts.filter((m) => !m.libre).length });
  $('debloquer').textContent = enLigne && BOUTIQUE.lien ? t('Débloquer pour {prix}', { prix: euros(BOUTIQUE.prix) }) : t('Voir la licence');
  ranger();
  if (graver) graverMiennes(noms);
}
// Ce qui se voit : recherche, étagères ouvertes, morceau déjà à l'affiche.
function ranger() {
  const mots = cherches(), cherche = mots.length > 0, une = offertDe(clesUne);
  plies ??= new Set(telephone.matches ? [0, 1, 2, 3, 4].filter((n) => n !== (une?.niveau ?? 0)) : []);
  $('une').hidden = cherche;
  if (cherche) $('a-debloquer').hidden = true; else $('a-debloquer').hidden = complet();
  const place = telephone.matches ? 5 : Math.max(2, Math.floor(($('liste').clientWidth + 12) / 237) * 2 - 1);
  let trouves = 0;
  for (const rayon of document.querySelectorAll('.rayon[data-niveau-rayon]')) {
    const n = Number(rayon.dataset.niveauRayon), liste = rayon.querySelector('ul'), tous = [...liste.children].filter((li) => li.dataset.cle), neuves = !n && !tous.length;
    const bons = tous.filter((li) => mots.every((q) => li.dataset.mots.includes(q)) && (cherche || !n || li.dataset.cle !== clesUne));
    const vus = cherche || n || toutes ? bons : bons.slice(0, place), ouvert = cherche || neuves || !plies.has(n), bouton = rayon.querySelector('.plier');
    for (const li of tous) li.hidden = !vus.includes(li);
    trouves += bons.length;
    rayon.hidden = cherche && !bons.length;
    liste.hidden = !ouvert;
    bouton.disabled = cherche || neuves;
    bouton.setAttribute('aria-expanded', ouvert);
    const reussis = n ? offerts.filter((m) => m.niveau === n && progression.morceaux[`morceaux/${m.fichier}`]?.recital?.reussi).length : 0;
    bouton.querySelector('.compte').textContent = cherche ? bons.length : neuves ? '' : !n ? tous.length : [t(bons.length < tous.length ? '{n} autres morceaux' : '{n} morceaux', { n: bons.length }), reussis && t(reussis > 1 ? '{n} réussis' : '{n} réussi', { n: reussis })].filter(Boolean).join(', ');
    if (!n) {
      $('ajouter').parentNode.hidden = cherche;
      $('gerer').hidden = !tous.length || cherche || !ouvert;
      $('gerer').textContent = t(rayon.classList.contains('gere') ? 'Terminer' : 'Gérer');
      $('voir-toutes').hidden = !ouvert || vus.length === bons.length;
      $('voir-toutes').textContent = t('Voir les {n} partitions', { n: bons.length });
    }
  }
  const offertsVus = [...document.querySelectorAll('#offerts .rayon')].some((x) => !x.hidden);
  $('offerts-titre').hidden = !offertsVus;
  $('aucun').hidden = !cherche || trouves > 0;
  $('trouves').textContent = !cherche ? '' : t(trouves > 1 || (!trouves && langue === 'en') ? '{n} résultats' : '{n} résultat', { n: trouves });
  ajusterAffiches();
}
for (const b of document.querySelectorAll('.plier')) b.onclick = () => {
  const n = Number(b.dataset.niveau);
  if (!plies.delete(n)) plies.add(n);
  sonner('cran', n, 5);
  ranger();
};
$('chercher').oninput = ranger;
$('gerer').onclick = () => { document.querySelector('.demande')?.remove(); $('miennes').classList.toggle('gere'); ranger(); };
$('voir-toutes').onclick = () => { toutes = true; ranger(); $('liste').querySelector('.pochette').focus(); };
$('debloquer').onclick = () => montrerLicence();

// Le titre prend le plus grand corps qui tient ; s'il ne tient toujours pas, l'affiche grandit.
function calerTitre(el) {
  const une = el.id === 'une-titre', tel = telephone.matches, support = une ? $('une-affiche') : el.parentNode;
  const corps = une ? Array.from({ length: 80 }, (_, i) => (tel ? 46 : 84) - i).filter((c) => c >= 16) : support.classList.contains('commence') ? (tel ? [26, 21] : [38, 28]) : tel ? [24, 19] : [28, 21];
  support.style.height = '';
  for (const coupe of ['normal', 'anywhere']) for (const c of corps) {
    el.style.overflowWrap = coupe;
    el.style.fontSize = `${c}px`;
    if (el.scrollHeight <= el.clientHeight + (une ? 0.05 : 0.28) * c && el.scrollWidth <= el.clientWidth && !(tel && !une && c === corps[0] && el.clientHeight > c * 1.9)) return;
  }
  support.style.height = `${support.offsetHeight + el.scrollHeight - el.clientHeight}px`;
}
// Même échelle partout : seules les mesures entières qui tiennent sont montrées.
function rognerPortee(boite) {
  const svg = boite.firstChild, mesures = [...svg.querySelectorAll('.measure')];
  for (const x of mesures) x.style.display = '';
  svg.style.height = '';
  if (!mesures.length) return;
  const droite = boite.getBoundingClientRect().right + 1, bords = mesures.map((x) => x.getBoundingClientRect().right);
  mesures.forEach((x, i) => { if (i && bords.slice(1, i + 1).some((b) => b > droite)) x.style.display = 'none'; });
  if (bords[0] > droite) svg.style.height = `${(svg.clientHeight * boite.clientWidth) / (bords[0] - svg.getBoundingClientRect().left)}px`;
}
function ajusterAffiches() {
  for (const el of document.querySelectorAll('#une-titre, .pochette .titre')) if (el.clientWidth) calerTitre(el);
  for (const el of document.querySelectorAll('.pochette .notes')) if (el.clientWidth) rognerPortee(el);
}
let largeurVue = 0;
new ResizeObserver(([{ contentRect: { width } }]) => { if (width && width !== largeurVue) { largeurVue = width; if (stockage && plies) ranger(); } }).observe($('bibliotheque'));
new ResizeObserver(() => { if (ecran === 'profil') ajusterAffiches(); }).observe($('profil'));

function enCours(noms) {
  const der = progression.dernier, connu = der && (offertDe(der) ? offertDe(der).libre || complet() : noms.includes(der));
  const cle = connu ? der : `morceaux/${prefs.profil === 'jouer' ? 'prelude-en-do' : 'ode-a-la-joie'}.musicxml`;
  const f = progression.morceaux[cle], suite = f?.suite?.langue === langue ? f.suite.texte : '';
  return { connu, cle, f, suite, reprendre: () => { if (connu && suite && prefs.profil !== 'jouer') prefs.onglet = 'apprendre'; ouvrir(cle); } };
}
function dessinerUne(noms) {
  const { connu, cle, f, suite, reprendre } = enCours(noms), pct = completion(f);
  const accueillir = !connu && prefs.profil === 'jouer' && !noms.length;
  const o = accueillir ? null : offertDe(cle);
  clesUne = accueillir ? '' : cle;
  $('une-affiche').className = `n${o?.niveau ?? 0}`;
  titrer($('une-titre'), accueillir ? t('Ajoute ta première partition.') : titreDe(cle));
  $('une-meta').textContent = accueillir ? '' : o ? [t(NIVEAUX[o.niveau]), o.auteur !== 'Feltro' && t(o.auteur)].filter(Boolean).join(', ') : gravures.get(cle)?.auteur ?? '';
  poserPortee($('une-portee'), accueillir ? null : gravures.get(cle));
  $('une-suite').textContent = accueillir ? t("Un fichier PDF, MusicXML ou MIDI, et elle te suit pendant que tu joues.")
    : pct === 100 ? t('100 % : tu maîtrises ce morceau. Rejoue-le pour le plaisir.')
      : connu ? (suite && prefs.profil !== 'jouer' ? `${capitale(suite)}.` : t(pct ? 'Reprends où tu en étais.' : 'Pose tes mains et joue : la partition te suit.')) : t(prefs.profil === 'jouer' ? 'Pose tes mains et joue : la partition te suit.' : 'Un premier morceau à jouer tout de suite, étape par étape.');
  $('continuer').textContent = t(accueillir ? 'Ajouter ma partition' : connu ? 'Continuer' : 'Commencer');
  $('continuer').onclick = () => (accueillir ? montrerBoite('ajout') : reprendre());
  $('une-pct').hidden = !connu || !pct || pct === 100;
  $('une-part').style.setProperty('--p', `${pct}%`);
  $('une-pct').lastElementChild.textContent = pourcent(pct);
  $('une-autre').textContent = accueillir ? t('Essayer avec {titre}', { titre: titreDe(cle) }) : '';
  $('une-autre').hidden = !accueillir;
  $('une-autre').onclick = () => ouvrir(cle);
}
async function montrerBibliotheque() {
  dernierChoix++;
  arreter();
  if (!$('resultat').hidden) fermerResultat();
  if (!$('annonce').classList.contains('erreur')) taireAnnonce();
  ecran = document.body.dataset.ecran = 'bibliotheque';
  document.body.classList.remove('profil');
  if (history.state && !recul) { recul = true; history.back(); }
  document.title = 'Feltro';
  clearTimeout(arrivee);
  document.body.classList.add('arrive');
  arrivee = setTimeout(() => document.body.classList.remove('arrive'), 1100);
  afficherJour();
  await lister();
  $('continuer').focus({ preventScroll: true });
}
function dorerPochette() {
  const de = partOuverte, vers = nom && completion(progression.morceaux[nom]);
  partOuverte = null;
  if (de === null || !(vers > de)) return false;
  const debut = performance.now() + 250, duree = calme.matches ? 0 : 1100;
  sonner('dorure', piece.quintes);
  if (!duree) return true;
  const animer = () => {
    if (ecran !== 'bibliotheque') return;
    const x = Math.max(0, Math.min(1, (performance.now() - debut) / duree)), part = de + (vers - de) * (1 - (1 - x) ** 3);
    $('une-part').style.setProperty('--p', `${part}%`);
    if (x < 1) requestAnimationFrame(animer);
  };
  requestAnimationFrame(animer);
  return true;
}
const viserJouer = () => { if (!document.querySelector('dialog[open]')) $(!$('carte').hidden ? 'carte-encore' : 'jouer').focus({ preventScroll: true }); return true; };
let recul = false, arrivee = 0;
function montrerJeu() {
  ecran = document.body.dataset.ecran = 'jeu';
  document.body.classList.remove('profil');
  reveiller();
  inscrire('jeu');
}
// Une seule étape au-dessus de la bibliothèque : un morceau ouvert depuis le profil prend sa place.
function inscrire(etat) { if (!recul && !history.state?.[etat]) history[history.state ? 'replaceState' : 'pushState']({ [etat]: 1 }, ''); }
const relister = () => { afficherJour(); return ecran === 'profil' ? dessinerProfil() : ecran === 'bibliotheque' && lister(); };
window.addEventListener('popstate', () => {
  if (recul) { recul = false; if (ecran !== 'bibliotheque') inscrire(ecran); return; }
  // Éditeur ouvert : Retour le ferme (il demande s'il reste des corrections) et laisse le morceau.
  if ($('retouche')) { history.pushState({ jeu: 1 }, ''); $('retouche').close(); return; }
  for (const d of document.querySelectorAll('dialog[open]:not(#doublon)')) d.close();
  if (history.state?.profil) { if (ecran !== 'profil') montrerProfil(); } else if (!history.state?.jeu) { if (ecran !== 'bibliotheque') montrerBibliotheque(); } else if (ecran !== 'jeu' && nom) ouvrir(nom); else if (ecran !== 'jeu') { recul = true; history.back(); }
});

const REFUS = [
  [/\.msc[xz]$/i, 'Fichier MuseScore : exporte-le en MusicXML depuis MuseScore Studio, puis ajoute-le ici.'],
  [/\.(sib|musx?|dorico|enc|capx?|gpx?|gp[3-5]|ly|nwc|ptb|tg)$/i, 'Fichier d’un logiciel de partition : exporte-le en MusicXML depuis ce logiciel, puis ajoute-le ici.'],
  [/\.(jpe?g|png|heic|heif|webp|gif|bmp|tiff?|avif)$/i, 'Feltro ne lit pas les photos ni les images. Il faut un fichier PDF, MusicXML ou MIDI.'],
  [/(?<!\.(mid|midi|mxl|musicxml|xml))$/i, 'Format non pris en charge : il faut un fichier PDF, MusicXML ou MIDI.'],
];
async function bloquee(contenu) {
  if (complet()) return false;
  const essai = (progression.essai ??= {}), trace = await empreinte(contenu);
  if (Object.keys(essai).length < ESSAI || essai[trace] || progression.copies?.[trace]) return false;
  montrerLicence(t('Tu as déjà ajouté ta partition gratuite. Avec la licence, tu en ajoutes sans limite.'));
  return true;
}
let demandes = 0;
let guet = null;
async function importer(fichier) {
  if (!fichier || $('doublon').open) return;
  guet?.disconnect();
  if (!$('accueil').hidden) {
    guet = new MutationObserver(() => { if ($('accueil').hidden) importer(fichier); });
    guet.observe($('accueil'), { attributes: true, attributeFilter: ['hidden'] });
    return true;
  }
  const pdf = /\.pdf$/i.test(fichier.name), refus = !pdf && REFUS.find(([re]) => re.test(fichier.name));
  if (refus) return annoncer(refus[1], 'erreur', 9000);
  if (fichier.size > 20e6) return annoncer('Ce fichier est trop gros : 20 Mo au plus.', 'erreur', 6000);
  const demande = ++demandes, jouait = moteur.actif;
  try {
    const tampon = await fichier.arrayBuffer();
    if ($('ajout').open) $('ajout').close();
    const lu = pdf ? await convertirPdf(tampon, fichier.name) : null;
    if (pdf && !lu) return;
    const contenu = lu ? new TextEncoder().encode(lu.xml).buffer : tampon;
    if (await bloquee(contenu)) return;
    const avant = await stockage.lister(), range = await stockage.ranger(raccourcir(lu ? fichier.name.replace(/\.pdf$/i, '.musicxml') : fichier.name), contenu);
    if (demande !== demandes || (moteur.actif && !jouait)) {
      await relister();
      annoncer(t('« {titre} » est rangé dans ta bibliothèque.', { titre: titreDe(range) }), 'reussi', 6000);
      sonner('importer');
      return true;
    }
    if (range === nom) { montrerJeu(); return true; }
    const ouvert = await ouvrir(range, demande, 'importer');
    if (ouvert) {
      if (lu) annoncer(resumer(lu), 'reussi', lu.douteuses.length || lu.portees > 2 ? 10000 : 5000);
      return true;
    } else if (ouvert === false && !avant.includes(range)) {
      await stockage.oter(range);
      delete progression.morceaux[range];
      sauver();
      await relister();
    }
  } catch (e) { annoncer(panne(e), 'erreur', 6000); }
}

function resumer({ mesures: n, douteuses, portees, coupe }) {
  const l = douteuses.slice(0, 8).map((k) => etiquette(k - 1)).join(', ') + (douteuses.length > 8 ? '…' : ''), v = { n, l };
  const etat = !douteuses.length ? t('PDF lu : {n} mesures.', v) : douteuses.length > Math.max(2, n * 0.1) ? t('PDF lu, mais il est de qualité moyenne : il y aura peut-être des pertes. Compare les mesures {l} avec ton PDF.', v) : t(douteuses.length > 1 ? 'PDF lu : {n} mesures. Compare les mesures {l} avec ton PDF.' : 'PDF lu : {n} mesures. Compare la mesure {l} avec ton PDF.', v);
  return [etat, portees > 2 && t("Il a {n} portées : tu joues les deux du bas, l'ordinateur joue le reste.", { n: portees }), coupe && t('Seules les 80 premières pages sont lues.')].filter(Boolean).join(' ');
}
async function convertirPdf(tampon, nomFichier) {
  annoncer('Lecture du PDF…', '', 60000);
  try {
    const [pdfjs, { lirePdf }] = await Promise.all([import('../vendor/pdf/pdf.min.mjs'), import('./pdf-xml.js')]);
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf/pdf.worker.min.mjs', import.meta.url).href;
    const lu = await lirePdf(tampon, pdfjs, nomFichier);
    if (lu.douteuses.length > Math.max(3, lu.mesures * 0.5)) throw new RangeError();
    taireAnnonce();
    return lu;
  } catch (e) {
    taireAnnonce();
    if (e.name === 'PasswordException') annoncer('Ce PDF est protégé par un mot de passe.', 'erreur', 6000);
    else if (e.name === 'InvalidPDFException') annoncer("Ce fichier n'est pas un PDF lisible.", 'erreur', 6000);
    else if (e.raison === 'hors') annoncer('Je ne trouve pas de partition dans ce PDF.', 'erreur', 7000);
    else if (e.raison === 'orchestre') annoncer(t('Cette partition est écrite pour plusieurs instruments ({n} portées). Prends plutôt la partie de piano.', { n: e.n }), 'erreur', 9000);
    else montrerBoite('convertir');
    return null;
  }
}

// Un .mxl que le navigateur ne sait pas déplier part tel quel chez Verovio.
const matiere = async (n, tampon) => (/\.midi?$/i.test(n) ? { midi: lireMidi(tampon) } : { donnees: await deplier(tampon).catch(() => tampon) });

let dernierChoix = 0;
async function ouvrir(n, demande = ++demandes, bruit = 'ouvrir') {
  arreter();
  if (!$('resultat').hidden) fermerResultat();
  taireAnnonce();
  const avant = { nom, brut, ecran }, choix = ++dernierChoix;
  if (prefs.onglet === 'recital') prefs.onglet = prefs.profil === 'jouer' ? 'jouer' : 'apprendre';
  let rep = null;
  if (n === nom && piece) { montrerJeu(); choisirOnglet(prefs.onglet); await redessiner(); presenter(); return viserJouer(); }
  try {
    if (!partition.tk) { annoncer('Ouverture du morceau…', '', 300000); await gravure; taireAnnonce(); }
    rep = n.startsWith('morceaux/') ? await fetch(n) : null;
    const tampon = rep ? (rep.ok ? await rep.arrayBuffer() : null) : await stockage.lire(n);
    if (choix !== dernierChoix) return null;
    if (!tampon) throw new Error('Fichier introuvable.');
    if (!rep && await bloquee(tampon)) return false;
    const lu = await matiere(n, tampon);
    if (choix !== dernierChoix) return null;
    brut = lu;
    nom = n;
    prise = [];
    dernier = null;
    $('caler').disabled = true;
    conseil = null;
    montrerJeu();
    await construire();
    if (choix !== dernierChoix) return null;
    progression.dernier = n;
    const trace = rep ? null : await empreinte(tampon);
    if (trace && !progression.copies?.[trace]) { (progression.essai ??= {})[trace] = 1; afficherLicence(); }
    sauver();
    if (bruit === 'ouvrir') presenter(); else { bruits.quintes = piece.quintes; partOuverte = completion(fiche()); sonner(bruit); }
    return true;
  } catch (e) {
    if (choix !== dernierChoix) return null;
    if (!partition.tk) relancer('Feltro n\'a pas pu charger son moteur de partitions. Vérifie ta connexion.');
    else annoncer(`${n.replace(/^morceaux\//, '')}${langue === 'fr' ? ' ' : ''}: ${t(panne(e))}${n.startsWith('morceaux/') || /Aucune note|de nouveau|réessaie|autre fichier/.test(panne(e)) ? '' : ` ${t('Réexporte-le en MusicXML depuis ton logiciel de partition.')}`}`, 'erreur', 10000);
    const touche = nom !== avant.nom;
    ({ nom, brut } = avant);
    if (avant.ecran !== 'jeu' || !nom) {
      if (touche) nom = piece = brut = null;
      await (avant.ecran === 'profil' ? montrerProfil() : montrerBibliotheque());
    } else if (touche) await construire();
    return false;
  }
}

async function construire() {
  const roles = fiche().roles;
  let voies;
  if (brut.midi) {
    const conv = midiVersXml(brut.midi, roles);
    voies = conv.voies;
    partition.transposition = fiche().transpose || 0;
    piece = partition.charger(conv.xml, null);
  } else {
    partition.transposition = fiche().transpose || 0;
    piece = partition.charger(brut.donnees, roles);
    voies = piece.voies;
  }
  piece.voies = voies;
  moteur.charger(piece);
  clavier.bemols = piece.bemols;
  cascade.etats.clear();
  if (!offertDe(nom)) {
    gravures.delete(nom);
    const mien = piece.notes.filter((n) => n.main !== 'A');
    Object.assign(fiche(), { titre: (!brut.midi && piece.titre) || undefined, dessin: empreindre(mien) });
  }
  $('titre').textContent = titreDe(nom);
  const scenette = document.querySelector('.scene');
  scenette.className = `scene n${offertDe(nom)?.niveau ?? 0}`;
  const teinte = getComputedStyle(scenette).getPropertyValue('--t').trim();
  document.body.style.setProperty('--t', teinte);
  // Fond des tuiles : la couleur du morceau, presque noire, pour garder le contraste.
  cascade.fond = `#${[1, 3, 5].map((i) => Math.round(parseInt(teinte.slice(i, i + 2), 16) * 0.3 + 11).toString(16).padStart(2, '0')).join('')}`;
  poserPortee($('chemin-portee'), gravures.get(nom));
  $('auteur').textContent = t((!brut.midi && piece.auteur) || '');
  hauteurs = [...new Set(piece.notes.filter((n) => n.main !== 'A').map((n) => n.p))];
  cadrer();
  document.title = `${$('titre').textContent} · Feltro`;
  for (const id of ['m0', 'm1']) { $(id).min = etiquette(0); $(id).max = etiquette(piece.mesures.length - 1); }
  $('jouer').disabled = false;
  selectionner(0, piece.mesures.length - 1);
  monterParcours();
  choisirOnglet(prefs.onglet);
  await partition.dessiner();
  $('defile').scrollTop = 0;
  rafraichir();
  viserJouer();
  const n = parcours.nouvelles, total = piece.mesures.length;
  if (piece.reprises && !fiche().reprises) { fiche().reprises = 1; sauver(); annoncer('Ce morceau a des reprises. Joue-le sans les répéter.', '', 8000); }
  else if (guide && total >= 24 && n <= total * 0.85 && !fiche().repere) { fiche().repere = 1; sauver(); annoncer(t('Des passages reviennent : {n} mesures à apprendre sur {m}.', { n, m: total }), '', 6000); }
}

function selectionner(a, b) {
  if (!piece) return;
  const max = piece.mesures.length - 1;
  a = Math.max(0, Math.min(max, a)); b = Math.max(0, Math.min(max, b));
  [r.m0, r.m1] = a <= b ? [a, b] : [b, a];
  $('m0').value = etiquette(r.m0);
  $('m1').value = etiquette(r.m1);
  rafraichir();
  afficherReglages();
}
const taille = () => (innerWidth < 600 ? Math.max(22, prefs.zoom - 19) : prefs.zoom);
const recolorer = () => { for (const [n, etat] of cascade.etats) partition.marquer(n, etat); };
const redessiner = async () => {
  for (const d of partition.signes.splice(0)) d.remove();
  partition.zoom = taille();
  if (!(await partition.dessiner())) return;
  recolorer();
  rafraichir();
};
const entier = () => r.m0 === 0 && r.m1 === piece.mesures.length - 1;
const nommerZone = ({ m0, m1 }) => (etiquette(m0) === etiquette(m1) ? t('mesure {a}', { a: etiquette(m0) }) : t(etiquette(m1) === etiquette(m0) + 1 ? 'mesures {a} et {b}' : 'mesures {a} à {b}', { a: etiquette(m0), b: etiquette(m1) }));
const capitale = (x) => x.charAt(0).toUpperCase() + x.slice(1);
function rafraichir() {
  if (!piece) return;
  reveiller();
  if (innerWidth < 900) cadrer();
  partition.partager();
  if (vue === 'double' && !moteur.actif) partition.montrer(r.m0);
  partition.surcouche(r.m0, r.m1, onglet === 'recital' || moteur.actif ? {} : fiche().chaleur);
  $('legende').hidden = !$('calque').querySelector('.chaleur');
  proposer();
}

const calme = matchMedia('(prefers-reduced-motion: reduce)');
const glisser = (boite) => {
  const b = boite.querySelector('[aria-pressed=true]');
  if (!b?.offsetWidth) return boite.classList.remove('pret');
  boite.style.setProperty('--x', `${b.offsetLeft}px`);
  boite.style.setProperty('--l', `${b.offsetWidth}px`);
  if (boite.scrollWidth > boite.clientWidth) boite.scrollTo({ left: b.offsetLeft + b.offsetWidth / 2 - boite.clientWidth / 2, behavior: calme.matches ? 'auto' : 'smooth' });
  if (!boite.classList.contains('pret')) requestAnimationFrame(() => boite.classList.add('pret'));
};
const glissieres = [$('tempo-ecoute')];
for (const g of glissieres) { g.classList.add('glisse'); new ResizeObserver(() => glisser(g)).observe(g); }
function afficherReglages() {
  reveiller();
  const demi = (piece && fiche().transpose) || 0;
  $('transpo-texte').textContent = !demi ? t("Tonalité d'origine") : t(Math.abs(demi) === 1 ? '{n} demi-ton' : '{n} demi-tons', { n: `${demi > 0 ? '+' : '−'}${Math.abs(demi)}` });
  document.querySelector('[data-transpo="0"]').setAttribute('aria-pressed', !demi);
  const enCours = moteur.actif || attenteSuite || repos;
  for (const b of document.querySelectorAll('button[data-mode]')) b.setAttribute('aria-pressed', onglet === 'jouer' && b.dataset.mode === r.mode);
  for (const b of document.querySelectorAll('[data-mains]')) b.setAttribute('aria-pressed', b.dataset.mains === r.mains);
  for (const b of document.querySelectorAll('[data-onglet]')) b.setAttribute('aria-pressed', b.dataset.onglet === onglet || (b.dataset.onglet === 'jouer' && onglet === 'recital'));
  $('vitesse').value = Math.round(r.vitesse * 100);
  const bpm = piece ? Math.round(piece.temps.bpm(piece.mesures[r.m0].q0) * r.vitesse) : null;
  $('vitesse-texte').textContent = r.mode !== 'live' ? `${pourcent(Math.round(r.vitesse * 100))}${bpm ? `, ${t('{n} à la minute', { n: bpm })}` : ''}` : t('À ton rythme');
  $('jouer-texte').textContent = t(relecture ? 'Arrêter' : onglet === 'recital' ? (scene ? 'Terminer' : 'Commencer') : enCours ? 'Arrêter' : r.mode === 'ecoute' ? 'Écouter' : 'Jouer');
  $('options-texte').textContent = t(onglet !== 'jouer' || r.mains === 'DG' ? 'Options' : r.mains === 'G' ? 'Main gauche' : 'Main droite');
  basculerScene(!!(enCours || scene || relecture));
  rangerJouer();
  $('panneau-score').hidden = !prefs.effets || !enCours || !!scene || r.mode === 'ecoute';
  $('allure').hidden = !!relecture || onglet !== 'jouer' || r.mode === 'live';
  $('tempo-ecoute').hidden = !!relecture || !piece || !guide || r.mode !== 'ecoute';
  for (const b of document.querySelectorAll('[data-ecoute]')) b.setAttribute('aria-pressed', Number(b.dataset.ecoute) === Math.round(r.vitesse * 100));
  $('touche-do').hidden = enCours || !!scene || prefs.source === 'touches' || ['live', 'ecoute'].includes(r.mode);
  $('allure-texte').textContent = pourcent(Math.round(r.vitesse * 100));
  $('tuiles').hidden = !piece;
  const bat = battue();
  $('battement').hidden = !piece || !!relecture;
  $('battement').setAttribute('aria-pressed', bat);
  $('battement').title = t(r.micro ? 'Coupé avec le micro, pour que Feltro ne s\'entende pas lui-même' : bat ? 'Couper le métronome' : 'Activer le métronome');
  $('metronome').checked = bat;
  $('tuiles').lastElementChild.textContent = t(guide ? 'Partition' : 'Tuiles');
  $('tuiles').title = t(guide ? 'Afficher la partition' : 'Afficher les tuiles');
  $('tuiles').setAttribute('aria-pressed', guide ? vue !== 'cascade' : vue !== 'partition');
  $('passage').hidden = !piece || entier();
  if (piece) {
    const suite = document.createElement('small');
    suite.textContent = prefs.boucle && r.mode !== 'ecoute' ? t(', en boucle') : '';
    $('bandeau-titre').replaceChildren(entier() ? t('Tout le morceau') : capitale(nommerZone(r)), ...(entier() ? [] : [suite]));
    $('passage').textContent = t('Tout');
  }
  if (piece && parcours) dessinerFil();
  document.body.dataset.mode = r.mode;
  document.body.dataset.onglet = onglet;
  document.querySelector('#facons [data-onglet]').classList.toggle('or', !!piece && !!fiche().recital?.reussi && onglet !== 'recital');
  glissieres.forEach(glisser);
  document.body.classList.toggle('grand', prefs.grand && !(tactile && prefs.source === 'touches') && onglet !== 'apprendre' && vue === 'partition');
  document.body.classList.toggle('enscene', !!scene);
  document.body.classList.toggle('effets', prefs.effets);
  $('grand').checked = prefs.grand;
  $('reecouter').hidden = !prise.length || enCours || onglet === 'recital';
  proposer();
}
function dessinerFil() {
  const c = parcours.sections[parcours.s], e = parcours.courante;
  $('fil-titre').textContent = onglet !== 'apprendre' ? $('titre').textContent : !c.entier && c.m1 - c.m0 + 1 === piece.mesures.length ? parcours.nom : `${c.entier ? t('Tout le morceau') : capitale(nommerZone(e))}${t(' : ')}${parcours.nom.charAt(0).toLowerCase()}${parcours.nom.slice(1)}`;
}
function choisirOnglet(o) {
  arreter();
  if (!$('annonce').classList.contains('erreur')) taireAnnonce();
  partition.nettoyer();
  cascade.etats.clear();
  document.body.dataset.multi = 1;
  onglet = prefs.onglet = o;
  guide = o === 'apprendre';
  if (!piece) return afficherReglages();
  if (guide) appliquerEtape();
  else {
    Object.assign(r, { mode: o === 'recital' ? 'tempo' : prefs.mode, mains: o === 'recital' ? 'DG' : prefs.mains || 'DG', vitesse: o === 'recital' ? 1 : allure(prefs.mode) });
    selectionner(0, piece.mesures.length - 1);
  }
  cadrer();
  sauver();
}
for (const b of document.querySelectorAll('[data-onglet]')) b.onclick = () => { choisirOnglet(b.dataset.onglet); if (b.dataset.onglet === 'recital') sonner('cran', 4, 5); else sonner('toucher'); ajuster(); };

let minuterieTaille, depart = null;
const malTaillee = () => { const l = $('partition').clientWidth; return l > 0 && Math.abs(l - partition.trace) > 1; };
async function ajuster() { clearTimeout(minuterieTaille); if (piece && partition.trace && malTaillee()) await redessiner(); }
async function retailler() {
  if (!piece || ecran !== 'jeu' || !malTaillee()) return;
  if (!moteur.actif && !scene && !relecture) return redessiner();
  for (const d of partition.signes.splice(0)) d.remove();
  partition.zoom = taille();
  partition.points = null;
  if (!(await partition.dessiner())) return;
  partition.ligne = null;
  recolorer();
  partition.surcouche(r.m0, r.m1, {});
  $('legende').hidden = true;
  partition.viser(partition.visees);
  reveiller();
}
async function lancer(joue = null) {
  taire();
  bruits.taire();
  if (parBouton) sonner('appui');
  parBouton = false;
  if (r.mode !== 'ecoute' && !tampon && sourd()) return couper();
  const moi = (depart = Symbol());
  if (prefs.source === 'micro' && !micro.ouvert && r.mode !== 'ecoute') {
    await choisirSource('micro');
    if (depart !== moi) return;
    if (!micro.ouvert) { depart = null; return; }
  }
  propose = false;
  if (guide && r.mode === 'tempo' && (prefs.aideTempo ?? 0) < 3) { prefs.aideTempo = (prefs.aideTempo ?? 0) + 1; annoncer("Suis le métronome : ici, les notes n'attendent plus.", '', 4500); }
  if (prefs.source === 'touches' && !tactile && r.mode !== 'ecoute' && r.mains === 'DG' && (prefs.aideMains ?? 0) < 2) { prefs.aideMains = (prefs.aideMains ?? 0) + 1; annoncer(guide ? 'Tes deux mains partagent les mêmes lettres.' : 'Les mêmes lettres servent aux deux mains. Commence avec une seule.', '', guide ? 4000 : 6000); }
  if (onglet === 'jouer') (prefs.lus ??= {})[r.mode] = (prefs.lus[r.mode] ?? 0) + 1;
  if (tropLarge()) { prevenus.add(nom); annoncer("Trop large pour ton clavier. Choisis une seule main dans les options.", '', 6000); }
  if (joue === null && r.mode === 'attente' && $('annonce').hidden && (prefs.aides ?? 0) < 3) { prefs.aides = (prefs.aides ?? 0) + 1; annoncer(prefs.source === 'touches' && !tactile ? 'Tape la lettre écrite sur la touche allumée.' : 'Joue la touche allumée sur le clavier.', '', 4000); }
  clearTimeout(attenteSuite);
  attenteSuite = null;
  partition.nettoyer();
  cascade.etats.clear();
  clavier.attendre(new Map());
  cacherCarte();
  if (malTaillee()) { await ajuster(); if (depart !== moi) return; }
  await moteur.demarrer(joue).catch((e) => annoncer(e.message, 'erreur', 6000));
  if (depart === moi) depart = null;
  afficherReglages();
}
// Au repos dans Apprendre, le bouton principal est dans l'étape en cours ; sinon, dans la barre du haut.
function rangerJouer(action = document.querySelector('#etapes .action')) {
  const jouer = $('jouer'), lieu = guide && action && !document.body.classList.contains('joue') ? action : document.querySelector('.commandes');
  if (jouer.parentNode === lieu) return;
  const vise = document.activeElement === jouer;
  lieu.append(jouer, $('tempo-ecoute'));
  if (vise) jouer.focus({ preventScroll: true });
}
const montrerEtape = () => requestAnimationFrame(() => $('etapes').querySelector('.encours')?.scrollIntoView({ block: 'center' }));
function basculerScene(joue) {
  const corps = document.body.classList;
  if (corps.contains('joue') === joue) return;
  const avant = !joue && ecran === 'jeu' && !calme.matches ? $('clavier').getBoundingClientRect().top : null;
  corps.toggle('joue', joue);
  const ecart = avant === null ? 0 : avant - $('clavier').getBoundingClientRect().top;
  if (ecart > 1) $('clavier').animate([{ transform: `translateY(${ecart}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2, .8, .2, 1)' });
}
let repos = null;
function reposer(suite) {
  const pas = [], finir = () => {
    if (repos !== finir) return;
    pas.forEach(clearTimeout);
    repos = null;
    $('fin-ecoute').hidden = true;
    document.body.classList.remove('repos', 'sortie');
    suite();
  };
  repos = finir;
  $('fin-ecoute').hidden = false;
  document.body.classList.add('repos');
  afficherReglages();
  sonner('ouvrir', piece.quintes);
  if (!calme.matches) pas.push(setTimeout(() => document.body.classList.add('sortie'), 1350));
  pas.push(setTimeout(finir, calme.matches ? 1000 : 1650));
}
function arreter() {
  repos?.();
  taire();
  clearTimeout(attenteSuite);
  attenteSuite = null;
  cacherCarte();
  scene = depart = null;
  moteur.arreter();
  clavier.attendre(new Map());
  partition.viser([]);
  partition.cacherCurseur();
  afficherReglages();
}
const allure = (mode) => (mode === 'live' ? 1 : prefs.vitesse || (mode !== 'tempo' || prefs.profil === 'jouer' ? 1 : 0.7));
const battue = () => !r.micro && !!(['live', 'attente'].includes(r.mode) ? r.battue : r.metronome);
function reglerMetronome(oui) {
  if (r.micro) { annoncer('Avec le micro, le métronome reste coupé.', '', 4500); return afficherReglages(); }
  prefs[['live', 'attente'].includes(r.mode) ? 'battue' : 'metronome'] = oui;
  moteur.regler(oui);
  r[['live', 'attente'].includes(r.mode) ? 'battue' : 'metronome'] = oui;
  if (oui && !moteur.actif) annoncer(piece ? t('Métronome activé, à {n} battements par minute. Il démarre avec toi.', { n: Math.round(piece.temps.bpm(piece.mesures[r.m0].q0) * r.vitesse) }) : 'Métronome activé.', '', 2600);
  afficherReglages();
  sauver();
  sonner('basculer', oui);
}
$('battement').onclick = () => { reglerMetronome(!battue()); $('battement').blur(); };
$('metronome').onchange = () => reglerMetronome($('metronome').checked);
function regler(changement) {
  const enCours = moteur.actif || attenteSuite;
  arreter();
  Object.assign(r, changement);
  if (changement.mode) { prefs.mode = r.mode; r.vitesse = allure(r.mode); sauver(); }
  if (changement.mains) { prefs.mains = r.mains; sauver(); }
  afficherReglages();
  if (enCours) lancer();
}

moteur.addEventListener('etape', ({ detail }) => {
  reveiller();
  if (r.mode === 'live') partition.viser(detail.notes);
  if (r.mode !== 'live' && !scene) clavier.attendre(new Map(detail.patience ? [] : detail.notes.map((n) => [n.p, n.main])));
  if (r.mode === 'attente' && !detail.patience) lireA(t('À jouer : {notes}', { notes: detail.notes.map((n) => clavier.nommer(n.p)).join(', ') }));
});
moteur.addEventListener('courante', ({ detail }) => { if (!scene) partition.viser(detail); });
moteur.addEventListener('verdict', ({ detail }) => {
  if (scene) return;
  if (detail.etat === 'manquee') aider(); else suiteFautes = 0;
  partition.marquer(detail.note, detail.etat);
  cascade.etats.set(detail.note, detail.etat);
  if (detail.etat === 'manquee') return perdre(t('Manquée'));
  const avant = score.multi;
  score.bonne(detail.etat);
  if (prefs.effets) {
    effets.note(detail.note.p, detail.etat, score.multi);
    if (score.multi > avant) { effets.palier(); rebondir($('multi')); }
  }
  afficherScore(detail.etat, detail.etat === 'juste' ? '' : t({ avance: 'En avance', retard: 'En retard' }[detail.etat]));
});
let fautesVues = [0, 0];
let suiteFautes = 0, allureDite = false;
// Plusieurs fautes d'affilée : montrer la touche quand la partition attend, conseiller de ralentir au tempo.
function aider({ p, attendues } = {}) {
  suiteFautes++;
  if (r.mode === 'attente' && attendues?.length && suiteFautes % 4 === 0) {
    if (!petit() && attendues.some((q) => q % 12 === p % 12)) return;
    clavier.montrer(attendues);
    annoncer(t('Joue ce qui clignote : {x}.', { x: attendues.map((q) => clavier.nommer(q)).join(', ') }), '', 5000);
  } else if (r.mode === 'tempo' && onglet === 'jouer' && suiteFautes >= 8 && !allureDite && r.vitesse > 0.6) {
    allureDite = true;
    annoncer('Trop rapide ? Choisis une allure plus lente.', '', 5000);
  }
}
moteur.addEventListener('jugement', ({ detail }) => {
  const { multi, points } = score, fautes = [0, 0];
  for (const { manquees, fausses } of detail) { fautes[0] += fausses; fautes[1] += manquees.length; }
  score.rejouer(detail);
  const motif = fautes[0] > fautesVues[0] ? t('Fausse note') : fautes[1] > fautesVues[1] ? t('Manquée') : '';
  fautesVues = fautes;
  if (motif) return afficherScore('rate', score.multi < multi ? t('{motif} : tu redescends à ×{n}', { motif, n: score.multi }) : motif);
  if (prefs.effets && score.multi > multi) rebondir($('multi'));
  if (score.points !== points) afficherScore('', '');
});
moteur.addEventListener('terminus', () => {
  sauver();
  annoncer('Fin du morceau. Continue, ou arrête pour voir ton bilan.', 'reussi', 5000);
  const q = piece.quintes;
  setTimeout(() => { if (moteur.actif && r.mode === 'live' && !micro.ouvert && performance.now() - derniereNote > 1100) bruits.passage(3, q); }, 1200);
});
moteur.addEventListener('patience', () => { if ((prefs.patience ?? 0) >= 3 || !$('annonce').hidden) return; prefs.patience = (prefs.patience ?? 0) + 1; annoncer("Un peu tôt. Attends l'autre main.", '', 2600); });
moteur.addEventListener('fausse', ({ detail }) => { if (scene) return; aider(detail); perdre(detail.attendues?.length && !detail.attendues.includes(detail.p) ? t('{joue} au lieu de {attendu}', { joue: clavier.nommer(detail.p), attendu: detail.attendues.map((q) => clavier.nommer(q)).join(', ') }) : t('Fausse note')); if (prefs.effets) effets.note(detail.p, 'faux', 1); });
moteur.addEventListener('depart', () => {
  suiteFautes = 0;
  allureDite = false;
  if (r.mode !== 'ecoute') { prise = []; derniereNote = performance.now(); }
  score.remettre(r.mode === 'tempo' ? r.vitesse : 1);
  pointsVus = 0;
  fautesVues = [0, 0];
  afficherScore('', '');
});

let pointsVus = 0;
function rebondir(el) { el.classList.remove('bond'); void el.offsetWidth; el.classList.add('bond'); }
function perdre(motif) {
  afficherScore('rate', score.rater() ? t('{motif} : tu redescends à ×{n}', { motif, n: score.multi }) : motif);
}
function afficherScore(classe, texte) {
  reveiller();
  document.body.dataset.multi = score.multi;
  $('multi').textContent = `×${score.multi}`;
  if (texte && prefs.effets && $('annonce').hidden) ecrireMessage(texte, classe, 1400);
}

let minuteries = [];
function cacherCarte() {
  minuteries.forEach(clearTimeout);
  minuteries = [];
  $('carte').hidden = true;
  proposer();
}
const nommerSuite = (e) => (e.mode === 'tempo' ? t('{v} %, au métronome', { v: Math.round(e.vitesse * 100) }) : `${e.court.charAt(0).toLowerCase()}${e.court.slice(1)}`);
const pireMesure = (b) => { const [k] = Object.entries(b.parMesure ?? {}).filter(([, x]) => x.err).sort((x, y) => y[1].err / (y[1].n || 1) - x[1].err / (x[1].n || 1))[0] ?? []; return k === undefined ? null : Number(k); };
const enPoints = (d) => (d === 1 ? t('1 point') : t('{n} points', { n: d }));
function comparer(resultat, n) {
  const [cas, d] = evolution(resultat, n) ?? [], x = enPoints(d);
  if (cas === 'record') return t('Nouveau record : {x} de mieux.', { x });
  if (cas === 'mieux') return t('{x} de mieux que ton dernier essai.', { x });
  if (cas === 'moins') return t('{x} de moins que ton dernier essai.', { x });
  return cas ? t('Même score que ton dernier essai.') : '';
}
const manque = (n) => t('Encore {x} pour la 3e étoile.', { x: enPoints(REUSSITE - n) });
const DUREE_SCORE = 1000;
let compte = null;
function compterScore(n, avant) {
  const debut = performance.now(), depart = avant !== null && n > avant ? avant : 0, moi = (compte = Symbol()), duree = effets.calme.matches ? 0 : DUREE_SCORE;
  const bas = [0, ...SEUILS], etoiles = document.querySelectorAll('.etoiles i');
  const poser = (x) => {
    const ici = depart + (n - depart) * (1 - (1 - x) ** 3);
    $('carte-note').textContent = Math.round(ici);
    etoiles.forEach((e, i) => e.style.setProperty('--p', Math.max(0, Math.min(1, (ici - bas[i]) / (bas[i + 1] - bas[i])))));
  };
  const avancer = () => {
    if (compte !== moi) return;
    const x = duree ? Math.min(1, (performance.now() - debut) / duree) : 1;
    poser(x);
    if (x < 1) requestAnimationFrame(avancer);
  };
  poser(0);
  avancer();
  if (duree && n > depart) sonner('montee', depart, n, piece.quintes);
  minuteries.push(setTimeout(() => { if (compte === moi) { compte = null; poser(1); } }, duree + 100));
  return SEUILS.map((s, i) => 120 * i + duree * (s <= depart || n <= depart ? 0 : 1 - Math.cbrt(1 - Math.min(1, (s - depart) / (n - depart)))));
}
function montrerCarte(resultat, { texte, etat = '', fete = false, suite = false, bouton = '', jour = 0, arret = false, recital = false, bilan = null }) {
  cacherCarte();
  const { avant = null, mieux = false } = resultat, boite = document.querySelector('.etoiles');
  $('carte-score').hidden = !bilan;
  boite.hidden = !guide && !prefs.effets;
  boite.classList.remove('parfait');
  $('carte').className = [etat, mieux ? 'mieux' : ''].filter(Boolean).join(' ');
  $('carte-suite').hidden = suite;
  const plusDoux = guide && !etat && r.mode === 'tempo' && !resultat.etoiles ? parcours.sections[parcours.s].etapes.findLastIndex((e) => e.mode === 'attente') : -1;
  const plein = guide && etat && !parcours.remonte && !choisirApresFin && parcours.courante.mode === 'tempo' && parcours.courante.vitesse < 1 ? parcours.sections[parcours.s].etapes.findLastIndex((e) => e.vitesse === 1 && e.mode === 'tempo') : -1;
  const lente = guide && !etat ? parcours.proposee : null, c = parcours.courante, change = (v) => () => { arreter(); parcours.ralentir(v); appliquerEtape(); };
  const [mot, agir] = !guide ? (recital ? [t('Passer au récital'), versRecital] : conseil ? [t('Travailler ce passage'), () => travailler(conseil.action)] : [])
    : lente ? [t('Ralentir à {v} %', { v: Math.round(lente * 100) }), change(lente)]
      : !etat && parcours.ralentie ? [t('Revenir à {v} %', { v: Math.round(c.vitesse * 100) }), change(c.vitesse)]
        : plein >= 0 ? [t('Passer au tempo normal'), () => allerEtape(parcours.s, plein)]
          : plusDoux >= 0 ? [t('À ton rythme'), () => allerEtape(parcours.s, plusDoux)] : [];
  $('carte-travail').hidden = !mot;
  $('carte-travail').textContent = mot ?? '';
  $('carte-travail').onclick = agir ?? null;
  $('carte-encore').textContent = bouton || t('Recommencer');
  $('carte-encore').className = guide || (!conseil && !recital) ? 'principal' : '';
  $('carte-travail').className = guide ? '' : 'principal';
  $('carte-texte').textContent = texte;
  $('carte-record').textContent = bilan && avant > bilan.note ? t('Record {n} %', { n: avant }) : '';
  const record = bilan ? comparer(resultat, bilan.note) : '';
  $('carte-evolution').textContent = guide && bilan ? [record, resultat.etoiles < 3 ? manque(bilan.note) : ''].filter(Boolean).join(' ') : '';
  const plus = (ms, f) => minuteries.push(setTimeout(f, ms));
  const etoiles = [...document.querySelectorAll('.etoiles i')];
  etoiles.forEach((i) => { i.className = ''; i.style.setProperty('--p', 0); });
  $('carte').hidden = false;
  if (!suite && !document.querySelector('dialog[open]')) $('carte-encore').focus({ preventScroll: true });
  $('invite').hidden = true;
  montrerEtape();
  lireA([texte.replace(/\.$/, ''), bilan ? pourcent(bilan.note) : '', arret ? '' : t('Étoiles gagnées : {n} sur 3', { n: resultat.etoiles }), record].filter(Boolean).join('. '));
  const instants = bilan ? compterScore(bilan.note, avant) : [];
  if (bilan && !boite.hidden) for (let i = 0; i < resultat.etoiles; i++) plus(instants[i], () => {
    etoiles[i].className = 'gagnee';
    const b = etoiles[i].getBoundingClientRect();
    if (prefs.effets) effets.eclat(b.left + b.width / 2, b.top + b.height / 2);
    reveiller();
    sonner('etoile', i, piece.quintes);
  });
  const apres = 300 + (bilan && !effets.calme.matches ? DUREE_SCORE : 0);
  if (resultat.parfait) plus(apres, () => document.querySelector('.etoiles').classList.add('parfait'));
  const gagne = mieux && !guide ? `+ ${pourcent(bilan.note - avant)}` : jour > 1 ? t('Jour {n}', { n: jour }) : '';
  if (gagne) plus(apres, () => {
    $('carte-record').textContent = gagne;
    rebondir($('carte-record'));
    if (!prefs.effets) return;
    const c = $('carte-record').getBoundingClientRect();
    effets.eclat(c.left + c.width / 2, c.top + c.height / 2);
    reveiller();
  });
  if (prefs.effets && fete) plus(apres, () => { effets.fete(); reveiller(); });
  if (!arret) plus(apres + 120, () => (fete && guide ? sonner('sceau', piece.quintes) : mieux ? sonner('record', piece.quintes) : sonner('passage', resultat.etoiles, piece.quintes)));
  if (neuves.length) plus(apres + 650, () => {
    const n = neuves.length;
    eclos = true;
    dessinerSections();
    neuves = [];
    eclos = false;
    if (n > 1) sonner('vague', n, piece.quintes);
  });
  if (viseAtteinte) { viseAtteinte = false; plus(arret ? 200 : apres + 2100, () => sonner('objectif', piece.quintes)); }
  if (suite) plus(6000, cacherCarte);
}
function arreterAvecBilan() {
  if (onglet === 'jouer' && moteur.actif && r.mode === 'live') moteur.jugerLive();
  const vues = onglet === 'jouer' && moteur.actif && r.mode !== 'ecoute' ? moteur.attendues.filter((a) => a.etat) : [], fausses = [...moteur.fausses || []];
  arreter();
  if (vues.length < 4) { if (viseAtteinte) { viseAtteinte = false; sonner('objectif', piece.quintes); } return; }
  noterJustesse(progression.journal, vues.filter((a) => a.etat !== 'manquee').length, vues.length + fausses.length);
  sauver();
  const k = Math.max(...vues.map((a) => a.note.mesure));
  conseil = conseiller({ piece, jugees: vues, fausses, arrets: moteur.hesitations, mains: r.mains, mode: r.mode, vitesse: r.vitesse, decalage: 0, rythmePct: null });
  if (conseil?.action.entier) Object.assign(conseil.action, { m0: r.m0, m1: r.m1 });
  montrerCarte({ etoiles: 0 }, { texte: conseil ? phrase(conseil) : moteur.fini && r.mode === 'live' ? t('Sans faute.') : t('Arrêt mesure {k}.', { k: etiquette(k) }), arret: true });
}
const versRecital = () => { choisirApresFin = false; choisirOnglet('recital'); ajuster(); };
$('carte-encore').onclick = () => { if (choisirApresFin) return versRecital(); parBouton = true; lancer(); };
$('resultat-travail').onclick = () => travailler(conseil.action);
moteur.addEventListener('impossible', ({ detail }) => {
  annoncer(detail, 'erreur');
  // Rien à jouer, donc aucune étoile possible : l'étape ne doit pas retenir la suite.
  if (guide) { parcours.faites.add(parcours.cle(parcours.s, parcours.e)); dessinerParcours(); }
});
moteur.addEventListener('fin', ({ detail }) => {
  finie = performance.now();
  clavier.attendre(new Map());
  partition.viser([]);
  partition.cacherCurseur();
  if (scene) {
    scene.fini = true;
    if (prise.length) return afficherReglages();
    return finirRecital();
  }
  if (detail.mode === 'ecoute') reposer(() => conclure(detail)); else conclure(detail);
});
function conclure(b) {
  if (b.mode === 'tempo' && !b.trouvees) {
    annoncer('Aucune note entendue, je mets en pause.', '', 4000);
    return afficherReglages();
  }
  let resultat = null;
  choisirApresFin = false;
  const pire = pireMesure(b);
  if (b.mode !== 'ecoute') {
    dernier = b;
    noterJustesse(progression.journal, b.trouvees, b.total + b.fausses);
    resultat = enregistrer(records(), b, score.points);
    envoyerResultat();
    parcours.partager(records(), b);
    const { chaleur } = fiche();
    for (const [k, m] of Object.entries(b.parMesure)) {
      const e = Math.min(1, m.err / Math.max(1, m.n));
      chaleur[k] = k in chaleur ? Math.round((0.5 * chaleur[k] + 0.5 * e) * 100) / 100 : Math.round(e * 100) / 100;
    }
    conseil = conseiller({ piece, jugees: moteur.attendues, fausses: moteur.fausses, arrets: moteur.hesitations, mains: b.mains, mode: b.mode, vitesse: b.vitesse, decalage: b.decalage || 0, rythmePct: b.rythmePct });
    if (conseil?.action.entier) Object.assign(conseil.action, { m0: b.m0, m1: b.m1 });
    $('caler').disabled = b.mode !== 'tempo';
  }
  let suite = prefs.boucle && b.mode !== 'ecoute' && !entier(), texte = '', etat = '', bouton = '', fete = false, jour = 0;
  neuve = null;
  neuves = [];
  $('avance-barre').style.transform = 'scaleX(1)';
  if (guide) {
    const avant = parcours.s, k = parcours.cle(avant, parcours.e), avis = parcours.juger(b);
    ({ texte } = avis);
    etat = avis.type === 'encore' ? '' : 'reussi';
    if (etat && parcours.faites.has(k)) neuve = k;
    choisirApresFin = avis.type === 'termine';
    fete = choisirApresFin;
    if (parcours.s !== avant && parcours.sectionFaite(avant)) {
      const n = parcours.freres(avant).filter((i) => i !== avant);
      fete = true;
      neuves = [avant, ...n];
      texte = `${t("{zone} : c'est acquis.", { zone: capitale(nommerZone(parcours.sections[avant])) })}${n.length ? ` ${revient(n.length)}` : ''}`;
    }
    else if (avis.type === 'reussi' && !parcours.remonte) texte = `${t(resultat?.parfait ? 'Sans faute.' : 'Réussi.')} ${t('Suite : {x}.', { x: nommerSuite(parcours.courante) })}`;
    bouton = choisirApresFin ? t('Passer au récital') : etat ? t('Continuer') : parcours.ralentie ? t('Réessayer à {v} %', { v: Math.round(parcours.vitesse * 100) }) : t('Réessayer');
    fiche().parcours = parcours.sauver();
    suite = false;
    const auj = ((progression.journal ??= {})[cleJour()] ??= { s: 0, m: {} });
    if (etat && b.mode !== 'ecoute' && !auj.f) { auj.f = 1; jour = serie(progression.journal); afficherJour(); }
    if (!choisirApresFin) appliquerEtape();
  } else if (suite && b.mode === 'tempo' && prefs.accelerer && b.note >= REUSSITE && r.vitesse < 1) {
    r.vitesse = Math.min(1, Math.round((r.vitesse + 0.05) * 100) / 100);
    texte = t('On passe à {v} %', { v: Math.round(r.vitesse * 100) });
    etat = 'reussi';
  }
  if (!texte && resultat && resultat.etoiles < 3) texte = guide ? (pire === null ? t('Presque.') : t('À revoir : {zone}.', { zone: nommerZone({ m0: pire, m1: pire }) })) : conseil ? phrase(conseil) : '';
  const parfait = !guide && !texte && resultat?.parfait, recital = !guide && !texte && resultat?.etoiles === 3 && !suite && entier() && r.mains === 'DG' && !fiche().recital?.reussi;
  if (!texte && resultat) texte = [parfait && t('Sans faute.'), recital ? t('Prêt pour le récital.') : !parfait && t(suite ? 'On recommence.' : 'Bien joué.')].filter(Boolean).join(' ');
  dorer(b, resultat?.etoiles ?? 0);
  if (resultat) montrerCarte(resultat, { texte, etat, fete, suite, bouton, jour, recital, bilan: b });
  dessinerParcours();
  rafraichir();
  if (resultat) $('invite').hidden = true;
  sauver();
  if (suite) attenteSuite = setTimeout(() => lancer(), 2800);
  afficherReglages();
}
let neuve = null, neuves = [], eclos = false;
const revient = (n) => t(n === 1 ? 'Ce passage revient une fois.' : 'Ce passage revient {n} fois.', { n });
let choisirApresFin = false;
$('chemin').addEventListener('click', (e) => { if (!e.target.closest('button')) cacherCarte(); });

const phrase = (c) => t(MOTS[c.cas], { ...c.valeurs, k: c.mesure === undefined ? '' : etiquette(c.mesure), zone: c.m0 === undefined ? '' : nommerZone(c) });
function travailler({ mode, mains, vitesse, m0, m1 }) {
  fermerResultat();
  choisirOnglet('jouer');
  Object.assign(r, { mode, mains, vitesse });
  $('boucle').checked = prefs.boucle = true;
  selectionner(m0, m1);
  partition.montrer(m0);
  cadrer();
}
// Les 3 mesures voisines qui cumulent le plus d'erreurs, pour une boucle contiguë.
function passageFaible() {
  const c = fiche().chaleur, n = piece.mesures.length, w = Math.min(3, n);
  let mieux = 0, m0 = 0;
  for (let a = 0; a + w <= n; a++) {
    let s = 0;
    for (let k = a; k < a + w; k++) s += Number(c[k]) || 0;
    if (s > mieux) { mieux = s; m0 = a; }
  }
  return mieux > 0.12 ? { m0, m1: m0 + w - 1 } : null;
}
$('pires').onclick = () => {
  const z = piece && passageFaible();
  if (!z) return;
  travailler({ mode: 'attente', mains: 'DG', vitesse: allure('attente'), ...z });
  annoncer(t('Mesures {a} à {b}, en boucle', { a: etiquette(z.m0), b: etiquette(z.m1) }), 'reussi', 3500);
};
function dorer(b, etoiles) {
  const n = piece.mesures.length, f = fiche(), d = f.dore?.length === n ? f.dore : Array(n).fill(0);
  const hausser = (a, z, v) => { for (let k = a; k <= z; k++) d[k] = Math.max(d[k], Math.round(v * 100) / 100); };
  parcours.sections.forEach((s, i) => {
    const jouables = s.etapes.map((e, j) => [e, j]).filter(([e]) => e.mode !== 'ecoute' && e.m0 === s.m0), faites = jouables.filter(([, j]) => parcours.faites.has(parcours.cle(i, j))).length;
    if (faites) hausser(s.m0, s.m1, s.entier ? 0.4 + (0.6 * faites) / jouables.length : faites / jouables.length);
  });
  if (b?.mains === 'DG' && etoiles >= 2) hausser(b.m0, b.m1, b.mode === 'tempo' ? Math.min(1, b.vitesse) : 0.5);
  f.dore = d;
  noterSuite();
}
function noterSuite() {
  const e = parcours.courante;
  fiche().suite = { langue, texte: `${nommerZone(e)}, ${e.nom.charAt(0).toLowerCase()}${e.nom.slice(1)}` };
}

async function commencerRecital() {
  arreter();
  bruits.taire();
  if (parBouton) sonner('appui');
  parBouton = false;
  if (!hauteurs.length) return annoncer('Aucune note pour cette main dans ces mesures.', 'erreur');
  if (!tampon && sourd()) return couper();
  conseil = null;
  scene = { fini: false };
  afficherReglages();
  const moi = scene;
  propose = false;
  await ajuster();
  if (scene !== moi) return;
  await son.pret();
  if (scene !== moi) return;
  lancerScene();
}
function lancerScene() {
  partition.nettoyer();
  cascade.etats.clear();
  clavier.attendre(new Map());
  $('defile').scrollTop = 0;
  moteur.demarrer().finally(afficherReglages);
}
const abandon = () => moteur.attendues.slice(0, moteur.prochaine).some((a) => a.t > son.entendu(derniereNote) + 1 && a.t < son.entendu(performance.now()) - 12);
setInterval(() => { if (scene && prise.length && (scene.fini ? performance.now() - derniereNote > 1800 : moteur.actif && !moteur.pause && abandon())) finirRecital(); }, 300);
async function finirRecital() {
  const notes = prise.map(({ p, t: quand }) => ({ p, t: quand })), aussi = moteur.actif || !!scene?.fini;
  arreter();
  afficherReglages();
  await ajuster();
  if (!aussi || notes.length < Math.max(4, piece.notes.length * 0.05)) { viserJouer(); return annoncer('Récital annulé : trop peu de notes entendues.', '', 4000); }
  const j = jugerRecital(piece, notes, { micro: r.micro }), f = fiche(), avant = completion(f), meilleur = f.recital;
  f.recital = { note: Math.max(meilleur?.note || 0, j.note), reussi: !!meilleur?.reussi || j.reussi, date: j.reussi && !meilleur?.reussi ? cleJour() : meilleur?.date, essais: (meilleur?.essais || 0) + 1 };
  noterJustesse(progression.journal, j.justes, j.total + j.fausses.length);
  const err = {}, compte = {};
  for (const { note: n, etat } of j.entendues) { compte[n.mesure] = (compte[n.mesure] || 0) + 1; err[n.mesure] = (err[n.mesure] || 0) + (etat === 'manquee'); }
  for (const k of [...j.fausses, ...j.arrets]) err[k] = (err[k] || 0) + 1;
  for (const k of Object.keys(compte)) f.chaleur[k] = Math.round(50 * ((f.chaleur[k] || 0) + Math.min(1, err[k] / compte[k]))) / 100;
  conseil = j.reussi && j.fausses.length + j.total - j.justes < 4 ? null : conseiller({ piece, ...j, jugees: j.entendues });
  sauver();
  envoyerResultat();
  montrerResultat(j, avant, completion(f), meilleur?.note || 0);
}
let gestesResultat = [];
function montrerResultat(j, avant, apres, meilleur = 0) {
  $('resultat').classList.toggle('gagne', j.reussi);
  $('resultat').classList.toggle('parfait', j.note === 100);
  $('resultat-morceau').textContent = titreDe(nom);
  $('resultat-titre').textContent = t(j.reussi ? 'Bravo, morceau réussi.' : j.presse > 0 && j.note >= 75 && j.joue > 0.95 ? 'Un peu trop vite.' : j.joue <= 0.95 ? 'Pas encore jusqu\'au bout.' : j.note >= 75 ? 'Tu y es presque.' : j.note >= 50 ? 'Ça prend forme.' : 'À reprendre lentement.');
  $('resultat-detail').replaceChildren(...[...(j.fausses.length > j.justes ? [] : [[`${j.justes}/${j.total}`, t('notes justes')]]), ...(r.micro ? [] : [[j.fausses.length, t(j.fausses.length > 1 || (!j.fausses.length && langue === 'en') ? 'fausses notes' : 'fausse note')]]), ...(j.fiable ? [[pourcent(j.rythme), t('de rythme régulier')]] : [])].map(([v, n]) => {
    const d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span');
    b.textContent = v;
    s.textContent = n;
    d.append(b, s);
    return d;
  }));
  $('resultat-conseil').textContent = [j.fausses.length > j.justes ? t('Trop de touches en plus : joue seulement les notes écrites.') : j.presse && j.joue > 0.95 ? t(j.presse > 0 ? 'Trop vite : vise {n} battements par minute.' : 'Trop lent : vise {n} battements par minute.', { n: j.vise }) : j.reussi ? '' : conseil && j.joue > 0.95 ? '' : t(j.note >= 90 ? "Joue jusqu'à la dernière mesure pour valider le morceau." : 'Il faut 90 % pour valider le morceau.'), conseil ? phrase(conseil) : ''].filter(Boolean).join(' ').replaceAll(' %', '\u00a0%');
  $('resultat-dit').textContent = t('Ta note : {n} %.', { n: j.note });
  $('resultat-travail').hidden = !conseil;
  $('resultat-retour').classList.toggle('principal', !conseil);
  $('resultat').hidden = false;
  isoler($('resultat'));
  $('resultat-titre').focus();
  const image = { ...couverture(nom), cadre: [0.1, 0.04, 0.9, 1.02] }, debut = performance.now(), duree = effets.calme.matches ? 0 : 2200;
  let degre = -1;
  const animer = () => {
    if ($('resultat').hidden) return;
    const x = duree ? Math.min(1, (performance.now() - debut) / duree) : 1, f = 1 - (1 - x) ** 2;
    $('resultat-note').textContent = Math.round(j.note * f);
    peindre($('resultat-image'), { ...image, part: (avant + (apres - avant) * f) / 100 });
    const d = Math.floor(f * (j.note / 100) * 10);
    if (d > degre) { degre = d; sonner('compter', d, piece.quintes); }
    if (x < 1) requestAnimationFrame(animer);
    else {
      if (j.reussi) { if (prefs.effets) effets.fete(); reveiller(); }
      sonner(j.note === 100 ? 'parfait' : j.reussi ? 'reussite' : j.note > meilleur && meilleur ? 'record' : 'presque', piece.quintes);
      if (viseAtteinte) { viseAtteinte = false; gestesResultat.push(setTimeout(() => sonner('objectif', piece.quintes), 3600)); }
    }
  };
  gestesResultat = [setTimeout(animer, 250)];
  peindre($('resultat-image'), { ...image, part: avant / 100 });
  $('resultat-note').textContent = 0;
}
function fermerResultat() {
  if ($('resultat').hidden) return;
  gestesResultat.forEach(clearTimeout);
  bruits.taire();
  $('resultat').hidden = true;
  effets.grains = [];
  isoler(null);
  viserJouer();
}
$('resultat-encore').onclick = () => { fermerResultat(); commencerRecital(); };
$('resultat-retour').onclick = () => { fermerResultat(); montrerBibliotheque(); };

function monterParcours() {
  const f = fiche().parcours;
  $('taille').value = f?.taille || prefs.taille;
  parcours = new Parcours(piece, Number($('taille').value), f, records());
  if (f && !f.ouvertes) { fiche().parcours = parcours.sauver(); sauver(); }
  dorer();
  dessinerParcours();
}
function garderFocus(boite, redessiner) {
  const i = [...boite.querySelectorAll('button')].indexOf(document.activeElement);
  redessiner();
  if (i >= 0) boite.querySelectorAll('button')[i]?.focus();
}
function dessinerParcours() {
  garderFocus($('sections'), dessinerSections);
  dessinerReprise();
  garderFocus($('etapes'), dessinerEtapes);
  const jouables = parcours.notees;
  fiche().etoiles = { gagnees: jouables.reduce((somme, e) => somme + etoilesEtape(records(), e), 0), total: jouables.length * 3 };
  const ici = parcours.sections[parcours.s].etapes.filter((e) => e.mode !== 'ecoute');
  $('total-etoiles').textContent = `★ ${ici.reduce((somme, e) => somme + etoilesEtape(records(), e), 0)} / ${ici.length * 3}`;
  $('total-etoiles').hidden = !fiche().etoiles.gagnees;
}
function choisirTranche(i) {
  const { entier: tout, groupe } = parcours.sections[parcours.s], [a, b] = groupe ?? (tout ? [i, i] : [parcours.s, parcours.s]);
  let x = i, y = i;
  if (i === a - 1) y = b;
  else if (i === b + 1) x = a;
  else if (a !== b && i === a) [x, y] = [a + 1, b];
  else if (a !== b && i === b) [x, y] = [a, b - 1];
  arreter();
  reprendrePassage(x === y ? x : y - x + 1 === parcours.simples ? parcours.sections.findIndex((s) => s.entier) : parcours.grouper(x, y));
}
const plage = (s) => (etiquette(s.m0) === etiquette(s.m1) ? `${etiquette(s.m0)}` : `${etiquette(s.m0)}–${etiquette(s.m1)}`);
const REPRISE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 4h3.500L7 20H3.500z"/><circle cx="6.500" cy="7.500" r="2.200"/><circle cx="17.500" cy="16.500" r="2.200"/></svg>';
function dessinerReprise() {
  const i = parcours.s, modele = parcours.modele(i), n = modele || parcours.sections[i].entier || parcours.sections[i].groupe ? 0 : parcours.freres(i).length - 1, zone = modele && plage(parcours.sections[modele.s]);
  const texte = modele ? t({ D: 'Main droite comme {zone}', G: 'Main gauche comme {zone}' }[modele.mains] ?? 'Mêmes notes que {zone}', { zone }) : n > 0 ? t(n === 1 ? 'Revient une fois' : 'Revient {n} fois', { n }) : '';
  $('reprise').hidden = !texte;
  $('reprise').innerHTML = texte && REPRISE;
  $('reprise').append(texte);
}
function dessinerSections() {
  const [a, b] = parcours.sections[parcours.s].groupe ?? [parcours.s, parcours.s], choix = parcours.sections.filter((s) => !s.groupe).map((s, i) => {
    const bouton = document.createElement('button');
    bouton.textContent = s.entier ? t('Tout') : plage(s);
    const part = s.etapes.filter((_, e) => parcours.faites.has(parcours.cle(i, e))).length / s.etapes.length, modele = parcours.modele(i);
    if (part && part < 1) bouton.style.setProperty('--p', `${Math.round(part * 100)}%`);
    if (modele && !modele.mains) {
      bouton.setAttribute('aria-label', `${capitale(nommerZone(s))}, ${t('Mêmes notes que {zone}', { zone: plage(parcours.sections[modele.s]) }).toLowerCase()}`);
      bouton.innerHTML = `<span>${bouton.textContent}</span><small>= ${plage(parcours.sections[modele.s])}</small>`;
      bouton.dataset.meme = modele.s;
    }
    bouton.className = s.etapes.every((e) => e.mode === 'ecoute' || etoilesEtape(records(), e) === 3) ? 'or' : parcours.sectionFaite(i) ? 'faite' : '';
    bouton.setAttribute('aria-current', i >= a && i <= b);
    if (eclos && neuves.includes(i)) { bouton.classList.add('eclot'); bouton.style.setProperty('--k', neuves.indexOf(i)); }
    if (!s.entier && parcours.simples > 1) bouton.title = modele && !modele.mains ? `${plage(s)}${t(' : ')}${t('Mêmes notes que {zone}', { zone: plage(parcours.sections[modele.s]) }).toLowerCase()}` : t('Clique aussi un passage voisin pour les travailler ensemble');
    bouton.onclick = () => { sonner('cran', i, parcours.simples + 1); if (s.entier) reprendrePassage(i); else choisirTranche(i); };
    return bouton;
  });
  const la = $('sections').children;
  if (choix.length !== la.length || choix.some((b, i) => !b.isEqualNode(la[i]))) $('sections').replaceChildren(...choix);
}
const NOTES_ICONE = '<rect x="2.6" y="13" width="5.6" height="8.4" rx="1.4"/><rect x="9.2" y="13" width="5.6" height="8.4" rx="1.4"/><rect x="15.8" y="13" width="5.6" height="8.4" rx="1.4"/>';
function icone({ mode, mains, vitesse }) {
  if (mode === 'tempo') return `<b>${Math.round(vitesse * 100)}<small>%</small></b>`;
  if (mode === 'ecoute') return '<svg viewBox="0 0 24 24"><path d="M3.5 9v6h4l5.5 4.5v-15L7.500 9z"/><path class="trait" d="M16.300 8.600a5 5 0 0 1 0 6.800M19 6a8.600 8.600 0 0 1 0 12"/></svg>';
  return `<svg viewBox="0 0 24 24">${NOTES_ICONE}${mains.includes('G') ? '<rect class="tuile-G" x="2.6" y="2.6" width="5.6" height="8" rx="1.8"/>' : ''}${mains.includes('D') ? '<rect class="tuile-D" x="15.8" y="2.6" width="5.6" height="8" rx="1.8"/>' : ''}</svg>`;
}
function dessinerEtapes() {
  const s = parcours.sections[parcours.s];
  $('chemin-titre').textContent = s.entier || s.m1 - s.m0 + 1 === piece.mesures.length ? t('Tout le morceau') : capitale(nommerZone(s));
  const complet = s.m1 - s.m0 + 1 === piece.mesures.length;
  const lignes = s.etapes.map((e, i) => {
    const li = document.createElement('li'), b = document.createElement('button'), rond = document.createElement('span'), nomEtape = document.createElement('span'), ouverte = parcours.ouverte(parcours.s, i);
    rond.className = 'rond';
    rond.setAttribute('aria-hidden', true);
    rond.innerHTML = !ouverte ? CADENAS : icone(i === parcours.e ? { ...e, vitesse: parcours.vitesse } : e);
    nomEtape.textContent = e.court;
    b.append(rond, nomEtape);
    li.className = i === parcours.e ? 'encours' : parcours.reussie(parcours.s, i) ? 'faite' : ouverte ? '' : 'close';
    if (!ouverte) b.setAttribute('aria-disabled', true);
    b.onclick = () => { if (!ouverte) return annoncer(t('Il faut 3 étoiles à l\'étape « {x} ».', { x: s.etapes.slice(0, i).findLast((_, j) => parcours.ouverte(parcours.s, j)).court })); if (i === parcours.e) return basculer(); sonner('degre', i, piece.quintes); allerEtape(parcours.s, i); };
    const n = etoilesEtape(records(), e);
    if (n || tentee(records(), e)) {
      const etoiles = document.createElement('span');
      etoiles.className = parfaite(records(), e) ? 'notees parfait' : 'notees';
      etoiles.textContent = '★'.repeat(n) + '☆'.repeat(3 - n);
      const note = noteEtape(records(), e);
      if (note !== null) { const b = document.createElement('b'); b.textContent = pourcent(note); etoiles.append(b); }
      b.append(etoiles);
    }
    if (i === parcours.e) b.setAttribute('aria-current', 'step');
    b.setAttribute('aria-label', li.className === 'faite' ? `${e.nom}, ${t('réussie')}${n ? `, ${n} / 3` : ''}${parfaite(records(), e) ? `, ${t('sans faute')}` : ''}` : i === parcours.e ? parcours.nom : ouverte ? e.nom : `${e.nom}, ${t('verrouillée')}`);
    if (parcours.cle(parcours.s, i) === neuve) li.classList.add('neuve');
    li.append(b);
    if (i === parcours.e) {
      const but = document.createElement('p'), action = document.createElement('div');
      but.className = 'but-etape';
      but.textContent = objectifEtape();
      action.className = 'action';
      rangerJouer(action);
      li.append(but, action);
    }
    return li;
  });
  $('etapes').replaceChildren(...lignes, ...(complet ? [boutonRecital()] : []));
  montrerEtape();
}
function objectifEtape() {
  const c = parcours.courante;
  if (c.mode === 'ecoute') return t('Écoute, puis joue à ton tour.');
  if (parcours.reussie(parcours.s, parcours.e)) return t('Étape réussie. Tu peux améliorer ton score.');
  const essai = records()[cleRecord(c)]?.essais?.[c.mode === 'tempo' ? Math.round(parcours.vitesse * 100) : 0];
  if (essai !== undefined && essai < REUSSITE) return `${t('Dernier essai : {n} %.', { n: essai })} ${manque(essai)}`;
  return t(parcours.ralentie ? 'Il faut 3 étoiles ({n} %) pour accélérer.' : 'Il faut 3 étoiles ({n} %) pour passer à la suite.', { n: REUSSITE });
}
function boutonRecital() {
  const li = document.createElement('li'), b = document.createElement('button'), rond = document.createElement('span'), nomEtape = document.createElement('span'), f = fiche().recital;
  li.className = f?.reussi ? 'but faite' : 'but';
  rond.className = 'rond';
  rond.setAttribute('aria-hidden', true);
  rond.innerHTML = document.querySelector('#facons svg').outerHTML;
  nomEtape.textContent = t('Récital');
  b.append(rond, nomEtape);
  if (f) { const x = document.createElement('span'); x.className = 'notees'; x.innerHTML = `<b>${pourcent(f.note)}</b>`; b.append(x); }
  b.onclick = () => { choisirOnglet('recital'); sonner('toucher'); ajuster(); };
  li.append(b);
  return li;
}
function appliquerEtape() {
  const c = parcours.courante;
  Object.assign(r, { mode: c.mode, mains: c.mains, vitesse: c.mode === 'ecoute' ? prefs.vitesseEcoute : parcours.vitesse });
  selectionner(c.m0, c.m1);
  dessinerParcours();
}
const reprendrePassage = (s) => allerEtape(s, parcours.aFaire(s));
function allerEtape(s, e) {
  const enCours = moteur.actif || attenteSuite;
  arreter();
  parcours.aller(s, e);
  fiche().parcours = parcours.sauver();
  noterSuite();
  sauver();
  appliquerEtape();
  if (enCours) lancer();
}
$('taille').onchange = () => {
  if (!piece) return;
  arreter();
  const f = fiche(), taille = Number($('taille').value);
  f.parcoursPar = { ...f.parcoursPar, [parcours.taille]: parcours.sauver() };
  parcours = new Parcours(piece, taille, f.parcoursPar[taille], records());
  f.parcours = parcours.sauver();
  sauver();
  appliquerEtape();
};
const basculer = () => {
  if (!piece) return;
  setTimeout(() => { viserJouer(); if (!moteur.actif && !scene && r.mode !== 'live') partition.montrer(r.m0); });
  if (!$('carte').hidden && choisirApresFin) return versRecital();
  if (relecture) { taire(); return afficherReglages(); }
  if (repos) return repos();
  parBouton = true;
  if (onglet === 'recital') return scene ? finirRecital() : commencerRecital();
  if (moteur.actif || attenteSuite) arreterAvecBilan(); else lancer();
};
let clicJouer = -1000;
$('jouer').onclick = (e) => {
  if (e.detail > 1 && performance.now() - clicJouer < 400) return;
  if (!moteur.actif && !scene) clicJouer = performance.now();
  basculer();
};
for (const b of document.querySelectorAll('button[data-mode]')) b.onclick = () => { sonner('cran', ['ecoute', 'attente', 'live', 'tempo'].indexOf(b.dataset.mode), 5); if (onglet === 'jouer') return regler({ mode: b.dataset.mode }); prefs.mode = b.dataset.mode; choisirOnglet('jouer'); };
for (const b of document.querySelectorAll('[data-mains]')) b.onclick = () => { sonner('cran', ['G', 'DG', 'D'].indexOf(b.dataset.mains), 3); regler({ mains: b.dataset.mains }); };
$('vitesse').oninput = () => { if (moteur.actif || attenteSuite) arreter(); if (r.mode === 'live') { r.mode = prefs.mode = 'tempo'; sauver(); } r.vitesse = prefs.vitesse = Number($('vitesse').value) / 100; afficherReglages(); sauver(); };
function poserVitesse(v) {
  const enCours = moteur.actif || attenteSuite;
  if (!moteur.changerVitesse(v)) { arreter(); r.vitesse = v; if (enCours) lancer(); }
  prefs[guide ? 'vitesseEcoute' : 'vitesse'] = v;
  sauver();
  afficherReglages();
}
for (const b of document.querySelectorAll('[data-pas]')) b.onclick = () => { poserVitesse(Math.max(0.2, Math.min(1.2, Math.round(r.vitesse * 20 + Number(b.dataset.pas)) / 20))); sonner('cran', r.vitesse * 10 - 2, 11); };
for (const b of document.querySelectorAll('[data-transpo]')) b.onclick = async () => {
  if (!piece) return;
  const f = fiche(), { m0, m1 } = r, avant = f.transpose || 0, n = b.dataset.transpo === '0' ? 0 : Math.max(-6, Math.min(6, avant + Number(b.dataset.transpo)));
  if (n === avant) return;
  arreter();
  if (n) f.transpose = n; else delete f.transpose;
  sauver();
  await construire();
  if (onglet === 'jouer') selectionner(m0, m1);
  afficherReglages();
};
for (const b of document.querySelectorAll('[data-ecoute]')) b.onclick = () => { poserVitesse(Number(b.dataset.ecoute) / 100); sonner('cran', Number(b.dataset.ecoute) / 25 - 2, 3); };
const lireMesures = () => {
  if (!piece) return;
  const lu = (id, defaut) => { const v = parseInt($(id).value, 10); return Number.isFinite(v) ? (id === 'm0' && piece.decalage === 0 && v <= 1 ? 0 : v - piece.decalage) : defaut; };
  const a = lu('m0', r.m0), b = lu('m1', r.m1);
  regler({});
  selectionner(a, b);
};
$('m0').onchange = $('m1').onchange = lireMesures;
$('tout').onclick = $('passage').onclick = () => { if (!piece || onglet !== 'jouer') return; arreter(); selectionner(0, piece.mesures.length - 1); };

for (const id of ['boucle', 'accompagnement']) $(id).onchange = () => {
  prefs[id] = $(id).checked;
  if (id !== 'boucle') r[id] = prefs[id];
  else if (!prefs.boucle) { clearTimeout(attenteSuite); attenteSuite = null; }
  afficherReglages();
  sauver();
  sonner('basculer', prefs[id]);
};

const tenuesTouches = new Map();
let ancre = null;
$('defile').addEventListener('pointerdown', (e) => {
  // Au doigt, on attend de savoir s'il défile : le clic n'arrive qu'après un simple appui.
  if (e.button === 0 && e.pointerType !== 'touch') choisirMesure(e);
});
$('defile').addEventListener('click', (e) => { if (e.pointerType === 'touch') { choisirMesure(e); ancre = null; } });
function choisirMesure(e) {
  if (!piece) return;
  const k = partition.mesureSous(e.clientX, e.clientY);
  if (k < 0 || onglet === 'recital') return;
  if (guide) {
    const s = parcours.sections.findIndex((x) => !x.entier && k >= x.m0 && k <= x.m1);
    return reprendrePassage(s);
  }
  arreter();
  ancre = e.shiftKey ? r.m0 : k;
  selectionner(ancre, k);
  afficherReglages();
}
window.addEventListener('pointermove', (e) => {
  if (ancre === null) return;
  const k = partition.mesureSous(e.clientX, e.clientY);
  if (k >= 0 && (k !== r.m0 || ancre !== r.m1) && (k !== r.m1 || ancre !== r.m0)) selectionner(ancre, k);
});
window.addEventListener('pointerup', () => { ancre = null; });
window.addEventListener('contextmenu', (e) => { if (ecran === 'jeu' && e.pointerType === 'touch' && !e.target.closest('input, textarea, dialog, #annonce')) e.preventDefault(); });

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('resultat').hidden) return fermerResultat();
  if (ecran !== 'jeu' || occupe() || e.ctrlKey || e.altKey || e.metaKey) return;
  const rangee = e.target.closest('.onglets, #facons, #sections, #etapes'), sens = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (rangee && sens) { const l = [...rangee.querySelectorAll('button')]; e.preventDefault(); return l[(l.indexOf(e.target.closest('button')) + sens + l.length) % l.length]?.focus(); }
  const saisie = e.target.matches('input:not([type=checkbox]):not([type=range]), select');
  const commande = e.target.closest('button, a, summary, input[type=checkbox], input[type=range], li[tabindex]');
  // Pas de lettres-notes pendant que Feltro joue, ni avec un piano branché si les touches n'ont pas été choisies (sansPiano).
  const classe = prefs.source === 'touches' && !saisie && !(r.mode === 'ecoute' && moteur.actif) && !(pianoVu && prefs.sansPiano) ? touches.classe(e.code) : undefined;
  if (classe !== undefined) {
    if (e.repeat || tenuesTouches.has(e.code)) return;
    if (libre() && piece && !moteur.actif) lancer();
    const l = moteur.actif || scene ? moteur.proches(classe) : entrees.map((n) => n.p).filter((p) => p % 12 === classe);
    tenuesTouches.set(e.code, l.length ? l : [60 + classe]);
    for (const p of tenuesTouches.get(e.code)) appui(p, 0.65, performance.now(), 'ecran');
    return;
  }
  if (e.code === 'Space' && !saisie && !commande) { e.preventDefault(); if (!e.repeat) basculer(); }
  if (e.key === 'Escape') { if (scene) finirRecital(); else if (moteur.actif || attenteSuite || relecture || repos) basculer(); else if (!$('carte').hidden) cacherCarte(); else $('tout').click(); }
  if (e.code === 'KeyF' && !saisie) basculerGrand();
});
window.addEventListener('keyup', (e) => {
  for (const p of tenuesTouches.get(e.code) ?? []) relache(p);
  tenuesTouches.delete(e.code);
});
window.addEventListener('blur', () => {
  for (const l of tenuesTouches.values()) for (const p of l) relache(p);
  tenuesTouches.clear();
});
document.addEventListener('click', (e) => {
  if (e.detail && ecran === 'jeu') setTimeout(() => { const a = document.activeElement; if (a?.matches('button, input[type=checkbox], input[type=range]') && !a.closest('dialog, #accueil')) a.blur(); });
});

function choisirVue(v) {
  vue = prefs.vue = document.body.dataset.vue = v;
  $('cascade').hidden = v === 'partition';
  for (const b of document.querySelectorAll('[data-vue]')) b.setAttribute('aria-pressed', b.dataset.vue === v);
}
for (const b of document.querySelectorAll('[data-vue]')) b.onclick = () => { sonner('cran', ['partition', 'double', 'cascade'].indexOf(b.dataset.vue), 3); choisirVue(b.dataset.vue); afficherReglages(); cadrer(); if (piece && ecran === 'jeu') ajuster().then(() => partition.montrer(r.m0)); sauver(); };

$('tuiles').onclick = () => {
  if (vue === 'partition' && !prefs.nomsChoisis) { prefs.noms = $('noms').checked = clavier.noms = true; clavier.etiqueter(); }
  document.querySelector(`[data-vue=${guide ? (vue === 'cascade' ? 'double' : 'cascade') : vue === 'partition' ? 'double' : 'partition'}]`).click();
};
$('retour').onclick = () => { montrerBibliotheque(); if (!dorerPochette()) sonner('toucher'); };
$('options').onclick = () => montrerBoite('panneau-options');
let echappe = false;
$('panneau-options').addEventListener('cancel', () => { echappe = true; });
$('panneau-options').querySelector('.tete button').addEventListener('click', (e) => { if (!e.detail) echappe = true; });
$('panneau-options').addEventListener('close', () => setTimeout(() => { if (ecran === 'jeu') { if (echappe) $('options').focus(); else viserJouer(); } echappe = false; }));
$('reglages-tous').onclick = () => { $('panneau-options').close(); $('reglages').click(); };
$('importer').onclick = () => {
  if (complet() || Object.keys(progression.essai ?? {}).length < ESSAI || $('liste').childElementCount < 2) return $('fichier').click();
  if ($('ajout').open) $('ajout').close();
  montrerLicence(t('Tu as déjà ajouté ta partition gratuite. Avec la licence, tu en ajoutes sans limite.'));
};
// iPhone et Android grisent les .mxl et .musicxml si la page filtre par extension : le tri se fait après le choix.
if (matchMedia('(pointer: coarse)').matches) $('fichier').removeAttribute('accept');
$('fichier').onchange = () => { importer($('fichier').files[0]); $('fichier').value = ''; };
window.addEventListener('dragover', (e) => { e.preventDefault(); document.body.classList.add('depot'); });
window.addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('depot'); });
window.addEventListener('drop', (e) => { e.preventDefault(); document.body.classList.remove('depot'); deposer(e.dataTransfer.files); });
async function deposer(fichiers) {
  const nombre = fichiers.length, premier = fichiers[0];
  if ((await importer(premier)) && nombre > 1) annoncer(t('Ajoute tes partitions une par une : seul « {titre} » a été pris.', { titre: premier.name }), '', 9000);
}

$('retoucher').onclick = async () => {
  if (!piece) return;
  $('panneau-options').close();
  arreter();
  const cle = nom, fourni = offertDe(cle), xml = brut.midi ? midiVersXml(brut.midi, fiche().roles).xml : fourni ? brut.donnees.replace(/(<(?:work|movement)-title>)[^<]*/, (_, balise) => balise + titreDe(cle)) : brut.donnees;
  const registre = fourni || progression.copies?.[await empreinte(await stockage.lire(cle))] ? 'copies' : 'essai';
  let range = null;
  try {
    const { retoucher, enregistrerCorrection } = await import('./retouche.js');
    await retoucher({
      xml, titre: titreDe(cle), mesure: r.m0, son, t, tk: partition.tk,
      enregistrer: async (corrige) => {
        const avant = range ?? (fourni ? `${titreDe(cle)}.musicxml` : cle);
        range = await enregistrerCorrection(stockage, avant, corrige);
        (progression[registre] ??= {})[await empreinte(await stockage.lire(range))] = 1;
        sauver();
        return range;
      },
    });
  } catch (e) { return annoncer(panne(e), 'erreur', 6000); }
  reveiller();
  if (!range) return;
  if (range === cle) { nom = piece = null; }
  if (await ouvrir(range)) annoncer("Partition corrigée. L'originale reste dans ta bibliothèque.", 'reussi', 4500);
};
$('mains-pistes').onclick = () => {
  $('panneau-options').close();
  const options = [['D', 'Main droite'], ['G', 'Main gauche'], ...(brut.midi ? [['AUTO', 'Partager entre les mains']] : []), ['A', "Jouée par l'ordinateur"], ['X', 'Ignorer']];
  $('pistes-liste').replaceChildren(...piece.voies.map((v) => {
    const l = document.createElement('label'), nomVoie = document.createElement('span'), s = document.createElement('select');
    l.className = 'ligne';
    nomVoie.textContent = v.nom;
    s.dataset.cle = v.cle;
    s.append(...options.map(([val, txt]) => new Option(t(txt), val, false, val === v.role)));
    l.append(nomVoie, s);
    return l;
  }));
  montrerBoite('pistes');
};
$('pistes-ok').onclick = async () => {
  const f = fiche();
  const avant = f.roles;
  f.roles = Object.fromEntries([...$('pistes-liste').querySelectorAll('select')].map((s) => [s.dataset.cle, s.value]));
  $('pistes').close();
  arreter();
  try {
    await construire();
    if (!hauteurs.length) throw new Error('Garde au moins une partie à jouer toi-même.');
    sauver();
  } catch (e) {
    f.roles = avant;
    await construire();
    annoncer(e.message, 'erreur', 6000);
  }
};

$('reglages').onclick = () => { $('choix-profil').value = prefs.profil || 'apprendre'; montrerBoite('panneau-reglages'); };
const basculerGrand = () => { prefs.grand = !prefs.grand; afficherReglages(); sauver(); };
$('grand').onchange = basculerGrand;
function choisirProfil(p) {
  const joue = p === 'jouer';
  arreter();
  Object.assign(prefs, { profil: p, noms: !joue, grand: joue, taille: joue ? 8 : 4, zoom: 55, mode: joue ? 'live' : 'attente' });
  if (prefs.source === 'touches') prefs.grand = false;
  $('zoom').value = partition.zoom = taille();
  $('noms').checked = clavier.noms = prefs.noms;
  clavier.etiqueter();
  choisirVue(joue ? 'partition' : 'double');
  choisirOnglet(joue ? 'jouer' : 'apprendre');
  if (piece && ecran === 'jeu') redessiner();
  if (stockage) relister();
  sauver();
}
$('choix-profil').onchange = () => choisirProfil($('choix-profil').value);
for (const b of document.querySelectorAll('[data-profil]')) b.onclick = () => {
  choisirProfil(b.dataset.profil);
  allerPas(b, 1);
};
function allerPas(b, sens) {
  const pas = [...document.querySelectorAll('.profils')], depart = pas.indexOf(b.closest('.profils')) + sens, i = pas[depart].id === 'choix-lecture' && prefs.profil === 'jouer' ? depart + sens : depart;
  pas.forEach((p, k) => { p.hidden = k !== i; });
  $('choix-instrument').querySelector('.pas i:nth-of-type(2)').hidden = prefs.profil === 'jouer';
  pas[i].querySelector('h1').focus();
}
for (const b of document.querySelectorAll('.retour-pas')) b.onclick = () => allerPas(b, -1);
for (const b of document.querySelectorAll('[data-lecture]')) b.onclick = () => {
  const lit = b.dataset.lecture === 'oui';
  if (!lit) { prefs.noms = $('noms').checked = clavier.noms = true; clavier.etiqueter(); prefs.grand = false; }
  choisirVue(lit ? (prefs.profil === 'jouer' ? 'partition' : 'double') : 'cascade');
  afficherReglages();
  sauver();
  allerPas(b, 1);
};
for (const b of document.querySelectorAll('[data-source]')) b.onclick = async () => {
  delete prefs.sansPiano;
  await choisirSource(b.dataset.source);
  if ($('accueil').hidden) return;
  montrerAccueil(false);
  montrerBibliotheque();
};
function isoler(el) { for (const x of document.body.children) if (!x.matches('dialog, script, #annonce, #lecteur, #effets')) x.inert = !!el && x !== el; }
function montrerAccueil(oui) {
  $('accueil').hidden = !oui;
  isoler(oui ? $('accueil') : null);
  if (oui) $('accueil').querySelector('h1').focus();
}
$('midi').onclick = () => {
  afficherInstrument();
  montrerBoite('instrument');
  if (prefs.source === 'micro' && !micro.ouvert) choisirSource('micro');
};
$('convertir-importer').onclick = () => { $('convertir').close(); $('fichier').click(); };
$('changer-instrument').onclick = () => { $('panneau-options').close(); $('midi').click(); };
$('langue').value = langue;
$('langue').onchange = () => { try { localStorage.langue = $('langue').value; } catch {} clearTimeout(minuterie); progression.prefs = prefs; progression.ecrit = Date.now(); stockage.sauver(progression).catch(garderSecours).finally(() => { gele = true; location.reload(); }); };

async function telecharger() {
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(new Blob([await exporter(stockage, { ...progression, prefs })], { type: 'application/json' }));
  lien.download = `feltro-${cleJour()}.json`;
  lien.click();
  setTimeout(() => URL.revokeObjectURL(lien.href), 10000);
}
$('exporter').onclick = async () => { await telecharger(); annoncer('Sauvegarde téléchargée. Garde ce fichier en lieu sûr.', 'reussi', 5000); };
$('restaurer').onclick = () => $('fichier-donnees').click();
$('fichier-donnees').onchange = async () => {
  const f = $('fichier-donnees').files[0];
  $('fichier-donnees').value = '';
  if (!f) return;
  if (!confirm(t("Remplacer ta progression par cette sauvegarde ? Une copie de l'actuelle sera téléchargée avant."))) return;
  arreter();
  clearTimeout(minuterie);
  gele = true;
  try {
    await telecharger();
    if (await restaurer(stockage, await f.text())) { gele = true; clearTimeout(minuterie); localStorage.removeItem('secours'); return location.reload(); }
    annoncer("Ce fichier n'est pas une sauvegarde de Feltro.", 'erreur', 6000);
  } catch { annoncer("Restauration impossible : il manque peut-être de la place sur l'appareil.", 'erreur', 8000); }
  gele = false;
};

function taire() {
  if (!relecture) return;
  clearInterval(relecture.horloge);
  relecture.gestes.forEach(clearTimeout);
  for (const n of prise) clavier.relacher(n.p);
  son.silence();
  relecture = null;
}
$('reecouter').onclick = async () => {
  $('panneau-options').close();
  arreter();
  await son.pret();
  const t0 = son.maintenant + 0.15, base = prise[0].t, notes = [...prise];
  const moi = (relecture = { gestes: [], i: 0 });
  afficherReglages();
  relecture.horloge = setInterval(() => {
    while (moi.i < notes.length && t0 + (notes[moi.i].t - base) / 1000 < son.maintenant + 0.3) {
      const n = notes[moi.i++], quand = t0 + (n.t - base) / 1000, duree = Math.min(8, Math.max(0.1, ((n.fin ?? n.t + 400) - n.t) / 1000));
      son.jouer(n.p, n.v, Math.max(quand, son.maintenant), duree);
      const dans = (quand - son.maintenant) * 1000;
      moi.gestes.push(setTimeout(() => clavier.enfoncer(n.p), dans), setTimeout(() => clavier.relacher(n.p), dans + duree * 1000));
      moi.fin = quand + duree;
    }
    if (moi.i >= notes.length && son.maintenant > moi.fin + 0.2) { taire(); reposer(afficherReglages); }
  }, 80);
};

async function montrerProfil() {
  dernierChoix++;
  arreter();
  ecran = 'profil';
  document.body.dataset.ecran = 'bibliotheque';
  document.body.classList.add('profil');
  inscrire('profil');
  document.title = `${t('Mon profil')} · Feltro`;
  await dessinerProfil();
  if (ecran !== 'profil') return;
  $('profil').scrollTop = 0;
  $('profil-titre').focus({ preventScroll: true });
}
const enDuree = (s) => { const n = minutes(s); return n >= 60 ? `${Math.floor(n / 60)} h ${String(n % 60).padStart(2, '0')}` : `${n || '< 1'} min`; };
async function dessinerProfil() {
  const noms = await stockage.lister();
  if (ecran !== 'profil') return;
  const { journal, morceaux } = progression, n = serie(journal), max = record(journal), local = langue === 'fr' ? 'fr-FR' : 'en-GB';
  $('p-serie').firstElementChild.textContent = n || '';
  $('p-serie').lastElementChild.textContent = !n ? t('Joue une minute pour commencer ta série.') : n > 1 ? t('jours de suite') : t('jour de suite');
  $('p-semaine').replaceChildren(...semaine(journal).map(({ date, joue, futur, aujourdhui }) => {
    const li = document.createElement('li'), lettre = document.createElement('span'), dit = document.createElement('span');
    li.className = joue ? 'joue' : futur ? 'futur' : '';
    if (aujourdhui) li.setAttribute('aria-current', 'date');
    lettre.ariaHidden = 'true';
    lettre.textContent = date.toLocaleDateString(local, { weekday: 'narrow' });
    dit.className = 'cache';
    dit.textContent = `${date.toLocaleDateString(local, { weekday: 'long' })}${t(' : ')}${joue ? t('joué') : futur ? t('à venir') : t('pas joué')}`;
    li.append(lettre, dit);
    return li;
  }));
  $('p-record').textContent = max > n ? (max > 1 ? t('Record : {n} jours', { n: max }) : t('Record : 1 jour')) : '';
  const { connu, cle, reprendre } = enCours(noms);
  $('p-continuer').textContent = connu ? t('Continuer {titre}', { titre: titreDe(cle) }) : t('Commencer {titre}', { titre: titreDe(cle) });
  $('p-continuer').onclick = reprendre;
  const secondes = Object.values(journal).reduce((s, j) => s + j.s, 0), jours = joursJoues(journal), justes = justesse(journal), etoiles = Object.values(morceaux).reduce((s, f) => s + (f.etoiles?.gagnees || 0), 0);
  $('p-chiffres').replaceChildren(...[
    [secondes && enDuree(secondes), t('au total'), t('Joue un morceau : le temps se compte seul.')],
    [jours, jours === 1 ? t('jour de piano') : t('jours de piano'), t('Joue une minute pour compter un jour.')],
    [justes === null ? 0 : pourcent(justes), t('notes justes sur 30 jours'), t("Joue un passage jusqu'au bout.")],
    [etoiles, etoiles === 1 ? t('étoile gagnée') : t('étoiles gagnées'), t('Réussis une étape pour en gagner.')],
  ].map(([valeur, mot, aide]) => {
    const d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span');
    b.textContent = valeur || '–';
    s.textContent = mot;
    d.append(b, s);
    if (!valeur) d.append(Object.assign(document.createElement('small'), { textContent: aide }));
    return d;
  }));
  const fiches = Object.entries(morceaux).filter(([c]) => offertDe(c) || noms.includes(c)).map(([c, f]) => ({ c, pct: completion(f), date: f.recital?.date || '' }));
  const poser = (id, l) => $(id).replaceChildren(...l.map(({ c }) => {
    const o = offertDe(c), li = pochette(c, { clos: !!o && !o.libre && !complet() });
    li.hidden = false;
    return li;
  }));
  const maitrises = fiches.filter((x) => x.pct === 100).sort((a, b) => b.date.localeCompare(a.date)), entames = fiches.filter((x) => x.pct > 0 && x.pct < 100).sort((a, b) => b.pct - a.pct).slice(0, 6);
  poser('p-maitrises', maitrises);
  poser('p-encours', entames);
  $('p-nombre').textContent = maitrises.length || '';
  $('p-aucun').hidden = !!maitrises.length;
  $('p-encours').parentNode.hidden = !entames.length;
  dessinerTravail();
  ajusterAffiches();
}
// À part : changer l'objectif ne redessine que ceci, sans refaire les pochettes.
function dessinerTravail() {
  const { journal } = progression, vise = prefs.objectif, jours = derniers(journal, 14), duJour = journal[cleJour()]?.s || 0;
  $('p-jour').textContent = `${duJour && duJour < 60 ? '< 1' : minutes(duJour)} / ${vise} min`;
  $('p-part').style.setProperty('--p', `${partDuJour()}%`);
  const haut = Math.max(vise * 1.25, ...jours.map((j) => j.s / 60));
  $('objectif-ligne').style.bottom = `${(vise / haut) * 100}%`;
  const local = langue === 'fr' ? 'fr-FR' : 'en-GB';
  $('barres').replaceChildren(...jours.map(({ date, s }) => {
    const li = document.createElement('li'), b = document.createElement('i'), l = document.createElement('small');
    li.tabIndex = 0;
    li.style.setProperty('--h', `${(s / 60 / haut) * 100}%`);
    li.className = s / 60 >= vise ? 'atteint' : s ? '' : 'vide';
    l.textContent = date.getDate();
    const texte = `${date.toLocaleDateString(local, { weekday: 'long', day: 'numeric', month: 'long' })}${t(' : ')}${s >= 60 || !s ? minutes(s) : '< 1'} min`;
    li.setAttribute('aria-label', texte);
    li.onpointerenter = li.onfocus = () => { $('bulle').textContent = texte; };
    li.append(b, l);
    return li;
  }));
  $('bulle').textContent = '';
  $('j-morceaux').replaceChildren(...parMorceau(journal).slice(0, 5).map(([cle, s]) => {
    const li = document.createElement('li'), a = document.createElement('span'), m = document.createElement('small');
    a.textContent = titreDe(cle);
    m.textContent = enDuree(s);
    li.append(a, m);
    return li;
  }));
  $('graphique').hidden = !jours.some((j) => j.s);
  $('p-travail').hidden = !$('j-morceaux').children.length;
}
addEventListener('keydown', (e) => { if (e.key === 'Tab') document.body.classList.add('au-clavier'); });
$('ouvrir-journal').onclick = montrerProfil;
const euros = (n) => (langue === 'fr' ? `${n} €` : `€${n}`);
function afficherLicence() {
  const l = progression.licence, n = Math.min(ESSAI, Object.keys(progression.essai ?? {}).length);
  const etat = !l ? BOUTIQUE.libre ? t("Tout est débloqué pendant la phase d'essai.") : t('Version gratuite : Premiers pas, Ode à la joie, Prélude en do, la moitié du Menuet en sol et {max} partition à toi.', { max: ESSAI })
    : l.fin ? t("Licence valable jusqu'au {date}.", { date: new Date(l.fin).toLocaleDateString(langue === 'fr' ? 'fr-FR' : 'en-GB') }) : t('Licence active. Merci.');
  $('licence-resume').textContent = l || BOUTIQUE.libre ? etat : t('Version gratuite');
  $('essai').textContent = t('Partition gratuite : {n} sur {max}', { n, max: ESSAI });
  $('essai').hidden = complet();
  $('licence-achat').hidden = !!l && !l.fin;
  $('renoncer').hidden = l?.genre !== 'achat' || !BOUTIQUE.retrait;
  $('renoncer').querySelector('a').href = `${BOUTIQUE.retrait}/${langue === 'en' ? 'en/withdrawal' : 'retractation'}/`;
  afficherCompte();
  return etat;
}
function montrerLicence(motif) {
  const etat = afficherLicence();
  $('licence-etat').textContent = motif || etat;
  $('licence-message').textContent = '';
  $('acheter').textContent = enLigne ? t('Acheter la licence, {prix}', { prix: euros(BOUTIQUE.prix) }) : t('Acheter la licence');
  $('acheter').hidden = !BOUTIQUE.lien;
  $('vente-fermee').hidden = !!BOUTIQUE.lien;
  $('gratuit').hidden = !!BOUTIQUE.lien || complet();
  $('licence-prix').textContent = t('{prix}, une seule fois.', { prix: euros(BOUTIQUE.prix) });
  $('licence-prix').hidden = !BOUTIQUE.prix || !enLigne || !!BOUTIQUE.libre || (!!progression.licence && !progression.licence.fin);
  $('deja').open = false;
  montrerBoite('licence');
}
$('voir-licence').onclick = () => { $('panneau-reglages').close(); montrerLicence(); };
$('essai').onclick = () => montrerLicence();
async function activerCle() {
  const bouton = $('activation').querySelector('button');
  bouton.disabled = true;
  $('licence-message').textContent = '';
  try {
    progression.licence = await activer($('cle').value, progression.appareil);
    if (progression.licence.activation) progression.appareil = progression.licence.activation;
    sauver();
    $('cle').value = '';
    $('licence').close();
    afficherLicence();
    relister();
    annoncer('Licence activée. Merci, et bonne musique.', 'reussi', 4500);
    sonner('licence');
  } catch (err) { $('licence-message').textContent = t(err.message); }
  bouton.disabled = false;
  return !$('licence-message').textContent;
}
const avecCompte = () => BOUTIQUE.comptes && (enLigne || !!BOUTIQUE.site);
// Achat fait avec une autre adresse que le compte ouvert : seule la licence est prise.
// aLier : preuve Google ou Microsoft dont l'adresse reste à confirmer par un code.
let aLier = null, courriel = '', pourAchat = false, versPaiement = false, attendAchat = false;
const DUREE_CODE = 10 * 60000;
$('activation').onsubmit = (e) => {
  e.preventDefault();
  const saisie = $('cle').value.trim();
  if (!saisie.includes('@') || !avecCompte()) return activerCle();
  $('licence').close();
  montrerCompte(saisie);
};
function montrerCompte(email = '') {
  pourAchat = !!email && !!progression.compte;
  afficherCompte();
  $('compte-message').textContent = '';
  montrerBoite('espace');
  if (progression.compte && !pourAchat) return;
  if (!email && !courriel) try { const c = JSON.parse(sessionStorage.codeEnvoye); if (Date.now() - c.quand < DUREE_CODE) codeEnvoye(c.email); } catch {}
  if (email) { $('compte-adresse').value = email; $('compte-email').requestSubmit(); } else $($('compte-code').hidden ? 'compte-adresse' : 'compte-chiffres').focus();
}
$('mon-compte').onclick = $('p-compte-gerer').onclick = () => montrerCompte();
const etapeCode = (oui) => { $('compte-email').hidden = oui; $('compte-code').hidden = !oui; $(oui ? 'compte-chiffres' : 'compte-adresse').focus(); };
function codeEnvoye(email) {
  courriel = email;
  $('compte-envoye').textContent = t('Code envoyé à {email}. Il est valable 10 minutes.', { email });
  $('compte-chiffres').value = '';
  etapeCode(true);
}
$('compte-chiffres').oninput = (e) => { const x = e.currentTarget, chiffres = x.value.replace(/\D/g, '').slice(0, 6); if (x.value !== chiffres) x.value = chiffres; };
$('compte-autre').onclick = () => { $('compte-message').textContent = ''; etapeCode(false); };
$('compte-email').onsubmit = (e) => { e.preventDefault(); attendre($('compte-email'), async () => {
  const saisie = $('compte-adresse').value.trim();
  await demanderCode(saisie, langue);
  try { sessionStorage.codeEnvoye = JSON.stringify({ email: saisie, quand: Date.now() }); } catch {}
  codeEnvoye(saisie);
}); };
function afficherCompte() {
  const c = progression.compte;
  $('mon-compte').hidden = !avecCompte() || !!c;
  $('p-compte').hidden = !avecCompte();
  $('p-compte-nom').textContent = c ? c.email : t('Retrouve tes progrès sur tous tes appareils.');
  $('p-compte-gerer').textContent = c ? t('Gérer mon compte') : t('Se connecter');
  $('p-compte-etat').textContent = '';
  $('espace-titre').textContent = pourAchat ? t("J'ai déjà acheté") : c ? t('Mon compte') : t('Connexion ou inscription');
  $('deja').hidden = !!progression.licence && !progression.licence.fin;
  $('cle').placeholder = avecCompte() ? t("E-mail d'achat ou clé") : t('Colle ta clé ici');
  $('cle').setAttribute('aria-label', $('cle').placeholder);
  if (versPaiement) $('espace-titre').textContent = t('Connecte-toi pour acheter');
  $('compte-raison').textContent = versPaiement ? t('La licence sera active sur le compte de cette adresse e-mail, sur tous tes appareils.') : t('Retrouve tes progrès sur tous tes appareils.');
  $('compte-dehors').hidden = !!c && !pourAchat;
  $('compte-dedans').hidden = !c || pourAchat;
  // Google et Microsoft ne renvoient que vers l'adresse du site.
  for (const b of document.querySelectorAll('#compte-chez button')) b.hidden = !BOUTIQUE.connexions[b.dataset.chez];
  $('compte-chez').hidden = !enLigne || location.origin !== BOUTIQUE.site || pourAchat || !Object.keys(BOUTIQUE.connexions).length;
  if (!c) return;
  $('compte-nom').textContent = c.email;
  $('compte-etat').textContent = $('p-compte-etat').textContent = c.synchro ? t('Progrès synchronisés le {date}.', { date: new Date(c.synchro).toLocaleString(langue === 'fr' ? 'fr-FR' : 'en-GB') }) : t('Progrès non synchronisés.');
}
async function attendre(formulaire, travail) {
  const bouton = formulaire.querySelector('button');
  bouton.disabled = true;
  $('compte-message').textContent = '';
  try { await travail(); } catch (err) { $('compte-message').textContent = t(err.message); }
  bouton.disabled = false;
}
$('compte-code').onsubmit = (e) => { e.preventDefault(); attendre($('compte-code'), async () => connecter(await entrer(courriel, $('compte-chiffres').value.replace(/\s/g, ''), progression.appareil, aLier))); };
for (const b of document.querySelectorAll('#compte-chez button')) b.onclick = () => attendre($('compte-chez'), async () => { ecrire(); await partirChez(b.dataset.chez, versPaiement); });
async function revenirDeChez({ souci, preuve, payer }) {
  versPaiement = !!payer;
  montrerCompte();
  if (souci) $('compte-message').textContent = t(souci);
  if (!preuve || progression.compte) return;
  await attendre($('compte-chez'), async () => {
    const r = await entrerAvec(preuve, progression.appareil);
    if (!r.confirmer) return connecter(r);
    $('compte-adresse').value = r.confirmer;
    await demanderCode(r.confirmer, langue);
    aLier = preuve;
    codeEnvoye(r.confirmer);
  });
}
async function connecter(r) {
  aLier = null;
  try { delete sessionStorage.codeEnvoye; } catch {}
  courriel = '';
  const meme = !progression.compte || progression.compte.email.toLowerCase() === r.compte.email.toLowerCase();
  if (r.licence) {
    if (!meme) delete r.licence.parCompte;
    prendre(r.licence);
  }
  if (meme) {
    progression.compte = r.compte;
    const ajouter = dUnAutre(progression, r.compte.email) && confirm(t('Les progrès de cet appareil appartiennent au compte {adresse}. Les ajouter aussi à celui-ci ?', { adresse: progression.proprietaire }));
    if (changerProprietaire(progression, r.compte.email, ajouter)) {
      if (ecran === 'jeu') await montrerBibliotheque();
      nom = piece = brut = null;
      vignettes.clear();
    }
  }
  const garde = await synchroniser(progression), payer = versPaiement;
  pourAchat = versPaiement = false;
  sauver();
  $('cle').value = '';
  etapeCode(false);
  $('espace').close();
  afficherLicence();
  relister();
  if (payer && !r.souci && !aVie()) return acheterLicence();
  if (r.souci) annoncer(r.souci, 'erreur', 8000);
  else if (!meme && !r.licence) annoncer('Aucun achat avec cette adresse.', 'erreur', 8000);
  else if (!garde) annoncer('Progrès non synchronisés.', 'erreur', 8000);
  else if (r.nouveau) annoncer('Compte créé. Tes progrès y sont enregistrés.', 'reussi', 4500);
  else if (r.licence) annoncer('Connexion réussie. Ta licence est active.', 'reussi', 4500);
  else annoncer('Connexion réussie.', 'reussi', 4500);
  sonner('licence');
}
const aVie = () => !!progression.licence && !progression.licence.fin;
function prendre(licence) {
  const a = progression.licence;
  if (licence.parCompte) licence.avant = a?.parCompte ? a.avant : a;
  progression.licence = licence;
  progression.appareil = licence.activation || progression.appareil;
}
async function acheterLicence() {
  if (!BOUTIQUE.lien || !avecCompte()) return montrerLicence();
  if (aVie()) return annoncer('Licence active. Merci.', 'reussi', 4500);
  if ($('licence').open) $('licence').close();
  if (!progression.compte) { versPaiement = true; return montrerCompte(); }
  try {
    const url = await adresseAchat(progression.compte, langue);
    ecrire();
    if (enLigne) return location.assign(url);
    attendAchat = true;
    if (!window.open(url, '_blank')) annoncer('Le navigateur bloque la page de paiement. Clique de nouveau sur Acheter.', 'erreur', 8000);
  } catch (e) {
    if (e.code === 'session') { quitterCompte(); return acheterLicence(); }
    if (e.code === 'deja' && (await licenceArrivee())) return;
    annoncer(e.message, 'erreur', 8000);
  }
}
$('acheter').onclick = acheterLicence;
$('espace').addEventListener('close', () => { versPaiement = false; });
// Licence payée ailleurs, ou à l'instant : elle arrive par le compte.
async function licenceDepuisCompte() {
  const c = progression.compte;
  if (!c || aVie() || !navigator.onLine) return false;
  const l = await licenceDuCompte(c, progression.appareil).catch(() => null);
  if (!l || progression.compte !== c || l.cle === progression.licence?.cle) return false;
  prendre(l);
  sauver();
  afficherLicence();
  relister();
  return true;
}
async function licenceArrivee() {
  if (!(await licenceDepuisCompte())) return false;
  attendAchat = false;
  if ($('licence').open) $('licence').close();
  annoncer('Licence activée. Merci, et bonne musique.', 'reussi', 4500);
  sonner('licence');
  return true;
}
async function retourAchat() {
  if (aVie()) return annoncer('Licence active. Merci.', 'reussi', 4500);
  if (!progression.compte) return avecCompte() && montrerCompte();
  for (let i = 0; i < 5; i++) {
    if (i) await new Promise((f) => setTimeout(f, 3000));
    if (await licenceArrivee()) return;
  }
  annoncer("La licence n'est pas encore arrivée. Rouvre Feltro dans une minute.", 'erreur', 9000);
}
function quitterCompte() {
  fermerSession(progression);
  sauver();
  afficherLicence();
  relister();
}
$('compte-sortir').onclick = async () => { if (aSynchroniser() && navigator.onLine) await auPlus(4000, synchroniser(progression)); if (!progression.compte) return; quitterCompte(); $('espace').close(); annoncer('Déconnexion effectuée.', 'reussi', 3500); };
$('compte-effacer').onclick = () => {
  if (!confirm(t('Supprimer ton compte ? Tes progrès en ligne seront effacés. Ton achat reste valable.'))) return;
  attendre($('compte-dedans'), async () => { await supprimerCompte(progression.compte); quitterCompte(); delete progression.proprietaire; $('espace').close(); annoncer('Compte supprimé.', 'reussi', 3500); });
};
// 2 s de marge : sauver() réécrit « ecrit » juste après chaque synchro.
const aSynchroniser = () => progression.compte && (progression.ecrit || 0) - (progression.compte.synchro || 0) > 2000;
const synchroniserPlusTard = async () => { if (!aSynchroniser() || !navigator.onLine) return; const etat = () => JSON.stringify([progression.morceaux, progression.journal]), avant = etat(); await synchroniser(progression); sauver(); afficherCompte(); if (etat() !== avant) relister(); };
setInterval(synchroniserPlusTard, 10 * 60000);
addEventListener('online', synchroniserPlusTard);
// Un résultat part au compte aussitôt : l'appareil peut être fermé ou perdu avant le prochain envoi.
let envoiResultat = 0;
const envoyerResultat = () => { clearTimeout(envoiResultat); if (progression.compte) envoiResultat = setTimeout(() => navigator.onLine && progression.compte && synchroniser(progression).then(sauver), 3000); };
document.addEventListener('visibilitychange', () => { if (document.hidden) synchroniserPlusTard(); else if (attendAchat) licenceArrivee(); });
async function cleDuLien() {
  const retour = retourExterne(location.hash);
  if (retour) { history.replaceState(null, '', location.pathname + location.search); return revenirDeChez(retour); }
  if (location.hash === '#compte') { history.replaceState(null, '', location.pathname + location.search); if (avecCompte() && !document.querySelector('dialog[open]')) montrerCompte(); return; }
  if (['#acheter', '#achat'].includes(location.hash)) { const suite = location.hash === '#achat' ? retourAchat : acheterLicence; history.replaceState(null, '', location.pathname + location.search); return document.querySelector('dialog[open]') ? undefined : suite(); }
  const cle = /^#cle=([\w-]{20,200})$/.exec(location.hash)?.[1];
  if (!cle) return;
  history.replaceState(null, '', location.pathname + location.search);
  if (progression.licence?.cle === cle) return annoncer('Licence active. Merci.', 'reussi', 4500);
  $('cle').value = cle;
  if (await activerCle()) return;
  const souci = $('licence-message').textContent;
  if ($('licence-achat').hidden) return annoncer(souci, 'erreur', 8000);
  montrerLicence();
  $('deja').open = true;
  $('licence-message').textContent = souci;
}
addEventListener('hashchange', cleDuLien);
$('version').textContent = `Feltro ${version}`;
const enLigne = document.querySelector('meta[name=version]')?.dataset.mode === 'web';
$('aide').hidden = !enLigne && !BOUTIQUE.site;
$('aide').href = `${enLigne ? '..' : BOUTIQUE.site}/${langue === 'en' ? 'en/help' : 'aide'}/`;
const genres = [...document.querySelectorAll('[data-genre]')], ouvrirRetours = () => { $('panneau-reglages').close(); $('retour-etat').textContent = ''; montrerBoite('retours'); $('retour-texte').focus(); };
$('signaler').onclick = $('ouvrir-retours').onclick = ouvrirRetours;
const INVITES = { probleme: "Ce que tu faisais, et ce qui s'est passé.", idee: 'Ton idée, en quelques mots.', autre: 'Ton message, en quelques mots.' };
for (const b of genres) b.onclick = () => { genres.forEach((x) => x.setAttribute('aria-pressed', x === b)); $('retour-texte').placeholder = t(INVITES[b.dataset.genre]); };
$('retour-envoi').onsubmit = async (e) => {
  e.preventDefault();
  const texte = $('retour-texte').value.trim(), email = $('retour-email').value.trim(), dire = (x, v) => { $('retour-etat').textContent = t(x, v); };
  if (texte.length < 5) { $('retour-texte').focus(); return dire('Écris quelques mots sur ce que tu as vu.'); }
  if (email && !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(email)) { $('retour-email').focus(); return dire('Cet e-mail semble incomplet.'); }
  if (!enLigne && !BOUTIQUE.site) return dire("L'envoi s'activera quand Feltro sera en ligne. Ton message reste écrit ici.");
  $('retour-envoyer').disabled = true;
  dire('Envoi en cours…');
  const contexte = [navigator.userAgent, `${innerWidth} × ${innerHeight}`, `${prefs.source}, ${entree.dernier?.type || '-'}`, `${onglet}, ${r.mode}`, nom ? titreDe(nom) : ''].filter(Boolean).join(' | ');
  try {
    const rep = await fetch(`${enLigne ? '..' : BOUTIQUE.site}/api/retour`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ genre: genres.find((b) => b.getAttribute('aria-pressed') === 'true').dataset.genre, texte, email, version, langue, contexte, piege: $('retour-piege').value }), signal: AbortSignal.timeout(15000) });
    if (rep.status === 429) dire('Tu as déjà envoyé plusieurs messages. Réessaie dans une heure, le texte reste écrit ici.');
    else if (rep.status === 503) {
      const { contact } = await rep.json();
      if (!contact) throw new Error();
      dire("Beaucoup de messages arrivent aujourd'hui. Écris directement à {contact} : ton texte reste écrit ici.", { contact });
    } else if (!rep.ok) throw new Error();
    else {
      $('retour-texte').value = '';
      $('retours').close();
      annoncer(genres.find((b) => b.getAttribute('aria-pressed') === 'true').dataset.genre === 'probleme' ? 'Message envoyé, merci. Le correctif arrive vite.' : 'Message envoyé, merci.', 'reussi', 5000);
      sonner('merci');
    }
  } catch { dire("Le message n'est pas parti. Vérifie ta connexion et réessaie : ton texte reste écrit ici."); }
  $('retour-envoyer').disabled = false;
};

$('objectif').onchange = () => { prefs.objectif = Number($('objectif').value); dessinerTravail(); afficherJour(); sauver(); };

function cadrer() {
  reveiller();
  const large = $('clavier').clientWidth;
  if (!piece || !large || !hauteurs.length) return clavier.cadrer(21, 108);
  const etroit = large < 900, serre = etroit && (r.mode !== 'live' || prefs.source === 'touches') && !scene, mini = serre ? 12 : etroit ? 23 : large < 1250 ? 40 : 47;
  const vues = serre ? piece.notes.filter((n) => n.mesure >= r.m0 && n.mesure <= r.m1 && r.mains.includes(n.main)).map((n) => n.p) : hauteurs, utiles = vues.length ? vues : hauteurs;
  let bas = Math.min(...utiles) - (etroit ? 0 : 2), haut = Math.max(...utiles) + (etroit ? 0 : 2);
  while (haut - bas < mini) { if (haut < 108) haut++; if (bas > 21 && haut - bas < mini) bas--; }
  clavier.cadrer(bas, haut);
}
new ResizeObserver(cadrer).observe($('clavier'));
// Le bouton Jouer est dans l'étape en cours : il reste visible quand la fenêtre change de taille.
new ResizeObserver(() => { if (guide && !moteur.actif) montrerEtape(); }).observe($('etapes'));
document.addEventListener('visibilitychange', () => { if (!document.hidden && !gele) afficherJour(); });
new ResizeObserver(() => partition.partager()).observe($('defile').parentElement);
$('son-direct').onchange = () => { prefs.sonDirect = $('son-direct').checked; noterTimbre(); sauver(); };
$('effets-actifs').onchange = () => { prefs.effets = $('effets-actifs').checked; document.body.dataset.multi = 1; cacherCarte(); afficherReglages(); sauver(); };
$('carillon').onchange = () => { prefs.carillon = $('carillon').checked; bruits.actif = prefs.carillon; if (prefs.carillon) sonner('basculer', true); else bruits.taire(); sauver(); };
$('noms').onchange = () => { prefs.nomsChoisis = true; prefs.noms = clavier.noms = $('noms').checked; clavier.etiqueter(); sauver(); };
$('doigts-tuiles').onchange = () => { prefs.doigtsTuiles = cascade.doigts = $('doigts-tuiles').checked; reveiller(); sauver(); };
$('accelerer').onchange = () => { prefs.accelerer = $('accelerer').checked; sauver(); };
$('timbre').onchange = () => {
  prefs.timbre = son.timbre = $('timbre').value;
  $('sortie').value = '';
  son.sortie = null;
  const reveil = prefs.source === 'midi' && !prefs.sonDirect;
  if (reveil) prefs.sonDirect = $('son-direct').checked = true;
  noterTimbre();
  if (reveil) $('timbre-note').textContent = t('« Entendre mes notes » est activé. Baisse le volume de ton piano pour n\'entendre que ce son.');
  son.silence();
  son.ctx.resume();
  [60, 64, 67, 72].forEach((p, i) => son.jouer(p, 0.6, son.maintenant + 0.05 + i * 0.16, 1.1 - i * 0.16));
  sauver();
};
$('volume').oninput = () => { prefs.volume = Number($('volume').value); son.volume(prefs.volume / 100); sauver(); };
$('volume-metronome').oninput = () => { prefs.volumeMetronome = Number($('volume-metronome').value); son.volumeMetronome(prefs.volumeMetronome / 100); sauver(); };
$('volume-metronome').onchange = () => { son.ctx.resume(); for (let i = 0; i < 4; i++) son.clic(son.maintenant + 0.05 + i * 0.4, !i); };
$('sortie').onchange = () => { arreter(); son.sortie = entree.sorties.find((s) => s.id === $('sortie').value) || null; noterTimbre(); };
function noterTimbre() {
  $('timbre-note').textContent = son.sortie ? t('Le son sort de « {nom} » : tu entends son propre son, pas celui de Feltro.', { nom: son.sortie.name }) : prefs.source === 'midi' && !prefs.sonDirect ? t('Tes touches font entendre ton vrai piano. Pour jouer avec ce son, active « Entendre mes notes » et baisse le volume du piano.') : '';
}
$('zoom').onchange = async () => { prefs.zoom = Number($('zoom').value); partition.zoom = taille(); sauver(); if (piece) { arreter(); await redessiner(); } };
const poserLatence = (ms) => {
  prefs.latence = Math.max(-150, Math.min(150, ms));
  moteur.latence = prefs.latence / 1000;
  $('latence').value = prefs.latence;
  $('latence-texte').textContent = `${prefs.latence} ms`;
};
$('latence').oninput = () => { poserLatence(Number($('latence').value)); sauver(); };
$('petit').onchange = () => { prefs.petit = $('petit').checked; sauver(); };
$('caler').onclick = () => { poserLatence(Math.round(prefs.latence + dernier.decalage * 1000)); $('caler').disabled = true; sauver(); };

new ResizeObserver(([e]) => {
  clearTimeout(minuterieTaille);
  if (e.contentRect.width && partition.trace) minuterieTaille = setTimeout(retailler, 300);
}).observe($('partition'));

let decompteVu = 0;
function afficherDecompte(n) {
  decompteVu = n;
  const chiffre = $('decompte').firstElementChild;
  $('decompte').hidden = !n;
  document.body.classList.toggle('compte', !!n);
  chiffre.textContent = n || '';
  if (n && !effets.calme.matches) chiffre.animate([{ transform: 'scale(1.22)', opacity: 0.35 }, { transform: 'none', opacity: 1 }], { duration: Math.min(420, moteur.parTemps * 500), easing: 'cubic-bezier(.2, .8, .3, 1)' });
  // Sur téléphone, le décompte prend la place du message : il reste lisible après.
  if (!n && !$('annonce').hidden && $('message').textContent) {
    clearTimeout(minuterieAnnonce);
    minuterieAnnonce = setTimeout(taireAnnonce, 3500);
    ecrireMessage($('message').textContent, $('message').className, 3500);
  }
}
const ecrits = {};
function poserTexte(id, texte) { if (ecrits[id] !== texte) $(id).textContent = ecrits[id] = texte; }
const suivreFoyer = () => document.body.classList.toggle('foyer', !!document.querySelector(':focus-visible:not(#jouer)'));
document.addEventListener('focusin', suivreFoyer);
document.addEventListener('focusout', () => setTimeout(suivreFoyer));
document.addEventListener('keydown', () => setTimeout(suivreFoyer));
new MutationObserver(() => document.body.classList.toggle('bilan', !$('carte').hidden)).observe($('carte'), { attributes: true, attributeFilter: ['hidden'] });
for (const type of ['pointerdown', 'pointerup', 'click', 'keydown', 'keyup', 'input', 'change', 'resize']) window.addEventListener(type, reveiller, true);
document.addEventListener('visibilitychange', reveiller);
// Un piano MIDI ou acoustique ne compte pas comme une activité pour l'ordinateur : l'écran reste allumé tant qu'on joue, puis dix minutes.
let ecranAllume = null, activite = -Infinity;
function veiller() {
  if (!navigator.wakeLock) return;
  const oui = !document.hidden && ecran === 'jeu' && (relecture || (moteur.actif && r.mode === 'ecoute') || performance.now() - activite < 600000), v = ecranAllume;
  if (!oui) { ecranAllume = null; v?.then((s) => s?.release()); return; }
  if (v) return;
  const moi = (ecranAllume = navigator.wakeLock.request('screen').catch(() => null));
  const perdu = () => { if (ecranAllume === moi) ecranAllume = null; };
  moi.then((s) => { if (s) s.onrelease = perdu; else perdu(); });
}
setInterval(veiller, 5000);
document.addEventListener('visibilitychange', veiller);
moteur.addEventListener('depart', () => { activite = performance.now(); veiller(); });
document.fonts.addEventListener('loadingdone', reveiller);
$('cascade').addEventListener('contextrestored', reveiller);
new ResizeObserver(reveiller).observe($('cascade'));
const suivreDensite = () => matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', () => { suivreDensite(); reveiller(); }, { once: true });
suivreDensite();
function image(maintenant) {
  boucle = requestAnimationFrame(image);
  let glisse = false;
  effets.dessiner(maintenant);
  if (micro.ouvert && $('instrument').open) $('niveau').style.width = `${Math.min(100, Math.max(0, 100 + 28 * Math.log10(micro.niveau + 1e-5)))}%`;
  if (pointsVus !== score.points) {
    pointsVus = effets.calme.matches || score.points < pointsVus ? score.points : Math.min(score.points, pointsVus + Math.max(7, (score.points - pointsVus) * 0.2));
    poserTexte('points', nombre(pointsVus));
  } else if (!pointsVus) poserTexte('points', '0');
  const compte = moteur.decompte;
  if (compte !== decompteVu) afficherDecompte(compte);
  const q = moteur.position();
  if (piece) {
    if (q !== null && moteur.actif) $('avance-barre').style.transform = `scaleX(${Math.max(0, Math.min(1, (q - moteur.q0) / (moteur.q1 - moteur.q0))).toFixed(3)})`;
    // Pendant le décompte, le curseur attend au début du passage choisi.
    if (q !== null && vue !== 'cascade') partition.placer(Math.max(q, moteur.q0));
    if (vue !== 'partition' && ecran === 'jeu') {
      const cible = q ?? piece.mesures[r.m0].q0;
      qVue = r.mode === 'attente' && !moteur.actif && Math.abs(cible - qVue) < 8 && Math.abs(cible - qVue) > 1e-4 ? qVue + (cible - qVue) * 0.25 : cible;
      glisse = qVue !== cible;
      if (cascadeSale || qVue !== qPeint) {
        cascadeSale = false;
        qPeint = qVue;
        cascade.dessiner(piece, qVue, r.mains, r.m1 < piece.mesures.length - 1 ? piece.mesures[r.m1].q1 : Infinity, r.m0 ? piece.mesures[r.m0].q0 : -Infinity);
      }
    }
  }
  const fige = moteur.actif && r.mode === 'attente' && q === (moteur.etapes[moteur.i]?.q ?? moteur.q1);
  if (glisse || (moteur.actif && !fige) || effets.grains.length || effets.halos.length || effets.sale || pointsVus !== score.points || $('instrument').open) return;
  cancelAnimationFrame(boucle);
  boucle = 0;
  clearTimeout(sommeil);
  if (effets.repos) sommeil = setTimeout(reveiller, 20500);
}

const auPlus = (ms, promesse, sinon) => Promise.race([promesse, new Promise((ok) => setTimeout(ok, ms, sinon))]);
async function lireListe(url, reste = 2) {
  try {
    const rep = await fetch(url, { signal: AbortSignal.timeout?.(10000) });
    if (!rep.ok) throw new Error();
    return await rep.json();
  } catch {
    if (!reste) throw new Error('Pas de connexion à Internet.');
    annoncer('Connexion difficile. Nouvel essai…', '', 12000);
    await new Promise((ok) => setTimeout(ok, 1500));
    return lireListe(url, reste - 1);
  }
}
function relancer(texte) {
  taireAnnonce();
  $('maj').querySelector('span').textContent = t(texte);
  $('maj-ok').textContent = t('Réessayer');
  $('maj-ok').onclick = () => location.reload();
  $('maj').hidden = false;
}
(async () => {
  stockage = await ouvrirStockage();
  let force = false;
  try { force = sessionStorage.prendre; delete sessionStorage.prendre; } catch {}
  const memoire = stockage.lieu === 'memoire';
  if (!memoire && !(await verrou(force ? { steal: true } : { ifAvailable: true }))) {
    await new Promise((ok) => setTimeout(ok, 600));
    if (!(await verrou({ ifAvailable: true }))) { chargerLourd(); return doublon(); }
  }
  let lu = await stockage.progression();
  try { const secours = JSON.parse(localStorage.secours); if (secours && !(secours.ecrit < lu.ecrit)) lu = secours; } catch {}
  lu = assainir(lu, prefs);
  progression = lu;
  gele = false;
  stockage.veiller(Promise.allSettled([gravure, son.chargement]), (appliquer) => { $('maj').hidden = false; $('maj-ok').onclick = appliquer; });
  const [index, incipits] = await Promise.all(['index', 'portees'].map((f) => lireListe(`morceaux/${f}.json`)));
  offerts = index;
  ajouterGlyphes(incipits.glyphes);
  for (const [f, g] of Object.entries(incipits.portees)) gravures.set(`morceaux/${f}`, g);
  let perdue = false;
  if (progression.licence) {
    const suite = await auPlus(4000, reverifier(progression.licence), progression.licence);
    const reste = suite ?? progression.licence.avant;
    if (reste) progression.licence = reste; else { delete progression.licence; perdue = true; }
    sauver();
  }
  if (progression.compte && navigator.onLine) await auPlus(4000, synchroniser(progression).then(sauver));
  afficherLicence();
  Object.assign(prefs, lu.prefs);
  $('son-direct').checked = prefs.sonDirect;
  $('noms').checked = clavier.noms = prefs.noms;
  $('doigts-tuiles').checked = cascade.doigts = prefs.doigtsTuiles;
  $('accelerer').checked = prefs.accelerer;
  $('effets-actifs').checked = prefs.effets;
  $('carillon').checked = prefs.carillon;
  bruits.actif = prefs.carillon;
  $('timbre').value = son.timbre = [...$('timbre').options].some((o) => o.value === prefs.timbre) ? prefs.timbre : 'reel';
  $('volume').value = prefs.volume;
  son.volume(prefs.volume / 100);
  $('volume-metronome').value = prefs.volumeMetronome;
  son.volumeMetronome(prefs.volumeMetronome / 100);
  $('zoom').value = partition.zoom = taille();
  poserLatence(prefs.latence);
  for (const id of ['boucle', 'metronome', 'accompagnement']) $(id).checked = prefs[id];
  r.metronome = prefs.metronome;
  r.battue = prefs.battue;
  r.accompagnement = prefs.accompagnement;
  choisirVue(prefs.vue);
  onglet = prefs.onglet;
  const vise = offerts.find((m) => m.libre && m.fichier === `${new URLSearchParams(location.search).get('morceau')}.musicxml`), nouveau = vise && !prefs.profil, droit = (nouveau || prefs.source === 'touches') && navigator.permissions ? await navigator.permissions.query({ name: 'midi' }).catch(() => null) : null;
  if (nouveau) {
    choisirProfil('apprendre');
    onglet = prefs.onglet;
    if (droit?.state !== 'granted') { prefs.source = 'touches'; prefs.sansPiano = true; }
  }
  montrerAccueil(!prefs.profil);
  $('objectif').value = prefs.objectif;
  afficherJour();
  touches.pret.then(() => { if (prefs.source === 'touches') choisirSource('touches'); });
  if (prefs.source === 'micro') choisirSource('micro');
  afficherReglages();
  if (prefs.source !== 'touches' || droit?.state === 'granted') demanderMidi();
  reveiller();
  await document.fonts.load('600 21px "Bodoni Moda"').catch(() => {});
  await (history.state?.profil ? montrerProfil() : montrerBibliotheque());
  await new Promise((ok) => { requestAnimationFrame(() => setTimeout(ok)); setTimeout(ok, 100); });
  chargerLourd();
  if (memoire) annoncer("Ton navigateur bloque l'enregistrement : tes progrès seront perdus quand tu fermeras Feltro.", 'erreur', 15000);
  // L'achat, la connexion et l'activation n'attendent pas la gravure, longue à charger sur un petit débit.
  await cleDuLien();
  await gravure.catch(() => {});
  const demande = new URLSearchParams(location.search).get('ouvrir');
  if (demande || vise) history.replaceState(null, '', location.pathname);
  if (demande && (await stockage.lister()).includes(demande)) await ouvrir(demande);
  else if (vise) await ouvrir(`morceaux/${vise.fichier}`);
  licenceDepuisCompte();
  if (perdue) annoncer("Ta licence n'est plus active. Tes morceaux restent là.", 'erreur', 9000);
  window.launchQueue?.setConsumer(async ({ files }) => { if (files[0]) importer(await files[0].getFile()); });
})().catch((e) => { isoler($('accueil').hidden ? null : $('accueil')); chargerLourd(); console.error(e); relancer(t('Démarrage impossible : {e}', { e: t(e.message) })); });
