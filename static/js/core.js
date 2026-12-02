/* Shared helpers, saved state and the tin artwork. */
(function (R) {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
  const money = new Intl.NumberFormat(R.config.locale, {
    style: 'currency', currency: R.config.currency, maximumFractionDigits: 0
  });
  const img = (name) => (R.assets && R.assets[name]) || `assets/img/${name}.webp`;
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  R.util = { $, $$, clamp, esc, money: (n) => money.format(n), img, reduced: () => motionQuery.matches };

  /* ---------- Catalogue lookups ---------- */
  R.blend = (id) => R.blends.find((b) => b.id === id);

  // Index of the blend whose season contains the given date.
  R.seasonIndex = (date = new Date()) => {
    const key = (date.getMonth() + 1) * 100 + date.getDate();
    const sorted = R.blends
      .map((b, i) => ({ i, key: b.from[0] * 100 + b.from[1] }))
      .sort((a, b) => a.key - b.key);
    let found = sorted[sorted.length - 1]; // wraps over New Year
    sorted.forEach((s) => { if (key >= s.key) found = s; });
    return found.i;
  };
  R.current = () => R.blends[R.seasonIndex()];
  // The year as a cycle, starting from the season we are in today.
  R.yearFromNow = () => {
    const start = R.seasonIndex();
    return R.blends.map((_, k) => R.blends[(start + k) % R.blends.length]);
  };

  /* ---------- Saved state ---------- */
  const KEY = 'ritu.store.v1';
  const blank = () => ({ bag: [], wish: [], orders: [], subscriber: '', messages: [], size: 100, timer: null });

  const validLine = (l) => l && Number.isInteger(l.qty) && l.qty > 0 && l.qty <= 20 && (
    (l.type === 'tin' && R.blend(l.id) && R.blend(l.id).price[l.size]) ||
    (l.type === 'box' && Array.isArray(l.tins) && [3, 6].includes(l.tins.length) && l.tins.every(R.blend) && typeof l.note === 'string')
  );

  function load() {
    try {
      const raw = JSON.parse(window.localStorage.getItem(KEY));
      if (!raw || typeof raw !== 'object') return blank();
      const s = Object.assign(blank(), raw);
      s.bag = Array.isArray(s.bag) ? s.bag.filter(validLine) : [];
      s.wish = Array.isArray(s.wish) ? s.wish.filter(R.blend) : [];
      s.orders = Array.isArray(s.orders) ? s.orders.filter((o) => o && Array.isArray(o.lines) && o.customer) : [];
      s.messages = Array.isArray(s.messages) ? s.messages : [];
      if (![50, 100, 250].includes(s.size)) s.size = 100;
      if (!s.timer || !R.blend(s.timer.id) || !Number.isFinite(s.timer.end)) s.timer = null;
      return s;
    } catch (e) { return blank(); }
  }

  const listeners = new Set();
  const store = {
    state: load(),
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    save(what) {
      try { window.localStorage.setItem(KEY, JSON.stringify(this.state)); } catch (e) { /* private mode */ }
      listeners.forEach((fn) => fn(what));
    },
    lineKey: (l) => (l.type === 'tin' ? `tin:${l.id}:${l.size}` : `box:${l.tins.join(',')}:${l.note}`),
    linePrice(l) {
      if (l.type === 'tin') return R.blend(l.id).price[l.size];
      return l.tins.reduce((sum, id) => sum + R.blend(id).price[100], R.config.giftBoxFee);
    },
    add(line) {
      const key = this.lineKey(line);
      const found = this.state.bag.find((l) => this.lineKey(l) === key);
      if (found) found.qty = clamp(found.qty + line.qty, 1, 20);
      else this.state.bag.push(Object.assign({}, line, { qty: clamp(line.qty, 1, 20) }));
      this.save('bag');
    },
    setQty(key, qty) {
      const i = this.state.bag.findIndex((l) => this.lineKey(l) === key);
      if (i < 0) return;
      if (qty < 1) this.state.bag.splice(i, 1);
      else this.state.bag[i].qty = clamp(qty, 1, 20);
      this.save('bag');
    },
    count() { return this.state.bag.reduce((n, l) => n + l.qty, 0); },
    subtotal() { return this.state.bag.reduce((n, l) => n + this.linePrice(l) * l.qty, 0); },
    shipping(method = 'standard') {
      const sub = this.subtotal();
      if (!sub) return 0;
      if (method === 'express') return R.config.expressShipping;
      return sub >= R.config.freeShippingFrom ? 0 : R.config.standardShipping;
    },
    wished(id) { return this.state.wish.includes(id); },
    toggleWish(id) {
      const i = this.state.wish.indexOf(id);
      if (i < 0) this.state.wish.push(id); else this.state.wish.splice(i, 1);
      this.save('wish');
      return i < 0;
    },
    setSize(size) { this.state.size = size; this.save('size'); }
  };
  R.store = store;

  /* ---------- Sending data to a backend, when one is configured ---------- */
  R.send = async (kind, payload) => {
    const url = R.config.endpoints[kind];
    if (!url) return { demo: true };
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 12000);
    try {
      const res = await fetch(url, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload), signal: ctrl.signal
      });
      if (!res.ok) throw new Error(`Request failed with status ${res.status}`);
      let data = null;
      try { data = await res.json(); } catch (e) { /* reply had no body */ }
      return { demo: false, data };
    } finally { clearTimeout(t); }
  };

  /* ---------- Tin artwork (vector, so it stays sharp at any size) ---------- */
  let tinSeq = 0;
  R.tin = (b, { label = true } = {}) => {
    const n = `t${++tinSeq}`;
    const t = b.theme;
    const rosette = (x) => `<g transform="translate(${x} 130)" fill="none" stroke="${t.foil}" stroke-width="1" opacity=".5">
      <circle r="13"/>${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="0" cy="-6.5" rx="3.4" ry="6.5" transform="rotate(${a})"/>`).join('')}</g>`;
    const sub = b.title.toLowerCase().replace(' and ', ' & ');
    const aria = label ? `role="img" aria-label="RITU ${b.name} tin, ${b.title}"` : 'aria-hidden="true"';
    return `<svg class="tin-art" viewBox="0 0 300 470" ${aria} xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="${n}g" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#5d4018"/><stop offset=".08" stop-color="#a67c36"/><stop offset=".24" stop-color="#f7dc98"/>
      <stop offset=".38" stop-color="#b8903f"/><stop offset=".6" stop-color="#8f6b2c"/><stop offset=".82" stop-color="#e9c77a"/>
      <stop offset=".93" stop-color="#a57a30"/><stop offset="1" stop-color="#5a3c14"/>
    </linearGradient>
    <linearGradient id="${n}s" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".1" stop-color="#000" stop-opacity=".2"/>
      <stop offset=".24" stop-color="#fff" stop-opacity=".2"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/>
      <stop offset=".72" stop-color="#000" stop-opacity=".1"/><stop offset=".9" stop-color="#000" stop-opacity=".36"/>
      <stop offset=".96" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity=".4"/>
    </linearGradient>
    <linearGradient id="${n}t" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#f9e4ab"/><stop offset="1" stop-color="#a47d35"/>
    </linearGradient>
    <radialGradient id="${n}f"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  </defs>
  <ellipse cx="150" cy="448" rx="148" ry="20" fill="url(#${n}f)"/>
  <path d="M24 96 H276 V424 Q150 456 24 424 Z" fill="${t.tin}"/>
  ${[62, 106, 150, 194, 238].map(rosette).join('')}
  <path d="M24 154 Q150 170 276 154 M24 384 Q150 414 276 384" fill="none" stroke="${t.foil}" stroke-width="2.2"/>
  <g fill="${t.tinInk}" text-anchor="middle" font-family="Cormorant, Georgia, serif">
    <text x="154" y="229" font-size="70" font-weight="500" letter-spacing="7">RITU</text>
    <text x="150" y="298" font-size="46" font-style="italic" font-weight="500">${b.name}</text>
    <text x="150" y="328" font-size="${sub.length > 20 ? 18 : 21}" font-weight="600">${sub}</text>
    <text x="150" y="371" font-size="14" font-weight="600" opacity=".85" letter-spacing=".6">loose leaf tea</text>
  </g>
  <path d="M92 249 H137 M163 249 H208" stroke="${t.foil}" stroke-width="1.4"/>
  <circle cx="150" cy="249" r="5" fill="none" stroke="${t.foil}" stroke-width="1.6"/>
  <path d="M24 96 H276 V424 Q150 456 24 424 Z" fill="url(#${n}s)"/>
  <path d="M22 420 Q150 454 278 420 L278 430 Q150 468 22 430 Z" fill="url(#${n}g)"/>
  <path d="M22 420 Q150 454 278 420" fill="none" stroke="#ffefbf" stroke-opacity=".75" stroke-width="1.5"/>
  <path d="M19 22 Q150 2 281 22 V94 Q150 112 19 94 Z" fill="url(#${n}g)"/>
  <ellipse cx="150" cy="22" rx="131" ry="13" fill="url(#${n}t)"/>
  <ellipse cx="150" cy="22" rx="116" ry="9" fill="none" stroke="#6b4a1c" stroke-opacity=".45" stroke-width="1.5"/>
  <path d="M19 80 Q150 98 281 80" fill="none" stroke="#4d3412" stroke-opacity=".55" stroke-width="2.5"/>
  <path d="M19 84 Q150 102 281 84 M19 94 Q150 112 281 94" fill="none" stroke="#ffeab0" stroke-opacity=".8" stroke-width="1.6"/>
</svg>`;
  };
})(window.RITU);
