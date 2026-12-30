// Film de l'accueil, dans l'écran de l'ordinateur. Téléphone : l'image reste, rien n'est téléchargé.
(() => {
  const film = document.getElementById('film'), video = film.querySelector('video'), [lecture, son] = film.querySelectorAll('button');
  const large = matchMedia('(min-width: 701px)'), dire = (b, i) => { b.textContent = b.dataset[i ? 'b' : 'a']; };
  const jouer = () => { video.src ||= video.dataset.src; video.play().catch(() => {}); };
  video.onplay = () => { film.classList.add('vu'); dire(lecture, 1); };
  video.onpause = () => dire(lecture, 0);
  video.onvolumechange = () => dire(son, !video.muted);
  lecture.onclick = () => (video.paused ? jouer() : video.pause());
  // Le son repart du début : la musique commence au piano seul.
  son.onclick = () => { video.muted = !video.muted; if (!video.muted) { video.currentTime = 0; jouer(); } };
  const ouvrir = () => { film.hidden = !large.matches; if (film.hidden) video.pause(); else if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData) jouer(); };
  large.onchange = ouvrir;
  ouvrir();
})();
