/* Algorithm Lab - app shell: router, lab view, race view */
(function (L) {
  const { h, $, $$ } = L;
  const app = $('#app');
  const state = { inputs: {}, algo: {}, level: 'ug', race: {} };
  let cleanups = [], keyHandler = null;
  const D = k => L.domains[k];
  const setDur = sp => document.documentElement.style.setProperty('--dur', sp >= 16 ? '0s' : Math.min(0.4, 0.385 / sp) + 's');
  const ORDER = ['sorting', 'graphs', 'dp', 'hashing'];

  /* ======================= routing ======================= */
  function route() {
    cleanups.forEach(f => { try { f(); } catch (e) { /* ignore */ } }); cleanups = []; keyHandler = null;
    const r = (location.hash.replace(/^#\/?/, '') || 'home').split('/');
    $$('nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#/' + r[0] || (r[0] === 'home' && a.getAttribute('href') === '#/')));
    app.innerHTML = ''; window.scrollTo(0, 0);
    if (D(r[0])) mountLab(r[0], r[1]);
    else if (r[0] === 'race') mountRace(r[1]);
    else mountHome();
    document.title = (D(r[0]) ? D(r[0]).title + ' · ' : r[0] === 'race' ? 'Race mode · ' : '') + 'Algorithm Lab';
  }
  window.addEventListener('hashchange', route);
  document.addEventListener('keydown', ev => {
    if (!keyHandler || /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName) || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (keyHandler(ev)) ev.preventDefault();
  });

  /* theme */
  const root = document.documentElement;
  try { root.dataset.theme = localStorage.getItem('al-theme') || 'light'; } catch (e) { root.dataset.theme = 'light'; }
  $('#theme').addEventListener('click', () => { root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('al-theme', root.dataset.theme); } catch (e) { /* */ } });

  /* ======================= home ======================= */
  function mountHome() {
    const heroBars = h('div', { class: 'hero-bars' });
    const cards = ORDER.map(k => h('a', { class: 'dcard c-' + k, href: '#/' + k },
      h('div', { class: 'dicon' }, D(k).icon), h('h3', null, D(k).title), h('p', null, D(k).tagline),
      h('div', { class: 'dtags' }, Object.values(D(k).algos).slice(0, k === 'dp' ? 3 : 6).map(a => h('span', null, a.name.replace(/^.* · /, ''))), k === 'dp' ? h('span', null, '5 problems × 3 strategies') : null),
      h('span', { class: 'go' }, 'Open lab →')));
    app.append(
      h('section', { class: 'hero' },
        h('div', null,
          h('div', { class: 'eyebrow' }, 'Interactive · step-by-step · for UG & PG students'),
          h('h1', null, 'See how algorithms ', h('span', { class: 'grad' }, 'actually think.')),
          h('p', { class: 'lead' }, 'Edit the input, press play, then step backward and forward through every comparison, relaxation and probe. Read the pseudocode as it runs. Then make two algorithms race — with live operation counts.'),
          h('div', { class: 'cta' }, h('a', { class: 'btn big pri', href: '#/sorting' }, '▶ Start with Sorting'), h('a', { class: 'btn big race', href: '#/race' }, 'Race two algorithms'))),
        heroBars),
      h('section', { class: 'cards' }, cards),
      h('section', { class: 'race-promo' },
        h('div', null, h('h2', null, 'Race mode'), h('p', null, 'Pick two algorithms and one shared input. Both run on the SAME clock — measured in operations, not seconds — so the winner is the one that does less work. Rewind the race, change the input, and watch the winner flip. Draw the scaling curve to see O(n²) vs O(n log n) appear.')),
        h('a', { class: 'btn big race', href: '#/race' }, 'Open Race mode')),
      h('section', { class: 'how' },
        h('h2', null, 'How to learn with it'),
        h('div', { class: 'steps3' },
          [['1', 'Predict', 'Turn on Predict mode: before each step, guess what the algorithm will do. It builds real intuition.'], ['2', 'Break it', 'Edit the input: sorted, reversed, duplicates, a trap graph, colliding keys. Find the worst case yourself.'], ['3', 'Read the code', 'The pseudocode line lights up in sync with the animation, so you connect picture ⇄ code.'], ['4', 'Go deeper', 'Learn tab: intuition for UG, proofs & recurrences for PG. Quiz tab checks you. Race mode proves it.']].map(([n, t, d]) => h('div', { class: 'how-card' }, h('b', null, n), h('h4', null, t), h('p', null, d))))),
      h('section', { class: 'keys' }, h('h2', null, 'Keyboard'), h('div', { class: 'kbd' }, [['Space', 'play / pause'], ['←  →', 'step back / forward'], ['Home  End', 'jump to start / end'], ['[  ]', 'slower / faster'], ['P', 'predict mode']].map(([k, t]) => h('span', null, h('kbd', null, k), t)))));
    // hero animation: a real bubble-sort running on a loop
    let alive = true, timer;
    function loop() {
      const frames = D('sorting').algos.insertion.run({ arr: Array.from({ length: 18 }, () => L.rand(6, 100)) }); let i = 0;
      timer = setInterval(() => {
        if (!alive) return;
        const v = frames[i].view, cmp = new Set(v.cmp || []), sw = new Set(v.swap || []), wr = new Set(v.write || []), sd = new Set(v.sorted);
        heroBars.innerHTML = ''; v.a.forEach((x, j) => heroBars.append(h('i', { class: sw.has(j) ? 'swap' : wr.has(j) ? 'wr' : cmp.has(j) ? 'cmp' : sd.has(j) ? 'done' : '', style: { height: x + '%' } })));
        if (++i >= frames.length) { clearInterval(timer); setTimeout(() => alive && loop(), 1200); }
      }, 110);
    }
    loop(); cleanups.push(() => { alive = false; clearInterval(timer); });
  }

  /* ======================= lab ======================= */
  function mountLab(key, algoFromUrl) {
    setDur(1);
    const dom = D(key), input = (state.inputs[key] = state.inputs[key] || dom.defaultInput());
    let algoKey = state.algo[key] && dom.algos[state.algo[key]] ? state.algo[key] : Object.keys(dom.algos)[0];
    if (algoFromUrl && dom.algos[algoFromUrl]) algoKey = algoFromUrl;
    let inputCtl = {}, predict = false, score = [0, 0], pending = false;
    const player = new L.Player(onFrame);

    const algoBox = h('div', { class: 'algobox' }), inBox = h('div', { class: 'inbox' });
    const head = h('div', { class: 'pagehead' }, h('div', { class: 'ph' }, h('h1', null, dom.title), h('p', null, dom.tagline)), algoBox);

    const titleEl = h('h2', { class: 'at' }), blurbEl = h('p', { class: 'ab' }), badges = h('div', { class: 'badges' });
    const stats = h('div', { class: 'stats' }), stageBox = h('div', { class: 'stage' });
    const cap = h('div', { class: 'caption' }), predBox = h('div', { class: 'predict', hidden: true });
    const slider = h('input', { type: 'range', min: 0, max: 0, value: 0, class: 'scrub' });
    const bPlay = h('button', { class: 'btn pri play', title: 'Play / pause (Space)' }, '▶'), cnt = h('span', { class: 'cnt' });
    const speedSel = h('select', { title: 'Speed ([ ])' }, L.SPEEDS.map(s => h('option', { value: s, selected: s === 1 }, s + '×')));
    const predBtn = h('label', { class: 'tog', title: 'Predict what happens next (P)' }, h('input', { type: 'checkbox' }), 'Predict mode');
    const scoreEl = h('span', { class: 'score' });
    const ctrl = h('div', { class: 'controls' },
      h('button', { class: 'btn', title: 'Start (Home)', onclick: () => { cancelPredict(); player.pause(); player.go(0); } }, '⏮'),
      h('button', { class: 'btn', title: 'Step back (←)', onclick: () => { cancelPredict(); player.pause(); player.prev(); } }, '◀ Back'),
      bPlay,
      h('button', { class: 'btn', title: 'Step forward (→)', onclick: stepFwd }, 'Step ▶'),
      h('button', { class: 'btn', title: 'End (End)', onclick: () => { cancelPredict(); player.pause(); player.go(1e9); } }, '⏭'),
      cnt, h('span', { class: 'sp' }), predBtn, scoreEl, h('label', { class: 'spd' }, 'Speed ', speedSel));
    const center = h('main', { class: 'center' },
      h('div', { class: 'card stagecard' }, h('div', { class: 'shead' }, h('div', null, titleEl, blurbEl), badges), stats, stageBox, cap, predBox,
        h('div', { class: 'dock' }, h('div', { class: 'scrubrow' }, slider), ctrl)),
      h('section', { class: 'card inputcard' }, h('div', { class: 'ctitle' }, 'Edit the input — the animation restarts with your data'), inBox));

    const tabs = ['Code', 'Steps', 'Learn', 'Quiz'], tabBtns = {}, panes = {};
    const tabbar = h('div', { class: 'tabs' }, tabs.map(t => (tabBtns[t] = h('button', { class: 'tab' + (t === 'Code' ? ' on' : ''), onclick: () => showTab(t) }, t))));
    tabs.forEach(t => (panes[t] = h('div', { class: 'pane', hidden: t !== 'Code' })));
    const right = h('aside', { class: 'panel right' }, tabbar, ...Object.values(panes));
    function showTab(t) { tabs.forEach(x => { tabBtns[x].classList.toggle('on', x === t); panes[x].hidden = x !== t; }); }

    app.append(h('div', { class: 'lab' }, head, center, right));
    const stage = dom.mountStage(stageBox, { editable: true, input: () => input, changed, uid: 'lab' });

    const api = { mode: 'lab', changed, group: () => dom.algos[algoKey].group, toolChanged: () => lastFrame && stage.draw(lastFrame) };
    inputCtl = dom.mountInput(inBox, input, api) || {};

    function buildAlgoPicker() {
      algoBox.innerHTML = '';
      if (dom.groups) {
        const g = dom.algos[algoKey].group, s = dom.algos[algoKey].strat;
        algoBox.append(h('select', { class: 'sel', onchange: e => setAlgo(e.target.value + ':' + s) }, dom.groups.map(([k, n]) => h('option', { value: k, selected: k === g }, n))),
          L.chips(dom.strategies, s, k => setAlgo(g + ':' + k)));
      } else algoBox.append(L.chips(Object.entries(dom.algos).map(([k, a]) => [k, a.name]), algoKey, setAlgo));
    }
    function setAlgo(k) {
      const oldG = dom.algos[algoKey].group; algoKey = k; state.algo[key] = k; history.replaceState(null, '', `#/${key}/${k}`);
      buildAlgoPicker(); if (dom.groups && oldG !== dom.algos[k].group) inputCtl.refresh && inputCtl.refresh();
      const a = dom.algos[k]; titleEl.textContent = a.name; blurbEl.textContent = a.blurb;
      badges.innerHTML = ''; [['Best', a.cx.best], ['Average', a.cx.avg], ['Worst', a.cx.worst], ['Space', a.cx.space]].forEach(([l, v]) => badges.append(h('span', { class: 'badge' }, h('i', null, l), v)));
      badges.append(h('span', { class: 'badge note' }, a.cx.stable));
      buildCode(); buildLearn(); buildQuiz(); recompute();
    }
    function buildCode() {
      const a = dom.algos[algoKey]; panes.Code.innerHTML = '';
      panes.Code.append(h('div', { class: 'codehint' }, 'Pseudocode — the highlighted line is what the algorithm is doing in the current step.'), h('pre', { class: 'code' }, a.code.map((ln, i) => h('div', { class: 'ln', 'data-i': i }, h('span', { class: 'no' }, i + 1), h('code', null, ln || ' ')))));
    }
    function buildLearn() {
      const a = dom.algos[algoKey], P = panes.Learn; P.innerHTML = '';
      const lv = h('div', { class: 'levels' }, [['ug', 'UG essentials'], ['pg', 'PG deep-dive']].map(([k, t]) => h('button', { class: 'chip' + (state.level === k ? ' on' : ''), onclick: () => { state.level = k; buildLearn(); } }, t)));
      const cx = h('table', { class: 'cxt' }, [['Best case', a.cx.best], ['Average', a.cx.avg], ['Worst case', a.cx.worst], ['Space', a.cx.space], ['Property', a.cx.stable]].map(([k, v]) => h('tr', null, h('th', null, k), h('td', null, v))));
      P.append(lv, h('div', { class: 'prose', html: (state.level === 'ug' ? a.learn : a.deep).map(x => `<p>${x}</p>`).join('') }), h('h4', { class: 'lbl' }, 'Complexity'), cx, h('h4', { class: 'lbl' }, 'Growth rates (highlighted = this algorithm)'), L.growthChart(a.cx.fns));
    }
    function buildQuiz() { panes.Quiz.innerHTML = ''; panes.Quiz.append(L.quiz(dom.algos[algoKey].quiz)); }

    /* ---- run + render ---- */
    let lastFrame = null;
    function recompute(keep) { cancelPredict(); if (dom.fixSel) dom.fixSel(input); player.set(dom.algos[algoKey].run(input), keep); slider.max = player.frames.length - 1; }
    function changed() { if (inputCtl.refresh) inputCtl.refresh(); recompute(false); }
    function onFrame(f, i, n) {
      lastFrame = f; stage.draw(f);
      slider.max = n - 1; slider.value = i; cnt.textContent = `Step ${i + 1} / ${n}`;
      cap.innerHTML = ''; cap.append(h('span', { class: 'stepno' }, i === 0 ? 'Start' : `#${i}`), h('span', { class: 'msg' }, f.msg));
      cap.classList.toggle('done', !!f.done);
      stats.innerHTML = ''; stats.append(h('div', { class: 'stat main' }, h('span', null, 'Operations'), h('b', null, L.fmt(f.ops))));
      Object.entries(f.stats).forEach(([k, v]) => stats.append(h('div', { class: 'stat' }, h('span', null, k), h('b', null, L.fmt(v)))));
      $$('.ln', panes.Code).forEach(el => el.classList.toggle('cur', +el.dataset.i === f.line));
      const cur = $('.ln.cur', panes.Code); if (cur) cur.scrollIntoView({ block: 'nearest' });
      const from = Math.max(0, i - 40);
      panes.Steps.innerHTML = '';
      panes.Steps.append(h('ol', { class: 'steplog', start: from }, player.frames.slice(from, i + 1).map((fr, j) => h('li', { class: from + j === i ? 'cur' : '' }, fr.msg)).reverse()));
    }
    player.onState = () => { bPlay.textContent = player.playing ? '⏸' : (player.i >= player.frames.length - 1 && player.frames.length > 1 ? '↺' : '▶'); };
    bPlay.addEventListener('click', () => { cancelPredict(); player.toggle(); });
    slider.addEventListener('input', () => { cancelPredict(); player.pause(); player.go(+slider.value); });
    speedSel.addEventListener('change', () => { player.speed = +speedSel.value; setDur(player.speed); });

    /* ---- predict mode ---- */
    function cancelPredict() { pending = false; predBox.hidden = true; predBox.innerHTML = ''; }
    function stepFwd() {
      player.pause();
      if (!predict || pending) { if (!pending) { cancelPredict(); player.next(); } return; }
      const fr = player.frames, i = player.i;
      if (i >= fr.length - 1) return;
      const truth = fr[i + 1].msg, pool = [...new Set(fr.map(f => f.msg))].filter(m => m !== truth && m !== fr[i].msg);
      if (pool.length < 2 || truth === fr[i].msg) { player.next(); return; }
      const opts = L.shuffle([truth, ...L.shuffle(pool).slice(0, 2)]); pending = true; predBox.hidden = false; predBox.innerHTML = '';
      predBox.append(h('div', { class: 'pq' }, 'What happens in the next step?'), ...opts.map(o => h('button', {
        class: 'opt', onclick: e => {
          score[1]++; const ok = o === truth; if (ok) score[0]++;
          scoreEl.textContent = `Predictions ${score[0]}/${score[1]}`;
          e.currentTarget.classList.add(ok ? 'right' : 'wrong');
          $$('.opt', predBox).forEach(b => { if (b.textContent === truth) b.classList.add('right'); b.disabled = true; });
          setTimeout(() => { if (!pending) return; cancelPredict(); player.next(); }, ok ? 650 : 1500);
        }
      }, o)));
    }
    predBtn.querySelector('input').addEventListener('change', e => { predict = e.target.checked; if (!predict) cancelPredict(); scoreEl.textContent = predict ? `Predictions ${score[0]}/${score[1]}` : ''; });

    keyHandler = ev => {
      const k = ev.key;
      if (k === ' ') { cancelPredict(); player.toggle(); return true; }
      if (k === 'ArrowRight') { stepFwd(); return true; }
      if (k === 'ArrowLeft') { cancelPredict(); player.pause(); player.prev(); return true; }
      if (k === 'Home') { cancelPredict(); player.pause(); player.go(0); return true; }
      if (k === 'End') { cancelPredict(); player.pause(); player.go(1e9); return true; }
      if (k === ']' || k === '[') { const i = L.SPEEDS.indexOf(player.speed) + (k === ']' ? 1 : -1); if (L.SPEEDS[i]) { player.speed = L.SPEEDS[i]; speedSel.value = player.speed; setDur(player.speed); } return true; }
      if (k === 'p' || k === 'P') { predBtn.querySelector('input').click(); return true; }
      return false;
    };
    cleanups.push(() => player.pause(true));
    setAlgo(algoKey);
  }

  /* ======================= race ======================= */
  function mountRace(domFromUrl) {
    const R = state.race;
    if (domFromUrl && D(domFromUrl)) R.dom = domFromUrl;
    R.dom = R.dom || 'sorting'; document.documentElement.style.setProperty('--dur', '.12s');
    const dom = D(R.dom);
    if (!R.inputs) R.inputs = {};
    if (!R.inputs[R.dom]) { const inp = R.dom === 'sorting' ? dom.scale(32) : dom.defaultInput(); if (R.dom === 'dp') inp.fibN = 14; R.inputs[R.dom] = inp; }
    const input = R.inputs[R.dom];
    R.sel = R.sel || {};
    let group = R.group || 'fib';
    const defs = dom.raceDefault; let A = R.sel[R.dom] ? R.sel[R.dom][0] : defs[0], B = R.sel[R.dom] ? R.sel[R.dom][1] : defs[1];
    if (dom.groups) { group = (R.sel[R.dom] && dom.algos[A].group) || dom.algos[defs[0]].group; }
    let FA = [], FB = [], T = 0, maxT = 1, playing = false, speed = 1, raf = 0, last = 0, inputCtl = {};

    const domChips = L.chips([...ORDER.map(k => [k, D(k).title])], R.dom, k => { location.hash = '#/race/' + k; });
    const selA = h('select', { class: 'sel a' }), selB = h('select', { class: 'sel b' }), selG = dom.groups ? h('select', { class: 'sel' }) : null;
    const inBox = h('div', { class: 'inbox' });
    const mk = (id, cls) => {
      const stageBox = h('div', { class: 'stage' }), stats = h('div', { class: 'stats' }), cap = h('div', { class: 'caption small' }), badge = h('div', { class: 'fin' });
      const big = h('div', { class: 'bigops' }), bar = h('div', { class: 'pbar' }, h('i'));
      const card = h('div', { class: 'card racer ' + cls }, h('div', { class: 'rhead' }, h('h3', null), badge), h('div', { class: 'rops' }, big, h('span', null, dom.opLabel)), bar, stats, stageBox, cap);
      return { card, stageBox, stats, cap, badge, big, bar, name: card.querySelector('h3'), stage: dom.mountStage(stageBox, { editable: false, input: () => input, uid: id, changed() {} }) };
    };
    const ra = mk('ra', 'a'), rb = mk('rb', 'b');
    const slider = h('input', { type: 'range', min: 0, max: 100, value: 0, class: 'scrub' });
    const bGo = h('button', { class: 'btn race big' }, 'Start race'), clock = h('span', { class: 'cnt' });
    const speedSel = h('select', null, L.SPEEDS.filter(s => s <= 16).map(s => h('option', { value: s, selected: s === 1 }, s + '×')));
    const banner = h('div', { class: 'banner' }), scalePanel = h('div', { class: 'card scalecard', hidden: true });
    const ctrl = h('div', { class: 'controls raceCtl' },
      h('button', { class: 'btn', title: 'Reset', onclick: () => { pause(); setT(0); } }, '⏮ Reset'),
      h('button', { class: 'btn', title: 'Previous event (←)', onclick: () => { pause(); setT(prevEvt()); } }, '◀ Back'),
      bGo, h('button', { class: 'btn', title: 'Next event (→)', onclick: () => { pause(); setT(nextEvt()); } }, 'Step ▶'),
      h('button', { class: 'btn', title: 'Finish (End)', onclick: () => { pause(); setT(maxT); } }, '⏭ Finish'),
      clock, h('span', { class: 'sp' }), h('button', { class: 'btn', onclick: scaling }, 'Scaling curve'), h('label', { class: 'spd' }, 'Speed ', speedSel));

    app.append(h('div', { class: 'race' },
      h('div', { class: 'card rtop' }, h('div', null, h('h2', null, 'Race mode'), h('p', null, 'Two algorithms, one input, one clock — counted in operations. Fewer operations = faster, on any machine.')),
        h('div', { class: 'rpick' }, h('h4', { class: 'lbl' }, 'Topic'), domChips, selG ? h('div', null, h('h4', { class: 'lbl' }, 'Problem'), selG) : null,
          h('div', { class: 'vs' }, h('div', null, h('h4', { class: 'lbl a' }, 'Racer A'), selA), h('b', null, 'VS'), h('div', null, h('h4', { class: 'lbl b' }, 'Racer B'), selB)))),
      h('div', { class: 'racecol' }, h('div', { class: 'racers' }, ra.card, rb.card), banner, h('div', { class: 'card dockcard' }, h('div', { class: 'dock' }, h('div', { class: 'scrubrow' }, slider), ctrl)), scalePanel,
        h('section', { class: 'card inputcard' }, h('div', { class: 'ctitle' }, 'Shared input — change it and rerun; the winner depends on the data'), inBox))));

    const opts = () => Object.entries(dom.algos).filter(([k, a]) => !dom.groups || a.group === group);
    function fillSelects() {
      [[selA, A], [selB, B]].forEach(([s, v]) => { s.innerHTML = ''; opts().forEach(([k, a]) => s.append(h('option', { value: k, selected: k === v }, dom.groups ? dom.strategies.find(x => x[0] === a.strat)[1] : a.name))); });
      if (selG) { selG.innerHTML = ''; dom.groups.forEach(([k, n]) => selG.append(h('option', { value: k, selected: k === group }, n))); }
    }
    const valid = k => opts().some(o => o[0] === k);
    if (!valid(A) || !valid(B)) { [A, B] = opts().map(o => o[0]); if (dom.groups) { const g = group; A = g + ':naive'; B = g + ':memo'; } }
    selA.addEventListener('change', () => { A = selA.value; saveSel(); compute(); });
    selB.addEventListener('change', () => { B = selB.value; saveSel(); compute(); });
    if (selG) selG.addEventListener('change', () => { group = selG.value; R.group = group; A = group + ':naive'; B = group + ':memo'; fillSelects(); saveSel(); inputCtl.refresh && inputCtl.refresh(); compute(); });
    const saveSel = () => { R.sel[R.dom] = [A, B]; };
    inputCtl = dom.mountInput(inBox, input, { mode: 'race', changed: () => { inputCtl.refresh && inputCtl.refresh(); compute(); }, group: () => group, toolChanged() {} }) || {};

    function search(F, t) { let lo = 0, hi = F.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (F[m].ops <= t) lo = m; else hi = m - 1; } return lo; }
    function compute() {
      pause(); if (dom.fixSel) dom.fixSel(input);
      FA = dom.algos[A].run(input); FB = dom.algos[B].run(input);
      maxT = Math.max(FA[FA.length - 1].ops, FB[FB.length - 1].ops, 1); slider.max = maxT; ra.name.textContent = 'A · ' + dom.algos[A].name; rb.name.textContent = 'B · ' + dom.algos[B].name;
      scalePanel.hidden = true; T = 0; render();
    }
    function setT(t) { T = Math.max(0, Math.min(maxT, Math.round(t))); render(); }
    const evts = () => [...new Set([...FA.map(f => f.ops), ...FB.map(f => f.ops)])].sort((a, b) => a - b);
    function nextEvt() { const e = evts().find(x => x > T); return e == null ? maxT : e; }
    function prevEvt() { const e = evts().filter(x => x < T); return e.length ? e[e.length - 1] : 0; }
    function pause() { playing = false; cancelAnimationFrame(raf); bGo.textContent = T >= maxT && maxT > 1 ? 'Race again' : 'Start race'; if (T > 0 && T < maxT) bGo.textContent = '▶ Resume'; }
    function play() {
      if (T >= maxT) T = 0; playing = true; bGo.textContent = '⏸ Pause'; last = performance.now();
      const tick = now => { if (!playing) return; const dt = (now - last) / 1000; last = now; T = Math.min(maxT, T + dt * (maxT / 9) * speed); render(); if (T >= maxT) { pause(); render(); return; } raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    }
    bGo.addEventListener('click', () => (playing ? pause() : play()));
    slider.addEventListener('input', () => { pause(); setT(+slider.value); });
    speedSel.addEventListener('change', () => (speed = +speedSel.value));

    function paint(r, F, tot, ref) {
      const f = F[search(F, T)], fin = T >= tot, fl = F[F.length - 1];
      r.stage.draw(f); r.big.textContent = L.fmt(f.ops); r.bar.firstChild.style.width = Math.min(100, tot ? f.ops / tot * 100 : 100) + '%';
      r.cap.textContent = f.msg; r.stats.innerHTML = '';
      Object.entries(f.stats).forEach(([k, v]) => r.stats.append(h('div', { class: 'stat' }, h('span', null, k), h('b', null, L.fmt(v)))));
      r.badge.textContent = fin ? (fl.dnf ? '⛔ gave up' : '✔ finished') : ''; r.badge.className = 'fin' + (fin ? (fl.dnf ? ' dnf' : ' ok') : '');
      r.card.classList.toggle('finished', fin && !fl.dnf);
    }
    function render() {
      const ta = FA[FA.length - 1].ops, tb = FB[FB.length - 1].ops; paint(ra, FA, ta); paint(rb, FB, tb);
      slider.value = T; clock.textContent = `Clock: ${L.fmt(Math.round(T))} / ${L.fmt(maxT)} ops`;
      const da = FA[FA.length - 1].dnf, db = FB[FB.length - 1].dnf;
      if (T < maxT) { banner.className = 'banner'; banner.innerHTML = ''; banner.append(h('span', { class: 'live' }, 'Race in progress… both algorithms get the same number of operations per tick.')); return; }
      const nA = dom.algos[A].name, nB = dom.algos[B].name;
      let win, why;
      if (da !== db) { win = da ? 'B' : 'A'; why = `${da ? nA : nB} gave up (exponential blow-up).`; }
      else if (ta === tb) { win = '='; why = `Both needed exactly ${L.fmt(ta)} operations.`; }
      else { win = ta < tb ? 'A' : 'B'; const lo = Math.min(ta, tb), hi = Math.max(ta, tb); why = `${win === 'A' ? nA : nB} used ${L.fmt(lo)} operations vs ${L.fmt(hi)} — ${(hi / lo).toFixed(1)}× less work.`; }
      banner.className = 'banner end ' + (win === 'A' ? 'a' : win === 'B' ? 'b' : ''); banner.innerHTML = '';
      const mx = Math.max(ta, tb, 1);
      banner.append(h('div', { class: 'win' }, win === '=' ? 'Dead heat' : `Racer ${win} wins`), h('div', { class: 'why' }, why),
        h('div', { class: 'bars2' }, [[nA, ta, 'a', da], [nB, tb, 'b', db]].map(([n, v, c, dn]) => h('div', { class: 'b2' }, h('span', null, n), h('div', { class: 'tr' }, h('i', { class: c, style: { width: Math.max(2, v / mx * 100) + '%' } })), h('b', null, L.fmt(v) + (dn ? ' (gave up)' : ''))))));
    }
    function scaling() {
      scalePanel.hidden = false; scalePanel.innerHTML = ''; scalePanel.append(h('p', { class: 'hint' }, 'Running both algorithms on growing inputs…'));
      setTimeout(() => {
        const g = dom.algos[A].group, sizes = dom.scaleSizes(g), pts = { a: [], b: [] };
        sizes.forEach(n => { let sa = 0, sb = 0; const reps = 3; for (let r = 0; r < reps; r++) { const inp = dom.scale(n, g); const fa = dom.algos[A].run(inp), fb = dom.algos[B].run(inp); sa += fa[fa.length - 1].ops; sb += fb[fb.length - 1].ops; } pts.a.push([n, sa / reps]); pts.b.push([n, sb / reps]); });
        scalePanel.innerHTML = '';
        scalePanel.append(h('h3', null, 'Operations vs input size'), h('p', { class: 'hint' }, 'Average of 3 random inputs per size. A straight-ish line = linear growth; a curve bending upward = quadratic or worse. (Exponential runs are capped.)'),
          L.lineChart({ series: [{ name: dom.algos[A].name, color: 'var(--ca)', pts: pts.a }, { name: dom.algos[B].name, color: 'var(--cb)', pts: pts.b }], xlabel: g === 'fib' ? 'n' : dom.key === 'sorting' ? 'array size n' : dom.key === 'graphs' ? 'number of nodes' : dom.key === 'hashing' ? 'number of keys' : 'input size', ylabel: 'operations', w: 640, h: 280 }),
          h('div', { class: 'legend2' }, h('span', { class: 'a' }, '● ' + dom.algos[A].name), h('span', { class: 'b' }, '● ' + dom.algos[B].name)));
        scalePanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 30);
    }
    fillSelects(); compute();
    keyHandler = ev => {
      if (ev.key === ' ') { playing ? pause() : play(); return true; }
      if (ev.key === 'ArrowRight') { pause(); setT(nextEvt()); return true; }
      if (ev.key === 'ArrowLeft') { pause(); setT(prevEvt()); return true; }
      if (ev.key === 'Home') { pause(); setT(0); return true; }
      if (ev.key === 'End') { pause(); setT(maxT); return true; }
      return false;
    };
    cleanups.push(() => { playing = false; cancelAnimationFrame(raf); });
  }

  route();
})(Lab);
