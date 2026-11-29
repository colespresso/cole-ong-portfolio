const stage = document.querySelector('.dance-stage');
const control = stage.querySelector('.dance-toggle');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

function setPlaying(playing) {
  stage.classList.toggle('is-playing', playing);
  control.textContent = playing ? 'Pause dance' : 'Play dance';
}

control.addEventListener('click', () => setPlaying(!stage.classList.contains('is-playing')));
motion.addEventListener('change', event => setPlaying(!event.matches));
setPlaying(!motion.matches);
control.hidden = false;
