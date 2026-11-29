# Beginner guide: many roads or one?

For Panhapiseth Lim and Victor Akinmade (UTPB). Each idea starts with a kid picture, then the real version, then the math in plain words. A number marked "(source: ...)" is a result, and that file backs it.

## 1. The whole project in five sentences

1. A 2024 paper by Halder, Matus and Fettweis says a quantum network turns away fewer requests for entangled pairs if each request may split its pairs over several routes at once.
2. In Part A we rebuilt the paper's model in Python, wrote down 27 details it leaves out, and compared a best-possible planner (an ILP) with the paper's quick planner (a heuristic), each allowed one route or several.
3. Splitting helped at every link quality and load, but the paper's blocking levels did not repeat, and our quick planner was much worse than the best-possible one, not "comparable".
4. In Part B, in the QuNetSim simulator with real swap steps, splitting served more requests when links were short of capacity, but not when the simulator lost messages.
5. In Part C we let the quick planner drop its "spare seat" rule on a request's last chance; our pre-registered prediction came true, but dropping the rule for everyone did better still, so the rule itself holds the planner back.

## 2. The ideas you need

### 2.1 Qubits and entangled pairs

**Kid picture.** Two magic coins that always land the same way, however far apart, though neither decided in advance.

**What it is.** A qubit is the quantum version of a bit. An entangled pair (Bell pair, EPR pair) is two qubits whose results match when both are measured the same way. It carries no message by itself; it is raw material for secure keys and linked quantum computers. The network's job is to put the two halves in two distant towns.

**The math.** The perfect pair is `|Φ+⟩ = (|00⟩ + |11⟩)/√2`: both halves read 0, or both read 1, each half the time.

### 2.2 Making a link

**Kid picture.** Each round, every road throws M paper planes across a river, and each lands with chance q. The planes that land are that road's seats.

**What it is.** The network is a graph: nodes (towns, which are quantum repeaters or routers) joined by links (roads, which are quantum channels). Pairs are made only between neighbors. Each link has M memories, so it makes M attempts per round, each succeeding with probability q. The successes are its capacity C_ij for the round. The paper uses one q for all links, from 0.5 to 0.9, and M = 6 in its small setup.

**The math.** `C_ij ~ Binomial(M, q)`: the successes in M independent tries, M·q on average. With M = 6 and q = 0.5, a link has 3 seats on average and 0 seats with chance 0.5^6 = 1/64. Links are assumed independent (A6).

### 2.3 Rounds and the memory cut-off

**Kid picture.** A fridge with a buzzer: when it buzzes, everything inside is thrown out.

**What it is.** A quantum memory holds a qubit only up to a cut-off time t_c. So time is cut into slots, grouped into windows (rounds) of t_c slots. Links are made when a window starts, leftover pairs are discarded when it ends, and a request must run inside one window.

**The math.** `|W| = T / t_c` windows. In the small setup T = 100 and t_c = 10 give 10 windows; window 3 is slots 21 to 30.

### 2.4 Swapping at a middle town

**Kid picture.** A middle town holds one coin linked to the left and one linked to the right. It joins them and phones both ends. Now the end towns share a pair, and the middle town's coins are used up.

**What it is.** Entanglement swapping. The middle node makes a Bell-state measurement (one joint measurement of its two qubits) and sends 2 ordinary bits; the end node applies a Pauli correction (a flip chosen by those bits). Done at every middle node, this turns a chain of short pairs into one long pair. The paper's model lets every swap succeed, although its abstract calls swapping probabilistic.

**The math.** A route of L links uses one seat per link and needs L − 1 swaps.

### 2.5 Quality loss and the hop limit (fidelity)

**Kid picture.** Each swap mixes in a little grey paint. After too many, the color is useless.

**What it is.** Fidelity is how close a pair is to perfect, from 0 to 1. Fresh link pairs have F = 0.95, and each swap lowers it. A request needs at least fidelity f (0.78 in the small setup), which caps the middle towns on its route. The paper calls f the "maximum allowed fidelity", but it acts as a minimum. The paper prints the caps (4 middle towns for f = 0.78, 10 for f = 0.6) without a formula, so we inferred one (A5).

**The math.** The Werner model: `w = (4F − 1)/3`, and over L links `F_L = (3·w^L + 1)/4`. With F = 0.95, w = 0.9333.

| Links L | Middle towns | F_L | At least 0.78? |
|---|---|---|---|
| 1 | 0 | 0.950 | yes |
| 2 | 1 | 0.903 | yes |
| 5 | 4 | 0.781 | yes, just |
| 6 | 5 | 0.746 | no |

So the hop limit is I = 4 middle towns, and the same formula gives exactly 10 for f = 0.6. The fit is tight (the limit is 5.03 links), but it remains our inference.

### 2.6 Requests

**Kid picture.** A ticket: "2 linked coins from town 6 to town 2, before 5 pm."

**What it is.** A request is `⟨s, d, n, a, h, b, f⟩`: source, destination, pairs needed, arrival slot, run time (1 to 4 slots), deadline and needed fidelity. It may start between slots a and b − h + 1 and must finish inside one window; the windows where it fits are its eligible windows. Unserved, it waits for the next; with none left, it is blocked (turned away). Source and destination are random distinct towns (A23). We read the paper's "Poisson(t_c/4, |R|)" as |R| arrival slots with mean t_c/4 (A3); h is uniform on 1 to 4, and b on a + h + 1 to T. The paper never gives n (A1); we use n = 2.

**Priority ρ: last chance goes first.** Number a request's eligible windows 1 to |W_r|; in the i-th it gets `ρ = i/|W_r|`, so three windows give 1/3, 2/3, then 1. A request on its last chance (ρ = 1) goes first, because others can still wait.

### 2.7 One route or several (multipath)

**Kid picture.** Eight kids, but each bus has only four free seats: put four on each of two buses that use different streets.

**What it is.** Single path (SP) sends all n pairs over one route. Multipath (MP) splits them over edge-disjoint routes, which share no link but may share towns. A route's bottleneck is its smallest seat count, the most pairs it can carry.

**The math.** If route k carries π_k pairs, then `π_1 + π_2 + ... = n`, and all requests together use at most C_ij seats on each link. In our hand-solved Toy 1, the routes from town 1 to town 5 have bottlenecks 2, 2 and 1, so 4 pairs fit on no single route but do fit as 2 + 2.

### 2.8 The best-possible planner (ILP)

**Kid picture.** A careful planner who checks every plan for this round, picks the best, and can prove nothing beats it.

**What it is.** An integer linear program (ILP) picks whole-number values (here mostly 1 or 0, yes or no) to maximize a weighted sum, under rules that are all straight-line (linear) inequalities. A solver finds the best choice and proves it: CPLEX 12.8 in the paper, the free HiGHS through the Python library PuLP for us. It is solved once per window, with the seats known.
- **Choices:** X_r (request r is served), X_rk (r uses route k), x_rk_ij (route k uses link i-j), y_rk_i (town i is a middle town on it), and π_rk and β_rk_ij (its pairs in total and on link i-j).
- **Goal:** maximize `Σ_r ρ_r · X_r`: serve as many requests as possible, favoring last chances. (The paper prints it without the Σ.)
- **Rules:** each chosen route is an unbroken chain from s to d, r counts as served only if it uses a route, its routes share no link, and each has at most I middle towns (2a to 2f). Pairs go only on chosen routes and add up to n (3a, 3b). A route's pairs appear on each of its links, and all requests together use at most C_ij seats per link (4a to 4c, using a large "big-M" constant Δ set as small as is valid, A18).

**Our version.** K, the most routes per request, is not given; we use `K = min(deg s, deg d)`, the fewer roads at either end (A2). The paper writes routes link by link (arc form); we list every allowed route and choose among them (path form). They agree on 200 random windows, and the path form solves a 60-request window in about 2 s where the arc form found nothing in 30 s (A26). SP-ILP is the ILP with K = 1 (A4). In Toy 1 (n = 4 and n = 1, both ρ = 1), SP-ILP serves one request and MP-ILP both.

### 2.9 The quick planner (heuristic)

**Kid picture.** A walker who, at each corner, takes the street that looks roomiest for the stops left, and never looks back.

**What it is.** Three algorithms from the paper.
1. **Algorithm 1, the main loop.** For each window: make the links, collect the unserved eligible requests, place them, then discard all pairs. At the end, report the blocking ratio.
2. **Algorithm 2, Place.** Sort the requests by ρ, highest first, and allocate each in turn.
3. **Algorithm 3, MultiPath-Alloc.**
   - Walk from s. At town k, finish if d is a neighbor; otherwise step to the neighbor with the best α.
   - Save the route, remove its links from a working copy, and walk again, until no route is left. This gives edge-disjoint routes.
   - Drop routes with more than I middle towns, and sort the rest by bottleneck, largest first.
   - If one route alone has bottleneck ≥ n·δ, put all n pairs on it.
   - Otherwise, if `Σ floor(BC_j/δ) ≥ n`, fill the routes in order, each with `γ_j = min(floor(BC_j/δ), pairs still needed)`.
   - Otherwise, block the request.

**The math.** `α_i = (bottleneck of the route k → i → best way to d) / (middle towns on that route)`, where "best way" means fewest hops, then widest (A9). BC_j is route j's bottleneck, and floor rounds down. SP-Heu is this heuristic with splitting off (A4).

### 2.10 The spare-seat rule (δ) and its variants

**Kid picture.** A polite rule: never take more than half the seats on a bus.

**What it is.** δ = 2 caps how much of a route one request may take. Pairs do not cost double: γ pairs use γ seats per link, as the paper's Fig. 1c shows (A8). The paper's ILP has no δ, and that mismatch is where our extension starts. The names in our code:
- **δ = 2:** the paper's rule, in SP-Heu and MP-Heu.
- **d1 (MP-Heu-d1):** δ = 1 for every request, so no spare seat.
- **deadline (MP-Heu-deadline):** our Part C rule, δ = 1 only when ρ = 1.
- **ILP-δ (MP-ILP-delta):** our diagnostic, the ILP with at most floor(C_ij/δ) pairs per request per link, so every heuristic plan is also legal for it (A21).

**The math.** Toy 1 with n = 4 and δ = 2: one route would need a bottleneck of 8 (no), and a split needs floor(2/2) + floor(2/2) + floor(1/2) = 2, which is less than 4 (no). The request is blocked, although the ILP serves it.

### 2.11 Measures and method names

**Kid picture.** The score is how many tickets were turned away. Lower is better.

- **Blocking ratio:** `BR = (|R| − served) / |R|`. In the run the talk follows (q = 0.5, seed 0), SP-Heu turned away 38 of 60 requests (0.63) and MP-Heu 25 of 60 (0.42) (source: presentation/data/story.json).
- **Γ (gamma):** the share of served requests that split (6 out of 10 gives 0.6). **CT:** compute time per run.
- **Part B:** success rate, completion time, attempts per request, and correlated pairs (ends matched in a Z or X check, since QuNetSim reports no fidelity).
- **Mean ± 95% CI:** a seed is the starting number of one random run. We average many seeds and add a 95% confidence interval, a range that would hold the true average in about 95% of repeats.
- **Same dice (A19):** for one seed, every method sees the same requests and luck, so a paired difference, taken seed by seed, cancels the luck.
- **Gap closed:** `(BR of MP-Heu − BR of a variant) / (BR of MP-Heu − BR of MP-ILP)`. A value of 1 means the variant matches the ILP.

| Name | Planner | Routes |
|---|---|---|
| SP-SPF | fewest-hops route, same δ rule (the lab's plain baseline) | one |
| SP-Heu | paper's heuristic, splitting off | one |
| MP-Heu | paper's heuristic | several |
| SP-ILP | ILP with K = 1 | one |
| MP-ILP | ILP | several |

## 3. The paper

J. Halder, E. Matus, G. Fettweis (TU Dresden), "On the Concurrent Multipath Entanglement Distribution in Quantum Networks", IEEE GLOBECOM 2024, pp. 2791 to 2796.

**Question and method.** Requests arrive over time. In each window, which requests should be served, and over which edge-disjoint routes used at the same time ("concurrent multipath"), so that as many as possible get their pairs before they expire? The paper answers with the ILP and the heuristic of Section 2, run window by window.

**Setup.**

| | Small | Large |
|---|---|---|
| Network | 3×3 grid | 5×5 grid |
| Requests \|R\| | 60 | 1000 |
| Memories M | 6 | 10 |
| Slots T | 100 | 10,000 |
| t_c (windows) | 10 (10) | 10 (1000) and 20 (500) |
| f, so hop limit | 0.78, so 4 | 0.6, so 10 |
| Methods | SP-ILP, SP-Heu, MP-ILP, MP-Heu | SP-Heu, MP-Heu |
| Runs per q | 10 | 20 |

Both scales use F = 0.95, q from 0.5 to 0.9 on every link, δ = 2 and 95% confidence intervals. The single-path methods are "not presented in this work" (footnote 1).

**Fig. 1 example.** One request from 7 to 6, n = 4, δ = 2, on a 9-node network with given seats.
- At 7, α_1 = 4/3 (route 7-1-2-4-6) and α_8 = 4/2 (7-8-5-6), so the walk steps to 8. At 8, α_5 and α_9 tie at 4/1, and the paper takes 5. First route: 7-8-5-6, bottleneck 4.
- With those links removed, the second walk finds 7-1-2-4-6, bottleneck 4.
- No route reaches n·δ = 8, but floor(4/2) + floor(4/2) = 4 ≥ 4, so each route carries 2 pairs.
- Fig. 1c shows every link on both routes losing 2 seats (7-8 goes from 5 to 3), so a pair uses one seat per link.

**Claims and printed numbers** (source: the paper, Sec. IV, Tables I and II).
- Multipath blocks fewer requests than single path in every case. Small setup at q = 0.9: BR 0.27 for MP-ILP and 0.42 for SP-ILP.
- BR falls as q rises, and requests split more when q is low: Γ falls from 0.70 to 0.52 (MP-ILP) and 0.66 to 0.45 (MP-Heu) over q = 0.5 to 0.9.
- The ILP and the heuristic perform comparably.
- The ILP is far slower: 373 to 428 s per run (SP-ILP) and 783 to 873 s (MP-ILP), against 1.4 s and 2 s for the heuristics, so 266 and 391 times slower at q = 0.9.
- Large setup at q = 0.9: SP-Heu 0.231 against MP-Heu 0.156 at t_c = 10, and 0.254 against 0.173 at t_c = 20. Γ for MP-Heu runs from 0.72 to 0.55 (t_c = 20) and 0.66 to 0.45 (t_c = 10).
- Its blocking plots (Fig. 2) are too small to read, so we compare only printed numbers (A20).

**Seven slips we found** (listed in ASSUMPTIONS.md; none changes the conclusions): the Fig. 1 request is written ⟨6, 7, 4⟩ but routed 7 to 6; α_3 at town 8 is printed 4/2, but the same rule gives 3/2 (route 8-3-5-6 has bottleneck 3), with the same choice; the goal lacks its Σ; Section IV calls the multipath heuristic "SP-Heu"; the abstract calls swapping probabilistic, but no swap ever fails; f is called "maximum" but acts as a minimum; and constraint (2d) works per direction, while the text says edge-disjoint.

## 4. The lab assignment

Four weeks: reproduce the paper's core comparison, extend it once, and test the idea in QuNetSim. The advisor had read only the abstract, so every model detail had to come from the paper.
- **Week 1.** Paper notes in our own words, with missing details listed as assumptions. Answers from QuNetSim's source on how it routes and whether that can be replaced, its loss, noise and memory settings, run time on 6 to 10 nodes, and the pinned version. A one-page scope note, approved before coding.
- **Part A.** With networkx, implement a shortest-path baseline, the paper's ILP (PuLP or OR-Tools) and its heuristic. Run small topologies at several loads with at least 30 seeds, reporting mean BR with a 95% CI. Hand-solve a 4 to 6 node toy for the ILP to match, confirm the heuristic never beats the ILP, and explain gaps from the paper.
- **Part B.** A chain A-B-C, a 6-node network with two disjoint routes, and a small grid. QuNetSim's default routing for single path and our own for up to k = 2 routes, documented link loss or noise, and at least 20 runs recording success, fidelity if exposed, and time.
- **Part C.** One extension (quality-aware routes, limiting k, memory limits or a heuristic variant), with a hypothesis stated first, the same seeds, and the result reported even if negative.
- **Hand in.** Code in Git, 3 to 5 plots, an AI log, and a 4 to 6 page report or deck that says honestly what was and was not reproduced and ends with limitations and an AI-use statement. It must say the model is a simplification, QuNetSim is a qualitative check and not real hardware, and results depend on the chosen parameters. Another person must be able to rerun the code from the README.

## 5. What our team did

### 5.1 Part A: our own engine

**What we built.** A Python engine in `src/qmp/` (model, fidelity, heuristic, two ILPs, simulator, statistics). It runs the paper's small setup at q = 0.5 to 0.9, plus 20 to 100 requests at q = 0.7, with 30 paired seeds per setting (the paper used 10). Every gap is an A-number in `ASSUMPTIONS.md`, cited in the code. The ones that matter most:

| ID | Gap | Our choice |
|---|---|---|
| A1 | pairs per request, n | tuned on MP-Heu Γ only: always 2 |
| A2 | most routes, K | min(deg s, deg d) |
| A3 | arrival formula | Poisson draws are arrival slots, not gaps |
| A4 | single-path methods | the same planners with splitting off |
| A8 | what δ costs | one seat per pair per link; δ caps one request's share |
| A27 | pairs per window or per slot | n pairs per window |

**Choosing n.** Of 16 ranges tried, n = 2 always gave the MP-Heu Γ closest to the paper's Table I, with an RMSE (root-mean-square error, the typical miss) of 0.077. The first grid fit badly (best 0.163), so we widened it once, before computing any blocking ratio. BR was never used for tuning, so it stays a fair test (source: results/partA_summary.md).

**How we tested it.**
- Two toy networks were solved by hand and committed before any solver code; the ILP matches both. The heuristic repeats the paper's Fig. 1 step by step and ends with the seats of Fig. 1c.
- The path and arc ILPs agree on 200 random windows, and brute force agrees on 150 cases.
- In 1,372 audited windows the heuristic never beat the ILP on the paper's goal, and bugs planted on purpose ("canaries") are caught.
- The ILP proved its answer best in all 750 runs, with 0 windows hitting the time limit (source: report/numbers.tex).

**Blocking ratio by q** (30 seeds, CI half-widths 0.03 or less; figure F1; source: results/partA_summary.md)

| Method | q = 0.5 | 0.6 | 0.7 | 0.8 | 0.9 |
|---|---|---|---|---|---|
| SP-SPF | 0.68 | 0.52 | 0.33 | 0.15 | 0.04 |
| SP-Heu | 0.69 | 0.53 | 0.34 | 0.16 | 0.04 |
| MP-Heu | 0.48 | 0.28 | 0.10 | 0.02 | 0.01 |
| SP-ILP | 0.11 | 0.05 | 0.02 | 0.00 | 0.00 |
| MP-ILP | 0.07 | 0.03 | 0.01 | 0.00 | 0.00 |

With 100 requests at q = 0.7, SP-Heu blocks 0.52, MP-Heu 0.37, SP-ILP 0.11 and MP-ILP 0.09. Γ (figure F2) falls from 0.64 to 0.33 for MP-Heu and from 0.25 to 0.15 for MP-ILP (source: results/partA_summary.md).

**What matched the paper.** Multipath blocks less than single path for both planner pairs at every q and load. BR falls as q rises, MP-Heu splits less as q rises (weak evidence, since Γ was tuned), and the ILP is much slower. SP-SPF does almost exactly as well as SP-Heu, which suggests the gain comes from being allowed to split, not from clever route choice.

**What did not match, and why.**
1. **Blocking levels.** At q = 0.9 the paper prints 0.27 (MP-ILP) and 0.42 (SP-ILP); ours are 0.00 and 0.00. With the printed settings our network is much less busy: in our reading arrivals average slot 2.5, so nearly all requests arrive early. After freezing Part A we tested two other readings (source: results/sensitivity.md):

| Reading, q = 0.9 | SP-ILP | MP-ILP | MP-Heu |
|---|---|---|---|
| Ours (n pairs once per window) | 0.00 | 0.00 | 0.01 |
| Arrival draws are gaps between requests | 0.35 | 0.35 | 0.35 |
| n pairs in every slot of the run | 0.35 | 0.19 | 0.48 |
| Both | 0.57 | 0.41 | 0.65 |
| Paper (printed) | 0.42 | 0.27 | not printed |

   With gaps, 60 gaps of 2.5 slots run past T = 100, so late requests are blocked whatever the routing. The per-slot reading lands closest and is the more likely explanation, but only the authors' code could confirm it. Under every reading splitting never blocks more. Our main results keep the reading chosen before any results existed.
2. **Heuristic against ILP.** The paper says comparable; ours block 0.48 and 0.07 at q = 0.5. The ILP forced to keep the spare seat (ILP-δ) blocks 0.18, and the heuristic without it (δ = 1) blocks 0.09. So greedy walking alone costs about 0.02 and the spare seat alone about 0.11, but together about 0.41 (source: report/numbers.tex). This led to Part C. Even under the per-slot reading, MP-Heu (0.48) stays far behind MP-ILP (0.19), which we cannot explain.
3. **Γ of the ILP.** Ours is 0.25 to 0.15, not strictly falling (0.19 at q = 0.7, 0.20 at 0.8); the paper's is 0.70 to 0.52. Many equally good plans split more or less, so this number depends on which plan the solver returns.
4. **Compute time.** Our heuristics take about 0.03 s per run, SP-ILP about 0.1 s and MP-ILP 1.2 to 1.5 s, with HiGHS on the path form on a 28-core desktop. The paper used CPLEX on unknown hardware, so only the ordering compares (source: results/partA_summary.md).

We did not run the paper's large 5×5 setup.

### 5.2 Part B: the QuNetSim simulator

**What we built.** QuNetSim 0.1.3.post1 on Python 3.11 (it breaks on 3.12 and later), in `partB_qunetsim/`.
- **Real swaps, hop by hop.** `send_epr` makes a pair on each link; each middle node makes a real Bell-state measurement and sends 2 classical bits; the end node applies the Pauli correction. Both ends then measure to check correlation.
- **Our own failure model.** Week 1 probes showed that QuNetSim's per-link `Fibre` loss never touches pairs in swap mode, its `packet_drop_rate` also drops ordinary messages, and faults injected into its built-in swap crash it. So each link gets an attempt budget (A22): M attempts per window, each landing with chance q, retried while attempts remain, shared by all requests. Routes are chosen before anyone knows which attempts land, the big difference from Part A.
- **Routing.** SP uses QuNetSim's own router (shortest path). MP plugs our function into its routing hook: up to k = 2 routes sharing no link, at most 4 middle nodes each, pairs split evenly.
- **Settings.** Packet delay 0 s (default 0.1 s), seeds 1 to 20 for both methods, and requests one after another (allowed by the lab), because concurrent sends mix up qubits (QuNetSim issue #170). A Week 1 probe timed 16 requests at about 1.2 s on 6 nodes and 1.3 s on the grid, growing roughly linearly (source: results/partB_probe_runtime.csv).

**Experiments.** E1: chain A-B-C. E2: two branches of 3 links, M = 4, n = 2 and 4, one request per window. E3: 3×3 grid, M = 6, n from 1 to 3, four requests per window, plus k = 3. E4: both networks with packet drop rates of 0 to 0.3, and q = 1, M = 100, so only drops cause failure.

**How we tested it.**
- On the chain and two-branch network, success can be worked out exactly. Example: two-branch, n = 2, q = 0.5, M = 4. SP needs at least 2 landings in 4 tries on each of 3 links: (11/16)^3 = 0.32. MP sends 1 pair per route, so it needs at least 1 landing in 4 on each of 6 links: (15/16)^6 = 0.68. The simulator gave 0.33 and 0.70. The exact value fell inside the 95% interval (a Wilson interval, valid near 0 and 1) in 22 of 22 settings.
- All 32,056 delivered pairs were correlated, and QuNetSim's built-in swap over our routes gave 25 of 25 correlated pairs (source: results/partB_summary.md).

**Results** (20 seeds per setting; figure F3; source: results/partB_summary.md)
- **Two-branch, short of capacity:** with n = 4 at q = 0.9, MP served 0.98 and SP 0.31; with n = 2 at q = 0.5, 0.70 and 0.33. Paired by seed, MP did better in 164 of 200 runs and worse in none.
- **Grid with competing requests:** 0.67 against 0.58 at q = 0.5, and 0.99 against 0.93 at q = 0.9. MP did better in 95 of 100 paired runs and worse in 1. A third route adds nothing (0.66 at q = 0.5).
- **The cost of splitting:** more attempts per request (6.9 against 5.6 on the grid at q = 0.5), and pairs wasted on a route that fails partway.
- **Packet drop (E4):** on the grid SP beats MP: 0.39 against 0.28 at a drop rate of 0.1, 0.21 against 0.12 at 0.2, and 0.12 against 0.07 at 0.3; MP did worse in 34 of 60 paired runs and better in none. On the two-branch network the methods tie exactly (0.09 at 0.1), because both routes have 3 links and the same seed drops the same packets. Success falls much faster than the drop rate because each pair needs several packets to arrive.

**Against Part A and the paper.** When capacity is short, Part B agrees: multipath helps, and the gap narrows as q rises. The numbers cannot be compared, because Part B fixes routes before outcomes, shares an attempt pool, has no ILP, ρ or fidelity, and runs small workloads. The paper does not study message loss. A likely reason multipath lost there, not tested separately: for 18 of the 36 node pairs on the grid, the second route is two links longer, so more packets can be lost.

### 5.3 Part C: our extension

**Rule.** Deadline-aware δ: keep the spare seat (δ = 2) unless this is the request's last chance (ρ = 1), then use δ = 1. This is the handout's "heuristic variants" option.

**Hypothesis, written before any run.** At q = 0.5 on the 3×3 setup, the rule lowers MP-Heu's BR by at least 0.03 (3 percentage points), and the lower end of the 95% CI of the paired difference is above 0. We also planned to test δ = 1 for everyone. The scope note was committed on Nov 17 and the first Part C results on Nov 18 (source: presentation/data/story.json). Our first idea, fidelity-aware routes, was dropped after a review showed it was true by construction.

**Results** (30 paired seeds; figure F4; source: results/partC_verdict.md and report/numbers.tex)

| Method at q = 0.5 | BR |
|---|---|
| MP-Heu (δ = 2) | 0.48 |
| MP-Heu-deadline | 0.25 |
| MP-Heu-d1 (δ = 1) | 0.09 |
| MP-ILP-delta | 0.18 |
| MP-ILP | 0.07 |

- **Verdict: supported.** The improvement was 0.23 (95% CI 0.21 to 0.24), closing 0.56 of the gap to MP-ILP.
- **But d1 did better.** It improved by 0.39, closed 0.96 of the gap, and was never worse at any q. At q = 0.6 it closed 1.01, matching MP-ILP.
- The deadline rule's gain shrinks as q rises: 0.23, 0.16, 0.07, 0.02, 0.01.

**Meaning.** The deadline was not what mattered; the spare-seat rule itself is the cost. A likely reason, not tested: seats saved for later mostly go unused, because the most urgent requests are placed first and every seat vanishes at the end of the round. Our prediction came true for a duller reason than we expected. We would drop the rule and retest it where pairs outlive one round.

### 5.4 The request the talk follows

The live talk ("One request's night", in `presentation/`) follows request 9 of the run at q = 0.5, seed 0: town 6 to town 2, 2 pairs, five eligible rounds. SP-Heu never served it. MP-Heu served it in round 5, its last chance, with 1 pair on 6-5-2 and 1 on 6-3-2. The δ = 1 heuristics and both ILPs served it in round 3 (source: presentation/data/story.json).

## 6. Our contribution

What is ours:
- An independent rebuild from the text alone, with all 27 gaps written down and cited in the code, checked only against numbers the paper prints.
- Seven slips in the paper, including the α_3 error, found by re-tracing Fig. 1.
- A diagnosis of the quick planner's gap: greedy walking and the spare seat are cheap alone but costly together.
- A sensitivity study, run after Part A was frozen, pointing to a reading (pairs needed in every slot) close to the paper's blocking levels.
- A Part B with real swap steps, an exact-math check of the wiring, and a result the paper does not cover: splitting did not help against message loss.
- A pre-registered extension whose honest answer is "the rule is the cost", not "our rule wins".
- A machine-checked tracker, a 5-page report with generated numbers, and a talk and slide deck (`slides/many_roads_or_one.pptx`) fed by the same numbers.

Limits:
- Only the small setup was run.
- n was tuned on one number, the fidelity formula is inferred, and other details are our readings.
- Swaps always succeed, pairs are thrown away each round, nothing fades within a round, and fidelity counts only as a hop limit.
- Part B is a qualitative check: ideal pairs, no measured fidelity, failures from our own budget, no real hardware.
- Two explanations (unused saved seats, longer second routes) are untested, and the heuristic's gap under the per-slot reading is unexplained.

## 7. The checklist

`tracker.yaml` pairs every requirement in the lab handout, plus some of our own, with a machine check, and `tools/check_tracker.py` runs them all (`.venv\Scripts\python.exe tools\check_tracker.py`). A check asks whether a file exists or contains given text, whether a command such as the tests succeeds, whether one file was committed before another, whether code came before the approval date, or whether a manual item has recorded evidence. Each item gets PASS, FAIL, TODO (not due yet) or MANUAL (needs a person). PASS means the evidence exists now; the results are saved with the git commit to `.agent/TRACKER_STATUS.md`.

**Status: 50 of 51 items pass** (source: presentation/data/checklist.json).

| Group | Items | What is checked |
|---|---|---|
| Week 1 | 10 | paper notes, assumptions, QuNetSim answers and probes, pinned version, scope note, approval, no early code |
| Part A | 9 | model, three methods, toys solved first and matched, heuristic never above ILP, canaries, 30 seeds, plot, differences |
| Part B | 7 | three topologies, SP and MP routing, failure settings, 20 runs, plot and Part A comparison, feasibility reported |
| Part C | 4 | extension agreed, hypothesis committed before results, same seeds, plot |
| AI rules | 4 | AI log, explain-back notes, library checked in source, permission to use the paper |
| Quality | 1 | `tools/lint_slop.py` finds no em dashes, emoji or hype words |
| Deliverables | 7 | 3 to 5 plots, 4 to 6 page report with outline and limitations, slides, quick rerun, human rerun |
| Live talk | 9 | numbers from results, script tests, citations, storyboard, asset credits, hand-in deck, scene audit, smoke test, backup video |

**The one manual item** is D-rerun-human: a real person rerunning the code from the README. The automatic version (`run_all.py --quick`) passes, but a classmate still has to do it. Also know that the advisor-approval item passes on a record the team wrote (`docs/approvals/scope_approval.md`); the advisor's own reply is not stored in the repository.

## 8. Questions you may be asked

1. **Did the paper's main claim hold?** Yes, in direction: splitting blocked fewer requests at every q and load in Part A, and served more in Part B when links were short of capacity. Under QuNetSim's message loss it did not help.
2. **Why are your blocking ratios so much lower?** The paper omits what sets the load (n, K, the arrival model), so our network is much less busy. Reading n as needed in every slot gives 0.19 and 0.35 at q = 0.9, near the paper's 0.27 and 0.42, but only the authors' code could confirm it.
3. **Why is your quick planner so far behind the ILP?** The ILP with the spare seat blocks 0.18 and the heuristic without it 0.09, against 0.48 with both. The greedy walk and the spare seat together cost far more than either alone.
4. **Did you tune n to get the answer you wanted?** No. It was chosen only on MP-Heu's Γ, and no blocking ratio was computed while choosing.
5. **How do you know your ILP is correct?** It matches two toy networks solved by hand before any solver code existed. Two ILP forms and a brute-force search agree, and planted bugs are caught.
6. **Where does the limit of 4 middle towns come from?** The Werner model gives 0.781 for 5 links and 0.746 for 6, against the needed 0.78. The paper prints the limits but no formula; ours reproduces both (4 and 10), so we call it inferred.
7. **Can the quick planner ever beat the ILP?** Never inside one window on the paper's goal (1,372 checked). Over a whole run it can tie, because the ILP is only best per window: δ = 1 closes 1.01 of the gap at q = 0.6.
8. **Why not use QuNetSim's own loss setting and swap?** Its link loss never touches pairs in swap mode, its drop rate also loses ordinary messages, and faults injected into its swap crash it. We still ran the drop rate (E4) and checked our swap against the built-in one.
9. **Why does multipath lose under packet loss on the grid?** Probably because for half the node pairs the second route is two links longer, so more packets can be lost; we did not test this separately. Where both routes have 3 links, the methods tie exactly.
10. **Why can't Part A and Part B numbers be compared?** Part A plans with the seats known; Part B fixes routes first, then attempts succeed or fail. Part B also has no ILP, priority or fidelity, and smaller workloads.
11. **Your hypothesis was supported. Is the extension a win?** Not really: dropping the spare seat for everyone cut blocking by 0.39 at q = 0.5, against 0.23 for our last-chance rule. So the rule itself is the cost.
12. **How did you use AI?** Claude, through Claude Code, surveyed QuNetSim's source, drafted code, tests and documents, ran experiments and reviewed our work. Every result was checked against tests or hand-worked answers, and `AI_LOG.md` lists what we kept, changed or rejected.

## 9. Glossary

- **A-number (A1 to A27):** a recorded choice where the paper is silent.
- **α (alpha):** the heuristic's score for the next town.
- **Attempt budget:** Part B's M shared attempts per link per window.
- **Bell-state measurement:** the joint measurement a middle town makes to swap.
- **Blocking ratio (BR):** share of requests never served (blocked).
- **Bottleneck:** smallest seat count on a route.
- **C_ij (seats):** pairs link i-j made this window.
- **Canary:** a bug planted to prove the tests catch it.
- **Confidence interval (CI):** a range likely to hold the true average.
- **d1, deadline rule:** δ = 1 for everyone; δ = 1 only on a last chance.
- **δ (delta), spare seat:** one request takes at most floor(seats/δ) per route.
- **Edge-disjoint:** sharing no link.
- **Entangled pair (Bell pair, EPR pair):** two qubits whose measurements match.
- **Fidelity (F, f):** pair quality from 0 to 1; F fresh, f needed.
- **Γ (gamma):** share of served requests that split.
- **Heuristic:** the quick rule-of-thumb planner.
- **HiGHS, PuLP, CPLEX:** our solver, our Python modeling library, the paper's solver.
- **Hop limit (I):** most middle towns on a route (4 here).
- **ILP, ILP-δ:** the best-possible planner; the same with the spare-seat cap.
- **K:** most routes per request.
- **Link (road), node (town):** a quantum channel; a repeater or router.
- **M:** memories, so attempts, per link per window.
- **MP, SP:** multipath (several routes) and single path (one).
- **n:** pairs a request needs.
- **packet_drop_rate:** QuNetSim's setting that drops any packet.
- **Paired difference:** methods subtracted seed by seed.
- **Pauli correction:** the flip the end node applies after a swap.
- **q:** chance one attempt succeeds.
- **Qubit:** the quantum version of a bit.
- **QuNetSim:** a Python simulator of quantum and classical packets.
- **ρ (rho):** priority i/|W_r|; 1 on the last chance.
- **RMSE:** typical size of the misses between two lists of numbers.
- **Seed, same dice:** a run's random starting number; luck shared by all methods.
- **SP-SPF:** the fewest-hops single-route baseline.
- **Swapping:** joining two short pairs into one longer pair.
- **t_c, T, window:** cut-off in slots, total slots, one round of t_c slots.
- **Toy network:** a tiny network solved by hand to test code.
- **Tracker:** `tracker.yaml`, requirements with machine checks.
- **Werner model:** our inferred fidelity formula.
- **Wilson interval:** a CI for a yes-or-no rate, valid near 0 and 1.
