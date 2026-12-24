(() => {
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');

  const page = $('#page');
  const cursor = $('.cursor');
  const bar = $('.progress i');
  const burst = $('.burst');
  const pointer = { x: innerWidth / 2, y: innerHeight / 2, at: 0 };

  // The frame stays put while pages swap, so its links must not depend on the current folder.
  $$('.film a, .top a, .foot a').forEach(a => { if (!a.getAttribute('href').startsWith('#')) a.href = a.href; });

  /* ---------- film strip: rolls with the page, one frame per project ---------- */
  const reel = $('.film__roll'), narrow = matchMedia('(max-width: 767px)');
  const film = { at: 0, size: 1 };
  const frames = [...reel.children];
  for (let i = 0; i < 2; i++) reel.append(...frames.map(f => f.cloneNode(true)));
  function measureFilm() { film.size = frames.length * frames[0][narrow.matches ? 'offsetWidth' : 'offsetHeight'] || 1; }
  function rollFilm(dt) {
    if (!calm.matches) film.at += dt * 0.012;
    const d = -((film.at + scrollY * 0.45) % film.size);
    reel.style.transform = `translate${narrow.matches ? 'X' : 'Y'}(${d}px)`;
  }

  /* ---------- home page, the wall: pictures drift a little with the mouse ---------- */
  let wall;
  const drift = { x: 0, y: 0 };
  function sway() {
    if (!wall || calm.matches || !mouse.matches || !pointer.at) return;
    const x = pointer.x / innerWidth - 0.5, y = pointer.y / innerHeight - 0.5;
    if (Math.abs(x - drift.x) + Math.abs(y - drift.y) < 0.002) return;
    drift.x = lerp(drift.x, x, 0.07); drift.y = lerp(drift.y, y, 0.07);
    wall.style.setProperty('--px', drift.x.toFixed(4)); wall.style.setProperty('--py', drift.y.toFixed(4));
  }

  /* ---------- home page, the store: the TV shows a project only while its tape (or the TV after it) is pointed at ---------- */
  function openStore() {
    const store = $('.store', page);
    if (!store) return;
    const tapes = $$('.tape', store), set = $('.tv__set', store), snow = $('.tv__snow', store), home = set.href;
    let at = -1, off;
    const tune = i => {
      clearTimeout(off);
      if (i === at) return;
      at = i;
      const tape = tapes[i];
      for (const key of ['bg', 'fg', 'light', 'pop']) {
        if (tape) store.style.setProperty(`--row-${key}`, tape.style.getPropertyValue(`--row-${key}`));
        else if (key === 'fg') store.style.removeProperty('--row-fg');
      }
      store.classList.toggle('playing', !!tape);
      $$('[data-i]', store).forEach(el => el.classList.toggle('on', +el.dataset.i === i));
      set.href = tape ? tape.href : home;
      if (!calm.matches) snow.animate([{ opacity: 1 }, { opacity: 0.85, offset: 0.5 }, { opacity: 0 }], { duration: 300 });
    };
    // A short pause, so crossing the gap between two tapes does not switch the TV off.
    const rest = () => { clearTimeout(off); off = setTimeout(tune, 220, -1); };
    tapes.forEach((tape, i) => {
      tape.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') tune(i); });
      tape.addEventListener('pointerleave', rest);
      tape.addEventListener('focus', () => { if (tape.matches(':focus-visible')) tune(i); });
      tape.addEventListener('blur', rest);
    });
    set.addEventListener('pointerenter', () => clearTimeout(off));
    set.addEventListener('pointerleave', rest);
  }

  /* ---------- cursor ring, shrinks to a dot on anything clickable ---------- */
  const ring = { x: pointer.x, y: pointer.y };
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const now = performance.now();
    if (!root.classList.contains('has-cursor') && mouse.matches) {
      ring.x = e.clientX; ring.y = e.clientY;
      root.classList.add('has-cursor');
    }
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.at = now;
    paintCursor(e.target);
  }, { passive: true });
  function paintCursor(target) {
    const hit = target.closest?.('a, button');
    const row = target.closest?.('.row, .chips--big a, .film__cell, .top .pill, .print, .tape, .door, .tv__set, .store__show');
    cursor.classList.toggle('dot', !!hit);
    if (row) cursor.style.setProperty('--cur', getComputedStyle(row).getPropertyValue('--row-fg'));
    else cursor.style.removeProperty('--cur');
  }
  // Leaving the window or entering an embedded chart gives the normal cursor back.
  document.addEventListener('pointerout', e => {
    if (!e.relatedTarget || e.relatedTarget.tagName === 'IFRAME') root.classList.remove('has-cursor');
  });
  addEventListener('pointerdown', () => cursor.classList.add('down'));
  addEventListener('pointerup', () => cursor.classList.remove('down'));

  /* ---------- magnetic buttons ---------- */
  const magnets = $$('.magnet').map(el => {
    const m = { el, inner: $('.magnet__in', el), x: 0, y: 0, tx: 0, ty: 0 };
    el.addEventListener('pointermove', e => {
      if (!mouse.matches || calm.matches) return;
      const r = el.getBoundingClientRect();
      m.tx = (e.clientX - r.left - r.width / 2) * 0.4;
      m.ty = (e.clientY - r.top - r.height / 2) * 0.4;
    });
    el.addEventListener('pointerleave', () => { m.tx = m.ty = 0; });
    return m;
  });
  function pullMagnets() {
    for (const m of magnets) {
      if (Math.abs(m.x - m.tx) + Math.abs(m.y - m.ty) < 0.05) continue;
      m.x = lerp(m.x, m.tx, 0.14); m.y = lerp(m.y, m.ty, 0.14);
      m.inner.style.transform = `translate(${m.x.toFixed(2)}px, ${m.y.toFixed(2)}px)`;
    }
  }

  /* ---------- weighty scrolling and the bar at the top ---------- */
  const scroll = { on: false, y: 0, to: 0 };
  const depth = () => root.scrollHeight - innerHeight;
  addEventListener('wheel', e => {
    if (calm.matches || !mouse.matches || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    const step = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1;
    if (!scroll.on) { scroll.on = true; scroll.y = scroll.to = scrollY; }
    scroll.to = clamp(scroll.to + e.deltaY * step, 0, depth());
  }, { passive: false });
  addEventListener('keydown', () => { scroll.on = false; });
  addEventListener('pointerdown', () => { scroll.on = false; });
  function glide() {
    if (scroll.on) {
      scroll.y = lerp(scroll.y, scroll.to, 0.16);
      if (Math.abs(scroll.y - scroll.to) < 0.5) { scroll.y = scroll.to; scroll.on = false; }
      scrollTo({ top: scroll.y, behavior: 'instant' });
    }
    bar.style.transform = `scaleX(${clamp(scrollY / Math.max(depth(), 1), 0, 1)})`;
  }

  measureFilm();
  let last = performance.now();
  (function frame(now) {
    const dt = Math.min(now - last, 50); last = now;
    ring.x = lerp(ring.x, pointer.x, 0.24); ring.y = lerp(ring.y, pointer.y, 0.24);
    cursor.style.transform = `translate(${ring.x.toFixed(1)}px, ${ring.y.toFixed(1)}px)`;
    sway(); rollFilm(dt); pullMagnets(); glide();
    requestAnimationFrame(frame);
  })(last);

  /* ---------- starburst that floods the page with the next page's color ---------- */
  function flood(color, x, y) {
    if (calm.matches) return Promise.resolve();
    const k = Math.min(devicePixelRatio || 1, 2), w = burst.width = innerWidth * k, h = burst.height = innerHeight * k;
    const g = burst.getContext('2d'), points = 13, dip = 0.6;
    x *= k; y *= k;
    const reach = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) / (dip * Math.cos(Math.PI / points)) * 1.02;
    const start = performance.now(), time = 780;
    return new Promise(done => {
      // The timer is a backstop: hidden tabs do not get animation frames.
      const end = setTimeout(finish, time + 400);
      let over = false;
      function finish() { if (!over) { over = true; clearTimeout(end); done(); } }
      requestAnimationFrame(function draw(now) {
        if (over) return;
        const t = clamp((now - start) / time, 0, 1), size = reach * Math.pow(t, 2.1), turn = t * 2.4;
        g.clearRect(0, 0, w, h);
        g.fillStyle = color;
        g.beginPath();
        for (let i = 0; i < points * 2; i++) {
          const r = i % 2 ? size * dip : size, a = turn + i * Math.PI / points;
          g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        }
        g.fill();
        t < 1 ? requestAnimationFrame(draw) : finish();
      });
    });
  }

  /* ---------- pages ---------- */
  const cache = new Map();
  const clean = url => url.split('#')[0];
  function load(url) {
    url = clean(url);
    if (!cache.has(url)) {
      const got = fetch(url).then(r => { if (!r.ok) throw r.status; return r.text(); })
        .then(html => new DOMParser().parseFromString(html, 'text/html'));
      got.catch(() => cache.delete(url));
      cache.set(url, got);
    }
    return cache.get(url);
  }

  /* ---------- films: put the real player over the link; if it is blocked here, the link stays ---------- */
  function addPlayers() {
    $$('.frame[data-player]', page).forEach(box => {
      const film = document.createElement('iframe');
      Object.assign(film, { title: box.dataset.title, loading: 'lazy', allowFullscreen: true, referrerPolicy: 'strict-origin-when-cross-origin' });
      film.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
      film.src = box.dataset.player;
      box.append(film);
    });
  }
  document.addEventListener('securitypolicyviolation', e => {
    if (/^(frame|child|default)-src/.test(e.effectiveDirective)) $$('.frame[data-player] iframe').forEach(f => f.remove());
  });

  function dress() {
    addPlayers();
    light(page.dataset.nav);
    wall = $('.wall', page);
    openStore();
  }

  async function arrive(delay = 0) {
    page.classList.remove('leave');
    page.classList.add('wait');
    await wait(delay + 40);
    page.classList.add('arrive');
    page.classList.remove('wait');
    await wait(1200);
    page.classList.remove('arrive');
  }

  const glideTo = to => { if (calm.matches) scrollTo(0, to); else Object.assign(scroll, { on: true, y: scrollY, to }); };
  const light = ids => $$('.pill[data-nav]').forEach(a => a.classList.toggle('on', ids.split(' ').includes(a.dataset.nav)));

  let keep, trip = 0, shown = clean(location.href);
  async function go(url, { x = innerWidth / 2, y = innerHeight / 2, push = true, top = 0 } = {}) {
    const id = ++trip;
    let next, main;
    try { next = await load(url); main = $('#page', next); } catch (e) {}
    if (id !== trip) return;
    if (!main) { location.href = url; return; }
    const { bg, fg, light, pop } = main.dataset;
    shown = clean(url);

    clearTimeout(keep);
    if (push) {
      history.replaceState({ y: scrollY }, '');
      history.pushState({ y: 0 }, '', url);
    }
    scroll.on = false;
    root.classList.remove('intro');
    page.classList.remove('arrive');
    page.classList.add('leave');
    root.style.setProperty('--fg', fg);
    const filled = flood(bg, x, y);
    await wait(calm.matches ? 0 : 300);
    if (id !== trip) return;

    page.classList.add('wait');
    page.replaceChildren(...document.importNode(main, true).childNodes);
    for (const key of ['nav', 'bg', 'fg', 'light', 'pop']) page.dataset[key] = main.dataset[key] || '';
    root.style.setProperty('--light', light);
    root.style.setProperty('--pop', pop);
    document.title = next.title;
    dress();
    scrollTo({ top, behavior: 'instant' });
    await filled;
    if (id !== trip) return;

    root.style.setProperty('--bg', bg);
    root.classList.toggle('night', bg === '#0B0B0B');
    root.classList.toggle('day', bg === '#FFFFFF');
    $('meta[name=theme-color]').content = bg;
    burst.getContext('2d').clearRect(0, 0, burst.width, burst.height);
    paintCursor(document.elementFromPoint(pointer.x, pointer.y) || document.body);
    page.focus({ preventScroll: true });
    arrive();
  }

  const local = a => a && a.origin === location.origin && !a.target && !a.hasAttribute('download') && /(\/|\.html)$/.test(a.pathname);
  const same = a => clean(a.href).replace(/index\.html$/, '') === clean(location.href).replace(/index\.html$/, '');

  document.addEventListener('pointerover', e => {
    const a = e.target.closest?.('a[href]');
    if (local(a) && !same(a)) load(a.href).catch(() => {});
  });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.getAttribute('href').startsWith('#')) {
      const spot = $(a.getAttribute('href'));
      if (!spot || a.classList.contains('skip')) return;
      e.preventDefault();
      const to = clamp(spot.getBoundingClientRect().top + scrollY, 0, depth());
      glideTo(to);
      return;
    }
    if (!local(a) || location.protocol === 'file:') return;
    e.preventDefault();
    if (same(a)) { glideTo(0); return; }
    // Keyboard clicks have no position, so burst from the link itself.
    const r = a.getBoundingClientRect(), keyed = !e.clientX && !e.clientY;
    go(a.href, { x: keyed ? r.left + r.width / 2 : e.clientX, y: keyed ? r.top + r.height / 2 : e.clientY });
  });
  history.scrollRestoration = 'manual';
  // Remember how far down each visited page was, so Back and Forward land in the same spot.
  addEventListener('scroll', () => { clearTimeout(keep); keep = setTimeout(() => history.replaceState({ y: scrollY }, ''), 140); }, { passive: true });
  addEventListener('popstate', e => {
    if (clean(location.href) === shown) return;
    go(location.href, { x: pointer.x, y: pointer.y, push: false, top: e.state?.y || 0 });
  });

  /* ---------- copy button ---------- */
  const copy = $('.side__copy'), tip = $('.side__tip');
  let tipTimer;
  copy?.addEventListener('click', async () => {
    let ok = true;
    try { await navigator.clipboard.writeText(copy.dataset.copy); } catch (e) { ok = false; }
    tip.textContent = ok ? 'Copied!' : copy.dataset.copy;
    tip.classList.add('on');
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => tip.classList.remove('on'), ok ? 1400 : 5000);
  });

  /* ---------- start ---------- */
  dress();
  arrive(root.classList.contains('intro') ? 1700 : 0);
  let sizing;
  addEventListener('resize', () => { clearTimeout(sizing); sizing = setTimeout(() => { measureFilm(); }, 150); });
})();
