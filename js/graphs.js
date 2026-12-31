/* Graph domain: BFS, DFS, Dijkstra, Bellman-Ford, Prim, Kruskal */
(function (L) {
  const W = 640, H = 400, MAXN = 16;
  const key = (u, v) => (u < v ? u + '-' + v : v + '-' + u);
  const lb = L.letters;

  function adjOf(g) {
    const adj = {};
    g.nodes.forEach(n => (adj[n.id] = []));
    g.edges.forEach(e => { adj[e.u].push({ v: e.v, w: e.w, k: key(e.u, e.v) }); adj[e.v].push({ v: e.u, w: e.w, k: key(e.u, e.v) }); });
    for (const id in adj) adj[id].sort((a, b) => a.v - b.v);
    return adj;
  }

  function recorder(input, extra) {
    const g = input.graph, frames = [], ns = {}, es = {}, lab = {};
    g.nodes.forEach(n => (ns[n.id] = ''));
    const C = {
      g, adj: adjOf(g), ns, es, lab, ops: 0, st: Object.assign({}, extra),
      push(line, msg, o = {}) {
        frames.push({ line, msg, ops: C.ops, stats: Object.assign({}, C.st), view: { ns: Object.assign({}, ns), es: Object.assign({}, es), lab: Object.assign({}, lab), hot: o.hot || null, panel: o.panel || null, dir: o.dir || null } });
      },
      path(parent, target, label) {
        if (target == null) return;
        if (target !== input.start && parent[target] == null) { C.push(-1, `Target ${lb(target)} is unreachable from ${lb(input.start)}.`); return; }
        const p = [target]; while (p[0] !== input.start) p.unshift(parent[p[0]]);
        for (let i = 0; i < p.length - 1; i++) es[key(p[i], p[i + 1])] = 'path';
        p.forEach(x => (ns[x] = 'path'));
        const cost = p.slice(1).reduce((s, x, i) => s + C.g.edges.find(e => key(e.u, e.v) === key(p[i], x)).w, 0);
        C.push(-1, `Path ${p.map(lb).join(' → ')} · ${p.length - 1} hops · total weight ${cost}${label || ''}`, { panel: { title: 'Result', items: p.map(x => ({ t: lb(x), c: 'hit' })) } });
      },
      frames
    };
    return C;
  }
  const qpanel = (title, arr, hl) => ({ title, items: arr.map((x, i) => ({ t: typeof x === 'number' ? lb(x) : x, c: i === hl ? 'hit' : '' })) });
  const finish = (C, msg) => { C.push(-1, msg); C.frames[C.frames.length - 1].done = true; return C.frames; };

  /* ---------------- BFS ---------------- */
  function bfs(input) {
    const C = recorder(input, { Visited: 0, 'Edges checked': 0, Dequeued: 0 }), { ns, es, lab } = C;
    const s = input.start, t = input.target, parent = {}, seen = { [s]: 0 }, q = [s];
    ns[s] = 'frontier'; lab[s] = '0'; C.st.Visited = 1;
    C.push(1, `Put the start ${lb(s)} in the queue and mark it seen`, { panel: qpanel('Queue (front → back)', q) });
    let found = false;
    while (q.length && !found) {
      const u = q.shift(); C.ops++; C.st.Dequeued++; ns[u] = 'cur';
      C.push(3, `Dequeue ${lb(u)} (${seen[u]} hops from ${lb(s)})`, { panel: qpanel('Queue (front → back)', q) });
      for (const { v, k } of C.adj[u]) {
        C.ops++; C.st['Edges checked']++;
        if (seen[v] === undefined) {
          seen[v] = seen[u] + 1; parent[v] = u; es[k] = 'tree'; ns[v] = 'frontier'; lab[v] = String(seen[v]); q.push(v); C.st.Visited++;
          C.push(6, `${lb(v)} is new → mark seen, parent = ${lb(u)}, enqueue (hop ${seen[v]})`, { hot: k, panel: qpanel('Queue (front → back)', q, q.length - 1) });
          if (v === t) { found = true; break; }
        } else C.push(5, `${lb(v)} already seen → skip`, { hot: k, panel: qpanel('Queue (front → back)', q) });
      }
      ns[u] = 'done';
    }
    if (t != null) { C.push(-1, found ? `Reached target ${lb(t)}! BFS finds the path with the FEWEST EDGES.` : `Queue is empty; ${lb(t)} was never reached.`); C.path(parent, t, ' (fewest hops — not necessarily lowest weight!)'); }
    return finish(C, t != null ? 'BFS finished.' : `BFS finished: visited ${C.st.Visited} node(s) level by level.`);
  }

  /* ---------------- DFS ---------------- */
  function dfs(input) {
    const C = recorder(input, { Visited: 0, 'Edges checked': 0, 'Max depth': 0 }), { ns, es, lab } = C;
    const s = input.start, t = input.target, parent = {}, d = {}, f = {}, stack = []; let time = 0, found = false;
    const pn = () => qpanel('Call stack (bottom → top)', stack.slice(-10).map(lb), Math.min(stack.length, 10) - 1);
    (function go(u) {
      d[u] = ++time; ns[u] = 'cur'; lab[u] = d[u] + '/–'; stack.push(u); C.st.Visited++; C.st['Max depth'] = Math.max(C.st['Max depth'], stack.length); C.ops++;
      C.push(1, `Enter ${lb(u)} (discovery time ${d[u]}) — push on the call stack`, { panel: pn() });
      if (u === t) { found = true; return; }
      for (const { v, k } of C.adj[u]) {
        C.ops++; C.st['Edges checked']++;
        if (d[v] === undefined) {
          parent[v] = u; es[k] = 'tree'; C.push(3, `${lb(v)} is unvisited → go deeper (recursive call)`, { hot: k, panel: pn() });
          go(v); if (found) return;
          ns[u] = 'cur'; C.push(2, `Back in ${lb(u)} — try its next neighbour`, { panel: pn() });
        } else C.push(3, `${lb(v)} already visited → skip`, { hot: k, panel: pn() });
      }
      f[u] = ++time; ns[u] = 'done'; lab[u] = d[u] + '/' + f[u]; stack.pop(); C.ops++;
      C.push(5, `All neighbours of ${lb(u)} explored → backtrack (finish time ${f[u]})`, { panel: pn() });
    })(s);
    if (t != null) { C.push(-1, found ? `Target ${lb(t)} found. DFS found A path — not necessarily the shortest.` : `${lb(t)} is not reachable.`); C.path(parent, t, ' (DFS path: may be long!)'); }
    return finish(C, 'DFS finished. Labels show discovery/finish times.');
  }

  /* ---------------- Dijkstra ---------------- */
  function dijkstra(input) {
    const C = recorder(input, { Settled: 0, 'Edge checks': 0, Relaxations: 0 }), { ns, es, lab } = C;
    const s = input.start, t = input.target, dist = {}, parent = {}, pe = {}, done = new Set(), pq = [[0, s]];
    C.g.nodes.forEach(n => (lab[n.id] = '∞')); dist[s] = 0; lab[s] = '0'; ns[s] = 'frontier';
    const pn = () => ({ title: 'Priority queue (dist, node)', items: pq.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x, i) => ({ t: `${lb(x[1])}:${x[0]}`, c: i === 0 ? 'hit' : '' })) });
    C.push(0, `dist[${lb(s)}] = 0, everything else ∞. Insert (0, ${lb(s)}) into the priority queue`, { panel: pn() });
    while (pq.length) {
      pq.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const [d, u] = pq.shift(); C.ops++;
      if (done.has(u)) { C.push(3, `Stale entry (${lb(u)}, ${d}) — ${lb(u)} is already settled → skip`, { panel: pn() }); continue; }
      done.add(u); ns[u] = 'cur'; C.st.Settled++;
      C.push(2, `Extract the smallest: ${lb(u)} with dist ${d}. Its distance is now FINAL`, { panel: pn() });
      if (u === t) break;
      for (const { v, w, k } of C.adj[u]) {
        C.ops++; C.st['Edge checks']++;
        const nd = d + w, old = dist[v] === undefined ? Infinity : dist[v];
        if (done.has(v)) { C.push(4, `${lb(v)} is already settled → skip`, { hot: k, panel: pn() }); continue; }
        if (nd < old) {
          if (pe[v]) es[pe[v]] = 'rej'; pe[v] = k; es[k] = 'tree'; dist[v] = nd; parent[v] = u; lab[v] = String(nd); ns[v] = 'frontier'; pq.push([nd, v]); C.st.Relaxations++;
          C.push(6, `Relax ${lb(u)}→${lb(v)}: ${d} + ${w} = ${nd} < ${old === Infinity ? '∞' : old}  ✔ shorter path found`, { hot: k, panel: pn() });
        } else C.push(5, `${d} + ${w} = ${nd} is not < ${old} → no improvement`, { hot: k, panel: pn() });
      }
      ns[u] = 'done';
    }
    if (t != null) C.path(parent, t, '  ← Dijkstra guarantees the lowest total weight');
    return finish(C, 'Dijkstra finished. Labels = shortest known distance from the start.');
  }

  /* ---------------- Bellman-Ford ---------------- */
  function bellman(input) {
    const C = recorder(input, { Round: 0, 'Edge checks': 0, Relaxations: 0 }), { ns, es, lab } = C;
    const s = input.start, t = input.target, V = C.g.nodes.length, dist = {}, parent = {}, pe = {};
    C.g.nodes.forEach(n => (lab[n.id] = '∞')); dist[s] = 0; lab[s] = '0'; ns[s] = 'frontier';
    const dl = []; C.g.edges.forEach(e => { dl.push([e.u, e.v, e.w]); dl.push([e.v, e.u, e.w]); });
    C.push(0, `dist[${lb(s)}] = 0, all others ∞. Each undirected edge is tried in both directions (${dl.length} directed edges)`, {});
    for (let r = 1; r <= V - 1; r++) {
      let changed = 0; C.st.Round = r;
      C.push(1, `Round ${r} of at most ${V - 1}: try to relax EVERY edge`, { panel: { title: 'Progress', items: [{ t: `round ${r}/${V - 1}`, c: 'hit' }] } });
      for (const [u, v, w] of dl) {
        C.ops++; C.st['Edge checks']++;
        const du = dist[u] === undefined ? Infinity : dist[u], dv = dist[v] === undefined ? Infinity : dist[v], k = key(u, v);
        if (du !== Infinity && du + w < dv) {
          if (pe[v]) es[pe[v]] = 'rej'; pe[v] = k; es[k] = 'tree'; dist[v] = du + w; parent[v] = u; lab[v] = String(du + w); ns[v] = 'frontier'; changed++; C.st.Relaxations++;
          C.push(3, `Relax ${lb(u)}→${lb(v)}: ${du} + ${w} = ${du + w} < ${dv === Infinity ? '∞' : dv} ✔`, { hot: k, dir: [u, v] });
        } else C.push(3, `${lb(u)}→${lb(v)}: ${du === Infinity ? '∞' : du} + ${w} is not < ${dv === Infinity ? '∞' : dv}`, { hot: k, dir: [u, v] });
      }
      if (!changed) { C.push(4, `Round ${r} changed nothing → distances are stable, stop early`, {}); break; }
    }
    C.g.nodes.forEach(n => { if (dist[n.id] !== undefined) ns[n.id] = 'done'; });
    if (t != null) C.path(parent, t, '  ← same answer as Dijkstra (with more work), but it also handles negative weights');
    return finish(C, 'Bellman-Ford finished. It makes ≤ V−1 rounds over all E edges: O(V·E).');
  }

  /* ---------------- Prim ---------------- */
  function prim(input) {
    const C = recorder(input, { 'Tree edges': 0, 'MST weight': 0, 'Heap ops': 0 }), { ns, es } = C;
    const s = input.start, inT = new Set([s]), pq = [];
    const pn = () => ({ title: 'Candidate edges (weight)', items: pq.slice().sort((a, b) => a[0] - b[0]).map((x, i) => ({ t: `${lb(x[1])}${lb(x[2])}:${x[0]}`, c: i === 0 ? 'hit' : '' })) });
    const addEdges = u => C.adj[u].forEach(({ v, w }) => { if (!inT.has(v)) { pq.push([w, u, v]); C.ops++; C.st['Heap ops']++; } });
    ns[s] = 'done'; addEdges(s);
    C.push(0, `Start the tree at ${lb(s)}. Every edge leaving the tree becomes a candidate`, { panel: pn() });
    while (pq.length) {
      pq.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
      const [w, u, v] = pq.shift(); C.ops++; C.st['Heap ops']++; const k = key(u, v);
      if (inT.has(v)) { C.push(2, `Cheapest candidate ${lb(u)}–${lb(v)} (${w}) would close a cycle (${lb(v)} already in tree) → discard`, { hot: k, panel: pn() }); continue; }
      inT.add(v); ns[v] = 'done'; es[k] = 'tree'; C.st['Tree edges']++; C.st['MST weight'] += w; addEdges(v);
      C.push(3, `Take the cheapest crossing edge ${lb(u)}–${lb(v)} (weight ${w}) → add ${lb(v)} to the tree`, { hot: k, panel: pn() });
    }
    return finish(C, `Prim finished: the MST (of the component of ${lb(s)}) has weight ${C.st['MST weight']}.`);
  }

  /* ---------------- Kruskal ---------------- */
  function kruskal(input) {
    const C = recorder(input, { 'Tree edges': 0, 'MST weight': 0, 'Edges examined': 0 }), { ns, es, lab } = C;
    const E = C.g.edges.slice().sort((a, b) => a.w - b.w || a.u - b.u || a.v - b.v), par = {};
    C.g.nodes.forEach(n => { par[n.id] = n.id; lab[n.id] = lb(n.id); });
    const find = x => (par[x] === x ? x : (par[x] = find(par[x])));
    const status = {};
    const pn = cur => ({ title: 'Edges sorted by weight', items: E.map((e, i) => ({ t: `${lb(e.u)}${lb(e.v)}:${e.w}`, c: i === cur ? 'hit' : status[i] === 'y' ? 'ok' : status[i] === 'n' ? 'no' : '' })) });
    const sortCost = Math.max(1, Math.round(E.length * Math.log2(Math.max(2, E.length))));
    C.ops += sortCost;
    C.push(0, `Sort all ${E.length} edges by weight (≈ E·log E = ${sortCost} comparisons). Labels show each node's component`, { panel: pn(-1) });
    E.forEach((e, i) => {
      C.ops++; C.st['Edges examined']++; const k = key(e.u, e.v), a = find(e.u), b = find(e.v);
      if (a !== b) {
        par[b] = a; es[k] = 'tree'; status[i] = 'y'; C.st['Tree edges']++; C.st['MST weight'] += e.w;
        C.g.nodes.forEach(n => (lab[n.id] = lb(find(n.id))));
        C.push(3, `${lb(e.u)} and ${lb(e.v)} are in different components → keep edge (${e.w}) and merge them`, { hot: k, panel: pn(i) });
      } else { es[k] = 'rej'; status[i] = 'n'; C.push(4, `${lb(e.u)} and ${lb(e.v)} are already connected → edge (${e.w}) would form a cycle, skip`, { hot: k, panel: pn(i) }); }
    });
    C.g.nodes.forEach(n => (ns[n.id] = 'done'));
    return finish(C, `Kruskal finished: MST weight ${C.st['MST weight']} using ${C.st['Tree edges']} edges.`);
  }

  const Qs = {
    bfs: [
      { q: 'BFS on an unweighted graph returns the path with…', o: ['the fewest edges', 'the lowest total weight', 'any random path'], a: 0, e: 'BFS explores in rings of increasing hop-distance, so the first time it reaches a node is via a fewest-edge path.' },
      { q: 'Which data structure drives BFS?', o: ['Stack', 'Queue', 'Priority queue'], a: 1, e: 'FIFO order guarantees we finish all nodes at distance d before any at distance d+1.' }
    ],
    dfs: [
      { q: 'DFS uses…', o: ['a queue', 'recursion / an explicit stack', 'a min-heap'], a: 1, e: 'It dives as deep as possible and backtracks — exactly stack behaviour (LIFO).' },
      { q: 'Is the path DFS finds guaranteed to be shortest?', o: ['Yes', 'No', 'Only in trees'], a: 1, e: 'DFS commits to the first branch it tries. Race it against BFS to see the longer path.' }
    ],
    dijkstra: [
      { q: 'Why does Dijkstra fail with negative edge weights?', o: ['A settled node could later be reached more cheaply', 'It runs out of memory', 'Heaps do not support negatives'], a: 0, e: 'Its proof says "the smallest tentative distance is final". A negative edge later can break that.' },
      { q: 'With a binary heap Dijkstra costs…', o: ['O(V²)', 'O((V+E) log V)', 'O(V·E)'], a: 1, e: 'Each edge may cause one heap insertion O(log V); each vertex is extracted once.' }
    ],
    bellman: [
      { q: 'Why V−1 rounds?', o: ['A shortest path has at most V−1 edges', 'Because of the heap', 'It is arbitrary'], a: 0, e: 'After round k, every shortest path using ≤ k edges is correct. Simple paths have ≤ V−1 edges.' },
      { q: 'What can Bellman-Ford do that Dijkstra cannot?', o: ['Run in O(V)', 'Handle negative edges and detect negative cycles', 'Find an MST'], a: 1, e: 'An extra V-th round that still relaxes something proves a reachable negative cycle.' }
    ],
    prim: [
      { q: 'Prim grows the MST by…', o: ['sorting all edges first', 'repeatedly adding the cheapest edge leaving the current tree', 'removing the heaviest edge'], a: 1, e: 'This is the cut property: the cheapest edge crossing a cut belongs to some MST.' },
      { q: 'Prim works best on…', o: ['dense graphs', 'graphs with no edges', 'directed graphs'], a: 0, e: 'With an adjacency matrix or Fibonacci heap it is O(V²) / O(E + V log V) — great when E ≈ V².' }
    ],
    kruskal: [
      { q: 'How does Kruskal detect a cycle?', o: ['DFS each time', 'Union-Find: same component ⇒ cycle', 'Counting degrees'], a: 1, e: 'find(u)==find(v) means u and v are already connected, so adding (u,v) closes a cycle.' },
      { q: 'Kruskal\'s total cost is dominated by…', o: ['sorting the edges: O(E log E)', 'the union-find', 'printing'], a: 0, e: 'Union-find with path compression is nearly O(1) (inverse Ackermann).' }
    ]
  };

  const algos = {
    bfs: { name: 'BFS', blurb: 'Explore level by level with a queue.', run: bfs, code: ['BFS(start):', '  queue = [start]; seen = {start}', '  while queue not empty:', '    u = dequeue()', '    for each neighbour v of u:', '      if v already seen: skip', '      else: seen.add(v); parent[v] = u; enqueue(v)'], cx: { best: 'O(V+E)', avg: 'O(V+E)', worst: 'O(V+E)', space: 'O(V)', stable: 'Fewest edges', fns: { avg: 'n', worst: 'n' } },
      learn: ['<b>Idea.</b> Visit the start, then all its neighbours, then their neighbours… like ripples in a pond. A queue keeps the order.', '<b>Guarantee.</b> On unweighted graphs, the first path found is a shortest one (fewest edges).', '<b>Use it for…</b> shortest hops, social-network distance, web crawling levels, flood fill.'], deep: ['Correctness: by induction, the queue always holds nodes of distance d followed by d+1 (monotone queue invariant).', 'Bipartite test: 2-colour by BFS level parity; an edge within the same level ⇒ odd cycle.'], quiz: Qs.bfs },
    dfs: { name: 'DFS', blurb: 'Dive deep, backtrack when stuck (stack / recursion).', run: dfs, code: ['DFS(u):', '  mark u visited; d[u] = ++time', '  for each neighbour v of u:', '    if v not visited: parent[v] = u; DFS(v)', '    (visited: skip)', '  f[u] = ++time   // all neighbours explored: backtrack'], cx: { best: 'O(V+E)', avg: 'O(V+E)', worst: 'O(V+E)', space: 'O(V)', stable: 'Any path', fns: { avg: 'n', worst: 'n' } },
      learn: ['<b>Idea.</b> Follow one branch as far as possible; when stuck, back up and try the next. Recursion gives you the stack for free.', '<b>Labels d/f.</b> Discovery and finish times reveal structure: u is an ancestor of v iff d[u] < d[v] < f[v] < f[u].', '<b>Use it for…</b> cycle detection, topological sort, strongly connected components, maze solving.'], deep: ['Edge classification (tree/back/forward/cross) from timestamps; a back edge ⇔ cycle in directed graphs.', 'Recursion depth can reach V — use an explicit stack for huge graphs to avoid stack overflow.'], quiz: Qs.dfs },
    dijkstra: { name: "Dijkstra", blurb: 'Shortest weighted paths: always settle the closest unsettled node.', run: dijkstra, code: ['dist[*] = ∞; dist[start] = 0; PQ = {(0,start)}', 'while PQ not empty:', '  (d,u) = PQ.extractMin()      // u is now final', '  if u already settled: continue', '  for each edge (u,v,w):', '    if dist[u] + w < dist[v]:', '      dist[v] = dist[u] + w; parent[v] = u; PQ.insert(v)'], cx: { best: 'O((V+E) log V)', avg: 'O((V+E) log V)', worst: 'O((V+E) log V)', space: 'O(V)', stable: 'No negative edges', fns: { avg: 'nlogn', worst: 'nlogn' } },
      learn: ['<b>Idea.</b> A greedy BFS for weights: always expand the node with the smallest known distance; that distance can never improve.', '<b>Relaxation.</b> "Is going through u cheaper than what I know about v?" If yes, update dist[v].', '<b>Try this.</b> Load the "Trap" preset: BFS takes the direct 1-hop edge, Dijkstra takes the longer but cheaper route.'], deep: ['Proof sketch: when u is extracted, any other path to u must leave the settled set through a node with dist ≥ dist[u] (non-negative weights).', 'Fibonacci heaps give O(E + V log V). A* adds a heuristic h(v) to focus the search toward the goal.'], quiz: Qs.dijkstra },
    bellman: { name: 'Bellman-Ford', blurb: 'Relax every edge, repeat V−1 times. Slower, but tolerates negatives.', run: bellman, code: ['dist[*] = ∞; dist[start] = 0', 'repeat V-1 times:', '  for each edge (u,v,w):', '    if dist[u] + w < dist[v]:', '      dist[v] = dist[u] + w; parent[v] = u', '  if nothing changed this round: stop early'], cx: { best: 'O(E)', avg: 'O(V·E)', worst: 'O(V·E)', space: 'O(V)', stable: 'Negatives OK', fns: { best: 'n', avg: 'n2', worst: 'n2' } },
      learn: ['<b>Idea.</b> Brute-force relaxation: after round k, all shortest paths of ≤ k edges are correct.', '<b>Race it.</b> Dijkstra vs Bellman-Ford on the same graph shows the cost of not being clever.'], deep: ['DP view: d_k(v) = min(d_{k−1}(v), min_u d_{k−1}(u)+w). Detects negative cycles with an extra V-th pass.', 'SPFA (queue-based) is a practical improvement but can still be O(VE).'], quiz: Qs.bellman },
    prim: { name: 'Prim (MST)', blurb: 'Grow one tree by adding the cheapest edge that leaves it.', run: prim, code: ['tree = {start}; candidates = edges of start', 'while candidates not empty:', '  (w,u,v) = cheapest candidate', '  if v already in tree: discard (cycle)', '  else: add v and edge to the tree; add v\'s edges as candidates'], cx: { best: 'O(E log V)', avg: 'O(E log V)', worst: 'O(E log V)', space: 'O(V+E)', stable: 'MST', fns: { avg: 'nlogn', worst: 'nlogn' } },
      learn: ['<b>Goal.</b> Connect all nodes with minimum total edge weight (a Minimum Spanning Tree), no cycles.', '<b>Idea.</b> Start anywhere. Repeatedly add the cheapest edge connecting the tree to a new node. Similar shape to Dijkstra, but it compares edge weight, not path length.'], deep: ['Correctness via the cut property: the lightest edge across any cut is in some MST.', 'MST is unique if all weights are distinct. Applications: network design, clustering (single-linkage), approximation of TSP.'], quiz: Qs.prim },
    kruskal: { name: 'Kruskal (MST)', blurb: 'Sort edges; keep an edge if it joins two different components.', run: kruskal, code: ['sort all edges by weight', 'for each edge (u,v,w) in order:', '  if find(u) != find(v):        // different components?', '    union(u,v); add edge to MST', '  else: skip (would form a cycle)'], cx: { best: 'O(E log E)', avg: 'O(E log E)', worst: 'O(E log E)', space: 'O(V)', stable: 'MST', fns: { avg: 'nlogn', worst: 'nlogn' } },
      learn: ['<b>Idea.</b> Be greedy globally: consider edges from lightest to heaviest and keep each one that does not create a cycle.', '<b>Union-Find.</b> The node labels show each component; a kept edge merges two components.'], deep: ['With union by rank + path compression, find/union cost O(α(n)), so sorting dominates: O(E log E) = O(E log V).', 'Kruskal is great for sparse graphs; Prim for dense ones.'], quiz: Qs.kruskal }
  };

  /* ---------------- graph presets ---------------- */
  const mkG = (pos, edges) => ({ nodes: pos.map(([x, y], id) => ({ id, x, y })), edges: edges.map(([a, b, w]) => ({ u: a, v: b, w })) });
  const presets = {
    classic: () => mkG([[70, 200], [200, 80], [200, 320], [360, 100], [360, 300], [520, 90], [570, 290]],
      [[0, 1, 4], [0, 2, 2], [1, 2, 1], [1, 3, 5], [2, 4, 8], [2, 3, 10], [3, 4, 2], [3, 5, 6], [4, 6, 3], [5, 6, 4], [4, 5, 5]]),
    trap: () => mkG([[60, 200], [170, 90], [290, 60], [410, 70], [520, 100], [580, 200], [320, 330]],
      [[0, 5, 30], [0, 1, 3], [1, 2, 3], [2, 3, 3], [3, 4, 3], [4, 5, 3], [0, 6, 4], [6, 5, 40], [2, 6, 12]]),
    grid: () => {
      const pos = [], ed = [];
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) pos.push([90 + c * 150, 70 + r * 130]);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const i = r * 4 + c; if (c < 3) ed.push([i, i + 1, L.rand(1, 9)]); if (r < 2) ed.push([i, i + 4, L.rand(1, 9)]); }
      return mkG(pos, ed);
    },
    random: (n = 9) => randomGraph(n)
  };
  function randomGraph(n) {
    n = Math.max(3, Math.min(MAXN, n));
    const pos = []; let tries = 0;
    while (pos.length < n && tries++ < 4000) {
      const p = [L.rand(50, W - 50), L.rand(40, H - 40)];
      if (pos.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > (tries > 2000 ? 40 : 85))) pos.push(p);
    }
    const ed = new Set(), out = [], d = (a, b) => Math.hypot(pos[a][0] - pos[b][0], pos[a][1] - pos[b][1]);
    const add = (a, b) => { const k = key(a, b); if (a === b || ed.has(k)) return; ed.add(k); out.push([a, b, Math.max(1, Math.round(d(a, b) / 22))]); };
    for (let i = 1; i < pos.length; i++) { let best = 0, bd = 1e9; for (let j = 0; j < i; j++) if (d(i, j) < bd) { bd = d(i, j); best = j; } add(i, best); }
    for (let k = 0; k < Math.ceil(pos.length * 0.7); k++) { const a = L.rand(0, pos.length - 1); const near = pos.map((_, j) => j).filter(j => j !== a).sort((x, y) => d(a, x) - d(a, y)).slice(0, 3); add(a, near[L.rand(0, near.length - 1)]); }
    return mkG(pos, out);
  }

  function parseEdges(text, old) {
    const re = /([A-Za-z]\d?)\s*[-–>,\s]+\s*([A-Za-z]\d?)\s*[:\s]?\s*(\d+)?/g, ids = new Set(), es = [];
    const idOf = s => { const c = s.toUpperCase(); return (c.charCodeAt(0) - 65) + (c.length > 1 ? 26 * +c[1] : 0); };
    let m; while ((m = re.exec(text))) { const u = idOf(m[1]), v = idOf(m[2]); if (u === v || u > 40 || v > 40) continue; ids.add(u); ids.add(v); es.push({ u, v, w: Math.max(1, Math.min(99, +m[3] || 1)) }); }
    if (!ids.size) return null;
    const uniq = {}; es.forEach(e => (uniq[key(e.u, e.v)] = e));
    const list = [...ids].sort((a, b) => a - b).slice(0, MAXN), oldMap = {}; old.nodes.forEach(n => (oldMap[n.id] = n));
    const nodes = list.map((id, i) => oldMap[id] ? { ...oldMap[id] } : { id, x: Math.round(W / 2 + Math.cos(i / list.length * 6.283) * 240), y: Math.round(H / 2 + Math.sin(i / list.length * 6.283) * 150) });
    return { nodes, edges: Object.values(uniq).filter(e => list.includes(e.u) && list.includes(e.v)) };
  }
  const edgeText = g => g.edges.map(e => `${lb(e.u)}-${lb(e.v)}:${e.w}`).join('\n');

  function fixSel(input) {
    const ids = input.graph.nodes.map(n => n.id);
    if (!ids.includes(input.start)) input.start = ids[0];
    if (input.target != null && !ids.includes(input.target)) input.target = null;
  }

  function mountInput(box, input, api) {
    const race = api.mode === 'race';
    const selS = L.h('select'), selT = L.h('select'), ta = L.h('textarea', { class: 'txt', rows: 5, spellcheck: 'false' });
    const refresh = () => {
      fixSel(input);
      const opts = (withNone) => [withNone ? L.h('option', { value: '' }, '— none (explore all) —') : null, ...input.graph.nodes.map(n => L.h('option', { value: n.id }, lb(n.id)))];
      selS.innerHTML = ''; selS.append(...opts(false).filter(Boolean)); selS.value = input.start;
      selT.innerHTML = ''; selT.append(...opts(true).filter(Boolean)); selT.value = input.target == null ? '' : input.target;
      if (document.activeElement !== ta) ta.value = edgeText(input.graph);
      toolBtns.forEach(([k, b]) => b.classList.toggle('on', input.tool === k));
    };
    selS.addEventListener('change', () => { input.start = +selS.value; api.changed(); });
    selT.addEventListener('change', () => { input.target = selT.value === '' ? null : +selT.value; api.changed(); });
    ta.addEventListener('change', () => { const g = parseEdges(ta.value, input.graph); if (g) { input.graph = g; refresh(); api.changed(); } });
    const toolBtns = [];
    const toolRow = L.h('div', { class: 'btnrow' });
    [['move', '✥ Move'], ['node', '＋ Node'], ['edge', '⟷ Edge'], ['weight', '№ Weight'], ['delete', 'Delete']].forEach(([k, t]) => {
      const b = L.btn(t, () => { input.tool = k; edgeFrom = null; refresh(); api.toolChanged && api.toolChanged(); }, 'sm tool');
      toolBtns.push([k, b]); toolRow.append(b);
    });
    let edgeFrom = null;
    const load = fn => () => { input.graph = fn(); input.start = 0; input.target = input.graph.nodes.length - 1; refresh(); api.changed(); };
    const presetRow = L.h('div', { class: 'btnrow' }, L.btn('Classic', load(presets.classic), 'sm'), L.btn('Dijkstra trap', load(presets.trap), 'sm'), L.btn('Grid', load(presets.grid), 'sm'), L.btn('Random', load(() => presets.random(L.rand(7, 11))), 'sm'));
    if (!race) box.append(L.field('Edit the graph (click the canvas!)', toolRow, L.h('small', { class: 'hint' }, 'Move: drag nodes · Node: click empty space · Edge: click two nodes · Weight: click an edge · Delete: click node/edge')));
    box.append(
      L.field('Presets', presetRow),
      L.h('div', { class: 'two' }, L.field('Start', selS), L.field('Target', selT)),
      L.field('Edge list (A-B:weight) — edit & press Tab', ta)
    );
    refresh();
    return { refresh, get edgeFrom() { return edgeFrom; }, set edgeFrom(v) { edgeFrom = v; } };
  }

  function mountStage(box, ctx) {
    const editable = ctx.editable;
    const svg = L.s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'gsvg' + (editable ? ' editable' : '') });
    const panel = L.h('div', { class: 'gpanel' });
    const legend = L.h('div', { class: 'legend' }, [['g-frontier', 'in queue / known'], ['g-cur', 'processing'], ['g-done', 'finished'], ['g-tree', 'tree / best edge'], ['g-path', 'final path']].map(([c, t]) => L.h('span', null, L.h('i', { class: 'sw ' + c }), t)));
    box.append(legend, svg, panel);
    let last = null, drag = null, edgeFrom = null, lastTool = null;
    const pt = ev => { const r = svg.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H]; };

    // Elements persist between frames (rebuilt only when the graph itself changes), so CSS transitions animate state changes.
    let sig = '', E = {}, N = {}, dirEl = null;
    function build(input, g) {
      svg.innerHTML = ''; E = {}; N = {}; const byId = {}; g.nodes.forEach(n => (byId[n.id] = n));
      const mid = 'arr' + (editable ? 'e' : ctx.uid);
      svg.append(L.s('defs', null, L.s('marker', { id: mid, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, L.s('path', { d: 'M0 0L10 5L0 10z', class: 'arrowhead' }))));
      g.edges.forEach(e => {
        const a = byId[e.u], b = byId[e.v]; if (!a || !b) return;
        const k = key(e.u, e.v);
        const line = L.s('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'edge', 'data-k': k }); svg.append(line);
        E[k] = { line, a, b };
      });
      dirEl = L.s('line', { class: 'edge dirline', 'marker-end': `url(#${mid})`, visibility: 'hidden' }); svg.append(dirEl);
      g.edges.forEach(e => {
        const k = key(e.u, e.v), r = E[k]; if (!r) return;
        if (editable) svg.append(L.s('line', { x1: r.a.x, y1: r.a.y, x2: r.b.x, y2: r.b.y, class: 'hit', 'data-k': k }));
        r.wl = L.s('g', { class: 'wl', transform: `translate(${(r.a.x + r.b.x) / 2},${(r.a.y + r.b.y) / 2})`, 'data-k': k }, L.s('rect', { x: -12, y: -10, width: 24, height: 20, rx: 6 }), L.s('text', { y: 4.5, 'text-anchor': 'middle' }, e.w));
        svg.append(r.wl);
      });
      g.nodes.forEach(n => {
        const isS = n.id === input.start, isT = n.id === input.target;
        const grp = L.s('g', { class: 'node', transform: `translate(${n.x},${n.y})`, 'data-id': n.id });
        if (isS || isT) grp.append(L.s('circle', { r: 27, class: 'ring' + (isT ? ' goal' : '') }));
        const sel = L.s('circle', { r: 25, class: 'sel', visibility: 'hidden' });
        const dl = L.s('text', { y: 38, 'text-anchor': 'middle', class: 'dl' });
        grp.append(sel, L.s('circle', { r: 20, class: 'body' }), L.s('text', { y: 5.5, 'text-anchor': 'middle', class: 'nl' }, lb(n.id)), dl);
        if (isS) grp.append(L.s('text', { y: -30, 'text-anchor': 'middle', class: 'tag' }, 'START'));
        if (isT) grp.append(L.s('text', { y: -30, 'text-anchor': 'middle', class: 'tag goal' }, 'GOAL'));
        svg.append(grp); N[n.id] = { grp, dl, sel };
      });
    }
    function draw(f) {
      last = f || last; const input = ctx.input(), g = input.graph, v = last.view;
      if (input.tool !== lastTool) { lastTool = input.tool; edgeFrom = null; }
      const s2 = JSON.stringify([g.nodes.map(n => [n.id, n.x, n.y]), g.edges.map(e => [e.u, e.v, e.w]), input.start, input.target]);
      if (s2 !== sig) { sig = s2; build(input, g); }
      for (const k in E) {
        const hot = v.hot === k, c = 'edge ' + (v.es[k] || '') + (hot ? ' hot' : '');
        if (E[k].line.getAttribute('class') !== c) E[k].line.setAttribute('class', c);
        E[k].wl.setAttribute('class', 'wl' + (hot ? ' hot' : ''));
      }
      if (v.hot && v.dir && E[v.hot]) {
        const A = g.nodes.find(n => n.id === v.dir[0]), B = g.nodes.find(n => n.id === v.dir[1]);
        dirEl.setAttribute('x1', A.x); dirEl.setAttribute('y1', A.y); dirEl.setAttribute('x2', A.x + (B.x - A.x) * 0.62); dirEl.setAttribute('y2', A.y + (B.y - A.y) * 0.62); dirEl.setAttribute('visibility', 'visible');
      } else dirEl.setAttribute('visibility', 'hidden');
      g.nodes.forEach(n => {
        const r = N[n.id], c = 'node ' + (v.ns[n.id] || '');
        if (r.grp.getAttribute('class') !== c) r.grp.setAttribute('class', c);
        const t = v.lab[n.id] != null ? String(v.lab[n.id]) : '';
        if (r.dl.textContent !== t) r.dl.textContent = t;
        r.sel.setAttribute('visibility', edgeFrom === n.id ? 'visible' : 'hidden');
      });
      panel.innerHTML = '';
      if (v.panel) {
        panel.append(L.h('em', null, v.panel.title), ...v.panel.items.map(i => L.h('b', { class: 'chip2 ' + (i.c || '') }, i.t)));
        if (!v.panel.items.length) panel.append(L.h('span', { class: 'empty' }, '(empty)'));
      }
    }

    if (editable) {
      svg.addEventListener('pointerdown', ev => {
        const input = ctx.input(), g = input.graph, tool = input.tool || 'move', p = pt(ev);
        const nodeEl = ev.target.closest('.node'), k = ev.target.dataset && ev.target.dataset.k || (ev.target.closest('.wl') && ev.target.closest('.wl').dataset.k);
        const id = nodeEl ? +nodeEl.dataset.id : null;
        if (id != null) {
          if (tool === 'move') { drag = id; svg.setPointerCapture(ev.pointerId); }
          else if (tool === 'delete') { g.nodes = g.nodes.filter(n => n.id !== id); g.edges = g.edges.filter(e => e.u !== id && e.v !== id); ctx.changed(); }
          else if (tool === 'edge') {
            if (edgeFrom == null) { edgeFrom = id; draw(); }
            else if (edgeFrom !== id) {
              if (!g.edges.some(e => key(e.u, e.v) === key(edgeFrom, id))) {
                const a = g.nodes.find(n => n.id === edgeFrom), b = g.nodes.find(n => n.id === id);
                g.edges.push({ u: edgeFrom, v: id, w: Math.max(1, Math.round(Math.hypot(a.x - b.x, a.y - b.y) / 22)) });
              }
              edgeFrom = null; ctx.changed();
            } else { edgeFrom = null; draw(); }
          } else if (tool === 'weight') { /* nodes have no weight */ }
        } else if (k) {
          const e = g.edges.find(e => key(e.u, e.v) === k);
          if (e && tool === 'weight') { const w = prompt(`Weight of ${lb(e.u)}–${lb(e.v)} (1-99):`, e.w); if (w != null && +w >= 1) { e.w = Math.min(99, Math.round(+w)); ctx.changed(); } }
          else if (e && tool === 'delete') { g.edges = g.edges.filter(x => x !== e); ctx.changed(); }
        } else if (tool === 'node') {
          if (g.nodes.length >= MAXN) return;
          let nid = 0; const used = new Set(g.nodes.map(n => n.id)); while (used.has(nid)) nid++;
          g.nodes.push({ id: nid, x: Math.round(p[0]), y: Math.round(p[1]) }); ctx.changed();
        }
      });
      svg.addEventListener('pointermove', ev => {
        if (drag == null) return;
        const n = ctx.input().graph.nodes.find(n => n.id === drag), p = pt(ev);
        if (n) { n.x = Math.max(24, Math.min(W - 24, Math.round(p[0]))); n.y = Math.max(24, Math.min(H - 24, Math.round(p[1]))); draw(); }
      });
      const up = () => { drag = null; };
      svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
      svg.addEventListener('dblclick', ev => { const nodeEl = ev.target.closest('.node'); if (nodeEl) { ctx.input().start = +nodeEl.dataset.id; ctx.changed(); } });
    }
    return { draw, resetSel() { edgeFrom = null; } };
  }

  L.domains.graphs = {
    key: 'graphs', title: 'Graphs', icon: '◉─◉', tagline: 'BFS, DFS, Dijkstra, Bellman-Ford, Prim & Kruskal on a graph you can drag around and edit.',
    algos, defaultInput() { const g = presets.classic(); return { graph: g, start: 0, target: g.nodes.length - 1, tool: 'move' }; },
    mountInput, mountStage, fixSel,
    scale(n) { const g = randomGraph(n); return { graph: g, start: 0, target: g.nodes.length - 1 }; }, scaleSizes: () => [4, 6, 8, 10, 12, 14, 16],
    raceDefault: ['dijkstra', 'bellman'], opLabel: 'edge checks + queue operations'
  };
})(Lab);
