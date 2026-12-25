(() => {
  const $ = (s, r = document) => r.querySelector(s);
  // Resolved from this file, so image paths work from / and /ecommerce/ alike.
  const base = new URL('assets/demo/', document.currentScript.src).href;
  const photo = (k, side) => `${base}${k}-${side}.jpg`;
  const data = JSON.parse($('#sample-data')?.textContent || '{}');
  const keys = Object.keys(data);

  const top = $('.top');
  if (top) {
    const onScroll = () => top.classList.toggle('scrolled', scrollY > 8);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Small-screen menu
  const menuBtn = $('.menu-btn');
  if (menuBtn) {
    const nav = $('#site-nav');
    const setMenu = (open) => {
      menuBtn.setAttribute('aria-expanded', open);
      top.classList.toggle('open', open);
    };
    const isOpen = () => top.classList.contains('open');
    menuBtn.addEventListener('click', () => setMenu(!isOpen()));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('click', (e) => { if (isOpen() && !top.contains(e.target)) setMenu(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen()) { setMenu(false); menuBtn.focus(); }
    });
    top.addEventListener('focusout', (e) => { if (e.relatedTarget && !top.contains(e.relatedTarget)) setMenu(false); });
  }

  // Comparison slider
  const compare = $('#compare');
  if (compare) {
    const handle = $('.handle', compare);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let pos = 50, raf = 0, touched = false;
    const set = (v) => {
      pos = Math.min(100, Math.max(0, v));
      const n = Math.round(pos);
      compare.style.setProperty('--pos', pos + '%');
      handle.setAttribute('aria-valuenow', n);
      handle.setAttribute('aria-valuetext', `${n}% before, ${100 - n}% after`);
    };
    const stop = () => { touched = true; cancelAnimationFrame(raf); raf = 0; };
    // Ease to a position; used by the Before and After buttons and after a demo change.
    const glide = (to) => {
      stop();
      if (calm) return set(to);
      const from = pos, start = performance.now();
      const tick = (t) => {
        const p = Math.min(1, Math.max(0, (t - start) / 420));
        set(from + (to - from) * (1 - (1 - p) ** 3));
        raf = p < 1 ? requestAnimationFrame(tick) : 0;
      };
      raf = requestAnimationFrame(tick);
    };
    compare.querySelectorAll('.tag').forEach((b) => b.addEventListener('click', () => glide(Number(b.dataset.to))));
    const fromEvent = (e) => {
      const r = compare.getBoundingClientRect();
      set((e.clientX - r.left) / r.width * 100);
    };
    compare.addEventListener('pointerdown', (e) => {
      if (e.button || e.target.closest('.tag')) return;
      stop();
      compare.setPointerCapture(e.pointerId);
      fromEvent(e);
    });
    compare.addEventListener('pointermove', (e) => {
      if (compare.hasPointerCapture(e.pointerId)) fromEvent(e);
    });
    handle.addEventListener('keydown', (e) => {
      const step = { ArrowLeft: -4, ArrowDown: -4, ArrowRight: 4, ArrowUp: 4, PageDown: -20, PageUp: 20 }[e.key];
      const to = step ? pos + step : e.key === 'Home' ? 0 : e.key === 'End' ? 100 : null;
      if (to === null) return;
      e.preventDefault();
      stop();
      set(to);
    });
    // One short sweep on load shows that the handle moves.
    if (!calm) {
      let start;
      const sweep = (t) => {
        start ??= t;
        const p = Math.min(1, (t - start) / 1800);
        set(50 + Math.sin(p * Math.PI * 2) * 13 * (1 - p * .4));
        if (p < 1) raf = requestAnimationFrame(sweep); else { set(50); raf = 0; }
      };
      addEventListener('load', () => { if (!touched) raf = requestAnimationFrame(sweep); });
      compare.addEventListener('focusin', stop);
    }

    const thumbs = [...document.querySelectorAll('.rail button')];
    let wanted;
    thumbs.forEach((b) => b.addEventListener('click', async () => {
      const k = wanted = b.dataset.k, d = data[k];
      thumbs.forEach((x) => x.setAttribute('aria-pressed', x === b));
      const urls = ['before', 'after'].map((side) => photo(k, side));
      await Promise.all(urls.map((u) => { const i = new Image(); i.src = u; return i.decode().catch(() => {}); }));
      if (wanted !== k) return;
      stop();
      const before = $('.before img', compare), after = $('.after', compare);
      compare.dataset.k = k;
      before.src = urls[0]; before.alt = d.b;
      after.src = urls[1]; after.alt = d.a;
      $('#cap-name').textContent = d.n;
      $('#cap-product').textContent = d.p;
      if (!calm) [before, after].forEach((i) => i.animate([{ opacity: .25 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' }));
      set(50);
    }));
  }

  // Lightbox: before/after pairs (e-commerce) or single demo images (local)
  const box = $('#lightbox');
  if (box) {
    let current = 0, opener;
    const zooms = [...document.querySelectorAll('[data-zoom]')];
    const showSingle = (i) => {
      current = (i + zooms.length) % zooms.length;
      const at = (n) => zooms[n % zooms.length].dataset.zoom;
      const from = $('img', zooms[current]), img = $('#lb-image');
      img.width = from.getAttribute('width'); img.height = from.getAttribute('height');
      img.src = from.src; img.alt = from.alt;
      box.dataset.view = at(current).toLowerCase();
      $('#lb-count').textContent = at(current);
      $('[data-step]', box).textContent = `Show ${at(current + 1).toLowerCase()} view`;
      $('.lb-pan', box).scrollLeft = 0;
      box.scrollTop = 0;
    };
    const showPair = (i) => {
      current = (i + keys.length) % keys.length;
      const k = keys[current], d = data[k];
      $('#lb-title').textContent = d.n;
      $('#lb-product').textContent = d.p;
      $('#lb-count').textContent = `${current + 1} of ${keys.length}`;
      $('#lb-caption').textContent = d.c;
      $('#lb-before').src = photo(k, 'before'); $('#lb-before').alt = d.b;
      $('#lb-after').src = photo(k, 'after'); $('#lb-after').alt = d.a;
      box.scrollTop = 0;
    };
    const show = zooms.length ? showSingle : showPair;
    const open = (button, i) => {
      opener = button;
      show(i);
      document.body.style.paddingRight = innerWidth - document.documentElement.clientWidth + 'px';
      document.body.classList.add('locked');
      box.showModal();
      box.scrollTop = 0;
      $('.close', box).focus();
    };
    document.querySelectorAll('.sample').forEach((card) => {
      $('button', card).addEventListener('click', (e) => open(e.currentTarget, keys.indexOf(card.dataset.sample)));
    });
    zooms.forEach((b, i) => b.addEventListener('click', () => open(b, i)));
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
    $('.close', box).addEventListener('click', () => box.close());
    box.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => show(current + Number(b.dataset.step))));
    box.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        if (e.target.closest('.lb-pan')) return; // arrows pan the image here
        e.preventDefault();
        show(current + (e.key === 'ArrowRight' ? 1 : -1));
        return;
      }
      if (e.key !== 'Tab') return;
      const f = [...box.querySelectorAll('button')], first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    box.addEventListener('close', () => {
      document.body.classList.remove('locked');
      document.body.style.paddingRight = '';
      opener?.focus({ preventScroll: true });
    });
  }
})();
