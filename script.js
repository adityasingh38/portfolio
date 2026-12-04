(() => {
  "use strict";

  const PROJECT_DATA = {
    "tally-web": {
      badge: "CODING PROJECT",
      title: "Tally — Web & Receipts",
      year: "2026",
      stack: "React Native · On-device Parsing · Spending Insights",
      image: "./images/tally-website.jpg",
      alt: "Tally website showing receipt breakdown cards",
      desc: "A personal finance experience that turns supported bank and UPI transaction alerts into automatic entries, category budgets, and candid monthly spending verdicts—zero manual logging required.",
      links: [
        { label: "LIVE SITE ↗", href: "https://adityasingh38.github.io/tally/index.html", primary: true },
        { label: "GITHUB ↗", href: "https://github.com/adityasingh38/tally", primary: false }
      ]
    },
    "surge": {
      badge: "CODING PROJECT",
      title: "Surge",
      year: "2025",
      stack: "React Native · Node.js · Offline QR Payments",
      image: "./images/surge-site.jpg",
      alt: "Surge website showing offline payment messaging",
      desc: "Offline-first QR payments built for crowded live events and dead zones. Transactions are captured and cryptographically queued without cellular signal, then settled automatically when connectivity returns.",
      links: [
        { label: "LIVE SITE ↗", href: "https://trysurge.in/", primary: true }
      ]
    },
    "klik": {
      badge: "CODING PROJECT",
      title: "Klik",
      year: "2025–2026",
      stack: "Electron · React · MCP Catalog & Plugin Manager",
      image: "./images/klik-app.png",
      alt: "Klik desktop app browsing MCP servers",
      desc: "A desktop catalog and installer for discovering, configuring, and managing Model Context Protocol (MCP) servers, skills, and plugins across developer AI tools in one place.",
      links: [
        { label: "GITHUB ↗", href: "https://github.com/adityasingh38/klik", primary: true }
      ]
    }
  };

  const root = document.documentElement;
  const scrollViewport = document.getElementById("main-scroll");
  const archGrid = document.getElementById("arch-grid");
  const bgCanvas = document.getElementById("bg-canvas");
  const ctx = bgCanvas.getContext("2d");
  const wordArt = {
    hello: new Image(),
    taste: new Image()
  };
  wordArt.hello.src = "./images/hello-balloon.png";
  wordArt.taste.src = "./images/taste-balloon.png";

  const hud = document.querySelector(".hud");
  const hudClock = document.getElementById("hud-clock");
  const clockTime = document.getElementById("clock-time");
  const hudCoords = document.getElementById("hud-coords");
  const scrollRail = document.getElementById("scroll-rail");
  const scrollRailFill = document.getElementById("scroll-rail-fill");
  const mobileTopBtn = document.getElementById("mobile-top-btn");
  const mobileTopRing = document.getElementById("mobile-top-ring");

  const themeToggle = document.getElementById("theme-toggle");
  const drawerTheme = document.getElementById("drawer-theme");
  const soundToggle = document.getElementById("sound-toggle");
  const drawerSound = document.getElementById("drawer-sound");

  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const mobileDrawer = document.getElementById("mobile-drawer");

  const narrativeTrack = document.getElementById("narrative-track");
  const contactFooter = document.getElementById("contact");

  const projectModal = document.getElementById("project-modal");
  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalClose = document.getElementById("modal-close");
  const modalBadge = document.getElementById("modal-badge");
  const modalImg = document.getElementById("modal-img");
  const modalTitle = document.getElementById("modal-title");
  const modalYear = document.getElementById("modal-year");
  const modalStack = document.getElementById("modal-stack");
  const modalDesc = document.getElementById("modal-desc");
  const modalActions = document.getElementById("modal-actions");


  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // -----------------------------
  // 1. ARCHITECTURAL 3x3 GRID SVG
  // -----------------------------
  function drawArchGrid() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const pad = w >= 1024 ? 56.5 : 16.5;
    const inner = Math.max(100, w - pad * 2);
    const xs = w >= 1024
      ? [pad, pad + inner / 3, pad + (inner * 2) / 3, w - pad]
      : [pad, w / 2, w - pad];
    const ys = [Math.round(h * 0.333), Math.round(h * 0.68)];
    const gap = 12;

    archGrid.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const parts = [];

    // Vertical segmented hairlines
    xs.forEach(x => {
      const rx = Math.round(x) + 0.5;
      let yStart = 0;
      ys.forEach(y => {
        if (y - gap > yStart) {
          parts.push(`<line x1="${rx}" y1="${yStart}" x2="${rx}" y2="${y - gap}" stroke="rgba(255,255,255,0.1)" stroke-width="1"/>`);
        }
        yStart = y + gap;
      });
      if (h > yStart) {
        parts.push(`<line x1="${rx}" y1="${yStart}" x2="${rx}" y2="${h}" stroke="rgba(255,255,255,0.1)" stroke-width="1"/>`);
      }
    });

    // Horizontal segmented hairlines
    ys.forEach(y => {
      const ry = Math.round(y) + 0.5;
      let xStart = 0;
      xs.forEach(x => {
        const rx = Math.round(x) + 0.5;
        if (rx - gap > xStart) {
          parts.push(`<line x1="${xStart}" y1="${ry}" x2="${rx - gap}" y2="${ry}" stroke="rgba(255,255,255,0.1)" stroke-width="1"/>`);
        }
        xStart = rx + gap;
      });
      if (w > xStart) {
        parts.push(`<line x1="${xStart}" y1="${ry}" x2="${w}" y2="${ry}" stroke="rgba(255,255,255,0.1)" stroke-width="1"/>`);
      }
    });

    // + Crosshairs at intersections
    xs.forEach(x => {
      const rx = Math.round(x) + 0.5;
      ys.forEach(y => {
        const ry = Math.round(y) + 0.5;
        parts.push(`<line x1="${rx - 6}" y1="${ry}" x2="${rx + 6}" y2="${ry}" stroke="rgba(255,255,255,0.4)" stroke-width="1"/>`);
        parts.push(`<line x1="${rx}" y1="${ry - 6}" x2="${rx}" y2="${ry + 6}" stroke="rgba(255,255,255,0.4)" stroke-width="1"/>`);
      });
    });

    archGrid.innerHTML = parts.join("");
  }

  // -----------------------------
  // 2. THEME CYCLER (A / L / D)
  // -----------------------------
  const themeModes = ["A", "L", "D"];
  let themeIndex = 0;

  function applyTheme(mode) {
    const isLight = mode === "L";
    root.classList.toggle("light", isLight);
    root.classList.toggle("dark", !isLight);
    root.dataset.themeMode = mode;
    const label = `THEME[${mode}]`;
    themeToggle.textContent = label;
    drawerTheme.textContent = label;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", isLight ? "#fbfaf4" : "#0f1111");
  }

  function cycleTheme() {
    themeIndex = (themeIndex + 1) % themeModes.length;
    applyTheme(themeModes[themeIndex]);
    playClick(740);
  }

  [themeToggle, drawerTheme].forEach(el => {
    el.addEventListener("click", cycleTheme);
    el.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        cycleTheme();
      }
    });
  });

  // -----------------------------
  // 3. WEB AUDIO UI SOUND ENGINE
  // -----------------------------
  let soundOn = false;
  let audioCtx = null;
  const bgm = new Audio('./audio/bgm.mp3');
  bgm.loop = true;
  bgm.volume = 0.3;
  let soundAnimTimer = null;
  const soundFrames = ["[|]", "[/]", "[-]", "[\\]"];
  let soundFrameIdx = 0;

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume();
    }
  }

  function playClick(freq = 880) {
    if (!soundOn) return;
    ensureAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.6, now + 0.045);
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  function toggleSound() {
    soundOn = !soundOn;
    soundToggle.setAttribute("aria-pressed", String(soundOn));
    if (soundOn) {
      ensureAudio();
      bgm.play().catch(() => {});
      playClick(960);
      soundAnimTimer = window.setInterval(() => {
        soundFrameIdx = (soundFrameIdx + 1) % soundFrames.length;
        const text = `SOUND${soundFrames[soundFrameIdx]}`;
        soundToggle.textContent = text;
        drawerSound.textContent = text;
      }, 220);
    } else {
      bgm.pause();
      if (soundAnimTimer) {
        window.clearInterval(soundAnimTimer);
        soundAnimTimer = null;
      }
      soundToggle.textContent = "SOUND[|]";
      drawerSound.textContent = "SOUND[|]";
    }
  }

  [soundToggle, drawerSound].forEach(el => {
    el.addEventListener("click", toggleSound);
    el.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleSound();
      }
    });
  });

  document.querySelectorAll(".reticle, .work-card").forEach(el => {
    el.addEventListener("mouseenter", () => playClick(660));
  });

  // -----------------------------
  // 4. CLOCK & LIVE COORDINATES
  // -----------------------------
  let inFooter = false;

  function updateClock() {
    if (inFooter) {
      hudClock.textContent = "ADITYA © 2026";
      return;
    }
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    if (window.innerWidth >= 1024) {
      hudClock.innerHTML = `IST IN <span id="clock-time">${hh}:${mm}</span>`;
    } else {
      hudClock.innerHTML = `<span id="clock-time">${hh}:${mm}</span>`;
    }
  }

  updateClock();
  window.setInterval(updateClock, 15000);

  let pointerX = window.innerWidth * 0.5;
  let pointerY = window.innerHeight * 0.5;
  let smoothX = pointerX;
  let smoothY = pointerY;

  window.addEventListener("pointermove", e => {
    pointerX = e.clientX;
    pointerY = e.clientY;
    const px = String(Math.round(pointerX)).padStart(4, "0");
    const py = String(Math.round(pointerY)).padStart(4, "0");
    hudCoords.textContent = `${px} X ${py} Y`;
  }, { passive: true });

  // -----------------------------
  // 5. NAVIGATION & DRAWER
  // -----------------------------
  function scrollToSection(id) {
    const el = document.getElementById(id);
    if (!el) return;
    playClick(820);
    closeMobileDrawer();
    if (window.portfolioLenis && !reducedMotion) {
      window.portfolioLenis.scrollTo(el, { lerp: 0.1 });
    } else {
      el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    }
  }

  document.querySelectorAll("[data-scroll-to]").forEach(btn => {
    btn.addEventListener("click", e => {
      e.preventDefault();
      scrollToSection(btn.dataset.scrollTo);
    });
  });

  mobileTopBtn.addEventListener("click", () => scrollToSection("top"));

  function closeMobileDrawer() {
    mobileDrawer.hidden = true;
    mobileDrawer.setAttribute("aria-hidden", "true");
    mobileMenuBtn.setAttribute("aria-expanded", "false");
    mobileMenuBtn.setAttribute("aria-label", "Open menu");
  }

  mobileMenuBtn.addEventListener("click", () => {
    const open = mobileMenuBtn.getAttribute("aria-expanded") === "true";
    playClick(760);
    if (open) {
      closeMobileDrawer();
    } else {
      mobileDrawer.hidden = false;
      mobileDrawer.setAttribute("aria-hidden", "false");
      mobileMenuBtn.setAttribute("aria-expanded", "true");
      mobileMenuBtn.setAttribute("aria-label", "Close menu");
    }
  });

  // -----------------------------
  // 6. SCROLL-DRIVEN TELEMETRY
  // -----------------------------
  let narrativeProgress = 0;
  const workSection = document.getElementById("selected-work");
  let curlAmount = 0;
  let lastCurlTime;
  let lastCurlScroll;

  function updateProjectCurl(now, scrollTop, height) {
    if (reducedMotion) return;
    const delta = Math.min(0.1, Math.max(1 / 240, (now - (lastCurlTime ?? now)) / 1000));
    const velocity = Math.abs(scrollTop - (lastCurlScroll ?? scrollTop)) / delta;
    lastCurlTime = now;
    lastCurlScroll = scrollTop;
    const top = workSection.offsetTop - scrollTop;
    const nearby = top < height * 1.25 && top + workSection.offsetHeight > -height * 0.25;
    const target = nearby ? Math.min(1, velocity / 800) : 0;
    const speed = target > curlAmount ? 0.025 : 0.175;
    const next = curlAmount + (target - curlAmount) * (1 - Math.exp(-delta / speed));
    if (next < 0.005) {
      if (curlAmount) {
        workSection.style.removeProperty("--card-curl");
        workSection.style.removeProperty("--card-curl-scale");
      }
      curlAmount = 0;
      return;
    }
    curlAmount = next;
    const strength = curlAmount * 0.06;
    const scale = 1 / (1 - strength);
    const left = [];
    const right = [];
    for (let i = 0; i <= 16; i++) {
      const y = i / 16;
      const centered = y * 2 - 1;
      const profile = 1 - Math.sqrt(Math.max(0, 1 - centered * centered));
      const half = 0.5 / ((1 - profile * strength) * scale);
      left.push(`${((0.5 - half) * 100).toFixed(3)}% ${(y * 100).toFixed(2)}%`);
      right.unshift(`${((0.5 + half) * 100).toFixed(3)}% ${(y * 100).toFixed(2)}%`);
    }
    workSection.style.setProperty("--card-curl", `polygon(${left.concat(right).join(",")})`);
    workSection.style.setProperty("--card-curl-scale", scale.toFixed(4));
  }

  function easeRange(start, end, value) {
    const progress = Math.max(0, Math.min(1, (value - start) / (end - start)));
    return progress * progress * (3 - 2 * progress);
  }

  function updateScrollState() {
    const top = scrollViewport.scrollTop;
    const maxScroll = Math.max(1, scrollViewport.scrollHeight - scrollViewport.clientHeight);
    const ratio = Math.max(0, Math.min(1, top / maxScroll));

    // Right rail & mobile ring
    const showScrollUI = top > 40;
    hud.classList.toggle("is-scrolled", top > window.innerHeight * 0.72);
    scrollRail.classList.toggle("is-visible", showScrollUI);
    mobileTopBtn.classList.toggle("is-visible", showScrollUI);
    scrollRailFill.setAttribute("y2", String(8 + ratio * 184));
    mobileTopRing.style.strokeDashoffset = String(125.6 * (1 - ratio));

    // Move the headline gently through the pinned scene.
    const trackTop = narrativeTrack.offsetTop;
    const trackRange = Math.max(1, narrativeTrack.offsetHeight - window.innerHeight);
    narrativeProgress = Math.max(0, Math.min(1, (top - trackTop) / trackRange));
    const scrollIntoScene = (top - trackTop) / Math.max(1, window.innerHeight);
    const titleOpacity = easeRange(-0.16, 0.04, scrollIntoScene) * (1 - easeRange(0.82, 1, narrativeProgress));
    narrativeTrack.style.setProperty("--narrative-title", titleOpacity);
    narrativeTrack.classList.toggle("is-lit", !reducedMotion && narrativeProgress >= 0.24);

    // Footer clock label morph
    const footerVisible = top + window.innerHeight * 0.55 >= contactFooter.offsetTop;
    if (footerVisible !== inFooter) {
      inFooter = footerVisible;
      updateClock();
    }
  }

  scrollViewport.addEventListener("scroll", updateScrollState, { passive: true });

  // -----------------------------
  // 7. CASE STUDY MODAL
  // -----------------------------
  function openProjectModal(id) {
    const item = PROJECT_DATA[id];
    if (!item) return;
    playClick(920);
    modalBadge.textContent = item.badge;
    modalImg.src = item.image;
    modalImg.alt = item.alt;
    modalTitle.textContent = item.title;
    modalYear.textContent = item.year;
    modalStack.textContent = item.stack;
    modalDesc.textContent = item.desc;
    modalActions.innerHTML = item.links
      .map(link => `<a class="${link.primary ? "is-primary" : ""}" href="${link.href}" target="_blank" rel="noopener noreferrer">${link.label}</a>`)
      .join("");
    projectModal.hidden = false;
    modalClose.focus();
  }

  function closeProjectModal() {
    if (projectModal.hidden) return;
    projectModal.hidden = true;
    modalImg.removeAttribute("src");
    playClick(620);
  }

  function addProjectPreview(card) {
    const media = card.querySelector(".card-media");
    const thumbnail = media.querySelector("img");
    const alternate = card.dataset.preview ? new Image() : null;
    const canvas = document.createElement("canvas");
    const preview = canvas.getContext("2d");
    if (!preview) return;
    const svgNamespace = "http://www.w3.org/2000/svg";
    const mask = document.createElementNS(svgNamespace, "svg");
    const clip = document.createElementNS(svgNamespace, "clipPath");
    const cells = document.createElementNS(svgNamespace, "path");
    clip.id = `live-reveal-${card.dataset.projectId}`;
    clip.setAttribute("clipPathUnits", "objectBoundingBox");
    clip.append(cells);
    mask.append(clip);
    mask.setAttribute("width", "0");
    mask.setAttribute("height", "0");
    mask.setAttribute("aria-hidden", "true");
    mask.style.position = "absolute";
    media.append(mask);
    canvas.className = "card-preview";
    canvas.setAttribute("aria-hidden", "true");
    media.append(canvas);

    let hovered = false;
    let focused = false;
    let progress = 0;
    let frame = 0;
    let previousTime = 0;
    let liveHero;
    let heroReady = false;
    let unloadHero;

    function sizeHero() {
      if (!liveHero) return;
      const width = document.documentElement.clientWidth;
      const height = document.documentElement.clientHeight;
      if (!width || !height) return;
      const scale = Math.min(media.clientWidth / width, media.clientHeight / height);
      liveHero.style.width = `${width}px`;
      liveHero.style.height = `${height}px`;
      liveHero.style.setProperty("--hero-scale", scale);
      liveHero.style.setProperty("--hero-left", `${(media.clientWidth - width * scale) / 2}px`);
      liveHero.style.setProperty("--hero-top", `${(media.clientHeight - height * scale) / 2}px`);
    }

    function showLiveHero(active) {
      if (!card.dataset.liveHero || reducedMotion) return;
      clearTimeout(unloadHero);
      if (active && !liveHero) {
        const iframe = document.createElement("iframe");
        iframe.className = "card-live-hero";
        iframe.title = `${thumbnail.alt.replace(/ logo$/, "")} live homepage preview`;
        iframe.tabIndex = -1;
        iframe.inert = true;
        iframe.setAttribute("aria-hidden", "true");
        iframe.setAttribute("sandbox", "allow-scripts");
        iframe.referrerPolicy = "no-referrer";
        iframe.style.setProperty("--hero-reveal", `url("#${clip.id}")`);
        iframe.addEventListener("load", () => {
          if (liveHero !== iframe) return;
          heroReady = true;
          canvas.hidden = true;
          if (hovered || focused) queuePreview();
        }, { once: true });
        liveHero = iframe;
        iframe.src = card.dataset.liveHero;
        media.append(iframe);
        sizeHero();
      }
      if (!liveHero) return;
      if (!active) {
        liveHero.classList.remove("is-visible", "is-settled");
        unloadHero = window.setTimeout(() => {
          liveHero.remove();
          liveHero = undefined;
          heroReady = false;
        }, 15000);
      }
    }

    function tileReveal(width, height, paintTile) {
      const cell = 18;
      const cx = width / 2;
      const cy = height / 2;
      const band = Math.min(125, Math.max(55, width * 0.18));
      const front = (0.5 - 0.5 * Math.cos(Math.PI * progress)) * (Math.hypot(cx, cy) + band);
      for (let y = cell / 2; y < height + cell / 2; y += cell) {
        for (let x = cell / 2; x < width + cell / 2; x += cell) {
          const size = cell * easeRange(0, band, front - Math.hypot(x - cx, y - cy));
          if (size > 0) paintTile(x - size / 2, y - size / 2, size);
        }
      }
    }

    function revealLiveHero() {
      const rect = liveHero.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return;
      if (progress < 1) {
        const paths = [];
        tileReveal(rect.width, rect.height, (x, y, size) => {
          paths.push(`M${(x / rect.width).toFixed(4)} ${(y / rect.height).toFixed(4)}h${(size / rect.width).toFixed(4)}v${(size / rect.height).toFixed(4)}h-${(size / rect.width).toFixed(4)}Z`);
        });
        cells.setAttribute("d", paths.join(""));
      }
      liveHero.classList.add("is-visible");
      liveHero.classList.toggle("is-settled", progress === 1);
    }

    function paint(now) {
      frame = 0;
      if (!hovered && !focused) return;
      if (!heroReady && (!alternate?.complete || !alternate.naturalWidth)) return;
      const delta = Math.min(40, now - (previousTime || now - 16)) / 420;
      previousTime = now;
      progress = reducedMotion ? 1 : Math.min(1, progress + delta);
      canvas.hidden = heroReady;
      if (heroReady) {
        revealLiveHero();
      } else {
        const width = media.clientWidth;
        const height = media.clientHeight;
        if (width < 1 || height < 1) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
          canvas.width = Math.round(width * dpr);
          canvas.height = Math.round(height * dpr);
        }
        preview.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
        preview.clearRect(0, 0, width, height);
        preview.save();
        if (progress < 1) {
          preview.beginPath();
          tileReveal(width, height, (x, y, size) => preview.rect(x, y, size, size));
          preview.clip();
        }
        const fit = Math.max(width / alternate.naturalWidth, height / alternate.naturalHeight);
        const imageWidth = alternate.naturalWidth * fit;
        const imageHeight = alternate.naturalHeight * fit;
        preview.drawImage(alternate, (width - imageWidth) / 2, (height - imageHeight) / 2, imageWidth, imageHeight);
        preview.restore();
      }
      if (progress < 1) frame = requestAnimationFrame(paint);
      else previousTime = 0;
    }

    function queuePreview() {
      if (!heroReady && card.dataset.liveHero && !reducedMotion) return;
      if (!heroReady && !alternate) return;
      if (!heroReady && !alternate.hasAttribute("src")) alternate.src = card.dataset.preview;
      if (!frame) frame = requestAnimationFrame(paint);
    }

    function updatePreview() {
      const active = hovered || focused;
      card.toggleAttribute("data-preview-active", active);
      showLiveHero(active);
      if (active) {
        queuePreview();
        return;
      }
      cancelAnimationFrame(frame);
      frame = previousTime = progress = 0;
      canvas.hidden = true;
    }

    canvas.hidden = true;
    alternate?.addEventListener("load", () => { if (hovered || focused) queuePreview(); });
    card.addEventListener("pointerenter", event => {
      if (event.pointerType === "touch") return;
      hovered = true;
      updatePreview();
    });
    card.addEventListener("pointerleave", () => { hovered = false; updatePreview(); });
    card.addEventListener("focusin", () => { focused = card.matches(":focus-visible") || !!card.querySelector(":focus-visible"); updatePreview(); });
    card.addEventListener("focusout", event => {
      if (card.contains(event.relatedTarget)) return;
      focused = false;
      updatePreview();
    });
    window.addEventListener("resize", () => {
      sizeHero();
      if (hovered || focused) queuePreview();
    });
  }

  document.querySelectorAll(".work-card").forEach(card => {
    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "button");
    addProjectPreview(card);
    card.addEventListener("click", e => {
      if (e.target.closest("a")) return;
      openProjectModal(card.dataset.projectId);
    });
    card.addEventListener("keydown", e => {
      if (e.target.closest("a")) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openProjectModal(card.dataset.projectId);
      }
    });
  });

  modalClose.addEventListener("click", closeProjectModal);
  modalBackdrop.addEventListener("click", closeProjectModal);

  window.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      closeProjectModal();
      closeMobileDrawer();
    }
  });

  // -----------------------------
  // 8. FULL-SCREEN INTERACTIVE CANVAS (CAUSTICS, 3D BALLOON TYPE, STICKERS, WARP WIPE)
  // -----------------------------
  const stickerFiles = {
    smiley: 's_06.png', star: 's_10.png', cursor: 's_08.png',
    heart: 's_05.png', stamp: 's_07.png', pill: 's_01.png', code: 's_09.png'
  };
  const stickerArt = Object.fromEntries(Object.entries(stickerFiles).map(([kind, file]) => {
    const img = new Image();
    img.src = `./images/stickers/${file}`;
    return [kind, img];
  }));
  const stickers = [
    { kind: "smiley", x: 0.78, y: 0.28, size: 32, vx: 0.00014, vy: 0.0001, rot: -0.14, depth: 1.1, minX: 0.54, maxX: 0.90, minY: 0.14, maxY: 0.56 },
    { kind: "star", x: 0.60, y: 0.17, size: 28, vx: -0.00012, vy: 0.00012, rot: 0.18, depth: 0.9, minX: 0.36, maxX: 0.86, minY: 0.12, maxY: 0.52 },
    { kind: "cursor", x: 0.87, y: 0.72, size: 44, vx: -0.0001, vy: -0.0001, rot: -0.12, depth: 1.3, minX: 0.68, maxX: 0.92, minY: 0.44, maxY: 0.82 },
    { kind: "heart", x: 0.44, y: 0.15, size: 26, vx: 0.00012, vy: 0.00008, rot: 0.12, depth: 0.85, minX: 0.24, maxX: 0.68, minY: 0.12, maxY: 0.46 },
    { kind: "stamp", x: 0.22, y: 0.22, size: 34, vx: 0.0001, vy: -0.00009, rot: -0.16, depth: 1.0, minX: 0.12, maxX: 0.46, minY: 0.14, maxY: 0.48 },
    { kind: "pill", x: 0.81, y: 0.46, size: 32, vx: -0.00013, vy: 0.0001, rot: 0.12, depth: 1.15, minX: 0.60, maxX: 0.90, minY: 0.18, maxY: 0.54 },
    { kind: "code", x: 0.56, y: 0.48, size: 28, vx: 0.00013, vy: -0.00009, rot: -0.1, depth: 0.95, minX: 0.38, maxX: 0.78, minY: 0.20, maxY: 0.54 }
  ];

  const pointerShell = new Path2D("M -38 -43 C -42 -45 -47 -41 -45 -36 L -18 43 C -16 49 -9 50 -6 43 L 5 14 Q 6 11 9 10 L 39 3 C 46 1 47 -6 40 -9 Z");
  const pointerFace = new Path2D("M -37 -39 Q -42 -41 -41 -36 L -14 41 Q -12 46 -10 41 L 1 12 Q 2 8 7 6 L 37 -1 Q 42 -3 38 -5 Z");
  const pointerGlint = new Path2D("M -38 -38 Q -24 -33 35 -7 Q 39 -5 38 -3");
  const dotTile = document.createElement("canvas");
  dotTile.width = dotTile.height = 15;
  const dotContext = dotTile.getContext("2d");
  dotContext.fillStyle = "#181f24";
  dotContext.fillRect(11, 7, 1.5, 1.5);
  const transitionDots = ctx.createPattern(dotTile, "repeat");
  const stickerLayer = document.createElement("canvas");
  stickerLayer.width = stickerLayer.height = 112;
  const stickerContext = stickerLayer.getContext("2d");
  const halftoneTile = document.createElement("canvas");
  halftoneTile.width = halftoneTile.height = 4;
  const halftoneContext = halftoneTile.getContext("2d");
  halftoneContext.fillStyle = "#fff";
  halftoneContext.fillRect(1, 1, 1.8, 1.8);
  const stickerDots = stickerContext.createPattern(halftoneTile, "repeat");
  const backdropLayer = document.createElement("canvas");
  const backdropContext = backdropLayer.getContext("2d");
  const narrativeStickers = [
    { kind: "star", x: 0.60, y: 0.11, size: 21, phase: 1.6 },
    { kind: "smiley", x: 0.72, y: 0.19, size: 22, phase: 3.3 },
    { kind: "heart", x: 0.93, y: 0.08, size: 22, phase: 0.4 },
    { kind: "stamp", x: 0.43, y: 0.80, size: 24, phase: 2.8 },
    { kind: "code", x: 0.69, y: 0.86, size: 25, phase: 0.9 }
  ];
  const streakSeeds = Array.from({ length: 90 }, (_, index) => {
    const seed = Math.sin(index * 67.743 + 4.19) * 18739.329;
    return seed - Math.floor(seed);
  });

  const dotClusters = [
    { x: 0.20, y: 0.72, color: "112,155,217", rate: 0.72 },
    { x: 0.66, y: 0.24, color: "105,182,213", rate: 0.58 },
    { x: 0.82, y: 0.77, color: "154,121,207", rate: 0.92 }
  ];

  function drawDottedGlow(w, h) {
    if (backdropLayer.width !== w || backdropLayer.height !== h) {
      backdropLayer.width = w;
      backdropLayer.height = h;
      const glow = backdropContext.createRadialGradient(w * 0.36, h * 1.03, 0, w * 0.36, h * 1.03, Math.hypot(w, h) * 0.63);
      glow.addColorStop(0, "rgba(31,38,225,0.44)");
      glow.addColorStop(0.43, "rgba(23,32,193,0.17)");
      glow.addColorStop(1, "rgba(23,32,193,0)");
      backdropContext.fillStyle = glow;
      backdropContext.fillRect(0, 0, w, h);
      backdropContext.globalCompositeOperation = "destination-in";
      backdropContext.fillStyle = backdropContext.createPattern(halftoneTile, "repeat");
      backdropContext.fillRect(0, 0, w, h);
      backdropContext.globalCompositeOperation = "source-over";
    }
    ctx.drawImage(backdropLayer, 0, 0);
  }

  function drawDitheredStickers(w, h, time, progress) {
    const size = stickerLayer.width;
    for (const { kind, x, y, size: radius, phase } of narrativeStickers) {
      const art = stickerArt[kind];
      if (!art.complete || !art.naturalWidth) continue;
      stickerContext.clearRect(0, 0, size, size);
      stickerContext.save();
      stickerContext.translate(size / 2, size / 2);
      stickerContext.rotate(Math.sin(time * 0.65 + phase) * 0.3);
      stickerContext.drawImage(art, -radius, -radius, radius * 2, radius * 2);
      stickerContext.restore();
      stickerContext.globalCompositeOperation = "destination-in";
      stickerContext.fillStyle = stickerDots;
      stickerContext.fillRect(0, 0, size, size);
      stickerContext.globalCompositeOperation = "source-over";
      ctx.drawImage(stickerLayer, w * x + Math.sin(time * 0.8 + phase) * 18 - size / 2,
        h * (y - progress * 0.12) + Math.cos(time * 0.7 + phase) * 24 - size / 2);
    }
  }

  function drawPointer(expansion, scale, time) {
    ctx.rotate(-0.10 + expansion * 0.24 + Math.sin(time * 1.5) * 0.035 * (1 - expansion));
    ctx.scale(scale, scale);
    ctx.save();
    ctx.translate(2.6, 3.8);
    ctx.fillStyle = "#04304a";
    ctx.shadowColor = "rgba(0, 128, 255, 0.42)";
    ctx.shadowBlur = 16 * Math.min(scale, 3);
    ctx.fill(pointerShell);
    ctx.restore();

    const bevel = ctx.createLinearGradient(-28, -40, 23, 33);
    bevel.addColorStop(0, "#e3f9ff");
    bevel.addColorStop(0.28, "#70cafd");
    bevel.addColorStop(0.58, "#1681d8");
    bevel.addColorStop(1, "#153f86");
    ctx.fillStyle = bevel;
    ctx.fill(pointerShell);

    const face = ctx.createLinearGradient(-33, -35, 27, 37);
    face.addColorStop(0, "#147fdf");
    face.addColorStop(0.28, "#249cef");
    face.addColorStop(0.65, "#1265ca");
    face.addColorStop(1, "#273eaf");
    ctx.fillStyle = face;
    ctx.fill(pointerFace);
    ctx.save();
    ctx.clip(pointerFace);
    const sheen = ctx.createRadialGradient(-28 + expansion * 30, -41, 1, -28, -41, 69);
    sheen.addColorStop(0, "rgba(218,250,255,0.72)");
    sheen.addColorStop(0.36, "rgba(104,215,255,0.18)");
    sheen.addColorStop(1, "rgba(104,215,255,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(-48, -49, 98, 100);
    ctx.restore();
    ctx.strokeStyle = "rgba(239,251,255,0.72)";
    ctx.lineWidth = 0.65;
    ctx.stroke(pointerGlint);
  }

  function drawNarrative(w, h, progress, isLight, time) {
    const cx = w * 0.5;
    const cy = h * 0.53;
    const active = (1 - easeRange(0.89, 1, progress));
    const radius = Math.hypot(w, h);
    const warp = easeRange(0.38, 0.67, progress) * active;
    const useModel = window.portfolioThreeReady?.transition;
    ctx.save();
    ctx.globalAlpha = active;
    ctx.fillStyle = isLight ? "#fbfaf4" : "#0f1111";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = transitionDots;
    ctx.fillRect(0, 0, w, h);
    if (!isLight) drawDottedGlow(w, h);
    ctx.globalAlpha *= 0.7;
    drawDitheredStickers(w, h, time, progress);
    for (const { x, y, color, rate } of dotClusters) {
      const clusterX = Math.round((x * w + Math.sin(time * rate) * 18) / 15) * 15 + 11;
      const clusterY = Math.round((y * h + Math.cos(time * rate) * 15) / 15) * 15 + 7;
      for (let row = -4; row <= 4; row++) {
        for (let column = -4; column <= 4; column++) {
          const amount = 1 - Math.hypot(column, row) / 5;
          if (amount <= 0) continue;
          const pulse = 0.55 + Math.sin(time * 2 + row * 4 + column * 5) * 0.35;
          ctx.fillStyle = `rgba(${color},${amount * pulse})`;
          ctx.fillRect(clusterX + column * 15, clusterY + row * 15, 1, 1);
        }
      }
    }
    if (useModel) {
      ctx.restore();
      return;
    }
    ctx.globalAlpha = warp * 0.94;
    ctx.fillStyle = isLight ? "#12192f" : "#040713";
    ctx.fillRect(0, 0, w, h);

    const arrow = active * easeRange(0, 0.10, progress) * (1 - easeRange(0.49, 0.68, progress));
    if (arrow > 0.01) {
      const expansion = easeRange(0.17, 0.57, progress);
      const scale = 0.82 + 0.13 * Math.sin(Math.PI * expansion) + (radius / 53) * expansion ** 2;
      ctx.save();
      ctx.globalAlpha = arrow;
      ctx.translate(cx, cy - h * 0.18 * (1 - expansion));
      drawPointer(expansion, scale, time);
      ctx.restore();
    }

    if (warp > 0.01) {
      const colors = ["100,224,255", "64,143,255", "141,94,255", "117,248,226"];
      ctx.globalAlpha = warp;
      for (let i = 0; i < streakSeeds.length; i++) {
        const angle = i * 2.39996 + progress * 0.18;
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        const travel = ((streakSeeds[i] + progress * 1.45 + time * 0.085) % 1) ** 1.65;
        const inner = radius * (0.064 + travel * 0.50);
        const outer = inner + radius * (0.018 + travel * 0.23);
        const x = cx + dx * inner;
        const y = cy + dy * inner;
        const endX = cx + dx * outer;
        const endY = cy + dy * outer;
        const rgb = colors[i % colors.length];
        const fade = ctx.createLinearGradient(x, y, endX, endY);
        fade.addColorStop(0, `rgba(${rgb},0)`);
        fade.addColorStop(0.72, `rgba(${rgb},0.83)`);
        fade.addColorStop(1, `rgba(${rgb},${1 - easeRange(0.73, 1, travel)})`);
        ctx.strokeStyle = fade;
        ctx.lineWidth = 0.8 + travel * 4.2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(endX, endY);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawSticker(s, cx, cy, alpha, t) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.rotate(s.rot + Math.sin(t * 0.8 + s.depth * 2) * 0.14);
    const r = s.size;
    const image = stickerArt[s.kind];
    if (image && image.complete && image.naturalWidth) {
      ctx.drawImage(image, -r, -r, r * 2, r * 2);
      ctx.restore();
      return;
    }

    if (s.kind === "smiley") {
      ctx.fillStyle = "#ffd93d";
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#121316";
      ctx.stroke();
      ctx.fillStyle = "#121316";
      ctx.beginPath();
      ctx.arc(-r * 0.3, -r * 0.2, r * 0.11, 0, Math.PI * 2);
      ctx.arc(r * 0.3, -r * 0.2, r * 0.11, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, r * 0.05, r * 0.5, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else if (s.kind === "star") {
      ctx.fillStyle = "#ffe45e";
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.48;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
    } else if (s.kind === "cursor") {
      const grad = ctx.createLinearGradient(-r, -r, r, r);
      grad.addColorStop(0, "#7dd3fc");
      grad.addColorStop(0.55, "#2563eb");
      grad.addColorStop(1, "#1e3a8a");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-r * 0.6, -r * 0.8);
      ctx.lineTo(r * 0.85, -r * 0.1);
      ctx.lineTo(r * 0.05, r * 0.2);
      ctx.lineTo(-r * 0.15, r * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.65)";
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (s.kind === "heart") {
      ctx.fillStyle = "#ff4f87";
      ctx.beginPath();
      ctx.moveTo(0, r * 0.75);
      ctx.bezierCurveTo(-r * 1.15, r * 0.1, -r * 0.85, -r * 0.9, 0, -r * 0.35);
      ctx.bezierCurveTo(r * 0.85, -r * 0.9, r * 1.15, r * 0.1, 0, r * 0.75);
      ctx.fill();
    } else if (s.kind === "stamp") {
      ctx.fillStyle = "#e8dfd5";
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.95, r * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#222";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#111";
      ctx.font = `700 ${Math.round(r * 0.42)}px "Space Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("2026", 0, 1);
    } else if (s.kind === "pill") {
      ctx.fillStyle = "#c0fe04";
      ctx.fillRect(-r * 0.9, -r * 0.45, r * 1.8, r * 0.9);
      ctx.fillStyle = "#000";
      ctx.font = `700 ${Math.round(r * 0.42)}px "Space Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("CRAFT", 0, 1);
    } else if (s.kind === "code") {
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#041046";
      ctx.font = `700 ${Math.round(r * 0.56)}px "JetBrains Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("{}", 0, 1);
    }

    ctx.restore();
  }

  function drawInflatedWord(word, cx, cy, fontSize, isLight, alpha, parX, parY) {
    if (alpha <= 0.01) return;
    const art = wordArt[word];
    if (!art || !art.complete || !art.naturalWidth) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx + parX, cy + parY);
    ctx.rotate(-0.04 + parX * 0.0002);
    const width = Math.min(window.innerWidth * (window.innerWidth < 1024 ? 0.82 : 0.55), 860);
    const height = width * art.naturalHeight / art.naturalWidth;
    ctx.drawImage(art, -width / 2, -height / 2, width, height);
    ctx.restore();
  }

  function drawCausticBackdrop(w, h, isLight, alpha, parX, parY) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const base = ctx.createLinearGradient(0, 0, w, h);
    if (isLight) {
      base.addColorStop(0, "#b8d9f3");
      base.addColorStop(0.5, "#dceefb");
      base.addColorStop(1, "#fbfaf4");
    } else {
      base.addColorStop(0, "#040d3a");
      base.addColorStop(0.52, "#071a64");
      base.addColorStop(1, "#040c36");
    }
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    // Angled caustic glow shafts
    const glow1 = ctx.createRadialGradient(w * 0.36 + parX * 0.5, h * 0.25 + parY * 0.5, 20, w * 0.45, h * 0.45, w * 0.72);
    glow1.addColorStop(0, isLight ? "rgba(255,255,255,0.75)" : "rgba(44, 108, 255, 0.36)");
    glow1.addColorStop(0.55, isLight ? "rgba(175,218,250,0.35)" : "rgba(22, 62, 190, 0.18)");
    glow1.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, w, h);

    ctx.restore();
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    bgCanvas.width = Math.round(w * dpr);
    bgCanvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  let startTime = performance.now();

  function renderFrame(now) {
    const t = (now - startTime) * 0.001;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const isLight = root.classList.contains("light");

    smoothX += (pointerX - smoothX) * 0.08;
    smoothY += (pointerY - smoothY) * 0.08;
    const nx = (smoothX / Math.max(1, w) - 0.5) * 2;
    const ny = (smoothY / Math.max(1, h) - 0.5) * 2;

    const scrollTop = scrollViewport.scrollTop;
    updateProjectCurl(now, scrollTop, h);
    const footerTop = contactFooter.offsetTop;
    const heroExit = Math.min(1, scrollTop / (h * 0.84));
    const travel = reducedMotion ? 0 : heroExit;
    const heroFade = 1 - heroExit;
    const footerEntry = (scrollTop + h - footerTop) / h;
    const footerFade = easeRange(0.08, 0.88, footerEntry);

    // 1. Solid theme paper base
    ctx.fillStyle = isLight ? "#fbfaf4" : "#0f1111";
    ctx.fillRect(0, 0, w, h);

    // 2. Subtle halftone dot texture in middle sections
    if (heroFade < 0.98 && footerFade < 0.98) {
      ctx.save();
      ctx.fillStyle = isLight ? "rgba(0,0,0,0.035)" : "rgba(255,255,255,0.035)";
      const step = 28;
      for (let gx = 14; gx < w; gx += step) {
        for (let gy = 14; gy < h; gy += step) {
          ctx.fillRect(gx, gy, 1.5, 1.5);
        }
      }
      ctx.restore();
    }

    // 3. Hero caustic + 3D "hello" + stickers
    if (heroFade > 0.01) {
      drawCausticBackdrop(w, h, isLight, heroFade, nx * 24, ny * 24);
      const wordSize = Math.min(w * 0.34, h * 0.44);
      if (!window.portfolioThreeReady?.hello) drawInflatedWord("hello", w * 0.5, h * (0.49 - travel * 0.48), wordSize, isLight, heroFade * 0.95, reducedMotion ? 0 : nx * 12, reducedMotion ? 0 : ny * 18);

      stickers.forEach(s => {
        if (s.kind === "cursor" && window.portfolioThreeReady?.cursor) return;
        if (!reducedMotion) {
          s.x += s.vx;
          s.y += s.vy;
          if (s.x < s.minX || s.x > s.maxX) s.vx *= -1;
          if (s.y < s.minY || s.y > s.maxY) s.vy *= -1;
        }
        drawSticker(
          s,
          s.x * w + nx * 28 * s.depth,
          s.y * h + ny * 22 * s.depth - scrollTop * 0.18 * s.depth,
          heroFade,
          t
        );
      });
    }

    // 4. The pointer opens into a warp field before the contact section.
    const trackTop = narrativeTrack.offsetTop;
    if (!reducedMotion && scrollTop >= trackTop && scrollTop < trackTop + narrativeTrack.offsetHeight) {
      drawNarrative(w, h, narrativeProgress, isLight, t);
    }

    // 5. Footer Caustic + 3D "craft"
    if (footerFade > 0.01) {
      drawCausticBackdrop(w, h, isLight, footerFade, nx * 20, ny * 20);
      const footerWordSize = Math.min(w * 0.25, h * 0.34);
      const footerCenter = h * 0.5 + Math.max(0, footerTop - scrollTop) * 0.65;
      if (!window.portfolioThreeReady?.taste) drawInflatedWord("taste", w * 0.5, footerCenter, footerWordSize, isLight, footerFade * 0.9, nx * 18, ny * 16);
      if (!reducedMotion) {
        const orbit = Math.min(w, h);
        [stickers[1], stickers[3], stickers[5], stickers[6]].forEach((sticker, index) => {
          const angle = t * (0.22 + index * 0.04) + index * Math.PI * 0.5;
          const x = w * 0.5 + Math.cos(angle) * Math.min(w * 0.38, orbit * 0.43);
          const y = footerCenter + Math.sin(angle) * Math.min(h * 0.34, orbit * 0.6);
          drawSticker(sticker, x, y, footerFade * 0.8, t);
        });
      }
    }

    window.requestAnimationFrame(renderFrame);
  }

  window.addEventListener("resize", () => {
    drawArchGrid();
    resizeCanvas();
    updateClock();
    updateScrollState();
  });

  drawArchGrid();
  resizeCanvas();
  applyTheme("A");
  updateScrollState();
  window.requestAnimationFrame(renderFrame);
})();
