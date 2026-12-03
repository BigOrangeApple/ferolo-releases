// Ferolo website motion. Everything here is decoration: the page reads the same without it.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // Header line once the page scrolls.
  const top = $('.top');
  const onScroll = () => top.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // ---- Hero: the real Move chat flow ----
  const app = $('#demo');
  if (app) {
    const cursor = $('#cursor'), sheet = $('#sheet'), picker = $('#picker');
    const src = $('#src'), dst = $('#dst'), btn = $('#movebtn'), pick = $('#pick');
    const ntext = $('#ntext'), nfill = $('#nfill');
    const steps = ['s-cursor', 's-press', 's-picker', 's-pick', 's-read', 's-notice', 's-fly', 's-done'];
    let run = 0;

    const centre = (el, dx = 0, dy = 0) => {
      const a = app.getBoundingClientRect(), b = el.getBoundingClientRect();
      return [b.left - a.left + b.width / 2 + dx, b.top - a.top + b.height / 2 + dy];
    };
    const moveCursor = (x, y) => { cursor.style.transform = `translate(${x}px, ${y}px)`; };
    const click = () => { cursor.classList.remove('click'); void cursor.offsetWidth; cursor.classList.add('click'); };
    const aimSheet = () => {
      const a = app.getBoundingClientRect(), s = src.getBoundingClientRect(), d = dst.getBoundingClientRect();
      sheet.style.left = (s.left - a.left) + 'px'; sheet.style.top = (s.top - a.top) + 'px';
      sheet.style.width = Math.min(s.width, d.width) + 'px';
      app.style.setProperty('--dx', (d.left - s.left) + 'px');
      app.style.setProperty('--dy', (d.top - s.top) + 'px');
    };
    const placePicker = () => {
      const a = app.getBoundingClientRect(), b = btn.getBoundingClientRect();
      picker.style.left = Math.max(8, b.right - a.left - picker.offsetWidth) + 'px';
      picker.style.top = (b.bottom - a.top + 6) + 'px';
    };
    const reset = () => {
      app.classList.remove(...steps);
      ntext.textContent = 'Reading the chat…'; nfill.style.width = '0';
      const a = app.getBoundingClientRect();
      cursor.style.transition = 'none'; moveCursor(a.width * 0.55, a.height + 10);
      void cursor.offsetWidth; cursor.style.transition = '';
    };
    const finish = () => {
      app.classList.remove('s-cursor', 's-press', 's-picker', 's-pick', 's-read', 's-fly');
      app.classList.add('s-notice', 's-done');
      ntext.textContent = 'Moved to Personal.'; nfill.style.width = '100%';
    };

    async function play() {
      const me = ++run, go = () => me === run;
      reset(); aimSheet(); placePicker();
      if (still) { finish(); return; }
      await sleep(900); if (!go()) return;
      app.classList.add('s-cursor'); moveCursor(...centre(btn, -2, -2));
      await sleep(950); if (!go()) return;
      click(); app.classList.add('s-press');
      await sleep(160); app.classList.remove('s-press'); app.classList.add('s-picker');
      await sleep(650); if (!go()) return;
      moveCursor(...centre(pick, 10, -2));
      await sleep(850); if (!go()) return;
      click(); app.classList.add('s-pick');
      await sleep(320); if (!go()) return;
      app.classList.remove('s-picker', 's-cursor'); app.classList.add('s-read', 's-notice');
      requestAnimationFrame(() => { nfill.style.width = '45%'; });
      await sleep(900); if (!go()) return;
      ntext.textContent = 'Moving into Personal…'; nfill.style.width = '80%';
      app.classList.add('s-fly');
      await sleep(1500); if (!go()) return;
      app.classList.remove('s-read');
      finish();
    }
    $('#replay').addEventListener('click', play);
    addEventListener('resize', () => { aimSheet(); placePicker(); });
    // Start after the headline has risen in.
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(play, still ? 0 : 500));
  }

  // ---- Feature demos: each runs while it is on screen ----
  function onScreen(el, start) {
    let stop = null;
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !stop) stop = start();
      else if (!e.isIntersecting && stop) { stop(); stop = null; }
    }, { threshold: 0.35 }).observe(el);
  }
  const looper = (body) => () => { const t = { on: true }; body(t); return () => { t.on = false; }; };

  // A: switching accounts. Clicking a tile switches; it cycles on its own until clicked.
  const acc = $('#st-acc');
  if (acc) {
    const tiles = $$('.tile', acc), parts = $$('.swap', acc), name = $('#acc-name'), svc = $('#acc-svc');
    let idx = 0, held = 0;
    const show = async (i, animate = true) => {
      idx = i;
      tiles.forEach((t, k) => { t.classList.toggle('on', k === i); t.setAttribute('aria-selected', k === i); });
      if (animate && !still) { parts.forEach((p) => p.classList.add('out')); await sleep(180); }
      name.textContent = tiles[i].dataset.n; svc.textContent = tiles[i].dataset.s;
      parts.forEach((p, k) => setTimeout(() => p.classList.remove('out'), still ? 0 : k * 60));
    };
    tiles.forEach((t, k) => t.addEventListener('click', () => { held = Date.now(); show(k); }));
    if (!still) onScreen(acc, looper(async (t) => {
      while (t.on) { await sleep(1900); if (t.on && Date.now() - held > 6000) show((idx + 1) % tiles.length); }
    }));
  }

  // D: ⌘K search types a query and the list narrows.
  const srch = $('#st-search');
  if (srch) {
    const out = $('#q-text', srch), items = $$('li', srch);
    const filter = (q) => {
      let first = true;
      items.forEach((li) => {
        const hit = !q || li.dataset.k.includes(q);
        li.classList.toggle('hide', !hit);
        li.classList.toggle('sel', hit && first && !!q); if (hit) first = false;
      });
    };
    const typeOut = async (t, word) => {
      for (let i = 1; i <= word.length && t.on; i++) { out.textContent = word.slice(0, i); filter(word.slice(0, i)); await sleep(110); }
    };
    if (still) { out.textContent = 'budget'; filter('budget'); }
    else onScreen(srch, looper(async (t) => {
      while (t.on) {
        out.textContent = ''; filter(''); await sleep(900);
        for (const word of ['budget', 'back up']) {
          await typeOut(t, word); await sleep(1700);
          while (t.on && out.textContent) { out.textContent = out.textContent.slice(0, -1); filter(out.textContent); await sleep(45); }
          await sleep(500);
        }
      }
    }));
  }

  // C: usage bars fill and count up once.
  const use = $('#st-usage');
  if (use) {
    const fill = () => $$('.tr b', use).forEach((b) => {
      const v = +b.dataset.v, label = b.parentElement.nextElementSibling;
      b.style.width = v + '%';
      if (still) { label.textContent = v + '%'; return; }
      const t0 = performance.now();
      const tick = (now) => { const p = Math.min(1, (now - t0) / 1400), e = 1 - Math.pow(1 - p, 3);
        label.textContent = Math.round(v * e) + '%'; if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
    let done = false;
    onScreen(use, () => { if (!done) { done = true; fill(); } return () => {}; });
  }

  // B: one prompt, three answers.
  const ask = $('#st-ask');
  if (ask) {
    const out = $('#ask-text', ask), key = $('#ask-key', ask), lines = $$('.col', ask).map((c) => $$('.ln', c));
    const q = 'Which of these two job offers pays more over three years?';
    const end = () => { out.textContent = q; lines.flat().forEach((l) => { l.style.width = l.dataset.w + '%'; }); };
    if (still) end();
    else onScreen(ask, looper(async (t) => {
      while (t.on) {
        out.textContent = ''; lines.flat().forEach((l) => { l.style.transition = 'none'; l.style.width = '0'; });
        await sleep(50); lines.flat().forEach((l) => { l.style.transition = ''; });
        await sleep(700);
        for (let i = 1; i <= q.length && t.on; i++) { out.textContent = q.slice(0, i); await sleep(32); }
        await sleep(400); key.classList.add('hit'); await sleep(260); key.classList.remove('hit');
        const speeds = [420, 560, 340];
        await Promise.all(lines.map(async (col, c) => {
          await sleep(c * 180);
          for (const l of col) { if (!t.on) return; l.style.width = l.dataset.w + '%'; await sleep(speeds[c]); }
        }));
        await sleep(3200);
      }
    }));
  }
})();
