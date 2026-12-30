import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, webcrypto } from 'node:crypto';

const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SECRET = path.join(RACINE, 'secret', 'cle-privee.json');
const VENDEUR = path.join(RACINE, 'vendeur.json');
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ALGO = { name: 'ECDSA', namedCurve: 'P-256' };

export async function preparer() {
  const vendeur = JSON.parse(fs.readFileSync(VENDEUR, 'utf8'));
  if (fs.existsSync(SECRET)) return;
  if (vendeur.clePublique) throw new Error("secret/cle-privee.json manque alors qu'une clé publique existe : remets ta sauvegarde, sinon les clés déjà données ne marcheront plus.");
  const paire = await webcrypto.subtle.generateKey(ALGO, true, ['sign', 'verify']);
  fs.mkdirSync(path.dirname(SECRET), { recursive: true });
  fs.writeFileSync(SECRET, JSON.stringify(await webcrypto.subtle.exportKey('jwk', paire.privateKey)), { flag: 'wx' });
  const { kty, crv, x, y } = await webcrypto.subtle.exportKey('jwk', paire.publicKey);
  vendeur.clePublique = { kty, crv, x, y };
  fs.writeFileSync(VENDEUR, JSON.stringify(vendeur, null, 2) + '\n');
}

export async function creer(jours) {
  const privee = await webcrypto.subtle.importKey('jwk', JSON.parse(fs.readFileSync(SECRET, 'utf8')), ALGO, false, ['sign']);
  const fin = jours ? Math.ceil(Date.now() / 86400000) + jours : 0;
  const tete = Buffer.concat([Buffer.from([1]), randomBytes(6), Buffer.from([fin >> 8, fin & 255])]);
  const signature = Buffer.from(await webcrypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, privee, tete));
  let texte = '', reste = 0, bits = 0;
  for (const o of Buffer.concat([tete, signature])) {
    reste = (reste << 8) | o;
    bits += 8;
    while (bits >= 5) { bits -= 5; texte += ALPHABET[(reste >> bits) & 31]; reste &= (1 << bits) - 1; }
  }
  if (bits) texte += ALPHABET[(reste << (5 - bits)) & 31];
  return `FELTRO-${texte}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [nombre = '1', jours = '0'] = process.argv.slice(2);
  await preparer();
  for (let i = 0; i < Number(nombre); i++) console.log(await creer(Number(jours)));
}
