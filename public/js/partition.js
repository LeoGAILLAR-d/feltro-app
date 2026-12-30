import { Temps } from './temps.js';
import { t } from './langue.js';
import { graverIncipit } from './incipit.js';
import { lireAccompagnement } from './midi-xml.js';

const XML = 'http://www.w3.org/XML/1998/namespace';
const idDe = (el) => el.getAttributeNS(XML, 'id') || el.getAttribute('xml:id');
const rond = (q) => Math.round(q * 960) / 960;
const net = (q) => Math.abs(q * 48 - Math.round(q * 48)) < 0.01;

const calme = matchMedia('(prefers-reduced-motion: reduce)');
const TROP = 'Ce fichier est trop gros ou abîmé.';

export function propre(texte) {
  const doc = new DOMParser().parseFromString(texte, 'image/svg+xml');
  for (const el of doc.querySelectorAll('script, foreignObject, image, iframe, a, animate, set')) el.remove();
  for (const el of doc.querySelectorAll('*')) for (const { name, value } of [...el.attributes]) {
    if (/^on/i.test(name) || (/href$/i.test(name) && !value.startsWith('#'))) el.removeAttribute(name);
  }
  return document.importNode(doc.documentElement, true);
}

function verifierZip(tampon) {
  const v = new DataView(tampon);
  let fin = tampon.byteLength - 22;
  while (fin >= 0 && v.getUint32(fin, true) !== 0x06054b50) fin--;
  if (fin < 0) throw new Error(TROP);
  let total = 0, o = v.getUint32(fin + 16, true);
  for (let n = v.getUint16(fin + 10, true); n > 0; n--) {
    if (o + 46 > tampon.byteLength || v.getUint32(o, true) !== 0x02014b50) throw new Error(TROP);
    total += v.getUint32(o + 24, true);
    if (total > 40e6) throw new Error(TROP);
    o += 46 + v.getUint16(o + 28, true) + v.getUint16(o + 30, true) + v.getUint16(o + 32, true);
  }
}

async function inflater(octets) {
  return new Response(new Blob([octets]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
}
function decoder(tampon) {
  const o = new Uint8Array(tampon);
  const code = o[0] === 0xff && o[1] === 0xfe ? 'utf-16le' : o[0] === 0xfe && o[1] === 0xff ? 'utf-16be' : 'utf-8';
  const dit = code === 'utf-8' && /^[^>]{0,120}encoding=["']([\w-]+)["']/.exec(String.fromCharCode(...o.subarray(0, 160)))?.[1];
  try { return new TextDecoder(dit || code).decode(tampon); } catch { return new TextDecoder(code).decode(tampon); }
}
export async function deplier(contenu) {
  if (typeof contenu === 'string') return contenu;
  const o = new Uint8Array(contenu);
  if (o[0] !== 0x50 || o[1] !== 0x4b) return decoder(contenu);
  const v = new DataView(o.buffer, o.byteOffset, o.byteLength);
  let fin = o.length - 22;
  while (fin >= 0 && v.getUint32(fin, true) !== 0x06054b50) fin--;
  if (fin < 0) throw new Error(TROP);
  const fichiers = new Map();
  for (let n = v.getUint16(fin + 10, true), c = v.getUint32(fin + 16, true); n > 0; n--) {
    const nom = new TextDecoder().decode(o.subarray(c + 46, c + 46 + v.getUint16(c + 28, true)));
    fichiers.set(nom, { methode: v.getUint16(c + 10, true), taille: v.getUint32(c + 20, true), gros: v.getUint32(c + 24, true), ou: v.getUint32(c + 42, true) });
    c += 46 + v.getUint16(c + 28, true) + v.getUint16(c + 30, true) + v.getUint16(c + 32, true);
  }
  const lire = async (nom) => {
    const f = fichiers.get(nom);
    if (!f || f.gros > 40e6) throw new Error(TROP);
    const debut = f.ou + 30 + v.getUint16(f.ou + 26, true) + v.getUint16(f.ou + 28, true), brut = o.slice(debut, debut + f.taille);
    return decoder(f.methode ? await inflater(brut) : brut.buffer);
  };
  const racine = fichiers.has('META-INF/container.xml') && /full-path=["']([^"']+)["']/.exec(await lire('META-INF/container.xml'))?.[1];
  return lire(racine || [...fichiers.keys()].find((n) => !n.startsWith('META-INF') && /\.(musicxml|xml)$/i.test(n)));
}

const FIGURES = [['breve', 8], ['whole', 4], ['half', 2], ['quarter', 1], ['eighth', 0.5], ['16th', 0.25], ['32nd', 0.125], ['64th', 0.0625], ['128th', 0.03125]];
function figure(q, rapports) {
  for (const [a, n] of rapports) for (const points of [0, 1, 2]) for (const [type, v] of FIGURES) {
    if (Math.abs((q * a) / n - v * (2 - 0.5 ** points)) < q * 0.01) return { type, points, a, n };
  }
  return null;
}
// Verovio joue une note sans <type> comme une noire, ignore un triolet sans <tuplet> et raccourcit une mesure finie par <forward> : écrire ce qui manque.
function completer(xml) {
  const compte = (re) => xml.match(re)?.length ?? 0;
  if (!/<(time-modification|forward)[\s>]/.test(xml) && compte(/<note[\s>]/g) <= compte(/<type[\s>]/g)) return xml;
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  if (doc.querySelector('parsererror')) return xml;
  const nb = (el, nom) => Number(el.querySelector(`:scope > ${nom}`)?.textContent) || 0;
  const ajouter = (parent, avant, nom, texte, attributs = {}) => {
    const el = doc.createElement(nom);
    if (texte) el.textContent = texte;
    for (const [k, v] of Object.entries(attributs)) el.setAttribute(k, v);
    return parent.insertBefore(el, avant);
  };
  let change = false;
  for (const part of doc.querySelectorAll('score-partwise > part')) {
    let noire = 1;
    for (const mesure of part.children) {
      const voix = new Map();
      let ici = 0, bout = 0, loin = 0, dernier = null, derniereVoix = '';
      for (const el of [...mesure.children]) {
        const nom = el.localName;
        if (nom === 'attributes') noire = nb(el, 'divisions') || noire;
        const d = nb(el, 'duration') / noire;
        if (nom === 'backup') ici -= d;
        if (nom === 'forward') { ici += d; if (ici > loin) { loin = ici; dernier = el; } }
        if (nom !== 'note' || el.querySelector(':scope > grace')) continue;
        const accord = el.querySelector(':scope > chord');
        if (!accord) { ici += d; bout = Math.max(bout, ici); }
        const cle = el.querySelector(':scope > voice')?.textContent.trim() ?? '';
        derniereVoix = cle;
        if (!voix.has(cle)) voix.set(cle, []);
        voix.get(cle).push({ el, d, accord });
      }
      if (dernier && loin > bout + 0.01) {
        const silence = doc.createElement('note');
        silence.setAttribute('print-object', 'no');
        ajouter(silence, null, 'rest');
        for (const x of [...dernier.children]) silence.append(x);
        dernier.replaceWith(silence);
        const cle = silence.querySelector('voice')?.textContent.trim() ?? derniereVoix;
        if (cle && !silence.querySelector('voice')) ajouter(silence, null, 'voice', cle);
        voix.set(cle, [...(voix.get(cle) ?? []), { el: silence, d: nb(silence, 'duration') / noire }]);
        change = true;
      }
      for (const suite of voix.values()) {
        let ouverts = 0, groupe = null;
        const fermer = () => {
          if (!groupe) return;
          for (const [n, type] of [[groupe.de, 'start'], [groupe.a, 'stop']]) {
            const ou = n.querySelector(':scope > notations') ?? ajouter(n, n.querySelector(':scope > lyric'), 'notations');
            ajouter(ou, null, 'tuplet', '', { type, bracket: 'no', 'show-number': 'none' });
          }
          groupe = null;
          change = true;
        };
        for (const { el, d, accord } of suite) {
          let modif = el.querySelector(':scope > time-modification');
          const seul = suite.length === 1 && el.querySelector(':scope > rest');
          if (d && !seul && !el.querySelector(':scope > type')) {
            const f = figure(d, modif ? [[nb(modif, 'actual-notes') || 1, nb(modif, 'normal-notes') || 1]] : [[1, 1], [3, 2], [5, 4], [7, 4]]);
            if (f) {
              const avant = [...el.children].find((x) => /^(dot|accidental|time-modification|stem|notehead|notehead-text|staff|beam|notations|lyric|play|listen)$/.test(x.localName)) ?? null;
              ajouter(el, avant, 'type', f.type);
              if (!el.querySelector(':scope > dot')) for (let i = f.points; i--;) ajouter(el, avant, 'dot');
              if (!modif && f.a !== f.n) {
                modif = ajouter(el, avant, 'time-modification');
                ajouter(modif, null, 'actual-notes', f.a);
                ajouter(modif, null, 'normal-notes', f.n);
              }
              change = true;
            }
          }
          if (accord) continue;
          const signes = [...el.querySelectorAll(':scope > notations > tuplet')], debuts = signes.filter((x) => x.getAttribute('type') === 'start').length;
          const a = modif ? nb(modif, 'actual-notes') : 1, n = modif ? nb(modif, 'normal-notes') : 1;
          if (ouverts || debuts || a === n || !a || !n || el.querySelector('tremolo')) fermer();
          else {
            if (groupe && groupe.r !== a / n) fermer();
            const v = FIGURES.find(([t]) => t === el.querySelector(':scope > type')?.textContent.trim())?.[1] ?? d;
            groupe ??= { de: el, r: a / n, total: 0, base: v };
            groupe.a = el;
            groupe.total += d;
            groupe.base = Math.min(groupe.base, v);
            const tours = groupe.total / (n * groupe.base);
            if (tours > 0.5 && Math.abs(tours - Math.round(tours)) < 0.02) fermer();
          }
          ouverts = Math.max(0, ouverts + debuts - (signes.length - debuts));
        }
        fermer();
      }
    }
  }
  return change ? new XMLSerializer().serializeToString(doc) : xml;
}

const auteurDe = (mei) => mei.querySelector('fileDesc composer, fileDesc persName[role=composer], fileDesc creator')?.textContent.trim();
function distribuer(mei, rolesVoulus) {
  const portees = [...mei.querySelectorAll('scoreDef')][0]?.querySelectorAll('staffDef') || [];
  const voies = [...portees].map((s) => {
    const groupe = s.closest('staffGrp');
    return { percussion: (s.getAttribute('clef.shape') || s.querySelector('clef')?.getAttribute('shape')) === 'perc', cle: s.getAttribute('n'), nom: (s.querySelector('label') || groupe?.querySelector(':scope > label'))?.textContent.trim() || t('Portée'), freres: groupe?.querySelectorAll(':scope > staffDef').length };
  });
  const notees = voies.filter((v) => !v.percussion), paire = notees.length <= 2 ? notees : notees.filter((v) => v.freres === 2).slice(0, 2);
  const jouees = paire.length ? paire : notees.slice(-2);
  voies.forEach((v) => {
    const rang = jouees.indexOf(v);
    v.role = rolesVoulus?.[v.cle] || (v.percussion ? 'X' : rang < 0 ? 'A' : rang === 0 ? 'D' : 'G');
    if (jouees.includes(v) && jouees.length === 2) v.nom += ` (${t(rang ? 'portée du bas' : 'portée du haut')})`;
  });
  return voies;
}

export class Partition {
  constructor(defile) {
    this.defile = defile;
    this.zone = defile.querySelector('#partition');
    this.pages = defile.querySelector('#pages');
    this.calque = defile.querySelector('#calque');
    this.signes = [];
    this.barre = defile.querySelector('#curseur');
    this.zoom = 45;
    this.colores = new Set();
    this.cibles = [];
  }
  async ouvrir() {
    const [{ default: creer }, { VerovioToolkit }] = await Promise.all([import('../vendor/verovio/verovio-module.mjs'), import('../vendor/verovio/verovio.mjs')]);
    this.neuf = async () => new VerovioToolkit(await creer());
    this.tk = await this.neuf();
  }
  options() {
    const largeur = Math.max(260, this.zone.clientWidth - 24);
    return {
      scale: this.zoom, pageWidth: Math.round((largeur * 100) / this.zoom), pageHeight: 12000,
      adjustPageHeight: true, breaks: 'auto', inputFrom: 'musicxml', header: 'none', footer: 'none', expandNever: true,
      pageMarginTop: 34, pageMarginBottom: 40, pageMarginLeft: 50, pageMarginRight: 50, spacingSystem: 2, svgFormatRaw: true, transpose: this.transposition ? String(this.transposition) : '',
    };
  }
  charger(donnees, roles) {
    const options = this.options();
    this.tk.setOptions(options);
    this.avaler(this.tk, donnees);
    this.pose = JSON.stringify(options);
    this.piece = this.lire(roles, lireAccompagnement(donnees));
    if (!this.piece.notes.length) throw new Error('Aucune note jouable au piano dans ce fichier.');
    return this.piece;
  }
  // Un graveur à part : celui du jeu garde le morceau ouvert.
  async incipit(donnees, roles) {
    const tk = (this.graveur ??= await this.neuf());
    tk.resetOptions();
    tk.setOptions({ inputFrom: 'musicxml', expandNever: true });
    this.avaler(tk, donnees);
    const texte = tk.getMEI({ removeIds: false }), mei = new DOMParser().parseFromString(texte, 'text/xml'), voies = distribuer(mei, roles), duree = Math.round((tk.renderToTimemap().at(-1)?.tstamp ?? 0) / 1000);
    const voie = voies.find((v) => v.role === 'D') ?? voies.find((v) => v.role === 'G');
    return { duree, auteur: auteurDe(mei) ?? '', ...(voie && graverIncipit(tk, texte, voie.cle)) };
  }
  avaler(tk, donnees) {
    if (typeof donnees !== 'string') verifierZip(donnees);
    else if (/<score-(partwise|timewise)[\s>]/.test(donnees) && !/<\/score-(partwise|timewise)\s*>/.test(donnees)) throw new Error('Ce fichier est incomplet. Exporte-le ou télécharge-le de nouveau.');
    else if (/<score-timewise[\s>]/.test(donnees)) throw new Error("Cette variante de MusicXML (score-timewise) n'est pas prise en charge.");
    else if (!/<score-partwise[\s>]/.test(donnees)) throw new Error('Ce fichier ne contient pas de partition lisible.');
    // Écrite en petit n'est pas une réplique : seul <cue/> dit de ne pas jouer la note.
    const ok = typeof donnees === 'string' ? tk.loadData(completer(donnees).replace(/<type\s+size=["']cue["']\s*>/g, '<type>')) : tk.loadZipDataBuffer(donnees);
    if (!ok || !tk.getPageCount()) throw new Error('Ce fichier ne contient pas de partition lisible.');
  }
  lire(rolesVoulus, supplement) {
    const mei = new DOMParser().parseFromString(this.tk.getMEI({ removeIds: false }), 'text/xml');
    const temps = this.tk.renderToTimemap({ includeMeasures: true });
    const debut = new Map(), fin = new Map(), mesureQ = new Map(), tempos = [];
    for (const e of temps) {
      for (const i of e.on || []) debut.set(i, e.qstamp);
      for (const i of e.off || []) fin.set(i, e.qstamp);
      if (e.measureOn) mesureQ.set(e.measureOn, e.qstamp);
      if (e.tempo) tempos.push({ q: e.qstamp, bpm: e.tempo });
    }
    const qFin = temps.at(-1)?.qstamp || 0;

    const voies = distribuer(mei, rolesVoulus);
    const role = new Map(voies.map((v) => [v.cle, v.role]));

    const parXml = new Map([...mei.querySelectorAll('chord, note')].map((el) => [idDe(el), el]));
    const suite = new Map(), estSuite = new Set();
    for (const l of mei.querySelectorAll('tie')) {
      const a = l.getAttribute('startid')?.slice(1), b = l.getAttribute('endid')?.slice(1);
      // Tenue depuis un ornement : c'est la vraie note qui se joue.
      if (a && b && !parXml.get(a)?.closest('[grace], [cue=true]')) { suite.set(a, b); estSuite.add(b); }
    }

    // Verovio étale les accords arpégés : pour qui joue, toutes leurs notes tombent ensemble.
    for (const a of mei.querySelectorAll('arpeg')) {
      const ids = `${a.getAttribute('plist') ?? ''} ${a.getAttribute('startid') ?? ''}`.split(/\s+/).filter(Boolean).flatMap((x) => { const el = parXml.get(x.slice(1)); return el?.localName === 'chord' ? [...el.querySelectorAll('note')].map(idDe) : [x.slice(1)]; }).filter((i) => debut.has(i));
      const q = Math.min(...ids.map((i) => debut.get(i)));
      for (const i of ids) debut.set(i, q);
    }

    const mesures = [], notes = [], parId = new Map(), hauteurs = new Map();
    let chiffrage = { n: 4, d: 4 };
    for (const el of mei.querySelectorAll('meterSig, measure, staffDef')) {
      if (el.localName === 'staffDef') { hauteurs.clear(); continue; }
      if (el.localName === 'meterSig') {
        const n = (el.getAttribute('count') ?? '').split('+').reduce((x, y) => x + parseInt(y, 10), 0), d = parseInt(el.getAttribute('unit'), 10);
        if (n && d) chiffrage = { n, d };
        continue;
      }
      const q0 = mesureQ.get(idDe(el));
      if (q0 === undefined) continue;
      // Verovio ne garde qu'un tempo par mesure, posé au début : reprendre chacun à sa place.
      const places = [...el.querySelectorAll('tempo')].map((x) => ({ q: q0 + ((Number(x.getAttribute('tstamp')) - 1) * 4) / chiffrage.d, bpm: Number(x.getAttribute('midi.bpm')) || (Number(x.getAttribute('mm')) * 4 * (2 - 0.5 ** (Number(x.getAttribute('mm.dots')) || 0))) / Number(x.getAttribute('mm.unit')) })).filter((x) => x.q >= q0 && x.bpm > 0);
      if (places.length) {
        for (let i = tempos.length; i--;) if (tempos[i].q === q0) tempos.splice(i, 1);
        // Aucun tempo au début : celui d'avant continue.
        tempos.push(...places);
      }
      const k = mesures.length;
      mesures.push({ k, id: idDe(el), n: el.getAttribute('n'), q0, chiffrage, tolerees: new Set() });
      for (const staff of el.querySelectorAll(':scope > staff')) for (const layer of staff.querySelectorAll('layer')) {
        let ornement = null;
        for (const note of layer.querySelectorAll('note')) {
          const id = idDe(note);
          if (!debut.has(id)) continue;
          const p = this.hauteur(note, id, staff.getAttribute('n'), hauteurs);
          let q = debut.get(id);
          const petite = note.closest('[grace]');
          if (petite) {
            if (ornement?.bloc) ornement = null;
            ornement ??= { q, appuyee: petite.getAttribute('grace') === 'acc' };
            mesures[k].tolerees.add(p);
            if (k) mesures[k - 1].tolerees.add(p);
            continue;
          }
          const bloc = note.closest('chord') || note;
          if (ornement && ornement.bloc && ornement.bloc !== bloc) ornement = null;
          if (ornement) {
            ornement.bloc = bloc;
            if (ornement.q < q && (ornement.appuyee || (net(ornement.q) && !net(q)))) q = ornement.q;
          }
          if (note.closest('[cue=true]')) continue;
          // Note cachée : l'ordinateur la joue, on ne demande pas une note qui ne se voit pas.
          const main = note.closest('[visible=false]') && role.get(staff.getAttribute('n')) !== 'X' ? 'A' : role.get(staff.getAttribute('n')) || 'A';
          if (main === 'X' || (main !== 'A' && (p < 21 || p > 108))) continue;
          const n = { id, ids: [id], p, q: rond(q), fin: fin.get(id) ?? q + 0.25, main, mesure: k };
          parId.set(id, n);
          if (!estSuite.has(id)) notes.push(n);
        }
      }
      for (const o of el.querySelectorAll('trill, mordent, turn')) {
        const n = parId.get(o.getAttribute('startid')?.slice(1));
        if (n) for (const d of [-2, -1, 0, 1, 2]) mesures[k].tolerees.add(n.p + d);
      }
      for (const n of el.querySelectorAll('bTrem note, fTrem note')) {
        const v = parId.get(idDe(n));
        if (v) mesures[k].tolerees.add(v.p);
      }
    }
    for (const f of mei.querySelectorAll('fing')) {
      const n = parId.get(f.getAttribute('startid')?.slice(1)), doigt = /[1-5]/.exec(f.textContent)?.[0];
      if (n && doigt) n.doigt ??= doigt;
    }
    for (const n of notes) {
      let i = suite.get(n.id);
      while (i && !n.ids.includes(i)) {
        n.ids.push(i);
        n.fin = Math.max(n.fin, fin.get(i) ?? n.fin);
        i = suite.get(i);
      }
    }
    mesures.forEach((m, k) => { m.q1 = mesures[k + 1]?.q0 ?? Math.max(qFin, m.q0 + 0.25); });
    for (const s of supplement) {
      const k = mesures.findIndex((m) => s.q >= m.q0 && s.q < m.q1);
      if (k >= 0) notes.push({ id: null, ids: [], p: s.p + (this.transposition || 0), q: rond(s.q), fin: s.fin, main: 'A', mesure: k });
    }
    notes.sort((a, b) => a.q - b.q || a.p - b.p);
    const premier = parseInt(mesures[0]?.n, 10);
    return {
      notes, mesures, voies, temps: new Temps(tempos),
      quintes: this.armure(mei),
      // shortcut: reprises signalées et non déroulées, dérouler la partition si on veut les jouer.
      reprises: !!mei.querySelector('measure[right=rptend], measure[right=rptboth], ending'),
      bemols: /f$/.test(mei.querySelector('keySig')?.getAttribute('sig') || ''),
      decalage: Number.isFinite(premier) ? premier : 1,
      titre: mei.querySelector('fileDesc title')?.textContent.trim(),
      auteur: auteurDe(mei),
    };
  }
  hauteur(note, id, portee, connues) {
    let cle = note.hasAttribute('pname') ? portee : null;
    if (cle !== null) for (const el of [note, ...note.getElementsByTagName('accid')]) {
      for (const { name, value } of el.attributes) if (!/^(xml:id|dur|dots|stem\.)/.test(name)) cle += ` ${name}=${value}`;
      cle += ';';
    }
    let p = connues.get(cle);
    if (p === undefined) {
      p = this.tk.getMIDIValuesForElement(id).pitch;
      if (cle !== null) connues.set(cle, p);
    }
    return p;
  }
  armure(mei) {
    const [, n, sens] = /^(\d+)([fs]?)$/.exec(mei.querySelector('keySig')?.getAttribute('sig') || '0') || [0, 0, ''];
    return sens === 'f' ? -n : Number(n);
  }
  async dessiner() {
    const jeton = (this.jeton = Symbol());
    this.trace = this.zone.clientWidth;
    const options = this.options(), pose = JSON.stringify(options);
    if (pose !== this.pose) {
      this.tk.setOptions(options);
      this.tk.redoLayout();
      this.pose = pose;
    }
    this.pages.textContent = '';
    for (let i = 1; i <= this.tk.getPageCount(); i++) {
      const div = document.createElement('div');
      div.append(propre(this.tk.renderToSVG(i)));
      this.pages.append(div);
      await new Promise((r) => setTimeout(r));
      if (jeton !== this.jeton) return false;
    }
    this.colores.clear();
    this.cibles = [];
    this.mesurer();
    return true;
  }
  mesurer() {
    const o = this.zone.getBoundingClientRect();
    this.rects = this.piece.mesures.map((m) => {
      const g = document.getElementById(m.id);
      if (!g) return null;
      let r = null;
      for (const t of g.querySelectorAll('.staff > path')) {
        const b = t.getBoundingClientRect();
        r = r ? { x0: Math.min(r.x0, b.left), x1: Math.max(r.x1, b.right), y0: Math.min(r.y0, b.top), y1: Math.max(r.y1, b.bottom) } : { x0: b.left, x1: b.right, y0: b.top, y1: b.bottom };
      }
      return r && { x0: r.x0 - o.left, x1: r.x1 - o.left, y0: r.y0 - o.top, y1: r.y1 - o.top };
    });
    const points = new Map();
    for (const n of this.piece.notes) {
      const tete = n.id && document.getElementById(n.id)?.querySelector('.notehead');
      if (!tete) continue;
      const b = tete.getBoundingClientRect();
      const x = b.left + b.width / 2 - o.left;
      const p = points.get(n.q);
      if (!p || x < p.x) points.set(n.q, { q: n.q, x, k: n.mesure });
    }
    this.piece.mesures.forEach((m, k) => {
      if (this.rects[k] && !points.has(m.q0)) points.set(m.q0, { q: m.q0, x: this.rects[k].x0 + 12, k });
    });
    this.points = [...points.values()].sort((a, b) => a.q - b.q);
  }
  placer(q) {
    const pts = this.points;
    if (!pts?.length) return;
    let bas = 0, haut = pts.length - 1;
    while (bas < haut) { const m = (bas + haut + 1) >> 1; if (pts[m].q <= q + 1e-6) bas = m; else haut = m - 1; }
    const a = pts[bas], r = this.rects[a.k];
    if (!r) return;
    const b = pts[bas + 1];
    const memeLigne = b && this.rects[b.k] && Math.abs(this.rects[b.k].y0 - r.y0) < 5;
    const q1 = memeLigne ? b.q : this.piece.mesures[a.k].q1;
    const x1 = memeLigne ? b.x : r.x1;
    const f = q1 > a.q ? Math.min(1, Math.max(0, (q - a.q) / (q1 - a.q))) : 0;
    this.barre.hidden = false;
    if (this.depart !== a.x || this.arrivee !== x1 || this.sommet !== r.y0) {
      this.depart = a.x; this.arrivee = x1; this.sommet = r.y0;
      this.glisse?.cancel();
      this.glisse = this.barre.animate({ transform: [`translate(${a.x}px, ${r.y0 - 14}px)`, `translate(${x1}px, ${r.y0 - 14}px)`] }, { duration: 1000, fill: 'both' });
      this.glisse.pause();
    }
    this.glisse.currentTime = f * 1000;
    this.barre.style.height = `${r.y1 - r.y0 + 28}px`;
    if (this.ligne !== r.y0) { this.ligne = r.y0; this.montrer(a.k); }
  }
  montrer(k) {
    const r = this.rects?.[k];
    if (!r) return;
    const vue = this.defile.clientHeight, haut = r.y0 + 14;
    let cible = Math.max(0, haut - Math.max(40, Math.min(70, (vue - (r.y1 - r.y0)) * 0.3)));
    // Première ligne : ne descendre que du nécessaire, pour garder l'indication de tempo.
    if (Math.abs(r.y0 - this.rects.find(Boolean).y0) < 5) cible = Math.min(cible, Math.max(0, r.y1 + 34 - vue));
    if (Math.abs(cible - this.defile.scrollTop) > 20) this.defile.scrollTo({ top: cible, behavior: calme.matches ? 'auto' : 'smooth' });
  }
  partager() {
    const lignes = [...new Map((this.rects || []).filter(Boolean).map((r) => [Math.round(r.y0), r.y1 - r.y0])).values()], scene = this.defile.parentElement;
    if (!lignes.length || !scene.clientHeight) return;
    scene.style.setProperty('--part', `${Math.round(Math.max(scene.clientHeight * 0.26, Math.min(scene.clientHeight - 150, scene.clientHeight * 0.64, Math.max(...lignes) + 92)))}px`);
  }
  cacherCurseur() { this.barre.hidden = true; this.ligne = null; }
  marquer(note, classe) {
    for (const id of note.ids) {
      const el = document.getElementById(id);
      if (!el) continue;
      el.classList.remove('juste', 'avance', 'retard', 'manquee', 'cible');
      if (classe) el.classList.add(classe);
      this.colores.add(el);
    }
    const signe = { manquee: '×', avance: '‹', retard: '›' }[classe], tete = signe && document.getElementById(note.ids[0])?.querySelector('.notehead');
    if (!tete) return;
    const o = this.zone.getBoundingClientRect(), b = tete.getBoundingClientRect(), d = document.createElement('div');
    d.className = `signe ${classe}`;
    d.textContent = signe;
    d.style.cssText = `left:${b.left - o.left + b.width / 2}px;top:${b.top - o.top}px`;
    this.zone.append(d);
    this.signes.push(d);
  }
  viser(notes) {
    this.visees = notes;
    for (const el of this.cibles) el.classList.remove('cible', 'main-D', 'main-G');
    this.cibles = notes.flatMap((n) => n.ids.map((id) => {
      const el = document.getElementById(id);
      el?.classList.add('cible', `main-${n.main}`);
      return el;
    })).filter(Boolean);
  }
  nettoyer() {
    this.viser([]);
    for (const el of this.colores) el.classList.remove('juste', 'avance', 'retard', 'manquee');
    this.colores.clear();
    for (const d of this.signes.splice(0)) d.remove();
  }
  surcouche(m0, m1, chaleur) {
    this.calque.textContent = '';
    if (!this.rects) return;
    const tout = m0 === 0 && m1 === this.rects.length - 1, triees = Object.values(chaleur || {}).map(Number).filter((e) => e > 0.12).sort((a, b) => b - a), seuil = Math.max((triees[0] || 1) * 0.6, triees[3] || 0);
    this.zone.querySelectorAll('.measure').forEach((el, k) => el.classList.toggle('dehors', !tout && (k < m0 || k > m1)));
    this.rects.forEach((r, k) => {
      if (!r) return;
      const poser = (classe, opacite) => {
        const d = document.createElement('div');
        d.className = classe;
        d.style.cssText = classe === 'chaleur' ? `left:${r.x0 + 6}px;top:${r.y1 + 18}px;width:${r.x1 - r.x0 - 12}px;height:4px` : `left:${r.x0}px;top:${r.y0 - 12}px;width:${r.x1 - r.x0}px;height:${r.y1 - r.y0 + 24}px`;
        if (opacite) d.style.opacity = opacite;
        this.calque.append(d);
      };
      if (!tout && k >= m0 && k <= m1) poser('choisie');
      const e = chaleur?.[k] || 0;
      if (e > 0.12 && e >= seuil) poser('chaleur', Math.min(0.9, 0.35 + e));
    });
  }
  mesureSous(clientX, clientY) {
    const o = this.zone.getBoundingClientRect();
    const x = clientX - o.left, y = clientY - o.top;
    return this.rects?.findIndex((r) => r && x >= r.x0 && x <= r.x1 && y >= r.y0 - 30 && y <= r.y1 + 30) ?? -1;
  }
}
