/* Sorting domain */
(function (L) {
  // Recorder: every comparison / write is counted and snapshotted as a frame.
  function record(input, fn) {
    const a = input.arr.slice(), n = a.length, st = { cmp: 0, wr: 0 }, frames = [], sorted = new Set();
    const C = {
      a, st, sorted,
      push(line, msg, v = {}) {
        frames.push({ line, msg, ops: st.cmp + st.wr, stats: { Comparisons: st.cmp, Writes: st.wr }, view: Object.assign({ a: a.slice(), sorted: [...sorted] }, v) });
      }
    };
    C.push(-1, `Start: ${n} elements. Every comparison and every write to the array will be counted.`);
    fn(C, n);
    for (let i = 0; i < n; i++) sorted.add(i);
    C.push(-1, `✔ Sorted using ${st.cmp} comparisons and ${st.wr} array writes.`, {});
    frames[frames.length - 1].done = true;
    return frames;
  }

  const bubble = (C, n) => {
    const a = C.a;
    for (let i = n - 1; i > 0; i--) {
      let sw = false;
      C.push(0, `Pass for i=${i}: bubble the largest of a[0..${i}] to position ${i}`, { range: [0, i] });
      for (let j = 0; j < i; j++) {
        C.st.cmp++;
        C.push(3, `Compare a[${j}]=${a[j]} with a[${j + 1}]=${a[j + 1]}`, { cmp: [j, j + 1], range: [0, i] });
        if (a[j] > a[j + 1]) {
          [a[j], a[j + 1]] = [a[j + 1], a[j]]; C.st.wr += 2; sw = true;
          C.push(4, `${a[j + 1]} > ${a[j]}, out of order → swap them`, { swap: [j, j + 1], range: [0, i] });
        }
      }
      C.sorted.add(i);
      C.push(5, `a[${i}] = ${a[i]} is now in its final position`, {});
      if (!sw) { for (let k = 0; k < i; k++) C.sorted.add(k); C.push(6, 'A full pass made ZERO swaps → the array is already sorted. Stop early (best case O(n)).', {}); break; }
    }
  };

  const selection = (C, n) => {
    const a = C.a;
    for (let i = 0; i < n - 1; i++) {
      let m = i;
      C.push(1, `Round ${i + 1}: assume a[${i}]=${a[i]} is the minimum of the unsorted part`, { range: [i, n - 1], pivot: m });
      for (let j = i + 1; j < n; j++) {
        C.st.cmp++;
        C.push(3, `Is a[${j}]=${a[j]} < current min a[${m}]=${a[m]}?`, { cmp: [j], pivot: m, range: [i, n - 1], marks: [{ i: j, t: 'j' }] });
        if (a[j] < a[m]) { m = j; C.push(3, `Yes → new minimum is ${a[m]} at index ${m}`, { pivot: m, range: [i, n - 1] }); }
      }
      if (m !== i) { [a[i], a[m]] = [a[m], a[i]]; C.st.wr += 2; C.push(4, `Swap the minimum into place: a[${i}] ↔ a[${m}]`, { swap: [i, m] }); }
      else C.push(4, `a[${i}] already is the minimum – no swap needed`, {});
      C.sorted.add(i);
      C.push(5, `a[${i}] = ${a[i]} is final`, {});
    }
  };

  const insertion = (C, n) => {
    const a = C.a;
    C.sorted.add(0);
    C.push(0, 'A one-element prefix is trivially sorted. Insert the rest one by one.', {});
    for (let i = 1; i < n; i++) {
      const key = a[i]; let j = i - 1;
      C.push(1, `Take key = a[${i}] = ${key} out of the array`, { aux: [{ label: 'key', items: [key], at: 0 }], pivot: i });
      while (j >= 0) {
        C.st.cmp++;
        C.push(2, `Is a[${j}]=${a[j]} > key ${key}?`, { cmp: [j], aux: [{ label: 'key', items: [key], at: 0 }] });
        if (a[j] > key) {
          a[j + 1] = a[j]; C.st.wr++;
          C.push(3, `Yes → shift ${a[j]} one slot right`, { write: [j + 1], aux: [{ label: 'key', items: [key], at: 0 }] });
          j--;
        } else break;
      }
      if (j + 1 !== i) { a[j + 1] = key; C.st.wr++; }
      for (let k = 0; k <= i; k++) C.sorted.add(k);
      C.push(4, `Drop key ${key} into a[${j + 1}] — the prefix a[0..${i}] is sorted`, { write: j + 1 !== i ? [j + 1] : [] });
    }
  };

  const merge = (C, n) => {
    const a = C.a;
    (function rec(lo, hi) {
      if (lo >= hi) return;
      const mid = (lo + hi) >> 1;
      C.push(2, `Split a[${lo}..${hi}] into a[${lo}..${mid}] and a[${mid + 1}..${hi}]`, { range: [lo, hi], marks: [{ i: mid, t: 'mid' }] });
      rec(lo, mid); rec(mid + 1, hi);
      const Lr = a.slice(lo, mid + 1), Rr = a.slice(mid + 1, hi + 1);
      let i = 0, j = 0, k = lo;
      const ax = () => [{ label: 'left run', items: Lr, at: i }, { label: 'right run', items: Rr, at: j }];
      const R = [lo, hi];
      C.push(4, `Merge the sorted runs [${Lr}] and [${Rr}]`, { range: R, aux: ax() });
      while (i < Lr.length && j < Rr.length) {
        C.st.cmp++;
        C.push(4, `Compare the heads: ${Lr[i]} (left) vs ${Rr[j]} (right)`, { range: R, aux: ax() });
        const takeL = Lr[i] <= Rr[j];
        a[k] = takeL ? Lr[i++] : Rr[j++]; C.st.wr++;
        C.push(5, `Smaller is ${a[k]} → write it to a[${k}]`, { range: R, write: [k], aux: ax() }); k++;
      }
      while (i < Lr.length) { a[k] = Lr[i++]; C.st.wr++; C.push(5, `Right run is empty → copy leftover ${a[k]} to a[${k}]`, { range: R, write: [k], aux: ax() }); k++; }
      while (j < Rr.length) { a[k] = Rr[j++]; C.st.wr++; C.push(5, `Left run is empty → copy leftover ${a[k]} to a[${k}]`, { range: R, write: [k], aux: ax() }); k++; }
    })(0, n - 1);
  };

  const quick = (C, n) => {
    const a = C.a;
    const mk = (i, j) => { const m = []; if (j != null) m.push({ i: j, t: 'j' }); if (i >= 0) m.push({ i, t: 'i' }); return m; };
    (function rec(lo, hi) {
      if (lo > hi) return;
      if (lo === hi) { C.sorted.add(lo); C.push(1, `Single element a[${lo}]=${a[lo]} is already in place`, {}); return; }
      const p = a[hi]; let i = lo - 1;
      C.push(4, `Sort a[${lo}..${hi}]. Pivot = last element = ${p}`, { range: [lo, hi], pivot: hi });
      for (let j = lo; j < hi; j++) {
        C.st.cmp++;
        C.push(6, `Is a[${j}]=${a[j]} < pivot ${p}?`, { range: [lo, hi], pivot: hi, cmp: [j], marks: mk(i, j) });
        if (a[j] < p) {
          i++;
          if (i !== j) { [a[i], a[j]] = [a[j], a[i]]; C.st.wr += 2; C.push(6, `Yes → grow the "< pivot" zone: swap a[${i}] ↔ a[${j}]`, { range: [lo, hi], pivot: hi, swap: [i, j], marks: mk(i, j) }); }
          else C.push(6, 'Yes → it already sits at the edge of the "< pivot" zone', { range: [lo, hi], pivot: hi, marks: mk(i, j) });
        }
      }
      if (i + 1 !== hi) { [a[i + 1], a[hi]] = [a[hi], a[i + 1]]; C.st.wr += 2; }
      C.sorted.add(i + 1);
      C.push(7, `Place the pivot ${p} at index ${i + 1}: everything left is smaller, right is bigger → pivot is FINAL`, { range: [lo, hi], swap: i + 1 !== hi ? [i + 1, hi] : [] });
      rec(lo, i); rec(i + 2, hi);
    })(0, n - 1);
  };

  const heap = (C, n) => {
    const a = C.a;
    function sift(i, size) {
      for (;;) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        C.push(1, `siftDown(${i}): children are ${l < size ? 'a[' + l + ']=' + a[l] : '–'} and ${r < size ? 'a[' + r + ']=' + a[r] : '–'}`, { range: [0, size - 1], pivot: i });
        if (l < size) { C.st.cmp++; C.push(1, `Compare child a[${l}]=${a[l]} with a[${m}]=${a[m]}`, { cmp: [l, m], range: [0, size - 1], pivot: i }); if (a[l] > a[m]) m = l; }
        if (r < size) { C.st.cmp++; C.push(1, `Compare child a[${r}]=${a[r]} with a[${m}]=${a[m]}`, { cmp: [r, m], range: [0, size - 1], pivot: i }); if (a[r] > a[m]) m = r; }
        if (m === i) { C.push(2, `Heap property holds at ${i}`, { range: [0, size - 1] }); return; }
        [a[i], a[m]] = [a[m], a[i]]; C.st.wr += 2;
        C.push(2, `Child is bigger → swap a[${i}] ↔ a[${m}] and keep sifting down`, { swap: [i, m], range: [0, size - 1] });
        i = m;
      }
    }
    C.push(0, 'Phase 1: turn the array into a MAX-HEAP (parent ≥ children), bottom-up', { range: [0, n - 1] });
    for (let i = (n >> 1) - 1; i >= 0; i--) sift(i, n);
    C.push(3, 'Phase 2: repeatedly move the max (root) to the end and shrink the heap', { range: [0, n - 1] });
    for (let end = n - 1; end > 0; end--) {
      [a[0], a[end]] = [a[end], a[0]]; C.st.wr += 2; C.sorted.add(end);
      C.push(4, `Swap root (max) with a[${end}] → ${a[end]} is final`, { swap: [0, end], range: [0, end] });
      sift(0, end);
    }
  };

  const Q = {
    bubble: [
      { q: 'After the first full pass of bubble sort on [5,1,4,2,8], where is the 8?', o: ['Still at the end', 'At index 0', 'In the middle'], a: 0, e: 'The max already sat at the end; pass 1 makes the largest element reach the last index — here it was already there.' },
      { q: 'What input makes optimized bubble sort run in O(n)?', o: ['A reversed array', 'An already sorted array', 'All elements distinct'], a: 1, e: 'With zero swaps in the first pass the early-exit flag stops the algorithm after n−1 comparisons.' }
    ],
    selection: [
      { q: 'How many swaps does selection sort do at most on n elements?', o: ['n − 1', 'n²', 'n log n'], a: 0, e: 'One swap per round, n−1 rounds. That is why it is used when writes are expensive.' },
      { q: 'Is selection sort stable?', o: ['Yes, always', 'No, the long-distance swap can reorder equal keys', 'Only on sorted input'], a: 1, e: 'Swapping a[i] with a far-away minimum can jump an element past an equal one.' }
    ],
    insertion: [
      { q: 'On a nearly sorted array, insertion sort is…', o: ['Slow, O(n²)', 'Close to linear', 'Impossible'], a: 1, e: 'Cost ≈ n + (number of inversions). Few inversions → almost linear. It is why Timsort uses it on small runs.' },
      { q: 'What does insertion sort do with the "key"?', o: ['Swaps it repeatedly', 'Shifts bigger elements right, then drops it in the gap', 'Binary searches the whole array'], a: 1, e: 'Shifting costs one write each instead of a 3-step swap.' }
    ],
    merge: [
      { q: 'Why is merge sort O(n log n) even in the worst case?', o: ['log n levels of splitting, each level merges n elements in O(n)', 'It uses a heap', 'Because it is randomized'], a: 0, e: 'Recurrence T(n)=2T(n/2)+Θ(n) ⇒ Θ(n log n) by the Master theorem (case 2).' },
      { q: 'What price do we pay for that guarantee?', o: ['Unstable results', 'O(n) extra memory', 'Quadratic comparisons'], a: 1, e: 'The temporary copies of the runs need O(n) additional space.' }
    ],
    quick: [
      { q: 'Which input is the worst case for "pivot = last element"?', o: ['Random data', 'Already sorted data', 'Alternating small/large values'], a: 1, e: 'Sorted input makes every partition 0 vs n−1, so n levels of O(n) work ⇒ O(n²). Random pivots or median-of-3 avoid it.' },
      { q: 'After partition, the pivot is…', o: ['Always the median', 'In its final sorted position', 'At index 0'], a: 1, e: 'Everything left is smaller, everything right is larger, so the pivot never moves again.' }
    ],
    heap: [
      { q: 'What does phase 1 (build-heap) cost?', o: ['O(n log n)', 'O(n)', 'O(n²)'], a: 1, e: 'Most nodes are near the leaves and sift very little. The sum Σ h·n/2^h converges ⇒ O(n).' },
      { q: 'Why is heapsort rarely the fastest in practice?', o: ['It uses O(n) space', 'Poor cache locality: it jumps between parents and children', 'It is O(n²)'], a: 1, e: 'Heap accesses are far apart in memory; quicksort/merge scan sequentially and are cache friendly.' }
    ]
  };

  const algos = {
    bubble: {
      name: 'Bubble Sort', blurb: 'Swap neighbours until the biggest "bubbles" to the end.', run: i => record(i, bubble),
      code: ['for i = n-1 down to 1:', '  swapped = false', '  for j = 0 to i-1:', '    if a[j] > a[j+1]:', '      swap(a[j], a[j+1]); swapped = true', '  // a[i] is now in its final place', '  if not swapped: break'],
      cx: { best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: 'Stable', fns: { best: 'n', avg: 'n2', worst: 'n2' } },
      learn: ['<b>Idea.</b> Look at neighbours; if they are in the wrong order swap them. After one pass the largest element has "bubbled" to the end, so the unsorted zone shrinks by one.', '<b>Loop invariant.</b> After pass k, the last k elements are the k largest, in sorted order.', '<b>Use it for…</b> teaching. In practice insertion sort beats it nearly always.'],
      deep: ['<b>Inversions.</b> Each swap removes exactly one inversion, so #swaps = inv(a) — Θ(n²) expected on random data (n(n−1)/4).', '<b>Cocktail shaker</b> sort alternates direction to fix "turtles" (small elements near the end) that move only one step per pass.'],
      quiz: Q.bubble
    },
    selection: {
      name: 'Selection Sort', blurb: 'Find the minimum, put it first, repeat.', run: i => record(i, selection),
      code: ['for i = 0 to n-2:', '  min = i', '  for j = i+1 to n-1:', '    if a[j] < a[min]: min = j', '  swap(a[i], a[min])', '  // a[i] is final'],
      cx: { best: 'O(n²)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: 'Not stable', fns: { best: 'n2', avg: 'n2', worst: 'n2' } },
      learn: ['<b>Idea.</b> Scan the unsorted part, find the smallest element, swap it to the front. The sorted zone grows from the left.', '<b>Key property.</b> Always exactly n(n−1)/2 comparisons, but at most n−1 swaps — useful when writes are costly (e.g. flash memory).'],
      deep: ['Its running time is data-independent, so it is a bad fit for adaptive workloads, but a good "minimum number of writes" baseline.', '<b>Making it stable</b> is possible by inserting instead of swapping, but that costs extra shifts (≈ insertion sort).'],
      quiz: Q.selection
    },
    insertion: {
      name: 'Insertion Sort', blurb: 'Grow a sorted prefix by inserting each new element into place.', run: i => record(i, insertion),
      code: ['for i = 1 to n-1:', '  key = a[i]; j = i-1', '  while j >= 0 and a[j] > key:', '    a[j+1] = a[j]; j = j-1   // shift right', '  a[j+1] = key             // drop into the gap'],
      cx: { best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: 'Stable', fns: { best: 'n', avg: 'n2', worst: 'n2' } },
      learn: ['<b>Idea.</b> Like sorting playing cards in your hand: take the next card and slide it left past bigger cards.', '<b>Adaptive.</b> Cost = n + #inversions. Try the "Nearly sorted" preset, then race it against Merge sort!', '<b>Use it for…</b> small or almost-sorted arrays. Real-world sorts (Timsort, introsort) switch to it for tiny subarrays.'],
      deep: ['<b>Online</b> algorithm: it can sort a stream as it arrives. With binary search for the position, comparisons fall to O(n log n) but shifts remain Θ(n²).', '<b>Shell sort</b> generalises it with gap sequences to reduce long-distance inversions fast.'],
      quiz: Q.insertion
    },
    merge: {
      name: 'Merge Sort', blurb: 'Divide in half, sort each half, merge the two sorted halves.', run: i => record(i, merge),
      code: ['mergeSort(a, lo, hi):', '  if lo >= hi: return', '  mid = (lo + hi) / 2', '  mergeSort(a, lo, mid); mergeSort(a, mid+1, hi)', '  // merge: compare the heads of the two runs', '  write the smaller head into a[k]; advance that run'],
      cx: { best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)', stable: 'Stable', fns: { best: 'nlogn', avg: 'nlogn', worst: 'nlogn' } },
      learn: ['<b>Idea.</b> Divide & conquer. A one-element array is sorted. Merging two sorted lists is easy: repeatedly take the smaller head.', '<b>The recurrence.</b> T(n) = 2·T(n/2) + n  ⇒  n log n. Predictable: no bad inputs.', '<b>Use it for…</b> linked lists, external (disk) sorting, and whenever stability is required.'],
      deep: ['<b>Master theorem:</b> a=2, b=2, f(n)=Θ(n)=Θ(n^{log_b a}) ⇒ T(n)=Θ(n log n).', 'Comparison-based lower bound is Ω(n log n) (decision tree with n! leaves ⇒ height ≥ log₂ n!), so merge sort is asymptotically optimal.', 'Bottom-up merge sort avoids recursion; TimSort exploits existing runs for O(n) on sorted data.'],
      quiz: Q.merge
    },
    quick: {
      name: 'Quick Sort', blurb: 'Partition around a pivot; the pivot lands in its final spot.', run: i => record(i, quick),
      code: ['quickSort(a, lo, hi):', '  if lo >= hi: return', '  // partition (Lomuto): pivot = a[hi]', '  i = lo - 1', '  pivot = a[hi]', '  for j = lo to hi-1:', '    if a[j] < pivot: i++; swap(a[i], a[j])', '  swap(a[i+1], a[hi])   // pivot is final', '  quickSort(a, lo, i); quickSort(a, i+2, hi)'],
      cx: { best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n²)', space: 'O(log n)', stable: 'Not stable', fns: { best: 'nlogn', avg: 'nlogn', worst: 'n2' } },
      learn: ['<b>Idea.</b> Pick a pivot. Rearrange so smaller elements are left, larger right. The pivot is now final; recurse on both sides.', '<b>Watch out.</b> Pivot = last element is terrible on sorted input (try Sorted preset and race vs Merge sort).', '<b>Use it for…</b> general in-memory sorting: tiny constants and cache friendly. Real libraries use random / median-of-3 pivots.'],
      deep: ['Expected comparisons with a random pivot: ≈ 2n ln n ≈ 1.39 n log₂ n.', '<b>Randomisation</b> makes the bad case a probability ≈ 1/n! event rather than a bad input. <b>Introsort</b> falls back to heapsort when depth exceeds 2·log n.', 'Hoare partition does ~3× fewer swaps than Lomuto but is trickier to get right.'],
      quiz: Q.quick
    },
    heap: {
      name: 'Heap Sort', blurb: 'Build a max-heap, then repeatedly pull out the maximum.', run: i => record(i, heap),
      code: ['build max-heap: for i = n/2-1 down to 0: siftDown(i)', 'siftDown(i): find the larger child of i', '  if child > a[i]: swap and continue down', 'for end = n-1 down to 1:', '  swap(a[0], a[end])   // max goes to its final place', '  siftDown(0) on a[0..end-1]'],
      cx: { best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(1)', stable: 'Not stable', fns: { best: 'nlogn', avg: 'nlogn', worst: 'nlogn' } },
      learn: ['<b>Idea.</b> A binary heap stored in an array: children of i are 2i+1 and 2i+2. In a MAX-heap the root is the biggest. Swap it to the end, shrink the heap, repair the root with siftDown.', '<b>Why bother?</b> In-place AND O(n log n) worst case — the only classic sort with both.'],
      deep: ['Build-heap is Θ(n) (Floyd). Extraction phase is n·log n. Bottom-up heapsort variants save ≈ n log n comparisons.', 'Not adaptive and cache-unfriendly: usually 2–3× slower than quicksort in practice.'],
      quiz: Q.heap
    }
  };

  /* ---------- input generators ---------- */
  const gen = {
    random: n => Array.from({ length: n }, () => L.rand(3, 99)),
    sorted: n => Array.from({ length: n }, () => L.rand(3, 99)).sort((a, b) => a - b),
    reversed: n => Array.from({ length: n }, () => L.rand(3, 99)).sort((a, b) => b - a),
    nearly: n => { const a = gen.sorted(n); for (let k = 0; k < Math.max(1, n >> 3); k++) { const i = L.rand(0, n - 1), j = Math.min(n - 1, i + L.rand(1, 2)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    few: n => Array.from({ length: n }, () => [20, 50, 80][L.rand(0, 2)])
  };

  function mountInput(box, input, api) {
    const ta = L.h('input', { type: 'text', class: 'txt', spellcheck: 'false' });
    const sz = L.h('input', { type: 'range', min: 4, max: api.mode === 'race' ? 60 : 24, value: input.arr.length });
    const out = L.h('output', null, input.arr.length);
    const sync = () => { ta.value = input.arr.join(', '); sz.value = Math.min(input.arr.length, +sz.max); out.textContent = input.arr.length; };
    ta.addEventListener('change', () => {
      const v = ta.value.split(/[\s,;]+/).map(Number).filter(x => Number.isFinite(x) && x >= 0).map(Math.round).slice(0, 60);
      if (v.length >= 2) input.arr = v;
      sync(); api.changed();
    });
    sz.addEventListener('input', () => { input.arr = gen.random(+sz.value); sync(); api.changed(); });
    const preset = (name, kind) => L.btn(name, () => { input.arr = gen[kind](input.arr.length); sync(); api.changed(); }, 'sm');
    box.append(
      L.field('Array — type your own numbers', ta, L.h('small', { class: 'hint' }, 'Edit and press Enter. Up to 60 values.')),
      L.field('Size ', sz, out),
      L.field('Presets (they change which algorithm wins!)', L.h('div', { class: 'btnrow' }, preset('Random', 'random'), preset('Sorted', 'sorted'), preset('Reversed', 'reversed'), preset('Nearly sorted', 'nearly'), preset('Few unique', 'few')))
    );
    sync();
    return { refresh: sync };
  }

  // Bars are persistent elements that slide to new positions (identity is re-derived by matching values),
  // so swaps, shifts and merges animate instead of just redrawing.
  function mountStage(box) {
    const legend = L.h('div', { class: 'legend' },
      [['cmp', 'comparing'], ['swap', 'swapped'], ['wr', 'written'], ['piv', 'pivot / min / key'], ['done', 'sorted / final']].map(([c, t]) => L.h('span', null, L.h('i', { class: 'sw ' + c }), t)));
    const bars = L.h('div', { class: 'bars' }), marks = L.h('div', { class: 'marks' }), aux = L.h('div', { class: 'auxbox' });
    box.append(legend, bars, marks, aux);
    let els = [], elVal = [], posEl = [];
    return {
      draw(f) {
        const v = f.view, n = v.a.length, max = Math.max(...v.a, 1);
        if (posEl.length !== n) {
          bars.innerHTML = ''; els = []; elVal = []; posEl = [];
          for (let i = 0; i < n; i++) { const e = L.h('div', { class: 'bar' }, L.h('span')); e.style.transition = 'none'; bars.append(e); els.push(e); elVal.push(v.a[i]); posEl.push(i); }
          bars.offsetWidth; els.forEach(e => (e.style.transition = ''));
        }
        // match new positions to existing bar elements
        const used = new Set(), np = new Array(n).fill(-1);
        for (let p = 0; p < n; p++) if (elVal[posEl[p]] === v.a[p]) { np[p] = posEl[p]; used.add(posEl[p]); }
        for (let p = 0; p < n; p++) if (np[p] < 0) {
          let best = -1, bd = 1e9;
          posEl.forEach((id, q) => { if (!used.has(id) && elVal[id] === v.a[p] && Math.abs(q - p) < bd) { bd = Math.abs(q - p); best = id; } });
          if (best >= 0) { np[p] = best; used.add(best); }
        }
        for (let p = 0; p < n; p++) if (np[p] < 0) { const id = posEl.find(x => !used.has(x)); np[p] = id; used.add(id); }
        posEl = np;
        const sorted = new Set(v.sorted), cmp = new Set(v.cmp || []), swp = new Set(v.swap || []), wr = new Set(v.write || []);
        const gap = n > 30 ? 2 : 3;
        for (let p = 0; p < n; p++) {
          const id = np[p], e = els[id]; elVal[id] = v.a[p];
          let c = 'bar';
          if (swp.has(p)) c += ' swap'; else if (wr.has(p)) c += ' wr'; else if (cmp.has(p)) c += ' cmp'; else if (v.pivot === p) c += ' piv'; else if (sorted.has(p)) c += ' done';
          if (v.range && (p < v.range[0] || p > v.range[1]) && !sorted.has(p)) c += ' dim';
          e.className = c;
          e.style.left = (p * 100 / n) + '%'; e.style.width = `calc(${100 / n}% - ${gap}px)`; e.style.marginLeft = gap / 2 + 'px';
          e.style.height = Math.max(4, v.a[p] / max * 100) + '%';
          e.firstChild.textContent = n <= 30 ? v.a[p] : '';
        }
        marks.style.gridTemplateColumns = `repeat(${n},1fr)`; marks.innerHTML = '';
        for (let p = 0; p < n; p++) {
          const mk = (v.marks || []).filter(m => m.i === p).map(m => m.t).join(' ');
          marks.append(L.h('div', { class: 'mk' }, mk || (n <= 30 ? p : '')));
        }
        aux.innerHTML = '';
        (v.aux || []).forEach(r => aux.append(L.h('div', { class: 'auxrow' }, L.h('em', null, r.label),
          r.items.map((x, i) => L.h('b', { class: 'chip2' + (i < r.at ? ' used' : i === r.at ? ' head' : '') }, x)))));
      }
    };
  }

  L.domains.sorting = {
    key: 'sorting', title: 'Sorting', icon: '▮▯▮', tagline: 'Bubble, selection, insertion, merge, quick & heap sort — watch every comparison and write.',
    algos, defaultInput: () => ({ arr: gen.random(12) }), mountInput, mountStage,
    scale: n => ({ arr: gen.random(n) }), scaleSizes: () => [5, 10, 15, 20, 25, 30, 40, 50, 60],
    raceDefault: ['bubble', 'merge'], opLabel: 'comparisons + writes'
  };
})(Lab);
