const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

for (const panel of document.querySelectorAll('.product-grid .product-shot')) {
  const image = panel.querySelector('img');
  let x = 0, y = 0, limitX = 0, limitY = 0;
  let frame = 0, drag = null, moved = false, seen = false, entered = false;
  let width = 0, height = 0;
  const clamp = (value, limit) => Math.min(limit, Math.max(0, value));

  function render() {
    image.style.transform = `translate(${x}px, ${y}px)`;
  }

  function measure() {
    if (!image.naturalWidth || !panel.clientWidth || !panel.clientHeight) return;
    cancelAnimationFrame(frame);
    const progress = limitX ? x / limitX : .5;
    const scale = Math.min(panel.clientWidth * .86 / image.naturalWidth,
      panel.clientHeight * .86 / image.naturalHeight);
    width = image.naturalWidth * scale;
    height = image.naturalHeight * scale;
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
