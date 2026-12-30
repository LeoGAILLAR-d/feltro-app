import { tableau } from './outils.mjs';

const YG = 'https://manual.yamaha.com/mi/common/computer/en/computer_en_rm_y0_04.htm';
const CA = 'https://support.casio.com/global/en/emi/manual/ap-750_en/chap17-sec001.html';
const CF = 'https://support.casio.com/global/en/emi/manual/ct-fs1_en/chap12-sec001.html';
const RW = 'https://www.roland.com/global/support/support_news/25090811win1/';
const RM = 'https://static.roland.com/assets/media/pdf/FP-30X_eng01_W.pdf';
const KN = 'https://www.korg.com/us/news/2026/0312/';
const KM = 'https://cdn.korg.com/us/support/download/files/3f64054825348dd399749093b58ae0e5.pdf';
const WF = 'https://kawaius.com/faq/do-i-need-to-download-or-install-a-driver-to-use-usb-midi-with-my-kawai-piano';
const MS = 'https://devblogs.microsoft.com/windows-music-dev/windows-midi-services-rollout-known-issues-and-workarounds/';
const AP = 'https://support.apple.com/en-gb/guide/audio-midi-setup/ams33f013765/mac';

export const LOT = [
{ cle: 'yamaha', fr: {
chemin: 'brancher-piano-yamaha-ordinateur/', lien: 'Brancher un piano Yamaha à l’ordinateur', resume: 'Prise USB TO HOST, pilote selon l’usage et ordre de branchement.',
titre: 'Brancher un piano Yamaha à l’ordinateur en USB', description: 'Piano Yamaha et PC ou Mac : la prise USB TO HOST, le bon câble, quand installer le pilote Yamaha, l’ordre de branchement et Local Control.',
h1: 'Brancher un piano Yamaha à l’ordinateur', chapeau: `Première étape : un câble entre la prise USB TO HOST du piano et une prise USB de l’ordinateur. Pour envoyer les notes (MIDI), Yamaha indique qu’aucun pilote n’est à installer, ni sous Windows ni sous macOS. Une fois le Yamaha branché, Feltro affiche la partition choisie et attend la bonne note.`,
corps: (b, lien) => `<h2>Le pilote dépend de ce qui doit passer</h2>
<p>C’est le point qui trompe le plus. Yamaha sépare les notes (MIDI) et le son (audio), et le <a href="${YG}">guide de connexion Yamaha</a> ne demande pas la même chose pour les deux.</p>
${tableau(['Le besoin', 'Windows', 'macOS'], [['Jouer et être écouté par un logiciel (MIDI)', 'Aucun pilote', 'Aucun pilote'], ['Faire passer le son par USB (audio, selon le modèle)', 'Yamaha Steinberg USB Driver', 'Aucun pilote']])}
<p>Le pilote audio se télécharge sur <a href="https://download.yamaha.com/">download.yamaha.com</a> : il faut choisir le pays et la catégorie de l’instrument, puis chercher son nom. Tous les modèles ne gèrent pas l’audio par USB : le mode d’emploi le précise.</p>
<h2>Le câble</h2>
<p>Tout dépend de la forme de la prise USB TO HOST. Si elle est carrée (type B), il faut un câble B vers A ou B vers C, selon l’ordinateur. Si c’est de l’USB-C, un câble C vers A ou C vers C. Yamaha demande moins de 3 mètres et un câble qui transmet les données. Le détail est dans le guide sur le <a href="${lien('cable')}">câble entre piano et ordinateur</a>.</p>
<h2>L’ordre conseillé par Yamaha</h2>
<ol><li>Éteindre le piano.</li><li>Allumer l’ordinateur et fermer les logiciels ouverts.</li><li>Brancher le câble côté piano, puis côté ordinateur.</li><li>Allumer le piano. L’ordinateur le configure seul.</li><li>Ouvrir ensuite le logiciel ou le navigateur.</li></ol>
<h2>Notes en double : Local Control</h2>
<p>Si chaque note sonne deux fois, c’est que le piano joue la touche, puis rejoue la note renvoyée par le logiciel. La solution : couper ce renvoi dans le logiciel, ou mettre Local Control sur Off. Le piano continue d’envoyer les notes par USB TO HOST.</p>
<p>Le réglage change selon le modèle. Sur le P-225, il est activé par défaut : maintenir METRONOME et RHYTHM, puis enfoncer la touche B3 (un si) pour basculer. Il faut le remettre sur On ensuite, sinon le piano reste muet en jeu seul.</p>
<h2>Vérifier que les notes arrivent</h2>
<p>Ouvrir <a href="${b}app/">Feltro</a> dans Chrome, Edge ou Firefox, accepter l’accès MIDI et jouer quelques touches. Si rien ne bouge, place au test du guide <a href="${lien('depannage')}">piano non reconnu</a>.</p><h2>Du câble à la partition</h2><p>Une fois les notes reçues, Feltro ouvre sa propre partition (MusicXML, MIDI ou PDF issu d’un logiciel de partition) et la fait suivre au fil du jeu. Chaque passage se travaille main droite, main gauche, les deux, puis au tempo. Récital note le morceau entier sur 100.</p><p>La façon la plus agréable de vérifier le branchement : <a href="${b}app/?morceau=ode-a-la-joie">essayer l’Ode à la joie</a>, c’est gratuit et sans compte.</p>` },
en: {
chemin: 'connect-yamaha-piano-computer/', lien: 'Connect a Yamaha piano to your computer', resume: 'The USB TO HOST socket, when a driver is needed and the plugging order.',
titre: 'Connect a Yamaha piano to a computer over USB', description: 'Yamaha piano with a PC or Mac: the USB TO HOST socket, the right cable, when the Yamaha driver is needed, plugging order and Local Control.',
h1: 'How to connect a Yamaha piano to a computer', chapeau: `Run a cable from the piano’s USB TO HOST socket to a USB port on the computer. For sending notes (MIDI), Yamaha says there is no driver to install on Windows or macOS. Once your Yamaha is connected, Feltro shows the score you choose and waits for the right note.`,
corps: (b, lien) => `<h2>The driver depends on what you want to send</h2>
<p>This is where most people get lost. Yamaha treats notes (MIDI) and sound (audio) separately, and its <a href="${YG}">connection guide</a> asks for different things.</p>
${tableau(['What you want', 'Windows', 'macOS'], [['Play and have software hear the notes (MIDI)', 'No driver', 'No driver'], ['Send sound over USB (audio, on some models)', 'Yamaha Steinberg USB Driver', 'No driver']])}
<p>The audio driver is on <a href="https://download.yamaha.com/">download.yamaha.com</a>: choose your country and instrument category, then search for the driver by name. Not every model handles audio over USB, so check your owner’s manual.</p>
<h2>The cable</h2>
<p>Look at the shape of the USB TO HOST socket. A square one (type B) needs a B to A or B to C cable, depending on your computer. A USB-C socket needs C to A or C to C. Yamaha asks for less than 3 metres and a cable that carries data. More detail in the guide to the <a href="${lien('cable')}">piano to computer cable</a>.</p>
<h2>The order Yamaha recommends</h2>
<ol><li>Switch the piano off.</li><li>Start the computer and close open programs.</li><li>Plug the cable into the piano first, then into the computer.</li><li>Switch the piano on. The computer sets it up by itself.</li><li>Only then open your software or browser.</li></ol>
<h2>Doubled notes: Local Control</h2>
<p>If every note sounds twice, the piano is playing the key and then replaying the note the software sends back. Turn that echo off in the software, or set Local Control to Off. The piano still sends notes through USB TO HOST.</p>
<p>The setting varies between models. On the P-225 it is on by default: hold METRONOME and RHYTHM, then press the B3 key to switch. Put it back to On afterwards, or the piano stays silent when you play on its own.</p>
<h2>Check that the notes arrive</h2>
<p>Open <a href="${b}app/">Feltro</a> in Chrome, Edge or Firefox, allow MIDI access and play a few keys. If nothing moves, follow the test in <a href="${lien('depannage')}">piano not detected</a>.</p><h2>From cable to score</h2><p>Once the notes arrive, Feltro opens your own score (MusicXML, MIDI or PDF from notation software) and follows along as you play. Each passage is practised right hand, left hand, both, then in tempo. Recital marks the whole piece out of 100.</p><p>The nicest way to test the connection: <a href="${b}app/?morceau=ode-a-la-joie">try Ode to Joy</a>, free and with no account.</p>` } },

{ cle: 'casio', fr: {
chemin: 'brancher-piano-casio-ordinateur/', lien: 'Brancher un piano Casio à l’ordinateur', resume: 'Un câble USB, et le nom sous lequel le Casio apparaît.',
titre: 'Brancher un piano Casio à l’ordinateur en USB', description: 'Piano ou clavier Casio sur PC ou Mac : le câble, le pilote installé tout seul, le nom à choisir dans le logiciel et l’ordre d’allumage.',
h1: 'Brancher un piano Casio à l’ordinateur', chapeau: `Sur les modèles récents vérifiés ici, un câble USB qui transmet les données suffit. L’ordinateur installe ce qu’il faut à la première connexion. Une fois le Casio branché, Feltro affiche la partition choisie et attend la bonne note.`,
corps: (b, lien) => `<h2>La marche à suivre sur un piano Casio</h2>
<p>Le <a href="${CA}">mode d’emploi de l’AP-750</a> donne un ordre précis. Il compte surtout la première fois.</p>
<ol><li>Éteindre le piano et allumer l’ordinateur.</li><li>Brancher le câble sur la prise USB de type B du piano, puis sur l’ordinateur.</li><li>Allumer le piano avant d’ouvrir le logiciel de musique.</li><li>Dans le logiciel, choisir le Casio dans la liste des appareils MIDI.</li></ol>
<p>Un logiciel ouvert avant le piano peut ne pas le voir. Dans ce cas, il suffit de le fermer et de le relancer.</p>
<h2>Quel nom chercher dans la liste</h2>
<p>Le nom change d’un modèle à l’autre, ce qui fait croire à tort que le bon appareil manque. Deux exemples tirés des modes d’emploi, dont celui du <a href="${CF}">CT-FS1</a> :</p>
${tableau(['Modèle', 'Nom affiché', 'Systèmes cités par Casio'], [['AP-750', 'CASIO AP-750 USB', 'Windows 10 et 11, macOS 11 à 15'], ['CT-FS1', 'CASIO USB-MIDI', 'Windows 11, macOS 14, 15 et 26']])}
<p>Pour un Privia, un CDP ou un CT-S, le mode d’emploi du modèle fait foi : la forme de la prise et le nom affiché y sont indiqués.</p>
<h2>Et le pilote ?</h2>
<p>Pour les deux modèles du tableau, rien à télécharger à la main d’après ce que Casio décrit. Casio garde en ligne un <a href="https://support.casio.com/en/support/download.php?cid=008&pid=72">ancien pilote USB-MIDI pour Windows 7 et 8</a>. Il vise de vieux systèmes : à ne pas installer sur un PC récent sans que le mode d’emploi le demande.</p>
<h2>Le câble et Local Control</h2>
<p>Casio précise qu’un câble de recharge seule ne convient pas. C’est la première chose à changer si rien n’apparaît, voir le guide du <a href="${lien('cable')}">câble USB pour piano</a>.</p>
<p>Si les notes sonnent en double avec un logiciel qui les renvoie, il faut chercher Local Control dans les réglages MIDI du piano, ou couper le renvoi dans le logiciel.</p>
<h2>Essayer tout de suite</h2>
<p>Il suffit d’ouvrir <a href="${b}app/">Feltro</a> dans Chrome, Edge ou Firefox, d’autoriser le MIDI et de jouer un do, un mi, un sol. Si les notes n’arrivent pas, direction le guide <a href="${lien('depannage')}">piano non reconnu</a>.</p><h2>Ensuite, travailler le morceau</h2><p>Les trois notes reçues, la partition prend le relais : Suis-moi avance avec le jeu, Attends-moi patiente sur chaque note, et les mains se travaillent une par une pendant que l’ordinateur joue l’autre. Sur un clavier de moins de 61 touches, chaque touche vaut pour toutes les octaves.</p><p>Pour enchaîner sur un vrai morceau : <a href="${b}app/?morceau=ode-a-la-joie">essayer l’Ode à la joie</a>, c’est gratuit et sans compte.</p>` },
en: {
chemin: 'connect-casio-piano-computer/', lien: 'Connect a Casio piano to your computer', resume: 'One USB cable, and the name your Casio shows up under.',
titre: 'Connect a Casio piano to a computer over USB', description: 'Casio piano or keyboard with a PC or Mac: the cable, the driver that installs itself, the name to pick in your software and power-on order.',
h1: 'How to connect a Casio piano to a computer', chapeau: `On the recent models checked here, a USB data cable is enough. The computer installs what it needs the first time you connect. Once your Casio is connected, Feltro shows the score you choose and waits for the right note.`,
corps: (b, lien) => `<h2>The steps on a Casio piano</h2>
<p>The <a href="${CA}">AP-750 manual</a> gives a clear order. It matters most the first time.</p>
<ol><li>Switch the piano off and start the computer.</li><li>Plug the cable into the piano’s USB type B port, then into the computer.</li><li>Switch the piano on before opening your music software.</li><li>In the software, pick the Casio from the list of MIDI devices.</li></ol>
<p>Software opened before the piano may not see it. If so, close it and start it again.</p>
<h2>Which name to look for</h2>
<p>The name differs between models, so it is easy to think your piano is missing. Two examples from the manuals, including the <a href="${CF}">CT-FS1 one</a>:</p>
${tableau(['Model', 'Name shown', 'Systems listed by Casio'], [['AP-750', 'CASIO AP-750 USB', 'Windows 10 and 11, macOS 11 to 15'], ['CT-FS1', 'CASIO USB-MIDI', 'Windows 11, macOS 14, 15 and 26']])}
<p>For a Privia, CDP or CT-S, open the manual for your model: it shows the socket shape and the name to expect.</p>
<h2>What about a driver?</h2>
<p>For the two models above, Casio describes nothing you need to download yourself. Casio still hosts an <a href="https://support.casio.com/en/support/download.php?cid=008&pid=72">old USB-MIDI driver for Windows 7 and 8</a>. It is meant for old systems, so do not put it on a recent PC unless your manual asks for it.</p>
<h2>Cable and Local Control</h2>
<p>Casio points out that a charge-only cable will not work. Change that first if nothing appears, as explained in the <a href="${lien('cable')}">piano USB cable guide</a>.</p>
<p>If notes sound twice with software that sends them back, look for Local Control in the piano’s MIDI settings, or turn the echo off in the software.</p>
<h2>If you own another Casio</h2>
<p>Do not copy the table blindly. Before buying anything, note the exact model printed on the instrument, find its manual, and look for the chapter about connecting a computer.</p>
<h2>Try it straight away</h2>
<p>In Chrome, Edge or Firefox, open <a href="${b}app/">Feltro</a>, allow MIDI and play C, E and G. If the notes do not arrive, go to <a href="${lien('depannage')}">piano not detected</a>.</p><h2>Then work on the piece</h2><p>Once those three notes arrive, the score takes over: Follow me moves with your playing, Wait for me holds on each note, and you practise one hand at a time while the computer plays the other. On a keyboard with fewer than 61 keys, each key counts for every octave.</p><p>To move on to a real piece: <a href="${b}app/?morceau=ode-a-la-joie">try Ode to Joy</a>, free and with no account.</p>` } },

{ cle: 'roland', fr: {
chemin: 'brancher-piano-roland-ordinateur/', lien: 'Brancher un piano Roland à l’ordinateur', resume: 'Prise USB Computer et liste des modèles selon Windows 11.',
titre: 'Brancher un piano Roland à l’ordinateur en USB', description: 'Piano Roland et PC : la prise USB Computer, les modèles pris en charge sous Windows 11, le réglage de pilote des anciens et le Bluetooth.',
h1: 'Brancher un piano Roland à l’ordinateur', chapeau: `Le câble va sur la prise USB Computer du piano. Avant de chercher un pilote, il faut savoir dans quelle famille Roland classe le modèle. Une fois le Roland branché, Feltro affiche la partition choisie et attend la bonne note.`,
corps: (b, lien) => `<h2>Chaque modèle sous Windows 11</h2>
<p>Roland publie une <a href="${RW}">liste de compatibilité avec Windows 11</a>. Voici une partie des pianos numériques, telle qu’elle s’affichait le 25 décembre 2026.</p>
${tableau(['Situation selon Roland', 'Modèles', 'Que faire'], [['Pris en charge avec le pilote de Windows', 'FP-10, FP-30X, FP-60X, FP-90X, RP107, RP501R, RP701, HP702, HP704, LX705, LX706, LX708', 'Brancher, rien à installer'], ['Listés seulement pour Windows 10, avec pilote Roland', 'FP-80, HP503 à HP508, LX-15, série DP90', 'Pas de prise en charge annoncée sous Windows 11'], ['Non pris en charge sous Windows 11', 'FP-30, FP-60, FP-90, HP601, HP603, LX-7, LX-17, RP102', 'Roland ne garantit rien']])}
<p>Attention aux noms proches : le FP-30X est pris en charge, le FP-30 sans X ne l’est pas. L’étiquette tranche.</p>
<h2>Le réglage USB Driver des anciens modèles</h2>
<p>Certains instruments Roland plus anciens, comme le FP-80, ont un réglage nommé USB Driver. En mode générique, l’ordinateur utilise son propre pilote. En mode Vendor, il attend le pilote Roland téléchargé sur la <a href="https://www.roland.com/global/support/">page d’assistance Roland</a>.</p>
<p>Le mode du piano et le pilote de l’ordinateur doivent correspondre. Après un changement, il faut éteindre puis rallumer le piano. Si ce réglage ne figure pas dans le mode d’emploi, le modèle ne l’a sans doute pas.</p>
<h2>Sur un FP-30X</h2>
<p>Le <a href="${RM}">mode d’emploi du FP-30X</a> indique la prise USB Computer, qui envoie ce qui est joué, et un réglage Local Control. Local Control ne se coupe que si un logiciel renvoie les notes et qu’elles sonnent en double.</p>
<p>En Bluetooth, le piano montre deux noms : FP-30X Audio sert à écouter de la musique dans ses haut-parleurs, FP-30X MIDI aux applis. Roland demande de ne pas toucher ce second nom dans les réglages Bluetooth du téléphone. Sur ordinateur, lire d’abord le guide <a href="${lien('bluetooth')}">MIDI Bluetooth</a>.</p>
<h2>Vérifier</h2>
<p>Il faut un câble de données, voir le <a href="${lien('cable')}">choix du câble</a>. Reste à ouvrir <a href="${b}app/">Feltro</a> et à jouer quelques notes. Si rien ne s’affiche, la suite est dans le guide <a href="${lien('depannage')}">piano non reconnu</a>.</p><h2>Branché, puis en musique</h2><p>Feltro montre les notes reçues en direct, ce qui confirme le branchement. La partition suit ensuite le jeu, avec la vitesse réglable, la boucle sur un passage et le métronome en un clic. Récital donne une note sur 100 et désigne les mesures à retravailler.</p><p>Deux minutes suffisent pour juger : <a href="${b}app/?morceau=ode-a-la-joie">essayer l’Ode à la joie</a>, c’est gratuit et sans compte.</p>` },
en: {
chemin: 'connect-roland-piano-computer/', lien: 'Connect a Roland piano to your computer', resume: 'The USB Computer port and where your model stands on Windows 11.',
titre: 'Connect a Roland piano to a computer over USB', description: 'Roland piano and PC: the USB Computer port, which models Windows 11 supports, the driver setting on older instruments and Bluetooth names.',
h1: 'How to connect a Roland piano to a computer', chapeau: `Plug a cable into the piano’s USB Computer port. Before hunting for a driver, check which group Roland puts your model in. Once your Roland is connected, Feltro shows the score you choose and waits for the right note.`,
corps: (b, lien) => `<h2>Your model on Windows 11</h2>
<p>Roland publishes a <a href="${RW}">Windows 11 compatibility list</a>. Here is part of the digital piano section as it read on 25 December 2026.</p>
${tableau(['Status according to Roland', 'Models', 'What to do'], [['Supported with the Windows driver', 'FP-10, FP-30X, FP-60X, FP-90X, RP107, RP501R, RP701, HP702, HP704, LX705, LX706, LX708', 'Plug in, nothing to install'], ['Listed for Windows 10 only, with a Roland driver', 'FP-80, HP503 to HP508, LX-15, DP90 series', 'No Windows 11 support announced'], ['Not supported on Windows 11', 'FP-30, FP-60, FP-90, HP601, HP603, LX-7, LX-17, RP102', 'Roland makes no promise']])}
<p>Watch out for similar names: the FP-30X is supported, the FP-30 without the X is not. Read the label carefully.</p>
<h2>The USB Driver setting on older models</h2>
<p>Some older Roland instruments, such as the FP-80, have a setting called USB Driver. In generic mode the computer uses its own driver. In Vendor mode it expects the Roland driver from the <a href="https://www.roland.com/global/support/">Roland support site</a>.</p>
<p>The piano’s mode and the computer’s driver have to match. After changing it, switch the piano off and on again. If your manual does not mention the setting, your model probably does not have it.</p>
<h2>On an FP-30X</h2>
<p>The <a href="${RM}">FP-30X manual</a> shows the USB Computer port, which sends what you play, and a Local Control setting. Turn Local Control off only if software sends your notes back and they sound twice.</p>
<p>Over Bluetooth the piano shows two names: FP-30X Audio plays music through its speakers, FP-30X MIDI is for apps. Roland says not to tap the second one in your phone’s Bluetooth settings. On a computer, read the <a href="${lien('bluetooth')}">Bluetooth MIDI guide</a> first.</p>
<h2>If your model is not in the table</h2>
<p>The table is only an extract. Open Roland’s list and search for the exact name on your instrument, letters included. On a Mac, this list tells you nothing: check the support page for your model.</p>
<h2>Check it</h2>
<p>You need a data cable, see <a href="${lien('cable')}">choosing the cable</a>. Then open <a href="${b}app/">Feltro</a> and play a few notes. If nothing shows, follow <a href="${lien('depannage')}">piano not detected</a>.</p><h2>Connected, then making music</h2><p>Feltro shows incoming notes live, which confirms the connection. The score then follows your playing, with adjustable speed, looping on a passage and a metronome one click away. Recital gives a mark out of 100 and points to the bars to revisit.</p><p>Two minutes are enough to judge: <a href="${b}app/?morceau=ode-a-la-joie">try Ode to Joy</a>, free and with no account.</p>` } },

{ cle: 'korg', fr: {
chemin: 'brancher-piano-korg-ordinateur/', lien: 'Brancher un piano Korg à l’ordinateur', resume: 'Sous Windows 11 récent, Korg demande de retirer son pilote.',
titre: 'Brancher un piano Korg à un ordinateur : le pilote', description: 'Piano Korg sur PC : sous Windows 11 24H2 ou plus récent, ne pas installer le pilote KORG USB-MIDI et le retirer. La marche à suivre.',
h1: 'Brancher un piano Korg à l’ordinateur', chapeau: `Un câble relie le port USB du piano à l’ordinateur. Sous Windows 11 24H2 ou plus récent, pas de pilote KORG USB-MIDI : Korg demande maintenant de le retirer. Une fois le Korg branché, Feltro affiche la partition choisie et attend la bonne note.`,
corps: (b, lien) => `<h2>Quel pilote selon la version de Windows</h2>
<p>Beaucoup d’anciens tutoriels disent d’installer le pilote Korg. Ce n’est plus vrai sur un Windows à jour, d’après l’<a href="${KN}">annonce de Korg du 12 mars 2026</a>. La version s’affiche en tapant winver dans le menu Démarrer.</p>
${tableau(['Version de Windows', 'Pilote KORG USB-MIDI'], [['Windows 11 24H2, 25H2 ou plus récent', 'À ne pas installer, à retirer s’il est là'], ['Windows 10 ou Windows 11 plus ancien', 'Le pilote de Windows se charge tout seul ; celui de Korg reste une option']])}
<h2>Retirer l’ancien pilote sous Windows 11</h2>
<ol><li>Dans Applications installées, désinstaller KORG USB-MIDI Driver Tools for Windows.</li><li>Débrancher tous les appareils Korg.</li><li>Dans le Gestionnaire de périphériques, afficher les périphériques cachés.</li><li>Sous Contrôleurs audio, vidéo et jeu, supprimer les entrées Korg.</li><li>Redémarrer, puis rebrancher le piano.</li></ol>
<p>Korg déconseille son outil MIDI Driver Uninstall Utility, qui peut abîmer le nouveau système MIDI de Windows. Le port peut aussi changer de nom : il faut alors le sélectionner à nouveau dans les logiciels.</p>
<h2>Sur un Windows plus ancien</h2>
<p>D’après le <a href="${KM}">mode d’emploi du LP-380</a>, le pilote fourni avec Windows ne laisse qu’un logiciel à la fois utiliser le piano. Mieux vaut fermer les autres logiciels de musique et les autres onglets MIDI avant d’en ouvrir un.</p>
<h2>Local Control</h2>
<p>Il est activé par défaut sur le LP-380. Korg conseille de le couper quand le piano sert de source de son à un logiciel qui lui renvoie les notes, sinon elles sonnent en double. Le réglage dépend du modèle : le mode d’emploi fait foi.</p>
<h2>Vérifier la liaison</h2>
<p>La forme de la prise USB varie, à vérifier avant d’acheter un <a href="${lien('cable')}">câble</a>. Une fois le piano branché, il reste à ouvrir <a href="${b}app/">Feltro</a> dans Chrome, Edge ou Firefox et à jouer. Si aucune note n’arrive, dérouler le guide <a href="${lien('depannage')}">piano non reconnu</a>.</p>
<p>Pour le sans fil, Windows ne gère pas encore le MIDI Bluetooth de façon simple, voir <a href="${lien('bluetooth')}">piano en Bluetooth sur PC</a>.</p><h2>Le pilote réglé, place au morceau</h2><p>Dans Feltro, sa propre partition suit le jeu et chaque note se vérifie en direct. Le morceau se découpe en passages, d’abord main par main. La note sur 100 de Récital dit où il en est, et il est acquis à 90 %. Rien n’est envoyé : partition et jeu restent sur l’ordinateur.</p><p>Pour vérifier la liaison en musique : <a href="${b}app/?morceau=ode-a-la-joie">essayer l’Ode à la joie</a>, c’est gratuit et sans compte.</p>` },
en: {
chemin: 'connect-korg-piano-computer/', lien: 'Connect a Korg piano to your computer', resume: 'On recent Windows 11, Korg asks you to remove its driver.',
titre: 'Connect a Korg piano to a computer: the driver', description: 'Korg piano on a PC: on Windows 11 24H2 or later, do not install the KORG USB-MIDI Driver, and remove it if present. Here are the steps.',
h1: 'How to connect a Korg piano to a computer', chapeau: `Run a cable from the piano’s USB port to the computer. On Windows 11 24H2 or later, do not install the KORG USB-MIDI Driver: Korg now asks you to remove it. Once your Korg is connected, Feltro shows the score you choose and waits for the right note.`,
corps: (b, lien) => `<h2>Which driver for your Windows</h2>
<p>Many older tutorials tell you to install the Korg driver. That no longer holds on an up to date PC, according to <a href="${KN}">Korg’s notice of 12 March 2026</a>. To see your version, type winver in the Start menu.</p>
${tableau(['Your version', 'KORG USB-MIDI Driver'], [['Windows 11 24H2, 25H2 or later', 'Do not install it, remove it if present'], ['Windows 10 or an earlier Windows 11', 'The Windows driver loads by itself; the Korg one is still an option']])}
<h2>Removing the old driver on Windows 11</h2>
<ol><li>In Installed apps, uninstall KORG USB-MIDI Driver Tools for Windows.</li><li>Unplug all Korg devices.</li><li>In Device Manager, show hidden devices.</li><li>Under Sound, video and game controllers, delete the Korg entries.</li><li>Restart, then plug the piano back in.</li></ol>
<p>Korg advises against its MIDI Driver Uninstall Utility, which can damage the new Windows MIDI system. The port may also get a new name, so select it again in your software.</p>
<h2>On an older Windows</h2>
<p>According to the <a href="${KM}">LP-380 manual</a>, the driver supplied with Windows lets only one program use the piano at a time. Close other music software and other MIDI tabs before opening a new one.</p>
<h2>Local Control</h2>
<p>It is on by default on the LP-380. Korg advises turning it off when the piano is the sound source for software that sends the notes back, or they sound twice. The setting depends on the model, so follow your manual.</p>
<h2>What about a Mac?</h2>
<p>The notice above only concerns Windows. For macOS, look at the download page for your model on the Korg site before installing anything.</p>
<h2>Check the link</h2>
<p>USB socket shapes vary, so look at yours before buying a <a href="${lien('cable')}">cable</a>. Once connected, open <a href="${b}app/">Feltro</a> in Chrome, Edge or Firefox and play. If no note arrives, work through <a href="${lien('depannage')}">piano not detected</a>.</p>
<p>For wireless, Windows does not yet handle Bluetooth MIDI in a simple way, see <a href="${lien('bluetooth')}">Bluetooth piano on a PC</a>.</p><h2>Driver sorted, on to the piece</h2><p>In Feltro your own score follows your playing and each note is checked live. The piece is split into passages, one hand at a time first. The Recital mark out of 100 shows where you stand, and the piece counts as learned at 90%. Nothing is sent: score and playing stay on your computer.</p><p>To check the link with real music: <a href="${b}app/?morceau=ode-a-la-joie">try Ode to Joy</a>, free and with no account.</p>` } },

{ cle: 'kawai', fr: {
chemin: 'brancher-piano-kawai-ordinateur/', lien: 'Brancher un piano Kawai à l’ordinateur', resume: 'Prise USB to HOST, et le piège du Bluetooth actif.',
titre: 'Brancher un piano Kawai à l’ordinateur en USB', description: 'Piano Kawai sur PC ou Mac : la prise USB to HOST, le câble, le pilote, et le Bluetooth MIDI qui peut couper le MIDI par USB.',
h1: 'Brancher un piano Kawai à l’ordinateur', chapeau: `La prise USB to HOST du piano se relie à l’ordinateur. Sur un système récent, il n’y a en général aucun pilote à installer. Une fois le Kawai branché, Feltro affiche la partition choisie et attend la bonne note.`,
corps: (b, lien) => `<h2>La prise et le câble</h2>
<p>Sur l’ES120, le mode d’emploi demande un câble USB « B vers A » : carré côté piano, rectangle plat côté ordinateur. Avec un ordinateur équipé seulement d’USB-C, il faut un câble B vers C, comme expliqué dans le guide du <a href="${lien('cable')}">câble USB</a>.</p>
<h2>Le pilote</h2>
<p>La <a href="${WF}">foire aux questions de Kawai aux États-Unis</a> répond qu’en général aucun pilote n’est nécessaire sous Windows et macOS récents. Voici l’ordre qu’elle suggère si le piano reste invisible.</p>
<ol><li>Mettre à jour le système de l’ordinateur.</li><li>Chercher un pilote propre au modèle sur le site officiel Kawai, et nulle part ailleurs.</li><li>Pour un vieux piano ou un vieux système, lire le mode d’emploi ou contacter Kawai.</li></ol>
<h2>Le piège du Bluetooth sur un KDP</h2>
<p>Le mode d’emploi allemand des KDP120 et KDP75 signale un point facile à rater : tant que le piano est relié à un appareil en Bluetooth MIDI, sa prise USB ne transmet plus le MIDI. Si le PC ne reçoit rien, il faut couper le Bluetooth de la tablette ou du téléphone qui traîne à côté, puis rallumer le piano.</p>
<p>Sur l’ES120, l’appli choisit le piano sous le nom ES120, et un seul appareil peut s’y relier à la fois.</p>
${tableau(['Symptôme', 'Première chose à regarder'], [['Aucune note sur le PC', 'Une tablette encore reliée en Bluetooth'], ['Piano absent de la liste', 'Câble, puis mises à jour du système'], ['Piano muet sous les doigts', 'Volume, casque branché, Local Control']])}
<h2>Local Control</h2>
<p>Ce réglage décide si les touches jouent le son interne. Mieux vaut le laisser activé, sauf si un logiciel renvoie les notes et qu’elles sonnent en double. S’il est resté coupé, le piano semble muet.</p>
<h2>Avant de chercher plus loin</h2>
<p>Fermer le logiciel, éteindre le piano, le rallumer avec le câble branché, puis relancer. Il faut aussi relever la référence exacte inscrite sur l’instrument : c’est elle qui donne le bon mode d’emploi.</p>
<h2>Tester</h2>
<p>Ouvrir <a href="${b}app/">Feltro</a> dans Chrome, Edge ou Firefox, autoriser le MIDI et jouer. Sans résultat, suivre les vérifications du guide <a href="${lien('depannage')}">piano non reconnu</a>.</p><h2>Après le branchement, la partition</h2><p>Feltro affiche en direct ce que le piano envoie, puis suit la partition. Au choix : Attends-moi pour déchiffrer, Au tempo pour le rythme, ou un passage main par main avec l’autre main jouée par l’ordinateur. Après la première ouverture, tout fonctionne hors ligne.</p><p>Pour entendre le résultat tout de suite : <a href="${b}app/?morceau=ode-a-la-joie">essayer l’Ode à la joie</a>, c’est gratuit et sans compte.</p>` },
en: {
chemin: 'connect-kawai-piano-computer/', lien: 'Connect a Kawai piano to your computer', resume: 'The USB to HOST socket, and the catch with active Bluetooth.',
titre: 'Connect a Kawai piano to a computer over USB', description: 'Kawai piano with a PC or Mac: the USB to HOST socket, the cable, drivers, and how Bluetooth MIDI can switch off MIDI over USB.',
h1: 'How to connect a Kawai piano to a computer', chapeau: `Run a cable from the piano’s USB to HOST socket to the computer. On a recent system there is usually no driver to install. Once your Kawai is connected, Feltro shows the score you choose and waits for the right note.`,
corps: (b, lien) => `<h2>Socket and cable</h2>
<p>For the ES120, the owner’s manual asks for a “B to A” USB cable: square at the piano, flat rectangle at the computer. If your computer only has USB-C, get a B to C cable, as explained in the <a href="${lien('cable')}">USB cable guide</a>.</p>
<h2>The driver</h2>
<p>Kawai’s <a href="${WF}">US help page</a> says that in most cases recent Windows and macOS need no driver. This is the order it suggests if the piano stays invisible.</p>
<ol><li>Update the computer’s operating system.</li><li>Look for a driver for your model on the official Kawai website, and nowhere else.</li><li>For an old piano or old system, check the manual or contact Kawai.</li></ol>
<h2>The Bluetooth catch on a KDP</h2>
<p>The German manual for the KDP120 and KDP75 notes something easy to miss: while the piano is linked to a device over Bluetooth MIDI, its USB socket no longer carries MIDI. If your PC receives nothing, turn Bluetooth off on any tablet or phone nearby, then restart the piano.</p>
<p>On the ES120, an app picks the piano under the name ES120, and only one device can be linked at a time.</p>
${tableau(['Symptom', 'First thing to check'], [['No notes on the PC', 'A tablet still linked over Bluetooth'], ['Piano missing from the list', 'Cable, then system updates'], ['Piano silent under your fingers', 'Volume, headphones, Local Control']])}
<h2>Local Control</h2>
<p>This setting decides whether the keys play the internal sound. Leave it on, unless software sends your notes back and they sound twice. If it was left off, the piano seems to be mute.</p>
<h2>Before digging further</h2>
<p>Close your software, switch the piano off, switch it back on with the cable plugged in, then start the software again. Also note the exact model name printed on the instrument: that is what leads you to the right manual.</p>
<h2>Test it</h2>
<p>Open <a href="${b}app/">Feltro</a> in Chrome, Edge or Firefox, allow MIDI and play. If nothing happens, run through the checks in <a href="${lien('depannage')}">piano not detected</a>.</p><h2>After the connection, the score</h2><p>Feltro shows live what the piano sends, then follows the score. Choose Wait for me to read through, In tempo for rhythm, or one passage hand by hand with the computer playing the other. After the first opening, everything works offline.</p><p>To see the result straight away: <a href="${b}app/?morceau=ode-a-la-joie">try Ode to Joy</a>, free and with no account.</p>` } },

{ cle: 'cable', fr: {
chemin: 'cable-usb-piano-ordinateur/', lien: 'Quel câble USB entre piano et ordinateur', resume: 'Choisir le câble d’après la forme des deux prises.',
titre: 'Quel câble USB entre un piano numérique et un PC', description: 'Choisir le câble entre un piano numérique et un ordinateur d’après les prises : USB B, USB-C, micro, MIDI à 5 broches, et les faux amis.',
h1: 'Quel câble entre un piano numérique et un ordinateur', chapeau: `Le plus souvent, c’est un câble USB B vers A, celui des imprimantes. Avant d’acheter, il faut regarder les deux prises : la forme côté piano et la forme côté ordinateur décident de tout. Une fois le piano branché, Feltro affiche la partition choisie et attend la bonne note.`,
corps: (b, lien) => `<h2>Trouver la bonne prise sur le piano</h2>
<p>La bonne prise, derrière ou sous le clavier, est marquée USB TO HOST, USB COMPUTER ou simplement USB. La prise USB plate marquée TO DEVICE, ou prévue pour une clé, n’est pas la bonne.</p>
<h2>Le câble selon les deux prises</h2>
${tableau(['Sur le piano', 'Ordinateur avec USB-A (rectangle)', 'Ordinateur avec USB-C (ovale)'], [['USB B (presque carrée)', 'Câble A vers B', 'Câble C vers B'], ['USB-C', 'Câble A vers C', 'Câble C vers C'], ['Micro-USB (petite et plate)', 'Câble A vers micro-B', 'Câble C vers micro-B'], ['Deux ou trois ronds MIDI à 5 broches', 'Interface MIDI vers USB A', 'Interface MIDI vers USB C']])}
<h2>Les trois faux amis</h2>
<ul><li><strong>Le câble de recharge seule.</strong> Il rentre, le piano reste invisible. Il faut un câble de données.</li><li><strong>Le câble audio jack.</strong> Il transporte du son, pas les notes. Un logiciel ne saura pas quelles touches sont jouées.</li><li><strong>Le câble très long ou le hub fatigué.</strong> Yamaha, par exemple, demande <a href="${YG}">moins de 3 mètres</a>. Pour tester, branchement direct sur l’ordinateur.</li></ul>
<h2>Vérifier en deux minutes</h2>
<ol><li>Allumer le piano et brancher le câble.</li><li>Guetter le signal d’un nouvel appareil sur l’ordinateur.</li><li>Ouvrir un logiciel qui lit le MIDI et jouer une touche.</li></ol>
<p>Avec <a href="${b}app/">Feltro</a>, ouvert dans Chrome, Edge ou Firefox, la note jouée doit être entendue par l’appli. Si rien ne se passe, le test du guide <a href="${lien('depannage')}">piano non reconnu</a> dit où ça bloque.</p>
<h2>Ce que le câble ne règle pas</h2>
<p>Le câble USB fait circuler les notes. Il n’envoie pas forcément le son : en général, le piano continue de s’entendre par ses haut-parleurs ou par le casque branché dessus.</p>
<h2>Les réglages propres à chaque marque</h2>
<p>Pilote, ordre d’allumage et noms de ports changent d’un fabricant à l’autre : <a href="${lien('yamaha')}">Yamaha</a>, <a href="${lien('roland')}">Roland</a>, ou les guides Casio, Korg et Kawai dans la liste des guides.</p>
<p>Et sans piano numérique ? Un piano acoustique ne se branche pas par USB. Il faut passer par un micro.</p><h2>Un câble, puis sa partition</h2><p>Le bon câble en place, Feltro montre les notes en direct et fait suivre la partition, passage par passage et main par main, jusqu’à la note sur 100. Sans câble, il reste <a href="${lien('micro')}">le micro</a> ou les touches de l’ordinateur.</p><p>Même avant que le câble arrive : <a href="${b}app/?morceau=ode-a-la-joie">essayer l’Ode à la joie</a>, c’est gratuit et sans compte.</p>` },
en: {
chemin: 'usb-cable-digital-piano-computer/', lien: 'Which USB cable for piano and computer', resume: 'Pick the cable from the shape of the two sockets.',
titre: 'Which USB cable for a digital piano and a PC', description: 'Choose the cable between a digital piano and a computer from the sockets: USB B, USB-C, micro, 5-pin MIDI, and the look-alikes to avoid.',
h1: 'Which cable between a digital piano and a computer', chapeau: `Most often it is a USB B to A cable, the printer kind. Look at both sockets before buying: the shape on the piano and the shape on the computer decide everything. Once the piano is connected, Feltro shows the score you choose and waits for the right note.`,
corps: (b, lien) => `<h2>Find the right socket on the piano</h2>
<p>Look at the back or underneath for a socket marked USB TO HOST, USB COMPUTER or just USB. A flat USB socket marked TO DEVICE, or meant for a memory stick, is the wrong one.</p>
<h2>The cable for each pair of sockets</h2>
${tableau(['On the piano', 'Computer with USB-A (rectangle)', 'Computer with USB-C (oval)'], [['USB B (nearly square)', 'A to B cable', 'C to B cable'], ['USB-C', 'A to C cable', 'C to C cable'], ['Micro-USB (small and flat)', 'A to micro-B cable', 'C to micro-B cable'], ['Two or three round 5-pin MIDI sockets', 'MIDI interface to USB A', 'MIDI interface to USB C']])}
<h2>Three look-alikes that fail</h2>
<ul><li><strong>A charge-only cable.</strong> It fits, but the piano stays invisible. You need a data cable.</li><li><strong>A jack audio cable.</strong> It carries sound, not notes. Software cannot tell which keys you play.</li><li><strong>A very long cable or a tired hub.</strong> Yamaha, for instance, asks for <a href="${YG}">less than 3 metres</a>. Plug straight into the computer to test.</li></ul>
<h2>A two minute check</h2>
<ol><li>Switch the piano on and plug in the cable.</li><li>Listen for the computer announcing a new device.</li><li>Open software that reads MIDI and press a key.</li></ol>
<p>With <a href="${b}app/">Feltro</a>, open in Chrome, Edge or Firefox, the app should hear the note you play. If nothing happens, the test in <a href="${lien('depannage')}">piano not detected</a> shows where it stops.</p>
<h2>What the cable does not do</h2>
<p>The USB cable carries the notes. It does not necessarily carry sound: you will usually keep hearing the piano through its own speakers or through headphones plugged into it.</p>
<h2>Settings for your brand</h2>
<p>Drivers, power-on order and port names differ between makers: <a href="${lien('yamaha')}">Yamaha</a>, <a href="${lien('roland')}">Roland</a>, or the Casio, Korg and Kawai pages in the guide list.</p>
<p>No digital piano? An acoustic piano cannot be plugged in over USB. You have to use a microphone.</p><h2>One cable, then your score</h2><p>With the right cable in place, Feltro shows notes live and follows your score, passage by passage and hand by hand, up to a mark out of 100. Without a cable there is still <a href="${lien('micro')}">the microphone</a> or your computer keys.</p><p>Even before the cable arrives: <a href="${b}app/?morceau=ode-a-la-joie">try Ode to Joy</a>, free and with no account.</p>` } },

{ cle: 'bluetooth', fr: {
chemin: 'piano-bluetooth-midi-pc/', lien: 'Piano Bluetooth MIDI sur PC : ce qui marche', resume: 'Le sans fil sous Windows reste incertain, l’USB est plus sûr.',
titre: 'Piano Bluetooth MIDI sur PC : ce qui marche', description: 'MIDI Bluetooth entre un piano et un PC Windows : état réel en 2026, différence avec le Bluetooth audio, méthode sur Mac et conseil.',
h1: 'Relier un piano en Bluetooth à un ordinateur', chapeau: `Sous Windows, ce n’est pas encore simple, et rien ne garantit que le navigateur verra le piano. Pour travailler sans surprise, mieux vaut un câble USB. Une fois le piano branché en USB, Feltro affiche la partition choisie et attend la bonne note.`,
corps: (b, lien) => `<h2>D’abord, quel Bluetooth ?</h2>
<p>Beaucoup de pianos ont un Bluetooth qui ne sert qu’à diffuser de la musique dans leurs haut-parleurs. Le Bluetooth audio ne transmet aucune note. La fiche du piano doit mentionner Bluetooth MIDI.</p>
<h2>Où en est chaque système</h2>
${tableau(['Système', 'MIDI Bluetooth', 'Mon conseil'], [['Windows', 'Pas encore de prise en charge aboutie dans le nouveau système MIDI', 'USB'], ['macOS', 'Prévu par le système, dans Configuration audio et MIDI', 'Essayer, puis USB si ça accroche'], ['Navigateur sous Windows', 'Non vérifié', 'USB']])}
<h2>Windows</h2>
<p>Dans un <a href="${MS}">billet mis à jour le 30 avril 2026</a>, Microsoft écrit que son nouveau système MIDI n’a pas encore de vrai module Bluetooth MIDI, et qu’il viendra plus tard. En attendant, il renvoie au pilote Bluetooth MIDI de Korg, qui ne permet pas à plusieurs logiciels de partager le piano.</p>
<p>Voir le piano « associé » dans les réglages Windows ne prouve pas qu’un logiciel reçoit les notes. Je n’ai trouvé aucune confirmation officielle qu’un piano en Bluetooth apparaît dans Chrome sous Windows. Cette page sera fausse le jour où Windows l’aura fait : la date du billet est à vérifier.</p>
<h2>Mac</h2>
<p>La méthode est décrite par <a href="${AP}">Apple</a>. Les noms de menus ci-dessous sont ceux de la version anglaise.</p>
<ol><li>Ouvrir Audio MIDI Setup (Configuration audio et MIDI).</li><li>Dans le menu Window, choisir Show MIDI Studio.</li><li>Cliquer sur le bouton Configure Bluetooth.</li><li>Mettre le piano en mode d’association, puis cliquer sur Connect à côté de son nom.</li></ol>
<h2>En restant en USB</h2>
<p>Un seul câble règle la plupart des cas, voir <a href="${lien('cable')}">quel câble choisir</a>. <a href="${b}app/">Feltro</a> écoute un piano numérique en USB depuis Chrome, Edge ou Firefox. En cas de blocage, voir le guide <a href="${lien('depannage')}">piano non reconnu</a>.</p>
<p>Un piano déjà relié en sans fil à une tablette peut ne plus répondre en USB : c’est le cas de certains modèles <a href="${lien('kawai')}">Kawai</a>. Avant de tester, couper le Bluetooth.</p><h2>Ce que le câble permet</h2><p>En USB, Feltro affiche les notes en direct et la partition suit le jeu. Le morceau se travaille par passages, main droite, main gauche, puis les deux, et Récital le note sur 100. Sans liaison, les touches de l’ordinateur permettent déjà de découvrir ces modes.</p><p>Sans attendre le câble : <a href="${b}app/?morceau=ode-a-la-joie">essayer l’Ode à la joie</a>, c’est gratuit et sans compte.</p>` },
en: {
chemin: 'bluetooth-midi-piano-windows/', lien: 'Bluetooth MIDI piano on a PC: what works', resume: 'Wireless on Windows is still uncertain, USB is safer.',
titre: 'Bluetooth MIDI piano on Windows: what works', description: 'Bluetooth MIDI between a piano and a Windows PC: where it stands in 2026, how it differs from Bluetooth audio, the Mac steps and advice.',
h1: 'Connecting a piano to a computer over Bluetooth', chapeau: `On Windows it is not simple yet, and nothing guarantees your browser will see the piano. For practising without surprises, use a USB cable. Once the piano is connected by USB, Feltro shows the score you choose and waits for the right note.`,
corps: (b, lien) => `<h2>First, which Bluetooth?</h2>
<p>Many pianos have Bluetooth that only plays music through their speakers. Bluetooth audio sends no notes. Your piano’s specification needs to say Bluetooth MIDI.</p>
<h2>Where each system stands</h2>
${tableau(['System', 'Bluetooth MIDI', 'My advice'], [['Windows', 'No finished support in the new MIDI system yet', 'USB'], ['macOS', 'Built into the system, in Audio MIDI Setup', 'Try it, then USB if it stalls'], ['Browser on Windows', 'Not verified', 'USB']])}
<h2>Windows</h2>
<p>In a <a href="${MS}">post updated on 30 April 2026</a>, Microsoft says its new MIDI system does not yet have a proper Bluetooth MIDI part, and that one will come later. Meanwhile it points to Korg’s Bluetooth MIDI driver, which does not let several programs share the piano.</p>
<p>Seeing the piano “paired” in Windows settings does not prove that software receives the notes. I found no official confirmation that a Bluetooth piano shows up in Chrome on Windows. This page will be out of date once Windows adds it, so check the date of that post.</p>
<h2>Why a cable is the safer choice</h2>
<p>With USB there is no pairing, no flat battery on a helper device and no extra bridge program to set up. If something fails, you only have the socket, the cable and the software to check.</p>
<h2>Mac</h2>
<p>The method is described by <a href="${AP}">Apple</a>.</p>
<ol><li>Open Audio MIDI Setup.</li><li>In the Window menu, choose Show MIDI Studio.</li><li>Click the Configure Bluetooth button.</li><li>Put the piano in pairing mode, then click Connect next to its name.</li></ol>
<h2>If you stay with USB</h2>
<p>A single cable solves most cases, see <a href="${lien('cable')}">which cable to choose</a>. <a href="${b}app/">Feltro</a> listens to a digital piano over USB from Chrome, Edge or Firefox. If you get stuck, follow <a href="${lien('depannage')}">piano not detected</a>.</p>
<p>A piano already linked wirelessly to a tablet may stop answering over USB: that is the case on some <a href="${lien('kawai')}">Kawai</a> models. Turn Bluetooth off before testing.</p><h2>What the cable gives you</h2><p>Over USB, Feltro shows notes live and the score follows your playing. The piece is practised in passages, right hand, left hand, then both, and Recital marks it out of 100. With no connection, your computer keys already let you try these modes.</p><p>No need to wait for the cable: <a href="${b}app/?morceau=ode-a-la-joie">try Ode to Joy</a>, free and with no account.</p>` } },
];
