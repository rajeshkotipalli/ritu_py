/* Shared interface: icons, cards, header, bag drawer, search, toasts, timer. */
(function (R) {
  'use strict';
  const { $, $$, clamp, esc, money, img } = R.util;
  const S = R.store;

  const paths = {
    left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
    close: 'M6 6l12 12M18 6L6 18', search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4.2-4.2',
    heart: 'M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0112 7.4a4.3 4.3 0 017.5 2.4C19.5 15.4 12 20 12 20z',
    bag: 'M5 8h14l-1 12H6L5 8zM9 8V6a3 3 0 016 0v2', menu: 'M4 7h16M4 12h16M4 17h16'
  };
  const icon = (n) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[n]}"/></svg>`;

  const ui = R.ui = {};
  ui.icon = icon;
  ui.clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  ui.sizePicker = (id) => `
    <div class="sizes" role="group" aria-label="Tin size" data-sizes>
      ${[50, 100, 250].map((s) => `<button type="button" data-size="${s}" aria-pressed="${S.state.size === s}">${s} g</button>`).join('')}
    </div>`;

  ui.wishButton = (id) => {
    const on = S.wished(id);
    return `<button type="button" class="round wish" data-wish="${id}" aria-pressed="${on}" aria-label="Save ${R.blend(id).name} to wishlist">${icon('heart')}</button>`;
  };

  ui.card = (b) => {
    const bits = b.scene.filter((s) => !s[6]).slice(0, 3);
    return `
    <article class="card" style="${R.views.themeVars(b.theme)}">
      <a class="card-art" href="#/blend/${b.id}" aria-label="${b.name}, ${b.title}">
        ${bits.map((s, i) => `<img class="card-bit b${i}" src="${img(s[0])}" alt="" loading="lazy">`).join('')}
        <span class="card-tin">${R.tin(b, { label: false })}</span>
      </a>
      <div class="card-body">
        <p class="s-when">${b.season}</p>
        <h3><a href="#/blend/${b.id}">${b.name}</a></h3>
        <p class="card-title">${b.title}</p>
        <div class="buy-row">
          <output class="price" data-price="${b.id}">${money(b.price[S.state.size])}</output>
          <button class="btn btn-ink btn-sm" data-add="${b.id}">Add to bag</button>
          ${ui.wishButton(b.id)}
        </div>
      </div>
    </article>`;
  };

  ui.banner = (title, text, b, bits = []) => `
    <section class="banner" style="${R.views.themeVars(b.theme)}">
      ${bits.map((n, i) => `<img class="bn b${i}" src="${img(n)}" alt="">`).join('')}
      <div class="wrap"><h1>${title}</h1><p>${text}</p></div>
    </section>`;

  ui.empty = (title, text, href, label) => `
    <div class="empty"><h2>${title}</h2><p>${text}</p><a class="btn btn-ink" href="${href}">${label}</a></div>`;

  ui.line = (l, editable) => {
    const key = esc(S.lineKey(l));
    const name = l.type === 'tin' ? `${R.blend(l.id).name}, ${R.blend(l.id).title.toLowerCase()}` : `Gift box of ${l.tins.length} tins`;
    const sub = l.type === 'tin' ? `${l.size} g tin` : l.tins.map((id) => R.blend(id).name).join(', ') + (l.note ? `. Note: “${esc(l.note)}”` : '');
    const art = l.type === 'tin' ? `<span class="line-art" style="--seg:${R.blend(l.id).theme.c2}">${R.tin(R.blend(l.id), { label: false })}</span>`
      : `<span class="line-art box-art" aria-hidden="true">${l.tins.slice(0, 3).map((id) => R.tin(R.blend(id), { label: false })).join('')}</span>`;
    const qty = editable
      ? `<div class="stepper sm" role="group" aria-label="Quantity for ${esc(name)}">
          <button type="button" data-lq="-1" data-line="${key}" aria-label="One fewer">${icon('minus')}</button>
          <output>${l.qty}</output>
          <button type="button" data-lq="1" data-line="${key}" aria-label="One more">${icon('plus')}</button></div>
         <button type="button" class="link" data-lq="-99" data-line="${key}">Remove</button>`
      : `<span>Qty ${l.qty}</span>`;
    return `<li class="line">${art}<div><strong>${name}</strong><small>${sub}</small>${qty}</div><b>${money(S.linePrice(l) * l.qty)}</b></li>`;
  };

  /* ---------- Toast ---------- */
  let toastTimer = 0;
  ui.toast = (msg, opt) => {
    const el = $('#toast');
    el.innerHTML = `<span>${esc(msg)}</span>${opt && opt.action ? `<button class="link" type="button">${esc(opt.action)}</button>` : ''}`;
    const btn = $('button', el);
    if (btn) btn.onclick = () => { el.classList.remove('show'); opt.run(); };
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 4500);
  };

  /* ---------- Drawers ---------- */
  let opener = null;
  const openDialog = (d) => {
    opener = document.activeElement;
    if (!d.open) d.showModal();
    document.body.classList.add('lock');
  };
  const closeDialog = (d) => { if (d.open) d.close(); };
  ui.openBag = () => { renderBag(); openDialog($('#bag')); };
  ui.openSearch = () => { openDialog($('#search')); const i = $('#q'); i.value = ''; runSearch(''); i.focus(); };

  function renderBag() {
    const body = $('#bag-body');
    const n = S.count();
    $('#bag-title').textContent = n ? `Your bag (${n})` : 'Your bag';
    if (!n) {
      body.innerHTML = `<div class="empty"><p>Your bag is empty.</p><a class="btn btn-ink" href="#/blends" data-close>Browse the blends</a></div>`;
      return;
    }
    const sub = S.subtotal(), left = R.config.freeShippingFrom - sub;
    body.innerHTML = `
      <p class="ship-note">${left > 0 ? `Add ${money(left)} more for free delivery.` : 'You have free standard delivery.'}</p>
      <div class="meter" aria-hidden="true"><i style="width:${clamp(sub / R.config.freeShippingFrom * 100, 0, 100)}%"></i></div>
      <ul class="lines">${S.state.bag.map((l) => ui.line(l, true)).join('')}</ul>
      <div class="bag-foot">
        <p class="row"><span>Subtotal</span><b>${money(sub)}</b></p>
        <p class="fine">Delivery is worked out at checkout.</p>
        <a class="btn btn-ink btn-wide" href="#/checkout" data-close>Check out</a>
      </div>`;
  }

  function runSearch(q) {
    const out = $('#results');
    const t = q.trim().toLowerCase();
    const pages = [['Our story', '#/story'], ['Find your season', '#/quiz'], ['Gift boxes', '#/gifts'], ['Brewing guide', '#/brewing'], ['Help', '#/help'], ['Contact', '#/contact'], ['Your wishlist', '#/wishlist'], ['Your orders', '#/orders']];
    const hit = (b) => !t || [b.name, b.title, b.season, b.leaf, b.family, b.flavour, b.hindi, ...b.ingredients.map((g) => g[1]), ...b.tasting].join(' ').toLowerCase().includes(t);
    const blends = R.yearFromNow().filter(hit);
    const pg = t ? pages.filter((p) => p[0].toLowerCase().includes(t)) : [];
    out.innerHTML = (blends.length ? blends.map((b) => `<li><a href="#/blend/${b.id}" data-close><span class="res-tin" style="--seg:${b.theme.tin}">${R.tin(b, { label: false })}</span><span><strong>${b.name}</strong><small>${b.title}, ${money(b.price[100])} for 100 g</small></span></a></li>`).join('') : '')
      + pg.map((p) => `<li><a href="${p[1]}" data-close><span><strong>${p[0]}</strong></span></a></li>`).join('')
      || `<li class="none">No blends match “${esc(q)}”. Try a season, an ingredient or a flavour such as rose, mint or spice.</li>`;
  }

  /* ---------- Timer (kept in saved state, so it survives page changes) ---------- */
  ui.startTimer = (id, secs) => { S.state.timer = { id, end: Date.now() + secs * 1000, total: secs, done: false }; S.save('timer'); };
  ui.stopTimer = () => { S.state.timer = null; S.save('timer'); };
  setInterval(() => {
    const t = S.state.timer;
    if (t && !t.done && t.end <= Date.now()) {
      t.done = true; S.save('timer');
      ui.toast(`Your ${R.blend(t.id).name} is ready. Strain it now.`);
    }
  }, 1000);

  /* ---------- Header ---------- */
  function header() {
    const bar = $('#bar');
    const n = S.count(), w = S.state.wish.length;
    $('[data-bag-n]').textContent = n; $('[data-bag-n]').hidden = !n;
    $('[data-wish-n]').textContent = w; $('[data-wish-n]').hidden = !w;
    $('#bag-btn').setAttribute('aria-label', `Open bag, ${n} ${n === 1 ? 'item' : 'items'}`);
    bar.dataset.ready = '1';
  }
  const solidCheck = () => {
    const over = document.body.dataset.hdr === 'over';
    let solid = !over || window.scrollY > 4 && false;
    if (over) {
      const hero = $('main .stage-track, main > section:first-of-type');
      solid = hero ? hero.getBoundingClientRect().bottom < 72 : true;
    }
    $('#bar').classList.toggle('solid', solid);
  };
  ui.solidCheck = solidCheck;

  /* ---------- Global events ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target;
    const add = t.closest('[data-add]');
    if (add) {
      const b = R.blend(add.dataset.add);
      S.add({ type: 'tin', id: b.id, size: S.state.size, qty: Number(add.dataset.count) || 1 });
      add.classList.remove('pop'); void add.offsetWidth; add.classList.add('pop');
      ui.toast(`${b.name}, ${S.state.size} g added`, { action: 'View bag', run: ui.openBag });
      return;
    }
    const size = t.closest('[data-size]');
    if (size) { S.setSize(Number(size.dataset.size)); return; }
    const wish = t.closest('[data-wish]');
    if (wish) {
      const on = S.toggleWish(wish.dataset.wish);
      ui.toast(on ? `${R.blend(wish.dataset.wish).name} saved` : `${R.blend(wish.dataset.wish).name} removed`, on ? { action: 'View wishlist', run: () => { location.hash = '#/wishlist'; } } : null);
      return;
    }
    const lq = t.closest('[data-lq]');
    if (lq) {
      const key = lq.dataset.line, line = S.state.bag.find((l) => S.lineKey(l) === key);
      if (line) S.setQty(key, line.qty + Number(lq.dataset.lq));
      return;
    }
    const open = t.closest('[data-open]');
    if (open) { open.dataset.open === 'bag' ? ui.openBag() : ui.openSearch(); return; }
    if (t.closest('[data-close]')) {
      $$('dialog[open]').forEach(closeDialog);
      return;
    }
    if (t.matches('dialog')) closeDialog(t); // click on the backdrop
    if (t.closest('[data-menu]')) {
      const open2 = document.body.classList.toggle('menu-open');
      t.closest('[data-menu]').setAttribute('aria-expanded', open2);
    } else if (t.closest('#nav a')) {
      document.body.classList.remove('menu-open');
      $('[data-menu]').setAttribute('aria-expanded', 'false');
    }
  });
  $$('dialog').forEach((d) => d.addEventListener('close', () => {
    document.body.classList.remove('lock');
    if (opener && opener.focus && document.contains(opener)) opener.focus();
  }));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('menu-open')) {
      document.body.classList.remove('menu-open');
      $('[data-menu]').focus();
    }
    if (e.key === '/' && !e.target.closest('input, textarea, select') && !document.querySelector('dialog[open]')) {
      e.preventDefault(); ui.openSearch();
    }
  });

  S.on((what) => {
    header();
    if (what === 'size') {
      $$('[data-sizes] button').forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.size) === S.state.size));
      $$('[data-price]').forEach((o) => { o.textContent = money(R.blend(o.dataset.price).price[S.state.size]); });
    }
    if (what === 'wish') {
      $$('[data-wish]').forEach((b) => b.setAttribute('aria-pressed', S.wished(b.dataset.wish)));
    }
    if (what === 'bag' && $('#bag').open) renderBag();
  });

  ui.init = () => {
    header();
    $('#q').addEventListener('input', (e) => runSearch(e.target.value));
    window.addEventListener('scroll', solidCheck, { passive: true });
    window.addEventListener('resize', solidCheck);
    $('#news').addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = $('input', e.target), out = $('[data-news-msg]', e.target);
      const v = input.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { out.textContent = 'Enter an email address like name@example.com.'; input.setAttribute('aria-invalid', 'true'); input.focus(); return; }
      input.setAttribute('aria-invalid', 'false');
      try {
        const res = await R.send('newsletter', { email: v });
        if (res.demo) { S.state.subscriber = v; S.save('news'); }
        out.textContent = res.demo ? 'Demo mode: saved on this device only.' : 'Thank you. You are on the list.';
        input.value = '';
      } catch (err) { out.textContent = 'That did not go through. Try again in a moment.'; }
    });
  };
})(window.RITU);
