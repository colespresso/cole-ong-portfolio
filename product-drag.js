const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

for (const panel of document.querySelectorAll('.product-grid .product-shot')) {
  const image = panel.querySelector('img');
  let x = 0, y = 0, limitX = 0, limitY = 0;
  let frame = 0, drag = null, moved = false, seen = false, entered = false;
  let angle = 0, width = 0, height = 0;
  const clamp = (value, limit) => Math.min(limit, Math.max(0, value));

  function render() {
    const sin = Math.abs(Math.sin(angle));
    const cos = Math.abs(Math.cos(angle));
    const rotatedWidth = width * cos + height * sin;
    const rotatedHeight = width * sin + height * cos;
    const scale = Math.min(1, panel.clientWidth / rotatedWidth, panel.clientHeight / rotatedHeight);
    const half = rotatedWidth * scale / 2;
    const centerX = Math.max(half, Math.min(panel.clientWidth - half, x + width / 2));
    const bottom = Math.max(rotatedHeight * scale, y + height);
    const centerY = Math.min(panel.clientHeight, bottom) - rotatedHeight * scale / 2;
    image.style.transform = `translate(${centerX - width / 2}px, ${centerY - height / 2}px) rotate(${angle}rad) scale(${scale})`;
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
      touchAction: 'none',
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

  function drop(tip = 0) {
    drag = null;
    image.style.cursor = 'grab';
    if (reduceMotion.matches) {
      y = limitY;
      angle = tip;
      render();
      return;
    }
    let velocity = 0;
    let landedAt;
    let previous = performance.now();
    function fall(now) {
      const dt = Math.min(.032, (now - previous) / 1000);
      previous = now;
      velocity += 1500 * dt;
      y += velocity * dt;
      if (y >= limitY) {
        y = limitY;
        landedAt ??= now;
        velocity *= -.25;
        if (Math.abs(velocity) < 45 && (!tip || now - landedAt >= 380)) {
          angle = tip;
          frame = 0;
          render();
          return;
        }
      }
      if (tip && landedAt !== undefined) {
        const progress = Math.min(1, (now - landedAt) / 380);
        angle = tip * (1 - (1 - progress) ** 3);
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
    angle = 0;
    render();
    const bounds = panel.getBoundingClientRect();
    drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x: event.clientX - bounds.left - x,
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
        const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
        const direction = event.clientX < drag.startX ? -1 : 1;
        drop(typeCanTip(event.type, distance) ? direction * Math.PI / 2 : 0);
      }
    });
  }
  function typeCanTip(type, distance) {
    return type === 'pointerup' && distance >= 12;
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
