(function () {
  const html = document.documentElement;
  const navbar = document.querySelector('.tori-navbar');
  const menuBtn = document.querySelector('.tori-menu-btn');
  const drawer = document.getElementById('tori-nav-drawer');
  const pageWrap = document.querySelector('.tori-page-wrap');
  const contentWrap = document.querySelector('.tori-content-wrap');

  if (!menuBtn || !drawer || !pageWrap || !contentWrap) return;

  let isOpen = false;
  let savedScroll = 0;
  let closeTimer = null;

  function markCurrentLink() {
    const path = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    drawer.querySelectorAll('.tori-navlink').forEach((a) => {
      const href = (a.getAttribute('href') || '').toLowerCase();
      if (!href || href.startsWith('http') || href.startsWith('mailto:') || href.includes('#')) {
        a.removeAttribute('aria-current');
        return;
      }
      if (href === path) {
        a.setAttribute('aria-current', 'page');
      } else {
        a.removeAttribute('aria-current');
      }
    });
  }

  function updateNavbarContrast() {
    if (!navbar) return;
    if (isOpen) {
      navbar.classList.remove('is-light-bg');
      return;
    }
    const probeY = 48;
    const darkSections = document.querySelectorAll('[data-nav-dark]');
    let overDark = false;
    darkSections.forEach((sec) => {
      const r = sec.getBoundingClientRect();
      if (r.top <= probeY && r.bottom >= probeY) overDark = true;
    });
    navbar.classList.toggle('is-light-bg', !overDark);
  }

  let lenisHooked = false;
  function ensureLenisHook() {
    if (lenisHooked) return;
    if (window.__toriLenis && typeof window.__toriLenis.on === 'function') {
      window.__toriLenis.on('scroll', updateNavbarContrast);
      lenisHooked = true;
    }
  }

  function computeOpenTransform() {
    const vw = window.innerWidth;
    const isMobile = vw < 768;
    const marginX = isMobile ? 32 : 64;
    const scale = vw > 0 ? Math.max(0.75, (vw - marginX) / vw) : 0.95;

    const dr = drawer.getBoundingClientRect();
    let dropY = dr.bottom > 0 ? dr.bottom + (isMobile ? 28 : 72) : (isMobile ? 430 : 350);
    dropY = Math.min(Math.max(dropY, isMobile ? 360 : 280), window.innerHeight * 0.72);
    return { scale, dropY };
  }

  function openMenu() {
    if (isOpen) return;
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    isOpen = true;
    savedScroll = window.scrollY || document.documentElement.scrollTop || 0;

    if (window.__toriLenis && typeof window.__toriLenis.stop === 'function') {
      try { window.__toriLenis.stop(); } catch (_) {}
    }

    html.classList.add('cominvi-bg');
    document.body.classList.add('cominvi-menu-open');
    document.body.style.overflow = 'hidden';

    pageWrap.classList.add('is-animating', 'is-open');
    contentWrap.style.marginTop = -savedScroll + 'px';
    pageWrap.style.transform = 'translate3d(0px, 0px, 0px) scale(1)';

    // Force layout before animating down & scaling into preview card
    void pageWrap.offsetWidth;

    html.setAttribute('data-menu-open', 'true');
    drawer.setAttribute('aria-hidden', 'false');
    menuBtn.setAttribute('aria-expanded', 'true');
    menuBtn.setAttribute('aria-label', 'close menu');
    updateNavbarContrast();

    const { scale, dropY } = computeOpenTransform();
    requestAnimationFrame(() => {
      pageWrap.style.transform = `translate3d(0px, ${Math.round(dropY)}px, 0px) scale(${scale.toFixed(5)})`;
    });
  }

  function finishClose(scrollTarget, afterEl) {
    pageWrap.classList.remove('is-open', 'is-animating');
    pageWrap.style.removeProperty('transform');
    pageWrap.style.removeProperty('border-radius');
    contentWrap.style.removeProperty('margin-top');

    html.classList.remove('cominvi-bg');
    document.body.style.removeProperty('overflow');
    document.body.classList.remove('cominvi-menu-open');

    const target = typeof scrollTarget === 'number' ? scrollTarget : savedScroll;
    window.scrollTo(0, target);
    if (window.__toriLenis) {
      try {
        if (typeof window.__toriLenis.resize === 'function') window.__toriLenis.resize();
        window.__toriLenis.scrollTo(target, { immediate: true });
        window.__toriLenis.start();
      } catch (_) {}
    }
    updateNavbarContrast();
    window.dispatchEvent(new Event('resize'));

    if (afterEl) {
      ensureLenisHook();
      requestAnimationFrame(() => {
        const destY = Math.max(0, Math.round(afterEl.getBoundingClientRect().top + window.scrollY));
        if (window.__toriLenis && typeof window.__toriLenis.scrollTo === 'function') {
          if (typeof window.__toriLenis.resize === 'function') window.__toriLenis.resize();
          window.__toriLenis.scrollTo(destY, {
            onComplete: () => updateNavbarContrast(),
          });
        } else {
          window.scrollTo({ top: destY, behavior: 'smooth' });
        }
        updateNavbarContrast();
        setTimeout(updateNavbarContrast, 300);
        setTimeout(updateNavbarContrast, 1250);
      });
    }
  }

  function closeMenu(scrollTarget, afterEl) {
    if (!isOpen) return;
    isOpen = false;
    html.setAttribute('data-menu-open', 'false');
    drawer.setAttribute('aria-hidden', 'true');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'open menu');

    pageWrap.classList.add('is-animating');
    pageWrap.style.borderRadius = '0px';
    pageWrap.style.transform = 'translate3d(0px, 0px, 0px) scale(1)';

    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    closeTimer = setTimeout(() => {
      closeTimer = null;
      if (!isOpen) finishClose(scrollTarget, afterEl);
    }, reduce ? 10 : 880);
  }

  menuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (isOpen) closeMenu();
    else openMenu();
  });

  pageWrap.addEventListener('click', (e) => {
    if (isOpen) {
      e.preventDefault();
      e.stopPropagation();
      closeMenu();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) closeMenu();
  });

  drawer.querySelectorAll('a[href]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const href = a.getAttribute('href') || '';
      const hashIdx = href.indexOf('#');
      if (hashIdx === -1) return;
      const pagePart = href.slice(0, hashIdx);
      const currPage = location.pathname.split('/').pop() || 'index.html';
      const isSamePage = !pagePart || pagePart === currPage || (pagePart === 'index.html' && (currPage === '' || currPage === 'index.html'));
      const hash = href.slice(hashIdx);
      if (!isSamePage || hash.length < 2) return;
      const targetEl = document.querySelector(hash);
      if (!targetEl) return;

      e.preventDefault();
      closeMenu(savedScroll, targetEl);
    });
  });

  window.addEventListener('resize', () => {
    if (isOpen) {
      const { scale, dropY } = computeOpenTransform();
      pageWrap.style.transform = `translate3d(0px, ${Math.round(dropY)}px, 0px) scale(${scale.toFixed(5)})`;
    }
    updateNavbarContrast();
  }, { passive: true });

  window.addEventListener('scroll', updateNavbarContrast, { passive: true });
  window.addEventListener('load', () => {
    ensureLenisHook();
    updateNavbarContrast();
  });
  window.addEventListener('hashchange', updateNavbarContrast);
  ensureLenisHook();
  window.addEventListener('DOMContentLoaded', () => {
    ensureLenisHook();
    updateNavbarContrast();
    requestAnimationFrame(() => {
      ensureLenisHook();
      updateNavbarContrast();
    });
  });
  markCurrentLink();
  updateNavbarContrast();
  requestAnimationFrame(() => {
    ensureLenisHook();
    updateNavbarContrast();
    if (navbar) navbar.classList.add('nav-ready');
  });
})();
