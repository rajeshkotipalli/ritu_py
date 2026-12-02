/* Checkout, orders, help, contact, privacy and not-found. */
(function (R) {
  'use strict';
  const { $, $$, esc, money, img } = R.util;

  const states = ['Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];

  const field = (name, label, attrs = '', wide = false) => `
    <div class="field ${wide ? 'wide' : ''}">
      <label for="f-${name}">${label}</label>
      <input id="f-${name}" name="${name}" ${attrs} aria-describedby="e-${name}">
      <small class="error" id="e-${name}"></small>
    </div>`;

  const rules = {
    name: (v) => (v.length >= 2 ? '' : 'Enter your full name.'),
    email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Enter an email address like name@example.com.'),
    phone: (v) => (/^[6-9]\d{9}$/.test(v.replace(/[\s-]/g, '').replace(/^(\+91|0)/, '')) ? '' : 'Enter a 10-digit Indian mobile number.'),
    address: (v) => (v.length >= 6 ? '' : 'Enter your house number and street.'),
    city: (v) => (v.length >= 2 ? '' : 'Enter your town or city.'),
    state: (v) => (states.includes(v) ? '' : 'Choose your state.'),
    pin: (v) => (/^[1-9]\d{5}$/.test(v) ? '' : 'Enter a 6-digit PIN code.'),
    message: (v) => (v.length >= 10 ? '' : 'Write at least 10 characters so we can help.')
  };

  function validate(form) {
    let first = null;
    const data = {};
    $$('input, select, textarea', form).forEach((el) => {
      if (!el.name || el.type === 'radio') return;
      const value = el.value.trim();
      data[el.name] = value;
      const msg = rules[el.name] ? rules[el.name](value) : '';
      const out = $(`#e-${el.name}`, form);
      if (out) out.textContent = msg;
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (msg && !first) first = el;
    });
    if (first) first.focus();
    return first ? null : data;
  }

  function liveClear(form) {
    form.addEventListener('input', (e) => {
      const el = e.target;
      if (el.getAttribute('aria-invalid') === 'true' && rules[el.name] && !rules[el.name](el.value.trim())) {
        el.setAttribute('aria-invalid', 'false');
        $(`#e-${el.name}`, form).textContent = '';
      }
    });
  }

  /* ---------- Checkout ---------- */
  R.views.checkout = () => ({
    title: 'Checkout',
    html: `${R.ui.banner('Checkout', 'Tell us where the tea should go.', R.current(), [R.current().icon])}
      <section class="paper page"><div class="wrap" data-co></div></section>`,
    mount(root) {
      const host = $('[data-co]', root);
      let method = 'standard';
      let pending = false;
      if (!R.store.state.bag.length) {
        host.innerHTML = R.ui.empty('Your bag is empty', 'Add a tin and come back to check out.', '#/blends', 'Browse the blends');
        return null;
      }
      host.innerHTML = `
        <div class="checkout">
          <form novalidate data-form>
            <h2>Contact</h2>
            <div class="fields">
              ${field('name', 'Full name', 'autocomplete="name" maxlength="80"', true)}
              ${field('email', 'Email', 'type="email" autocomplete="email" maxlength="120"')}
              ${field('phone', 'Mobile number', 'type="tel" autocomplete="tel" inputmode="tel" maxlength="15"')}
            </div>
            <h2>Delivery address</h2>
            <div class="fields">
              ${field('address', 'House number and street', 'autocomplete="street-address" maxlength="160"', true)}
              ${field('city', 'Town or city', 'autocomplete="address-level2" maxlength="60"')}
              <div class="field"><label for="f-state">State or union territory</label>
                <select id="f-state" name="state" autocomplete="address-level1" aria-describedby="e-state"><option value="">Choose one</option>${states.map((s) => `<option>${s}</option>`).join('')}</select>
                <small class="error" id="e-state"></small></div>
              ${field('pin', 'PIN code', 'inputmode="numeric" autocomplete="postal-code" maxlength="6"')}
            </div>
            <fieldset><legend>Delivery speed</legend>
              <label class="radio"><input type="radio" name="method" value="standard" checked><span><strong>Standard</strong><small>4 to 6 working days</small></span><b data-std></b></label>
              <label class="radio"><input type="radio" name="method" value="express"><span><strong>Express</strong><small>1 to 2 working days</small></span><b>${money(R.config.expressShipping)}</b></label>
            </fieldset>
            <fieldset><legend>Payment</legend>
              <label class="radio"><input type="radio" name="pay" value="Cash on delivery" checked><span><strong>Cash on delivery</strong><small>Pay when the parcel arrives</small></span></label>
              <label class="radio"><input type="radio" name="pay" value="UPI on delivery"><span><strong>UPI on delivery</strong><small>Scan the courier's code at your door</small></span></label>
            </fieldset>
            ${R.config.endpoints.order ? '' : '<p class="notice">Demo store: placing an order saves it on this device only. Nothing is sent or charged.</p>'}
            <p class="error" role="alert" data-fail></p>
            <button class="btn btn-ink btn-wide" type="submit">Place order</button>
          </form>
          <aside class="summary" aria-label="Order summary"></aside>
        </div>`;
      const form = $('[data-form]', host);
      liveClear(form);
      const summary = () => {
        if (!R.store.state.bag.length) { R.router.refresh(); return; }
        const sub = R.store.subtotal(), ship = R.store.shipping(method);
        $('[data-std]', form).textContent = R.store.shipping('standard') ? money(R.store.shipping('standard')) : 'Free';
        $('.summary', host).innerHTML = `
          <h2>Your order</h2>
          <ul class="lines">${R.store.state.bag.map((l) => R.ui.line(l, false)).join('')}</ul>
          <dl>
            <div><dt>Subtotal</dt><dd>${money(sub)}</dd></div>
            <div><dt>Delivery</dt><dd>${ship ? money(ship) : 'Free'}</dd></div>
            <div class="total"><dt>Total</dt><dd>${money(sub + ship)}</dd></div>
          </dl>
          <button class="link" data-open="bag">Edit bag</button>`;
      };
      summary();
      form.addEventListener('change', (e) => { if (e.target.name === 'method') { method = e.target.value; summary(); } });
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (pending) return;
        const data = validate(form);
        if (!data) return;
        const sub = R.store.subtotal(), ship = R.store.shipping(method);
        const order = {
          id: `RT-${Date.now().toString(36).toUpperCase()}`,
          at: new Date().toISOString(),
          customer: data,
          method, pay: new FormData(form).get('pay'),
          lines: R.store.state.bag.map((l) => Object.assign({}, l, { unit: R.store.linePrice(l) })),
          subtotal: sub, shipping: ship, total: sub + ship
        };
        const btn = $('[type="submit"]', form);
        pending = true; btn.disabled = true; btn.textContent = 'Placing order';
        $('[data-fail]', form).textContent = '';
        try {
          const res = await R.send('order', order);
          order.demo = res.demo;
          if (res.data && res.data.id) Object.assign(order, { id: res.data.id, subtotal: res.data.subtotal, shipping: res.data.shipping, total: res.data.total });
          R.store.state.orders.unshift(order);
          R.store.state.orders.length = Math.min(R.store.state.orders.length, 20);
          off();
          R.store.state.bag = [];
          R.store.save('bag');
          location.hash = `#/order/${order.id}`;
        } catch (err) {
          $('[data-fail]', form).textContent = 'The order did not go through. Check your connection and try again. Your bag is unchanged.';
          pending = false; btn.disabled = false; btn.textContent = 'Place order';
        }
      });
      const off = R.store.on((what) => { if (what === 'bag') summary(); });
      return off;
    }
  });

  const when = (iso) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  R.views.order = ([id]) => {
    const o = R.store.state.orders.find((x) => x.id === id);
    if (!o) return null;
    const c = o.customer;
    return {
      title: `Order ${o.id}`,
      html: `${R.ui.banner(o.demo ? 'Demo order saved' : 'Order placed', o.demo ? 'This is a demonstration. Nothing was sent or charged.' : `Thank you, ${c.name}. We have your order.`, R.current(), [R.current().icon, 'petal-1'])}
      <section class="paper page"><div class="wrap checkout">
        <div>
          <h2>Order ${esc(o.id)}</h2>
          <p>Placed on ${esc(when(o.at))}. ${esc(o.pay)}.</p>
          <h3>Delivering to</h3>
          <address>${esc(c.name)}<br>${esc(c.address)}<br>${esc(c.city)}, ${esc(c.state)} ${esc(c.pin)}<br>${esc(c.phone)}<br>${esc(c.email)}</address>
          <p>${o.method === 'express' ? 'Express delivery, 1 to 2 working days.' : 'Standard delivery, 4 to 6 working days.'}</p>
          <div class="buy-row"><a class="btn btn-ink" href="#/brewing">Read the brewing guide</a><a class="link" href="#/orders">All your orders</a></div>
        </div>
        <aside class="summary">
          <h2>Items</h2>
          <ul class="lines">${o.lines.filter((l) => l.type === 'tin' ? R.blend(l.id) : Array.isArray(l.tins) && l.tins.every(R.blend)).map((l) => R.ui.line(l, false)).join('')}</ul>
          <dl><div><dt>Subtotal</dt><dd>${money(o.subtotal)}</dd></div><div><dt>Delivery</dt><dd>${o.shipping ? money(o.shipping) : 'Free'}</dd></div><div class="total"><dt>Total</dt><dd>${money(o.total)}</dd></div></dl>
        </aside>
      </div></section>`
    };
  };

  R.views.orders = () => {
    const list = R.store.state.orders;
    return {
      title: 'Your orders',
      html: `${R.ui.banner('Your orders', 'Orders placed from this browser.', R.blend('varsha'), ['leaf', 'ginger'])}
      <section class="paper page"><div class="wrap">
        ${list.length ? `<ul class="orders">${list.map((o) => `<li><a href="#/order/${esc(o.id)}"><strong>${esc(o.id)}</strong><span>${esc(when(o.at))}</span><span>${o.lines.reduce((n, l) => n + l.qty, 0)} items</span><b>${money(o.total)}</b></a></li>`).join('')}</ul>
          <button class="link" data-clear>Delete saved orders and addresses</button>`
        : R.ui.empty('No orders yet', 'When you place an order it will be listed here.', '#/blends', 'Browse the blends')}
      </div></section>`,
      mount(root) {
        root.addEventListener('click', (e) => {
          if (!e.target.closest('[data-clear]') || !window.confirm('Delete all saved orders and addresses from this browser?')) return;
          R.store.state.orders = []; R.store.save('orders'); R.router.refresh();
        });
      }
    };
  };

  /* ---------- Help ---------- */
  R.views.help = ([topic]) => {
    const groups = [
      ['delivery', 'Delivery', [
        ['What does delivery cost?', `Standard delivery is ${money(R.config.standardShipping)}, and free on orders from ${money(R.config.freeShippingFrom)}. Express delivery is ${money(R.config.expressShipping)}.`],
        ['How long does it take?', 'Standard delivery takes 4 to 6 working days. Express takes 1 to 2 working days.'],
        ['Where do you deliver?', 'To addresses in all Indian states and union territories.']
      ]],
      ['returns', 'Returns', [
        ['Can I return a tin?', 'Unopened tins can be returned within 7 days of delivery. Write to us with your order number.'],
        ['My tin arrived damaged. What now?', 'Send us your order number and a photo within 48 hours and we will replace it.']
      ]],
      ['tea', 'The tea', [
        ['How should I store it?', 'Keep the lid closed, away from sunlight, heat, moisture and strong smells.'],
        ['Which blends are caffeine-free?', 'Varsha (tulsi and ginger) and Shishira (butterfly pea and lavender).'],
        ['How many cups are in a 100 g tin?', 'About 40 to 65, depending on the blend and how strong you brew it.'],
        ['I have an allergy or a health condition.', 'Check the ingredient list on each blend page, and ask a doctor if you are unsure about any herb.']
      ]]
    ];
    return {
      title: 'Help',
      html: `${R.ui.banner('Help', 'Delivery, returns and looking after your tea.', R.blend('grishma'), ['mint', 'lemon-2'])}
      <section class="paper page"><div class="wrap prose">
        ${groups.map((g) => `<section id="help-${g[0]}"><h2>${g[1]}</h2>${g[2].map((q) => `<details ${topic === g[0] ? 'open' : ''}><summary>${q[0]}</summary><p>${q[1]}</p></details>`).join('')}</section>`).join('')}
        <p>Still stuck? <a href="#/contact">Send us a message</a>.</p>
      </div></section>`,
      mount() {
        if (topic) {
          requestAnimationFrame(() => {
            const el = document.getElementById(`help-${topic}`);
            if (el) el.scrollIntoView({ block: 'start' });
          });
        }
      }
    };
  };

  /* ---------- Contact ---------- */
  R.views.contact = () => ({
    title: 'Contact',
    html: `${R.ui.banner('Write to us', 'Questions about an order, a blend or a bulk gift.', R.blend('hemanta'), ['cardamom', 'anise'])}
    <section class="paper page"><div class="wrap checkout">
      <form novalidate data-form>
        <div class="fields">
          ${field('name', 'Your name', 'autocomplete="name" maxlength="80"')}
          ${field('email', 'Email', 'type="email" autocomplete="email" maxlength="120"')}
          <div class="field wide"><label for="f-topic">Topic</label><select id="f-topic" name="topic"><option>An order</option><option>A blend</option><option>Bulk or corporate gifts</option><option>Something else</option></select></div>
          <div class="field wide"><label for="f-message">Message</label><textarea id="f-message" name="message" rows="6" maxlength="1500" aria-describedby="e-message"></textarea><small class="error" id="e-message"></small></div>
        </div>
        <button class="btn btn-ink" type="submit">Send message</button>
        <p class="notice" role="status" data-done hidden></p>
      </form>
      <aside class="summary">
        <h2>Email</h2><p><a href="mailto:${esc(R.config.contactEmail)}">${esc(R.config.contactEmail)}</a></p>
        <h2>Quick answers</h2><p><a href="#/help/delivery">Delivery</a><br><a href="#/help/returns">Returns</a><br><a href="#/help/tea">Storing your tea</a></p>
      </aside>
    </div></section>`,
    mount(root) {
      const form = $('[data-form]', root);
      liveClear(form);
      let pending = false;
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (pending) return;
        const data = validate(form);
        if (!data) return;
        const done = $('[data-done]', form);
        pending = true;
        try {
          const res = await R.send('contact', data);
          if (res.demo) { R.store.state.messages = [data]; R.store.save('messages'); }
          done.textContent = res.demo ? 'Demo mode: your message was saved on this device and has not been sent.' : 'Message sent. We will reply by email.';
          form.reset();
        } catch (err) {
          done.textContent = 'The message was not sent. Try again, or email us directly.';
        }
        done.hidden = false;
        pending = false;
      });
    }
  });

  R.views.privacy = () => ({
    title: 'Privacy',
    html: `${R.ui.banner('Privacy', 'What this site stores, in plain words.', R.blend('sharad'), ['pale-leaf'])}
    <section class="paper page"><div class="wrap prose">
      <h2>Stored in your browser</h2>
      <p>Your bag, wishlist, chosen tin size, brew timer, orders and any address you enter are kept in this browser's local storage so the site can remember them.</p>
      <h2>Sent to us</h2>
      <p>${Object.values(R.config.endpoints).some(Boolean) ? 'Orders, messages and newsletter sign-ups you submit are sent to our server so we can act on them.' : 'This demonstration sends nothing to any server. It has no analytics or advertising trackers.'}</p>
      <h2>Remove your data</h2>
      <p>This button clears everything this site has saved in your browser.</p>
      <button class="btn btn-ink" data-wipe>Delete my saved data</button>
    </div></section>`,
    mount(root) {
      root.addEventListener('click', (e) => {
        if (!e.target.closest('[data-wipe]') || !window.confirm('Delete your bag, wishlist, orders and addresses from this browser?')) return;
        Object.assign(R.store.state, { bag: [], wish: [], orders: [], subscriber: '', messages: [], size: 100, timer: null });
        R.store.save('bag'); R.store.save('wish'); R.store.save('size'); R.store.save('timer');
        R.ui.toast('Saved data deleted');
      });
    }
  });

  R.views.missing = () => ({
    title: 'Page not found',
    html: `${R.ui.banner('This page is out of season', 'The address does not match anything here.', R.blend('shishira'), ['pea', 'violet-petal'])}
    <section class="paper page"><div class="wrap">${R.ui.empty('Nothing to show', 'Head home or look through the blends.', '#/', 'Go home')}</div></section>`
  });
})(window.RITU);
