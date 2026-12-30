# Feltro

**Apprenez vos morceaux au piano, dans le navigateur.** Feltro ouvre une partition, écoute ce que vous jouez au piano numérique ou au micro, montre les notes et aide à corriger les erreurs.

**[Essayer Feltro](https://feltro.fr)** (gratuit, sans compte ni installation) · [English summary](#english-summary)

![Bibliothèque de Feltro](site/images/bibliotheque-fr-1100.webp)

> Ce code est public pour être lu, pas pour être réutilisé. Voir la [licence](#licence).

## Ce que fait l'application

- **Ouvrir ses partitions** : MusicXML, MIDI, ou PDF exporté par un logiciel de partition. Elles restent sur l'appareil.
- **Apprendre** : le morceau est découpé en passages, travaillés une main puis les deux. Les passages qui se répètent sont reconnus.
- **Jouer** : la partition attend le pianiste, ou avance au tempo choisi avec métronome et accompagnement.
- **Suivre** : si l'on saute une ligne ou reprend une mesure, Feltro retrouve l'endroit.
- **Mesurer** : score, étoiles, notes manquées ou décalées, journal de travail.
- **33 morceaux** fournis, des premiers pas à Chopin, en français et en anglais.
- **Hors ligne** après la première visite.

![Les notes à venir et les touches à jouer](site/images/accueil/fr/tuiles.webp)

## Technique

| Partie | Choix |
|---|---|
| Application | JavaScript natif (modules ES), sans framework, environ 9 300 lignes |
| Gravure des partitions | [Verovio](https://www.verovio.org) |
| Piano et son | Web MIDI, Web Audio |
| Données locales | IndexedDB, service worker pour le hors-ligne |
| Site | pages générées par un script Node, sans générateur externe |
| Serveur | Cloudflare Pages Functions et KV, PostgreSQL (Neon) appelé en HTTP |
| Paiement et courrier | Stripe, Resend |

### Les parties les plus intéressantes à lire

- [`oreille.js`](public/js/oreille.js) : reconnaître au micro les notes jouées, avec une transformée de Fourier écrite pour l'occasion.
- [`suivi.js`](public/js/suivi.js) : associer chaque note jouée à la partition par le chemin le moins coûteux, malgré les fausses notes et les oublis.
- [`moteur.js`](public/js/moteur.js) : le cœur du jeu, qui attend, accompagne et juge le rythme.
- [`pdf-xml.js`](public/js/pdf-xml.js) : reconstruire une partition à partir des symboles d'un PDF.
- [`reprises.js`](public/js/reprises.js) : repérer les mesures identiques pour ne pas les faire apprendre deux fois.
- [`compte.mjs`](boutique/compte.mjs) : connexion par code reçu par e-mail, sans mot de passe, avec limites d'essais.
- [`licence.js`](public/js/licence.js) : vérifier une clé signée (ECDSA P-256) sans connexion.

## Lancer en local

Il faut Node 22 ou plus.

```bash
npm install
node serveur.js
```

L'application s'ouvre sur http://localhost:5188.

| Commande | Rôle |
|---|---|
| `npm test` | tous les tests |
| `npm run construire` | fabrique le site complet dans `dist/site` |
| `node outils/boutique-essai.mjs 5420` | site d'essai complet, avec faux paiement et faux courrier |

Aucun compte ni mot de passe n'est nécessaire : la boutique d'essai simule Stripe, l'envoi des e-mails et la base de données.

## Tests

`npm test` contrôle les textes traduits, les morceaux du catalogue, les exemples des guides, le parcours d'apprentissage, la sauvegarde, puis le serveur : 174 vérifications sur le paiement, les licences, les comptes et l'administration. La base de test est un vrai PostgreSQL en mémoire (PGlite).

## Organisation

| Dossier | Contenu |
|---|---|
| `public/` | l'application |
| `site/` | les pages du site : accueil, morceaux, guides |
| `boutique/` | le serveur : paiement, licences, comptes, avis, retours |
| `outils/` | catalogue de morceaux, contrôles, site d'essai |
| `construire.js` | assemble le site et l'application |
| `serveur.js` | serveur local de l'application |

Ce dépôt est une copie de présentation : les clés, les outils de mise en ligne et les documents de travail n'y sont pas.

## Licence

Tous droits réservés. Vous pouvez lire ce code, et le lancer chez vous pour évaluer mon travail. Le réutiliser, le publier ou le mettre en ligne demande mon accord écrit. Le texte complet est dans [LICENSE](LICENSE).

Les bibliothèques, polices, sons et partitions d'autres auteurs gardent leur licence : [LICENCES-TIERCES.txt](public/LICENCES-TIERCES.txt).

## Contact

contact@feltro.fr

## English summary

Feltro is a web app for learning piano pieces. It opens a score (MusicXML, MIDI or software-made PDF), listens through MIDI or the microphone, follows the player and scores the performance. It is written in plain JavaScript, with a Cloudflare, PostgreSQL and Stripe backend. The code is published for viewing only, so recruiters can evaluate it: all rights reserved, see [LICENSE](LICENSE). Try it at [feltro.fr/en](https://feltro.fr/en/).
