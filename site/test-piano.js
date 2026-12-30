(() => {
  const fr = document.documentElement.lang === 'fr', $ = (i) => document.getElementById(i);
  const NOMS = fr ? ['Do', 'Do dièse', 'Ré', 'Mi bémol', 'Mi', 'Fa', 'Fa dièse', 'Sol', 'Sol dièse', 'La', 'Si bémol', 'Si'] : ['C', 'C sharp', 'D', 'E flat', 'E', 'F', 'F sharp', 'G', 'G sharp', 'A', 'B flat', 'B'];
  const M = fr ? {
    absent: "Ce navigateur ne sait pas lire un piano MIDI. Essayer avec Chrome, Edge ou Firefox sur un ordinateur.", refus: "L'accès MIDI est refusé. Cliquer sur l'icône à gauche de l'adresse, autoriser les appareils MIDI, puis recharger la page.",
    vide: "Aucun piano trouvé. Une fois branché et allumé, il apparaîtra ici.", joue: 'Jouer une note.', recu: (n) => `Note reçue : ${n}`, vus: 'Appareils vus par le navigateur',
  } : {
    absent: 'This browser cannot read a MIDI piano. Try Chrome, Edge or Firefox on a computer.', refus: 'MIDI access is blocked. Click the icon to the left of the address, allow MIDI devices, then reload the page.',
    vide: 'No piano found. Plug it in and turn it on: it will appear here by itself.', joue: 'Play a note.', recu: (n) => `Note received: ${n}`, vus: 'Devices seen by the browser',
  };
  $('tester').onclick = async () => {
    const dire = (s) => { $('resultat').textContent = s; };
    if (!navigator.requestMIDIAccess) return dire(M.absent);
    let acces;
    try { acces = await navigator.requestMIDIAccess(); } catch { return dire(M.refus); }
    $('tester').hidden = true;
    const recevoir = ({ data: [etat, note, force] }) => { if ((etat & 0xf0) === 0x90 && force) dire(M.recu(`${NOMS[note % 12]} ${Math.floor(note / 12) - (fr ? 2 : 1)}`)); };
    let avant = -1;
    const lister = () => {
      const entrees = [...acces.inputs.values()].filter((e) => e.state === 'connected');
      for (const e of entrees) e.onmidimessage = recevoir;
      $('appareils').replaceChildren(...entrees.map((e) => Object.assign(document.createElement('li'), { textContent: e.name || 'MIDI' })));
      $('vus').textContent = entrees.length ? M.vus : '';
      if (entrees.length !== avant) dire(entrees.length ? M.joue : M.vide);
      avant = entrees.length;
    };
    acces.onstatechange = lister;
    lister();
  };
})();
