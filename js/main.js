/* =================================================================
   ECLIPSIA — main.js
   ================================================================= */

(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!reduceMotion) {
    document.documentElement.classList.add('js-loaded');
  }

  /* ---------- Splash screen — scroll transition ---------- */
  const splash      = document.getElementById('splash');
  const splashScene = document.getElementById('splash-scene');
  const splashBody  = document.getElementById('splash-body');
  const splashStarsEl = document.getElementById('splash-stars');
  const splashMid   = document.getElementById('splash-mid');
  const splashFog   = document.getElementById('splash-fog');

  if (splash) {
    /* Reduced-motion: skip splash instantly */
    if (reduceMotion) {
      splash.style.display = 'none';
      document.body.classList.remove('splash-active');
    } else {
      document.body.classList.add('splash-active');

      let progress   = 0;
      let completing = false;
      let raf        = null;
      const RANGE    = 340; /* virtual px to complete the transition */

      /* Easing helpers */
      const eO3 = t => 1 - Math.pow(1 - Math.min(t, 1), 3);   /* ease-out cubic */
      const eI2 = t => Math.pow(Math.min(t, 1), 2);            /* ease-in quad   */

      const paint = (p) => {
        /* — Scene: zoom IN vers l'eclipse — front-loaded pour aller vite au noir — */
        const scS = 1 + Math.pow(Math.min(p, 1), 1.1) * 6.5;
        if (splashScene) splashScene.style.transform = `scale(${scS})`;

        /* — Logo: disparaît très vite — */
        const bO = Math.max(0, 1 - eI2(p / 0.22));
        if (splashBody) {
          splashBody.style.opacity   = bO;
          splashBody.style.transform = `scale(${1 - eI2(Math.min(p / 0.22, 1)) * 0.08})`;
        }

        /* — Stars: s'estompent — */
        if (splashStarsEl) splashStarsEl.style.opacity = Math.max(0, 1 - eI2(p / 0.28));

        /* — Fog: léger, juste au moment de la couronne — */
        if (splashFog) {
          const fIn  = eO3(Math.max(0, Math.min((p - 0.18) / 0.18, 1)));
          const fOut = Math.max(0, 1 - eI2(Math.max(0, (p - 0.48) / 0.25)));
          splashFog.style.opacity = String(fIn * fOut * 0.40);
        }

        if (splashMid) splashMid.style.opacity = '0';
        splash.style.background = '#000';

        /* — Révèle le site dans les derniers 20% — */
        splash.style.opacity = p > 0.80
          ? String(Math.max(0, 1 - (p - 0.80) / 0.20))
          : '1';
      };

      const finish = () => {
        if (completing) return;
        completing = true;
        if (raf) cancelAnimationFrame(raf);
        paint(1);
        /* Splash déjà à opacity 0 — pas besoin de transition CSS */
        splash.style.transition = 'none';
        splash.style.display = 'none';
        document.body.classList.remove('splash-active');
        off();

        /* ---- Dézoom depuis l'intérieur de l'eclipse du hero ---- */
        const heroSection = document.querySelector('.hero-section');
        if (heroSection) {
          document.body.style.overflow = 'hidden';
          heroSection.classList.add('is-emerging');
          heroSection.addEventListener('animationend', () => {
            heroSection.classList.remove('is-emerging');
            document.body.style.overflow = '';
          }, { once: true });
        }
      };

      const step = (delta) => {
        progress = Math.max(0, Math.min(progress + delta, RANGE));
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          paint(progress / RANGE);
          if (progress >= RANGE) finish();
        });
      };

      /* Wheel */
      const onWheel = (e) => { e.preventDefault(); step(e.deltaY * 0.72); };

      /* Touch */
      let ty = 0;
      const onTouchStart = (e) => { ty = e.touches[0].clientY; };
      const onTouchMove  = (e) => {
        e.preventDefault();
        const dy = ty - e.touches[0].clientY;
        ty = e.touches[0].clientY;
        step(dy * 1.8);
      };

      /* Keyboard */
      const onKey = (e) => {
        if (['ArrowDown','PageDown','Space',' '].includes(e.key)) { e.preventDefault(); step(80); }
      };

      const off = () => {
        window.removeEventListener('wheel',      onWheel);
        window.removeEventListener('touchstart', onTouchStart);
        window.removeEventListener('touchmove',  onTouchMove);
        window.removeEventListener('keydown',    onKey);
      };

      window.addEventListener('wheel',      onWheel,      { passive: false });
      window.addEventListener('touchstart', onTouchStart, { passive: true });
      window.addEventListener('touchmove',  onTouchMove,  { passive: false });
      window.addEventListener('keydown',    onKey);

      /* Stars */
      if (splashStarsEl) {
        const frag = document.createDocumentFragment();
        for (let i = 0; i < 90; i++) {
          const s = document.createElement('span');
          s.className = 'strip-star';
          const r = Math.random();
          const size = r < 0.65 ? 1 : r < 0.88 ? 1.5 : r < 0.97 ? 2 : 2.5;
          s.style.cssText = `left:${Math.random()*100}%;top:${Math.random()*100}%;width:${size}px;height:${size}px;opacity:${0.15+Math.random()*0.55};animation-duration:${2.5+Math.random()*5}s;animation-delay:${Math.random()*8}s;`;
          frag.appendChild(s);
        }
        splashStarsEl.appendChild(frag);
      }

      /* Planet proximity glow */
      const planetEl = splashScene ? splashScene.querySelector('.splash__planet') : null;
      if (planetEl) {
        let glowT = 0;   /* current interpolated value 0–1 */
        let glowRaf = null;

        const vmin = () => Math.min(window.innerWidth, window.innerHeight) / 100;

        const buildShadow = (t) => {
          const l = (a, b) => +(a + (b - a) * t).toFixed(3);
          return [
            `0 0 ${l(1,3)}px ${l(1,2)}px rgba(255,255,255,${l(0.40,0.88)})`,
            `0 0 ${l(6,14)}px ${l(3,6)}px rgba(235,242,255,${l(0.20,0.60)})`,
            `0 0 ${l(22,42)}px ${l(9,16)}px rgba(205,218,255,${l(0.11,0.34)})`,
            `0 0 ${l(55,90)}px ${l(22,36)}px rgba(165,185,235,${l(0.06,0.20)})`,
            `0 0 ${l(120,175)}px ${l(48,68)}px rgba(110,138,210,${l(0.035,0.12)})`,
            `0 0 ${l(260,350)}px ${l(100,135)}px rgba(60,88,175,${l(0.018,0.06)})`,
          ].join(',');
        };

        const tick = () => {
          planetEl.style.boxShadow = buildShadow(glowT);
          glowRaf = null;
        };

        splash.addEventListener('mousemove', (e) => {
          if (completing) return;
          const vm = vmin();
          const cx = window.innerWidth / 2;
          const cy = window.innerHeight + 88 * vm; /* planet center below viewport */
          const r  = 130 * vm;
          const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
          const arcDist = Math.abs(dist - r);
          const proximity = Math.max(0, 1 - arcDist / 260);
          /* smooth lerp toward target each mousemove */
          glowT += (proximity - glowT) * 0.18;
          if (!glowRaf) glowRaf = requestAnimationFrame(tick);
        });

        splash.addEventListener('mouseleave', () => {
          const decay = () => {
            if (glowT < 0.004) { glowT = 0; planetEl.style.boxShadow = buildShadow(0); return; }
            glowT *= 0.88;
            planetEl.style.boxShadow = buildShadow(glowT);
            requestAnimationFrame(decay);
          };
          requestAnimationFrame(decay);
        });
      }
    }
  }

  const getScrollY = () => window.scrollY;

  const onScroll = (cb) => {
    window.addEventListener('scroll', cb, { passive: true });
  };

  /* ---------- 1. Nav scroll state ---------- */
  const nav = document.querySelector('.site-nav');
  if (nav) {
    const updateNav = () => {
      nav.classList.toggle('is-scrolled', getScrollY() > 40);
    };
    updateNav();
    onScroll(updateNav);
  }

  /* ---------- 1b. Nav sliding pill ---------- */
  const navPill    = document.querySelector('.nav-pill');
  const navLinksEl = document.querySelector('.nav-links');
  if (navPill && navLinksEl && !reduceMotion) {
    navLinksEl.querySelectorAll('li').forEach(li => {
      li.addEventListener('mouseenter', () => {
        navPill.style.left    = li.offsetLeft + 'px';
        navPill.style.width   = li.offsetWidth + 'px';
        navPill.style.opacity = '1';
      });
    });
    navLinksEl.addEventListener('mouseleave', () => {
      navPill.style.opacity = '0';
    });
  }

  /* ---------- 2. Mobile burger ---------- */
  const burger = document.querySelector('.nav-burger');
  if (burger && nav) {
    burger.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    });
    nav.querySelectorAll('.nav-links a').forEach(a => {
      a.addEventListener('click', () => {
        nav.classList.remove('is-open');
        burger.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
  }

  /* ---------- 3. Stars in left strip ---------- */
  const stripSpaceEl = document.getElementById('strip-space');
  if (stripSpaceEl && !reduceMotion) {
    const STARS = 110;
    const sfrag = document.createDocumentFragment();
    for (let i = 0; i < STARS; i++) {
      const s = document.createElement('span');
      s.className = 'strip-star';
      const rand = Math.random();
      const size = rand < 0.65 ? 1 : rand < 0.88 ? 1.5 : rand < 0.97 ? 2 : 2.5;
      const opacity = 0.25 + Math.random() * 0.75;
      const dur  = 2.5 + Math.random() * 5;
      const delay = Math.random() * 8;
      s.style.cssText = `
        left:${Math.random() * 100}%;
        top:${Math.random() * 100}%;
        width:${size}px; height:${size}px;
        opacity:${opacity};
        animation-duration:${dur}s;
        animation-delay:${delay}s;
      `;
      sfrag.appendChild(s);
    }
    stripSpaceEl.appendChild(sfrag);
  }

  /* ---------- 4. Particles in hero ---------- */
  const particlesEl = document.getElementById('particles');
  if (particlesEl && !reduceMotion) {
    const COUNT = window.innerWidth < 768 ? 18 : 32;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < COUNT; i++) {
      const p = document.createElement('span');
      p.className = 'particle';
      const x    = Math.random() * 100;
      const y    = 30 + Math.random() * 70;
      const dx   = (Math.random() - 0.5) * 80;
      const dy   = -60 - Math.random() * 200;
      const size = 1 + Math.random() * 2.5;
      const dur  = 8 + Math.random() * 10;
      const delay = Math.random() * 12;
      p.style.cssText = `
        left:${x}%; top:${y}%;
        width:${size}px; height:${size}px;
        --dx:${dx}px; --dy:${dy}px;
        animation-duration:${dur}s;
        animation-delay:${delay}s;
        opacity:${0.3 + Math.random() * 0.5};
      `;
      frag.appendChild(p);
    }
    particlesEl.appendChild(frag);
  }

  /* ---------- 4b. Marketing floating icons ---------- */
  const allIcons = [
    /* megaphone */
    `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l18-9-9 18-2-8-7-1z"/></svg>`,
    /* bar chart */
    `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/></svg>`,
    /* speech bubble */
    `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    /* camera */
    `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
    /* trend / arrow up */
    `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>`,
    /* @ */
    `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94"/></svg>`,
    /* play / reels */
    `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/></svg>`,
    /* star sparkle */
    `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    /* hashtag */
    `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/></svg>`,
    /* rocket */
    `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>`,
    /* pen / créatif */
    `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>`,
    /* wifi / broadcast */
    `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="20" r="1" fill="currentColor"/></svg>`,
  ];

  function spawnFloats(container, positions, iconSet, offset, warm) {
    const frag = document.createDocumentFragment();
    positions.forEach((pos, i) => {
      const el = document.createElement('div');
      el.className = warm ? 'mktg-float mktg-float--warm' : 'mktg-float';
      el.innerHTML = iconSet[(i + offset) % iconSet.length];
      el.style.cssText = `left:${pos.x}%;top:${pos.y}%;--op:${pos.op};--dur:${pos.dur}s;--delay:${pos.delay}s;--dy:${pos.dy}px;--rot:${pos.rot}deg;`;
      frag.appendChild(el);
    });
    container.appendChild(frag);
  }

  if (!reduceMotion) {
    /* Hero — dispersé sur toute la surface (pas de colonne centrée étroite) */
    const mktgEl = document.getElementById('mktg-floats');
    if (mktgEl) spawnFloats(mktgEl, [
      { x: 7,  y: 18, op: 0.42, dur: 16, delay: 0,   dy: -28, rot:  6 },
      { x: 38, y: 22, op: 0.38, dur: 20, delay: 2,   dy: -22, rot: -9 },
      { x: 63, y: 17, op: 0.40, dur: 18, delay: 0.5, dy: -26, rot:  5 },
      { x: 85, y: 24, op: 0.38, dur: 23, delay: 4,   dy: -20, rot: -7 },
      { x: 18, y: 33, op: 0.38, dur: 17, delay: 6,   dy: -30, rot:  8 },
      { x: 44, y: 28, op: 0.42, dur: 21, delay: 1,   dy: -24, rot: -4 },
      { x: 70, y: 38, op: 0.38, dur: 15, delay: 7,   dy: -28, rot:  7 },
      { x: 92, y: 52, op: 0.40, dur: 24, delay: 3,   dy: -22, rot: -6 },
      { x: 5,  y: 57, op: 0.40, dur: 19, delay: 9,   dy: -26, rot:  5 },
      { x: 32, y: 65, op: 0.38, dur: 14, delay: 5,   dy: -20, rot: -8 },
      { x: 58, y: 58, op: 0.42, dur: 22, delay: 8,   dy: -30, rot:  4 },
      { x: 80, y: 72, op: 0.38, dur: 17, delay: 11,  dy: -24, rot: -5 },
      { x: 22, y: 88, op: 0.36, dur: 20, delay: 13,  dy: -18, rot:  9 },
      { x: 50, y: 91, op: 0.38, dur: 16, delay: 2,   dy: -22, rot: -3 },
      { x: 74, y: 87, op: 0.36, dur: 25, delay: 10,  dy: -26, rot:  6 },
      { x: 93, y: 80, op: 0.34, dur: 18, delay: 15,  dy: -20, rot: -7 },
    ], allIcons, 0, false);

    /* Sections — floats strictement dans les marges latérales (x ≤ 8% ou x ≥ 88%)
       pour ne jamais chevaucher le contenu centré */
    const sectionConfigs = [
      { id: 'adn', offset: 2, positions: [
        { x: 3,  y: 12, op: 0.25, dur: 17, delay: 0,  dy: -28, rot:  7 },
        { x: 93, y: 18, op: 0.23, dur: 21, delay: 4,  dy: -32, rot: -9 },
        { x: 5,  y: 42, op: 0.24, dur: 15, delay: 2,  dy: -24, rot:  5 },
        { x: 91, y: 55, op: 0.22, dur: 19, delay: 7,  dy: -28, rot: -6 },
        { x: 4,  y: 75, op: 0.22, dur: 23, delay: 5,  dy: -20, rot:  8 },
        { x: 92, y: 82, op: 0.20, dur: 18, delay: 10, dy: -26, rot: -4 },
      ]},
      { id: 'tarifs', offset: 5, positions: [
        { x: 4,  y: 10, op: 0.24, dur: 18, delay: 1,  dy: -26, rot:  6 },
        { x: 92, y: 15, op: 0.22, dur: 22, delay: 0,  dy: -30, rot: -8 },
        { x: 6,  y: 48, op: 0.25, dur: 16, delay: 6,  dy: -22, rot:  9 },
        { x: 90, y: 62, op: 0.22, dur: 20, delay: 3,  dy: -28, rot: -5 },
        { x: 5,  y: 85, op: 0.20, dur: 14, delay: 8,  dy: -24, rot:  4 },
        { x: 91, y: 88, op: 0.20, dur: 24, delay: 11, dy: -20, rot: -7 },
      ]},
      { id: 'services', offset: 8, positions: [
        { x: 3,  y: 15, op: 0.24, dur: 19, delay: 2,  dy: -24, rot:  5 },
        { x: 93, y: 12, op: 0.22, dur: 23, delay: 0,  dy: -28, rot: -7 },
        { x: 5,  y: 52, op: 0.24, dur: 17, delay: 5,  dy: -22, rot:  8 },
        { x: 91, y: 65, op: 0.22, dur: 21, delay: 9,  dy: -30, rot: -5 },
        { x: 4,  y: 82, op: 0.20, dur: 15, delay: 3,  dy: -20, rot:  6 },
        { x: 92, y: 88, op: 0.20, dur: 20, delay: 7,  dy: -24, rot: -4 },
      ]},
      { id: 'packs', offset: 11, positions: [
        { x: 4,  y: 8,  op: 0.24, dur: 20, delay: 0,  dy: -26, rot:  7 },
        { x: 92, y: 22, op: 0.22, dur: 17, delay: 4,  dy: -30, rot: -6 },
        { x: 6,  y: 55, op: 0.24, dur: 22, delay: 7,  dy: -22, rot:  9 },
        { x: 90, y: 72, op: 0.22, dur: 16, delay: 2,  dy: -28, rot: -8 },
        { x: 3,  y: 88, op: 0.20, dur: 18, delay: 10, dy: -20, rot:  5 },
      ]},
      { id: 'diagnostic', offset: 3, positions: [
        { x: 4,  y: 15, op: 0.26, dur: 18, delay: 0,  dy: -30, rot:  8 },
        { x: 91, y: 20, op: 0.24, dur: 15, delay: 3,  dy: -26, rot: -7 },
        { x: 6,  y: 52, op: 0.24, dur: 21, delay: 6,  dy: -24, rot:  6 },
        { x: 90, y: 65, op: 0.24, dur: 19, delay: 1,  dy: -28, rot: -9 },
        { x: 5,  y: 80, op: 0.22, dur: 16, delay: 8,  dy: -22, rot:  5 },
        { x: 92, y: 85, op: 0.22, dur: 23, delay: 11, dy: -30, rot: -4 },
      ]},
    ];

    sectionConfigs.forEach(cfg => {
      const section = document.getElementById(cfg.id);
      if (!section) return;
      let floatEl = section.querySelector('.section-floats');
      if (!floatEl) {
        floatEl = document.createElement('div');
        floatEl.className = 'section-floats';
        floatEl.setAttribute('aria-hidden', 'true');
        section.prepend(floatEl);
      }
      spawnFloats(floatEl, cfg.positions, allIcons, cfg.offset, false);
    });
  }

  /* ---------- 5. Eclipse parallax ---------- */
  const eclipseEl = document.querySelector('.hero__eclipse');
  const heroEl    = document.querySelector('.hero-section');
  if (eclipseEl && heroEl && !reduceMotion) {
    let ticking = false;
    const update = () => {
      const y     = getScrollY();
      const heroH = heroEl.offsetHeight;
      if (y < heroH * 1.2) {
        const p  = Math.min(y / heroH, 1);
        eclipseEl.style.transform = `translateY(${p * 70}px) scale(${1 - p * 0.14})`;
        eclipseEl.style.opacity   = String(Math.max(1 - p * 0.55, 0.1));
      }
      ticking = false;
    };
    onScroll(() => {
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    });
  }

  /* ---------- 5. IntersectionObserver reveal ---------- */
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('is-visible'));
  }

  /* ---------- 6. Smooth scroll with scrollIntoView ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const href = a.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      if (nav?.classList.contains('is-open')) {
        nav.classList.remove('is-open');
        burger?.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      }
    });
  });

})();
