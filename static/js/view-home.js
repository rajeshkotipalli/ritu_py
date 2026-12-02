/* Home: the turning year, then the shelf. */
(function (R) {
  'use strict';
  const { $, $$, clamp, esc, money, img, reduced } = R.util;

  R.views = R.views || {};
  // Remembers where the visitor was, so returning home shows the same season.
  let lastIndex = 0;

  const themeVars = (t) => `--ink:${t.ink};--accent:${t.accent};--on:${t.on};--c1:${t.c1};--c2:${t.c2};--c3:${t.c3}`;

  function copyBlock(b, i, now) {
    return `
    <article class="s-scene" data-i="${i}" style="${themeVars(b.theme)}" aria-label="${b.name}, ${b.title}">
      <div class="s-copy">
        <p class="s-when">${b.season}, ${b.months.charAt(0).toLowerCase() + b.months.slice(1)}${b.id === now.id ? ' <span class="now">In season now</span>' : ''}</p>
        <h2 class="s-name">${b.name}</h2>
        <p class="s-title">${b.title}</p>
        <p class="s-text">${b.summary}</p>
        <ul class="s-chips">${b.ingredients.slice(0, 4).map((g) => `<li><img src="${img(g[0])}" alt="">${g[1]}</li>`).join('')}</ul>
        <div class="s-actions">
          <a class="btn btn-line" href="#/blend/${b.id}">Explore ${b.name}</a>
          <a class="link" href="#/brewing/${b.id}">How to brew it</a>
        </div>
      </div>
      <div class="s-buy">
        <dl class="facts">
          <div><dt>Leaf</dt><dd>${b.leaf}</dd></div>
          <div><dt>Caffeine</dt><dd>${b.caffeine}</dd></div>
          <div><dt>Brew</dt><dd>${b.brew.temp}°C for ${b.brew.mins} min</dd></div>
        </dl>
        ${R.ui.sizePicker(`home-${b.id}`)}
        <div class="buy-row">
          <output class="price" data-price="${b.id}">${money(b.price[R.store.state.size])}</output>
          <button class="btn btn-solid" data-add="${b.id}">Add to bag</button>
          ${R.ui.wishButton(b.id)}
        </div>
      </div>
    </article>`;
  }

  function yearStrip() {
    const day = (m, d) => (Date.UTC(2025, m - 1, d) - Date.UTC(2025, 0, 1)) / 864e5;
    const starts = R.blends.map((b) => ({ b, at: day(b.from[0], b.from[1]) })).sort((a, b) => a.at - b.at);
    const wrap = starts[starts.length - 1].b;
    const segs = [{ b: wrap, at: 0 }].concat(starts);
    const today = new Date();
    const pos = day(today.getMonth() + 1, today.getDate()) / 365 * 100;
    return `
    <div class="year">
      <div class="year-bar">
        ${segs.map((s, i) => {
          const end = i + 1 < segs.length ? segs[i + 1].at : 365;
          const w = (end - s.at) / 365 * 100;
          return `<a href="#/blend/${s.b.id}" style="width:${w}%;--seg:${s.b.theme.tin};--segink:${s.b.theme.tinInk}" aria-label="${s.b.name}, ${s.b.months}"><span class="${w < 8 ? 'sr' : ''}">${s.b.name}</span></a>`;
        }).join('')}
        <i class="year-today" style="left:${pos}%"><b>Today</b></i>
      </div>
      <div class="year-months" aria-hidden="true">${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m) => `<span>${m}</span>`).join('')}</div>
    </div>`;
  }

  R.views.home = () => {
    const order = R.yearFromNow();
    const now = R.current();
    const N = order.length;

    const html = `
    <h1 class="sr">RITU, loose leaf tea for India's six seasons</h1>
    <section class="stage-track" style="--n:${N}">
      <div class="stage" tabindex="0" role="region" aria-roledescription="carousel" aria-label="The six seasonal blends. Use left and right arrow keys.">
        <div class="s-bgs">${order.map((b) => `<div class="s-bg" style="${themeVars(b.theme)}"></div>`).join('')}</div>
        <div class="s-ghosts" aria-hidden="true">${order.map((b) => `<div class="s-ghost" lang="sa" style="color:${b.theme.ink}">${b.hindi}</div>`).join('')}</div>
        <canvas class="s-weather" aria-hidden="true"></canvas>
        <div class="s-pieces" aria-hidden="true"></div>
        ${order.map((b, i) => copyBlock(b, i, now)).join('')}
        <nav class="wheel" aria-label="Choose a season">
          <button class="round" data-step="-1" aria-label="Previous season">${R.ui.icon('left')}</button>
          <div class="wheel-dial">
            ${order.map((b, i) => `<button class="wheel-item" data-go="${i}"><i style="--dot:${b.theme.c1}"></i><span>${b.name}</span></button>`).join('')}
          </div>
          <button class="round" data-step="1" aria-label="Next season">${R.ui.icon('right')}</button>
        </nav>
        <p class="s-hint" aria-hidden="true">Scroll or drag to turn the year</p>
        <p class="sr" aria-live="polite" data-live></p>
      </div>
    </section>

    <section class="shelf paper" id="shelf">
      <div class="wrap">
        <header class="sec-head">
          <h2>Six tins for six seasons</h2>
          <p>Drink them in order through the year, or keep the one you love on the shelf all twelve months.</p>
        </header>
        <div class="grid">${order.map((b) => R.ui.card(b)).join('')}</div>
      </div>
    </section>

    <section class="paper year-sec">
      <div class="wrap">
        <header class="sec-head">
          <h2>Where we are in the year</h2>
          <p>The Indian calendar counts six seasons of about two months each. It is ${now.name} now. Dates here are approximate.</p>
        </header>
        ${yearStrip()}
      </div>
    </section>

    <section class="duo">
      <a class="duo-cell" href="#/quiz" style="${themeVars(R.blend('shishira').theme)}">
        <img src="${img('pea')}" alt="">
        <h2>Not sure where to start?</h2>
        <p>Answer four questions and we will point you to a tin.</p>
        <span class="btn btn-solid">Find your season</span>
      </a>
      <a class="duo-cell" href="#/gifts" style="${themeVars(R.blend('vasanta').theme)}">
        <img src="${img('rose')}" alt="">
        <h2>Give more than one</h2>
        <p>Fill a box with three or six tins and add a note.</p>
        <span class="btn btn-solid">Build a gift box</span>
      </a>
    </section>`;

    return { title: 'Tea for six seasons', html, header: 'over', mount: (root) => mount(root, order) };
  };

  function mount(root, order) {
    const { Scene, Weather, loop, ease, smooth } = R.motion;
    const N = order.length;
    const track = $('.stage-track', root);
    const stage = $('.stage', root);
    const layer = $('.s-pieces', root);
    const bgs = $$('.s-bg', root);
    const ghosts = $$('.s-ghost', root);
    const blocks = $$('.s-scene', root);
    const dialItems = $$('.wheel-item', root);
    const dial = $('.wheel-dial', root);
    const live = $('[data-live]', root);
    const hint = $('.s-hint', root);
    const weather = new Weather($('.s-weather', root));
    const scenes = order.map((b) => new Scene(b, layer));

    let geo = null;
    let step = 1;
    let pos = clamp(lastIndex, 0, N - 1); // eased scroll position, in seasons
    let target = pos;
    let tween = null;   // arrows, dots, keys and the end of a drag
    let drag = null;
    let active = -1;
    let snapTimer = 0;
    let touching = false;

    function measure() {
      const w = stage.clientWidth, h = stage.clientHeight;
      const narrow = w < 900;
      const th = narrow ? Math.min(h * 0.37, w * 0.78) : Math.min(h * 0.64, w * 0.37);
      geo = {
        w, h, th,
        cx: w / 2,
        cy: narrow ? Math.max(h * 0.29, 72 + th / 2) : h * 0.48,
        sx: clamp(w / (th * 2.5), 0.6, 1.14),
        ps: narrow ? 0.86 : 1
      };
      stage.style.setProperty('--cy', `${geo.cy}px`);
      stage.style.setProperty('--tin-bottom', `${geo.cy + th / 2}px`);
      step = Math.max(1, (track.offsetHeight - h) / (N - 1));
      scenes.forEach((s) => s.layout(geo));
      weather.resize(w, h);
    }

    const scrollPos = () => clamp(-track.getBoundingClientRect().top / step, 0, N - 1);
    const trackTop = () => window.scrollY + track.getBoundingClientRect().top;
    const jumpScroll = (i) => window.scrollTo({ top: trackTop() + i * step, behavior: 'instant' });

    function setActive(i) {
      if (i === active) return;
      const first = active === -1;
      active = i;
      lastIndex = i;
      blocks.forEach((el, k) => { el.inert = k !== i; });
      dialItems.forEach((el, k) => {
        if (k === i) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
      });
      const t = order[i].theme;
      const header = document.documentElement.style;
      header.setProperty('--over-ink', t.ink);
      stage.style.setProperty('--ink', t.ink);
      stage.style.setProperty('--accent', t.accent);
      stage.style.setProperty('--on', t.on);
      if (!first) live.textContent = `${order[i].name}, ${order[i].title}`;
    }

    // Draw a transition from scene a to scene b, t from 0 to 1.
    function draw(a, b, t, dir, time, dt, mouse) {
      const shown = new Map([[a, -t * dir]]);
      if (b !== a) shown.set(b, (1 - t) * dir);
      weather.clear();

      for (let i = 0; i < N; i++) {
        const on = shown.has(i);
        const d = on ? shown.get(i) : 1;
        const ad = Math.abs(d);
        scenes[i].render(d, time, mouse);

        const bg = bgs[i];
        bg.style.visibility = on ? 'visible' : 'hidden';
        if (on) {
          const incoming = i === b && a !== b;
          bg.style.zIndex = incoming ? 1 : 0;
          if (incoming && !reduced()) {
            // The new season sweeps up from the hub of the wheel.
            const r = ease(t) * 165 - 18;
            const mask = `radial-gradient(circle farthest-corner at 50% 105%, #000 ${r}%, transparent ${r + 18}%)`;
            bg.style.maskImage = bg.style.webkitMaskImage = mask;
            bg.style.opacity = t > 0.995 ? 1 : Math.min(1, t * 5);
          } else {
            bg.style.maskImage = bg.style.webkitMaskImage = 'none';
            bg.style.opacity = incoming ? t : 1;
          }
        }

        const ghost = ghosts[i];
        ghost.style.visibility = on ? 'visible' : 'hidden';
        if (on) {
          ghost.style.opacity = (0.13 * (1 - smooth(clamp(ad * 1.5, 0, 1)))).toFixed(3);
          ghost.style.transform = reduced() ? 'translate(-50%,-50%)'
            : `translate(calc(-50% + ${(d * geo.w * 0.7 - mouse.x * 14).toFixed(1)}px), -50%) scale(${(1 - ad * 0.12).toFixed(3)})`;
        }

        const block = blocks[i];
        const op = on ? clamp(1 - ad * 2.1, 0, 1) : 0;
        block.style.opacity = op.toFixed(3);
        block.style.visibility = op > 0.01 ? 'visible' : 'hidden';
        block.style.setProperty('--shift', reduced() ? '0px' : `${(d * 70).toFixed(1)}px`);

        if (on && !reduced()) weather.draw(order[i], 1 - ad, time, dt);
      }

      // The dial turns with the scene.
      const delta = ((b - a + N + N / 2) % N) - N / 2;
      const turn = tween || drag ? a + (Math.abs(b - a) === N - 1 ? dir : delta) * ease(t) : a + t * (b - a);
      const radius = geo.w < 900 ? 330 : 620;
      const spread = geo.w < 900 ? 0.235 : 0.158;
      dialItems.forEach((el, i) => {
        let off = ((i - turn) % N + N) % N;
        if (off > N / 2) off -= N;
        const ang = off * spread;
        const fade = clamp((geo.w < 900 ? 1.65 : 2.7) - Math.abs(off), 0, 1);
        el.style.opacity = fade.toFixed(3);
        el.style.pointerEvents = fade > 0.3 ? '' : 'none';
        el.style.transform = `translate(calc(-50% + ${(Math.sin(ang) * radius).toFixed(1)}px), ${((1 - Math.cos(ang)) * radius).toFixed(1)}px) rotate(${(ang * 57.3).toFixed(2)}deg)`;
      });
      dial.style.setProperty('--turn', `${(-turn * spread * 57.3).toFixed(2)}deg`);
      setActive(t > 0.5 ? b : a);
    }

    function frame(time, dt, mouse) {
      if (!geo) return;
      if (drag && drag.live) {
        draw(drag.from, drag.to, drag.t, drag.dir, time, dt, mouse);
        return;
      }
      if (tween) {
        const raw = clamp((performance.now() - tween.start) / tween.ms, 0, 1);
        const t = tween.t0 + (tween.t1 - tween.t0) * (tween.linear ? raw : ease(raw));
        draw(tween.from, tween.to, clamp(t, 0, 1), tween.dir, time, dt, mouse);
        if (raw >= 1) { pos = target = tween.t1 >= 0.5 ? tween.to : tween.from; tween = null; }
        return;
      }
      target = scrollPos();
      pos += (target - pos) * (reduced() ? 1 : 1 - Math.pow(0.0004, dt));
      if (Math.abs(target - pos) < 0.0008) pos = target;
      const a = Math.min(Math.floor(pos), N - 1);
      const b = Math.min(a + 1, N - 1);
      const t = clamp((pos - a - 0.06) / 0.88, 0, 1);
      draw(a, b, t, 1, time, dt, mouse);
    }

    function go(to, dir) {
      if (tween || to === active) return;
      const from = active;
      jumpScroll(to);
      tween = { from, to, dir: dir || Math.sign(to - from), t0: 0, t1: 1, start: performance.now(), ms: reduced() ? 200 : 1250, linear: true };
      hint.classList.add('gone');
      anim.wake();
    }
    const stepBy = (n) => go((active + n + N) % N, n);

    function onClick(e) {
      const s = e.target.closest('[data-step]');
      if (s) stepBy(Number(s.dataset.step));
      const g = e.target.closest('[data-go]');
      if (g) go(Number(g.dataset.go));
    }

    function onKey(e) {
      if (e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return;
      if (e.target.closest('input, textarea, select')) return;
      if (track.getBoundingClientRect().bottom < geo.h * 0.6) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); stepBy(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepBy(-1); }
    }

    /* Drag or swipe sideways */
    function down(e) {
      if (tween || e.button > 0 || e.target.closest('a, button, input, label')) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, live: false, from: active, to: active, t: 0, dir: 1, v: 0, lx: e.clientX, lt: e.timeStamp };
    }
    function move(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.live) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
        drag.live = true;
        stage.classList.add('dragging');
        try { stage.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
        hint.classList.add('gone');
      }
      drag.dir = dx < 0 ? 1 : -1;
      drag.to = (drag.from + drag.dir + N) % N;
      drag.t = clamp(Math.abs(dx) / Math.min(geo.w * 0.55, 620), 0, 1);
      drag.v = (e.clientX - drag.lx) / Math.max(1, e.timeStamp - drag.lt);
      drag.lx = e.clientX; drag.lt = e.timeStamp;
      anim.wake();
    }
    function up(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      stage.classList.remove('dragging');
      if (!d.live) return;
      const flick = -d.v * d.dir > 0.45;
      const done = e.type !== 'pointercancel' && (d.t > 0.28 || flick);
      if (done) jumpScroll(d.to);
      tween = { from: d.from, to: d.to, dir: d.dir, t0: d.t, t1: done ? 1 : 0, start: performance.now(), ms: 200 + 600 * (done ? 1 - d.t : d.t) };
    }

    /* Settle on the nearest season when scrolling stops. */
    function snap() {
      clearTimeout(snapTimer);
      snapTimer = setTimeout(() => {
        if (tween || drag || touching) return;
        const raw = -track.getBoundingClientRect().top / step;
        if (raw <= 0 || raw >= N - 1) return;
        const near = Math.round(raw);
        if (Math.abs(raw - near) > 0.015) window.scrollTo({ top: trackTop() + near * step, behavior: reduced() ? 'auto' : 'smooth' });
      }, 220);
    }
    function onScroll() {
      if (window.scrollY > 40) hint.classList.add('gone');
      snap();
      anim.wake();
    }
    const touchStart = () => { touching = true; };
    const touchEnd = () => { touching = false; snap(); };

    const ro = new ResizeObserver(() => { measure(); jumpIfInStage(); });
    let lastW = 0;
    function jumpIfInStage() {
      if (lastW && lastW !== stage.clientWidth && track.getBoundingClientRect().bottom >= geo.h) jumpScroll(active);
      lastW = stage.clientWidth;
    }

    const anim = loop(stage, frame);
    measure();
    jumpScroll(pos);
    setActive(Math.round(pos));
    ro.observe(stage);
    stage.addEventListener('click', onClick);
    stage.addEventListener('pointerdown', down);
    stage.addEventListener('pointermove', move);
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('touchstart', touchStart, { passive: true });
    window.addEventListener('touchend', touchEnd, { passive: true });
    window.addEventListener('touchcancel', touchEnd, { passive: true });

    return () => {
      anim.stop(); ro.disconnect(); clearTimeout(snapTimer);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('touchstart', touchStart);
      window.removeEventListener('touchend', touchEnd);
      window.removeEventListener('touchcancel', touchEnd);
    };
  }
  R.views.themeVars = themeVars;
  R.views.esc = esc;
})(window.RITU);
