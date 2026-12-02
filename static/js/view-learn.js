/* Our story, season finder and brewing guide. */
(function (R) {
  'use strict';
  const { $, $$, clamp, img } = R.util;
  const themeVars = R.views.themeVars;

  /* ---------- Story ---------- */
  R.views.story = () => {
    const words = {
      vasanta: 'Trees flower and the first leaf of the year is picked. The cup should be light enough to let that freshness through, so rose and saffron stay in the background.',
      grishma: 'The heat decides everything. This is the tea to brew in the evening and drink cold the next day, sharp with lemon and cooled with mint.',
      varsha: 'Rain, damp air and a wish for something warm. Tulsi and ginger have long shared Indian kitchens, and they need no tea leaf beside them.',
      sharad: 'The sky clears and nights turn gentle. Jasmine opens after dark, and green leaf takes on its scent without losing its own.',
      hemanta: 'Mornings turn cold. A malty Assam carries cinnamon, cardamom and star anise, and stays itself when milk goes in.',
      shishira: 'The quietest weeks of the year. A blue infusion with no caffeine, for the long evening before the trees start again.'
    };
    const html = `
    ${R.ui.banner('A tea for the season you are in', 'Ritu means season. The traditional Indian year has six of them.', R.current(), ['tulsi', 'rose-leaf', 'bud'])}
    <section class="paper page story-intro">
      <div class="wrap prose">
        <p>Four seasons never described the Indian year very well. There is a summer that bakes and a monsoon that arrives all at once, and winter comes in two parts: the cool slide into it, and the deep cold that follows.</p>
        <p>The old calendar names all six. We took one blend from each, so that what is in your cup changes when the weather does. The dates move a little from year to year and from place to place, so treat them as a guide.</p>
      </div>
    </section>
    ${R.blends.map((b, i) => `
      <section class="chapter ${i % 2 ? 'flip' : ''}" style="${themeVars(b.theme)}">
        <span class="chapter-ghost" lang="sa" aria-hidden="true">${b.hindi}</span>
        <div class="chapter-art" aria-hidden="true">
          <div class="chapter-tin" data-depth="0">${R.tin(b, { label: false })}</div>
          ${b.scene.filter((s) => !s[6]).slice(0, 5).map((s, k) => `<img data-depth="${(k % 3) + 1}" src="${img(s[0])}" alt="" loading="lazy" style="--x:${50 + s[1] * 44}%;--y:${50 + s[2] * 74}%;--s:${s[3] * 52}%;--r:${s[4]}deg">`).join('')}
        </div>
        <div class="chapter-text">
          <h2>${b.name}</h2>
          <p class="s-when">${b.season}, ${b.months.charAt(0).toLowerCase() + b.months.slice(1)}</p>
          <p>${words[b.id]}</p>
          <a class="btn btn-line" href="#/blend/${b.id}">See ${b.title.toLowerCase()}</a>
        </div>
      </section>`).join('')}`;

    return {
      title: 'Our story', html,
      mount(root) {
        if (R.util.reduced()) return null;
        const chapters = $$('.chapter', root);
        let queued = 0;
        const update = () => {
          queued = 0;
          const vh = window.innerHeight;
          chapters.forEach((c) => {
            const r = c.getBoundingClientRect();
            if (r.bottom < -100 || r.top > vh + 100) return;
            // -1 below the fold, 0 centred, 1 above
            const p = clamp((vh / 2 - (r.top + r.height / 2)) / ((vh + r.height) / 2), -1, 1);
            c.style.setProperty('--p', p.toFixed(3));
          });
        };
        const onScroll = () => { if (!queued) queued = requestAnimationFrame(update); };
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        update();
        return () => {
          cancelAnimationFrame(queued);
          window.removeEventListener('scroll', onScroll);
          window.removeEventListener('resize', onScroll);
        };
      }
    };
  };

  /* ---------- Season finder ---------- */
  const questions = [
    { key: 'time', q: 'When will you drink it most?', a: [['morning', 'First thing in the morning'], ['day', 'Through the day'], ['night', 'In the evening']] },
    { key: 'temp', q: 'How do you like your cup?', a: [['hot', 'Hot'], ['iced', 'Iced'], ['milk', 'With milk']] },
    { key: 'flavour', q: 'Which of these sounds best?', a: [['floral', 'Flowers'], ['citrus', 'Citrus and mint'], ['spice', 'Warm spice'], ['herbal', 'Green herbs and ginger']] },
    { key: 'caffeine', q: 'How about caffeine?', a: [['yes', 'I want a lift'], ['some', 'A little is fine'], ['no', 'None, please']] }
  ];

  const reasons = {
    flavour: { floral: 'you chose flowers', citrus: 'you chose citrus and mint', spice: 'you chose warm spice', herbal: 'you chose herbs and ginger' },
    time: { morning: 'suits a morning', day: 'is easy to drink all day', night: 'suits an evening' },
    temp: { hot: 'is lovely hot', iced: 'works well iced', milk: 'holds up to milk' }
  };

  function recommend(ans) {
    const scores = R.blends.map((b) => {
      let s = 0;
      const why = [];
      if (b.flavour === ans.flavour) { s += 6; why.push(reasons.flavour[ans.flavour]); }
      const time = { morning: ['hemanta', 'vasanta'], day: ['grishma', 'sharad', 'vasanta'], night: ['shishira', 'varsha'] };
      if (time[ans.time].includes(b.id)) { s += 2; why.push(`it ${reasons.time[ans.time]}`); }
      const temp = { hot: ['varsha', 'sharad', 'shishira', 'vasanta', 'hemanta'], iced: ['grishma', 'sharad', 'shishira'], milk: ['hemanta'] };
      if (temp[ans.temp].includes(b.id)) { s += ans.temp === 'hot' ? 1 : 3; why.push(`it ${reasons.temp[ans.temp]}`); }
      if (ans.caffeine === 'yes') s += { High: 3, Medium: 2, Low: 0, None: -4 }[b.caffeine];
      if (ans.caffeine === 'some') s += { High: 0, Medium: 2, Low: 3, None: 1 }[b.caffeine];
      if (ans.caffeine === 'no') {
        if (b.caffeine !== 'None') s = -100; else why.push('it has no caffeine');
      }
      return { b, s, why };
    });
    // Ties go to whichever is closest to the current season.
    const order = R.yearFromNow();
    return scores.filter((x) => x.s > -50).sort((x, y) => y.s - x.s || order.indexOf(x.b) - order.indexOf(y.b));
  }

  R.views.quiz = () => ({
    title: 'Find your season',
    header: 'over',
    ink: R.blend('shishira').theme.ink,
    html: `<section class="quiz" style="${themeVars(R.blend('shishira').theme)}">
      <img class="float f1" src="${img('pea')}" alt=""><img class="float f2" src="${img('lemon')}" alt=""><img class="float f3" src="${img('cinnamon')}" alt=""><img class="float f4" src="${img('rose-blush')}" alt="">
      <div class="quiz-card" data-quiz></div>
    </section>`,
    mount(root) {
      const host = $('[data-quiz]', root);
      const section = $('.quiz', root);
      const ans = {};
      let step = 0;
      const paint = (t) => {
        section.setAttribute('style', themeVars(t));
        document.documentElement.style.setProperty('--over-ink', t.ink);
      };
      const render = (focus) => {
        if (step < questions.length) {
          const q = questions[step];
          paint(R.blend('shishira').theme);
          host.innerHTML = `
            <p class="quiz-step">Question ${step + 1} of ${questions.length}</p>
            <div class="progress" aria-hidden="true"><i style="width:${step / questions.length * 100}%"></i></div>
            <h1 tabindex="-1">${q.q}</h1>
            <div class="answers">${q.a.map((a) => `<button data-a="${a[0]}" aria-pressed="${ans[q.key] === a[0]}">${a[1]}</button>`).join('')}</div>
            ${step ? '<button class="link" data-back>Previous question</button>' : ''}`;
        } else {
          const [top, second] = recommend(ans);
          const b = top.b;
          paint(b.theme);
          const why = top.why.length ? `We picked it because ${top.why.join(', and ')}.` : 'It is the closest match to your answers.';
          host.innerHTML = `
            <div class="result">
              <div class="result-tin">${R.tin(b)}</div>
              <div>
                <p class="quiz-step">Your match</p>
                <h1 tabindex="-1">${b.name}</h1>
                <p class="s-title">${b.title}</p>
                <p>${why}</p>
                <div class="buy-row">
                  <button class="btn btn-solid" data-add="${b.id}">Add to bag</button>
                  <a class="btn btn-line" href="#/blend/${b.id}">Explore ${b.name}</a>
                </div>
                ${second ? `<p class="fine">Also worth a try: <a href="#/blend/${second.b.id}">${second.b.name}, ${second.b.title.toLowerCase()}</a></p>` : ''}
                <button class="link" data-again>Start again</button>
              </div>
            </div>`;
        }
        if (focus) $('h1', host).focus({ preventScroll: true });
      };
      render(false);
      root.addEventListener('click', (e) => {
        const a = e.target.closest('[data-a]');
        if (a) { ans[questions[step].key] = a.dataset.a; step++; render(true); }
        else if (e.target.closest('[data-back]')) { step--; render(true); }
        else if (e.target.closest('[data-again]')) { step = 0; Object.keys(ans).forEach((k) => delete ans[k]); render(true); }
      });
    }
  });

  /* ---------- Brewing guide and timer ---------- */
  R.views.brewing = ([id]) => {
    let b = R.blend(id) || (R.store.state.timer && R.blend(R.store.state.timer.id)) || R.current();
    let cups = 1;
    let iced = false;
    let lemon = false;

    return {
      title: 'Brewing guide',
      header: 'over',
      ink: b.theme.ink,
      html: `<section class="brew" style="${themeVars(b.theme)}">
        <div class="wrap">
          <h1>Brew it well</h1>
          <p class="lead">Pick your tin. We will work out the leaf, water and time.</p>
          <div class="chips" role="group" aria-label="Choose a blend">
            ${R.blends.map((x) => `<button class="chip" data-pick="${x.id}"><i style="--dot:${x.theme.c1}"></i>${x.name}</button>`).join('')}
          </div>
          <div class="brew-grid">
            <div class="brew-panel">
              <h2 data-bname></h2>
              <div class="seg" role="group" aria-label="Serve">
                <button data-iced="0">Hot</button><button data-iced="1">Iced</button>
              </div>
              <div class="cups">
                <span id="cups-l">Cups of 200 ml</span>
                <div class="stepper" role="group" aria-labelledby="cups-l">
                  <button data-cup="-1" aria-label="One cup fewer">${R.ui.icon('minus')}</button>
                  <output data-cups>1</output>
                  <button data-cup="1" aria-label="One cup more">${R.ui.icon('plus')}</button>
                </div>
              </div>
              <dl class="amounts">
                <div><dt>Tea</dt><dd data-leaf></dd></div>
                <div><dt>Water</dt><dd data-water></dd></div>
                <div><dt data-templ>Temperature</dt><dd data-temp></dd></div>
                <div><dt>Time</dt><dd data-time></dd></div>
              </dl>
              <p data-method></p>
            </div>
            <div class="glass-wrap">
              <svg class="glass" viewBox="0 0 220 260" role="img" data-glass>
                <defs><clipPath id="glassclip"><path d="M30 24 H190 L172 232 Q170 244 156 244 H64 Q50 244 48 232 Z"/></clipPath></defs>
                <g clip-path="url(#glassclip)">
                  <rect class="liquid" x="0" y="66" width="220" height="190"/>
                  <ellipse class="liquid-top" cx="110" cy="66" rx="90" ry="7"/>
                  <g data-ice><image href="${img('ice-1')}" x="52" y="58" width="62" height="62"/><image href="${img('ice-2')}" x="108" y="84" width="56" height="56"/></g>
                  <path d="M52 40 L66 232" stroke="#fff" stroke-opacity=".3" stroke-width="12"/>
                </g>
                <path d="M30 24 H190 L172 232 Q170 244 156 244 H64 Q50 244 48 232 Z" fill="none" stroke="currentColor" stroke-opacity=".7" stroke-width="3"/>
                <image data-slice href="${img('lemon')}" x="142" y="0" width="70" height="70"/>
              </svg>
              <button class="btn btn-line" data-lemon hidden></button>
            </div>
            <div class="timer-panel">
              <div class="dial">
                <svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="90" class="track"/><circle cx="100" cy="100" r="90" class="fill" pathLength="1" data-ring/></svg>
                <div><output data-clock role="timer"></output><span data-tstate></span></div>
              </div>
              <div class="buy-row">
                <button class="btn btn-solid" data-start></button>
                <button class="btn btn-line" data-reset hidden>Reset</button>
              </div>
              <p class="fine" data-tnote>The timer keeps running while you browse.</p>
            </div>
          </div>
        </div>
      </section>`,
      mount(root) {
        const section = $('.brew', root);
        const set = (sel, text) => { $(sel, root).textContent = text; };
        const render = () => {
          section.setAttribute('style', themeVars(b.theme));
          document.documentElement.style.setProperty('--over-ink', b.theme.ink);
          $$('[data-pick]', root).forEach((el) => el.setAttribute('aria-pressed', el.dataset.pick === b.id));
          $$('[data-iced]', root).forEach((el) => el.setAttribute('aria-pressed', (el.dataset.iced === '1') === iced));
          set('[data-bname]', `${b.name}, ${b.title.toLowerCase()}`);
          set('[data-cups]', cups);
          const grams = b.brew.grams * cups * (iced ? 1.2 : 1);
          set('[data-leaf]', `${Math.round(grams * 10) / 10} g`);
          set('[data-water]', `${cups * 200} ml`);
          set('[data-templ]', iced ? 'Method' : 'Temperature');
          set('[data-temp]', iced ? (b.id === 'grishma' || b.id === 'sharad' || b.id === 'vasanta' ? 'Cold brew' : 'Brew, then ice') : `${b.brew.temp}°C`);
          const cold = iced && ['grishma', 'sharad', 'vasanta'].includes(b.id);
          set('[data-time]', cold ? `${b.id === 'sharad' ? 8 : 6} hours` : `${b.brew.mins} min`);
          set('[data-method]', iced
            ? (cold ? 'Combine tea and cold water in a covered jug, leave it in the fridge, then strain over ice.'
              : 'Use half the water to brew, steep for the time shown, then strain over ice made from the other half.')
            : `Pour the water over the leaf, cover, and strain after ${b.brew.mins} minutes.`);
          const pea = b.id === 'shishira';
          const colour = pea && lemon ? '#8b2fae' : b.liquor;
          section.style.setProperty('--liquor', colour);
          $('[data-ice]', root).style.display = iced ? '' : 'none';
          $('[data-slice]', root).style.display = pea && lemon ? '' : 'none';
          const lb = $('[data-lemon]', root);
          lb.hidden = !pea;
          lb.textContent = lemon ? 'Take the lemon out' : 'Add a squeeze of lemon';
          $('[data-glass]', root).setAttribute('aria-label', `A glass of ${b.name}${pea ? (lemon ? ', violet with lemon' : ', deep blue') : ''}`);
          $('[data-start]', root).disabled = cold;
          set('[data-tnote]', cold ? 'Cold brew takes hours, so set a reminder on your phone.' : 'The timer keeps running while you browse.');
          tick();
        };
        const tick = () => {
          const t = R.store.state.timer;
          const mine = t && t.id === b.id;
          const total = b.brew.mins * 60;
          const left = mine ? Math.max(0, Math.ceil((t.end - Date.now()) / 1000)) : total;
          set('[data-clock]', R.ui.clock(left));
          $('[data-ring]', root).style.strokeDashoffset = mine ? left / (t.total || total) : 1;
          set('[data-tstate]', mine ? (left ? 'Steeping' : 'Ready. Strain now.') : t ? `A ${R.blend(t.id).name} timer is running` : 'Ready when you are');
          set('[data-start]', mine && left ? 'Stop timer' : mine ? 'Brew another' : 'Start timer');
          $('[data-reset]', root).hidden = !(mine && !left);
        };
        render();
        const iv = setInterval(tick, 250);
        root.addEventListener('click', (e) => {
          const pick = e.target.closest('[data-pick]');
          const hot = e.target.closest('[data-iced]');
          const cup = e.target.closest('[data-cup]');
          if (pick) { b = R.blend(pick.dataset.pick); lemon = false; history.replaceState(null, '', `#/brewing/${b.id}`); }
          else if (hot) iced = hot.dataset.iced === '1';
          else if (cup) cups = clamp(cups + Number(cup.dataset.cup), 1, 8);
          else if (e.target.closest('[data-lemon]')) lemon = !lemon;
          else if (e.target.closest('[data-start]')) {
            const t = R.store.state.timer;
            if (t && t.id === b.id && t.end > Date.now()) R.ui.stopTimer();
            else R.ui.startTimer(b.id, b.brew.mins * 60);
          } else if (e.target.closest('[data-reset]')) R.ui.stopTimer();
          else return;
          render();
        });
        return () => clearInterval(iv);
      }
    };
  };
})(window.RITU);
