(() => {
  const grid = document.querySelector('#chapter-pages');
  const toolbar = document.querySelector('.chapter-view');
  const pages = [...grid.querySelectorAll(':scope > .project')];
  const toggle = toolbar.querySelector('.chapter-toggle');
  const controls = toolbar.querySelector('.chapter-controls');
  const status = toolbar.querySelector('.chapter-status');
  const playback = toolbar.querySelector('.chapter-playback');
  const turns = [...controls.querySelectorAll('[data-page-step]')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const pageTime = 8000;

  let open = false;
  let playing = !reducedMotion.matches;
  let onScreen = !('IntersectionObserver' in window);
  let hovering = false;
  let heldPointer = null;
  let current = 0;
  let timer;
  let transition = null;

  function schedule() {
    clearTimeout(timer);
    if (!open || !playing || !onScreen || document.hidden || transition ||
        hovering || heldPointer !== null || grid.contains(document.activeElement)) return;
    timer = setTimeout(() => turn(1), pageTime);
  }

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
      playback.textContent = playing ? 'Pause autoplay' : 'Play autoplay';
    }
    schedule();
  }

  async function turn(step) {
    if (!open || transition) return;
    clearTimeout(timer);
    const destination = (current + step + pages.length) % pages.length;
    const outgoing = pages[current];
    const incoming = pages[destination];
    if (reducedMotion.matches || !outgoing.animate) {
      current = destination;
      render();
      return;
    }

    incoming.classList.add('chapter-under-page');
    outgoing.classList.add('chapter-turning-page');
    const origin = step > 0 ? 'left center' : 'right center';
    const angle = step > 0 ? -94 : 94;
    const motion = outgoing.animate([
      { transformOrigin: origin, transform: 'rotateY(0deg)', filter: 'brightness(1)' },
      { transformOrigin: origin, transform: `rotateY(${angle * .55}deg)`, filter: 'brightness(.92)', offset: .6 },
      { transformOrigin: origin, transform: `rotateY(${angle}deg)`, filter: 'brightness(.76)' }
    ], { duration: 680, easing: 'cubic-bezier(.42, .05, .3, 1)', fill: 'both' });
    transition = { motion, outgoing, incoming };
    try {
      await motion.finished;
      if (transition?.motion !== motion) return;
      current = destination;
      finishTurn();
      render();
    } catch (error) {
      if (error.name !== 'AbortError') throw error;
    }
  }

  function finishTurn() {
    if (!transition) return;
    const { motion, outgoing, incoming } = transition;
    transition = null;
    motion.cancel();
    outgoing.classList.remove('chapter-turning-page');
    incoming.classList.remove('chapter-under-page');
  }

  toggle.addEventListener('click', () => {
    finishTurn();
    open = !open;
    render();
  });

  playback.addEventListener('click', () => {
    playing = !playing;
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

  grid.addEventListener('pointerenter', event => {
    hovering = event.pointerType === 'mouse';
    schedule();
  });
  grid.addEventListener('pointerleave', () => {
    hovering = false;
    schedule();
  });
  grid.addEventListener('pointerdown', event => {
    if (!open) return;
    heldPointer = event.pointerId;
    schedule();
  }, true);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    window.addEventListener(type, event => {
      if (heldPointer !== event.pointerId) return;
      heldPointer = null;
      schedule();
    }, true);
  }
  grid.addEventListener('focusin', schedule);
  grid.addEventListener('focusout', () => queueMicrotask(schedule));
  document.addEventListener('visibilitychange', schedule);
  reducedMotion.addEventListener('change', event => {
    if (event.matches) {
      playing = false;
      finishTurn();
      render();
    }
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      schedule();
    }, { threshold: .15 });
    observer.observe(grid);
  }

  toolbar.hidden = false;
})();
