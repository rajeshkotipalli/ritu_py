/* Hash router. Each view returns { title, html, header?, ink?, mount? }. */
(function (R) {
  'use strict';
  const { $ } = R.util;
  let cleanup = null;

  const routes = [
    [/^$/, 'home'], [/^blends$/, 'blends'], [/^blend\/([\w-]+)$/, 'blend'], [/^wishlist$/, 'wishlist'],
    [/^gifts$/, 'gifts'], [/^story$/, 'story'], [/^quiz$/, 'quiz'], [/^brewing(?:\/([\w-]+))?$/, 'brewing'],
    [/^checkout$/, 'checkout'], [/^order\/([\w-]+)$/, 'order'], [/^orders$/, 'orders'],
    [/^help(?:\/([\w-]+))?$/, 'help'], [/^contact$/, 'contact'], [/^privacy$/, 'privacy']
  ];

  function parse() {
    const raw = location.hash.replace(/^#\/?/, '');
    const [path, qs] = raw.split('?');
    return { path: path.replace(/\/$/, ''), query: new URLSearchParams(qs || '') };
  }

  function render(first) {
    if (typeof cleanup === 'function') { try { cleanup(); } catch (e) { /* view already gone */ } }
    cleanup = null;
    const { path, query } = parse();
    let view = null;
    for (const [re, name] of routes) {
      const m = path.match(re);
      if (m) { view = R.views[name](m.slice(1), query); break; }
    }
    if (!view) view = R.views.missing();
    const main = $('#main');
    main.innerHTML = view.html;
    document.title = view.title === 'Tea for six seasons' ? 'RITU, loose leaf tea for six seasons' : `${view.title} | RITU`;
    document.body.dataset.hdr = view.header || 'solid';
    document.body.dataset.page = path.split('/')[0] || 'home';
    document.documentElement.style.setProperty('--over-ink', view.ink || '#fff');
    document.body.classList.remove('menu-open');
    $('#nav').querySelectorAll('a').forEach((a) => {
      const on = a.getAttribute('href') === `#/${path.split('/')[0]}`;
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (!first && !(path === '' && R.router.keepScroll)) window.scrollTo({ top: 0, behavior: 'instant' });
    R.ui.solidCheck();
    if (view.mount) cleanup = view.mount(main);
    R.ui.solidCheck();
    if (!first) {
      const h = $('h1', main);
      if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    }
  }

  R.router = {
    refresh() { R.router.keepScroll = true; render(false); R.router.keepScroll = false; },
    start() {
      window.addEventListener('hashchange', () => render(false));
      render(true);
    }
  };

  R.ui.init();
  R.router.start();
})(window.RITU);
