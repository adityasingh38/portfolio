(function () {
  function borderWidthOf(el) {
    if (!el) return 0;
    const cs = getComputedStyle(el);
    return Math.max(
      parseFloat(cs.borderTopWidth) || 0,
      parseFloat(cs.borderRightWidth) || 0,
      parseFloat(cs.borderBottomWidth) || 0,
      parseFloat(cs.borderLeftWidth) || 0
    );
  }

  function setupButton(root) {
    if (root.dataset.arbInit === '1') return;
    root.dataset.arbInit = '1';

    const pill = root.querySelector('.arb-pill');
    const text = root.querySelector('.arb-text');
    const slot = root.querySelector('.arb-slot');
    const badge = root.querySelector('.arb-badge');
    const arrow = root.querySelector('.arb-arrow');
    const stroke = root.querySelector('.arb-stroke');
    if (!pill || !badge || !arrow || !slot) return;

    const side = root.dataset.arbSide === 'right' ? 'right' : 'left';
    const isLeft = side === 'left';
    const restAngle = parseFloat(root.dataset.arbRestAngle || '0') || 0;
    const hoverAngle = parseFloat(root.dataset.arbHoverAngle || '0') || 0;
    const isNav = root.classList.contains('arb-nav');
    const desiredBadge = parseFloat(root.dataset.arbBadgeSize || (isNav ? '24' : '36'));
    const desiredIcon = parseFloat(root.dataset.arbIconSize || (isNav ? '14' : '20'));
    const inset = parseFloat(root.dataset.arbInset || '0') || 0;

    let hovered = false;
    let metrics = { hoverScale: 1, hoverX: 0 };

    function measure() {
      const w = pill.offsetWidth;
      const h = pill.offsetHeight;
      if (!w || !h) return;

      const bWidth = borderWidthOf(stroke);
      const radius = Math.min(w, h) / 2;
      pill.style.borderRadius = radius + 'px';
      if (stroke) stroke.style.borderRadius = (radius + bWidth) + 'px';

      const room = Math.min(h, w) - 2 * inset;
      if (room <= 0) return;
      const badgeSize = Math.min(desiredBadge, room);
      const rb = badgeSize / 2;

      const rawCx = slot.offsetLeft + slot.offsetWidth / 2;
      const cy = slot.offsetTop + slot.offsetHeight / 2;
      const fromEdge = Math.max(inset + rb, radius);
      const cx = Math.min(Math.max(rawCx, fromEdge), w - fromEdge);

      const far = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));
      const coverD = Math.ceil(2 * far * 1.02);
      const arrowSize = Math.min(desiredIcon, Math.floor(badgeSize / Math.SQRT2));

      metrics = {
        hoverScale: badgeSize > 0 ? coverD / badgeSize : 1,
        hoverX: w / 2 - cx,
      };

      badge.style.width = badgeSize + 'px';
      badge.style.height = badgeSize + 'px';
      badge.style.left = cx + 'px';
      badge.style.right = 'auto';
      badge.style.top = cy + 'px';
      badge.style.marginLeft = -rb + 'px';
      badge.style.marginTop = -rb + 'px';

      arrow.style.width = arrowSize + 'px';
      arrow.style.height = arrowSize + 'px';
      arrow.style.fontSize = arrowSize + 'px';
      arrow.style.marginLeft = (-arrowSize / 2) + 'px';
      arrow.style.marginTop = (-arrowSize / 2) + 'px';
      arrow.style.left = cx + 'px';
      arrow.style.top = cy + 'px';
      arrow.style.right = 'auto';

      if (!hovered) {
        badge.style.transform = 'scale(1)';
        arrow.style.transform = `translateX(0px) rotate(${restAngle}deg)`;
        if (text) text.style.transform = 'translateX(0px)';
      } else {
        badge.style.transform = `scale(${metrics.hoverScale})`;
        arrow.style.transform = `translateX(${metrics.hoverX}px) rotate(${hoverAngle}deg)`;
        if (text) text.style.transform = `translateX(${isLeft ? 8 : -8}px)`;
      }
    }

    function pressTo(s) {
      pill.style.transform = `scale(${s})`;
      if (stroke) stroke.style.transform = `scale(${s})`;
    }

    pill.addEventListener('pointerenter', () => {
      hovered = true;
      badge.style.transform = `scale(${metrics.hoverScale})`;
      arrow.style.transform = `translateX(${metrics.hoverX}px) rotate(${hoverAngle}deg)`;
      if (text) text.style.transform = `translateX(${isLeft ? 8 : -8}px)`;
    });

    pill.addEventListener('pointerleave', () => {
      hovered = false;
      badge.style.transform = 'scale(1)';
      arrow.style.transform = `translateX(0px) rotate(${restAngle}deg)`;
      if (text) text.style.transform = 'translateX(0px)';
      pressTo(1);
    });

    pill.addEventListener('pointerdown', () => pressTo(0.97));
    pill.addEventListener('pointerup', () => pressTo(1));
    pill.addEventListener('pointercancel', () => pressTo(1));

    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(pill);
      ro.observe(slot);
    }
    window.addEventListener('resize', measure, { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(measure);
    }
  }

  function initAll() {
    document.querySelectorAll('.arb-root').forEach(setupButton);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
  window.initArrowRevealButtons = initAll;
})();
