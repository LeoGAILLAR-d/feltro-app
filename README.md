# Feltro

**Apprenez vos morceaux au piano.** Feltro ouvre une partition (MusicXML, MIDI ou PDF issu d'un logiciel de partition), écoute ce que vous jouez au piano numérique ou au micro, et vous fait travailler le morceau jusqu'au récital.

Site : [feltro.fr](https://feltro.fr), en français et en anglais.

## Ce que fait Feltro
- **Apprendre** : le morceau est découpé en passages, une main puis les deux.
- **Jouer** : la partition s'adapte (tempo, tonalité, une main ou les deux), puis un score en pourcentage et des étoiles.
- **Bibliothèque** de morceaux du domaine public, plus vos propres partitions, qui restent sur votre appareil.
- **Sans installation** : l'application fonctionne dans le navigateur, y compris hors ligne après la première visite.

## Lancer en local
Il faut Node 22 ou plus.

```bash
npm install
node serveur.js
```

L'application s'ouvre sur http://localhost:5188.

| Commande | Rôle |
|---|---|
| `npm test` | textes traduits, morceaux jouables, paiement, comptes |
| `npm run construire` | fabrique le site complet dans `dist/site` |
| `node outils/boutique-essai.mjs 5420` | site d'essai avec faux paiement et faux courrier |

## Organisation
- `public/` : l'application (JavaScript sans framework)
- `site/` : les pages du site
- `boutique/` : le serveur (Cloudflare Pages) pour les licences, les comptes et les retours
- `outils/` : construction, contrôles et essais

## Droits
Feltro n'est pas un logiciel libre : tous droits réservés. Les bibliothèques et polices utilisées gardent leur licence, voir [LICENCES-TIERCES.txt](public/LICENCES-TIERCES.txt).
