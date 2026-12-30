// Juste après une mise en ligne, un fichier de l'appli peut manquer quelques secondes : la page se recharge au lieu de rester bloquée.
addEventListener('error', (e) => (e.message || e.target.type === 'module') && setTimeout(() => {
  const n = Number(sessionStorage.departs || 0);
  if ('pret' in document.documentElement.dataset || n >= 5) return;
  sessionStorage.departs = n + 1;
  location.reload();
}, 3000), true);
