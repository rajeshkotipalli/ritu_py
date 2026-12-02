/* Blends list, single blend, wishlist and gift box builder. */
(function (R) {
  'use strict';
  const { $, $$, clamp, esc, money, img } = R.util;
  const themeVars = R.views.themeVars;

  /* ---------- All blends ---------- */
  R.views.blends = (params, query) => {
    const filters = [['all', 'All blends'], ['Black', 'Black tea'], ['Green', 'Green tea'], ['Herbal', 'Herbal'], ['none', 'Caffeine-free']];
    let filter = filters.some((f) => f[0] === query.get('type')) ? query.get('type') : 'all';
    let sort = ['season', 'low', 'high'].includes(query.get('sort')) ? query.get('sort') : 'season';

    const list = () => {
      let items = R.yearFromNow().filter((b) => filter === 'all' || (filter === 'none' ? b.caffeine === 'None' : b.family === filter));
      const size = R.store.state.size;
      if (sort === 'low') items = items.slice().sort((a, b) => a.price[size] - b.price[size]);
      if (sort === 'high') items = items.slice().sort((a, b) => b.price[size] - a.price[size]);
      return items;
    };

    const html = `
    ${R.ui.banner('The blends', 'Six loose leaf teas and infusions, one for each season.', R.current(), [R.current().icon, 'leaf', 'petal-1'])}
    <section class="paper page">
      <div class="wrap">
        <div class="toolbar">
          <div class="chips" role="group" aria-label="Filter blends">
            ${filters.map((f) => `<button class="chip" data-filter="${f[0]}" aria-pressed="${f[0] === filter}">${f[1]}</button>`).join('')}
          </div>
          <div class="tool-right">
            ${R.ui.sizePicker('list')}
            <label class="select">Sort by
              <select data-sort>
                <option value="season">Season, from today</option>
                <option value="low">Price, low to high</option>
                <option value="high">Price, high to low</option>
              </select>
            </label>
          </div>
        </div>
        <p class="count" role="status"></p>
        <div class="grid" data-grid></div>
      </div>
    </section>`;

    return {
      title: 'Blends', html,
      mount(root) {
        const grid = $('[data-grid]', root);
        const render = () => {
          const items = list();
          grid.innerHTML = items.map((b) => R.ui.card(b)).join('');
          $('.count', root).textContent = `${items.length} of ${R.blends.length} blends`;
        };
        $('[data-sort]', root).value = sort;
        render();
        const sync = () => history.replaceState(null, '', `#/blends?type=${filter}&sort=${sort}`);
        root.addEventListener('click', (e) => {
          const f = e.target.closest('[data-filter]');
          if (!f) return;
          filter = f.dataset.filter;
          $$('[data-filter]', root).forEach((el) => el.setAttribute('aria-pressed', el === f));
          sync(); render();
        });
        $('[data-sort]', root).addEventListener('change', (e) => { sort = e.target.value; sync(); render(); });
        return R.store.on((what) => { if (what === 'size') render(); });
      }
    };
  };

  /* ---------- One blend ---------- */
  R.views.blend = ([id]) => {
    const b = R.blend(id);
    if (!b) return null;
    const i = R.blends.indexOf(b);
    const prev = R.blends[(i + R.blends.length - 1) % R.blends.length];
    const next = R.blends[(i + 1) % R.blends.length];
    const inSeason = R.current().id === b.id;
    const related = R.blends.filter((x) => x !== b)
      .sort((x, y) => (Number(y.flavour === b.flavour) + Number(y.family === b.family)) - (Number(x.flavour === b.flavour) + Number(x.family === b.family)))
      .slice(0, 3);

    const html = `
    <section class="pdp" style="${themeVars(b.theme)}">
      <div class="pdp-ghost" lang="sa" aria-hidden="true">${b.hindi}</div>
      <canvas class="s-weather" aria-hidden="true"></canvas>
      <div class="pdp-inner">
        <div class="pdp-visual" role="img" aria-label="RITU ${b.name} tin surrounded by its ingredients"></div>
        <div class="pdp-info">
          <nav class="crumbs" aria-label="Breadcrumb"><a href="#/blends">Blends</a><span aria-hidden="true">/</span><span aria-current="page">${b.name}</span></nav>
          <h1>${b.name}</h1>
          <p class="s-title">${b.title}</p>
          <p class="pdp-line">${b.summary}</p>
          <p class="s-when">${b.season}, ${b.months.charAt(0).toLowerCase() + b.months.slice(1)}${inSeason ? ' <span class="now">In season now</span>' : ''}</p>
          <dl class="facts facts-row">
            <div><dt>Leaf</dt><dd>${b.leaf}</dd></div>
            <div><dt>Caffeine</dt><dd>${b.caffeine}</dd></div>
            <div><dt>Brew</dt><dd>${b.brew.temp}°C for ${b.brew.mins} min</dd></div>
          </dl>
          ${R.ui.sizePicker('pdp')}
          <div class="buy-row">
            <output class="price" data-price="${b.id}">${money(b.price[R.store.state.size])}</output>
            <div class="stepper" role="group" aria-label="Quantity">
              <button type="button" data-q="-1" aria-label="One fewer">${R.ui.icon('minus')}</button>
              <output data-qty>1</output>
              <button type="button" data-q="1" aria-label="One more">${R.ui.icon('plus')}</button>
            </div>
            <button class="btn btn-solid" data-add="${b.id}" data-pdp-add>Add to bag</button>
            ${R.ui.wishButton(b.id)}
          </div>
          <p class="fine">Free standard delivery on orders from ${money(R.config.freeShippingFrom)}.</p>
        </div>
      </div>
    </section>

    <section class="paper page">
      <div class="wrap">
        <header class="sec-head"><h2>What is in the tin</h2><p>${b.line}</p></header>
        <ul class="ingredients">
          ${b.ingredients.map((g) => `<li><div class="ing-art" style="--seg:${b.theme.tin}"><img src="${img(g[0])}" alt="" loading="lazy"></div><h3>${g[1]}</h3><p>${g[2]}</p></li>`).join('')}
        </ul>

        <div class="split">
          <div>
            <h2>In the cup</h2>
            <ul class="tasting">${b.tasting.map((t) => `<li>${t}</li>`).join('')}</ul>
            <p><strong>Good with:</strong> ${b.pairs}</p>
          </div>
          <div>
            <h2>How to brew</h2>
            <ol class="steps">
              <li>Heat water to ${b.brew.temp}°C${b.brew.temp < 100 ? ', or boil it and let it rest for a few minutes' : ''}.</li>
              <li>Add ${b.brew.grams} g of tea (about one teaspoon) for every 200 ml.</li>
              <li>Steep for ${b.brew.mins} minutes, then strain.</li>
            </ol>
            <p><strong>Iced:</strong> ${b.brew.iced}</p>
            <a class="btn btn-ink" href="#/brewing/${b.id}">Open the brew timer</a>
          </div>
        </div>

        <header class="sec-head"><h2>You might also like</h2></header>
        <div class="grid">${related.map((x) => R.ui.card(x)).join('')}</div>

        <nav class="pager" aria-label="Seasons">
          <a href="#/blend/${prev.id}" style="--seg:${prev.theme.tin};--segink:${prev.theme.tinInk}">${R.ui.icon('left')}<span><small>Season before</small>${prev.name}</span></a>
          <a href="#/blend/${next.id}" style="--seg:${next.theme.tin};--segink:${next.theme.tinInk}"><span><small>Season after</small>${next.name}</span>${R.ui.icon('right')}</a>
        </nav>
      </div>
    </section>`;

    return {
      title: `${b.name}, ${b.title}`, html, header: 'over', ink: b.theme.ink,
      mount(root) {
        const { Scene, Weather, loop } = R.motion;
        const hero = $('.pdp', root);
        const box = $('.pdp-visual', root);
        const layer = document.createElement('div');
        layer.className = 's-pieces';
        hero.appendChild(layer);
        const scene = new Scene(b, layer);
        const weather = new Weather($('.s-weather', root));
        let qty = 1;
        const born = performance.now();

        const measure = () => {
          const hr = hero.getBoundingClientRect(), vr = box.getBoundingClientRect();
          const th = Math.min(vr.height * 0.76, vr.width * 0.84);
          scene.layout({
            w: hr.width, h: hr.height, th,
            cx: vr.left - hr.left + vr.width / 2, cy: vr.top - hr.top + vr.height / 2,
            sx: clamp(vr.width / (th * 2.15), 0.55, 1), ps: 0.9
          });
          // The wide foreground pieces belong to the full-screen home stage only.
          scene.items.forEach((p) => { p.el.style.visibility = p.blur > 3 ? 'hidden' : ''; });
          weather.resize(hr.width, hr.height);
        };
        const ro = new ResizeObserver(measure);
        ro.observe(hero);
        measure();
        const anim = loop(hero, (time, dt, mouse) => {
          const t = clamp((performance.now() - born) / 1100, 0, 1);
          scene.render(0.86 * Math.pow(1 - t, 2), time, mouse);
          weather.clear();
          if (!R.util.reduced()) weather.draw(b, 0.7, time, dt);
        });

        root.addEventListener('click', (e) => {
          const q = e.target.closest('[data-q]');
          if (!q) return;
          qty = clamp(qty + Number(q.dataset.q), 1, 20);
          $('[data-qty]', root).textContent = qty;
          $('[data-pdp-add]', root).dataset.count = qty;
        });
        return () => { anim.stop(); ro.disconnect(); };
      }
    };
  };

  /* ---------- Wishlist ---------- */
  R.views.wishlist = () => ({
    title: 'Wishlist',
    html: `${R.ui.banner('Your wishlist', 'Tins you have saved on this device.', R.blend('vasanta'), ['rose', 'petal-2', 'petal-1'])}
      <section class="paper page"><div class="wrap" data-wl></div></section>`,
    mount(root) {
      const box = $('[data-wl]', root);
      const render = () => {
        const items = R.store.state.wish.map(R.blend);
        box.innerHTML = items.length
          ? `<div class="toolbar"><p>${items.length} saved</p><div class="tool-right">${R.ui.sizePicker('wish')}<button class="btn btn-ink" data-all>Add all to bag</button></div></div>
             <div class="grid">${items.map((b) => R.ui.card(b)).join('')}</div>`
          : R.ui.empty('Nothing saved yet', 'Tap the heart on any tin to keep it here.', '#/blends', 'Browse the blends');
      };
      render();
      root.addEventListener('click', (e) => {
        if (!e.target.closest('[data-all]')) return;
        R.store.state.wish.forEach((id) => R.store.add({ type: 'tin', id, size: R.store.state.size, qty: 1 }));
        R.ui.toast('Added to bag', { action: 'View bag', run: R.ui.openBag });
      });
      return R.store.on((what) => { if (what === 'wish' || what === 'size') render(); });
    }
  });

  /* ---------- Gift box builder ---------- */
  const draft = { slots: 3, tins: [], note: '' };

  R.views.gifts = () => ({
    title: 'Gift boxes',
    html: `${R.ui.banner('Build a gift box', 'Choose three or six 100 g tins, in any mix.', R.blend('sharad'), ['jasmine', 'bud', 'jasmine-2'])}
    <section class="paper page">
      <div class="wrap gift">
        <div class="gift-pick">
          <h2>Choose the box</h2>
          <div class="seg" role="group" aria-label="Box size">
            <button data-slots="3">Three tins</button>
            <button data-slots="6">Six tins</button>
          </div>
          <button class="link" data-fill>Fill it with a year, from this season</button>
          <h2>Add tins</h2>
          <ul class="picker">
            ${R.yearFromNow().map((b) => `<li><button data-put="${b.id}" style="--seg:${b.theme.tin}">
              <span class="picker-tin">${R.tin(b, { label: false })}</span><span><strong>${b.name}</strong><small>${b.title}</small><small>${money(b.price[100])}</small></span><span class="picker-plus">${R.ui.icon('plus')}</span></button></li>`).join('')}
          </ul>
        </div>
        <div class="gift-preview">
          <div class="box" data-box></div>
          <p class="gift-status" role="status" data-status></p>
          <label class="field">Gift note, optional
            <textarea maxlength="140" rows="3" data-note placeholder="Printed on a card inside the box"></textarea>
            <small data-left></small>
          </label>
          <div class="gift-total">
            <dl>
              <div><dt>Tins</dt><dd data-tins></dd></div>
              <div><dt>Box and card</dt><dd>${money(R.config.giftBoxFee)}</dd></div>
              <div class="total"><dt>Total</dt><dd data-total></dd></div>
            </dl>
            <button class="btn btn-ink btn-wide" data-boxadd>Add box to bag</button>
          </div>
        </div>
      </div>
    </section>`,
    mount(root) {
      const note = $('[data-note]', root);
      note.value = draft.note;
      const render = () => {
        $$('[data-slots]', root).forEach((el) => el.setAttribute('aria-pressed', Number(el.dataset.slots) === draft.slots));
        $('[data-box]', root).innerHTML = Array.from({ length: draft.slots }, (_, k) => {
          const b = R.blend(draft.tins[k]);
          return b
            ? `<button class="slot filled" data-take="${k}" aria-label="Remove ${b.name}">${R.tin(b, { label: false })}<span>Remove</span></button>`
            : `<div class="slot"><span>Tin ${k + 1}</span></div>`;
        }).join('');
        $('[data-box]', root).dataset.n = draft.slots;
        const left = draft.slots - draft.tins.length;
        $('[data-status]', root).textContent = left ? `Add ${left} more ${left === 1 ? 'tin' : 'tins'} to complete the box.` : 'Your box is complete.';
        const sum = draft.tins.reduce((n, id) => n + R.blend(id).price[100], 0);
        $('[data-tins]', root).textContent = money(sum);
        $('[data-total]', root).textContent = money(sum + R.config.giftBoxFee);
        $('[data-boxadd]', root).disabled = left > 0;
        $$('[data-put]', root).forEach((el) => { el.disabled = left === 0; });
        $('[data-left]', root).textContent = `${140 - draft.note.length} characters left`;
      };
      render();
      note.addEventListener('input', () => { draft.note = note.value; render(); });
      root.addEventListener('click', (e) => {
        const slots = e.target.closest('[data-slots]');
        const put = e.target.closest('[data-put]');
        const take = e.target.closest('[data-take]');
        if (slots) { draft.slots = Number(slots.dataset.slots); draft.tins.length = Math.min(draft.tins.length, draft.slots); }
        else if (put && draft.tins.length < draft.slots) draft.tins.push(put.dataset.put);
        else if (take) draft.tins.splice(Number(take.dataset.take), 1);
        else if (e.target.closest('[data-fill]')) { draft.slots = 6; draft.tins = R.yearFromNow().map((b) => b.id); }
        else if (e.target.closest('[data-boxadd]') && draft.tins.length === draft.slots) {
          R.store.add({ type: 'box', tins: draft.tins.slice(), note: draft.note.trim(), qty: 1 });
          draft.tins = []; draft.note = ''; note.value = '';
          R.ui.toast('Gift box added to bag', { action: 'View bag', run: R.ui.openBag });
        } else return;
        render();
      });
    }
  });
})(window.RITU);
