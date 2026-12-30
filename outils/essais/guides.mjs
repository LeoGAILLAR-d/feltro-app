// Les guides répondent sans superlatif, et un lien qui promet l'Ode à la joie l'ouvre vraiment.
import assert from 'node:assert';
import { GUIDES } from '../../site/guides.mjs';

const lien = Object.assign((k) => k, { connu: (k) => k });
for (const g of GUIDES) for (const l of ['fr', 'en']) {
  if (!g[l]) continue;
  const corps = g[l].corps('', lien), tout = [g[l].titre, g[l].description, g[l].resume, g[l].chapeau, corps].join(' ').replaceAll('’', "'"), ou = `${g.cle} ${l}`;
  assert(!/Feltro[^.]{0,30}(meilleur choix|outil idéal|outil tout trouvé|best choice|ideal tool|obvious tool)/i.test(tout), `superlatif : ${ou}`);
  assert(!/<a href="app\/">(essayer l.Ode|try Ode)/.test(corps), `l'Ode à la joie ne s'ouvre pas : ${ou}`);
  assert(g[l].titre.length <= 65 && g[l].description.length <= 165, `titre ou description trop long : ${ou}`);
}
console.log(`Guides : ${GUIDES.length} relus, rien à signaler.`);
