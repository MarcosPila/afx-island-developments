/* Shared behaviour: light/dark switch, mobile menu, social links, copy buttons, work filter. No animation. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;

  /* Social profiles: paste the full profile addresses here and every icon on every page starts working.
     Until a link is set, the icons are inert. Example: instagram: 'https://www.instagram.com/yourhandle' */
  const SOCIAL = {
    instagram: 'https://www.instagram.com/afxislanddevelopments/',
    facebook: 'https://www.facebook.com/profile.php?id=61597100485563',
  };
  $$('[data-social]').forEach((a) => {
    const url = SOCIAL[a.dataset.social];
    if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    else { a.title = 'Link coming soon'; a.addEventListener('click', (e) => e.preventDefault()); }
  });

  /* Light / dark: follows the system setting until the visitor uses the switch, then remembers the choice. */
  const effective = () => root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const labelSwitch = () => $$('[data-theme-toggle]').forEach((b) => b.setAttribute('aria-label', effective() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'));
  $$('[data-theme-toggle]').forEach((b) => b.addEventListener('click', () => {
    const next = effective() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('afx-theme', next); } catch {}
    labelSwitch();
  }));
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', labelSwitch);
  labelSwitch();

  /* Logo reveal (Home hero): play the animation once, muted, as the background of the green band. There is no still logo image:
     if the animation can't or shouldn't play (reduced motion, data saver, a slow or blocked video) the stage is removed and the
     hero closes up around the headline. */
  const reveal = $('#reveal');
  const video = reveal && $('video', reveal);
  const dropStage = () => { reveal.hidden = true; reveal.closest('.hero').classList.add('no-stage'); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData);
  if (video && !calm) {
    reveal.classList.add('is-animating');
    const giveUp = setTimeout(dropStage, 7000);              // never leave an empty space if the video is slow
    video.addEventListener('playing', () => { clearTimeout(giveUp); reveal.classList.add('is-playing'); }, { once: true });
    video.addEventListener('error', dropStage, { once: true });
    video.addEventListener('canplay', () => { video.play().catch(dropStage); }, { once: true });
    video.preload = 'auto';
    video.load();
  } else if (reveal) dropStage();

  const yr = $('#yr');
  if (yr) yr.textContent = new Date().getFullYear();

  const menu = $('#menuBtn');
  const setMenu = (open) => {
    root.classList.toggle('menu-open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  if (menu) {
    menu.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  }

  // copy buttons: <button data-copy="elementId">
  $$('[data-copy]').forEach((btn) => btn.addEventListener('click', () => {
    const el = document.getElementById(btn.dataset.copy);
    const old = btn.textContent;
    const done = (msg) => { btn.textContent = msg; setTimeout(() => { btn.textContent = old; }, 1500); };
    const select = () => {
      const r = document.createRange(); r.selectNodeContents(el);
      const s = getSelection(); s.removeAllRanges(); s.addRange(r); done('Selected');
    };
    try { navigator.clipboard.writeText(el.textContent.trim()).then(() => done('Copied'), select); } catch { select(); }
  }));

  // work page: filter the photos by category, and open a photo larger in a viewer
  const chips = $$('.chip[data-cat]');
  const shots = $$('.shot');
  if (chips.length) {
    chips.forEach((chip) => chip.addEventListener('click', () => {
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      shots.forEach((s) => { s.hidden = chip.dataset.cat !== 'all' && s.dataset.cat !== chip.dataset.cat; });
    }));
  }
  const viewer = $('#viewer');
  if (viewer && typeof viewer.showModal === 'function') {
    const img = $('#viewer-img'), cap = $('#viewer-cap'), go = $('#viewer-go');
    let list = [], at = 0;
    const show = (i) => {
      at = (i + list.length) % list.length;
      const b = list[at]; img.src = b.dataset.full; img.alt = b.dataset.title + ': ' + b.dataset.desc; cap.textContent = b.dataset.title + '. ' + b.dataset.desc; go.href = 'quote.html?trade=' + (b.dataset.trade || '');
    };
    $$('.shot-btn').forEach((btn) => btn.addEventListener('click', () => {
      list = $$('.shot-btn').filter((x) => !x.closest('.shot').hidden); show(list.indexOf(btn)); viewer.showModal();
    }));
    $('.viewer-x', viewer).addEventListener('click', () => viewer.close());
    $('.viewer-nav.prev', viewer).addEventListener('click', () => show(at - 1));
    $('.viewer-nav.next', viewer).addEventListener('click', () => show(at + 1));
    viewer.addEventListener('click', (e) => { if (e.target === viewer || e.target.classList.contains('viewer-in')) viewer.close(); });
    viewer.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(at - 1); else if (e.key === 'ArrowRight') show(at + 1); });
    viewer.addEventListener('close', () => { img.removeAttribute('src'); });
    const want = decodeURIComponent(location.hash.slice(1));
    const first = want && $$('.shot-btn').find((x) => x.dataset.full.endsWith('/' + want + '.jpg'));
    if (first) first.click();
  }
})();
