export default function comptes({ CONFIG, json, PARTAGE, poster, enHtml, hmac, hexa, memeSecret, reseau, limiter, reserver, brancher, admin, plat }) {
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
    const { cles, incomplet } = await admin.clesDe(env, email), cle = choisir(cles), reponse = { jeton: await jeton(env, h), nouveau };
    if (!cle) return rep(200, incomplet ? { ...reponse, souci: 'service' } : reponse);
    const [, corps] = await brancher(env, cle.cle, d.activation, 'activer', true).catch((e) => { console.error('compte licence', e.message); return [502, {}]; });
    if (!corps.valide) return rep(200, { ...reponse, souci: corps.raison || 'service' });
    return rep(200, { ...reponse, licence: { cle: cle.cle, activation: corps.activation, fin: corps.fin || 0 } });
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
    if (action === 'supprimer') return supprimer(env, d);
    return rep(404, { erreur: 'introuvable' });
  }

  return { api };
}
