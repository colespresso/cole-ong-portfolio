const stage = document.querySelector('.phone-stage');
const handset = stage.querySelector('.phone-handset');
const canvas = stage.querySelector('canvas');
const context = canvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const angle = -Math.PI / 10;

if (context) {
  let width, height, homeX, homeY, x, y;
  let velocityX = 0, velocityY = 0, frame = 0, lastTime = 0;
  let drag = null;

  function draw() {
    handset.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${angle}rad)`;
    const attachment = handset.offsetWidth * .45;
    const endX = x + Math.cos(angle) * attachment;
    const endY = y + Math.sin(angle) * attachment;
    const anchorY = homeY + Math.sin(angle) * attachment;
    const dx = endX - width;
    const dy = endY - anchorY;
    const distance = Math.hypot(dx, dy);
    const restingLength = width - homeX - Math.cos(angle) * attachment;
    const extension = Math.max(0, Math.min(1, (distance - restingLength) / (width * .17)));
    const coil = Math.min(10, restingLength * .105) * (1 - extension);

    context.clearRect(0, 0, width, height);
    context.beginPath();
    context.moveTo(width, anchorY);
    for (let step = 1; step <= 144; step++) {
      const t = step / 144;
      const wave = Math.sin(t * 14 * Math.PI) * coil * Math.min(1, t * 12, (1 - t) * 12);
      context.lineTo(width + dx * t - dy / distance * wave, anchorY + dy * t + dx / distance * wave);
    }
    context.lineJoin = 'round';
    context.strokeStyle = '#616e81';
    context.lineWidth = 5;
    context.stroke();
    context.strokeStyle = '#adb8c7';
    context.lineWidth = 3;
    context.stroke();
    context.strokeStyle = '#f3f7fc';
    context.lineWidth = 1;
    context.stroke();
  }

  function measure() {
    const box = stage.getBoundingClientRect();
    width = box.width;
    height = box.height;
    const pixelRatio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    homeX = width * .59;
    homeY = height * .47;
    if (!drag) { x = homeX; y = homeY; }
    draw();
  }

  function spring(time) {
    const dt = Math.min(.024, (time - lastTime) / 1000);
    lastTime = time;
    velocityX += ((homeX - x) * 158 - velocityX * 19) * dt;
    velocityY += ((homeY - y) * 158 - velocityY * 19) * dt;
    x += velocityX * dt;
    y += velocityY * dt;
    if (Math.hypot(homeX - x, homeY - y) < .3 && Math.hypot(velocityX, velocityY) < 4) {
      x = homeX;
      y = homeY;
      frame = 0;
      draw();
      return;
    }
    draw();
    frame = requestAnimationFrame(spring);
  }

  function release() {
    drag = null;
    velocityX = velocityY = 0;
    if (reducedMotion.matches) {
      x = homeX;
      y = homeY;
      draw();
      return;
    }
    lastTime = performance.now();
    frame = requestAnimationFrame(spring);
  }

  handset.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag) return;
    cancelAnimationFrame(frame);
    drag = { id: event.pointerId, offsetX: event.clientX - x, offsetY: event.clientY - y };
    handset.setPointerCapture(event.pointerId);
  });

  handset.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    const inset = handset.offsetWidth * .46;
    x = Math.max(inset, Math.min(width - inset - 8, event.clientX - drag.offsetX));
    y = Math.max(38, Math.min(height - 38, event.clientY - drag.offsetY));
    draw();
  });

  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    handset.addEventListener(type, event => {
      if (event.pointerId === drag?.id) release();
    });
  }

  handset.addEventListener('click', event => {
    if (event.detail !== 0 || drag || reducedMotion.matches) return;
    cancelAnimationFrame(frame);
    x = Math.max(handset.offsetWidth * .46, homeX - width * .2);
    y = homeY;
    draw();
    release();
  });

  measure();
  stage.dataset.ready = 'true';
  handset.disabled = false;
  if ('ResizeObserver' in window) {
    new ResizeObserver(measure).observe(stage);
  } else {
    window.addEventListener('resize', measure);
  }
}
