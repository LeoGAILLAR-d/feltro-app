// Film de l'accueil : un clic le lance avec le son. Sans ce script, les commandes du navigateur suffisent.
(() => {
  const film = document.getElementById('film'), video = film.querySelector('video'), bouton = film.querySelector('button');
  const voir = () => { film.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); video.muted = false; video.volume = 1; video.controls = true; bouton.hidden = true; video.play().catch(() => {}); video.focus({ preventScroll: true }); };
  video.controls = false;
  bouton.hidden = false;
  bouton.onclick = voir;
  document.getElementById('voir-film').onclick = (e) => { e.preventDefault(); voir(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) video.pause(); });
  // À la fin, l'affiche et le grand bouton reviennent.
  video.onended = () => { document.fullscreenElement && document.exitFullscreen(); video.controls = false; video.load(); bouton.hidden = false; };
})();
