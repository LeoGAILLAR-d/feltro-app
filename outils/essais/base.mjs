import fs from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

// Vraie base PostgreSQL, en mémoire ou gardée dans un dossier, derrière la même adresse HTTP que Neon.
export const URL_BASE = 'postgresql://essai:essai@ep-essai.eu-central-1.aws.neon.tech/lavis';
export async function baseEssai(dossier) {
  const pg = await PGlite.create(dossier || undefined);
  await pg.exec(fs.readFileSync(new URL('../../boutique/base.sql', import.meta.url), 'utf8'));
  return { pg, repondre: async (o) => { const { query, params } = JSON.parse(o.body); return Response.json({ rows: (await pg.query(query, params)).rows }); } };
}
