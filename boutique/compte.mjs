export default function comptes({ CONFIG, json, PARTAGE, poster, enHtml, hmac, hexa, memeSecret, reseau, limiter, reserver, brancher, decrire, admin, plat }) {
  const MINUTES = 10, ESSAIS = 5, AN = 365 * 86400000, MOIS = 30 * 86400000, POIDS = 300000;
  // Refusés par jsonb : caractère nul et demi-caractères.
  const INTERDIT = /\\u(0000|d[89a-f])/i;
  const TEXTES = {
    fr: { sujet: (c) => `Votre code Feltro : ${c}`, lignes: (c) => ['Votre code de connexion Feltro :', c, `Il est valable ${MINUTES} minutes. Si vous n'êtes pas à l'origine de cette demande, ignorez ce message.`] },
    en: { sujet: (c) => `Your Feltro code: ${c}`, lignes: (c) => ['Your Feltro sign-in code:', c, `It is valid for ${MINUTES} minutes. If you did not request it, please ignore this email.`] },
  };
  const rep = (code, corps) => json(code, corps, PARTAGE);
  const prive = (h) => h.slice(2);
  // Requête Neon en HTTP, comme le pilote @neondatabase/serverless : un Worker n'a pas besoin de connexion permanente.
  async function sql(env, query, ...params) {
    const rep = await fetch(`https://${new URL(env.DATABASE_URL).hostname.replace(/^[^.]+\./, 'api.')}/sql`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Neon-Connection-String': env.DATABASE_URL }, body: JSON.stringify({ query, params: params.map(String) }) });
    if (!rep.ok) throw new Error(`base ${rep.status}`);
    return (await rep.json()).rows;
  }
  const sceau = async (env, texte) => hexa(await crypto.subtle.sign('HMAC', await hmac(env.SECRET_LICENCES, 'sign'), new TextEncoder().encode(`compte|${texte}`)));

  async function jeton(env, h) {
    const t = Date.now().toString(36);
    return `${prive(h)}.${t}.${(await sceau(env, `${h}|${t}`)).slice(0, 32)}`;
  }
  async function lireJeton(env, brut) {
    const m = /^([0-9a-f]{64})\.([0-9a-z]{6,12})\.([0-9a-f]{32})$/.exec(String(brut ?? ''));
    if (!m) return null;
    const h = `e:${m[1]}`, t = parseInt(m[2], 36);
    if (!(await memeSecret((await sceau(env, `${h}|${m[2]}`)).slice(0, 32), m[3]))) return null;
    if (Date.now() - t > AN || t > Date.now() + 60000) return null;
    const [compte] = await sql(env, 'select cree from feltro.comptes where id = $1', prive(h));
    return compte && t >= Number(compte.cree) ? h : null;
  }
  const choisir = (cles) => cles.find((c) => !c.fin) ?? [...cles].sort((a, b) => b.fin - a.fin)[0];

  // shortcut: les inscriptions partagent le plafond de 80 e-mails par jour (PLAFOND, 100 chez Resend, ventes non comptées), le relever avec une offre Resend payante, et ajouter Turnstile en cas d'abus.
  async function demanderCode(env, d, requete) {
    const email = admin.adresse(d.email), l = d.langue === 'en' ? 'en' : 'fr';
    if (!email) return rep(400, { erreur: 'email' });
    const h = await admin.rangEmail(email);
    if (!limiter('compte', reseau(requete), 10)) return rep(429, { erreur: 'trop' });
    const parAdresse = limiter('compte-adresse', h, 3);
    if (!parAdresse) return rep(429, { erreur: 'trop' });
    try {
      if (!(await reserver(env, 1, 15))) { parAdresse.rendre(); return rep(503, { erreur: 'plein' }); }
      const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0'), sceauCode = await sceau(env, `code|${h}|${code}`);
      await sql(env, 'delete from feltro.codes where fin < $1', Date.now());
      await sql(env, 'insert into feltro.codes (id, sceau, fin) values ($1, $2, $3) on conflict (id) do update set sceau = excluded.sceau, fin = excluded.fin, essais = 0', prive(h), sceauCode, Date.now() + MINUTES * 60000);
      const t = TEXTES[l], lignes = t.lignes(code);
      await poster(env, `code-${crypto.randomUUID()}`, { to: email, subject: t.sujet(code), text: lignes.join('\n\n'), html: enHtml(lignes, 1) });
    } catch (e) { parAdresse.rendre(); throw e; }
    return rep(200, { ok: true });
  }

  async function entrer(env, d, requete) {
    const email = admin.adresse(d.email), code = String(d.code ?? '').replace(/\s/g, '');
    if (!email || !/^\d{6}$/.test(code)) return rep(400, { erreur: 'code' });
    if (!limiter('compte-entrer', reseau(requete), 20)) return rep(429, { erreur: 'trop' });
    const h = await admin.rangEmail(email), id = prive(h);
    const [essai] = await sql(env, 'update feltro.codes set essais = essais + 1 where id = $1 and fin > $2 and essais < $3 returning sceau, essais', id, Date.now(), ESSAIS);
    if (!essai) return rep(403, { erreur: 'expire' });
    if (!(await memeSecret(essai.sceau, await sceau(env, `code|${h}|${code}`)))) return rep(403, { erreur: Number(essai.essais) >= ESSAIS ? 'expire' : 'faux' });
    if (!(await sql(env, 'delete from feltro.codes where id = $1 and sceau = $2 returning id', id, essai.sceau)).length) return rep(403, { erreur: 'expire' });
    const nouveau = (await sql(env, 'insert into feltro.comptes (id, email, cree) values ($1, $2, $3) on conflict (id) do nothing returning id', id, email.toLowerCase(), Date.now())).length > 0;
    return rep(200, { jeton: await jeton(env, h), nouveau, ...(await sienne(env, email, d.activation, 'activer', decrire(requete))) });
  }

  async function sienne(env, email, activation, action, quoi) {
    const { cles, incomplet } = await admin.clesDe(env, email), cle = choisir(cles);
    if (!cle) return incomplet ? { souci: 'service' } : {};
    const [, corps] = await brancher(env, cle.cle, activation, action, quoi, true).catch((e) => { console.error('compte licence', e.message); return [502, {}]; });
    return corps.valide ? { licence: { cle: cle.cle, activation: corps.activation, fin: corps.fin || 0 } } : { souci: corps.raison || 'service' };
  }
  const courrielDe = async (env, h) => (await sql(env, 'select email from feltro.comptes where id = $1', prive(h)))[0]?.email;

  // Sans licence ni souci : le compte n'en a pas, ou plus (remboursement).
  async function licence(env, d, requete) {
    const h = await lireJeton(env, d.jeton);
    if (!h) return rep(401, { erreur: 'session' });
    return rep(200, await sienne(env, await courrielDe(env, h), d.activation, 'reprendre', decrire(requete)));
  }

  // Billet d'achat : 30 minutes, sert seulement à payer pour ce compte.
  const scellerBillet = async (env, h, t) => (await sceau(env, `achat|${h}|${t}`)).slice(0, 32);
  async function acheter(env, d) {
    const h = await lireJeton(env, d.jeton);
    if (!h) return rep(401, { erreur: 'session' });
    const { cles, incomplet } = await admin.clesDe(env, await courrielDe(env, h));
    if (cles.some((c) => !c.fin)) return rep(409, { erreur: 'deja' });
    if (incomplet) return rep(502, { erreur: 'service' });
    const t = Date.now().toString(36);
    return rep(200, { url: `${CONFIG.site}/api/acheter?l=${d.langue === 'en' ? 'en' : 'fr'}&t=${prive(h)}.${t}.${await scellerBillet(env, h, t)}` });
  }
  async function lireBillet(env, brut) {
    const m = /^([0-9a-f]{64})\.([0-9a-z]{6,12})\.([0-9a-f]{32})$/.exec(String(brut ?? ''));
    if (!m || !(await memeSecret(await scellerBillet(env, `e:${m[1]}`, m[2]), m[3]))) return null;
    const age = Date.now() - parseInt(m[2], 36);
    if (age > 30 * 60000 || age < -60000) return null;
    const email = await courrielDe(env, `e:${m[1]}`);
    return email ? { email, h: `e:${m[1]}` } : null;
  }
  // Rend la page de paiement précédente du compte. Rangée 15 jours avec les codes, le temps qu'un paiement lent aboutisse.
  async function noterAchat(env, h, id) {
    const cle = `achat:${prive(h)}`, fin = Date.now() + 15 * 86400000;
    await sql(env, "insert into feltro.codes (id, sceau, fin) values ($1, '', $2) on conflict (id) do nothing", cle, fin);
    return (await sql(env, 'with avant as (select id, sceau from feltro.codes where id = $1 for update) update feltro.codes c set sceau = $2, fin = $3 from avant where c.id = avant.id returning avant.sceau', cle, id, fin))[0]?.sceau;
  }

  async function progres(env, d) {
    const h = await lireJeton(env, d.jeton);
    if (!h) return rep(401, { erreur: 'session' });
    if (d.progres !== undefined) {
      const texte = JSON.stringify(d.progres);
      if (!d.progres || typeof d.progres !== 'object' || Array.isArray(d.progres) || texte.length > POIDS || INTERDIT.test(texte)) return rep(400, { erreur: 'progres' });
      // « base » : version relue avant la fusion. Si un autre appareil a écrit depuis, l'appli relit et fusionne de nouveau.
      const base = Number.isSafeInteger(d.base) ? d.base : -1;
      const [ecrit] = await sql(env, 'update feltro.comptes set progres = $2::jsonb, maj = greatest(maj + 1, $3) where id = $1 and ($4::bigint < 0 or maj = $4::bigint) returning maj', prive(h), texte, Date.now(), base);
      return ecrit ? rep(200, { maj: Number(ecrit.maj) }) : rep(409, { erreur: 'conflit' });
    }
    const [compte] = await sql(env, 'select maj, progres from feltro.comptes where id = $1', prive(h));
    // Session prolongée tant que l'appli sert : sinon un client perdrait sa licence sans prévenir au bout d'un an.
    const age = Date.now() - parseInt(d.jeton.split('.')[1], 36);
    return rep(200, { maj: Number(compte?.maj ?? 0), progres: compte?.progres ?? null, ...(age > MOIS && { jeton: await jeton(env, h) }) });
  }

  async function supprimer(env, d) {
    const h = await lireJeton(env, d.jeton);
    if (!h) return rep(401, { erreur: 'session' });
    await sql(env, 'delete from feltro.codes where id = $1', prive(h));
    await sql(env, 'delete from feltro.comptes where id = $1', prive(h));
    return rep(200, { ok: true });
  }

  async function api(action, requete, env) {
    if (!env.SECRET_LICENCES || !env.DATABASE_URL || !env.RESEND_API_KEY || !CONFIG.expediteur) return rep(503, { erreur: 'non configuré' });
    if (Number(requete.headers.get('content-length') || 0) > POIDS + 2000) return rep(400, { erreur: 'illisible' });
    const d = JSON.parse((await requete.text()).slice(0, POIDS + 2000));
    if (!plat(d, 'progres')) return rep(400, { erreur: 'illisible' });
    if (action === 'code') return demanderCode(env, d, requete);
    if (action === 'entrer') return entrer(env, d, requete);
    if (action === 'progres') return progres(env, d);
    if (action === 'licence') return licence(env, d, requete);
    if (action === 'acheter') return acheter(env, d);
    if (action === 'supprimer') return supprimer(env, d);
    return rep(404, { erreur: 'introuvable' });
  }

  // Pour l'administration : jamais la progression.
  // shortcut: les 2 000 comptes les plus récents, compter par jour dans la base au-delà.
  async function lister(env) {
    const l = await sql(env, 'select email, cree, maj, count(*) over() as total from feltro.comptes order by cree desc limit 2000');
    return { total: Number(l[0]?.total ?? 0), liste: l.map((c) => ({ email: c.email, cree: Number(c.cree), vu: Number(c.maj) })) };
  }

  return { api, lireBillet, noterAchat, lister };
}
