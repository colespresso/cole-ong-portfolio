const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

for (const panel of document.querySelectorAll('.product-grid .product-shot')) {
  const image = panel.querySelector('img');
  const effect = document.createElement('div');
  effect.className = 'product-grab-effect';
  effect.setAttribute('aria-hidden', 'true');
  effect.dataset.kind = image.dataset.grabEffect;
  panel.append(effect);

  const positions = {
    droplets: [[13,17],[11,23],[17,30],[15,37],[18,44],[21,51],[20,57],[23,66],[25,75],[26,84],[30,91],[88,15],[86,22],[83,29],[84,35],[80,42],[82,48],[78,55],[77,61],[76,69],[73,77],[73,84],[70,92]],
    sparkles: [[3,13],[12,7],[21,3],[32,1],[49,4],[66,5],[85,7],[98,13],[98,25],[98,40],[98,55],[98,70],[98,88],[97,98],[77,98],[57,98],[38,98],[20,98],[3,97],[2,84],[2,70],[2,55],[2,39],[2,25],[21,20],[21,45],[21,72],[21,92]]
  };

  for (const [index, [left, top]] of (positions[effect.dataset.kind] ?? []).entries()) {
    const detail = document.createElement('i');
    detail.style.left = `${left}%`;
    detail.style.top = `${top}%`;
    detail.style.setProperty('--size', `${3 + (index * 7) % 8}px`);
    detail.style.animationDelay = `${((index * 17) % 28) / 20}s`;
    effect.append(detail);
  }

  let lensFrame = 0;
  let lensCanvas, lensContext, lensShape;
  if (effect.dataset.kind === 'lenses') {
    lensCanvas = document.createElement('canvas');
    lensCanvas.width = 920;
    lensCanvas.height = 343;
    lensContext = lensCanvas.getContext('2d');
    lensShape = new Path2D(
      'M134 53 C161 46 228 49 252 61 C281 72 282 89 277 121 C273 154 268 179 257 191 C244 204 224 203 202 198 C164 192 146 173 139 145 C132 121 123 72 134 53 Z ' +
      'M376 93 C380 80 392 74 405 71 C413 81 429 106 439 115 C445 121 456 122 461 113 C454 99 438 82 428 67 C455 63 505 63 535 75 C565 85 576 105 579 133 C584 160 583 203 569 221 C556 239 519 238 488 234 C448 229 417 212 401 186 C382 154 367 115 376 93 Z'
    );
    effect.append(lensCanvas);
  }

  function activateEffect() {
    if (reduceMotion.matches) return;
    effect.classList.add('is-held');
    if (!lensContext) return;
    const start = performance.now();
    function tint(now) {
      const clear = (1 - Math.cos((now - start) * 2 * Math.PI / 2600)) / 2;
      lensContext.clearRect(0, 0, 920, 343);
      lensContext.drawImage(image, 0, 0, 920, 343);
      lensContext.globalCompositeOperation = 'destination-out';
      lensContext.globalAlpha = clear * .96;
      lensContext.fill(lensShape);
      lensContext.globalAlpha = 1;
      lensContext.globalCompositeOperation = 'source-over';
      image.classList.add('has-live-lenses');
      lensFrame = requestAnimationFrame(tint);
    }
    lensFrame = requestAnimationFrame(tint);
  }

  function deactivateEffect() {
    cancelAnimationFrame(lensFrame);
    image.classList.remove('has-live-lenses');
    effect.classList.remove('is-held');
  }

  let x = 0, y = 0, limitX = 0, limitY = 0;
  let frame = 0, drag = null, moved = false, seen = false, entered = false;
  let width = 0, height = 0;
  const clamp = (value, limit) => Math.min(limit, Math.max(0, value));

  function render() {
    const transform = `translate(${x}px, ${y}px)`;
    image.style.transform = transform;
    effect.style.transform = transform;
  }

  function measure() {
    if (!image.naturalWidth || !panel.clientWidth || !panel.clientHeight) return;
    cancelAnimationFrame(frame);
    const progress = limitX ? x / limitX : .5;
    const scale = Math.min(panel.clientWidth * .86 / image.naturalWidth,
      panel.clientHeight * .86 / image.naturalHeight);
    width = image.naturalWidth * scale;
    height = image.naturalHeight * scale;
    effect.style.width = `${width}px`;
    effect.style.height = `${height}px`;
    limitX = panel.clientWidth - width;
    limitY = panel.clientHeight - height;
    Object.assign(image.style, {
      inset: '0 auto auto 0',
      width: `${width}px`,
      height: `${height}px`,
      touchAction: 'pan-y',
      userSelect: 'none',
      cursor: drag ? 'grabbing' : 'grab'
    });
    x = clamp(progress * limitX, limitX);
    y = drag ? clamp(y, limitY) : limitY - (moved ? 0 : panel.clientHeight * .07);
    render();
    enter();
  }

  function enter() {
    if (entered || !seen || !width || drag) return;
    entered = true;
    if (reduceMotion.matches) return;
    moved = true;
    y = 0;
    render();
    drop();
  }

  function drop() {
    drag = null;
    deactivateEffect();
    image.style.cursor = 'grab';
    if (reduceMotion.matches) {
      y = limitY;
      render();
      return;
    }
    let velocity = 0;
    let previous = performance.now();
    function fall(now) {
      const dt = Math.min(.032, (now - previous) / 1000);
      previous = now;
      velocity += 1500 * dt;
      y += velocity * dt;
      if (y >= limitY) {
        y = limitY;
        velocity *= -.25;
        if (Math.abs(velocity) < 45) {
          frame = 0;
          render();
          return;
        }
      }
      render();
      frame = requestAnimationFrame(fall);
    }
    frame = requestAnimationFrame(fall);
  }

  image.draggable = false;
  image.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag || !image.naturalWidth) return;
    event.preventDefault();
    cancelAnimationFrame(frame);
    entered = true;
    render();
    const bounds = panel.getBoundingClientRect();
    drag = { id: event.pointerId, x: event.clientX - bounds.left - x,
      y: event.clientY - bounds.top - y };
    image.setPointerCapture(event.pointerId);
    image.style.cursor = 'grabbing';
    activateEffect();
  });
  image.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const bounds = panel.getBoundingClientRect();
    x = clamp(event.clientX - bounds.left - drag.x, limitX);
    y = clamp(event.clientY - bounds.top - drag.y, limitY);
    moved = true;
    render();
  });
  for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    image.addEventListener(eventName, event => {
      if (drag?.id === event.pointerId) {
        moved = true;
        drop();
      }
    });
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        seen = true;
        observer.disconnect();
        enter();
      }
    }, { threshold: .25 });
    observer.observe(panel);
  } else {
    seen = true;
  }
  image.addEventListener('load', measure);
  new ResizeObserver(measure).observe(panel);
  measure();
}
