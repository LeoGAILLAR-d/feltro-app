export default function administration({ CONFIG, MOTS, esc, page, courrier, stripe, lirePaiement, versCle, annule, activations, poster, enHtml, hmac, hexa, memeSecret, reseau, limiter, reserver, plat, visites, listerComptes }) {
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
  const rangerAppareils = (env, id, d) => env.CLES.put(`a:${id}`, JSON.stringify(d), { metadata: { d } });
  // Un rang par appareil et par clé, relu en une seule liste KV. Un appareil retiré est oublié au bout d'un an.
  const ecrireAppareil = (env, id, appareil, f) => env.CLES.put(`h:${id}:${appareil}`, JSON.stringify(f), { metadata: f, ...(f.fin && { expirationTtl: 365 * 86400 }) });
  const sansGener = (tache) => tache.catch((e) => console.error('historique', e.message));
  const noter = async (env, cle, appareil, quoi) => { if (env.CLES) await sansGener(ecrireAppareil(env, cle.split('-')[1], appareil, { t: Date.now(), quoi })); };
  const clore = (env, id, appareil, motif, t = 0) => sansGener((async () => ecrireAppareil(env, id, appareil, { t, ...(await env.CLES.get(`h:${id}:${appareil}`, 'json')), fin: Date.now(), motif }))());
  const remplacer = async (env, cle, appareil) => { if (env.CLES) await clore(env, cle.split('-')[1], appareil, 'remplace'); };
  async function historique(env, id = '') {
    const parCle = new Map();
    for (const k of env.CLES ? await toutes(env, id ? `h:${id}:` : 'h:') : []) {
      const [, cle, appareil] = k.name.split(':');
      if (!parCle.has(cle)) parCle.set(cle, new Map());
      parCle.get(cle).set(appareil, k.metadata ?? {});
    }
    return parCle;
  }
  function appareilsDe(d, notes = new Map()) {
    const places = activations({ metadata: d });
    return [
      ...places.map((a, i) => ({ t: Number(d[`d_${a}`]), quoi: notes.get(a)?.quoi || '', etat: i >= places.length - APPAREILS ? 'Actif' : 'Remplacé', fin: 0 })),
      ...[...notes].filter(([a]) => !places.includes(a)).map(([, f]) => ({ t: f.t || 0, quoi: f.quoi || '', etat: f.motif === 'remplace' ? 'Remplacé' : 'Libéré', fin: f.fin || 0 })),
    ].sort((a, b) => b.t - a.t);
  }
  // shortcut: deux retours reçus au même instant peuvent n'en compter qu'un, passer à la base si le total doit être exact.
  async function compterRetour(env, genre) {
    if (!env.CLES) return;
    const n = (await env.CLES.get('n:retours', 'json')) ?? { depuis: Date.now() };
    await env.CLES.put('n:retours', JSON.stringify({ ...n, [genre]: (n[genre] || 0) + 1 }));
  }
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

  const ligneAchat = async (env, p, notes) => {
    const debit = typeof p.latest_charge === 'object' && p.latest_charge ? p.latest_charge : {};
    const etat = annule({ ...p, latest_charge: debit, metadata: { ...p.metadata, coupee: '' } }) ? 'Remboursée' : p.metadata.coupee ? 'Coupée' : 'Active';
    return { id: p.id.slice(3), cle: await versCle(env, p.id), nom: p.metadata.nom || debit.billing_details?.name || '', email: p.metadata.courriel || debit.billing_details?.email || '', origine: 'Achat', date: p.created * 1000, fin: 0, coupee: Number(p.metadata.coupee) || 0, appareils: Math.min(APPAREILS, activations(p).length), liste: appareilsDe(p.metadata, notes), etat, montant: p.amount_received || 0, rendu: debit.amount_refunded ?? (debit.refunded ? p.amount_received : 0), litige: !!debit.disputed && p.metadata.litige !== 'gagne', pays: debit.billing_details?.address?.country || '', stripe: `https://dashboard.stripe.com/${/^(sk|rk)_test_/.test(env.STRIPE_SECRET_KEY) ? 'test/' : ''}payments/${p.id}` };
  };
  const ligneOfferte = async (env, id, f, d, notes) => ({ id, cle: await versCle(env, `pi_${id}`), nom: f.nom, email: f.email, origine: 'Offerte', date: f.cree, fin: f.fin, coupee: f.coupee || 0, appareils: Math.min(APPAREILS, activations({ metadata: d }).length), liste: appareilsDe(d, notes), etat: f.coupee ? 'Coupée' : finie(f) ? 'Terminée' : 'Active' });

  const manqueOffertes = (env) => (!env.SECRET_LICENCES ? "Pour donner des clés, il manque le secret SECRET_LICENCES dans Cloudflare." : !env.CLES ? "Pour donner des clés, il manque l'espace de stockage : dans Cloudflare, projet feltro, Paramètres, ajouter une liaison KV nommée CLES, puis redéposer le site." : '');

  // Pages de paiement ouvertes : le compte Stripe sert aussi à Lavis Studio, d'où le tri.
  // shortcut: les 1 000 dernières pages de paiement, ranger les totaux dans la base au-delà.
  async function caisse(env) {
    const siennes = [];
    let apres = '', complet = false;
    for (let i = 0; i < 10 && !complet; i++) {
      const r = await stripe(env, `checkout/sessions?${new URLSearchParams({ limit: '100', ...(apres && { starting_after: apres }) })}`);
      siennes.push(...r.data.filter((s) => s.metadata?.produit === 'feltro'));
      apres = r.data.at(-1)?.id;
      complet = !r.has_more;
    }
    const payees = siennes.filter((s) => s.payment_status === 'paid'), sources = {};
    for (const s of payees) { const x = s.custom_fields?.find((c) => c.key === 'source')?.dropdown?.value || 'sans'; sources[x] = (sources[x] || 0) + 1; }
    return { commences: siennes.length, payes: payees.length, sources, complet };
  }

  async function donnees(env) {
    const alertes = [], lignes = [], mois = (t) => jour(t).slice(3), stripePret = !!(env.STRIPE_SECRET_KEY && env.SECRET_LICENCES);
    const essayerDe = (ou, tache, message) => tache().catch((e) => { console.error('admin', ou, e.message); if (message) alertes.push(message); return null; });
    let ventes = null;
    const notes = (await essayerDe('historique', () => historique(env), "L'historique des appareils ne répond pas. Rechargez la page dans quelques minutes.")) ?? new Map();
    if (manqueOffertes(env)) alertes.push(manqueOffertes(env));
    if (!stripePret) alertes.push("Les achats ne sont pas affichés : Stripe n'est pas encore configuré.");
    const [, , comptes, caisses, retours, mails, vues] = await Promise.all([
      !manqueOffertes(env) && essayerDe('kv', async () => {
        const [fiches, appareils] = await Promise.all([toutes(env, 'k:'), toutes(env, 'a:')]), places = new Map(appareils.map((k) => [k.name.slice(2), k.metadata?.d]));
        lignes.push(...await Promise.all(fiches.filter((k) => k.metadata).map(async (k) => {
          const id = k.name.slice(2), d = places.has(id) ? places.get(id) ?? (await env.CLES.get(`a:${id}`, 'json')) ?? {} : {};
          return ligneOfferte(env, id, k.metadata, d, notes.get(id));
        })));
      }, 'Les clés offertes ne répondent pas. Rechargez la page dans quelques minutes.'),
      stripePret && essayerDe('stripe', async () => {
        const achats = await Promise.all((await paiements(env)).map((p) => ligneAchat(env, p, notes.get(p.id.slice(3)))));
        lignes.push(...achats);
        ventes = achats.filter((x) => x.etat !== 'Remboursée' && mois(x.date) === mois(Date.now())).length;
      }, 'Stripe ne répond pas : les achats ne sont pas affichés.'),
      env.DATABASE_URL ? essayerDe('comptes', () => listerComptes(env), 'La base des comptes ne répond pas : les comptes ne sont pas affichés.') : null,
      stripePret ? essayerDe('caisse', () => caisse(env)) : null,
      env.CLES ? essayerDe('retours', () => env.CLES.get('n:retours', 'json')) : null,
      env.CLES ? essayerDe('mails', async () => Number((await env.CLES.get(`mails:${new Date().toISOString().slice(0, 10)}`)) || 0)) : null,
      essayerDe('visites', () => visites(env), 'Cloudflare ne répond pas : les visites ne sont pas affichées.'),
    ]);
    lignes.sort((a, b) => b.date - a.date);
    return { lignes, ventes, alertes, creer: !manqueOffertes(env), mail: envoyable(env), comptes, caisse: caisses, retours, mails, visites: vues, version: CONFIG.version || '', ouvert: !!CONFIG.ouvert };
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
    const ligne = await ligneOfferte(env, id, f, {});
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
    const liberes = (places) => env.CLES && Promise.all(activations({ metadata: places }).map((a) => clore(env, id, a, 'libere', Number(places[`d_${a}`]))));
    if (/^OFFERT_[0-9a-f]{16}$/.test(id)) {
      if (manqueOffertes(env)) return echec(503, manqueOffertes(env));
      const f = await fiche(env, id);
      if (!f) return echec(404, 'Clé introuvable.');
      const relire = async () => { const g = await fiche(env, id); return ligneOfferte(env, id, g, g.appareils, (await historique(env, id)).get(id)); };
      ligne = await relire();
      langue = f.langue === 'en' ? 'en' : 'fr';
      ecrire = async () => {
        if (action === 'liberer') { await rangerAppareils(env, id, {}); await liberes(f.appareils); }
        else await ranger(env, id, { ...f, coupee: action === 'couper' ? Date.now() : 0 });
        return relire();
      };
    } else {
      const p = /^[A-Za-z0-9]{16,60}$/.test(id) && env.STRIPE_SECRET_KEY && env.SECRET_LICENCES ? await lirePaiement(env, await versCle(env, `pi_${id}`)) : null;
      if (!p) return echec(404, 'Clé introuvable.');
      const lire = async (x) => ligneAchat(env, x, (await historique(env, id)).get(id));
      ligne = await lire(p);
      if (action === 'renvoyer') {
        const s = (await stripe(env, `checkout/sessions?${new URLSearchParams({ payment_intent: p.id, limit: '1' })}`))?.data?.[0];
        ligne.email = s?.customer_details?.email || ligne.email;
        langue = s?.metadata?.langue === 'en' ? 'en' : 'fr';
      }
      ecrire = async () => {
        const corps = action === 'liberer' ? Object.fromEntries(Object.keys(p.metadata).filter((k) => /^d_[0-9a-f]{12}$/.test(k)).map((k) => [`metadata[${k}]`, ''])) : { 'metadata[coupee]': action === 'couper' ? Date.now() : '' };
        if (Object.keys(corps).length) await stripe(env, `payment_intents/${p.id}`, corps);
        if (action === 'liberer') await liberes(p.metadata);
        return lire(await lirePaiement(env, ligne.cle));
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
nav{display:flex;gap:4px;margin-top:18px;border-bottom:1px solid #ddd0c3;overflow-x:auto}
nav a{flex:none;padding:12px 14px;min-height:48px;font-weight:600;color:#5a5052;text-decoration:none;border-bottom:3px solid transparent}
nav a[aria-current]{color:#171314;border-color:#a81c38}
.tuiles{display:grid;gap:12px;grid-template-columns:repeat(6,minmax(0,1fr));margin-top:24px}
.tuile{background:#fff;border:1px solid #ddd0c3;border-radius:14px;padding:16px}
.tuile b{display:block;font-size:14px;font-weight:600;color:#5a5052}
.tuile strong{display:block;font-size:30px;line-height:1.2;font-weight:600;margin:4px 0;white-space:nowrap}
.tuile span{display:block;font-size:14px;color:#5a5052}
.periode{display:flex;gap:8px;flex-wrap:wrap;margin-top:28px}
.periode [aria-pressed=true]{background:#124c55;color:#fff}
.cartes{display:grid;gap:12px;grid-template-columns:repeat(3,minmax(0,1fr));margin-top:12px}
.carte{background:#fff;border:1px solid #ddd0c3;border-radius:14px;padding:18px}
.carte h3{font-size:17px;font-weight:600;line-height:1.3}
.carte .sous{font-size:14px;color:#5a5052}
.graphe{position:relative;height:150px;margin:26px 0 24px;border-bottom:1px solid #9d8f82}
.graphe .haut,.graphe .bout{position:absolute;font-size:13px;color:#5a5052;white-space:nowrap}
.graphe .haut{top:-20px;left:0}
.graphe .regle{position:absolute;inset:0 0 auto;border-top:1px solid #ece4da}
.graphe .bout{top:calc(100% + 3px)}
.graphe .bout.droite{right:0}
.colonnes{position:absolute;inset:0;display:flex}
.colonne{flex:1;display:flex;align-items:flex-end;justify-content:center;padding:0 1px}
.colonne i{display:block;width:100%;max-width:24px;background:#a81c38;border-radius:4px 4px 0 0}
.colonne:hover{background:#f6f1ea}
.bulle{position:absolute;bottom:calc(100% + 2px);background:#171314;color:#f6f1ea;font-size:14px;padding:3px 10px;border-radius:8px;white-space:nowrap;pointer-events:none;z-index:1}
details{font-size:15px}
summary{cursor:pointer;color:#124c55;font-weight:600;min-height:44px;display:flex;align-items:center}
summary::before{content:"+";width:1em}
details[open]>summary::before{content:"\2212"}
.barre{margin-top:12px;font-size:15px}
.barre div{display:flex;justify-content:space-between;gap:10px}
.barre i{display:block;height:8px;min-width:4px;margin-top:4px;background:#a81c38;border-radius:0 4px 4px 0}
.fait{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #ece4da;font-size:15px}
.fait b{font-weight:600;text-align:right}
.note{margin-top:10px;font-size:14px;color:#5a5052}
.journal{grid-column:1/-1}
.defile{overflow:auto;max-height:260px}
table{width:100%;border-collapse:collapse;font-size:15px}
.grand{background:#fff;border:1px solid #ddd0c3;border-radius:14px;margin-top:14px;padding:4px 18px}
.grand[hidden]{display:none}
th{text-align:left;font-size:13px;color:#5a5052}
th,td{padding:10px 12px 10px 0;border-bottom:1px solid #ece4da;vertical-align:top;overflow-wrap:anywhere}
tr:last-child td{border-bottom:0}
@media (max-width:1100px){.tuiles{grid-template-columns:repeat(3,minmax(0,1fr))}.cartes{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:700px){
.tuiles{grid-template-columns:repeat(2,minmax(0,1fr))}
.tuile{padding:12px}
.tuile strong{font-size:25px}
.cartes{grid-template-columns:minmax(0,1fr)}
nav{justify-content:space-between;gap:0}
nav a{padding:12px 6px;font-size:15px}
li{column-gap:8px;padding:14px}
.empile thead{display:none}
.empile tr{display:block;padding:10px 0;border-bottom:1px solid #ece4da}
.empile tr:last-child{border:0}
.empile td{display:flex;justify-content:space-between;gap:16px;padding:3px 0;border:0;text-align:right}
.empile td::before{content:attr(data-titre);color:#5a5052;text-align:left;flex:none}
}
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
let lignes = [], ventes = null, mail = false, tout = {}, periode = '30';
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
  $('#resume').textContent = n + (n > 1 ? ' licences actives' : ' licence active') + (ventes === null ? '' : ', ' + ventes + (ventes > 1 ? ' ventes' : ' vente') + ' ce mois-ci') + '.';
  apercu(); journal(); clients();
}
const euros = (c) => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: c % 100 ? 2 : 0 });
const somme = (l, f) => l.reduce((t, x) => t + f(x), 0);
const pluriel = (n, mot) => n.toLocaleString('fr-FR') + ' ' + mot + (n > 1 ? 's' : '');
const cleJour = (t) => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
const compter = (l) => { const m = new Map(); for (const x of l) m.set(x, (m.get(x) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
const heure = (t) => (t ? new Date(t).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'short', timeStyle: 'short' }) : 'Date inconnue');
const DECRIT = 'Appareil non précisé';
function carte(titre, sous, ...contenu) { const c = el('section', 'carte'); c.append(el('h3', '', titre), ...(sous ? [el('p', 'sous', sous)] : []), ...contenu); return c; }
function tuile(titre, valeur, detail) { const t = el('div', 'tuile'); t.append(el('b', '', titre), el('strong', '', valeur), el('span', '', detail)); return t; }
function table(titres, rangs, classe) {
  const t = el('table', classe || ''), h = el('thead'), b = el('tbody'), r = el('tr');
  r.append(...titres.map((x) => { const c = el('th', '', x); c.scope = 'col'; return c; }));
  h.append(r);
  b.append(...rangs.map((rang) => { const l = el('tr'); l.append(...rang.map((x, i) => { const c = el('td', '', typeof x === 'object' ? undefined : String(x)); c.dataset.titre = titres[i]; if (typeof x === 'object') c.append(x); return c; })); return l; }));
  t.append(h, b);
  return t;
}
// Les jours ou les mois de la période choisie, du plus ancien au plus récent.
function cases() {
  const [a, m, j] = cleJour(Date.now()).split('-').map(Number);
  if (periode === 'an') return Array.from({ length: 12 }, (_, i) => { const d = new Date(Date.UTC(a, m - 12 + i, 1)); return { cle: d.toISOString().slice(0, 7), nom: d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' }) }; });
  return Array.from({ length: Number(periode) }, (_, i) => { const d = new Date(Date.UTC(a, m - 1, j - Number(periode) + 1 + i)); return { cle: d.toISOString().slice(0, 10), nom: d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' }) }; });
}
function graphe(titre, dates, mot, vide) {
  const l = cases().map((c) => ({ ...c, n: 0 })), par = new Map(l.map((c) => [c.cle, c]));
  for (const t of dates) { const c = par.get(cleJour(t).slice(0, periode === 'an' ? 7 : 10)); if (c) c.n++; }
  const total = somme(l, (c) => c.n), max = Math.max(...l.map((c) => c.n));
  if (!total) return carte(titre, '', el('p', 'note', vide + ' sur cette période.'));
  const g = el('div', 'graphe'), cols = el('div', 'colonnes'), bulle = el('div', 'bulle');
  g.setAttribute('role', 'img');
  g.setAttribute('aria-label', titre + ' : ' + pluriel(total, mot) + ' sur la période, ' + max + ' au plus en une fois.');
  bulle.hidden = true;
  l.forEach((c, i) => {
    const col = el('div', 'colonne'), barre = el('i');
    barre.style.height = (c.n / max) * 100 + '%';
    col.append(barre);
    const montrer = () => { bulle.textContent = c.nom + ' : ' + c.n; bulle.hidden = false; const cote = i < l.length / 2; bulle.style.left = cote ? (i / l.length) * 100 + '%' : 'auto'; bulle.style.right = cote ? 'auto' : ((l.length - 1 - i) / l.length) * 100 + '%'; };
    col.addEventListener('pointerenter', montrer);
    col.addEventListener('pointerleave', () => { bulle.hidden = true; });
    cols.append(col);
  });
  g.append(el('div', 'regle'), el('span', 'haut', String(max)), cols, el('span', 'bout', l[0].nom), el('span', 'bout droite', l.at(-1).nom), bulle);
  const d = el('details'), z = el('div', 'defile');
  z.append(table([periode === 'an' ? 'Mois' : 'Jour', 'Nombre'], l.filter((c) => c.n).reverse().map((c) => [c.nom, c.n])));
  d.append(el('summary', '', 'Voir les chiffres'), z);
  return carte(titre, pluriel(total, mot) + ' sur la période', g, d);
}
function barres(titre, sous, paires, vide) {
  if (!paires.length) return carte(titre, '', el('p', 'note', vide));
  const max = Math.max(...paires.map((p) => p[1]));
  return carte(titre, sous, ...paires.slice(0, 8).map(([nom, n]) => { const b = el('div', 'barre'), h = el('div'), i = el('i'); h.append(el('span', '', nom), el('b', '', n.toLocaleString('fr-FR'))); i.style.width = (n / max) * 100 + '%'; b.append(h, i); return b; }));
}
const faits = (titre, sous, paires, note) => carte(titre, sous, ...paires.map(([a, b]) => { const d = el('div', 'fait'); d.append(el('span', '', a), el('b', '', String(b))); return d; }), ...(note ? [el('p', 'note', note)] : []));
const appareils = () => lignes.flatMap((x) => x.liste.map((a) => ({ ...a, x })));
function apercu() {
  const achats = lignes.filter((x) => x.origine === 'Achat'), offertes = lignes.filter((x) => x.origine === 'Offerte'), actives = (l) => l.filter((x) => x.etat === 'Active');
  const recents = (l, f) => l.filter((x) => f(x) > Date.now() - 30 * 86400000).length, vus = appareils(), enService = vus.filter((a) => a.etat === 'Actif' && a.x.etat === 'Active');
  const encaisse = somme(achats, (x) => x.montant), rendu = somme(achats, (x) => x.rendu), sans = ventes === null, c = tout.comptes, k = tout.caisse, v = tout.visites, rt = tout.retours;
  const mois = (n) => '+' + n + ' en 30 jours', absent = 'Indisponible';
  $('#tuiles').replaceChildren(
    tuile('Encaissé', sans ? '–' : euros(encaisse - rendu), sans ? absent : 'remboursements déduits'),
    tuile('Ventes', sans ? '–' : String(achats.length), sans ? absent : mois(recents(achats, (x) => x.date))),
    tuile('Comptes', c ? c.total.toLocaleString('fr-FR') : '–', c ? mois(recents(c.liste, (x) => x.cree)) : absent),
    tuile('Licences achetées', sans ? '–' : String(actives(achats).length), sans ? absent : 'actives'),
    tuile('Clés offertes', String(actives(offertes).length), 'actives sur ' + offertes.length),
    tuile('Appareils', String(enService.length), 'actifs, ' + mois(recents(vus, (a) => a.t))));
  document.querySelectorAll('.periode button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.p === periode));
  $('#graphes').replaceChildren(
    sans ? carte('Ventes', '', el('p', 'note', 'Stripe ne répond pas ou n’est pas configuré.')) : graphe('Ventes', achats.map((x) => x.date), 'vente', 'Aucune vente'),
    c ? graphe('Nouveaux comptes', c.liste.map((x) => x.cree), 'compte', 'Aucun nouveau compte') : carte('Nouveaux comptes', '', el('p', 'note', 'La base des comptes ne répond pas.')),
    graphe('Appareils activés', vus.map((a) => a.t).filter(Boolean), 'activation', 'Aucune activation'));
  const pays = (x) => { try { return new Intl.DisplayNames('fr', { type: 'region' }).of(x); } catch { return x; } };
  const SOURCES = { relation: 'Une relation', google: 'Google', video: 'Une vidéo', forum: 'Un forum', autre: 'Autre', sans: 'Sans réponse' };
  const connus = enService.map((a) => a.quoi).filter(Boolean), inconnus = enService.length - connus.length;
  const cartes = [
    sans ? null : faits('Paiements', 'Depuis l’ouverture', [
      ...(k ? [['Pages de paiement ouvertes', k.commences + (k.complet ? '' : ' ou plus')], ['Payées', k.payes + (k.commences ? ' (' + Math.round((k.payes / k.commences) * 100) + ' %)' : '')]] : []),
      ['Encaissé, avant remboursements', euros(encaisse)], ['Remboursé', euros(rendu)], ['Litiges en cours', achats.filter((x) => x.litige).length]], 'Les frais de Stripe ne sont pas déduits.'),
    barres('Appareils en service', connus.length ? 'Système et navigateur' : '', compter(connus), 'Aucun appareil décrit pour le moment. Le type est noté à chaque nouvelle activation, depuis le 30/12/2026.'),
    sans ? null : barres('Pays des acheteurs', 'Selon Stripe', compter(achats.map((x) => (x.pays ? pays(x.pays) : 'Non précisé'))), 'Aucune vente pour le moment.'),
    k ? barres('Comment ils ont connu Feltro', 'Réponse facultative au paiement', Object.entries(k.sources).map(([a, n]) => [SOURCES[a] || a, n]).sort((a, b) => b[1] - a[1]), 'Aucune vente pour le moment.') : null,
    faits('Clés offertes', '', [['Actives', actives(offertes).length], ['Jamais utilisées', actives(offertes).filter((x) => !x.liste.length).length], ['Terminées', offertes.filter((x) => x.etat === 'Terminée').length], ['Coupées', offertes.filter((x) => x.etat === 'Coupée').length]]),
    rt ? faits('Retours reçus', 'Depuis le ' + jour(rt.depuis), [['Problèmes', rt.probleme || 0], ['Idées', rt.idee || 0], ['Autres', rt.autre || 0]], 'Les messages arrivent par e-mail.') : carte('Retours reçus', '', el('p', 'note', 'Aucun depuis le début du comptage, le 30/12/2026. Les messages d’avant sont dans votre boîte e-mail.')),
    v ? faits('Visites du site', '7 derniers jours, robots compris', [['Visites', somme(v.jours, (x) => x.visites).toLocaleString('fr-FR')], ['Pages vues', somme(v.jours, (x) => x.pages).toLocaleString('fr-FR')], ['Ouvertures de l’application', v.appli.toLocaleString('fr-FR')]], v.canaux ? 'Venus de : ' + v.canaux + '.' : '') : carte('Visites du site', '', el('p', 'note', 'Pas encore reliées : il manque le jeton de lecture de Cloudflare.')),
    faits('Service', '', [['E-mails envoyés aujourd’hui', tout.mails === null || tout.mails === undefined ? absent : tout.mails + ' sur 80'], ['Vente', tout.ouvert ? 'Ouverte' : 'Fermée'], ['Version en ligne', tout.version || absent]], 'Les confirmations d’achat ne sont pas comptées dans les e-mails.'),
  ];
  if (connus.length && inconnus) cartes[1].append(el('p', 'note', pluriel(inconnus, 'appareil') + ' sans type : activation antérieure au 30/12/2026.'));
  $('#details').replaceChildren(...cartes.filter(Boolean));
}
const etiquette = (e) => el('span', 'etat ' + ({ Actif: 'Active', Active: 'Active', Coupée: 'Coupée', Remboursée: 'Remboursée' }[e] || 'Terminée'), e);
const etatAppareil = (a, x) => (a.etat === 'Actif' && x.etat !== 'Active' ? 'Clé ' + x.etat.toLowerCase() : a.etat);
function remplir(zone, vide, champ, tous, texte, titres, rang, aucun) {
  const q = simple($(champ).value.trim()), vues = tous.filter((x) => simple(texte(x)).includes(q));
  $(zone).hidden = !vues.length;
  $(zone).replaceChildren(table(titres, vues.slice(0, 300).map(rang), 'empile'));
  dire($(vide), vues.length > 300 ? 'Les 300 plus récents sont affichés. Précisez la recherche pour voir les autres.' : vues.length ? '' : tous.length ? 'Aucun résultat pour cette recherche.' : aucun);
}
function journal() {
  remplir('#journal', '#vide-journal', '#recherche-journal', appareils().sort((a, b) => b.t - a.t), (a) => [a.x.nom, a.x.email, a.x.cle, a.x.origine, a.quoi || DECRIT, etatAppareil(a, a.x), heure(a.t)].join(' '),
    ['Activé le', 'Personne', 'Appareil', 'Clé', 'État'], (a) => [heure(a.t), a.x.nom || a.x.email || 'Sans nom', a.quoi || DECRIT, a.x.origine + ' …' + a.x.cle.slice(-6), etiquette(etatAppareil(a, a.x))], 'Aucune clé n’a encore été utilisée.');
}
function clients() {
  const c = tout.comptes, par = new Map();
  for (const x of lignes) if (x.etat === 'Active' && x.email && !(par.get(x.email.toLowerCase()) === 'Achetée')) par.set(x.email.toLowerCase(), x.origine === 'Achat' ? 'Achetée' : 'Offerte');
  const licence = (x) => par.get(x.email) || 'Gratuit';
  remplir('#clients', '#vide-clients', '#recherche-clients', c ? c.liste : [], (x) => [x.email, licence(x), jour(x.cree)].join(' '),
    ['E-mail', 'Créé le', 'Dernière sauvegarde', 'Licence'], (x) => [x.email, jour(x.cree), x.vu ? heure(x.vu) : 'Aucune', licence(x)], c ? 'Aucun compte pour le moment.' : 'La base des comptes ne répond pas.');
}
function histoire(x) {
  const d = el('details', 'journal'), faits = [
    ...x.liste.flatMap((a) => [{ t: a.t, quoi: 'Activée', ou: a.quoi || DECRIT, etat: etatAppareil(a, x) }, ...(a.fin ? [{ t: a.fin, quoi: a.etat === 'Libéré' ? 'Appareil libéré' : 'Appareil remplacé', ou: a.quoi || DECRIT }] : [])]),
    { t: x.date, quoi: x.origine === 'Achat' ? 'Achetée' : 'Créée', ou: '' },
    ...(x.coupee ? [{ t: x.coupee, quoi: 'Coupée', ou: '' }] : []), ...(x.fin && x.fin <= Date.now() ? [{ t: x.fin, quoi: 'Terminée', ou: '' }] : []),
  ].sort((a, b) => b.t - a.t);
  d.append(el('summary', '', 'Appareils et historique (' + x.liste.length + ')'), table(['Date', 'Événement', 'Appareil', 'État'], faits.map((e) => [heure(e.t), e.quoi, e.ou || '–', e.etat ? etiquette(e.etat) : '–']), 'empile'));
  return d;
}
function onglet() {
  const nom = ['apercu', 'cles', 'historique', 'comptes'].find((n) => location.hash === '#' + n) || 'apercu';
  document.querySelectorAll('[data-onglet]').forEach((s) => { s.hidden = s.dataset.onglet !== nom; });
  document.querySelectorAll('nav a').forEach((a) => (a.hash === '#' + nom ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  scrollTo(0, 0);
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
  li.append(qui, clef, info('Origine', el('span', '', x.origine)), info('Date', el('span', '', jour(x.date))), info('Appareils', el('span', '', x.appareils + ' sur 5')), etat, histoire(x), actions(x, li));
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
    tout = d; lignes = d.lignes; ventes = d.ventes; mail = d.mail;
    $('#alertes').replaceChildren(...d.alertes.map((t) => el('p', 'alerte', t)));
    $('#creer').disabled = !d.creer;
    $('#envoi').hidden = !d.mail;
    resume(); liste();
  } catch (e) { $('#resume').textContent = e.message; }
}
$('#recherche').addEventListener('input', liste);
$('#recherche-journal').addEventListener('input', journal);
$('#recherche-clients').addEventListener('input', clients);
document.querySelectorAll('.periode button').forEach((b) => b.addEventListener('click', () => { periode = b.dataset.p; apercu(); }));
addEventListener('hashchange', onglet);
onglet();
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
  const tableau = () => document_(200, `<h1>Tableau de bord</h1><p class="resume" id="resume" role="status">Chargement…</p><div id="alertes"></div><nav aria-label="Rubriques"><a href="#apercu">Statistiques</a><a href="#cles">Clés</a><a href="#historique">Historique</a><a href="#comptes">Comptes</a></nav><div data-onglet="apercu"><div class="tuiles" id="tuiles"></div><div class="periode" role="group" aria-label="Période">${[['7', '7 jours'], ['30', '30 jours'], ['an', '12 mois']].map(([p, t]) => `<button class="petit" type="button" data-p="${p}">${t}</button>`).join('')}</div><div class="cartes" id="graphes"></div><div class="cartes" id="details"></div></div><div data-onglet="cles" hidden><section class="boite"><h2>Donner une clé</h2><form id="donner" autocomplete="off"><div class="champs"><label>Nom<input name="nom" required maxlength="80"></label><label>E-mail (facultatif)<input name="email" type="email" maxlength="150"></label><label>Durée<select name="duree"><option value="0">Sans fin</option><option value="30">30 jours</option><option value="365">1 an</option></select></label><label>Langue de l'e-mail<select name="langue"><option value="fr">Français</option><option value="en">Anglais</option></select></label></div><label class="case" id="envoi" hidden><input type="checkbox" name="envoyer">L'envoyer par e-mail</label><button class="principal" id="creer" disabled>Créer la clé</button></form><p class="message" id="retour" role="status" hidden></p><div class="nouvelle" id="nouvelle" hidden></div></section><div class="tete"><h2>Clés et licences</h2><label>Rechercher<input id="recherche" type="search" placeholder="Nom, e-mail, clé ou état" autocomplete="off"></label></div><p class="message" id="vide" hidden></p><ul id="liste"></ul></div><div data-onglet="historique" hidden><div class="tete"><h2>Où les clés ont servi</h2><label>Rechercher<input id="recherche-journal" type="search" placeholder="Nom, appareil ou état" autocomplete="off"></label></div><p class="message" id="vide-journal" hidden></p><div class="grand" id="journal" hidden></div></div><div data-onglet="comptes" hidden><div class="tete"><h2>Comptes</h2><label>Rechercher<input id="recherche-clients" type="search" placeholder="E-mail ou licence" autocomplete="off"></label></div><p class="message" id="vide-clients" hidden></p><div class="grand" id="clients" hidden></div></div>`, CLIENT, '<form method="post" action="/admin/deconnexion"><button>Se déconnecter</button></form>');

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

  return { admin, retrouver, noter, remplacer, compterRetour, ident, offerte, indexer, clesDe, rangEmail, adresse, sha };
}
