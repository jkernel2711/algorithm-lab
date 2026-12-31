/* Dynamic programming domain.
   Each problem is described ONCE as a recurrence (deps + calc). Three strategies are derived from it:
   naive recursion, memoization (top-down) and tabulation (bottom-up) - so students can compare them directly. */
(function (L) {
  const INF = 1e9, CAP = 12000;
  const show = v => (v === null || v === undefined ? '' : v >= INF ? '∞' : v);

  const P = {
    fib: {
      name: 'Fibonacci', rec: 'F(n) = F(n−1) + F(n−2),  F(0)=0, F(1)=1',
      build(inp) {
        const n = inp.fibN;
        return {
          R: 1, C: n + 1, rl: ['F'], cl: [...Array(n + 1).keys()], root: [0, n], nm: (i, j) => `F(${j})`,
          deps: (i, j) => (j < 2 ? [] : [[0, j - 1], [0, j - 2]]),
          calc: (i, j, v) => (j < 2 ? { v: j, note: `base case F(${j}) = ${j}` } : { v: v[0] + v[1], note: `F(${j - 1}) + F(${j - 2}) = ${v[0]} + ${v[1]} = ${v[0] + v[1]}` }),
          trace: (get) => ({ path: [], text: `F(${n}) = ${get(0, n)}` })
        };
      },
      scale: n => ({ fibN: n }), sizes: [4, 6, 8, 10, 12, 14, 16, 18, 20],
      learn: 'The classic: the naive recursion recomputes the same F(k) exponentially many times. Watch the red ×k badges under the cells.'
    },
    lcs: {
      name: 'Longest Common Subsequence', rec: 'L[i][j] = L[i−1][j−1]+1 if s1[i]=s2[j], else max(L[i−1][j], L[i][j−1])',
      build(inp) {
        const a = inp.s1, b = inp.s2, m = a.length, n = b.length;
        return {
          R: m + 1, C: n + 1, rl: ['∅', ...a], cl: ['∅', ...b], root: [m, n], nm: (i, j) => `L[${i},${j}]`,
          deps: (i, j) => (!i || !j ? [] : a[i - 1] === b[j - 1] ? [[i - 1, j - 1]] : [[i - 1, j], [i, j - 1]]),
          calc: (i, j, v) => (!i || !j ? { v: 0, note: 'an empty prefix shares nothing → 0' } : a[i - 1] === b[j - 1] ? { v: v[0] + 1, note: `'${a[i - 1]}' = '${b[j - 1]}' match → 1 + diagonal (${v[0]}) = ${v[0] + 1}` } : { v: Math.max(v[0], v[1]), note: `'${a[i - 1]}' ≠ '${b[j - 1]}' → max(up ${v[0]}, left ${v[1]}) = ${Math.max(v[0], v[1])}` }),
          trace(get) {
            let i = m, j = n, out = ''; const path = [[i, j]];
            while (i > 0 && j > 0) { if (a[i - 1] === b[j - 1]) { out = a[i - 1] + out; i--; j--; } else if ((get(i - 1, j) ?? -1) >= (get(i, j - 1) ?? -1)) i--; else j--; path.push([i, j]); }
            return { path, text: `LCS length ${get(m, n)}: "${out}" (traceback follows the highlighted path)` };
          }
        };
      },
      scale: n => ({ s1: rs(n), s2: rs(n) }), sizes: [2, 3, 4, 5, 6, 7],
      learn: 'Find the longest sequence that appears (in order, not necessarily adjacent) in both strings. Used in diff tools, DNA alignment.'
    },
    edit: {
      name: 'Edit Distance', rec: 'D[i][j] = min( D[i−1][j]+1, D[i][j−1]+1, D[i−1][j−1] + (s1[i]≠s2[j]) )',
      build(inp) {
        const a = inp.s1, b = inp.s2, m = a.length, n = b.length;
        return {
          R: m + 1, C: n + 1, rl: ['∅', ...a], cl: ['∅', ...b], root: [m, n], nm: (i, j) => `D[${i},${j}]`,
          deps: (i, j) => (!i || !j ? [] : [[i - 1, j], [i, j - 1], [i - 1, j - 1]]),
          calc(i, j, v) {
            if (!i) return { v: j, note: `turn "" into ${j} char(s): ${j} insertions` };
            if (!j) return { v: i, note: `turn ${i} char(s) into "": ${i} deletions` };
            const eq = a[i - 1] === b[j - 1], c = [v[0] + 1, v[1] + 1, v[2] + (eq ? 0 : 1)], best = Math.min(...c);
            return { v: best, note: `delete ${c[0]} · insert ${c[1]} · ${eq ? 'match' : 'replace'} ${c[2]} → min = ${best}` };
          },
          trace(get) {
            let i = m, j = n; const path = [[i, j]]; const ops = [];
            while (i > 0 || j > 0) {
              const v = get(i, j);
              if (i > 0 && j > 0 && v === get(i - 1, j - 1) + (a[i - 1] === b[j - 1] ? 0 : 1)) { ops.push(a[i - 1] === b[j - 1] ? 'keep' : 'replace'); i--; j--; }
              else if (i > 0 && v === get(i - 1, j) + 1) { ops.push('delete'); i--; } else { ops.push('insert'); j--; }
              path.push([i, j]);
            }
            return { path, text: `Edit distance = ${get(m, n)}. Edits (from the end): ${ops.slice(0, 12).join(', ')}` };
          }
        };
      },
      scale: n => ({ s1: rs(n), s2: rs(n) }), sizes: [2, 3, 4, 5, 6, 7],
      learn: 'Minimum insertions, deletions and replacements to turn one word into another (Levenshtein). Powers spell-checkers and fuzzy search.'
    },
    knap: {
      name: '0/1 Knapsack', rec: 'K[i][w] = max( K[i−1][w], K[i−1][w−wᵢ] + vᵢ )  (second option only if wᵢ ≤ w)',
      build(inp) {
        const it = inp.items, k = it.length, cap = inp.cap;
        return {
          R: k + 1, C: cap + 1, rl: ['∅', ...it.map((x, i) => `#${i + 1} w${x.w} v${x.v}`)], cl: [...Array(cap + 1).keys()], root: [k, cap], nm: (i, w) => `K[${i},${w}]`,
          deps: (i, w) => (!i ? [] : w >= it[i - 1].w ? [[i - 1, w], [i - 1, w - it[i - 1].w]] : [[i - 1, w]]),
          calc(i, w, v) {
            if (!i) return { v: 0, note: 'no items → value 0' };
            const x = it[i - 1];
            if (w < x.w) return { v: v[0], note: `item #${i} (weight ${x.w}) does not fit in ${w} → skip: ${v[0]}` };
            const take = v[1] + x.v; return { v: Math.max(v[0], take), note: `skip #${i}: ${v[0]}  vs  take #${i}: ${v[1]}+${x.v} = ${take} → ${Math.max(v[0], take)}` };
          },
          trace(get) {
            let i = k, w = cap; const path = [[i, w]], picked = [];
            while (i > 0) { if (get(i, w) !== get(i - 1, w)) { picked.push(i); w -= it[i - 1].w; } i--; path.push([i, w]); }
            return { path, text: `Best value ${get(k, cap)} by taking item(s) ${picked.reverse().map(x => '#' + x).join(', ') || '—'}` };
          }
        };
      },
      scale: n => ({ items: Array.from({ length: n }, () => ({ w: L.rand(1, 5), v: L.rand(1, 9) })), cap: 2 * n + 2 }), sizes: [1, 2, 3, 4, 5, 6],
      learn: 'Choose items to maximise value without exceeding the weight limit. Each item is taken or left — the table remembers the best value for every (items considered, capacity) pair.'
    },
    coin: {
      name: 'Coin Change (min coins)', rec: 'C[i][a] = min( C[i−1][a], C[i][a−cᵢ] + 1 )',
      build(inp) {
        const cs = inp.coins, A = inp.amount, k = cs.length;
        return {
          R: k + 1, C: A + 1, rl: ['∅', ...cs.map(c => 'coin ' + c)], cl: [...Array(A + 1).keys()], root: [k, A], nm: (i, a) => `C[${i},${a}]`,
          deps: (i, a) => (!a || !i ? [] : cs[i - 1] <= a ? [[i - 1, a], [i, a - cs[i - 1]]] : [[i - 1, a]]),
          calc(i, a, v) {
            if (!a) return { v: 0, note: 'amount 0 needs 0 coins' };
            if (!i) return { v: INF, note: 'no coin types left → impossible (∞)' };
            let best = v[0], note = `without coin ${cs[i - 1]}: ${show(v[0])}`;
            if (v.length > 1) { const t = v[1] >= INF ? INF : v[1] + 1; note += `  vs  use coin ${cs[i - 1]}: ${show(v[1])}+1 = ${show(t)}`; best = Math.min(best, t); }
            return { v: best, note: note + ` → ${show(best)}` };
          },
          trace(get) {
            let i = k, a = A; const path = [[i, a]], used = [];
            if (get(k, A) >= INF) return { path, text: `Amount ${A} cannot be made with these coins.` };
            while (a > 0 && i > 0) { if (get(i, a) === get(i - 1, a)) i--; else { used.push(cs[i - 1]); a -= cs[i - 1]; } path.push([i, a]); }
            return { path, text: `${get(k, A)} coin(s): ${used.join(' + ')} = ${A}` };
          }
        };
      },
      scale: n => ({ coins: [1, 3, 4], amount: n + 3 }), sizes: [3, 4, 5, 6, 7, 8, 9],
      learn: 'Fewest coins that sum to an amount. Greedy ("take the biggest coin") FAILS for coins {1,3,4} and amount 6: greedy gives 4+1+1, DP finds 3+3.'
    }
  };
  function rs(n) { return Array.from({ length: n }, () => 'ABCD'[L.rand(0, 3)]).join(''); }

  const STRAT = {
    naive: {
      label: 'Naive recursion', short: 'Naive', code: ['solve(state):', '  if state is a base case: return its value', '  subresults = [ solve(d) for d in dependencies(state) ]', '  return combine(subresults)   // …recomputed every time!'],
      cx: (p) => ({ best: 'exponential', avg: 'exponential', worst: 'O(2ⁿ) / paths', space: 'O(depth)', stable: 'No caching', fns: { best: '2n', avg: '2n', worst: '2n' } }),
      learn: ['<b>No memory.</b> The same sub-problem is solved again and again (watch the red ×k heat badges). The call count explodes exponentially.', '<b>Overlapping sub-problems</b> are the signal that DP applies: the recursion tree has few <i>distinct</i> nodes but a huge number of nodes in total.'],
      deep: ['Number of calls for Fibonacci: C(n) = C(n−1)+C(n−2)+1 = 2F(n+1)−1 = Θ(φⁿ), φ≈1.618.', 'In this lab a run is stopped after 12,000 calls: "did not finish" is the honest result of exponential time.'],
      quiz: [{ q: 'Why is naive recursive Fibonacci slow?', o: ['It uses too much memory', 'It solves the same sub-problems repeatedly', 'Recursion is always slow'], a: 1, e: 'F(n−1) and F(n−2) both call F(n−3)… exponentially many duplicate calls.' }]
    },
    memo: {
      label: 'Memoization (top-down)', short: 'Memo', code: ['solve(state):', '  if state in cache: return cache[state]   // cache hit!', '  if base case: value = base value', '  else: value = combine( solve(d) for d in deps(state) )', '  cache[state] = value; return value'],
      cx: () => ({ best: 'O(#states · deps)', avg: 'O(#states · deps)', worst: 'O(#states · deps)', space: 'O(#states)', stable: 'Computes only what is needed', fns: { best: 'n2', avg: 'n2', worst: 'n2' } }),
      learn: ['<b>Same recursion + a cache.</b> The first time a state is solved, store the answer. Every later call is an instant "cache hit".', '<b>Top-down</b> only computes states that are actually needed — compare the filled cells with the table version.'],
      deep: ['Time = (#distinct states) × (work per state). Recursion depth can still hit stack limits for large inputs.', 'Easy to write from a recurrence, but constant factors are higher than a loop.'],
      quiz: [{ q: 'What does memoization change about the naive recursion?', o: ['Nothing, it is just renamed', 'Each state is computed once; later calls return cached values', 'It removes the recursion entirely'], a: 1, e: 'Total work drops from exponential to (#states × work per state).' }]
    },
    table: {
      label: 'Tabulation (bottom-up)', short: 'Table', code: ['for i in 0..R, j in 0..C:       // dependency order', '  if base case: T[i][j] = base value', '  else: T[i][j] = combine( T[d] for d in deps(i,j) )', 'traceback from the final cell to rebuild the actual answer'],
      cx: () => ({ best: 'O(#states · deps)', avg: 'O(#states · deps)', worst: 'O(#states · deps)', space: 'O(#states)', stable: 'No recursion', fns: { best: 'n2', avg: 'n2', worst: 'n2' } }),
      learn: ['<b>Fill the table in an order</b> where every cell\'s dependencies are already filled (here: row by row). No recursion, no cache lookups.', '<b>Traceback.</b> After filling, walk back from the last cell: the path shows the actual solution (not just its value).'],
      deep: ['Often space can be reduced: LCS / edit distance only need the previous row → O(min(m,n)) space (but you lose the traceback unless using Hirschberg).', 'Cache-friendly: sequential memory access, and no recursion overhead.'],
      quiz: [{ q: 'What must be true of the fill order in tabulation?', o: ['Any order works', 'Dependencies are filled before the cell that needs them', 'Fill the biggest values first'], a: 1, e: 'Cell (i,j) reads (i−1,·) and (·,j−1)…, so row-major order is valid.' }]
    }
  };

  const algos = {};
  Object.keys(P).forEach(pk => Object.keys(STRAT).forEach(sk => {
    const p = P[pk], s = STRAT[sk];
    algos[pk + ':' + sk] = {
      name: `${p.name} · ${s.short}`, group: pk, strat: sk, blurb: p.rec, code: s.code, cx: s.cx(p),
      learn: [`<b>${p.name}.</b> ${p.learn}`, `<b>Recurrence:</b> <code>${L.esc(p.rec)}</code>`, ...s.learn], deep: s.deep, quiz: s.quiz,
      run: input => runDP(pk, sk, input)
    };
  }));

  function runDP(pk, sk, inp) {
    const pr = P[pk].build(inp), { R, C } = pr, idx = (i, j) => i * C + j;
    const vals = new Array(R * C).fill(null), vis = new Array(R * C).fill(0), st = { 'Subproblem calls': 0, 'Cells computed': 0, 'Cache hits': 0 };
    const frames = [], stack = []; let path = [];
    const push = (line, msg, cur, deps) => frames.push({
      line, msg, ops: st['Subproblem calls'], stats: Object.assign({}, st),
      view: { R, C, rl: pr.rl, cl: pr.cl, vals: vals.slice(), vis: sk === 'table' ? null : vis.slice(), cur, deps: deps || [], path, stack: stack.slice(-7).map(x => pr.nm(x[0], x[1])), depth: stack.length }
    });
    const TRUNC = {};
    const get = (i, j) => vals[idx(i, j)];
    push(-1, sk === 'table' ? `Fill a ${R}×${C} table row by row. Every cell is computed exactly once.` : `Ask for the final answer ${pr.nm(...pr.root)} and let the recursion discover which sub-problems it needs.`, null, []);
    try {
      if (sk === 'naive') {
        (function solve(i, j) {
          if (st['Subproblem calls'] >= CAP) throw TRUNC;
          st['Subproblem calls']++; vis[idx(i, j)]++; stack.push([i, j]);
          const d = pr.deps(i, j);
          push(0, `call ${pr.nm(i, j)}${d.length ? ' — needs ' + d.map(x => pr.nm(...x)).join(' and ') : ' (base case)'}`, [i, j], d);
          const vv = d.map(([a, b]) => solve(a, b)), r = pr.calc(i, j, vv);
          vals[idx(i, j)] = r.v; st['Cells computed']++;
          push(d.length ? 3 : 1, `${pr.nm(i, j)} = ${show(r.v)} — ${r.note}`, [i, j], d);
          stack.pop(); return r.v;
        })(...pr.root);
      } else if (sk === 'memo') {
        (function solve(i, j) {
          st['Subproblem calls']++; vis[idx(i, j)]++;
          if (vals[idx(i, j)] !== null) { st['Cache hits']++; push(1, `${pr.nm(i, j)} is in the cache = ${show(vals[idx(i, j)])} → return instantly (cache hit #${st['Cache hits']})`, [i, j], []); return vals[idx(i, j)]; }
          stack.push([i, j]); const d = pr.deps(i, j);
          push(0, `call ${pr.nm(i, j)} — not cached yet${d.length ? ', needs ' + d.map(x => pr.nm(...x)).join(' and ') : ' (base case)'}`, [i, j], d);
          const vv = d.map(([a, b]) => solve(a, b)), r = pr.calc(i, j, vv);
          vals[idx(i, j)] = r.v; st['Cells computed']++;
          push(4, `store ${pr.nm(i, j)} = ${show(r.v)} — ${r.note}`, [i, j], d);
          stack.pop(); return r.v;
        })(...pr.root);
      } else {
        for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
          st['Subproblem calls']++; const d = pr.deps(i, j), r = pr.calc(i, j, d.map(([a, b]) => get(a, b)));
          vals[idx(i, j)] = r.v; st['Cells computed']++;
          push(d.length ? 2 : 1, `${pr.nm(i, j)} = ${show(r.v)} — ${r.note}`, [i, j], d);
        }
      }
    } catch (e) {
      if (e !== TRUNC) throw e;
      stack.length = 0;
      push(-1, `⛔ Gave up after ${L.fmt(CAP)} calls — naive recursion is exponential. Memoization or a table solves this instantly.`, null, []);
      const last = frames[frames.length - 1]; last.done = true; last.dnf = true;
      return frames;
    }
    stack.length = 0;
    const t = pr.trace(get);
    if (t.path.length) {
      for (let k = 1; k <= t.path.length; k++) { path = t.path.slice(0, k); push(sk === 'table' ? 3 : -1, k === t.path.length ? t.text : 'Traceback: re-derive which choice produced this cell…', t.path[k - 1], []); }
    } else push(-1, t.text, pr.root, []);
    frames[frames.length - 1].done = true;
    return frames;
  }

  /* ---------------- input ---------------- */
  const parseItems = s => s.split(/[,;\n]+/).map(x => x.trim().split(/[:\s/]+/).map(Number)).filter(a => a.length >= 2 && a[0] > 0 && a[1] >= 0).slice(0, 6).map(a => ({ w: Math.round(a[0]), v: Math.round(a[1]) }));
  const parseList = s => [...new Set(s.split(/[,;\s]+/).map(Number).filter(x => x > 0 && x <= 20).map(Math.round))].slice(0, 5).sort((a, b) => a - b);

  function mountInput(box, input, api) {
    const maxLen = api.mode === 'race' ? 7 : 12;
    function refresh() {
      const g = api.group(); box.innerHTML = '';
      const txt = (label, val, apply, hint) => { const t = L.h('input', { type: 'text', class: 'txt', value: val, spellcheck: 'false' }); t.addEventListener('change', () => { apply(t.value); api.changed(); refresh(); }); return L.field(label, t, hint ? L.h('small', { class: 'hint' }, hint) : null); };
      const lim = s => s.replace(/[^A-Za-z0-9]/g, '').slice(0, maxLen);
      box.append(L.h('div', { class: 'recipe' }, L.h('b', null, P[g].name), L.h('code', null, P[g].rec)));
      if (g === 'fib') box.append(L.field('n (Fibonacci index)', rangeIn(input.fibN, 2, 22, v => { input.fibN = v; api.changed(); }), L.h('small', { class: 'hint' }, 'Try n=20 with naive recursion → it gives up after 12,000 calls!')));
      if (g === 'lcs' || g === 'edit') box.append(txt('String 1', input.s1, v => (input.s1 = lim(v) || 'A'), `up to ${maxLen} letters`), txt('String 2', input.s2, v => (input.s2 = lim(v) || 'B')));
      if (g === 'knap') box.append(txt('Items (weight:value, …)', input.items.map(x => x.w + ':' + x.v).join(', '), v => (input.items = parseItems(v).length ? parseItems(v) : input.items), 'max 6 items'), L.field('Capacity', rangeIn(input.cap, 2, 14, v => { input.cap = v; api.changed(); })));
      if (g === 'coin') box.append(txt('Coin values', input.coins.join(', '), v => (input.coins = parseList(v).length ? parseList(v) : input.coins), 'e.g. 1, 3, 4 (up to 5 coins)'), L.field('Amount', rangeIn(input.amount, 1, 14, v => { input.amount = v; api.changed(); })));
      const row = L.h('div', { class: 'btnrow' });
      if (g === 'lcs' || g === 'edit') row.append(L.btn('Random strings', () => { input.s1 = rs(L.rand(5, Math.min(8, maxLen))); input.s2 = rs(L.rand(5, Math.min(8, maxLen))); api.changed(); refresh(); }, 'sm'), L.btn('Classic', () => { if (g === 'lcs') { input.s1 = 'ABCBDAB'; input.s2 = 'BDCABA'; } else { input.s1 = 'KITTEN'; input.s2 = 'SITTING'; } api.changed(); refresh(); }, 'sm'));
      if (g === 'knap') row.append(L.btn('Random items', () => { Object.assign(input, P.knap.scale(L.rand(3, 5))); api.changed(); refresh(); }, 'sm'));
      box.append(row);
    }
    function rangeIn(val, min, max, fn) { const o = L.h('output', null, val), r = L.h('input', { type: 'range', min, max, value: val }); r.addEventListener('input', () => { o.textContent = r.value; fn(+r.value); }); return L.h('div', null, r, o); }
    refresh();
    return { refresh };
  }

  function mountStage(box) {
    const legend = L.h('div', { class: 'legend' }, [['dp-cur', 'current cell'], ['dp-dep', 'dependencies'], ['dp-path', 'traceback path'], ['dp-heat', 'recomputed ×k']].map(([c, t]) => L.h('span', null, L.h('i', { class: 'sw ' + c }), t)));
    const stackEl = L.h('div', { class: 'gpanel' }), wrap = L.h('div', { class: 'dpwrap' });
    box.append(legend, stackEl, wrap);
    let curSig = '', cells = [];
    return {
      draw(f) {
        const v = f.view, cur = v.cur, deps = new Set(v.deps.map(d => d.join(','))), path = new Set(v.path.map(d => d.join(',')));
        stackEl.innerHTML = '';
        if (v.vis) { stackEl.append(L.h('em', null, 'Call stack'), ...(v.stack.length ? v.stack.map((s, i, a) => L.h('b', { class: 'chip2' + (i === a.length - 1 ? ' hit' : '') }, s)) : [L.h('span', { class: 'empty' }, '(empty)')]), ...(v.depth > 7 ? [L.h('span', { class: 'empty' }, ` …depth ${v.depth}`)] : [])); }
        else stackEl.append(L.h('em', null, 'Bottom-up: no recursion, no call stack'));
        const sig = JSON.stringify([v.R, v.C, v.rl, v.cl]);
        if (sig !== curSig) {
          curSig = sig; cells = [];
          const tbl = L.h('table', { class: 'dp' });
          tbl.append(L.h('tr', null, L.h('th', null, ''), v.cl.map(c => L.h('th', null, c))));
          for (let i = 0; i < v.R; i++) {
            const tr = L.h('tr', null, L.h('th', { class: 'rl' }, v.rl[i]));
            for (let j = 0; j < v.C; j++) { const val = L.h('span', { class: 'v' }), sup = L.h('sup'); sup.hidden = true; const td = L.h('td', { class: 'empty' }, val, sup); td._v = val; td._s = sup; td._t = ''; cells.push(td); tr.append(td); }
            tbl.append(tr);
          }
          wrap.innerHTML = ''; wrap.append(tbl);
        }
        for (let i = 0; i < v.R; i++) for (let j = 0; j < v.C; j++) {
          const k = i * v.C + j, td = cells[k], val = v.vals[k], key = i + ',' + j, txt = String(show(val));
          let c = val === null ? 'empty' : 'full';
          if (path.has(key)) c += ' path'; if (deps.has(key)) c += ' dep'; if (cur && cur[0] === i && cur[1] === j) c += ' cur';
          const vs = v.vis ? v.vis[k] : 0;
          if (vs > 1) { c += ' heat'; td.style.setProperty('--heat', Math.min(0.85, 0.18 + vs * 0.07)); td._s.textContent = '\u00d7' + vs; td._s.hidden = false; } else td._s.hidden = true;
          if (td._t !== txt) { td._t = txt; td._v.textContent = txt; if (txt !== '') { td.classList.remove('pop'); void td.offsetWidth; c += ' pop'; } }
          else if (td.classList.contains('pop')) c += ' pop';
          td.className = c;
        }
      }
    };
  }

  L.domains.dp = {
    key: 'dp', title: 'Dynamic Programming', icon: '▦', tagline: 'LCS, edit distance, knapsack, coin change & Fibonacci — naive vs memoized vs table, cell by cell.',
    algos, groups: Object.keys(P).map(k => [k, P[k].name]), strategies: Object.keys(STRAT).map(k => [k, STRAT[k].label]),
    defaultInput: () => ({ fibN: 8, s1: 'ABCBDAB', s2: 'BDCABA', items: [{ w: 1, v: 1 }, { w: 3, v: 4 }, { w: 4, v: 5 }, { w: 5, v: 7 }], cap: 7, coins: [1, 3, 4], amount: 6 }),
    mountInput, mountStage,
    scale: (n, g) => Object.assign(L.domains.dp.defaultInput(), P[g].scale(n)), scaleSizes: g => P[g].sizes,
    raceDefault: ['fib:naive', 'fib:memo'], opLabel: 'sub-problem evaluations'
  };
})(Lab);
