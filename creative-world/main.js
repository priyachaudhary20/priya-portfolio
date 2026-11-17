/* ==========================================================================
   Priya Chaudhary — Creative World (prototype)
   Plain JS, no build step, no dependencies. Opens from a local server.

   Structure
     CONFIG ........ swap-in points for future assets (video, character)
     DESTS ......... every destination: art-space coordinates + content
     LAB_ITEMS ..... panels opened by objects inside The Lab
     Guide ......... the journey visual (light wisp today, character later)
     Scenes/Router . intro ⇄ world ⇄ lab, hash-based (#/intro #/world #/lab)
     Particles ..... ambient motes (off for reduced motion)
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     CONFIG — future asset hooks (see ASSETS.md)
     ------------------------------------------------------------------------ */
  const CONFIG = {
    // Opening film. When set, "Enter the world" plays it muted, after the click,
    // with a Skip button. Skipped entirely for reduced-motion visitors.
    introVideo: null, // e.g. 'assets/video/intro-1920x1080.mp4'

    // Guide character. 'token' = portrait medallion + light wisp (current).
    // 'sprite' = animated character (implement in Guide.travel; see ASSETS.md).
    guide: {
      mode: 'token',
      sprite: null, // e.g. { idle: 'assets/guide/guide-idle.webm', walk: 'assets/guide/guide-walk.webm' }
    },

    // The art the hotspots are positioned against. All coordinates below are in
    // this image's pixel space, so swapping in a larger painting only means
    // updating ART and the numbers in DESTS.
    ART: { src: 'assets/world-hub-temp.png', w: 1332, h: 394 },
    HUB: { x: 500, y: 288 }, // where the guide stands (central plaza)

    storageKey: 'pc-creative-world:visited',
  };

  const CLASSIC = '../index.html';

  /* ------------------------------------------------------------------------
     DESTINATIONS — pill = [x, y, w, h] (covers the label baked into the
     temporary art), orb = glowing marker, banner = [cx, cy, w, h].
     ------------------------------------------------------------------------ */
  const DESTS = {
    lab: {
      title: 'The Lab', short: 'Lab', sub: 'AI · Research · Experiments', ready: true,
      pill: [39, 103, 180, 56], orb: [63, 180], banner: [63, 76, 90, 150],
      path: 'M500 288 C 430 280 330 262 230 256 S 90 236 63 182',
    },
    works: {
      title: 'The Works', short: 'Works', sub: 'Projects · Case Studies', ready: false,
      pill: [244, 168, 172, 52], orb: [258, 232], banner: [308, 135, 70, 85],
      path: 'M500 288 C 440 282 330 262 258 234',
      classic: `${CLASSIC}#research`, classicLabel: 'See research & projects in the classic portfolio',
    },
    style: {
      title: 'The Style', short: 'Style', sub: 'Aesthetics · Inspiration', ready: false,
      pill: [727, 125, 172, 56], orb: [737, 196], banner: [729, 95, 66, 145],
      path: 'M500 288 C 580 282 660 262 705 236 S 735 212 737 198',
      classic: CLASSIC, classicLabel: 'Visit the classic portfolio',
    },
    story: {
      title: 'The Story', short: 'Story', sub: 'About · Journey', ready: false,
      pill: [975, 121, 166, 54], orb: [987, 184], banner: [988, 100, 80, 145],
      path: 'M500 288 C 620 288 760 276 860 254 S 962 214 987 186',
      classic: `${CLASSIC}#experience`, classicLabel: 'Read education & experience in the classic portfolio',
    },
    next: {
      title: 'The Next', short: 'Next', sub: 'Ideas · Future', ready: false,
      pill: [1167, 181, 151, 56], orb: [1184, 258], banner: [1253, 145, 115, 105],
      path: 'M500 288 C 680 300 880 294 1020 282 S 1150 270 1184 260',
      classic: `${CLASSIC}#connect`, classicLabel: 'Get in touch via the classic portfolio',
    },
  };

  // Ambient light sources painted into the art.
  const AMBIENT_GLOWS = [
    { cls: 'glow--portal', x: 523, y: 214, w: 74, h: 74 },  // central gate
    { cls: 'glow--portal', x: 556, y: 40, w: 46, h: 60 },   // spire
    { cls: 'glow--halo', x: 520, y: 96, w: 300, h: 80 },    // lower ring
  ];

  /* ------------------------------------------------------------------------
     LAB ITEMS — clearly marked placeholder content
     ------------------------------------------------------------------------ */
  const PH = (t) => `<span class="ph">${t}</span>`;
  const BADGE = '<p class="ph-badge">✎ Placeholder content — replace before launch</p>';

  const LAB_ITEMS = {
    project: `
      ${BADGE}
      <p class="eyebrow">Research project · 01</p>
      <h2 id="panel-title">${PH('[Project title]')}</h2>
      <div class="meta">
        <span>Year: ${PH('[YYYY]')}</span><span>Role: ${PH('[Your role]')}</span><span>Methods: ${PH('[Models / tools]')}</span>
      </div>
      <h3>The question</h3>
      <p>${PH('[Placeholder]')} One or two sentences on the problem this research set out to answer, and why it matters.</p>
      <h3>Approach</h3>
      <ul class="bullets">
        <li>${PH('[Placeholder]')} Data or setting used.</li>
        <li>${PH('[Placeholder]')} Method, model or system built.</li>
        <li>${PH('[Placeholder]')} How it was evaluated.</li>
      </ul>
      <h3>What came of it</h3>
      <p>${PH('[Placeholder]')} Key result, publication, or what you learned. Keep it to a short paragraph.</p>
      <div class="actions">
        <a class="btn btn--ghost" aria-disabled="true" role="link">Paper — link coming</a>
        <a class="btn btn--ghost" aria-disabled="true" role="link">Code — link coming</a>
      </div>`,
    notes: `
      ${BADGE}
      <p class="eyebrow">Field notes</p>
      <h2 id="panel-title">The Lab Notebook</h2>
      <p>${PH('[Placeholder]')} A short note on what draws you to research: the questions you keep returning to.</p>
      <h3>Current interests</h3>
      <ul class="bullets">
        <li>${PH('[Interest one]')}</li>
        <li>${PH('[Interest two]')}</li>
        <li>${PH('[Interest three]')}</li>
      </ul>
      <h3>Reading now</h3>
      <p>${PH('[Placeholder]')} A paper or book currently on the desk, with one line on why.</p>`,
    experiments: `
      ${BADGE}
      <p class="eyebrow">Experiments</p>
      <h2 id="panel-title">The Hologram Table</h2>
      <p>${PH('[Placeholder]')} Small prototypes and side experiments. Each could become a card that opens its own demo.</p>
      <h3>Experiment log</h3>
      <ul class="bullets">
        <li>${PH('[Experiment name]')} — one-line description.</li>
        <li>${PH('[Experiment name]')} — one-line description.</li>
        <li>${PH('[Experiment name]')} — one-line description.</li>
      </ul>`,
  };

  const comingSoon = (d) => `
      <p class="eyebrow">Destination</p>
      <h2 id="panel-title">${d.title}</h2>
      <p><strong>${d.sub}</strong></p>
      <p style="margin-top:10px">This part of the world is still being painted. In a later build, its path will lead into a room of its own, just like The Lab.</p>
      <div class="actions">
        <a class="btn btn--primary" href="${d.classic}">${d.classicLabel} <span aria-hidden="true">↗</span></a>
        <button class="btn btn--ghost" type="button" data-close>Keep exploring</button>
      </div>`;

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const SVGNS = 'http://www.w3.org/2000/svg';
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => motionQuery.matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const pct = (v, total) => `${(v / total) * 100}%`;
  const { w: AW, h: AH } = CONFIG.ART;

  /** Web Animations wrapper that collapses to a near-instant fade under reduced motion. */
  function animate(el, frames, ms, opts = {}) {
    if (!el.animate) return Promise.resolve();
    const a = el.animate(frames, { duration: reduced() ? Math.min(ms, 180) : ms, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards', ...opts });
    return a.finished.catch(() => {}).then(() => a);
  }

  const announcer = $('#announcer');
  const announce = (msg) => { announcer.textContent = ''; setTimeout(() => (announcer.textContent = msg), 30); };

  /* ------------------------------------------------------------------------
     Visited state
     ------------------------------------------------------------------------ */
  const visited = new Set();
  try { JSON.parse(localStorage.getItem(CONFIG.storageKey) || '[]').forEach((k) => visited.add(k)); } catch (_) {}

  function saveVisited() {
    try { localStorage.setItem(CONFIG.storageKey, JSON.stringify([...visited])); } catch (_) {}
  }
  function markVisited(key) {
    const fresh = !visited.has(key);
    visited.add(key);
    saveVisited();
    renderVisited();
    return fresh;
  }
  function renderVisited() {
    Object.keys(DESTS).forEach((key) => {
      const v = visited.has(key);
      refs[key].dest.classList.toggle('is-visited', v);
      refs[key].chip.classList.toggle('is-visited', v);
      refs[key].base.classList.toggle('is-visited', v);
      refs[key].chipState.textContent = v ? ' (visited)' : DESTS[key].ready ? '' : ' (coming soon)';
    });
  }

  /* ------------------------------------------------------------------------
     Build the world + dock from DESTS
     ------------------------------------------------------------------------ */
  const world = $('#world');
  const viewport = $('#world-viewport');
  const glowLayer = $('#world-glows');
  const pathsBase = $('#paths-base');
  const pathsLit = $('#paths-lit');
  const destList = $('#dests');
  const dockList = $('#dock-list');
  const guideEl = $('#guide');
  const refs = {};

  guideEl.style.left = pct(CONFIG.HUB.x, AW);
  guideEl.style.top = pct(CONFIG.HUB.y, AH);

  AMBIENT_GLOWS.forEach((g) => {
    const s = document.createElement('span');
    s.className = `glow ${g.cls}`;
    Object.assign(s.style, { left: pct(g.x, AW), top: pct(g.y, AH), width: pct(g.w, AW), height: pct(g.h, AH) });
    glowLayer.append(s);
  });

  Object.entries(DESTS).forEach(([key, d], i) => {
    // banner glow + orb marker
    const bGlow = document.createElement('span');
    bGlow.className = 'glow glow--banner';
    Object.assign(bGlow.style, { left: pct(d.banner[0], AW), top: pct(d.banner[1], AH), width: pct(d.banner[2] * 1.5, AW), height: pct(d.banner[3] * 1.2, AH) });
    const orb = document.createElement('span');
    orb.className = 'orb-marker';
    Object.assign(orb.style, { left: pct(d.orb[0], AW), top: pct(d.orb[1], AH), animationDelay: `${i * -0.6}s` });
    glowLayer.append(bGlow, orb);

    // paths
    const base = document.createElementNS(SVGNS, 'path');
    base.setAttribute('d', d.path);
    base.setAttribute('class', 'path-base');
    const lit = document.createElementNS(SVGNS, 'path');
    lit.setAttribute('d', d.path);
    lit.setAttribute('class', 'path-lit');
    pathsBase.append(base);
    pathsLit.append(lit);

    // destination pill (sits over the label painted in the art)
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dest';
    btn.dataset.dest = key;
    const [x, y, w, h] = d.pill;
    Object.assign(btn.style, { left: pct(x, AW), top: pct(y, AH), width: pct(w, AW), height: pct(h, AH) });
    btn.innerHTML = `
      <span class="dest__sym" aria-hidden="true"><svg><use href="#sym-${key}"/></svg></span>
      <span class="dest__text">
        <span class="dest__title">${d.title}</span>
        <span class="dest__sub">${d.sub}</span>
      </span>
      <span class="dest__visited"><svg aria-hidden="true"><use href="#sym-seal"/></svg>Visited</span>
      ${d.ready ? '' : '<span class="sr-only"> (coming soon)</span>'}`;
    li.append(btn);
    destList.append(li);

    // dock chip
    const cli = document.createElement('li');
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.dataset.dest = key;
    chip.innerHTML = `
      <svg aria-hidden="true"><use href="#sym-${key}"/></svg>
      <span>${d.short}</span>
      ${d.ready ? '' : '<span class="chip__soon" aria-hidden="true">soon</span>'}
      <svg class="chip__seal" aria-hidden="true"><use href="#sym-seal"/></svg>
      <span class="sr-only chip-state"></span>`;
    cli.append(chip);
    dockList.append(cli);

    refs[key] = { dest: btn, chip, base, lit, len: 0, orb, bGlow, chipState: chip.querySelector('.chip-state') };
  });

  renderVisited();

  // Path lengths need a rendered SVG, so measure once the world is first shown.
  let pathsMeasured = false;
  function measurePaths() {
    if (pathsMeasured) return;
    Object.values(refs).forEach((r) => {
      r.len = r.lit.getTotalLength();
      r.lit.style.setProperty('--len', r.len.toFixed(1));
    });
    pathsMeasured = true;
  }

  /* ------------------------------------------------------------------------
     Lighting: hover / focus lights symbol + path + banner + marker
     ------------------------------------------------------------------------ */
  const held = new Set(); // destinations kept lit by a journey or open panel

  function setLit(key, on) {
    const r = refs[key];
    const state = on || held.has(key);
    [r.dest, r.chip, r.lit, r.orb, r.bGlow].forEach((el) => el.classList.toggle('is-lit', state));
  }

  Object.keys(DESTS).forEach((key) => {
    const { dest, chip } = refs[key];
    [dest, chip].forEach((el) => {
      el.addEventListener('pointerenter', () => setLit(key, true));
      el.addEventListener('pointerleave', () => setLit(key, false));
      el.addEventListener('focus', () => setLit(key, true));
      el.addEventListener('blur', () => setLit(key, false));
      el.addEventListener('click', () => activate(key, el));
    });
  });

  /* ------------------------------------------------------------------------
     World panning: native horizontal scroll + mouse drag + vertical wheel
     ------------------------------------------------------------------------ */
  const toPx = (artX) => (artX / AW) * world.offsetWidth;
  const hint = $('.world-hint');

  function panTo(artX, smooth = true) {
    const left = Math.max(0, toPx(artX) - viewport.clientWidth / 2);
    const behavior = smooth && !reduced() ? 'smooth' : 'auto';
    if (Math.abs(viewport.scrollLeft - left) < 4) return Promise.resolve();
    viewport.scrollTo({ left, behavior });
    if (behavior === 'auto') return Promise.resolve();
    return Promise.race([
      new Promise((r) => viewport.addEventListener('scrollend', r, { once: true })),
      wait(900),
    ]);
  }

  let drag = null;
  let suppressClick = false;
  viewport.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, left: viewport.scrollLeft, moved: false };
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 5) { drag.moved = true; viewport.classList.add('is-dragging'); }
    if (drag.moved) viewport.scrollLeft = drag.left - dx;
  });
  window.addEventListener('pointerup', () => {
    if (drag && drag.moved) { suppressClick = true; setTimeout(() => (suppressClick = false), 0); }
    viewport.classList.remove('is-dragging');
    drag = null;
  });
  viewport.addEventListener('click', (e) => {
    if (suppressClick) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  viewport.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      viewport.scrollLeft += e.deltaY;
      e.preventDefault();
    }
  }, { passive: false });
  // the hint fades once the visitor explores by hand (not on automatic pans)
  ['wheel', 'pointerdown', 'touchstart', 'keydown'].forEach((type) =>
    viewport.addEventListener(type, () => hint.classList.add('is-hidden'), { once: true, passive: true }));

  // keep the same spot centred when the window is resized
  let centreRatio = null;
  viewport.addEventListener('scroll', () => {
    centreRatio = (viewport.scrollLeft + viewport.clientWidth / 2) / world.offsetWidth;
  }, { passive: true });
  window.addEventListener('resize', () => {
    if (centreRatio !== null) viewport.scrollLeft = centreRatio * world.offsetWidth - viewport.clientWidth / 2;
  });

  /* ------------------------------------------------------------------------
     Guide — the journey visual.
     Today: the portrait medallion glows and a wisp of light travels the path.
     Later: CONFIG.guide.mode === 'sprite' → play the walk animation along the
     same path (the path geometry and Promise contract stay the same).
     ------------------------------------------------------------------------ */
  const Guide = {
    el: guideEl,
    wisp: $('#wisp'),

    /** @returns {Promise<void>} resolves when the visitor has "arrived". */
    travel(key, { ms = 1400, follow = false } = {}) {
      const { lit, len } = refs[key];
      if (reduced()) return Promise.resolve();
      if (CONFIG.guide.mode === 'sprite' && CONFIG.guide.sprite) {
        // TODO: animated character. Move a sprite/video element along `lit`
        // using getPointAtLength(), flipping it to face the direction of travel.
      }
      this.el.classList.add('is-guiding');
      lit.style.transition = 'none';
      lit.style.opacity = '1';
      return new Promise((resolve) => {
        const t0 = performance.now();
        const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
        const step = (now) => {
          const t = Math.min(1, (now - t0) / ms);
          const e = ease(t);
          const p = lit.getPointAtLength(e * len);
          this.wisp.setAttribute('cx', p.x);
          this.wisp.setAttribute('cy', p.y);
          this.wisp.style.opacity = String(Math.min(1, t * 6, (1 - t) * 6 + 0.4));
          lit.style.strokeDashoffset = String(len * (1 - e));
          // on narrow screens the camera follows the light along the path
          if (follow) viewport.scrollLeft = toPx(p.x) - viewport.clientWidth / 2;
          if (t < 1) requestAnimationFrame(step);
          else {
            this.el.classList.remove('is-guiding');
            resolve();
          }
        };
        requestAnimationFrame(step);
      });
    },

    reset(key) {
      const { lit } = refs[key];
      lit.style.transition = '';
      lit.style.opacity = '';
      lit.style.strokeDashoffset = '';
      this.wisp.style.opacity = '0';
    },
  };

  /* ------------------------------------------------------------------------
     Scenes
     ------------------------------------------------------------------------ */
  const scenes = { intro: $('#scene-intro'), world: $('#scene-world'), lab: $('#scene-lab') };
  const TITLES = {
    intro: 'Priya Chaudhary — Enter the world',
    world: 'The World — Priya Chaudhary',
    lab: 'The Lab — Priya Chaudhary',
  };
  const veil = $('#veil');
  let current = null;
  let busy = false;

  $('#world-title').tabIndex = -1;

  function showScene(name) {
    Object.entries(scenes).forEach(([k, el]) => (el.hidden = k !== name));
    current = name;
    document.body.dataset.scene = name;
    document.title = TITLES[name];
    Object.keys(DESTS).forEach((k) => {
      if (name === k) refs[k].chip.setAttribute('aria-current', 'page');
      else refs[k].chip.removeAttribute('aria-current');
    });
    if (name === 'world') measurePaths();
    Particles.setScene(name);
  }

  function setHash(name) {
    if (location.hash !== `#/${name}`) history.pushState(null, '', `#/${name}`);
  }

  function veilAt(x, y) {
    veil.style.setProperty('--vx', `${x}px`);
    veil.style.setProperty('--vy', `${y}px`);
  }

  /* ---- intro → world ---- */
  function playIntroVideo() {
    return new Promise((resolve) => {
      const wrap = $('.intro__video-wrap');
      const video = $('.intro__video');
      wrap.hidden = false;
      video.muted = true;
      video.src = CONFIG.introVideo;
      const done = () => { video.pause(); wrap.hidden = true; resolve(); };
      video.addEventListener('ended', done, { once: true });
      $('.intro__skip').addEventListener('click', done, { once: true });
      video.play().catch(done);
    });
  }

  async function enterWorld({ animated = true } = {}) {
    if (busy) return;
    busy = true;
    if (animated && CONFIG.introVideo && !reduced()) await playIntroVideo();

    const arch = $('.arch').getBoundingClientRect();
    veilAt(arch.left + arch.width / 2, arch.top + arch.height / 2);
    if (animated) {
      const intro = scenes.intro;
      await Promise.all([
        animate(intro, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.18)', opacity: 0.6 }], 1000),
        animate(veil, [{ opacity: 0 }, { opacity: 1 }], 900),
      ]);
      intro.getAnimations().forEach((a) => a.cancel());
    }
    showScene('world');
    setHash('world');
    await panTo(CONFIG.HUB.x - (animated && !reduced() ? 260 : 0), false);
    if (animated) await animate(veil, [{ opacity: 1 }, { opacity: 0 }], 900);
    else veil.style.opacity = '0';
    veil.getAnimations().forEach((a) => a.cancel());
    $('#world-title').focus({ preventScroll: true });
    announce('You are in the world. Five destinations are lit along the paths.');
    busy = false;
    if (animated) panTo(CONFIG.HUB.x);
  }

  /* ---- world → destination ---- */
  async function activate(key, sourceEl) {
    if (busy) return;
    const d = DESTS[key];

    if (current === 'lab') {
      if (key === 'lab') { announce('You are already in The Lab.'); return; }
      await returnToWorld();
    }
    if (current !== 'world') return;

    if (!d.ready) {
      held.add(key);
      setLit(key, true);
      await panTo(d.orb[0]);
      openPanel(comingSoon(d), sourceEl, () => { held.delete(key); setLit(key, false); });
      return;
    }
    travelTo(key);
  }

  async function travelTo(key) {
    busy = true;
    held.add(key);
    setLit(key, true);
    hint.classList.add('is-hidden');
    const d = DESTS[key];
    announce(`Following the path to ${d.title}.`);

    const span = Math.abs(toPx(CONFIG.HUB.x) - toPx(d.orb[0]));
    const follow = span > viewport.clientWidth * 0.75;
    await panTo(follow ? CONFIG.HUB.x : (CONFIG.HUB.x + d.orb[0]) / 2);
    await Guide.travel(key, { follow });

    // portal flash at the destination marker, with a gentle push into the scene
    const m = refs[key].orb.getBoundingClientRect();
    veilAt(m.left + m.width / 2, m.top + m.height / 2);
    world.style.transformOrigin = `${toPx(d.orb[0])}px ${(d.orb[1] / AH) * world.offsetHeight}px`;
    await Promise.all([
      reduced() ? null : animate(world, [{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }], 900),
      animate(veil, [{ opacity: 0 }, { opacity: 1 }], 850),
    ]);

    markVisited(key);
    showScene('lab');
    setHash('lab');
    world.getAnimations().forEach((a) => a.cancel());
    Guide.reset(key);
    held.delete(key);
    setLit(key, false);

    const lab = scenes.lab;
    await Promise.all([
      animate(veil, [{ opacity: 1 }, { opacity: 0 }], 900),
      reduced() ? null : animate(lab, [{ transform: 'scale(1.06)' }, { transform: 'scale(1)' }], 1100),
    ]);
    veil.getAnimations().forEach((a) => a.cancel());
    lab.getAnimations().forEach((a) => a.cancel());
    $('#lab-title').focus({ preventScroll: true });
    announce('You have arrived in The Lab. Select a glowing object to open it.');
    busy = false;
  }

  /* ---- lab → world ---- */
  async function returnToWorld({ animated = true } = {}) {
    if (busy && animated) return;
    busy = true;
    veilAt(window.innerWidth / 2, window.innerHeight / 2);
    if (animated) await animate(veil, [{ opacity: 0 }, { opacity: 1 }], 600);

    showScene('world');
    setHash('world');
    const p = DESTS.lab.pill;
    const span = Math.abs(toPx(CONFIG.HUB.x) - toPx(DESTS.lab.orb[0]));
    await panTo(span > viewport.clientWidth * 0.75 ? p[0] + p[2] / 2 : (CONFIG.HUB.x + DESTS.lab.orb[0]) / 2, false);

    const { dest } = refs.lab;
    dest.classList.remove('just-visited');
    void dest.offsetWidth;
    dest.classList.add('just-visited');
    held.add('lab');
    setLit('lab', true);

    if (animated) await animate(veil, [{ opacity: 1 }, { opacity: 0 }], 800);
    veil.getAnimations().forEach((a) => a.cancel());
    veil.style.opacity = '0';
    dest.focus({ preventScroll: true });
    announce('Back in the world. The Lab is marked as visited.');
    busy = false;
    setTimeout(() => { held.delete('lab'); setLit('lab', dest === document.activeElement); }, 1800);
  }

  $('#enter-btn').addEventListener('click', () => enterWorld());
  $('#back-btn').addEventListener('click', () => returnToWorld());
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && current === 'lab' && !panel.open) returnToWorld();
  });

  $('#reset-btn').addEventListener('click', () => {
    visited.clear();
    saveVisited();
    renderVisited();
    announce('Journey reset. No destinations are marked as visited.');
  });

  /* ------------------------------------------------------------------------
     Router (hash) — supports deep links and the browser back button
     ------------------------------------------------------------------------ */
  function route() {
    const name = (location.hash.match(/^#\/(\w+)/) || [])[1] || 'intro';
    if (name === current || busy) return;
    if (name === 'lab') {
      markVisited('lab');
      showScene('lab');
      $('#lab-title').focus({ preventScroll: true });
    } else if (name === 'world') {
      if (current === 'lab') returnToWorld({ animated: false });
      else enterWorld({ animated: false });
    } else {
      showScene('intro');
      $('#intro-title').tabIndex = -1;
      $('#intro-title').focus({ preventScroll: true });
    }
  }
  window.addEventListener('popstate', route);
  window.addEventListener('hashchange', route);

  /* ------------------------------------------------------------------------
     Panel (native <dialog>: focus trap + Esc for free)
     ------------------------------------------------------------------------ */
  const panel = $('#panel');
  const panelBody = $('#panel-body');
  let panelReturn = null;
  let panelOnClose = null;

  function openPanel(html, returnEl, onClose) {
    panelBody.innerHTML = html;
    panelReturn = returnEl || document.activeElement;
    panelOnClose = onClose || null;
    panel.showModal();
    panel.scrollTop = 0;
    const heading = $('#panel-title', panel);
    if (heading) { heading.tabIndex = -1; heading.focus(); }
  }
  panel.addEventListener('close', () => {
    if (panelOnClose) panelOnClose();
    panelOnClose = null;
    if (panelReturn && document.contains(panelReturn)) panelReturn.focus({ preventScroll: true });
  });
  panel.addEventListener('click', (e) => {
    if (e.target === panel || e.target.closest('[data-close]')) panel.close();
    if (e.target.closest('[aria-disabled="true"]')) e.preventDefault();
  });

  $$('.obj').forEach((obj) => {
    obj.addEventListener('click', () => openPanel(LAB_ITEMS[obj.dataset.item], obj));
  });

  /* ------------------------------------------------------------------------
     Particles — ambient motes drifting up through the light
     ------------------------------------------------------------------------ */
  const Particles = (() => {
    const canvas = $('#particles');
    const ctx = canvas.getContext('2d');
    const COLORS = ['255,226,170', '255,170,200', '255,240,220', '210,190,255'];
    let motes = [];
    let raf = 0;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let scene = 'intro';

    const sprites = COLORS.map((c) => {
      const s = document.createElement('canvas');
      s.width = s.height = 32;
      const g = s.getContext('2d');
      const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      grad.addColorStop(0, `rgba(${c},1)`);
      grad.addColorStop(0.35, `rgba(${c},.55)`);
      grad.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = grad;
      g.fillRect(0, 0, 32, 32);
      return s;
    });

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(70, Math.max(24, (w * h) / 24000)));
      motes = Array.from({ length: n }, () => spawn(true));
    }

    function spawn(anywhere) {
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : h + 20,
        z: 0.4 + Math.random() * 0.9,             // depth: size, speed, parallax
        vx: (Math.random() - 0.5) * 0.15,
        vy: -(0.12 + Math.random() * 0.35),
        tw: Math.random() * Math.PI * 2,
        s: sprites[(Math.random() * sprites.length) | 0],
      };
    }

    let lastScroll = 0;
    function frame() {
      ctx.clearRect(0, 0, w, h);
      const scroll = scene === 'world' ? viewport.scrollLeft : 0;
      const ds = scroll - lastScroll;
      lastScroll = scroll;
      for (const m of motes) {
        m.x += m.vx * m.z - ds * 0.25 * m.z;
        m.y += m.vy * m.z;
        m.tw += 0.02;
        if (m.y < -20) Object.assign(m, spawn(false));
        if (m.x < -20) m.x += w + 40;
        if (m.x > w + 20) m.x -= w + 40;
        const size = 4 + m.z * 7;
        ctx.globalAlpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(m.tw)) * m.z;
        ctx.drawImage(m.s, m.x - size / 2, m.y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }

    function start() {
      cancelAnimationFrame(raf);
      if (reduced() || document.hidden) { ctx.clearRect(0, 0, w, h); return; }
      raf = requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', start);
    motionQuery.addEventListener('change', start);

    return {
      start,
      setScene(name) { scene = name; lastScroll = viewport.scrollLeft; },
    };
  })();

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  current = null;
  route();
  Particles.start();
})();
