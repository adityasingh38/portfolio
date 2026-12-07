// Shared Extrafazant Dynamic Expanding Ribbon Transition
// Handles both smooth in-page anchor jumps (#...) and cross-page navigation (./download.html <-> ./index.html).
(function () {
  const wipe = document.querySelector('.tally-page-wipe');
  const path = wipe && wipe.querySelector('.transition__svg path');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!wipe || !path) return;

  const length = path.getTotalLength();
  const gap = length + 2000;
  let busy = false;
  let activeTimeline = null;

  function applyRibbon(start, end, width) {
    const clampedStart = Math.max(0, Math.min(1, start));
    const clampedEnd = Math.max(clampedStart, Math.min(1, end));
    const dash = (clampedEnd - clampedStart) * length;

    if (dash <= 0.5 || width <= 0.5) {
      path.style.opacity = '0';
      path.style.strokeWidth = '0px';
      path.style.strokeDasharray = `0 ${gap.toFixed(2)}`;
      path.style.strokeDashoffset = `${(-clampedStart * length).toFixed(2)}`;
      return;
    }

    path.style.opacity = '1';
    path.style.strokeWidth = `${width.toFixed(2)}px`;
    path.style.strokeDasharray = `${dash.toFixed(2)} ${gap.toFixed(2)}`;
    path.style.strokeDashoffset = `${(-clampedStart * length).toFixed(2)}`;
  }

  if (document.documentElement.classList.contains('tally-intro-wipe-pending')) {
    applyRibbon(0, 1, 360);
  } else {
    applyRibbon(0, 0, 0);
  }

  function jumpTo(target, hash) {
    window.scrollTo({ top: target, behavior: 'instant' });
    if (hash && location.hash !== hash) history.pushState(null, '', hash);
  }

  function transitionTo(target, hash) {
    if (busy) return;
    if (reducedMotion.matches || typeof gsap === 'undefined') {
      jumpTo(target, hash);
      return;
    }
    if (activeTimeline) activeTimeline.kill();
    busy = true;
    wipe.classList.add('is-active');

    const state = { start: 0, end: 0, width: 50 };
    applyRibbon(state.start, state.end, state.width);

    const tl = gsap.timeline({
      onUpdate: () => applyRibbon(state.start, state.end, state.width),
      onComplete: () => {
        applyRibbon(1, 1, 0);
        wipe.classList.remove('is-active');
        activeTimeline = null;
        busy = false;
      }
    });
    activeTimeline = tl;

    tl.to(state, { end: 1, duration: 0.72, ease: 'power1.inOut' }, 0);
    tl.to(state, { width: 360, duration: 0.56, ease: 'power1.inOut' }, 0.16);
    tl.call(() => jumpTo(target, hash), null, '+=0.03');
    tl.to(state, { start: 1, width: 40, duration: 0.85, ease: 'power1.inOut' });
  }

  function transitionToUrl(href) {
    if (busy) return;
    if (reducedMotion.matches || typeof gsap === 'undefined') {
      window.location.href = href;
      return;
    }
    if (activeTimeline) activeTimeline.kill();
    busy = true;
    wipe.classList.add('is-active');
    if (typeof window.playBenchoClick === 'function') window.playBenchoClick('tap');

    const state = { start: 0, end: 0, width: 50 };
    applyRibbon(state.start, state.end, state.width);

    const tl = gsap.timeline({
      onUpdate: () => applyRibbon(state.start, state.end, state.width),
      onComplete: () => {
        try { sessionStorage.setItem('tallyPageWipePending', '1'); } catch (_) {}
        window.location.href = href;
      }
    });
    activeTimeline = tl;

    tl.to(state, { end: 1, duration: 0.62, ease: 'power1.inOut' }, 0);
    tl.to(state, { width: 360, duration: 0.48, ease: 'power1.inOut' }, 0.14);
  }

  function revealInitialPage() {
    const root = document.documentElement;
    if (!root.classList.contains('tally-intro-wipe-pending')) return;
    if (reducedMotion.matches || typeof gsap === 'undefined') {
      root.classList.remove('tally-intro-wipe-pending');
      applyRibbon(0, 0, 0);
      window.dispatchEvent(new CustomEvent('tally:revealed'));
      return;
    }
    if (activeTimeline) activeTimeline.kill();
    busy = true;
    wipe.classList.add('is-active');

    const state = { start: 0, end: 1, width: 360 };
    applyRibbon(state.start, state.end, state.width);
    root.classList.remove('tally-intro-wipe-pending');

    const tl = gsap.timeline({
      onUpdate: () => applyRibbon(state.start, state.end, state.width),
      onComplete: () => {
        applyRibbon(1, 1, 0);
        wipe.classList.remove('is-active');
        activeTimeline = null;
        busy = false;
        window.dispatchEvent(new CustomEvent('tally:revealed'));
      }
    });
    activeTimeline = tl;

    tl.to(state, { start: 1, width: 40, duration: 0.72, ease: 'power1.inOut' });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => requestAnimationFrame(revealInitialPage), { once: true });
  } else {
    requestAnimationFrame(revealInitialPage);
  }

  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      if (activeTimeline) { activeTimeline.kill(); activeTimeline = null; }
      busy = false;
      document.documentElement.classList.remove('tally-intro-wipe-pending');
      wipe.classList.remove('is-active');
      applyRibbon(0, 0, 0);
    }
  });

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const hashLink = event.target.closest('a[href^="#"]');
    if (hashLink) {
      const hash = hashLink.getAttribute('href');
      const destination = hash === '#' ? document.body : document.getElementById(hash.slice(1));
      if (!destination) return;
      event.preventDefault();
      const navBottom = document.querySelector('.nav-wrap')?.getBoundingClientRect().bottom || 0;
      const target = hash === '#' ? 0 : Math.max(0, destination.getBoundingClientRect().top + window.scrollY - navBottom - 20);
      if (event.detail === 0) {
        jumpTo(target, hash);
        return;
      }
      transitionTo(target, hash);
      return;
    }

    const pageLink = event.target.closest('a[href]');
    if (!pageLink || pageLink.hasAttribute('download')) return;
    const targetAttr = (pageLink.getAttribute('target') || '').toLowerCase();
    if (targetAttr && targetAttr !== '_self') return;
    const rawHref = pageLink.getAttribute('href') || '';
    if (!rawHref || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:') || rawHref.startsWith('javascript:')) return;

    let resolved;
    try {
      resolved = new URL(rawHref, window.location.href);
    } catch (_) {
      return;
    }
    if (resolved.origin !== window.location.origin) return;
    if (resolved.pathname === window.location.pathname && resolved.search === window.location.search) return;

    event.preventDefault();
    transitionToUrl(resolved.href);
  });

  window.tallyPageTransition = transitionTo;
})();
