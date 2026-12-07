(function () {
  // Track cursor position in viewport coordinates
  let cursorX = window.innerWidth / 2;
  let cursorY = window.innerHeight * 0.7; // default: looking slightly downward into page
  let rafId = 0;

  // Maximum travel as percentage of the pupil's own width and height.
  // In the SVG (1024x1024), eye white rx=143, ry=174.
  // The pupil is width=14% (rx=71.7), height=17% (ry=87).
  // Using pure percentages in CSS translate(calc(-50% + X%), calc(-50% + Y%))
  // guarantees consistent eye travel across all sizes (34px navbar, 280px hero, footer)
  // and is completely unaffected by parent CSS scale transforms.
  const maxTravelPercentX = 48;
  const maxTravelPercentY = 52;

  function updateEyes() {
    rafId = 0;
    const mascots = document.querySelectorAll('.mascot');
    if (!mascots.length) return;

    mascots.forEach(mascot => {
      const rect = mascot.getBoundingClientRect();
      // Skip if invisible or zero-sized
      if (rect.width === 0 || rect.height === 0) return;

      const pupils = mascot.querySelectorAll('.mascot-pupil');
      if (!pupils.length) return;

      pupils.forEach(pupil => {
        const isLeft = pupil.classList.contains('left');
        // Eye centers relative to mascot box based on SVG coordinates:
        // Left eye: cx=317/1024 = 30.96%, Right eye: cx=677/1024 = 66.11%, cy=597/1024 = 58.30%
        const eyeCenterX = rect.left + rect.width * (isLeft ? 0.3096 : 0.6611);
        const eyeCenterY = rect.top + rect.height * 0.5830;

        const dx = cursorX - eyeCenterX;
        const dy = cursorY - eyeCenterY;
        const dist = Math.hypot(dx, dy);

        let movePercentX = 0;
        let movePercentY = 0;

        if (dist > 1) {
          const angle = Math.atan2(dy, dx);
          // Reach smoothly increases as cursor moves away (full travel at >= 25px away)
          const reach = Math.min(1, Math.max(0, dist / 25));
          movePercentX = Math.cos(angle) * maxTravelPercentX * reach;
          movePercentY = Math.sin(angle) * maxTravelPercentY * reach;
        }

        const tx = -50 + movePercentX;
        const ty = -50 + movePercentY;
        pupil.style.transform = `translate(${tx.toFixed(2)}%, ${ty.toFixed(2)}%)`;
      });
    });
  }

  function scheduleUpdate() {
    if (!rafId) {
      rafId = requestAnimationFrame(updateEyes);
    }
  }

  function onPointer(e) {
    if (typeof e.clientX === 'number' && typeof e.clientY === 'number') {
      cursorX = e.clientX;
      cursorY = e.clientY;
      scheduleUpdate();
    }
  }

  function onTouch(e) {
    if (e.touches && e.touches[0]) {
      cursorX = e.touches[0].clientX;
      cursorY = e.touches[0].clientY;
      scheduleUpdate();
    }
  }

  // Multi-tier pointer tracking (window, document, and pointer events)
  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('mousemove', onPointer, { passive: true });
  document.addEventListener('pointermove', onPointer, { passive: true });
  document.addEventListener('mousemove', onPointer, { passive: true });
  window.addEventListener('touchmove', onTouch, { passive: true });
  window.addEventListener('touchstart', onTouch, { passive: true });

  // Update on scroll, resize, and layout changes
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate, { passive: true });

  // Initial draw once DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateEyes);
  } else {
    updateEyes();
  }

  // Warm-up passes after page loads and layout settles
  window.addEventListener('load', updateEyes, { once: true });
  setTimeout(updateEyes, 100);
  setTimeout(updateEyes, 500);
})();
