const nameButton = document.querySelector('.hero-name');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let nameAnimation;

nameButton.addEventListener('click', () => {
  nameAnimation?.cancel();
  const frames = reducedMotion.matches
    ? [{ opacity: 1 }, { opacity: 0.65 }, { opacity: 1 }]
    : [
        { transform: 'translateY(0) rotate(0deg)' },
        { transform: 'translateY(-8px) rotate(-3deg)', offset: 0.28 },
        { transform: 'translateY(2px) rotate(2deg)', offset: 0.65 },
        { transform: 'translateY(0) rotate(0deg)' }
      ];

  nameAnimation = nameButton.animate(frames, {
    duration: reducedMotion.matches ? 250 : 520,
    easing: 'ease-in-out'
  });
});
