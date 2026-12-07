(() => {
  const canvas = document.getElementById('heroHalftone');
  if (!canvas) return;

  const stage = canvas.parentElement;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const palette = ['#F2F3EC', '#F1DED3', '#F3B9A6', '#FF8969', '#FF5436'];
  const cell = 13.5;
  const rotation = Math.SQRT1_2;
  let width = 0;
  let height = 0;
  let visible = false;
  let frame = 0;
  let lastDraw = 0;
  let pointer = { x: 0, y: 0, targetX: 0, targetY: 0, strength: 0, targetStrength: 0 };

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function resize() {
    const bounds = stage.getBoundingClientRect();
    width = Math.round(bounds.width);
    height = Math.round(bounds.height);
    if (!width || !height) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pointer.x = pointer.targetX = width / 2;
    pointer.y = pointer.targetY = height / 2;
    draw(0);
  }

  function draw(time) {
    if (!width || !height) return;
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, width, height);

    const phase = reducedMotion.matches ? 0 : time * 0.00022;
    const reach = (width + height) * rotation / 2 + cell;
    const lensSize = Math.min(width, height) * 0.26;
    const lensSquare = lensSize * lensSize;

    for (let gy = -reach; gy <= reach; gy += cell) {
      for (let gx = -reach; gx <= reach; gx += cell) {
        const x = width / 2 + (gx - gy) * rotation;
        const y = height / 2 + (gx + gy) * rotation;
        if (x < -cell || x > width + cell || y < -cell || y > height + cell) continue;

        const nx = x / width;
        const ny = y / height;
        const flow = Math.sin(nx * 8.2 + phase) * Math.cos(ny * 6.4 - phase * 0.8);
        const fold = Math.sin((nx + ny) * 9.5 - phase * 0.7);
        const tone = clamp(0.48 + flow * 0.36 + fold * 0.19, 0, 1);
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const lens = pointer.strength * Math.exp(-(dx * dx + dy * dy) / lensSquare);
        const radius = Math.min(cell * 0.56, 0.5 + Math.pow(tone, 1.35) * 5.4 + lens * 4.1);
        const shade = Math.min(palette.length - 1, Math.floor(clamp(tone - lens * 0.35, 0, 1) * palette.length));

        ctx.fillStyle = palette[shade];
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function tick(time) {
    frame = 0;
    if (!visible || document.hidden || reducedMotion.matches) return;
    if (time - lastDraw >= 32) {
      lastDraw = time;
      pointer.x += (pointer.targetX - pointer.x) * 0.28;
      pointer.y += (pointer.targetY - pointer.y) * 0.28;
      pointer.strength += (pointer.targetStrength - pointer.strength) * 0.25;
      draw(time);
    }
    frame = requestAnimationFrame(tick);
  }

  function start() {
    if (!frame && visible && !document.hidden && !reducedMotion.matches) {
      frame = requestAnimationFrame(tick);
    }
  }

  window.addEventListener('pointermove', (event) => {
    if (!finePointer.matches || reducedMotion.matches) return;
    const bounds = stage.getBoundingClientRect();
    const inside = event.clientX >= bounds.left && event.clientX <= bounds.right
      && event.clientY >= bounds.top && event.clientY <= bounds.bottom;
    pointer.targetStrength = inside ? 1 : 0;
    if (!inside) return;
    pointer.targetX = event.clientX - bounds.left;
    pointer.targetY = event.clientY - bounds.top;
  }, { passive: true });

  window.addEventListener('blur', () => {
    pointer.targetStrength = 0;
  });

  document.addEventListener('visibilitychange', start);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      pointer.strength = pointer.targetStrength = 0;
      draw(0);
    } else {
      start();
    }
  });

  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
    else if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }, { threshold: 0.05 }).observe(stage);
})();
