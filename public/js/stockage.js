const { mode, content } = { mode: 'local', content: 'dev', ...Object.fromEntries(['mode', 'content'].map((c) => [c, document.querySelector('meta[name=version]')?.getAttribute(c === 'mode' ? 'data-mode' : c)]).filter(([, v]) => v)) };
export const version = content;
const EN_LIGNE = mode === 'web';

class Serveur {
  lieu = 'serveur';
  async lister() { return (await fetch('api/partitions')).json(); }
  async lire(nom) {
    const rep = await fetch(`partitions/${encodeURIComponent(nom)}`);
    return rep.ok ? rep.arrayBuffer() : null;
  }
  async ranger(nom, tampon) {
    const rep = await fetch(`api/partitions/${encodeURIComponent(nom)}`, { method: 'PUT', body: tampon });
    const { nom: range, erreur } = await rep.json();
    if (!rep.ok) throw new Error(erreur);
    return range;
  }
  async oter(nom) { await fetch(`api/partitions/${encodeURIComponent(nom)}`, { method: 'DELETE' }); }
  async progression() {
    const rep = await fetch('api/progression');
    if (!rep.ok) throw new Error('Progression illisible');
    return rep.json();
  }
  async sauver(data) {
    const body = JSON.stringify(data);
    const rep = await fetch('api/progression', { method: 'PUT', body, keepalive: new Blob([body]).size < 60000 });
    if (!rep.ok) throw new Error('Progression non enregistrée');
  }
  veiller() { new EventSource('api/vie'); }
}

const promesse = (r) => new Promise((ok, non) => { r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); });
const pareils = (a, b) => {
  if (a.byteLength !== b.byteLength) return false;
  const x = new Uint8Array(a), y = new Uint8Array(b);
  return x.every((o, i) => o === y[i]);
};

class Navigateur {
  lieu = 'navigateur';
  async ouvrir() {
    const d = indexedDB.open('feltro', 1);
    d.onupgradeneeded = () => { d.result.createObjectStore('partitions'); d.result.createObjectStore('divers'); };
    this.base = await promesse(d);
    return this;
  }
  magasin(nom, mode = 'readonly') { return this.base.transaction(nom, mode).objectStore(nom); }
  // Une écriture n'est acquise qu'à la fin de la transaction : un disque plein l'annule après coup.
  ecrire(nom, agir) {
    const m = this.magasin(nom, 'readwrite');
    agir(m);
    return new Promise((ok, non) => { m.transaction.oncomplete = () => ok(); m.transaction.onabort = () => non(new Error('Enregistrement impossible. Il ne reste peut-être plus de place sur cet appareil.')); });
  }
  async lister() { return promesse(this.magasin('partitions').getAllKeys()); }
  async lire(nom) { return (await promesse(this.magasin('partitions').get(nom))) ?? null; }
  async ranger(nom, tampon) {
    const point = nom.lastIndexOf('.');
    let libre = nom;
    for (let i = 2, deja; (deja = await this.lire(libre)) && !pareils(deja, tampon); i++) libre = `${nom.slice(0, point)} (${i})${nom.slice(point)}`;
    await this.ecrire('partitions', (m) => m.put(tampon, libre));
    navigator.storage?.persist?.();
    return libre;
  }
  async oter(nom) { await this.ecrire('partitions', (m) => m.delete(nom)); }
  async progression() { return (await promesse(this.magasin('divers').get('progression'))) ?? {}; }
  async sauver(data) { await this.ecrire('divers', (m) => m.put(JSON.parse(JSON.stringify(data)), 'progression')); }
  veiller(pret, annoncer) {
    const sw = navigator.serviceWorker;
    if (!sw) return;
    const prendre = (w) => { sw.addEventListener('controllerchange', () => location.reload(), { once: true }); w.postMessage('prendre'); };
    const proposer = (w) => { if (w?.state === 'installed' && sw.controller) annoncer(() => prendre(w)); }, suivre = (w) => w?.addEventListener('statechange', () => proposer(w));
    sw.getRegistration().then((r) => { if (r?.waiting && sw.controller) prendre(r.waiting); }).catch(() => {});
    pret.then(() => setTimeout(() => sw.register('sw.js').then((r) => { proposer(r.waiting); suivre(r.installing); r.addEventListener('updatefound', () => suivre(r.installing)); }).catch(() => {}), 1500));
  }
}

// Navigateur qui refuse l'enregistrement : tout reste en mémoire, le temps de la visite.
class Memoire extends Navigateur {
  lieu = 'memoire';
  partitions = new Map();
  async lister() { return [...this.partitions.keys()]; }
  async lire(nom) { return this.partitions.get(nom) ?? null; }
  async ecrire(nom, agir) { agir({ put: (v, cle) => { if (nom === 'partitions') this.partitions.set(cle, v); }, delete: (cle) => this.partitions.delete(cle) }); }
  async progression() { return {}; }
}

export const ouvrirStockage = async () => (EN_LIGNE ? new Navigateur().ouvrir().catch(() => new Memoire()) : new Serveur());

const FORMATS = /\.(mid|midi|musicxml|xml|mxl)$/i;
// Un nom plus long serait refusé par le disque.
export const raccourcir = (nom) => nom.replace(/^(.{170}).+(\.[^.]+)$/su, '$1$2');
const versTexte = (tampon) => {
  let s = '';
  const o = new Uint8Array(tampon);
  for (let i = 0; i < o.length; i += 32768) s += String.fromCharCode(...o.subarray(i, i + 32768));
  return btoa(s);
};
const versTampon = (texte) => Uint8Array.from(atob(texte), (c) => c.charCodeAt(0)).buffer;

const objet = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const CHOIX = { profil: ['apprendre', 'jouer'], source: ['midi', 'micro', 'touches'], mode: ['ecoute', 'attente', 'live', 'tempo'], vue: ['partition', 'double', 'cascade'], onglet: ['apprendre', 'jouer', 'recital'], mains: ['G', 'D', 'DG'] };
// Écarte ce qui empêcherait l'appli de démarrer (fichier de sauvegarde modifié, données abîmées) et garde tout le reste.
export function assainir(lu, modele) {
  const d = { ...(objet(lu) ? lu : {}) }, garder = (o, bon) => Object.fromEntries(Object.entries(objet(o) ? o : {}).filter(([k, v]) => bon(v, k)));
  d.morceaux = garder(d.morceaux, objet);
  d.journal = garder(d.journal, (j) => objet(j) && Number.isFinite(j.s ?? 0));
  for (const [k, j] of Object.entries(d.journal)) d.journal[k] = { ...j, s: j.s ?? 0, m: garder(j.m, Number.isFinite) };
  if (typeof d.licence?.cle !== 'string') delete d.licence;
  if (typeof d.compte?.jeton !== 'string' || typeof d.compte.email !== 'string') delete d.compte;
  if (typeof d.proprietaire !== 'string') delete d.proprietaire;
  if (!objet(d.autres)) delete d.autres;
  d.prefs = garder(d.prefs, (v, k) => (CHOIX[k] ? CHOIX[k].includes(v) : modele[k] === undefined || modele[k] === null || typeof v === typeof modele[k]));
  return d;
}

export async function exporter(stockage, progression) {
  const fichiers = {};
  for (const nom of await stockage.lister()) fichiers[nom] = versTexte(await stockage.lire(nom));
  return JSON.stringify({ feltro: 1, progression, fichiers });
}
export async function restaurer(stockage, texte) {
  let data;
  try { data = JSON.parse(texte); } catch { data = null; }
  if (data?.feltro !== 1 || !objet(data.progression) || !objet(data.progression.morceaux) || !objet(data.fichiers)) return false;
  let prets;
  try { prets = Object.entries(data.fichiers).filter(([nom]) => FORMATS.test(nom)).map(([nom, contenu]) => [raccourcir(nom), versTampon(contenu), nom]); } catch { return false; }
  const { morceaux } = data.progression;
  for (const [nom, tampon, ancien] of prets) {
    if (nom === ancien) await stockage.oter(nom);
    const range = await stockage.ranger(nom, tampon);
    if (range !== ancien && morceaux[ancien]) { morceaux[range] = morceaux[ancien]; delete morceaux[ancien]; }
  }
  const { licence, appareil } = (await stockage.progression()) ?? {};
  if (licence && (licence.genre === 'achat' || !data.progression.licence)) data.progression.licence = licence;
  if (appareil) data.progression.appareil = appareil;
  await stockage.sauver(data.progression);
  return true;
}
