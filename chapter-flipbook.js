(() => {
  const grid = document.querySelector('#chapter-pages');
  const toolbar = document.querySelector('.chapter-view');
  const pages = [...grid.querySelectorAll(':scope > .project')];
  const toggle = toolbar.querySelector('.chapter-toggle');
  const controls = toolbar.querySelector('.chapter-controls');
  const status = toolbar.querySelector('.chapter-status');
  const turns = [...controls.querySelectorAll('[data-page-step]')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let open = false;
  let current = 0;
  let animation = null;

  function render() {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Back to grid' : 'View as flipbook';
    controls.hidden = !open;
    grid.classList.toggle('is-flipbook', open);

    pages.forEach((page, index) => {
      const inactive = open && index !== current;
      page.inert = inactive;
      if (inactive) page.setAttribute('aria-hidden', 'true');
      else page.removeAttribute('aria-hidden');
    });

    if (open) {
      status.textContent = `Chapter ${current + 1} of ${pages.length}`;
      turns.forEach(button => {
        const destination = current + Number(button.dataset.pageStep);
        button.setAttribute('aria-disabled', String(destination < 0 || destination >= pages.length));
      });
    }
  }

  async function turn(step) {
    const destination = current + step;
    if (!open || animation || destination < 0 || destination >= pages.length) return;
    if (reducedMotion.matches || !pages[current].animate) {
      current = destination;
      render();
      return;
    }

    const options = { duration: 250, easing: 'ease-in-out', fill: 'both' };
    const outgoing = pages[current].animate([
      { transform: 'rotateY(0deg)', filter: 'brightness(1)' },
      { transform: `rotateY(${-step * 88}deg)`, filter: 'brightness(.78)' }
    ], options);
    animation = outgoing;
    try {
      await outgoing.finished;
      if (animation !== outgoing) return;
      current = destination;
      render();
      outgoing.cancel();

      const incoming = pages[current].animate([
        { transform: `rotateY(${step * 88}deg)`, filter: 'brightness(.78)' },
        { transform: 'rotateY(0deg)', filter: 'brightness(1)' }
      ], options);
      animation = incoming;
      await incoming.finished;
      if (animation === incoming) {
        incoming.cancel();
        animation = null;
      }
    } catch (error) {
      if (error.name !== 'AbortError') throw error;
    }
  }

  toggle.addEventListener('click', () => {
    animation?.cancel();
    animation = null;
    open = !open;
    render();
  });

  for (const button of turns) {
    button.addEventListener('click', () => turn(Number(button.dataset.pageStep)));
  }

  toolbar.addEventListener('keydown', event => {
    if (!open || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    turn(event.key === 'ArrowRight' ? 1 : -1);
  });

  toolbar.hidden = false;
})();
