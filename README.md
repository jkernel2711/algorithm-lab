<div align="center">

# Algorithm Lab

**Step through sorting, graphs, dynamic programming and hashing, or race two of them.**

![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)

<img src="docs/screenshot.jpg" width="860" alt="Algorithm Lab">

</div>

Reading an algorithm is not the same as seeing it think. Change the input, press play, and step backward and forward through every comparison. For undergraduate and postgraduate students.

## Labs
| Lab | Algorithms | Editable input |
|---|---|---|
| Sorting | bubble, selection, insertion, merge, quick, heap | type the array, size slider, presets (sorted / reversed / nearly sorted / few unique) |
| Graphs | BFS, DFS, Dijkstra, Bellman-Ford, Prim, Kruskal | drag nodes, add/delete nodes & edges, edit weights, edge-list text, presets (incl. "Dijkstra trap") |
| Dynamic Programming | Fibonacci, LCS, edit distance, 0/1 knapsack, coin change x {naive, memoized, tabulated} | strings, items, coins, n |
| Hashing | chaining, linear / quadratic / double probing | table size, hash function, insert/search/delete script (`12 ?12 -12`) |

Every lab: play/pause, step back/forward, scrub, speed, live pseudocode highlighting, step log, Learn tab (UG essentials / PG deep-dive + growth chart), Quiz tab, and **Predict mode** (guess the next step).

## Race mode
Two algorithms on one shared input and one clock measured in **operations**. Live counts, rewindable, winner banner, and a **scaling curve** (ops vs input size).
Same-problem races only for DP (e.g. Fibonacci naive vs memo).

## Keys
Space play/pause - Left/Right step - Home/End - [ ] speed - P predict mode.

## Quick start
```bash
git clone https://github.com/jkernel2711/algorithm-lab.git
cd algorithm-lab
open index.html
```
On Windows or Linux, open `index.html` in any browser.

On a Mac you can double-click **`OPEN.command`** instead. No installs and no dependencies.

## Layout
- `js/core.js` Player (precomputed frames => free rewind), charts, quiz widget
- `js/<domain>.js` each domain exports `algos` (run -> frames), `mountInput`, `mountStage`
- `js/app.js` router, lab view, race view
- Adding an algorithm = write `run(input) -> frames[]` (`{line, msg, ops, stats, view}`) and add it to the domain's `algos`.

## Look and motion
- Formal light theme by default (dark available), single accent colour, no decorative emoji.
- Sorting bars slide to new positions (identity re-derived by value matching), graph nodes/edges cross-fade between states, DP cells pop when filled, hash slots pop on insert. Animation length follows the speed setting (`--dur`), and `prefers-reduced-motion` is respected.
