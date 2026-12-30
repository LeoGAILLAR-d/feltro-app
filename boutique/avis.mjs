import fs from 'node:fs';

export const PROFILS = ['debutant', 'reprise', 'professeur', 'jeune'];
const TEXTE_MAX = 1000, NOM_MAX = 40;

// Rend l'avis prêt à ranger, ou { erreur } avec le nom du champ refusé.
export function lireAvis(champs) {
  const lire = (k) => String(champs.get(k) ?? '').replace(/\r\n?/g, '\n').trim();
  const note = lire('note'), texte = lire('texte'), nom = lire('nom'), profil = lire('profil'), offert = lire('offert');
  if (!/^[1-5]$/.test(note)) return { erreur: 'note' };
  if (!texte || texte.length > TEXTE_MAX) return { erreur: 'texte' };
  if (!nom || nom.length > NOM_MAX) return { erreur: 'nom' };
  if (profil && !PROFILS.includes(profil)) return { erreur: 'profil' };
  if (offert !== 'oui' && offert !== 'non') return { erreur: 'offert' };
  if (lire('accord') !== 'oui') return { erreur: 'accord' };
  return { note: Number(note), texte, nom, profil, offert: offert === 'oui', accord: true, langue: lire('langue') === 'en' ? 'en' : 'fr' };
}

export function publies(avis) {
  const liste = avis.filter((a) => a.statut === 'valide' && a.accord === true).sort((a, b) => b.id - a.id);
  return { liste, nombre: liste.length, moyenne: liste.reduce((s, a) => s + a.note, 0) / (liste.length || 1) };
}

// À remplacer par la base de données : garder lister, ajouter et changer.
// shortcut: un fichier local relu à chaque appel, sans verrou ; passer à la base pour recevoir de vrais visiteurs.
export function rangement(fichier) {
  const lister = () => (fs.existsSync(fichier) ? JSON.parse(fs.readFileSync(fichier, 'utf8')) : []);
  const ecrire = (l) => { fs.writeFileSync(`${fichier}.tmp`, JSON.stringify(l, null, 2), { mode: 0o600 }); fs.renameSync(`${fichier}.tmp`, fichier); };
  return {
    lister,
    ajouter(avis) {
      const l = lister(), a = { ...avis, id: Math.max(0, ...l.map((x) => x.id)) + 1, date: new Date().toISOString(), statut: 'attente' };
      ecrire([...l, a]);
      return a;
    },
    changer(id, champs) {
      const l = lister(), a = l.find((x) => x.id === id);
      if (!a) return null;
      Object.assign(a, champs);
      ecrire(l);
      return a;
    },
  };
}
