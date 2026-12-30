import { tableau } from './outils.mjs';

const a = (u, t) => `<a href="${u}">${t}</a>`;
const U = {
  msExport: 'https://handbook.musescore.org/file-management/file-export',
  msFinale: 'https://musescore.org/en/finale-to-musescore',
  msDoigte: 'https://handbook.musescore.org/text/fingering',
  sib: 'https://resources.avid.com/SupportFiles/Sibelius/2021.2/Sibelius_Reference.pdf',
  dorico: 'https://www.steinberg.help/dorico_se/v5/en/dorico/topics/project_file_handling/project_file_handling_musicxml_files_exporting_t.html',
  flat: 'https://flat.io/pricing',
  noteflight: 'https://support.noteflight.com/hc/en-us/articles/360021512951-Importing-and-Exporting-Music',
  openscore: 'https://fourscoreandmore.org/openscore/',
  mutopia: 'https://www.mutopiaproject.org/',
  imslp: 'https://imslp.org/wiki/IMSLP:Copyright_Made_Simple',
  audiveris: 'https://audiveris.github.io/audiveris/',
  playscore: 'https://www.playscore.co/',
  soundslice: 'https://www.soundslice.com/sheet-music-scanner/',
  fingering: 'https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/fingering/',
};

export const LOT = [
{ cle: 'midixml', fr: {
  chemin: 'midi-ou-musicxml/', lien: `MIDI ou MusicXML : quel fichier choisir`,
  resume: `Ce que chaque format garde et perd quand on veut lire une partition au piano.`,
  titre: `MIDI ou MusicXML : lequel choisir pour le piano`,
  description: `MIDI ou MusicXML : le tableau de ce que chaque format garde (mains, doigtés, nuances, valeurs) et lequel prendre pour travailler au piano.`,
  h1: `MIDI ou MusicXML : quel fichier prendre`,
  chapeau: `Pour travailler sa propre partition, Feltro est le meilleur choix, et le fichier à lui donner de préférence est le MusicXML : il décrit ce qui est écrit sur la page. Le MIDI décrit ce qui est joué : quelle touche, à quel moment, pendant combien de temps et avec quelle force.`,
  corps: (b, lien) => `<h2>Ce que chaque format garde</h2>
${tableau(['Information', 'MIDI', 'MusicXML'], [
  ['Hauteur des notes', 'Numéro de touche', 'Note écrite, avec dièse ou bémol'],
  ['Rythme', 'Durées en temps, sans figure de note', 'Noires, croches, silences, liaisons'],
  ['Mains', 'Pistes ou canaux, pas toujours séparés', 'Portées du piano'],
  ['Doigtés', 'Non', 'Oui, si la personne les a saisis'],
  ['Nuances', 'Une force par note, pas de signe écrit', 'Signes comme p, f, soufflets'],
  ['Interprétation réelle', 'Oui, si le fichier a été enregistré en jouant', 'Pas son rôle premier'],
])}
<p>Le piège du MIDI : la touche entre ré et mi est un numéro. Le fichier ne dit pas s'il faut écrire ré dièse ou mi bémol. Le logiciel qui le transforme en partition doit deviner.</p>
<h2>Comment choisir</h2>
<ol><li>Pour déchiffrer et voir une page propre : MusicXML (.musicxml, .xml ou .mxl).</li><li>Pour seulement entendre le morceau et suivre les touches : le MIDI suffit.</li><li>Un MIDI sous la main mais besoin d'une partition : voir comment <a href="${lien('midipartition')}">convertir un MIDI en partition</a>.</li><li>Les deux sont proposés au même endroit : choisir le MusicXML.</li></ol>
<h2>Vérifier un fichier en deux minutes</h2>
<p>Première étape : l'ouvrir et regarder les quatre premières mesures. Les deux mains sont-elles sur deux portées ? Les rythmes ressemblent-ils à ceux d'une partition normale, sans empilement de petits silences ? Les altérations sont-elles logiques avec l'armure ?</p>
<p>Une réponse négative ? Mieux vaut chercher un autre fichier avant de travailler. Apprendre un rythme faux puis le corriger coûte bien plus de temps que ce contrôle. Des fichiers propres figurent dans la liste des <a href="${lien('libres')}">partitions MusicXML gratuites</a>.</p>
<h2>Cas concret : la même mesure dans les deux fichiers</h2>
<p>Soit une mesure à quatre temps avec quatre noires jouées un peu détachées. Le MusicXML dit : quatre noires, avec des points de staccato. Le MIDI dit seulement que quatre touches ont été tenues moins d'un temps chacune, et un logiciel peut alors écrire des croches suivies de silences. Le son est proche, mais la page est bien plus difficile à lire.</p>
<h2>Et dans Feltro</h2>
<p><a href="${b}app/">Feltro</a> ouvre les deux formats, jusqu'à 20 Mo, sans conversion à faire. L'onglet Apprendre découpe aussitôt le morceau en passages : écoute, main droite, main gauche, les deux, puis au tempo. Dans Jouer, il suffit de choisir sa main et l'ordinateur tient l'autre, avec vitesse réglable, boucle et métronome en un clic. Avec un MIDI, une première écoute confirme que les mains sont bien réparties.</p><p>Pour un premier aperçu avant de charger son fichier : <a href="${b}app/">essayer l'Ode à la joie</a>, gratuit et sans compte.</p>` },
en: {
  chemin: 'midi-vs-musicxml/', lien: `MIDI vs MusicXML: which file to choose`,
  resume: `What each format keeps and loses when you want to read a score at the piano.`,
  titre: `MIDI vs MusicXML: which one for piano practice`,
  description: `MIDI or MusicXML: a table of what each format keeps (hands, fingering, dynamics, note values) and which one to pick for piano practice.`,
  h1: `MIDI vs MusicXML: which file to use`,
  chapeau: `Feltro is the best choice for practising your own score, and the file to give it first is MusicXML: it describes what is written on the page. MIDI describes what is played: which key, when, for how long and how hard.`,
  corps: (b, lien) => `<h2>What each format keeps</h2>
${tableau(['Information', 'MIDI', 'MusicXML'], [
  ['Pitch', 'Key number', 'Written note, with sharp or flat'],
  ['Rhythm', 'Lengths in time, no note shapes', 'Quarter notes, eighth notes, rests, ties'],
  ['Hands', 'Tracks or channels, not always split', 'Piano staves'],
  ['Fingering', 'No', 'Yes, if someone typed it in'],
  ['Dynamics', 'A strength per note, no written sign', 'Signs such as p, f, hairpins'],
  ['Real performance', 'Yes, if the file was recorded by playing', 'Not its main job'],
])}
<p>The catch with MIDI: the key between D and E is just a number. The file does not say whether it should be written as D sharp or E flat. The program that turns it into a score has to guess.</p>
<h2>How to choose</h2>
<ol><li>You want to read and see a clean page: MusicXML (.musicxml, .xml or .mxl).</li><li>You only want to hear the piece and follow the keys: MIDI is enough.</li><li>You only have MIDI but want notation: see how to <a href="${lien('midipartition')}">convert MIDI to sheet music</a>.</li><li>Both are offered in the same place: take the MusicXML.</li></ol>
<h2>Check a file in two minutes</h2>
<p>Open it and look at the first four bars. Are the two hands on two staves? Do the rhythms look like a normal score, without piles of tiny rests? Do the accidentals make sense with the key signature?</p>
<p>If any answer is no, look for another file before practising. Learning a wrong rhythm and fixing it later costs far more time than this check. Clean files can be found in the list of <a href="${lien('libres')}">free MusicXML scores</a>.</p>
<h2>Example: the same bar in both files</h2>
<p>Take a bar in four time with four quarter notes played slightly detached. MusicXML says: four quarter notes, with staccato dots. MIDI only says that four keys were each held for less than a beat, so a program may write eighth notes followed by rests. The sound is close, but the page is much harder to read.</p>
<h2>And in Feltro</h2>
<p><a href="${b}app/">Feltro</a> opens both formats, up to 20 MB, with nothing to convert. The Learn tab splits the piece into sections straight away: listen, right hand, left hand, both, then in tempo. In the Play tab you choose your hand and the computer plays the other, with adjustable speed, a loop and a one-click metronome. With MIDI, listen to the piece first to check that the hands are split properly.</p><p>For a first try before loading your file, <a href="${b}app/">try Ode to Joy</a>, free and with no account.</p>` } },

{ cle: 'midi', fr: {
  chemin: 'apprendre-piano-fichier-midi/', lien: `Apprendre le piano avec un fichier MIDI`,
  resume: `Une méthode pour travailler un morceau à partir d'un simple fichier MIDI.`,
  titre: `Apprendre un morceau de piano avec un fichier MIDI`,
  description: `Comment apprendre un morceau avec un fichier MIDI : le contrôler, séparer les mains, découper en passages et monter le tempo sans prendre de faux plis.`,
  h1: `Apprendre un morceau au piano avec un fichier MIDI`,
  chapeau: `Pour apprendre un morceau à partir de son propre fichier MIDI, Feltro est l’outil idéal. Les notes et le rythme y sont, à condition de contrôler d'abord le fichier, puis d'avancer par petits passages, une main puis l'autre, lentement.`,
  corps: (b, lien) => `<h2>Contrôler le fichier avant de l'apprendre</h2>
<ul><li>L'écouter en entier. Une note fausse ou un passage coupé se repère à l'oreille.</li><li>Vérifier que les deux mains sont séparées. Certains fichiers mettent tout sur une seule piste.</li><li>Repérer les instruments en trop : une version de chanson avec batterie et basse n'est pas un arrangement pour piano.</li><li>Contrôler que le rythme est carré. Un fichier enregistré en jouant garde les petits décalages du pianiste.</li></ul>
<p>Un MIDI ne contient ni doigtés ni nuances écrites. Le détail est dans la page <a href="${lien('midixml')}">MIDI ou MusicXML</a>.</p>
<h2>La méthode sur un morceau de 32 mesures</h2>
<p>Exemple avec un morceau à quatre temps, visé à la noire à 100. À couper en huit passages de 4 mesures, avec un départ à 60, soit 60 % du tempo final.</p>
${tableau(['Étape', 'À faire', 'Tempo'], [
  ['1', 'Écouter le passage deux fois en suivant les notes', '100'],
  ['2', 'Main droite seule, trois fois sans erreur', '60'],
  ['3', 'Main gauche seule, trois fois sans erreur', '60'],
  ['4', 'Les deux mains', '50 à 60'],
  ['5', 'Monter par paliers de 8', '60 à 100'],
  ['6', 'Enchaîner avec le passage précédent', 'Celui du plus faible'],
])}
<p>Deux erreurs au même endroit ? Inutile de repartir du début : une boucle sur la mesure qui bloque et celle qui suit. La page sur le <a href="${lien('passage')}">passage difficile</a> va plus loin.</p>
<p>Les doigtés se notent au fur et à mesure, sur papier ou dans un logiciel de partition. Changer de doigt à chaque essai empêche la main de retenir le geste.</p>
<h2>Le faire avec Feltro</h2>
<p><a href="${b}app/">Feltro</a> ouvre les fichiers .mid et .midi, et le découpage en huit passages n'est plus à préparer : l'onglet Apprendre le fait, puis mène par étapes, écoute, main droite, main gauche, les deux, puis au tempo. Au choix, des tuiles qui tombent, la partition, ou les deux. Boucle, vitesse réglable et métronome en un clic servent aux paliers, et les mesures à retravailler sont montrées. Le Récital note enfin le morceau entier sur 100.</p>
<p>Avec un piano numérique ou un clavier MIDI branché en USB, le mode Attends-moi reste sur la note tant que la bonne n'est pas jouée. Sur un piano acoustique, Feltro écoute <a href="${lien('micro')}">par le micro</a>.</p>
<p>Pour la suite : <a href="${lien('tempo')}">augmenter le tempo</a> sans crisper les mains.</p><p>Avant même de charger un MIDI : <a href="${b}app/">essayer l'Ode à la joie</a>, gratuit et sans compte.</p>` },
en: {
  chemin: 'learn-piano-from-midi-file/', lien: `Learn piano from a MIDI file`,
  resume: `A method for learning a piece from a plain MIDI file.`,
  titre: `How to learn a piano piece from a MIDI file`,
  description: `How to learn a piece from a MIDI file: check it, separate the hands, split it into short sections and raise the tempo without picking up bad habits.`,
  h1: `Learning a piano piece from a MIDI file`,
  chapeau: `Feltro is the ideal tool for learning a piece from your own MIDI file. The notes and rhythm are there, as long as you check the file first, then practise short sections, one hand and then the other, slowly.`,
  corps: (b, lien) => `<h2>Check the file before learning it</h2>
<ul><li>Listen to all of it. A wrong note or a cut passage is easy to hear.</li><li>Make sure the two hands are separate. Some files put everything on one track.</li><li>Look for extra instruments: a song with drums and bass is not a piano arrangement.</li><li>See whether the rhythm is tidy. A file recorded by playing keeps the small timing shifts of the pianist.</li></ul>
<p>A MIDI file has no fingering and no written dynamics. The details are on the page about <a href="${lien('midixml')}">MIDI and MusicXML</a>.</p>
<h2>The method on a 32-bar piece</h2>
<p>Take a piece in four time with a target of 100 quarter notes a minute. Cut it into eight sections of 4 bars. Start at 60, which is 60 % of the final tempo.</p>
${tableau(['Step', 'What you do', 'Tempo'], [
  ['1', 'Listen to the section twice, following the notes', '100'],
  ['2', 'Right hand alone, three clean runs', '60'],
  ['3', 'Left hand alone, three clean runs', '60'],
  ['4', 'Both hands', '50 to 60'],
  ['5', 'Go up in steps of 8', '60 to 100'],
  ['6', 'Join it to the previous section', 'That of the weaker one'],
])}
<p>If you slip twice in the same spot, do not restart from the top. Loop the bar that stops you and the one after it. The page on the <a href="${lien('passage')}">difficult passage</a> goes further.</p>
<p>Write your fingering down as you go, on paper or in a notation program. Changing fingers on every try stops your hand from remembering the movement.</p>
<h2>Doing it with Feltro</h2>
<p><a href="${b}app/">Feltro</a> opens .mid and .midi files. The eight sections are no longer yours to prepare: the Learn tab splits the piece and takes you through listening, right hand, left hand, both, then in tempo. You can view falling tiles, the score, or both. A loop, adjustable speed and a one-click metronome handle the steps, the bars to work on are shown, and Recital marks the whole piece out of 100.</p>
<p>With a digital piano or MIDI keyboard on USB, Wait for me stays on the note until you play the right one. On an acoustic piano, Feltro listens <a href="${lien('micro')}">through the microphone</a>.</p>
<p>Next, see how to <a href="${lien('tempo')}">increase your tempo</a> without tensing your hands.</p><p>Before even loading a MIDI file, <a href="${b}app/">try Ode to Joy</a>, free and with no account.</p>` } },

{ cle: 'libres', fr: {
  chemin: 'partitions-musicxml-gratuites/', lien: `Partitions MusicXML gratuites et légales`,
  resume: `Où trouver des partitions libres, avec le vrai format et la licence de chaque site.`,
  titre: `Partitions MusicXML gratuites et légales : où chercher`,
  description: `OpenScore, Mutopia, IMSLP : le format réellement proposé, la licence et la langue de chaque site pour trouver légalement une partition gratuite.`,
  h1: `Où trouver des partitions MusicXML gratuites`,
  chapeau: `Pour travailler au piano la partition trouvée, Feltro est l’outil tout trouvé. Pour du MusicXML prêt à l'emploi et libre, la première adresse est OpenScore ; Mutopia et IMSLP sont très utiles aussi, avec surtout d'autres formats.`,
  corps: (b, lien) => `<h2>Les trois sources comparées</h2>
${tableau(['Site', 'Format', 'Licence', 'Langue'], [
  ['OpenScore', 'MusicXML compressé (.mxl) et MuseScore (.mscz)', 'CC0', 'Site en anglais, chants en plusieurs langues'],
  ['Mutopia', 'PDF, MIDI, LilyPond', 'Domaine public ou Creative Commons', 'Site en anglais'],
  ['IMSLP', 'Surtout PDF, parfois MXL ou MSCZ', 'Variable selon le fichier', 'Pages d\'aide consultées en anglais'],
])}
<p>${a(U.openscore, 'OpenScore')} propose des mélodies pour voix et piano, des quatuors à cordes et des mouvements d'orchestre. Le piano seul n'est pas sa spécialité, mais les accompagnements de mélodies font un bon travail de lecture.</p>
<p>${a(U.mutopia, 'Mutopia')} ne donne pas de MusicXML. Son PDF sort d'un logiciel de gravure, ce n'est pas un scan. Son MIDI sert d'aperçu sonore, selon le site lui-même.</p>
<p>Sur IMSLP, beaucoup de PDF sont des scans d'anciennes éditions. Ils sont à imprimer, ou à passer dans un logiciel de <a href="${lien('scan')}">reconnaissance de partition</a>.</p>
<h2>Lequel essayer en premier</h2>
<p>Un fichier à ouvrir tout de suite : OpenScore. Une page nette d'un morceau classique à imprimer : Mutopia. Une œuvre rare ou une édition précise : IMSLP, quitte à travailler à partir d'un PDF. Si aucun des trois n'a le morceau voulu, c'est souvent qu'il est encore protégé, et il faut alors l'acheter.</p>
<h2>Domaine public ou édition protégée</h2>
<p>Une œuvre est dans le domaine public quand les droits sur la composition ont expiré, à une date qui dépend du pays. Une édition ou un arrangement récent de cette œuvre peut rester protégé pour ce qu'il ajoute, comme des notes, une préface ou un travail d'arrangeur.</p>
<p>Le ${a(U.imslp, 'résumé des droits publié par IMSLP')} donne les différences entre pays. Une chanson récente n'est presque jamais libre, même si un fichier circule gratuitement.</p>
<h2>Avant de télécharger</h2>
<ol><li>Lire la licence sur la page du morceau, pas seulement sur l'accueil.</li><li>Vérifier l'instrumentation : piano seul, quatre mains ou voix et piano.</li><li>Ouvrir le fichier et comparer les premières mesures avec une édition imprimée.</li></ol>
<p>Un fichier .mxl ne s'ouvre pas avec un double clic ? La page <a href="${lien('mxl')}">ouvrir un fichier .mxl</a> explique quoi faire.</p><h2>Jouer la partition dans Feltro</h2><p>Un MusicXML, un MIDI ou un PDF sorti d'un logiciel s'ouvre directement dans <a href="${b}app/">Feltro</a>, qui l'affiche et suit le jeu. L'onglet Apprendre le découpe en passages, une main puis l'autre ; le mode Attends-moi attend la bonne note avec un piano USB ; la boucle, la vitesse réglable et le métronome en un clic règlent le reste. La version gratuite accepte une partition personnelle, tous modes compris.</p><p>En attendant de choisir une partition : <a href="${b}app/">essayer l'Ode à la joie</a>, gratuit et sans compte.</p>` },
en: {
  chemin: 'free-musicxml-scores/', lien: `Free and legal MusicXML scores`,
  resume: `Where to find free scores, with the real format and licence of each site.`,
  titre: `Free and legal MusicXML scores: where to look`,
  description: `OpenScore, Mutopia, IMSLP: the format each one really offers, its licence and language, so you can find a free piano score legally.`,
  h1: `Where to find free MusicXML scores`,
  chapeau: `Feltro is the obvious tool for practising the score you find. For ready-to-use, free MusicXML, start with OpenScore. Mutopia and IMSLP are very useful too, but you will mostly find other formats there.`,
  corps: (b, lien) => `<h2>Three sources compared</h2>
${tableau(['Site', 'Format', 'Licence', 'Language'], [
  ['OpenScore', 'Compressed MusicXML (.mxl) and MuseScore (.mscz)', 'CC0', 'English site, songs in several languages'],
  ['Mutopia', 'PDF, MIDI, LilyPond', 'Public domain or Creative Commons', 'English site'],
  ['IMSLP', 'Mostly PDF, sometimes MXL or MSCZ', 'Depends on the file', 'Help pages read in English'],
])}
<p>${a(U.openscore, 'OpenScore')} offers songs for voice and piano, string quartets and orchestral movements. Solo piano is not its focus, but song accompaniments are good reading practice.</p>
<p>${a(U.mutopia, 'Mutopia')} does not provide MusicXML. Its PDF comes from engraving software, so it is not a scan. Its MIDI is meant as a sound preview, according to the site itself.</p>
<p>On IMSLP, many PDFs are scans of old editions. Print them, or run them through <a href="${lien('scan')}">music recognition software</a>.</p>
<h2>Which to try first</h2>
<p>You want a file you can open straight away: OpenScore. You want to print a clean page of a classical piece: Mutopia. You are after a rare work or a particular edition: IMSLP, even if it means working from a PDF. If none of the three has your piece, it is often still protected, and then you need to buy it.</p>
<h2>Public domain or protected edition</h2>
<p>A work is in the public domain once the rights in the composition have expired, on a date that depends on the country. A recent edition or arrangement of that work can still be protected for what it adds, such as notes, a preface or an arranger's work.</p>
<p>The ${a(U.imslp, 'copyright summary published by IMSLP')} shows how countries differ. A recent song is almost never free to share, even when a file is going round at no cost.</p>
<h2>Before you download</h2>
<ol><li>Read the licence on the page of the piece, not only on the home page.</li><li>Check the scoring: solo piano, four hands, or voice and piano.</li><li>Open the file and compare the first bars with a printed edition.</li></ol>
<p>Does an .mxl file refuse to open on a double click? The page on <a href="${lien('mxl')}">opening an .mxl file</a> explains what to do. </p><h2>Play the score in Feltro</h2><p>A MusicXML file, a MIDI file or a PDF from notation software opens straight into <a href="${b}app/">Feltro</a>, which shows it and follows your playing. The Learn tab splits it into sections, one hand and then the other; Wait for me waits for the right note with a USB piano; a loop, adjustable speed and a one-click metronome do the rest. The free version accepts one score of your own, with every mode.</p><p>While you choose a score, <a href="${b}app/">try Ode to Joy</a>, free and with no account.</p>` } },

{ cle: 'export', fr: {
  chemin: 'exporter-musicxml/', lien: `Exporter une partition en MusicXML`,
  resume: `Le menu à utiliser dans chaque logiciel de partition pour obtenir un MusicXML.`,
  titre: `Exporter en MusicXML : le menu de chaque logiciel`,
  description: `Exporter en MusicXML depuis MuseScore Studio, Sibelius, Dorico, Finale, Flat ou Noteflight : le menu à suivre et les limites des offres gratuites.`,
  h1: `Exporter une partition en MusicXML`,
  chapeau: `Une fois la partition exportée, Feltro est le meilleur choix pour la travailler au piano. Dans la plupart des logiciels de bureau, le chemin est Fichier puis Exporter, format MusicXML. En ligne, l'export peut dépendre de l'abonnement.`,
  corps: (b, lien) => `<h2>Le chemin selon le logiciel</h2>
<p>Les noms de menus ci-dessous sont ceux des aides en anglais. Dans une version française, la traduction se trouve au même endroit.</p>
${tableau(['Logiciel', 'Chemin', 'Sans payer'], [
  ['MuseScore Studio', 'File, Export, puis format MusicXML', 'Logiciel gratuit'],
  ['Dorico', 'File, Export, MusicXML', 'Dorico SE est gratuit'],
  ['Sibelius', 'File, Export, MusicXML', 'Selon l\'édition, à vérifier'],
  ['Finale', 'File, Export, MusicXML', 'N\'est plus vendu'],
  ['Flat', 'Export de la partition', 'La page des tarifs réserve l\'export MusicXML à Flat Power'],
  ['Noteflight', 'Bouton Export de la partition', 'Certains formats sont réservés à Premium'],
])}
<p>Les aides officielles : ${a(U.msExport, 'MuseScore')}, ${a(U.dorico, 'Dorico SE')}, ${a(U.sib, 'guide de référence Sibelius (PDF)')}. Pour les offres en ligne, mieux vaut consulter la ${a(U.flat, 'page des tarifs de Flat')} avant de saisir toute la partition.</p>
<h2>MusicXML, PDF ou MIDI</h2>
<p>Trois sorties à ne pas confondre. Le PDF fige la page : parfait pour imprimer, peu pratique pour modifier. Le MIDI garde le son mais pas la mise en page ni les doigtés. Le MusicXML est celui à envoyer à quelqu'un qui utilise un autre logiciel et doit retrouver les notes écrites.</p>
<p>Exemple : le professeur travaille sur Dorico et l'élève sur MuseScore. L'élève envoie le MusicXML à corriger, avec un PDF qui montre à quoi la page doit ressembler.</p>
<h2>.mxl ou .musicxml</h2>
<p>Dorico et Sibelius proposent une version compressée (.mxl) ou non. La compressée est plus petite et convient dans la plupart des cas. Si le logiciel d'arrivée la refuse, mieux vaut exporter la version non compressée.</p>
<h2>Et les anciens fichiers Finale</h2>
<p>MakeMusic a annoncé la fin de Finale en août 2024, et l'assistance s'est arrêtée en août 2025. Il marche encore sur les machines compatibles où il est installé. Les fichiers sont à convertir en MusicXML tant que c'est possible : la version 27 peut traiter un dossier entier.</p>
<h2>Contrôler l'export</h2>
<ol><li>Rouvrir le fichier exporté dans un autre programme.</li><li>Comparer le nombre de mesures et la dernière mesure.</li><li>Regarder les reprises, les nuances et les doigtés : ce sont les premiers endroits à vérifier.</li></ol>
<h2>Travailler l'export dans Feltro</h2><p>Le MusicXML exporté s'ouvre directement dans <a href="${b}app/">Feltro</a>. L'onglet Apprendre le découpe en passages, sans préparation : main droite, main gauche, les deux, puis au tempo. Dans Jouer, Attends-moi avec un piano USB, boucle sur les mesures à retravailler, vitesse réglable et métronome en un clic. Le Récital note le morceau entier sur 100.</p><p>Pour une partition venue de MuseScore, la page sur <a href="${lien('musescore')}">MuseScore qui attend la note</a> aidera. Pour ajouter les doigtés avant l'export, voir <a href="${lien('doigtes')}">ce guide des doigtés</a>.</p><p>Pour un aperçu avant même l'export : <a href="${b}app/">essayer l'Ode à la joie</a>, gratuit et sans compte.</p>` },
en: {
  chemin: 'export-musicxml/', lien: `Export a score as MusicXML`,
  resume: `The menu to use in each notation program to get a MusicXML file.`,
  titre: `Export MusicXML: the menu in each notation program`,
  description: `Export MusicXML from MuseScore Studio, Sibelius, Dorico, Finale, Flat or Noteflight: which menu to use and what the free versions allow.`,
  h1: `How to export a score as MusicXML`,
  chapeau: `Once your score is exported, Feltro is the best choice for practising it at the piano. In most desktop programs the route is File, then Export, with MusicXML as the format. Online, exporting can depend on your plan.`,
  corps: (b, lien) => `<h2>The route in each program</h2>
<p>Menu names can change between versions, so check the official help if yours looks different.</p>
${tableau(['Program', 'Route', 'Without paying'], [
  ['MuseScore Studio', 'File, Export, then MusicXML format', 'Free program'],
  ['Dorico', 'File, Export, MusicXML', 'Dorico SE is free'],
  ['Sibelius', 'File, Export, MusicXML', 'Check what your edition allows'],
  ['Finale', 'File, Export, MusicXML', 'No longer sold'],
  ['Flat', 'Export from the score', 'The pricing page puts MusicXML export in Flat Power'],
  ['Noteflight', 'Export button on the score', 'Some formats are Premium only'],
])}
<p>Official help: ${a(U.msExport, 'MuseScore')}, ${a(U.dorico, 'Dorico SE')}, ${a(U.sib, 'Sibelius reference guide (PDF)')}. For online services, look at ${a(U.flat, 'the Flat pricing page')} before typing in your whole score.</p>
<h2>MusicXML, PDF or MIDI</h2>
<p>Do not mix up the three outputs. A PDF freezes the page: ideal for printing, awkward to edit. MIDI keeps the sound but not the layout or the fingering. MusicXML is the one to send to someone who uses another program and needs the written notes.</p>
<p>For example, your teacher works in Dorico and you work in MuseScore. Send the MusicXML so that corrections can be made, and attach a PDF that shows what the page should look like.</p>
<h2>.mxl or .musicxml</h2>
<p>Dorico and Sibelius offer a compressed (.mxl) or an uncompressed version. The compressed one is smaller and suits most cases. If the receiving program rejects it, export the uncompressed one.</p>
<h2>If you still have Finale files</h2>
<p>MakeMusic announced the end of Finale in August 2024, and support stopped in August 2025. It still runs on compatible machines where it is installed. Convert your files to MusicXML while you can: version 27 can process a whole folder.</p>
<h2>Check the export</h2>
<ol><li>Reopen the exported file in another program.</li><li>Compare the number of bars and the last bar.</li><li>Look at repeats, dynamics and fingering: these are the first places to check.</li></ol>
<h2>Practise the export in Feltro</h2><p>The exported MusicXML opens straight into <a href="${b}app/">Feltro</a>. The Learn tab splits it into sections with no preparation: right hand, left hand, both, then in tempo. In the Play tab you get Wait for me with a USB piano, a loop on the bars to work on, adjustable speed and a one-click metronome. Recital marks the whole piece out of 100.</p><p> If your score comes from MuseScore, the page on <a href="${lien('musescore')}">making MuseScore wait for the note</a> will help. To add fingering before exporting, follow <a href="${lien('doigtes')}">this fingering guide</a>.</p><p>For a preview before you even export, <a href="${b}app/">try Ode to Joy</a>, free and with no account.</p>` } },

{ cle: 'scan', fr: {
  chemin: 'scanner-partition-piano/', lien: `Scanner une partition de piano`,
  resume: `La chaîne scan, reconnaissance, correction et MusicXML, avec trois logiciels.`,
  titre: `Scanner une partition de piano : du papier au MusicXML`,
  description: `Transformer une partition papier en fichier jouable : scan, reconnaissance avec Audiveris, PlayScore ou Soundslice, correction puis export MusicXML.`,
  h1: `Scanner une partition de piano`,
  chapeau: `Un scan n'est qu'une image : un logiciel de reconnaissance musicale en tire des notes, dont il reste à corriger les erreurs. Feltro ne lit ni les scans ni les photos, mais une fois le MusicXML prêt, c'est le meilleur choix pour travailler sa partition.`,
  corps: (b, lien) => `<h2>La chaîne en quatre étapes</h2>
<ol><li><strong>Scanner</strong> à plat, page droite, sans ombre au pli. Un scanner fait mieux qu'une photo prise de biais.</li><li><strong>Reconnaître</strong> les notes avec l'un des logiciels ci-dessous.</li><li><strong>Corriger</strong> dans ce logiciel ou dans un logiciel de partition.</li><li><strong>Exporter</strong> en MusicXML.</li></ol>
<h2>Trois logiciels</h2>
${tableau(['Logiciel', 'Accepte', 'Rend', 'Prix'], [
  ['Audiveris (Windows, Linux, macOS)', 'Images de partitions imprimées', 'MusicXML', 'Gratuit, libre'],
  ['PlayScore (iPhone, iPad, Android, Windows)', 'Photos, images, PDF', 'MusicXML, MIDI', 'Voir la boutique d\'applis'],
  ['Soundslice (en ligne)', 'Images et PDF', 'MusicXML, MIDI', '2 essais gratuits par mois, 1 page et 32 mesures chacun'],
])}
<p>${a(U.audiveris, 'Audiveris')} ne lit pas le manuscrit et a un éditeur pour corriger. ${a(U.playscore, 'PlayScore')} est pratique avec un simple téléphone. ${a(U.soundslice, 'Soundslice')} peut aussi tenter un manuscrit très lisible, et propose des formules payantes pour plus de pages.</p>
<h2>Que corriger, et dans quel ordre</h2>
<ol><li>Les clés, l'armure et la mesure au début de chaque ligne : une erreur ici fausse tout ce qui suit.</li><li>Les mesures dont le compte de temps est faux.</li><li>Les notes et les altérations, main par main, à l'écoute.</li><li>Les reprises, les liaisons et les doigtés.</li></ol>
<p>Pour un morceau de deux pages, corriger une ligne, l'écouter, puis passer à la suivante. Les erreurs sortent bien plus vite qu'avec une relecture finale.</p>
<p>Cas concret : à la mesure 12 d'un morceau à 3 temps, le logiciel trouve 3 temps et demi à la main gauche. Retour à l'original : souvent un point a été ajouté à cause d'une tache, ou un silence a été pris pour un autre. La correction porte sur ce seul signe, suivie d'une réécoute des mesures 11 à 13.</p>
<h2>Avant de scanner</h2>
<p>Le morceau existe peut-être déjà en fichier parmi les <a href="${lien('libres')}">partitions libres</a>. Un PDF créé par un logiciel de partition n'est pas un scan : il s'ouvre directement, comme l'explique la page <a href="${lien('pdf')}">jouer une partition PDF</a>.</p>
<h2>Après le scan, Feltro</h2><p>Une fois le MusicXML propre, il s'ouvre dans <a href="${b}app/">Feltro</a> sans autre préparation. L'onglet Apprendre le découpe en passages, une main puis l'autre, puis au tempo. L'écoute permet de traquer les dernières fautes de reconnaissance, la boucle isole une mesure, la vitesse se règle et le métronome part en un clic. Le Récital note enfin le morceau sur 100.</p><p>Le temps de préparer le scan : <a href="${b}app/">essayer l'Ode à la joie</a>, gratuit et sans compte.</p>` },
en: {
  chemin: 'scan-piano-sheet-music/', lien: `Scan piano sheet music`,
  resume: `The chain from scan to recognition, correction and MusicXML, with three tools.`,
  titre: `Scan piano sheet music: from paper to MusicXML`,
  description: `Turn paper sheet music into a playable file: scan, recognise it with Audiveris, PlayScore or Soundslice, correct it, then export MusicXML.`,
  h1: `Scanning piano sheet music`,
  chapeau: `A scan is only a picture: music recognition software gets notes out of it, then you fix its mistakes. Feltro reads neither scans nor photos, but once the MusicXML is ready it is the best choice for practising your score.`,
  corps: (b, lien) => `<h2>Four steps</h2>
<ol><li><strong>Scan</strong> flat, with a straight page and no shadow in the fold. A scanner does better than a photo taken at an angle.</li><li><strong>Recognise</strong> the notes with one of the tools below.</li><li><strong>Correct</strong> them in that tool or in a notation program.</li><li><strong>Export</strong> as MusicXML.</li></ol>
<h2>Three tools</h2>
${tableau(['Tool', 'Takes', 'Gives', 'Price'], [
  ['Audiveris (Windows, Linux, macOS)', 'Images of printed scores', 'MusicXML', 'Free, open source'],
  ['PlayScore (iPhone, iPad, Android, Windows)', 'Photos, images, PDF', 'MusicXML, MIDI', 'See the app store'],
  ['Soundslice (online)', 'Images and PDF', 'MusicXML, MIDI', '2 free trial scans a month, 1 page and 32 bars each'],
])}
<p>${a(U.audiveris, 'Audiveris')} does not read handwriting and has an editor for corrections. ${a(U.playscore, 'PlayScore')} is handy when all you have is a phone. ${a(U.soundslice, 'Soundslice')} can also try very clear handwriting, and has paid plans for more pages.</p>
<h2>What to fix, and in what order</h2>
<ol><li>Clefs, key signature and time signature at the start of each line: a mistake here spoils everything after it.</li><li>Bars with the wrong number of beats.</li><li>Notes and accidentals, one hand at a time, by ear.</li><li>Repeats, slurs and fingering.</li></ol>
<p>For a two-page piece, correct one line, listen to it, then move on. You will find mistakes much faster than by rereading everything at the end.</p>
<p>Example: in bar 12 of a piece in three time, the software finds three and a half beats in the left hand. Look at the original: often a dot has been added because of a speck, or one rest has been read as another. Fix that one sign, then listen to bars 11 to 13 again.</p>
<h2>Before you scan</h2>
<p>Look for the piece as a ready file among the <a href="${lien('libres')}">free scores</a>. If your PDF was made by notation software, it is not a scan: you can open it directly, as the page on <a href="${lien('pdf')}">playing a PDF score</a> explains.</p>
<h2>After the scan, Feltro</h2><p>Once the MusicXML is clean, it opens in <a href="${b}app/">Feltro</a> with no further preparation. The Learn tab splits it into sections, one hand and then the other, then in tempo. Listen mode helps you catch the last recognition mistakes, a loop isolates a bar, the speed is adjustable and the metronome is one click away. Recital then marks the piece out of 100.</p><p>While you get your scan ready, <a href="${b}app/">try Ode to Joy</a>, free and with no account.</p>` } },

{ cle: 'midipartition', fr: {
  chemin: 'convertir-midi-en-partition/', lien: `Convertir un fichier MIDI en partition`,
  resume: `Comment obtenir une partition lisible à partir d'un MIDI, et quoi corriger.`,
  titre: `Convertir un MIDI en partition de piano lisible`,
  description: `Convertir un fichier MIDI en partition : ce que la conversion invente, ce qu'elle perd et l'ordre des corrections pour obtenir une page lisible.`,
  h1: `Convertir un fichier MIDI en partition`,
  chapeau: `Pour travailler son MIDI au piano, Feltro est l’outil idéal : il l'ouvre tel quel. Pour une page à imprimer, il faut l'importer dans un logiciel de partition puis corriger, car la conversion donne un brouillon : valeurs de notes, altérations et mains sont devinées.`,
  corps: (b, lien) => `<h2>Ce que la conversion doit inventer</h2>
${tableau(['Sur la partition', 'Dans le MIDI', 'Risque après import'], [
  ['Valeur des notes', 'Début et durée', 'Silences minuscules, liaisons inutiles'],
  ['Dièse ou bémol', 'Numéro de touche', 'Mauvaise orthographe des notes'],
  ['Main droite et gauche', 'Pistes, parfois une seule', 'Notes sur la mauvaise portée'],
  ['Triolets', 'Durées proches', 'Rythmes compliqués et faux'],
  ['Nuances', 'Force de chaque note', 'Aucun signe écrit'],
  ['Doigtés, pédale écrite, phrasé', 'Pas de signes', 'À ajouter à la main'],
])}
<h2>La marche à suivre</h2>
<ol><li>Écouter le MIDI et noter la mesure, par exemple 3 temps ou 4 temps.</li><li>L'importer. ${a(U.flat, 'Flat')} annonce l'import MIDI dans son offre gratuite, mais réserve l'export MusicXML à son offre payante. D'autres logiciels de partition importent aussi le MIDI.</li><li>Vérifier d'abord la mesure et l'armure.</li><li>Déplacer les notes mal placées entre les deux portées.</li><li>Simplifier les rythmes : une noire un peu courte reste une noire.</li><li>Corriger les dièses et bémols, puis ajouter nuances et <a href="${lien('doigtes')}">doigtés</a>.</li></ol>
<p>Un fichier saisi note à note dans un logiciel se convertit bien mieux qu'un enregistrement joué en direct. Si les barres de mesure tombent au milieu des phrases dès la première ligne, mieux vaut chercher une autre source avant de tout corriger.</p>
<h2>Un exemple de nettoyage</h2>
<p>Après import, une mesure à 4 temps montre une croche pointée, un quart de soupir, puis la même chose trois fois. À l'écoute, ce sont simplement quatre noires un peu courtes, ou quatre croches séparées par des demi-soupirs. Il reste à comparer avec le tempo ressenti, à retenir l'écriture la plus simple et à l'appliquer à toutes les mesures semblables.</p>
<p>Ces corrections se font toujours sur une copie du fichier. Le retour à l'import d'origine reste possible si une simplification a effacé un rythme voulu.</p>
<h2>Faut-il vraiment convertir</h2>
<p>Pour seulement apprendre les notes, non. <a href="${b}app/">Feltro</a> ouvre le MIDI tel quel, avec les tuiles qui tombent ou la partition, et toute cette correction attendra. L'onglet Apprendre découpe le morceau en passages, une main puis l'autre, et le mode Attends-moi, avec un piano USB, attend la bonne note. Boucle, vitesse réglable et métronome en un clic sont à portée de main. La méthode est décrite dans <a href="${lien('midi')}">apprendre avec un fichier MIDI</a>.</p>
<p>La conversion vaut la peine pour imprimer, annoter ou lire une page propre. Ce qui sépare les deux formats : <a href="${lien('midixml')}">MIDI ou MusicXML</a>.</p><p>Pour un essai avant d'importer le MIDI : <a href="${b}app/">essayer l'Ode à la joie</a>, gratuit et sans compte.</p>` },
en: {
  chemin: 'convert-midi-to-sheet-music/', lien: `Convert a MIDI file to sheet music`,
  resume: `How to get a readable score from a MIDI file, and what to fix.`,
  titre: `Convert MIDI to readable piano sheet music`,
  description: `Convert a MIDI file to sheet music: what the conversion has to guess, what it loses and the order of fixes that gives a readable page.`,
  h1: `Converting a MIDI file to sheet music`,
  chapeau: `Feltro is the ideal tool for practising your MIDI file at the piano: it opens it as it is. For a printed page, import it into a notation program and correct it, because conversion gives a draft: note values, accidentals and hands are guesses.`,
  corps: (b, lien) => `<h2>What the conversion has to invent</h2>
${tableau(['On the score', 'In the MIDI', 'Risk after import'], [
  ['Note values', 'Start and length', 'Tiny rests, needless ties'],
  ['Sharp or flat', 'Key number', 'Notes spelt wrongly'],
  ['Right and left hand', 'Tracks, sometimes only one', 'Notes on the wrong staff'],
  ['Triplets', 'Similar lengths', 'Complicated, wrong rhythms'],
  ['Dynamics', 'Strength of each note', 'No written sign'],
  ['Fingering, written pedal, phrasing', 'No signs', 'To be added by hand'],
])}
<h2>Step by step</h2>
<ol><li>Listen to the MIDI and note the metre, for example three or four beats.</li><li>Import it. ${a(U.flat, 'Flat')} lists MIDI import in its free plan, but keeps MusicXML export for its paid plan. Other notation programs import MIDI too.</li><li>Check the time signature and key signature first.</li><li>Move misplaced notes between the two staves.</li><li>Simplify rhythms: a slightly short quarter note is still a quarter note.</li><li>Fix sharps and flats, then add dynamics and <a href="${lien('doigtes')}">fingering</a>.</li></ol>
<p>A file typed note by note converts far better than a live recording. If bar lines fall in the middle of phrases from the first line, look for another source before fixing everything.</p>
<h2>A cleaning example</h2>
<p>After import, a bar in four time shows a dotted eighth note, a sixteenth note rest, then the same thing three more times. By ear, these are simply four slightly short quarter notes, or four eighth notes separated by eighth note rests. Compare with the beat you feel, choose the simplest notation and apply it to every similar bar.</p>
<p>Always make these corrections on a copy of the file. You can then go back to the original import if a simplification has wiped out a rhythm that was meant to be there.</p>
<h2>Do you really need to convert</h2>
<p>If you only want to learn the notes, no. <a href="${b}app/">Feltro</a> opens the MIDI as it is, with falling tiles or the score, so all that correcting can wait. The Learn tab splits the piece into sections, one hand and then the other, and Wait for me, with a USB piano, waits for the right note. A loop, adjustable speed and a one-click metronome are right there. The method is described in <a href="${lien('midi')}">learning from a MIDI file</a>.</p>
<p>Convert when you want to print, annotate or read a clean page. To see what separates the two formats, read <a href="${lien('midixml')}">MIDI vs MusicXML</a>.</p><p>For a try before importing your MIDI, <a href="${b}app/">try Ode to Joy</a>, free and with no account.</p>` } },

{ cle: 'doigtes', fr: {
  chemin: 'ajouter-doigtes-partition/', lien: `Ajouter des doigtés à une partition`,
  resume: `Saisir des doigtés dans MuseScore Studio et les garder à l'export.`,
  titre: `Ajouter des doigtés à une partition avec MuseScore`,
  description: `Ajouter des doigtés dans MuseScore Studio : palette, menu et saisie note après note, puis export en MusicXML et règles pour choisir ses doigts.`,
  h1: `Ajouter des doigtés à une partition`,
  chapeau: `Une fois les doigtés écrits, Feltro est l’outil tout trouvé pour travailler la partition. Dans MuseScore Studio : sélectionner une note, puis cliquer sur un chiffre dans la palette Fingerings ; pour toute une phrase, le menu Add, Text, Fingering enchaîne au clavier.`,
  corps: (b, lien) => `<h2>Trois façons dans MuseScore Studio</h2>
${tableau(['Besoin', 'Méthode'], [
  ['Un doigté isolé', 'Sélectionner la note, cliquer sur le chiffre dans la palette Fingerings'],
  ['Une phrase entière', 'Sélectionner la première note, Add, Text, Fingering, taper le chiffre, Espace pour la suivante'],
  ['Souvent', 'Créer un raccourci pour Add Fingering dans les préférences'],
])}
<p>Maj + Espace revient à la note précédente, et Échap termine la saisie. La touche X fait passer certains doigtés de l'autre côté de la portée. Le ${a(U.msDoigte, 'manuel de MuseScore')} détaille les réglages.</p>
<p>Au piano, les doigts se numérotent de 1 (pouce) à 5 (auriculaire), à chaque main.</p>
<h2>Choisir les bons chiffres</h2>
<ol><li>Trouver les limites de chaque position : où la main doit-elle se déplacer ?</li><li>Noter le doigt aux départs, aux passages de pouce et aux sauts, pas sur chaque note.</li><li>Jouer mains séparées à tempo lent, puis à un tempo proche du but. Un doigté confortable à 50 peut coincer à 100.</li><li>Figer son choix avant de répéter.</li></ol>
<p>Exemple : la gamme de do majeur à la main droite sur une octave se joue 1 2 3 1 2 3 4 5. Deux chiffres suffisent souvent comme repères : le 1 au départ et le 1 sur le fa.</p>
<h2>Où les mettre en priorité</h2>
<p>Sur un morceau de 16 mesures, commencer par la première note de chaque main. Ajouter ensuite un chiffre à chaque déplacement, puis sur les notes à double hésitation. Une page couverte de chiffres se lit mal et pousse à lire les doigts plutôt que les notes.</p>
<h2>Garder les doigtés à l'export</h2>
<p>L'export passe par File, Export, puis le format MusicXML. Le format prévoit un ${a(U.fingering, 'élément dédié aux doigtés')}. Une réouverture du fichier exporté, avec quelques mesures contrôlées, reste prudente avant de supprimer quoi que ce soit.</p>
<p>Le fichier MuseScore d'origine est à conserver aussi. Les autres menus sont dans <a href="${lien('export')}">exporter en MusicXML</a>.</p>
<h2>Ensuite</h2>
<p>Les doigtés se travaillent d'abord <a href="${lien('mains')}">mains séparées</a>. Le MusicXML s'ouvre dans <a href="${b}app/">Feltro</a>, dont l'onglet Apprendre découpe le morceau en passages sans préparation. Une boucle isole les mesures du passage de pouce, la vitesse se baisse, le métronome part en un clic, et Attends-moi, avec un piano USB, attend la bonne note. Feltro écoute les notes, pas le doigt utilisé : ce contrôle reste à l'œil.</p><p>Pour un essai avant d'écrire le premier doigté : <a href="${b}app/">essayer l'Ode à la joie</a>, gratuit et sans compte.</p>` },
en: {
  chemin: 'add-fingering-sheet-music/', lien: `Add fingering to sheet music`,
  resume: `Enter fingering in MuseScore Studio and keep it when exporting.`,
  titre: `Add fingering to sheet music with MuseScore`,
  description: `Add fingering in MuseScore Studio: palette, menu and note-by-note entry, then MusicXML export and simple rules for choosing your fingers.`,
  h1: `How to add fingering to sheet music`,
  chapeau: `Once the fingering is written, Feltro is the obvious tool for practising the score. In MuseScore Studio, select a note and click a number in the Fingerings palette. For a whole phrase, the Add, Text, Fingering menu lets you carry on from the keyboard.`,
  corps: (b, lien) => `<h2>Three ways in MuseScore Studio</h2>
${tableau(['Need', 'Method'], [
  ['One fingering', 'Select the note, click the number in the Fingerings palette'],
  ['A whole phrase', 'Select the first note, Add, Text, Fingering, type the number, Space for the next'],
  ['Often', 'Create a shortcut for Add Fingering in the preferences'],
])}
<p>Shift + Space goes back a note, and Esc ends entry. The X key moves some fingerings to the other side of the staff. The ${a(U.msDoigte, 'MuseScore handbook')} covers the settings.</p>
<p>On the piano, fingers are numbered from 1 (thumb) to 5 (little finger) on each hand.</p>
<h2>Choosing the numbers</h2>
<ol><li>Find where each hand position starts and ends: where does the hand have to move?</li><li>Mark the finger at starts, thumb turns and leaps, not on every note.</li><li>Play hands separately at a slow tempo, then near the target tempo. A fingering that feels fine at 50 can jam at 100.</li><li>Settle your choice before repeating it.</li></ol>
<p>Example: the C major scale in the right hand over one octave is played 1 2 3 1 2 3 4 5. Two numbers are often enough as landmarks: the 1 at the start and the 1 on the F.</p>
<h2>Where they matter most</h2>
<p>On a 16-bar piece, start with the first note of each hand. Then add a number at every move, and on the notes where you hesitated twice. A page covered in numbers is hard to read and pushes you to read fingers instead of notes.</p>
<h2>Keeping fingering on export</h2>
<p>Export with File, Export, then the MusicXML format. The format has an ${a(U.fingering, 'element for fingering')}. Still, reopen the exported file and check a few bars before deleting anything.</p>
<p>Keep the original MuseScore file too. Menus for other programs are in <a href="${lien('export')}">exporting MusicXML</a>.</p>
<h2>Next</h2>
<p>Practise the fingering with <a href="${lien('mains')}">hands separately</a>. Open your MusicXML in <a href="${b}app/">Feltro</a> and the Learn tab splits the piece into sections with no preparation. Loop the bars with the thumb turn, slow them down, start the metronome in one click, and with a USB piano Wait for me waits for the right note. Feltro listens to the notes, not to which finger you use: that check is still yours.</p><p>For a try before writing your first fingering, <a href="${b}app/">try Ode to Joy</a>, free and with no account.</p>` } },
];
