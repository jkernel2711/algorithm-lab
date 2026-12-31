/* Hashing domain: chaining, linear probing, quadratic probing, double hashing */
(function (L) {
  const hashFns = {
    div: { name: 'Division  h(k) = k mod m', f: (k, m) => k % m },
    mul: { name: 'Multiplication  h(k) = ⌊m·frac(k·0.618)⌋', f: (k, m) => Math.floor(m * ((k * 0.6180339887) % 1)) }
  };

  // "12" insert 12, "?12" search, "-12" delete
  function parseOps(text) {
    return text.split(/[\s,;]+/).filter(Boolean).slice(0, 40).map(t => {
      const op = t[0] === '?' ? 'search' : t[0] === '-' ? 'delete' : 'insert';
      const k = parseInt(t.replace(/^[?-]/, ''), 10);
      return Number.isFinite(k) && k >= 0 ? { op, k } : null;
    }).filter(Boolean);
  }

  function runHash(strategy, input) {
    const m = input.m, h1 = hashFns[input.hash].f, ops = parseOps(input.text), frames = [];
    const chain = strategy === 'chain';
    const T = chain ? Array.from({ length: m }, () => []) : new Array(m).fill(null);
    const st = { Probes: 0, Collisions: 0, Items: 0, 'Longest probe run': 0 };
    const h2 = k => 1 + (k % (m - 1));
    const probe = (k, i) => strategy === 'linear' ? (h1(k, m) + i) % m : strategy === 'quad' ? (h1(k, m) + i * i) % m : (h1(k, m) + i * h2(k)) % m;
    const seqDesc = (k, i) => strategy === 'linear' ? `(${h1(k, m)} + ${i}) mod ${m}` : strategy === 'quad' ? `(${h1(k, m)} + ${i}²) mod ${m}` : `(${h1(k, m)} + ${i}·${h2(k)}) mod ${m}`;
    const snap = () => (chain ? T.map(b => b.slice()) : T.map(s => (s ? { ...s } : null)));
    const push = (line, msg, o = {}) => frames.push({ line, msg, ops: st.Probes, stats: Object.assign({ 'Load factor': (st.Items / m).toFixed(2) }, st), view: Object.assign({ m, slots: snap(), op: null, hl: null, seq: [], chain }, o) });
    const load = () => (st.Items / m).toFixed(2);
    push(-1, `Empty table with m = ${m} slots. Hash function: ${hashFns[input.hash].name}. ${ops.length} operations queued.`);

    ops.forEach(({ op, k }) => {
      const label = (op === 'insert' ? 'insert ' : op === 'search' ? 'search ' : 'delete ') + k, base = h1(k, m);
      push(op === 'insert' ? 0 : op === 'search' ? 3 : 4, `▶ ${label}: h(${k}) = ${base}`, { op: label, hl: base, seq: [base] });
      if (chain) {
        const b = T[base]; st.Probes++;
        push(op === 'insert' ? 0 : op === 'search' ? 3 : 4, `Look at bucket ${base}${b.length ? ' — it holds a chain of ' + b.length : ' — empty'}`, { op: label, hl: base, seq: [base] });
        let pos = -1;
        for (let i = 0; i < b.length; i++) { st.Probes++; push(op === 'insert' ? 1 : op === 'search' ? 3 : 4, `Compare ${k} with chain node ${b[i]}${b[i] === k ? ' → match!' : ''}`, { op: label, hl: base, node: i, seq: [base] }); if (b[i] === k) { pos = i; break; } }
        if (op === 'insert') {
          if (pos >= 0) push(1, `${k} is already in the table → nothing to do`, { op: label, hl: base });
          else { if (b.length) st.Collisions++; b.push(k); st.Items++; st['Longest probe run'] = Math.max(st['Longest probe run'], b.length); push(2, `Append ${k} to the chain of bucket ${base}${b.length > 1 ? ' (collision: chain length now ' + b.length + ')' : ''}`, { op: label, hl: base, node: b.length - 1 }); }
        } else if (op === 'search') push(3, pos >= 0 ? `✔ Found ${k} in bucket ${base}` : `✘ ${k} is not in the table (chain exhausted)`, { op: label, hl: base, node: pos >= 0 ? pos : null });
        else if (pos >= 0) { b.splice(pos, 1); st.Items--; push(4, `Unlink ${k} from the chain — no tombstones needed`, { op: label, hl: base }); }
        else push(4, `${k} was not present → nothing to delete`, { op: label, hl: base });
        return;
      }
      // open addressing
      let tomb = -1, found = -1, empty = -1; const seq = [];
      for (let i = 0; i < m; i++) {
        const idx = probe(k, i); seq.push(idx); st.Probes++; const s = T[idx];
        const ln = op === 'insert' ? 1 : op === 'search' ? 5 : 6;
        if (s === null) { push(ln, `Probe ${i}: slot ${idx} = ${seqDesc(k, i)} is EMPTY`, { op: label, hl: idx, seq: seq.slice() }); empty = idx; break; }
        if (s.tomb) { if (tomb < 0) tomb = idx; push(ln, `Probe ${i}: slot ${idx} holds a tombstone ☠ (deleted) — keep going, ${k} might be further along`, { op: label, hl: idx, seq: seq.slice() }); continue; }
        if (s.k === k) { found = idx; push(ln, `Probe ${i}: slot ${idx} contains ${k} → match`, { op: label, hl: idx, seq: seq.slice() }); break; }
        if (op === 'insert' && i === 0) st.Collisions++;
        push(ln + (op === 'insert' ? 2 : 0), `Probe ${i}: slot ${idx} = ${seqDesc(k, i)} holds ${s.k} ≠ ${k} → ${op === 'insert' ? 'COLLISION, ' : ''}next probe`, { op: label, hl: idx, seq: seq.slice() });
      }
      st['Longest probe run'] = Math.max(st['Longest probe run'], seq.length);
      if (op === 'insert') {
        if (found >= 0) push(3, `${k} is already stored → skip`, { op: label, hl: found, seq });
        else if (empty >= 0 || tomb >= 0) { const at = tomb >= 0 ? tomb : empty; T[at] = { k }; st.Items++; push(2, `Store ${k} in slot ${at}${tomb >= 0 ? ' (re-using a tombstone)' : ''} after ${seq.length} probe(s)`, { op: label, hl: at, seq }); }
        else push(2, `✘ Probe sequence visited ${seq.length} slots without finding a free one — insertion FAILED (${strategy === 'quad' ? 'quadratic probing may never reach some slots when the table is > half full' : 'table is full'})`, { op: label, seq });
      } else if (op === 'search') push(5, found >= 0 ? `✔ Found ${k} at slot ${found} after ${seq.length} probe(s)` : `✘ Hit an empty slot → ${k} is not in the table (${seq.length} probes)`, { op: label, hl: found >= 0 ? found : null, seq });
      else if (found >= 0) { T[found] = { tomb: true }; st.Items--; push(6, `Mark slot ${found} as a TOMBSTONE ☠ (not empty!) so later searches keep probing past it`, { op: label, hl: found, seq }); }
      else push(6, `${k} not found → nothing to delete`, { op: label, seq });
    });
    push(-1, `✔ Done. ${st.Probes} probes for ${ops.length} operations · ${st.Collisions} collisions · load factor ${load()}.`);
    frames[frames.length - 1].done = true;
    return frames;
  }

  const openCode = (fmt, desc) => [
    'insert(k):  for i = 0, 1, 2, …', `  idx = ${fmt}   // probe i`, '  if table[idx] is empty: place k here; stop', '  if table[idx] == k: duplicate; stop', '  else: collision → try the next i   (tombstones are reusable)',
    'search(k): follow the SAME probe sequence until k is found or an EMPTY slot appears', 'delete(k): find k, mark the slot DELETED (tombstone), never plain-empty'];
  const Qs = {
    chain: [
      { q: 'With chaining, load factor α = n/m can be…', o: ['at most 1', 'greater than 1', 'exactly 0.5'], a: 1, e: 'Chains just get longer; expected chain length is α. Search costs Θ(1 + α).' },
      { q: 'Why does chaining need no tombstones?', o: ['Deleting just unlinks a node from the list', 'It never deletes', 'It uses a second table'], a: 0, e: 'Removing a node does not affect where other keys live.' }
    ],
    linear: [
      { q: 'What is "primary clustering"?', o: ['Keys landing in identical hash slots', 'Long runs of occupied slots that grow faster as they grow', 'The table being full'], a: 1, e: 'A key hashing anywhere in a run extends it. Big runs attract more keys. Try "Clustering demo" and watch the probes.' },
      { q: 'Why can we not just empty a slot on delete?', o: ['It would break the probe sequence of keys stored after it', 'It is slower', 'It breaks load factor'], a: 0, e: 'A later search would stop at the empty slot and wrongly report "not found".' }
    ],
    quad: [
      { q: 'What does quadratic probing improve over linear probing?', o: ['No collisions at all', 'It avoids primary clustering', 'Faster hash computation'], a: 1, e: 'Different keys with the same start follow the same sequence (secondary clustering), but neighbours no longer pile up in one run.' },
      { q: 'A guarantee for h+i² probing:', o: ['It always finds a free slot', 'If m is prime and α < 0.5 a free slot is found', 'It never fails'], a: 1, e: 'Only about half the slots are reachable in general; the α < 0.5 rule is the safe zone.' }
    ],
    double: [
      { q: 'In double hashing, the step size comes from…', o: ['a second hash h₂(k)', 'a random number', 'the table size'], a: 0, e: 'Different keys get different step sizes, eliminating both primary and secondary clustering.' },
      { q: 'Why must h₂(k) never be 0 (and be coprime to m ideally)?', o: ['Else the probe would not move / would miss slots', 'It looks ugly', 'Hash must be odd'], a: 0, e: 'Step 0 would probe the same slot forever; a prime m guarantees the sequence visits every slot.' }
    ]
  };
  const algos = {
    chain: { name: 'Separate Chaining', blurb: 'Each bucket holds a linked list of keys.', run: i => runHash('chain', i),
      code: ['insert(k): i = h(k); scan chain table[i] for k', '  if present: do nothing', '  else: append k to the chain at table[i]', 'search(k): i = h(k); walk the chain of table[i]', 'delete(k): i = h(k); unlink k from the chain'],
      cx: { best: 'O(1)', avg: 'O(1 + α)', worst: 'O(n)', space: 'O(n + m)', stable: 'α can exceed 1', fns: { best: '1', avg: '1', worst: 'n' } },
      learn: ['<b>Idea.</b> Colliding keys simply share a bucket — each bucket is a list.', '<b>Cost.</b> Expected search time Θ(1+α) with α = n/m under uniform hashing. Keep α ≲ 1 by resizing.', '<b>Use it for…</b> general purpose hash maps (Java HashMap uses chains/trees), simple deletion.'], deep: ['Worst case all n keys land in one bucket: O(n). Java 8 turns long chains into red-black trees (O(log n)).', 'Simple uniform hashing assumption: each key equally likely to hash to any slot, independently.'], quiz: Qs.chain },
    linear: { name: 'Linear Probing', blurb: 'On collision try the next slot: h, h+1, h+2…', run: i => runHash('linear', i), code: openCode('(h(k) + i) mod m'),
      cx: { best: 'O(1)', avg: 'O(1/(1−α)²)', worst: 'O(n)', space: 'O(m)', stable: 'α < 1 required', fns: { best: '1', avg: '1', worst: 'n' } },
      learn: ['<b>Idea.</b> Store everything in the table itself. If slot h is taken, try h+1, h+2… (wrapping around).', '<b>Cache-friendly</b> but suffers <b>primary clustering</b>: long runs of occupied slots make every insert slower.', '<b>Deletion</b> needs tombstones so probe chains are not broken.'], deep: ['Expected probes (Knuth): unsuccessful search ≈ ½(1 + 1/(1−α)²), successful ≈ ½(1 + 1/(1−α)). At α=0.9: ~50 probes for a miss!', 'Robin Hood hashing and backward-shift deletion reduce variance and avoid tombstones.'], quiz: Qs.linear },
    quad: { name: 'Quadratic Probing', blurb: 'Jump 1, 4, 9, 16… slots away from the home slot.', run: i => runHash('quad', i), code: openCode('(h(k) + i²) mod m'),
      cx: { best: 'O(1)', avg: 'O(1/(1−α))', worst: 'O(n)', space: 'O(m)', stable: 'α < 0.5 safe', fns: { best: '1', avg: '1', worst: 'n' } },
      learn: ['<b>Idea.</b> Probe h, h+1, h+4, h+9… so colliding keys spread out instead of forming long runs.', '<b>Catch.</b> Keys with the same h still follow the same sequence ("secondary clustering"), and some slots may be unreachable.'], deep: ['With prime m and α ≤ ½ the first ⌈m/2⌉ probes are distinct, so an empty slot is always found.', 'With triangular numbers (i(i+1)/2) and m a power of two, the sequence visits every slot.'], quiz: Qs.quad },
    double: { name: 'Double Hashing', blurb: 'Step size comes from a second hash: h₁ + i·h₂.', run: i => runHash('double', i), code: openCode('(h₁(k) + i·h₂(k)) mod m'),
      cx: { best: 'O(1)', avg: 'O(1/(1−α))', worst: 'O(n)', space: 'O(m)', stable: 'Best clustering behaviour', fns: { best: '1', avg: '1', worst: 'n' } },
      learn: ['<b>Idea.</b> Use a second hash h₂(k) = 1 + (k mod (m−1)) as the step. Different keys → different jump sizes.', '<b>Result.</b> Nearly ideal "uniform hashing": no primary or secondary clustering.'], deep: ['Make m prime so every h₂ ∈ [1, m−1] is coprime to m and the probe sequence is a permutation of all slots.', 'Cost: computing two hashes and worse cache locality than linear probing.'], quiz: Qs.double }
  };

  const presets = {
    random: m => Array.from({ length: Math.max(4, Math.floor(m * 0.7)) }, () => L.rand(1, 99)).join(' '),
    storm: m => Array.from({ length: Math.max(4, Math.floor(m * 0.7)) }, (_, i) => m * (i + 1)).join(' ') + ` ${m * 2 + 1} ?${m * 3}`,
    cluster: m => Array.from({ length: Math.max(4, Math.floor(m * 0.6)) }, (_, i) => m + i).join(' ') + ` ${m * 6}`,
    mixed: m => `${m + 3} ${2 * m + 3} ${3 * m + 3} 5 ?${2 * m + 3} -${m + 3} ?${3 * m + 3} ${4 * m + 3} ?${m + 3}`
  };

  function mountInput(box, input, api) {
    const ta = L.h('textarea', { class: 'txt', rows: 3, spellcheck: 'false' }), selM = L.h('select'), selH = L.h('select');
    [5, 7, 8, 10, 11, 13].forEach(v => selM.append(L.h('option', { value: v }, v)));
    Object.entries(hashFns).forEach(([k, v]) => selH.append(L.h('option', { value: k }, v.name)));
    const sync = () => { ta.value = input.text; selM.value = input.m; selH.value = input.hash; };
    ta.addEventListener('change', () => { input.text = ta.value; api.changed(); });
    selM.addEventListener('change', () => { input.m = +selM.value; api.changed(); });
    selH.addEventListener('change', () => { input.hash = selH.value; api.changed(); });
    const pre = (t, k) => L.btn(t, () => { input.text = presets[k](input.m); sync(); api.changed(); }, 'sm');
    box.append(
      L.h('div', { class: 'two' }, L.field('Table size m', selM), L.field('Hash function', selH)),
      L.field('Operations', ta, L.h('small', { class: 'hint' }, 'Number = insert · ?n = search · -n = delete. Example: 12 25 ?25 -12')),
      L.field('Try these', L.h('div', { class: 'btnrow' }, pre('Random', 'random'), pre('Collision storm', 'storm'), pre('Clustering demo', 'cluster'), pre('Insert/search/delete', 'mixed')))
    );
    sync();
    return { refresh: sync };
  }

  function mountStage(box) {
    const legend = L.h('div', { class: 'legend' }, [['hs-act', 'slot being probed'], ['hs-full', 'occupied'], ['hs-tomb', 'tombstone ☠']].map(([c, t]) => L.h('span', null, L.h('i', { class: 'sw ' + c }), t)));
    const opEl = L.h('div', { class: 'hsop' }), grid = L.h('div', { class: 'hgrid' });
    box.append(legend, opEl, grid);
    let curSig = '', slots = [];
    return {
      draw(f) {
        const v = f.view;
        opEl.innerHTML = ''; if (v.op) { opEl.append(L.h('b', null, v.op)); if (v.seq && v.seq.length) opEl.append(L.h('span', null, '   probe path: ' + v.seq.join(' → ')));  }
        const sig = v.m + (v.chain ? 'c' : 'o');
        if (sig !== curSig) { curSig = sig; slots = []; grid.innerHTML = ''; for (let i = 0; i < v.m; i++) { const body = L.h('div', { class: 'body' }), el = L.h('div', { class: 'hslot' }, L.h('i', null, i), body); el._b = body; el._c = ''; el._d = ''; slots.push(el); grid.append(el); } }
        v.slots.forEach((s, i) => {
          const act = v.hl === i, seq = v.seq.includes(i), el = slots[i], data = JSON.stringify(s), cs = data + '|' + (act ? v.node : '');
          if (el._c !== cs) {
            const changedData = el._d !== data; el._c = cs; el._d = data; el._b.innerHTML = '';
            let body;
            if (v.chain) body = L.h('div', { class: 'chainrow' }, s.map((k, n) => L.h('span', { class: 'node-k' + (act && v.node === n ? ' hit' : '') }, k)), s.length ? null : L.h('span', { class: 'nil' }, '\u2205'));
            else body = s === null ? L.h('span', { class: 'nil' }, 'empty') : s.tomb ? L.h('span', { class: 'node-k tomb' }, '\u2620 deleted') : L.h('span', { class: 'node-k' + (act ? ' hit' : '') }, s.k);
            el._b.append(body);
            if (changedData) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
          }
          el.classList.toggle('act', act); el.classList.toggle('seq', seq && !act);
        });
      }
    };
  }

  L.domains.hashing = {
    key: 'hashing', title: 'Hashing', icon: '#→▢', tagline: 'Chaining vs linear, quadratic & double hashing — see collisions, clustering and tombstones happen.',
    algos, defaultInput: () => ({ m: 11, hash: 'div', text: '22 33 44 55 66 12 23 ?55 -33 ?66' }),
    mountInput, mountStage,
    scale: n => { const m = [5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67].find(p => p >= Math.ceil(n * 1.4)) || 67; return { m, hash: 'div', text: Array.from({ length: n }, (_, i) => (i % 3 === 0 ? m * (i + 1) : L.rand(1, 500))).join(' ') }; },
    scaleSizes: () => [4, 6, 8, 10, 12, 14, 16], raceDefault: ['linear', 'double'], opLabel: 'slot / node probes'
  };
})(Lab);
