/* Algorithm Lab - core helpers (no dependencies) */
window.Lab = window.Lab || {};
Lab.domains = Lab.domains || {};
(function (L) {
  const SVGNS = 'http://www.w3.org/2000/svg';

  L.$ = (s, r = document) => r.querySelector(s);
  L.$$ = (s, r = document) => [...r.querySelectorAll(s)];

  // tiny hyperscript: h('div',{class:'x',onclick:fn},child,child)
  L.h = function (tag, props, ...kids) {
    const e = document.createElement(tag);
    if (props) for (const k in props) {
      const v = props[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (v === true) e.setAttribute(k, '');
      else e.setAttribute(k, v);
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      e.append(kid.nodeType ? kid : document.createTextNode(kid));
    }
    return e;
  };
  L.s = function (tag, attrs, ...kids) {
    const e = document.createElementNS(SVGNS, tag);
    if (attrs) for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    for (const kid of kids.flat(Infinity)) if (kid != null) e.append(kid.nodeType ? kid : document.createTextNode(kid));
    return e;
  };

  L.rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  L.letters = i => (i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(65 + (i % 26)) + Math.floor(i / 26));
  L.fmt = n => (typeof n === 'number' ? n.toLocaleString() : n);
  L.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = L.rand(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  L.esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- Player: steps through precomputed frames (so back/forward is free) ---------- */
  L.Player = class {
    constructor(onFrame) {
      this.frames = []; this.i = 0; this.playing = false; this.speed = 1; this.timer = null;
      this.onFrame = onFrame || (() => {}); this.onState = () => {};
    }
    set(frames, keep) {
      this.pause(true);
      this.frames = frames;
      this.i = keep ? Math.min(this.i, frames.length - 1) : 0;
      this.emit();
    }
    get frame() { return this.frames[this.i]; }
    go(i) { this.i = Math.max(0, Math.min(this.frames.length - 1, i)); this.emit(); }
    next() { if (this.i >= this.frames.length - 1) { this.pause(); return; } this.go(this.i + 1); }
    prev() { this.go(this.i - 1); }
    play() {
      if (this.playing || !this.frames.length) return;
      if (this.i >= this.frames.length - 1) this.i = 0;
      this.playing = true; this.emit(); this.loop();
    }
    loop() {
      if (!this.playing) return;
      const delay = Math.max(16, 700 / this.speed);
      const stride = Math.max(1, Math.round(this.speed * delay / 700));
      this.timer = setTimeout(() => {
        if (!this.playing) return;
        this.i = Math.min(this.frames.length - 1, this.i + stride);
        if (this.i >= this.frames.length - 1) this.playing = false;
        this.emit(); this.loop();
      }, delay);
    }
    pause(silent) { this.playing = false; clearTimeout(this.timer); if (!silent) this.onState(); }
    toggle() { this.playing ? this.pause() : this.play(); }
    emit() { if (this.frame) this.onFrame(this.frame, this.i, this.frames.length); this.onState(); }
  };
  L.SPEEDS = [0.25, 0.5, 1, 2, 4, 8, 16, 64, 256];

  /* ---------- generic SVG line chart ---------- */
  L.lineChart = function ({ series, xlabel, ylabel, w = 520, h = 260 }) {
    const m = { l: 52, r: 14, t: 14, b: 38 };
    const svg = L.s('svg', { viewBox: `0 0 ${w} ${h}`, class: 'chart' });
    const xs = series.flatMap(s => s.pts.map(p => p[0])), ys = series.flatMap(s => s.pts.map(p => p[1]));
    if (!xs.length) return svg;
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y1 = Math.max(1, ...ys);
    const X = x => m.l + (x1 === x0 ? 0 : (x - x0) / (x1 - x0)) * (w - m.l - m.r);
    const Y = y => h - m.b - (y / y1) * (h - m.t - m.b);
    for (let i = 0; i <= 4; i++) {
      const y = (y1 * i) / 4;
      svg.append(L.s('line', { x1: m.l, x2: w - m.r, y1: Y(y), y2: Y(y), class: 'grid' }));
      svg.append(L.s('text', { x: m.l - 6, y: Y(y) + 4, class: 'tick', 'text-anchor': 'end' }, y >= 1000 ? Math.round(y / 100) / 10 + 'k' : Math.round(y)));
    }
    [...new Set(xs)].forEach(x => svg.append(L.s('text', { x: X(x), y: h - m.b + 16, class: 'tick', 'text-anchor': 'middle' }, x)));
    svg.append(L.s('text', { x: (w + m.l) / 2, y: h - 6, class: 'axis', 'text-anchor': 'middle' }, xlabel));
    svg.append(L.s('text', { x: 12, y: h / 2, class: 'axis', transform: `rotate(-90 12 ${h / 2})`, 'text-anchor': 'middle' }, ylabel));
    series.forEach(s => {
      const d = s.pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join(' ');
      svg.append(L.s('path', { d, fill: 'none', stroke: s.color, 'stroke-width': 2.6, 'stroke-linejoin': 'round', 'stroke-dasharray': s.dash || null }));
      s.pts.forEach(p => svg.append(L.s('circle', { cx: X(p[0]), cy: Y(p[1]), r: 3.4, fill: s.color }, L.s('title', null, `${s.name}: n=${p[0]} → ${L.fmt(Math.round(p[1]))}`))));
    });
    return svg;
  };

  /* ---------- growth-rate picture for the Learn tab ---------- */
  const FN = {
    '1': n => 1, log: n => Math.log2(n + 1), n: n => n, nlogn: n => n * Math.log2(n + 1), n2: n => n * n, n3: n => n * n * n, '2n': n => Math.pow(2, n),
    v_e: n => n * 1.8, elogv: n => n * 1.8 * Math.log2(n + 1), ve: n => n * n * 1.8
  };
  const FN_NAME = { '1': 'O(1)', log: 'O(log n)', n: 'O(n)', nlogn: 'O(n log n)', n2: 'O(n²)', n3: 'O(n³)', '2n': 'O(2ⁿ)' };
  L.growthChart = function (hl) {
    const w = 360, h = 190, m = { l: 8, r: 8, t: 10, b: 10 }, N = 20, YMAX = 260;
    const svg = L.s('svg', { viewBox: `0 0 ${w} ${h}`, class: 'chart growth' });
    const X = n => m.l + (n / N) * (w - m.l - m.r), Y = y => h - m.b - Math.min(y, YMAX) / YMAX * (h - m.t - m.b);
    const names = ['1', 'log', 'n', 'nlogn', 'n2', '2n'];
    names.forEach(k => {
      const on = hl && Object.values(hl).includes(k);
      let d = '';
      for (let n = 1; n <= N; n += 0.5) d += (n === 1 ? 'M' : 'L') + X(n).toFixed(1) + ' ' + Y(FN[k](n)).toFixed(1);
      svg.append(L.s('path', { d, fill: 'none', class: 'g-curve' + (on ? ' on' : '') }));
      const ny = Y(FN[k](N));
      svg.append(L.s('text', { x: w - 6, y: Math.max(12, ny + (k === 'n2' ? -2 : 0)), class: 'g-lab' + (on ? ' on' : ''), 'text-anchor': 'end' }, FN_NAME[k]));
    });
    return svg;
  };

  /* ---------- quiz widget ---------- */
  L.quiz = function (list) {
    let score = 0, answered = 0;
    const box = L.h('div', { class: 'quiz' });
    const head = L.h('div', { class: 'quiz-head' }, 'Check yourself · ', L.h('b', null, '0'), ' / ' + list.length);
    box.append(head);
    list.forEach((q, qi) => {
      const fb = L.h('div', { class: 'fb' });
      const opts = q.o.map((txt, oi) => L.h('button', {
        class: 'opt', onclick: ev => {
          if (card.classList.contains('done')) return;
          card.classList.add('done'); answered++;
          const ok = oi === q.a;
          if (ok) score++;
          ev.currentTarget.classList.add(ok ? 'right' : 'wrong');
          opts[q.a].classList.add('right');
          fb.innerHTML = (ok ? '<b>Correct.</b> ' : '<b>Not quite.</b> ') + q.e;
          head.querySelector('b').textContent = score;
        }
      }, txt));
      const card = L.h('div', { class: 'qcard' }, L.h('div', { class: 'q' }, `${qi + 1}. ${q.q}`), L.h('div', { class: 'opts' }, opts), fb);
      box.append(card);
    });
    return box;
  };

  /* ---------- small UI builders used by domain input panels ---------- */
  L.field = (label, ...ctrl) => L.h('div', { class: 'field' }, L.h('label', null, label), ...ctrl);
  L.btn = (text, fn, cls = '') => L.h('button', { class: 'btn ' + cls, onclick: fn }, text);
  L.chips = (items, cur, pick) => L.h('div', { class: 'chips' }, items.map(([k, t]) => L.h('button', { class: 'chip' + (k === cur ? ' on' : ''), onclick: () => pick(k) }, t)));
})(Lab);
