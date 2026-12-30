export default function administration({ CONFIG, MOTS, esc, page, courrier, stripe, lirePaiement, versCle, annule, activations, poster, enHtml, hmac, hexa, memeSecret, reseau, limiter, reserver, plat }) {
  const SESSION = 8 * 3600000, ATTENTE = 15 * 60000, ESSAIS = 5, APPAREILS = 5, COOKIE = 'feltro_admin';
  const OFFERTE = /^FELTRO-(OFFERT_[0-9a-f]{16})-[0-9a-f]{16}$/, ADRESSE = /^[!-~]+@[!-~]+\.[!-~]+$/, INTERDIT = /[,;<>"\\]/;
  const adresse = (x) => { const a = String(x ?? '').trim(); return a.length <= 150 && ADRESSE.test(a) && !INTERDIT.test(a) && a.split('@').length === 2 ? a : ''; };
  const propre = (x, n) => Array.from(String(x ?? '').replace(/[\p{Cc}\p{Cf}<>]+/gu, ' ').replace(/\s+/g, ' ').trim()).slice(0, n).join('');
  const jour = (t, l = 'fr') => new Date(t).toLocaleDateString(l === 'en' ? 'en-GB' : 'fr-FR', { timeZone: 'Europe/Paris' });
  const sha = async (x) => hexa(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(x)));
  const rangEmail = async (email) => `e:${await sha(email.toLowerCase())}`;
  async function indexer(env, email, id) {
    if (!env.CLES || !email) return;
    const nom = await rangEmail(email), ids = (await env.CLES.get(nom, 'json')) ?? [];
    if (!ids.includes(id)) await env.CLES.put(nom, JSON.stringify([...ids, id].slice(-50)));
  }

  const ident = (cle) => OFFERTE.exec(cle)?.[1] ?? null;
  async function fiche(env, id) {
    const f = await env.CLES.get(`k:${id}`, 'json');
    return f && { ...f, appareils: (await env.CLES.get(`a:${id}`, 'json')) ?? {} };
  }
  const ranger = (env, id, { nom, email, cree, fin, coupee, langue }) => { const f = { nom, email, cree, fin, coupee, langue }; return env.CLES.put(`k:${id}`, JSON.stringify(f), { metadata: f }); };
  const rangerAppareils = (env, id, d) => env.CLES.put(`a:${id}`, JSON.stringify(d), { metadata: { n: Math.min(APPAREILS, activations({ metadata: d }).length) } });
  const finie = (f) => !!(f.fin && f.fin <= Date.now());

  async function offerte(env, cle) {
    const id = ident(cle);
    if (!(await memeSecret(await versCle(env, `pi_${id}`), cle))) return null;
    const f = await fiche(env, id);
    if (!f) return null;
    return {
      annulee: !!f.coupee || finie(f),
      fin: f.fin,
      liste: activations({ metadata: f.appareils }),
      ajouter: async (nouveau) => {
        const d = { ...((await env.CLES.get(`a:${id}`, 'json')) ?? {}), [`d_${nouveau}`]: Date.now() };
        await rangerAppareils(env, id, d);
        return activations({ metadata: d });
      },
      retirer: async (ancien) => {
        const d = (await env.CLES.get(`a:${id}`, 'json')) ?? {};
        delete d[`d_${ancien}`];
        await rangerAppareils(env, id, d);
      },
    };
  }

  async function toutes(env, prefix) {
    const tout = [];
    let cursor;
    do {
      const r = await env.CLES.list({ prefix, cursor });
      tout.push(...r.keys);
      cursor = r.list_complete ? undefined : r.cursor;
    } while (cursor);
    return tout;
  }
  async function paiements(env) {
    const tous = [];
    let suite = '';
    for (let i = 0; i < 20; i++) {
      const r = await stripe(env, `payment_intents/search?${new URLSearchParams({ query: "metadata['produit']:'feltro' AND status:'succeeded'", limit: '100', 'expand[]': 'data.latest_charge', ...(suite && { page: suite }) })}`);
      tous.push(...r.data);
      if (!r.has_more) return tous;
      suite = r.next_page;
    }
    throw new Error('trop de paiements');
  }

  const ligneAchat = async (env, p) => {
    const debit = typeof p.latest_charge === 'object' && p.latest_charge ? p.latest_charge : {};
    const etat = annule({ ...p, latest_charge: debit, metadata: { ...p.metadata, coupee: '' } }) ? 'Remboursée' : p.metadata.coupee ? 'Coupée' : 'Active';
    return { id: p.id.slice(3), cle: await versCle(env, p.id), nom: p.metadata.nom || debit.billing_details?.name || '', email: p.metadata.courriel || debit.billing_details?.email || '', origine: 'Achat', date: p.created * 1000, fin: 0, appareils: Math.min(APPAREILS, activations(p).length), etat, stripe: `https://dashboard.stripe.com/${/^(sk|rk)_test_/.test(env.STRIPE_SECRET_KEY) ? 'test/' : ''}payments/${p.id}` };
  };
  const ligneOfferte = async (env, id, f, appareils) => ({ id, cle: await versCle(env, `pi_${id}`), nom: f.nom, email: f.email, origine: 'Offerte', date: f.cree, fin: f.fin, appareils, etat: f.coupee ? 'Coupée' : finie(f) ? 'Terminée' : 'Active' });

  const manqueOffertes = (env) => (!env.SECRET_LICENCES ? "Pour donner des clés, il manque le secret SECRET_LICENCES dans Cloudflare." : !env.CLES ? "Pour donner des clés, il manque l'espace de stockage : dans Cloudflare, projet feltro, Paramètres, ajouter une liaison KV nommée CLES, puis redéposer le site." : '');

  async function donnees(env) {
    const alertes = [], lignes = [], mois = (t) => jour(t).slice(3);
    let ventes = null;
    if (manqueOffertes(env)) alertes.push(manqueOffertes(env));
    else {
      try {
        const [fiches, appareils] = await Promise.all([toutes(env, 'k:'), toutes(env, 'a:')]), n = new Map(appareils.map((k) => [k.name.slice(2), k.metadata?.n ?? 0]));
        for (const k of fiches) if (k.metadata) lignes.push(await ligneOfferte(env, k.name.slice(2), k.metadata, n.get(k.name.slice(2)) ?? 0));
      } catch (e) { console.error('admin kv', e.message); alertes.push('Les clés offertes ne répondent pas. Rechargez la page dans quelques minutes.'); }
    }
    if (!env.STRIPE_SECRET_KEY || !env.SECRET_LICENCES) alertes.push("Les achats ne sont pas affichés : Stripe n'est pas encore configuré.");
    else {
      try {
        const liste = await paiements(env);
        for (const p of liste) lignes.push(await ligneAchat(env, p));
        const actuel = mois(Date.now());
        ventes = lignes.filter((x) => x.origine === 'Achat' && x.etat !== 'Remboursée' && mois(x.date) === actuel).length;
      } catch (e) { console.error('admin stripe', e.message); alertes.push('Stripe ne répond pas : les achats ne sont pas affichés.'); }
    }
    lignes.sort((a, b) => b.date - a.date);
    return { lignes, ventes, alertes, creer: !manqueOffertes(env), mail: !!(env.RESEND_API_KEY && CONFIG.expediteur) };
  }

  const envoyable = (env) => !!(env.RESEND_API_KEY && CONFIG.expediteur);
  async function envoyer(env, unique, to, cles, l = 'fr') {
    // Un achat suit le compte : seule une clé offerte est montrée.
    const m = MOTS[l], achat = cles.some((c) => !ident(c.cle)), versCompte = achat ? [m.titre, `${m.compte}${m.deux} ${to}`, `${m.ouvrir}${m.deux} ${CONFIG.site}/app/#achat`, m.actif] : [];
    cles = cles.filter((c) => ident(c.cle));
    const sujet = achat ? m.sujetAchat : m.sujet, lignes = [...versCompte, ...(cles.length ? [l === 'en' ? (cles.length > 1 ? 'Here are your Feltro keys.' : 'Here is your Feltro key.') : cles.length > 1 ? 'Voici vos clés Feltro.' : 'Voici votre clé Feltro.', ...cles.flatMap((c) => [c.cle, c.fin ? (l === 'en' ? `Valid until ${jour(c.fin, l)}.` : `Valable jusqu'au ${jour(c.fin)}.`) : null].filter(Boolean)), cles.length === 1 ? `${m.activer}${m.deux} ${CONFIG.site}/app/#cle=${cles[0].cle}` : null, m.colle] : []), CONFIG.contact].filter(Boolean);
    await poster(env, unique, { to, subject: sujet, text: lignes.join('\n\n'), html: enHtml(lignes, 1) });
  }

  const reponse = (code, corps) => new Response(JSON.stringify(corps), { status: code, headers: entetes('application/json') });
  const entetes = (type, plus = {}) => ({ 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin', ...plus });
  const echec = (code, message) => reponse(code, { erreur: message });

  async function creer(env, d) {
    if (manqueOffertes(env)) return echec(503, manqueOffertes(env));
    const nom = propre(d.nom, 80), saisi = String(d.email ?? '').trim(), email = adresse(saisi), jours = [0, 30, 365].find((n) => String(n) === String(d.duree));
    if (!nom) return echec(400, 'Indiquez le nom de la personne.');
    if (saisi && !email) return echec(400, "L'adresse e-mail n'est pas valable.");
    if (jours === undefined) return echec(400, 'Choisissez une durée.');
    if (d.envoyer && !email) return echec(400, "Pour envoyer la clé, indiquez l'adresse e-mail.");
    const id = `OFFERT_${hexa(crypto.getRandomValues(new Uint8Array(8)))}`, cree = Date.now(), f = { nom, email, cree, fin: jours ? cree + jours * 86400000 : 0, coupee: 0, langue: d.langue === 'en' ? 'en' : 'fr' };
    await ranger(env, id, f);
    await indexer(env, email, id).catch((e) => console.error('admin index', e.message));
    const ligne = await ligneOfferte(env, id, f, 0);
    if (!d.envoyer) return reponse(200, { ligne, message: 'La clé est créée.' });
    try {
      if (!envoyable(env)) throw new Error('courrier non configuré');
      await envoyer(env, `offerte-${id}`, email, [ligne], f.langue);
    } catch (e) { console.error('admin mail', e.message); return reponse(200, { ligne, message: "La clé est créée, mais l'e-mail n'est pas parti. Copiez-la et envoyez-la vous-même." }); }
    return reponse(200, { ligne, message: `La clé est créée et envoyée à ${email}.` });
  }

  async function agir(env, action, d) {
    const id = String(d.id ?? '');
    let ligne, ecrire, langue = 'fr';
    if (/^OFFERT_[0-9a-f]{16}$/.test(id)) {
      if (manqueOffertes(env)) return echec(503, manqueOffertes(env));
      const f = await fiche(env, id);
      if (!f) return echec(404, 'Clé introuvable.');
      const relire = async () => { const g = await fiche(env, id); return ligneOfferte(env, id, g, Math.min(APPAREILS, activations({ metadata: g.appareils }).length)); };
      ligne = await relire();
      langue = f.langue === 'en' ? 'en' : 'fr';
      ecrire = async () => {
        if (action === 'liberer') await rangerAppareils(env, id, {});
        else await ranger(env, id, { ...f, coupee: action === 'couper' ? Date.now() : 0 });
        return relire();
      };
    } else {
      const p = /^[A-Za-z0-9]{16,60}$/.test(id) && env.STRIPE_SECRET_KEY && env.SECRET_LICENCES ? await lirePaiement(env, await versCle(env, `pi_${id}`)) : null;
      if (!p) return echec(404, 'Clé introuvable.');
      ligne = await ligneAchat(env, p);
      if (action === 'renvoyer') {
        const s = (await stripe(env, `checkout/sessions?${new URLSearchParams({ payment_intent: p.id, limit: '1' })}`))?.data?.[0];
        ligne.email = s?.customer_details?.email || ligne.email;
        langue = s?.metadata?.langue === 'en' ? 'en' : 'fr';
      }
      ecrire = async () => {
        const corps = action === 'liberer' ? Object.fromEntries(Object.keys(p.metadata).filter((k) => /^d_[0-9a-f]{12}$/.test(k)).map((k) => [`metadata[${k}]`, ''])) : { 'metadata[coupee]': action === 'couper' ? Date.now() : '' };
        if (Object.keys(corps).length) await stripe(env, `payment_intents/${p.id}`, corps);
        return ligneAchat(env, await lirePaiement(env, ligne.cle));
      };
    }
    if (action === 'renvoyer') {
      if (ligne.etat !== 'Active') return echec(409, "Cette clé n'est pas active : elle ne servirait à rien.");
      if (!ligne.email) return echec(409, "Cette clé n'a pas d'adresse e-mail. Copiez-la et envoyez-la vous-même.");
      if (!envoyable(env)) return echec(503, "L'envoi d'e-mails n'est pas configuré.");
      await envoyer(env, `renvoi-${id}-${Math.floor(Date.now() / 60000)}`, ligne.email, [ligne], langue);
      return reponse(200, { message: `La clé est envoyée à ${ligne.email}.` });
    }
    const apres = await ecrire();
    return reponse(200, { ligne: apres, message: { liberer: 'Les appareils sont libérés. La clé se saisit de nouveau sur chacun.', couper: 'La clé est coupée.', retablir: 'La clé est rétablie.' }[action] });
  }

  const tour = async (env) => (env.CLES && (await env.CLES.get('session').catch(() => null))) || '0';
  const signer = async (env, fin) => hexa(await crypto.subtle.sign('HMAC', await hmac(env.ADMIN_SECRET, 'sign'), new TextEncoder().encode(`session.${fin}.${await tour(env)}`)));
  async function connecte(requete, env) {
    const m = new RegExp(`(?:^|;\\s*)${COOKIE}=(\\d{13})\\.([0-9a-f]{64})(?:;|$)`).exec(requete.headers.get('cookie') || '');
    if (!m) return false;
    const reste = Number(m[1]) - Date.now();
    return (await memeSecret(m[2], await signer(env, m[1]))) && reste > 0 && reste <= SESSION;
  }
  const biscuit = (url, valeur, duree) => `${COOKIE}=${valeur}; Path=/admin; Max-Age=${duree}; HttpOnly; SameSite=Strict${['localhost', '127.0.0.1'].includes(url.hostname) ? '' : '; Secure'}`;

  async function essayer(requete, env, url, motDePasse) {
    const essai = limiter('essai', reseau(requete), ESSAIS, ATTENTE);
    if (!essai) return connexion(429, 'Trop d’essais. Attendez 15 minutes.');
    if (!(await memeSecret(motDePasse, env.ADMIN_SECRET))) return connexion(401, essai.n >= ESSAIS ? 'Mot de passe incorrect. Attendez 15 minutes avant un nouvel essai.' : 'Mot de passe incorrect.');
    essai.oublier();
    const fin = Date.now() + SESSION;
    return new Response(null, { status: 303, headers: entetes('text/plain', { Location: '/admin/', 'Set-Cookie': biscuit(url, `${fin}.${await signer(env, fin)}`, SESSION / 1000) }) });
  }

  const STYLE = String.raw`@font-face{font-family:"Bodoni Moda";src:url(/app/polices/bodoni-moda-latin-wght-normal.woff2) format("woff2");font-weight:400 900;font-display:swap}
@font-face{font-family:"Bodoni Moda";src:url(/app/polices/bodoni-moda-latin-wght-italic.woff2) format("woff2");font-weight:400 900;font-style:italic;font-display:swap}
@font-face{font-family:"Instrument Sans";src:url(/app/polices/instrument-sans-latin-wght-normal.woff2) format("woff2");font-weight:400 700;font-display:swap}
*{box-sizing:border-box;min-width:0;margin:0;padding:0}
[hidden]{display:none!important}
:root{color-scheme:only light}
body{background:#f6f1ea;color:#171314;font:17px/1.5 "Instrument Sans","Segoe UI",system-ui,sans-serif}
header{background:#a81c38;color:#f6f1ea}
.in{width:min(1200px,100% - 32px);margin-inline:auto}
header .in{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:68px}
.logo{display:inline-flex;align-items:baseline;font:italic 700 31px/1 "Bodoni Moda",Georgia,serif;color:inherit;text-decoration:none}
.logo img{height:1.02em;width:auto;margin:0 -.17em -.2em 0}
header button{font:600 15px "Instrument Sans",system-ui,sans-serif;background:none;border:1px solid #f6f1ea80;color:inherit;border-radius:12px;padding:10px 14px;cursor:pointer}
h1,h2{font-family:"Bodoni Moda",Georgia,serif;font-weight:600;line-height:1.1}
h1{font-size:clamp(30px,4vw,44px)}
h2{font-size:27px;margin-bottom:14px}
main{padding:28px 0 64px}
.resume{margin-top:6px;font-size:18px}
.alerte{margin-top:14px;padding:12px 16px;border:2px solid #a81c38;border-radius:12px;background:#fff}
.boite{background:#fff;border:1px solid #ddd0c3;border-radius:18px;padding:22px;margin-top:24px}
.champs{display:grid;gap:14px;grid-template-columns:repeat(4,minmax(0,1fr))}
label{display:block;font-weight:600;font-size:15px}
input,select{display:block;width:100%;height:48px;margin-top:5px;padding:0 12px;font:400 17px "Instrument Sans",system-ui,sans-serif;color:inherit;background:#fff;border:1px solid #9d8f82;border-radius:12px}
.case{display:flex;align-items:center;gap:10px;margin-top:14px;font-weight:400;font-size:17px;min-height:44px}
.case input{width:22px;height:22px;margin:0;accent-color:#a81c38;flex:none}
.principal{margin-top:12px;font:600 19px "Instrument Sans",system-ui,sans-serif;background:#a81c38;color:#fff;border:0;border-radius:16px;padding:15px 30px;box-shadow:0 6px 0 #6f1025;margin-bottom:6px;cursor:pointer}
.principal:active{transform:translateY(6px);box-shadow:none}
button:disabled{opacity:.5;cursor:default}
:focus-visible{outline:3px solid #124c55;outline-offset:2px}
.message{margin-top:14px;font-weight:600}
.message.erreur{color:#a81c38}
.nouvelle{margin-top:14px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:14px;border:2px solid #124c55;border-radius:12px}
code{font:15px/1.5 ui-monospace,Consolas,monospace;overflow-wrap:anywhere;user-select:all}
.nouvelle code{flex:1 1 260px;font-size:17px;font-weight:600}
.petit{font:600 15px "Instrument Sans",system-ui,sans-serif;min-height:44px;padding:0 14px;border-radius:12px;border:1px solid #124c55;background:#fff;color:#124c55;cursor:pointer;display:inline-flex;align-items:center;text-decoration:none}
.petit.fort{background:#a81c38;border-color:#a81c38;color:#fff}
.tete{display:flex;flex-wrap:wrap;gap:12px;align-items:end;justify-content:space-between;margin-top:36px}
.tete h2{margin:0}
.tete label{width:min(360px,100%)}
ul{list-style:none;margin-top:14px}
li{background:#fff;border:1px solid #ddd0c3;border-radius:14px;padding:16px;margin-bottom:10px;display:grid;gap:8px 16px;grid-template-columns:repeat(3,minmax(0,1fr))}
.qui,.clef,.actions{grid-column:1/-1}
.qui strong{display:block;overflow-wrap:anywhere}
.qui span{display:block;font-size:15px;color:#5a5052;overflow-wrap:anywhere}
.info b{display:block;font-size:13px;font-weight:600;color:#5a5052}
.info span{font-size:16px}
.etat{display:inline-block;padding:1px 10px;border-radius:99px;border:1px solid currentColor;font-weight:600;font-size:14px!important;white-space:nowrap}
.etat.Active{color:#124c55}.etat.Coupée,.etat.Remboursée{color:#a81c38}.etat.Terminée{color:#5a5052}
.actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.actions p{width:100%;font-size:15px}
.seul{max-width:420px;margin-top:32px}
.seul .principal{width:100%}
.seul .message{margin:0 0 14px}
.statut{grid-column:1/-1}
.statut .fin{font-size:14px;white-space:nowrap;margin-left:8px}
@media (min-width:1000px){
li{grid-template-columns:minmax(0,1.3fr) minmax(0,2fr) 80px 100px 90px 140px;align-items:start}
.statut{grid-column:auto}
.statut .fin{display:block;margin:4px 0 0}
.qui,.clef{grid-column:auto}
}
@media (max-width:999px){.champs{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:700px){.champs{grid-template-columns:minmax(0,1fr)}.principal{width:100%}.boite{padding:16px}}`;

  const CLIENT = String.raw`(() => {
const $ = (s) => document.querySelector(s);
const el = (nom, classe, texte) => { const e = document.createElement(nom); if (classe) e.className = classe; if (texte !== undefined) e.textContent = texte; return e; };
let lignes = [], ventes = null, mail = false;
const jour = (t) => new Date(t).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' });
const simple = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const appel = async (chemin, corps) => {
  const rep = await fetch('/admin/' + chemin, corps ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) } : {});
  if (rep.status === 401) { location.reload(); throw new Error('Session terminée.'); }
  const d = await rep.json().catch(() => ({}));
  if (!rep.ok) throw new Error(d.erreur || 'Le service ne répond pas. Réessayez.');
  return d;
};
const dire = (cible, texte, erreur) => { cible.textContent = texte; cible.className = erreur ? 'message erreur' : 'message'; cible.hidden = !texte; };
const copier = (bouton, cle) => async () => {
  try { await navigator.clipboard.writeText(cle); bouton.textContent = 'Copiée'; } catch { bouton.textContent = 'Sélectionnez la clé'; }
  setTimeout(() => { bouton.textContent = 'Copier'; }, 2000);
};
const bouton = (texte, action, classe) => { const b = el('button', 'petit' + (classe ? ' ' + classe : ''), texte); b.type = 'button'; b.addEventListener('click', action); return b; };
const info = (titre, contenu) => { const d = el('div', 'info'); d.append(el('b', '', titre), contenu); return d; };
function resume() {
  const n = lignes.filter((x) => x.etat === 'Active').length;
  $('#resume').textContent = n + (n > 1 ? ' clés actives' : ' clé active') + (ventes === null ? '' : ', ' + ventes + (ventes > 1 ? ' ventes' : ' vente') + ' ce mois-ci') + '.';
}
function actions(x, li) {
  const zone = el('div', 'actions'), note = el('p', 'message');
  note.hidden = true;
  note.setAttribute('role', 'status');
  const faire = async (action, b) => {
    b.disabled = true;
    try {
      const d = await appel(action, { id: x.id });
      if (d.ligne) { lignes = lignes.map((y) => (y.id === x.id ? d.ligne : y)); const neuf = rang(d.ligne); li.replaceWith(neuf); resume(); dire(neuf.querySelector('.message'), d.message); }
      else { dire(note, d.message); b.disabled = false; }
    } catch (e) { dire(note, e.message, true); b.disabled = false; }
  };
  const confirmer = (texte, action, question, oui) => {
    const b = bouton(texte, () => {
      const valider = bouton(oui, () => faire(action, valider), 'fort'), non = bouton('Annuler', () => { valider.remove(); non.remove(); b.hidden = false; dire(note, ''); b.focus(); });
      b.hidden = true;
      b.after(valider, non);
      dire(note, question);
      non.focus();
    });
    return b;
  };
  const copie = bouton('Copier', () => {});
  copie.addEventListener('click', copier(copie, x.cle));
  zone.append(copie);
  if (mail && x.email && x.etat === 'Active') { const r = bouton('Renvoyer par e-mail', () => faire('renvoyer', r)); zone.append(r); }
  if (x.appareils) zone.append(confirmer('Libérer les appareils', 'liberer', 'La clé devra être saisie de nouveau sur chaque appareil.', 'Confirmer la libération'));
  if (x.etat === 'Coupée') zone.append(confirmer('Rétablir', 'retablir', 'La clé fonctionnera de nouveau.', 'Confirmer le rétablissement'));
  else if (x.etat === 'Active') zone.append(confirmer('Couper', 'couper', 'La clé cessera de fonctionner à la prochaine vérification, sous 30 jours au plus.', 'Confirmer la coupure'));
  if (x.stripe) { const a = el('a', 'petit', 'Rembourser dans Stripe'); a.href = x.stripe; a.target = '_blank'; a.rel = 'noreferrer noopener'; zone.append(a); }
  zone.append(note);
  return zone;
}
function rang(x) {
  const li = el('li'), qui = el('div', 'qui'), clef = el('div', 'clef');
  qui.append(el('strong', '', x.nom || 'Sans nom'), el('span', '', x.email));
  clef.append(el('code', '', x.cle));
  const etat = el('div', 'info statut'), pastille = el('span', 'etat ' + x.etat, x.etat);
  etat.append(el('b', '', 'État'), pastille);
  if (x.fin && x.etat === 'Active') etat.append(el('span', 'fin', 'jusqu’au ' + jour(x.fin)));
  li.append(qui, clef, info('Origine', el('span', '', x.origine)), info('Date', el('span', '', jour(x.date))), info('Appareils', el('span', '', x.appareils + ' sur 5')), etat, actions(x, li));
  return li;
}
function liste() {
  const q = simple($('#recherche').value.trim()), vues = lignes.filter((x) => simple([x.cle, x.nom, x.email, x.origine, x.etat, jour(x.date)].join(' ')).includes(q));
  $('#liste').replaceChildren(...vues.map(rang));
  dire($('#vide'), vues.length ? '' : lignes.length ? 'Aucune clé ne correspond à cette recherche.' : 'Aucune clé pour le moment.');
}
async function charger() {
  try {
    const d = await appel('donnees');
    lignes = d.lignes; ventes = d.ventes; mail = d.mail;
    $('#alertes').replaceChildren(...d.alertes.map((t) => el('p', 'alerte', t)));
    $('#creer').disabled = !d.creer;
    $('#envoi').hidden = !d.mail;
    resume(); liste();
  } catch (e) { $('#resume').textContent = e.message; }
}
$('#recherche').addEventListener('input', liste);
$('#donner').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  $('#creer').disabled = true;
  $('#nouvelle').hidden = true;
  try {
    const d = await appel('creer', { nom: f.nom.value, email: f.email.value, duree: f.duree.value, langue: f.langue.value, envoyer: f.envoyer.checked && !$('#envoi').hidden });
    lignes.unshift(d.ligne);
    $('#recherche').value = '';
    resume(); liste();
    const b = bouton('Copier', () => {});
    b.addEventListener('click', copier(b, d.ligne.cle));
    $('#nouvelle').replaceChildren(el('code', '', d.ligne.cle), b);
    $('#nouvelle').hidden = false;
    dire($('#retour'), d.message);
    f.reset();
  } catch (x) { dire($('#retour'), x.message, true); }
  $('#creer').disabled = false;
});
charger();
})();`;

  function document_(code, corps, script = '', sortie = '') {
    const jeton = hexa(crypto.getRandomValues(new Uint8Array(16)));
    return new Response(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="darkreader-lock"><meta name="robots" content="noindex, nofollow"><title>Administration · Feltro</title><link rel="icon" href="/app/marque/icone.svg" type="image/svg+xml"><style nonce="${jeton}">${STYLE}</style></head><body><header><div class="in"><a class="logo" href="/admin/" aria-label="Feltro"><img src="/app/marque/signe.svg" alt="">eltro</a>${sortie}</div></header><main><div class="in">${corps}</div></main>${script && `<script nonce="${jeton}">${script}</script>`}</body></html>`, {
      status: code, headers: entetes('text/html; charset=utf-8', { 'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${jeton}'; style-src 'nonce-${jeton}'; img-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'` }),
    });
  }
  const connexion = (code, message = '') => document_(code, `<div class="seul"><h1>Administration</h1><form class="boite" method="post" action="/admin/connexion">${message && `<p class="message erreur" role="alert">${esc(message)}</p>`}<input type="text" name="identifiant" value="feltro" autocomplete="username" hidden><label>Mot de passe<input type="password" name="motdepasse" required maxlength="200" autocomplete="current-password" autofocus></label><button class="principal">Se connecter</button></form></div>`);
  const tableau = () => document_(200, `<h1>Vos clés</h1><p class="resume" id="resume" role="status">Chargement…</p><div id="alertes"></div><section class="boite"><h2>Donner une clé</h2><form id="donner" autocomplete="off"><div class="champs"><label>Nom<input name="nom" required maxlength="80"></label><label>E-mail (facultatif)<input name="email" type="email" maxlength="150"></label><label>Durée<select name="duree"><option value="0">Sans fin</option><option value="30">30 jours</option><option value="365">1 an</option></select></label><label>Langue de l'e-mail<select name="langue"><option value="fr">Français</option><option value="en">Anglais</option></select></label></div><label class="case" id="envoi" hidden><input type="checkbox" name="envoyer">L'envoyer par e-mail</label><button class="principal" id="creer" disabled>Créer la clé</button></form><p class="message" id="retour" role="status" hidden></p><div class="nouvelle" id="nouvelle" hidden></div></section><div class="tete"><h2>Toutes les clés</h2><label>Rechercher<input id="recherche" type="search" placeholder="Nom, e-mail, clé ou état" autocomplete="off"></label></div><p class="message" id="vide" hidden></p><ul id="liste"></ul>`, CLIENT, '<form method="post" action="/admin/deconnexion"><button>Se déconnecter</button></form>');

  async function admin(requete, env, url) {
    if (!env.ADMIN_SECRET) return page(404, 'fr', 'Page introuvable', `<p><a href="/">Revenir à l'accueil</a></p>`);
    const chemin = url.pathname.slice('/admin'.length), methode = requete.method;
    try {
      if (chemin === '') return new Response(null, { status: 308, headers: entetes('text/plain', { Location: '/admin/' }) });
      if (methode === 'POST') {
        if (requete.headers.get('origin') !== url.origin) return echec(403, 'Demande refusée.');
        const brut = (await requete.text()).slice(0, 4000);
        if (chemin === '/connexion') return await essayer(requete, env, url, new URLSearchParams(brut).get('motdepasse') || '');
        if (chemin === '/deconnexion' && (await connecte(requete, env))) {
          await env.CLES?.put('session', hexa(crypto.getRandomValues(new Uint8Array(8)))).catch((x) => console.error('admin kv', x.message));
        }
        if (chemin === '/deconnexion') return new Response(null, { status: 303, headers: entetes('text/plain', { Location: '/admin/', 'Set-Cookie': biscuit(url, '', 0) }) });
        if (!(await connecte(requete, env))) return echec(401, 'Session terminée.');
        let d;
        try { d = JSON.parse(brut); } catch { return echec(400, 'Demande illisible.'); }
        if (!plat(d)) return echec(400, 'Demande illisible.');
        if (chemin === '/creer') return await creer(env, d);
        const action = chemin.slice(1);
        if (['renvoyer', 'liberer', 'couper', 'retablir'].includes(action)) return await agir(env, action, d);
        return echec(404, 'Introuvable.');
      }
      if (methode !== 'GET') return echec(405, 'Demande refusée.');
      const ouvert = await connecte(requete, env);
      if (chemin === '/') return ouvert ? tableau() : connexion(200);
      if (chemin === '/donnees') return ouvert ? reponse(200, await donnees(env)) : echec(401, 'Session terminée.');
      return echec(404, 'Introuvable.');
    } catch (e) {
      console.error('admin', chemin, e.message);
      return echec(502, 'Le service ne répond pas. Réessayez.');
    }
  }

  const RETROUVER = {
    fr: { chemin: '/cle/', titre: 'Retrouver ma clé', intro: "Pour une clé reçue en cadeau : saisissez l'adresse e-mail qui l'a reçue, la clé y est renvoyée. Après un achat, il n'y a pas de clé : cliquez sur « Se connecter » dans Feltro.", champ: 'Votre e-mail', bouton: 'Recevoir mes clés', plein: "Nous ne pouvons pas envoyer d'e-mail automatique pour le moment. Écrivez-nous et nous vous renverrons votre clé.", recu: 'Demande enregistrée.', detail: "Si une clé est liée à cette adresse, elle arrive par e-mail dans quelques minutes. Pensez à regarder dans les indésirables. Une seule demande par heure est envoyée.", faux: "Cette adresse e-mail n'est pas valable.", trop: 'Trop de demandes.', tropDetail: 'Merci de réessayer dans une heure.' },
    en: { chemin: '/en/key/', titre: 'Find my key', intro: 'For a key you were given: enter the email address that received it and we send it again. After a purchase there is no key: click “Sign in” in Feltro.', champ: 'Your email', bouton: 'Send me my keys', plein: 'We cannot send automatic emails right now. Write to us and we will send you your key.', recu: 'Request received.', detail: 'If a key is linked to this address, it will arrive by email within a few minutes. Check your spam folder too. One request per hour is sent.', faux: 'This email address is not valid.', trop: 'Too many requests.', tropDetail: 'Please try again in an hour.' },
  };

  async function clesDe(env, saisie) {
    const basse = saisie.toLowerCase(), cles = new Map();
    let incomplet = false, connus = [];
    const rater = (ou) => (e) => { incomplet = true; console.error(ou, e.message); };
    const retenir = async (p) => { if (p?.metadata?.produit === 'feltro' && p.status === 'succeeded' && typeof p.latest_charge === 'object' && p.latest_charge && !annule(p)) cles.set(p.id, { cle: await versCle(env, p.id), fin: 0 }); };
    if (env.CLES) {
      try { connus = (await env.CLES.get(await rangEmail(basse), 'json')) ?? []; } catch (e) { rater('retrouver kv')(e); }
    }
    for (const id of connus) {
      try {
        if (id.startsWith('pi_')) {
          if (env.STRIPE_SECRET_KEY) await retenir(await stripe(env, `payment_intents/${id}?expand[]=latest_charge`));
        } else {
          const f = await env.CLES.get(`k:${id}`, 'json');
          if (f && !f.coupee && !finie(f)) cles.set(id, { cle: await versCle(env, `pi_${id}`), fin: f.fin });
        }
      } catch (e) { rater('retrouver index')(e); }
    }
    if (env.STRIPE_SECRET_KEY) {
      try {
        for (const email of new Set([saisie, basse])) {
          const r = await stripe(env, `checkout/sessions?${new URLSearchParams({ 'customer_details[email]': email, limit: '100', 'expand[]': 'data.payment_intent.latest_charge' })}`);
          for (const s of r?.data ?? []) {
            if (s.metadata?.produit === 'feltro' && s.payment_status === 'paid') await retenir(s.payment_intent);
          }
        }
      } catch (e) { rater('retrouver stripe')(e); }
    }
    return { cles: [...cles.values()], incomplet };
  }

  async function retrouver(requete, env, ctx, l) {
    const t = RETROUVER[l], autre = l === 'en' ? 'fr' : 'en', formulaire = (code, message = '') => page(code, l, t.titre, `${message && `<p><strong>${message}</strong></p>`}<p>${t.intro}</p><form class="formulaire" method="post" action="${t.chemin}"><label>${t.champ}<input name="email" type="email" required maxlength="150" autocomplete="email"></label><label class="vide" aria-hidden="true">Site<input name="site" tabindex="-1" autocomplete="off"></label><button class="bouton">${t.bouton}</button></form>${courrier()}<p><a href="${RETROUVER[autre].chemin}" hreflang="${autre}" lang="${autre}">${autre === 'en' ? 'English' : 'Français'}</a></p>`);
    if (!envoyable(env) || !env.SECRET_LICENCES) return page(503, l, MOTS[l].panne, `<p>${MOTS[l].panneDetail}</p>${courrier()}`);
    if (requete.method === 'GET') return formulaire(200);
    if (Number(requete.headers.get('content-length') || 0) > 2000) return formulaire(400, t.faux);
    const f = new URLSearchParams((await requete.text()).slice(0, 2000)), recu = () => page(200, l, t.recu, `<p>${t.detail}</p>${courrier()}`);
    if (f.get('site')) return recu();
    const email = adresse(f.get('email'));
    if (!email) return formulaire(400, t.faux);
    if (!limiter('cle', reseau(requete), 5)) return page(429, l, t.trop, `<p>${t.tropDetail}</p>${courrier()}`);
    if (!(await reserver(env, 0))) return page(429, l, t.trop, `<p>${t.plein}</p>${courrier()}`);
    const adresseLimite = limiter('adresse', email.toLowerCase(), 1);
    if (!adresseLimite) return recu();
    const tache = (async () => {
      const { cles, incomplet } = await clesDe(env, email);
      if (incomplet) adresseLimite.oublier();
      if (!cles.length) return;
      if (!(await reserver(env, 1))) return adresseLimite.oublier();
      await envoyer(env, `retrouver-${(await sha(`${email.toLowerCase()}|${new Date().toISOString().slice(0, 13)}|${cles.map((c) => c.cle).sort()}`)).slice(0, 40)}`, email, cles, l);
    })().catch((e) => { adresseLimite.oublier(); console.error('retrouver', e.message); });
    if (ctx?.waitUntil) ctx.waitUntil(tache); else await tache;
    return recu();
  }

  return { admin, retrouver, ident, offerte, indexer, clesDe, rangEmail, adresse, sha };
}
