// Dessine les exemples des guides de lecture (site/exemples.mjs) et relit chaque dessin comme un lecteur :
// durées de chaque mesure, hauteur des têtes sur la portée, altérations et armure. « --controle » compare sans écrire.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert';
import { fileURLToPath } from 'node:url';
import creer from 'verovio/wasm';
import { VerovioToolkit } from 'verovio/esm';
import { EXEMPLES, fichierDe, nomNote } from '../site/exemples.mjs';

const D = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'site', 'images', 'lecture'), CONTROLE = process.argv.includes('--controle');
const DIESES = 'FCGDAEB', LETTRES = 'CDEFGAB', DEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, ALT = { '#': 1, b: -1, '': 0 };
const armer = (n) => Object.fromEntries([...LETTRES].map((x) => [x, n > 0 && DIESES.indexOf(x) < n ? 1 : n < 0 && DIESES.indexOf(x) >= 7 + n ? -1 : 0]));
const lireHauteur = (h) => { const [, n, a, o] = h.match(/^([A-G])([#b]?)(\d)$/); return { n, a: ALT[a], o: Number(o), midi: 12 * (Number(o) + 1) + DEMI[n] + ALT[a] }; };
const tk = new VerovioToolkit(await creer());

function graver(nom, x, l) {
  const portees = ['sol', 'fa'].filter((k) => x[k]), [temps, unite] = (x.mesure || x.muet || '').split('/').map(Number), plein = temps ? (temps * 4) / unite : 0;
  const pas = unite === 8 ? 1.5 : 1, attendues = new Map(), sorties = [], liaisons = [];
  let id = 0, parole = 0;
  portees.forEach((k, p) => [x[k]].flat().forEach((voix, v) => voix.split('|').forEach((texte, m) => {
    const etat = {}, cle = armer(x.armure || 0);
    let q = 0, corps = '', groupe = null, triolet = false;
    const fermer = () => { if (groupe) corps += groupe.n > 1 ? `<beam>${groupe.s}</beam>` : groupe.s; groupe = null; };
    // Une même note, plus haut ou plus bas d'une octave, garde l'altération de l'armure : l'état est rangé par position.
    const note = (h, attributs, dedans = '') => {
      const { n, a, o } = lireHauteur(h), place = `${n}${o}`, avant = etat[place] ?? cle[n], tenue = ouverte?.[h], i = `n${++id}`;
      let signe = '';
      if (a !== avant && !tenue) { signe = ` accid="${{ 1: 's', '-1': 'f', 0: 'n' }[a]}"`; etat[place] = a; } else if (a) signe = ` accid.ges="${a > 0 ? 's' : 'f'}"`;
      attendues.set(i, { h, portee: k, m, v, tenue });
      return `<note xml:id="${i}" pname="${n.toLowerCase()}" oct="${o}"${signe}${attributs}>${dedans}</note>`;
    };
    let ouverte = m ? liaisons[`${p}.${v}`] : null; liaisons[`${p}.${v}`] = null;
    for (const mot of texte.trim().split(/\s+/)) {
      if (mot === '3[') { fermer(); triolet = true; corps += '<tuplet num="3" numbase="2" num.visible="true" bracket.visible="false"><beam>'; continue; }
      if (mot === ']') { corps += '</beam></tuplet>'; triolet = false; continue; }
      if (mot.startsWith('^')) { fermer(); corps += note(mot.replace(/\^/g, ''), ` dur="8" grace="${mot.startsWith('^^') ? 'acc' : 'unacc'}" stem.dir="up"${mot.startsWith('^^') ? '' : ' stem.mod="1slash"'}`); continue; }
      const [, avant, hauteurs, apres, dur, point, reste] = mot.match(/^(\(?)([rs]|[A-G][#b]?\d(?:\+[A-G][#b]?\d)*)(\)?)\/(\d+)(\.?)(.*)$/) ?? assert.fail(`${nom} : « ${mot} » illisible`);
      const duree = (4 / dur) * (point ? 1.5 : 1) * (triolet ? 2 / 3 : 1), attributs = ` dur="${dur}"${point ? ' dots="1"' : ''}`, silence = hauteurs === 'r' || hauteurs === 's', premier = id + 1;
      let s;
      if (silence) s = hauteurs === 'r' ? `<rest xml:id="r${++id}"${attributs}/>` : `<space${attributs}/>`;
      else {
        const hs = hauteurs.split('+'), syllabe = x.noms ? nomNote(hs[0], l) : x.paroles ? x.paroles[l][parole++] : '';
        const dedans = syllabe ? `<verse n="1"><syl>${syllabe}</syl></verse>` : '';
        s = hs.length > 1 ? `<chord xml:id="c${id + 1}"${attributs}>${hs.map((h) => note(h, '')).join('')}${dedans}</chord>` : note(hs[0], attributs, dedans);
        const cible = hs.length > 1 ? `c${premier}` : `n${premier}`;
        if (ouverte) { assert.deepEqual(Object.keys(ouverte).filter((h) => h !== 'm'), hs, `${nom} : liaison entre notes différentes`); hs.forEach((h, i) => sorties.push([ouverte.m, `<tie startid="#${ouverte[h]}" endid="#n${premier + i}"/>`])); ouverte = null; }
        if (reste.includes('~')) ouverte = { m, ...Object.fromEntries(hs.map((h, i) => [h, `n${premier + i}`])) };
        if (avant) liaisons.arc = cible;
        if (apres) sorties.push([m, `<slur startid="#${liaisons.arc}" endid="#${cible}"/>`]);
        if (/:\d/.test(reste)) sorties.push([m, `<fing startid="#${cible}" place="above">${reste.match(/:(\d)/)[1]}</fing>`]);
        for (const [c, artic] of [['!s', 'stacc'], ['!t', 'ten'], ['!a', 'acc']]) if (reste.includes(c)) s = s.replace(attributs, `${attributs} artic="${artic}"`);
        if (reste.includes('!f')) sorties.push([m, `<fermata startid="#${cible}" place="above"/>`]);
        if (x.orne) sorties.push([m, x.orne[attendues.size - 1].replace(/\/>/, ` startid="#${cible}"/>`)]);
        if (x.arpeges) sorties.push([m, `<arpeg startid="#${cible}"/>`]);
      }
      if (hauteurs === 'r' && x.paroles) sorties.push([m, `<dir staff="${p + 1}" startid="#r${id}" place="below" vgrp="1"><rend fontstyle="normal">${x.paroles[l][parole++]}</rend></dir>`]);
      if (triolet) corps += s;
      else {
        if (dur < 8 || silence || (groupe && Math.floor(q / pas + 1e-9) !== groupe.temps)) fermer();
        if (dur < 8 || silence) corps += s; else { groupe ??= { s: '', n: 0, temps: Math.floor(q / pas + 1e-9) }; groupe.s += s; groupe.n++; }
      }
      q += duree;
    }
    fermer();
    if (ouverte) liaisons[`${p}.${v}`] = ouverte;
    const total = voix.split('|').length, attendu = x.levee && m === 0 ? x.levee : x.levee && m === total - 1 ? plein - x.levee : plein;
    if (plein) assert(Math.abs(q - attendu) < 1e-9, `${nom}, mesure ${m + 1}, ${k} : ${q} temps au lieu de ${attendu}`);
    (sorties.mesures ??= [])[m] ??= []; (sorties.mesures[m][p] ??= []).push(`<layer n="${v + 1}">${[x[k]].flat().length > 1 ? corps.replace(/<(note|chord) /g, `<$1 stem.dir="${v ? 'down' : 'up'}" `) : corps}</layer>`);
    if (x.compte && !p && !v) {
      const mots = x.compte[l].split(' '), ecart = temps / mots.length, debut = x.levee && m === 0 ? temps - x.levee : 0;
      mots.forEach((mot, i) => { const t = i * ecart - debut; if (t >= 0 && t * (4 / unite) < attendu) sorties.push([m, `<dir staff="${portees.length}" tstamp="${t + 1}" place="below" vgrp="1"><rend fontstyle="normal">${mot}</rend></dir>`]); });
    }
  })));
  if (x.paroles) assert.equal(parole, x.paroles[l].length, `${nom} : nombre de paroles`);
  const cle = x.armure ? ` keysig="${Math.abs(x.armure)}${x.armure > 0 ? 's' : 'f'}"` : '', fraction = x.mesure ? ` meter.count="${temps}" meter.unit="${unite}"` : '';
  const mesures = sorties.mesures.map((c, m) => { const s = `<measure n="${x.levee ? m : m + 1}"${x.levee && !m ? ' metcon="false"' : ''} ${x.barres?.[m] ?? (m === sorties.mesures.length - 1 ? (plein ? 'right="end"' : 'right="invis"') : '')}>${c.map((v, p) => `<staff n="${p + 1}">${v.join('')}</staff>`).join('')}${sorties.filter((y) => y[0] === m).map((y) => y[1]).join('')}${x.mei?.[m] ?? ''}</measure>`; return x.fins?.[m] ? `<ending n="${x.fins[m]}">${s}</ending>` : s; });
  const mei = `<?xml version="1.0"?><mei xmlns="http://www.music-encoding.org/ns/mei" meiversion="5.1"><meiHead><fileDesc><titleStmt><title/></titleStmt><pubStmt/></fileDesc></meiHead><music><body><mdiv><score><scoreDef${cle}${fraction}><staffGrp${portees.length > 1 ? ' symbol="brace" bar.thru="true"' : ''}>${portees.map((k, p) => `<staffDef n="${p + 1}" lines="5" clef.shape="${k === 'sol' ? 'G' : 'F'}" clef.line="${k === 'sol' ? 2 : 4}"/>`).join('')}</staffGrp></scoreDef><section>${mesures.join('')}</section></score></mdiv></body></music></mei>`;
  tk.setOptions({ inputFrom: 'mei', pageWidth: 6000, scale: 50, adjustPageHeight: true, adjustPageWidth: true, breaks: 'none', header: 'none', footer: 'none', svgViewBox: true, pageMarginTop: 30, pageMarginBottom: 30, pageMarginLeft: 20, pageMarginRight: 20, xmlIdSeed: 1, mnumInterval: x.numeros ? 1 : 0, lyricSize: 4.5, spacingLinear: x.espace ?? (x.compte ? (/ et /.test(x.compte.fr) ? 0.5 : 0.35) : 0.25), spacingNonLinear: 0.6, spacingDurDetection: false });
  tk.loadData(mei);
  assert.equal(tk.getPageCount(), 1, nom);
  const svg = tk.renderToSVG(1).replace(/<desc>[\s\S]*?<\/desc>/, '');
  relire(nom, x, svg, attendues, portees);
  return svg;
}

const GLYPHES = { E262: 1, E260: -1, E261: 0 };
/** Relit le dessin : position de chaque tête sur sa portée, signes visibles, armure. Rien ne vient du texte de l'exemple. */
function relire(nom, x, svg, attendues, portees) {
  const blocs = (classe, s) => { const r = [], re = new RegExp(`<g[^>]*class="${classe}(?: [^"]*)?"[^>]*>`, 'g'); for (let t; (t = re.exec(s));) { if (t[0].endsWith('/>')) continue; let n = 1; const f = /<g\b[^>]*?(\/?)>|<\/g>/g; f.lastIndex = re.lastIndex; let u; while (n && (u = f.exec(s))) n += u[0] === '</g>' ? -1 : u[1] ? 0 : 1; r.push([t[0], s.slice(re.lastIndex, u.index)]); } return r; };
  const glyphe = (s) => [...s.matchAll(/<use xlink:href="#(E[0-9A-F]{3})[^"]*" transform="translate\((-?[\d.]+), ?(-?[\d.]+)\)/g)].map((t) => ({ g: t[1], x: +t[2], y: +t[3] }));
  let vues = 0;
  const armures = [];
  blocs('measure', svg).forEach(([, mesure]) => blocs('staff', mesure).forEach(([, portee], p) => {
    const lignes = [...portee.matchAll(/<path d="M(-?[\d.]+) (-?[\d.]+) L(-?[\d.]+) (-?[\d.]+)"/g)].slice(0, 5).map((t) => +t[2]), bas = Math.max(...lignes), ecart = (bas - Math.min(...lignes)) / 8, fond = portees[p] === 'sol' ? 4 * 7 + 2 : 2 * 7 + 4;
    assert.equal(lignes.length, 5, `${nom} : portée`);
    for (const [, c] of blocs('keySig', portee)) armures[p] = glyphe(c).map((g) => [LETTRES[(fond + Math.round((bas - g.y) / ecart)) % 7], GLYPHES[g.g]]);
    const cle = Object.fromEntries([...LETTRES].map((n) => [n, 0])); for (const [n, a] of armures[p] ?? []) cle[n] = a;
    const signes = [];
    const notes = blocs('note', portee).map(([tete, c]) => {
      const i = tete.match(/id="([^"]*)"/)[1], [t] = glyphe(blocs('notehead', c)[0][1]), r = Math.round((bas - t.y) / ecart) + fond;
      assert(Math.abs((bas - t.y) / ecart - Math.round((bas - t.y) / ecart)) < 0.05, `${nom} : tête entre deux places`);
      const [s] = blocs('accid', c).flatMap(([, z]) => glyphe(z)); if (s) signes.push({ r, x: t.x, a: GLYPHES[s.g] });
      return { i, r, x: t.x };
    });
    for (const { i, r, x: X } of notes) {
      const voulue = attendues.get(i), n = LETTRES[r % 7], o = Math.floor(r / 7), dernier = signes.filter((s) => s.r === r && s.x <= X + 1).sort((a, b) => b.x - a.x)[0], lu = 12 * (o + 1) + DEMI[n] + (dernier ? dernier.a : cle[n]);
      if (!voulue.tenue) assert.equal(lu, lireHauteur(voulue.h).midi, `${nom} : ${voulue.h} se lit ${n}${o} (${lu})`);
      assert.equal(`${n}${o}`, voulue.h.replace(/[#b]/, ''), nom);
      vues++;
    }
  }));
  assert.equal(vues, attendues.size, `${nom} : notes dessinées`);
  for (const a of armures) assert.equal(a.reduce((s, y) => s + y[1], 0), x.armure || 0, `${nom} : armure`);
}

/** Un clavier, avec les touches citées dans le guide nommées et colorées. */
function clavier(x, l) {
  const [de, a] = x.clavier.map((h) => lireHauteur(h).midi), L = 44, H = 150, blanches = [], noires = [], marques = new Map(x.marques.map((h) => [lireHauteur(h).midi, h]));
  const texte = (X, y, t, c, s = 17) => `<text x="${X}" y="${y}" text-anchor="middle" font-family="Instrument Sans, Segoe UI, system-ui, sans-serif" font-size="${s}" font-weight="600" fill="${c}">${t}</text>`;
  for (let m = de, X = 2; m <= a; m++) {
    const h = marques.get(m);
    if ([1, 3, 6, 8, 10].includes(m % 12)) {
      noires.push(`<rect x="${X - 14}" y="2" width="28" height="94" rx="4" fill="${h ? '#3d7be0' : '#171314'}"/>`);
      if (h && x.double) { const n = h[0], suivante = LETTRES[LETTRES.indexOf(n) + 1]; noires.push(texte(X, 56, nomNote(h, l), '#fff', 13), texte(X, 76, nomNote(`${suivante}b4`, l), '#fff', 13)); }
    } else { blanches.push(`<rect x="${X}" y="2" width="${L}" height="${H}" rx="5" fill="${h ? '#d5e4ff' : '#fff'}" stroke="#171314" stroke-width="1.5"/>`); if (h) blanches.push(texte(X + L / 2, 136, nomNote(h, l), '#171314')); X += L; }
  }
  const W = blanches.filter((s) => s.startsWith('<rect')).length * L + 4;
  return `<svg viewBox="0 0 ${W} ${H + 4}" xmlns="http://www.w3.org/2000/svg">${blanches.join('')}${noires.join('')}</svg>`;
}

fs.mkdirSync(D, { recursive: true });
const faits = new Set();
for (const [nom, x] of Object.entries(EXEMPLES)) for (const l of ['fr', 'en']) {
  const f = fichierDe(nom, l);
  if (faits.has(f)) continue;
  faits.add(f);
  // Sans largeur ni hauteur, le navigateur réduit l'image à rien.
  const svg = (x.clavier ? clavier(x, l) : graver(nom, x, l)).replace(/viewBox="0 0 ([\d.]+) ([\d.]+)"/, 'width="$1" height="$2" $&'), ou = path.join(D, f);
  if (CONTROLE) assert.equal(fs.readFileSync(ou, 'utf8'), svg, `${f} n'est plus à jour : lancer node outils/lecture.mjs`); else fs.writeFileSync(ou, svg);
}
for (const f of fs.readdirSync(D)) if (!faits.has(f)) { assert(!CONTROLE, `${f} ne sert plus`); fs.unlinkSync(path.join(D, f)); }
console.log(`Exemples des guides : ${faits.size} dessins, durées, hauteurs et altérations justes.`);
