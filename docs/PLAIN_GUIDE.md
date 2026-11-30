# Our project in plain English

For Panhapiseth Lim and Victor Akinmade (UTPB). Everything you need to understand our project, give the talk and answer questions, in plain words. Read sections 1 to 6 to understand it, 7 to give the talk, 8 to 11 to defend it, and 12 to check yourself. Section 15 explains every Python file, with real lines of code in plain words.

**Who did the work.** We, the two students, directed the project and made the decisions. AI agents wrote the code, the tests and most first drafts. Automatic checks decided whether a result stands.

## 1. The whole project on one page

Imagine 9 stations in a 3 by 3 grid. Neighbouring stations are joined by links. A **request** asks for entangled pairs between two stations before a deadline. An **entangled pair** is two linked qubits, one at each end: the basic resource of a quantum network.

Pairs can only be made across one link, between neighbours. To connect two far stations, the network makes a pair on every link of a **route** and then joins them at the middle stations. Making pairs often fails, and pairs do not last, so some requests get turned away.

**The paper's question:** if one route does not have enough pairs, does it help to **split** a request over several routes that share no link?

![Request 9, a real request from our runs: station 6 needs 2 pairs with station 2. Splitting puts one pair on the blue route and one on the green route.](img/plain/grid_request9.png)

**What we did, in four lines.**
1. Our AI agents, directed by us, rebuilt the paper's model and compared five planners on the same requests (Part A).
2. We checked the idea in a quantum network simulator called QuNetSim (Part B).
3. We changed one rule and tested it, with our prediction written down first (Part C).
4. Automatic checks tested every answer; we made a report, slides and two 3D talks.

**The numbers to remember**

| What | Number |
|---|---|
| The paper's claim (its best planner, good links) | 27% turned away when splitting, 42% with one route |
| Ours, bad links (q = 0.5), quick planner | 48% splitting, 69% one route |
| Ours, bad links, best planner | 7% splitting, 11% one route |
| Simulator, few tries | splitting served 98%, one route 31% |
| Simulator, 10% of messages lost | splitting served 28%, one route 39% (worse) |
| Our rule change | 48% down to 25% turned away; no limit at all: 9% |
| Our checks | the quick planner never beat the best one in 1,372 windows; 864 tests pass |
| Checklist | 52 of 54 items done; 2 need people |

## 2. The words you need

**Words you will hear and cannot avoid** (they are on the slides):
- **ILP:** the best-possible planner. It finds the best plan by solving a math problem exactly. Slow.
- **Heuristic:** the quick planner. A fast rule of thumb, not always the best.
- **Blocking ratio:** the share of requests turned away. Lower is better.
- **Multipath / single path:** splitting a request over several routes, or using one route.
- **QuNetSim:** a free program that pretends to be a quantum internet on your computer.
- **Seed:** the starting number that fixes a run's luck. Same seed, same luck.
- **q:** the chance that one try to make a pair works. We choose it.
- **95% range (error bar):** where the true average very likely lies. If two ranges do not overlap, the difference is not luck.
- **Constraint:** a rule the best-possible planner must obey.

**The other words, with our numbers**

| Word | Plain meaning | Our numbers |
|---|---|---|
| Short pair | a pair made across one link; used once | |
| Swap | a middle station joins two short pairs into one longer pair; both short pairs are used up | |
| Slot | one tick of the clock | 100 per run |
| Window | a block of slots; fresh pairs at the start, leftovers thrown away at the end | 10 slots each, 10 per run |
| Try | one attempt to make a pair on one link | 6 per link per window |
| Run | one full simulation, slot 1 to 100 | 30 per setting (Part A) |
| Setting | one choice of planner, q and number of requests | |
| Priority | requests on their last chance go first | |
| Sharing limit | the quick planner lets a route give one request at most half its weakest link | our change lifts it |
| Quality (fidelity) | how good a pair is; every swap lowers it a little | so a route may have at most 4 middle stations |

![How a swap works. B holds one qubit of each short pair; measuring them together uses both up and links A with C. B then sends 2 ordinary bits so C can make a small fix.](img/plain/swap.png)

![Time in one run: 100 slots in 10 windows. Pairs are made fresh at the start of each window and thrown away at its end. A request that was not served waits for the next window, until its deadline.](img/plain/windows.png)

**What carries over between windows?** Requests do (until their deadline). Pairs do not. Half an order does not count: a request gets all its pairs in one window, or nothing.

**Who decides what?** We choose q, the tries per link, the number of requests, the planner and the seeds. The dice (fixed by the seed) decide which tries work and when requests arrive. We measure the share turned away (Part A) or served (Part B).

## 3. What the paper says

J. Halder, E. Matus and G. Fettweis, "On the Concurrent Multipath Entanglement Distribution in Quantum Networks", IEEE GLOBECOM 2024.
- **It built** a model of the network (stations, links, windows, tries, requests with deadlines, a quality limit) and two planners: a best-possible one (ILP) and a quick one (heuristic) with a sharing limit.
- **It claims** splitting turns away fewer requests (27% against 42% at good links, best planner), and that the quick planner is almost as good as the best one.
- **It leaves out** many details, for example how many pairs each request needs. We had to choose them: 27 choices, written down in `ASSUMPTIONS.md`.

## 4. What we did and what we found

**Part A: our model.** Five planners on the same requests and the same luck: fewest stops, quick (one route or split), best-possible (one route or split). 30 runs per point.

![Part A (figure F1). How to read it: lower is better. Left: from bad links (q = 0.5) to good links (q = 0.9). Right: from few requests to many. Blue = splitting, orange = one route; dashed = quick planner, solid = best planner. The shaded band is the 95% range.](../figures/F1_partA_blocking.png)

- **Held up:** splitting turned fewer requests away, for both planners, at every setting we tried.
- **Did not repeat:** the paper's levels. At good links the paper prints 42% and 27%; we get almost 0%. The paper leaves out what makes the network busy. We tested other readings later, and "a request needs its pairs in every slot" lands close to the paper; only the authors' code could confirm it.
- **Also different:** our quick planner is far behind the best one (48% against 7%), not "almost as good".

**Part B: the quantum simulator.** In QuNetSim each pair is built step by step with real quantum steps: make short pairs, swap at the middle, send the two bits, fix. We set the network, the tries per link, q and 20 runs per setting; the dice decide which tries work.

![Part B (figure F3). How to read it: higher is better (more requests served); bars are the 95% range. (a) two separate branches with few tries: splitting wins by far; (b) the grid: splitting still wins; (c) the grid when messages get lost: splitting falls below one route.](../figures/F3_partB_success.png)

- Splitting helped when tries were scarce: 98% against 31%, and 67% against 58% on the grid.
- **Surprise:** when 10% of messages were lost, splitting did worse: 28% against 39%, worse in 34 of 60 runs. Likely because the second route is often longer, so more messages can be lost (not tested separately).
- The simulator matched the exact math in 22 of 22 settings. Its numbers cannot be compared with Part A's: different rules.

**Part C: our one-rule change.** The quick planner lets a route give a request at most half its weakest link. Our rule: on a request's last chance, lift that limit.

![The rule change: the same route under the old rule and under our rule on a request's last chance.](img/plain/rule_change.png)

We wrote the prediction down first (17 November): at least 3 points fewer turned away at q = 0.5.

![Part C (figure F4). Left: lower is better; green = our rule, purple = no limit at all, solid blue = best planner. Right: how much our rule helped; the dashed line is the bar we set before testing.](../figures/F4_partC_extension.png)

- **It worked:** 48% down to 25%, a cut of 23 percentage points (going from 48% to 25% is 23 points).
- **Surprise:** removing the limit for everyone was even better, 9%, close to the best planner's 7%. So the limit itself was the cost.

**How we checked it.** A program that tries every possible answer on small cases agrees with the best planner (this is called brute force). Bugs planted on purpose are caught by the tests. Every plan passes a rule checker. In 1,372 windows the quick planner never beat the best one. 864 automatic tests pass. What these checks cannot show: that our rules match real quantum hardware.

## 5. How we used AI

![Who did what: we directed, the AI agents built, automatic checks judged. Every result came back to us to keep, change or reject.](img/plain/who_did_what.png)

- **The team:** Claude Code (by Anthropic) led. It handed tasks to three helper roles written as instructions: a **builder** (writes one task with its tests), a **hostile reviewer** (only reads and hunts mistakes), a **showrunner** (only reads and checks the 3D talks). **Codex** (by OpenAI) gave outside critiques. They are instructions, not people.
- **The rules we gave them,** for example: "Touch only the files your task names." "Never weaken a test to make it pass." "Never guess a function name." "If you need a choice that has no A-number, stop and report it" (no silent assumptions).
- **Every piece of AI work** is a row in `AI_LOG.md` with our decision: 35 rows; 9 record a rejection.
- **Mistakes we caught:** the report claimed every result was proven best when 193 cases had run out of time (fixed and rerun); Part B once ran 740 runs and saved nothing (fixed and rerun); an early "go" for QuNetSim was untested (more tests first); two teaching comparisons taught something false (rewritten).
- **The example for slide 13:** the AI's plan used QuNetSim's built-in link failures; our test against QuNetSim's own code showed they never touch entangled pairs, so we rejected the plan and gave each link a budget of tries instead.

## 6. The tools and the code, in plain words

| Tool | Think of it as | Job in our project |
|---|---|---|
| Python 3.11 | the language | all the experiment code (QuNetSim needs 3.11) |
| NetworkX | a map-maker | stations, links, routes |
| NumPy | the dice | which tries work, from a seed |
| PuLP and HiGHS | a translator and a solver | write the planning question as equations, then find the provably best answer |
| QuNetSim | a pretend quantum internet | Part B |
| matplotlib | a chart drawer | the figures |
| pytest | a test runner | the 864 automatic tests |
| Git and GitHub | a time machine and a shared folder | every version saved and online |

**The code our agents wrote** (in `src/qmp/` unless noted):

| File | Think of it as | What it does |
|---|---|---|
| `model.py` | the rule book | builds the grid, rolls the tries, makes the requests, gives priorities |
| `heuristic.py` | the quick planner | the paper's rule of thumb, the sharing limit, our change |
| `ilp.py` | the best-possible planner | the planning question as equations, solved exactly |
| `core.py` | the referee | rejects any plan that breaks a rule |
| `sim.py` | the clock | runs window after window and records who was served |
| `partB_qunetsim/` | Part B | the simulator experiments, step by step |
| `tests/` | the checks | 864 automatic tests |

![How the pieces connect: one command produces every number in the report, the talks and the slides, so they cannot disagree.](img/plain/pipeline.png)

Section 15 goes through every Python file: what it is for, its functions, and real lines translated into plain words.

## 7. Your talk, slide by slide

The instructor asks for 10 to 12 minutes, 10 to 14 slides, in a fixed order. Our deck `slides/final_presentation.pptx` follows it: 14 slides, about 45 seconds each, plus backup slides.

![Slides 1 to 8.](img/plain/slides_1_to_8.jpg)

![Slides 9 to 14.](img/plain/slides_9_to_14.jpg)

1. **Title.** "We rebuilt a 2024 paper that says splitting a request over several routes serves more requests, checked it in a quantum simulator, and tested one change."
2. **Problem.** "Pairs are made one link at a time, there are few, and they expire. One route can carry at most its weakest link. In this drawing, a request for 4 pairs fits on no single route, but split two and two it fits."
3. **The paper.** One sentence per box: the network, the requests, the blocking ratio (share turned away), the best planner against the quick one.
4. **Setup.** "Our model on the 3 by 3 grid, 30 runs per point; where the paper is silent we wrote our choice down. The simulator on three small networks; our function picks 2 routes that share no link; each link gets a budget of tries."
5. **Correctness.** "On two tiny test networks we know the right answer, and our best planner gets it. The answers were worked out step by step before any planner code, with AI hints, and a program that tries every answer confirms them. The quick planner never beat the best one." Be ready to solve Toy 1 on the board (section 8).
6. **Part A plot.** "Lower is better. Blue is splitting, orange one route. Splitting is lower everywhere. 30 runs per point; the bands are 95% ranges."
7. **Compared with the paper.** "The trends match. The levels do not: the paper prints 42% and 27%, we get almost zero, because the paper leaves out what makes the network busy."
8. **Part B plot.** "With few tries, splitting serves 98% against 31%. But when messages get lost, splitting does worse."
9. **Part B against Part A.** "The simulator picks routes first and lets the dice decide, so only the direction compares. Splitting helps when pairs are scarce, not when messages are lost."
10. **Our change.** "The quick planner lets a request take at most half a route's weakest link. On a request's last chance we lift that. We wrote the prediction down before testing." Read the quoted prediction.
11. **Result.** "From 48% down to 25%. Surprise: no limit at all was better still, so the limit itself was the cost."
12. **Limits.** Say all four: what we did and did not reproduce; our model is simpler than reality; the simulator is a rough check, not real hardware; the results depend on our networks and settings.
13. **AI and rerunning.** "AI agents wrote our code and drafts; we directed, decided and checked. Example: we rejected the AI's plan to use QuNetSim's link failures after testing against its code. Anyone can rerun everything with the commands on screen."
14. **Questions.** Three findings, then take questions. The backup slides cover the planner's rules, the settings, the odd points in the plots, the AI team, the real code and the test output.

**Before the talk:** ask a classmate to follow the README (the project's instruction file) and rerun it; slide 13 says this is still to be confirmed until they do.

## 8. Solve the toy networks yourself

The lab asks you to work out the best answer for a tiny network by hand and check that the best planner gets it. Practice these steps once on paper. **Weakest link** means the smallest number on a route: the most pairs that route can carry. The **score** is the sum of the priorities of the requests served.

### Toy 1: is splitting needed?

Five stations. Pairs on each link: 1-2: 2, 2-5: 2, 1-3: 2, 3-5: 2, 1-4: 1, 4-5: 1. Two requests from 1 to 5, both priority 1: r1 needs 4 pairs, r2 needs 1.

![Toy 1. Left: the network. Right: the best plan.](img/plain/toy1.png)

1. **Routes from 1 to 5:** 1-2-5, 1-3-5, 1-4-5. Their weakest links: 2, 2, 1.
2. **One route only:** r1 needs 4; no route has 4, so r1 is turned away. r2 fits anywhere. Score 1.
3. **Splitting allowed:** r1 puts 2 on 1-2-5 and 2 on 1-3-5; r2 takes 1-4-5. No link is overused. Both served. Score 2, the best possible, because only 5 pairs can leave station 1 and the requests need exactly 5.
4. **The quick planner:** a route may give at most half its weakest link, rounded down: 1, 1 and 0. That is 2, less than 4, so r1 is turned away; r2 is served. Score 1, below the best planner's 2, as it must be.

### Toy 2: does the quality limit matter?

Six stations: a short route 1-2-3 with 3 pairs per link, and a long route 1-4-5-6-3 with 2 per link. Fresh quality 0.95; a request needs at least 0.85. rA needs 4 pairs (priority 1); rB needs 3 (priority 0.5).

![Toy 2: the long route breaks the quality limit, so only the short route can be used.](img/plain/toy2.png)

1. **How long may a route be?** Turn quality into a number: (4 × 0.95 − 1) ÷ 3 = 0.933. Each link multiplies it by 0.933. It must stay at least (4 × 0.85 − 1) ÷ 3 = 0.8. After 3 links: 0.813, fine. After 4: 0.759, too low. So at most 3 links, which is 2 middle stations.
2. **Allowed routes:** the short route (2 links) yes; the long route (4 links) no.
3. **Serve what fits:** the short route has 3 pairs. rA (4) is turned away; rB (3) fits. Score 0.5.
4. **Why this is a good test:** without the quality limit, rA would split over both routes for a score of 1.0. A program that forgot the limit would answer 1.0 and fail the test.
5. **The quick planner:** turns both away (score 0), below 0.5.

## 9. The planner's rules (the ILP constraints)

| Rule | Plain words |
|---|---|
| Goal | serve as many requests as possible, each counted by its priority |
| Path flow (2a) | a route leaves the start once, reaches the end once, and does not break |
| Served (2b, 2c) | a request counts as served only if it uses at least one route, and at most K routes |
| Route length (2e, 2f) | a route may pass at most 4 middle stations (from the quality limit) |
| All or nothing (3a, 3b) | pairs go only on routes in use, and a served request gets exactly its n pairs |
| Pairs per link (4a, 4b) | count, on every link a route uses, the pairs that route carries |
| Capacity (4c) | all requests together never use more pairs on a link than it made |
| No shared links | one request's routes share no link |

**If asked which rule matters most:** capacity and all-or-nothing; together they are what make splitting useful.

## 10. Why we chose each setting, and odd points in the plots

**Settings**
- **3 by 3 grid, 60 requests, 6 tries, 10 windows of 10 slots, quality 0.95 and 0.78, q from 0.5 to 0.9:** the paper's own small setup, so we can compare.
- **2 pairs per request:** the paper never says. We picked the value whose split share matched the paper best, and never looked at the blocking ratio while choosing, so the blocking ratio stays a fair test.
- **20 to 100 requests at q = 0.7:** from light to heavy around the paper's 60; the lab asks for blocking against load.
- **30 runs (Part A), 20 runs (Part B):** the lab's minimums; the same seeds for every planner.
- **Simulator: 4 tries per link on the two branches, 6 on the grid; message loss 0 to 30%:** few enough tries that pairs are scarce (where splitting can matter); enough loss to see failures.
- **Small simulator networks:** QuNetSim is slow (it runs a separate small program for every qubit).

**Odd points, and why**
- **Fewest stops almost equals the quick one-route planner** (68% and 69%): the gain comes from splitting, not from clever route choice.
- **The quick planner is far behind the best one:** the best planner forced to keep the sharing limit turns away 18%; the quick planner without the limit, 9%. The limit is most of the cost.
- **Two branches tie under message loss:** both routes have 3 links and the same seed loses the same messages.
- **Our rule helps less as q rises:** with good links, few requests reach their last chance.

## 11. Hard questions and honest answers

If you do not know something, say so and say what you would check.
1. **"Did AI do all the work?"** AI agents wrote the code and first drafts. We set the goal and the rules, approved the plans, made the decisions and checked every result with programs that do not trust the AI. Every decision is in the AI log, including 9 rejections.
2. **"How do we know your code is right?"** The toy networks, a program that tries every answer, planted bugs that the tests catch, 1,372 windows where the quick planner never beat the best one, and the best planner proving its answer in all 750 runs.
3. **"Your numbers do not match the paper. A mistake?"** The trends match; the levels do not, because the paper leaves out what makes the network busy. Another reading lands close. We kept the reading we chose before seeing results.
4. **"Isn't choosing 2 pairs tuning?"** No. One fixed rule, based on the split share only; we never looked at the blocking ratio while choosing.
5. **"Is your quick planner buggy?"** It never beats the best planner, which a buggy one easily could. Its gap has a measured cause: the sharing limit.
6. **"Why not QuNetSim's own link failures?"** Our week 1 tests showed they never touch entangled pairs. So each link gets a budget of tries. We still tested its message loss, and that is where splitting lost.
7. **"Why one request at a time in the simulator?"** Sending several at once mixed up qubits in QuNetSim (a known problem), and the lab allows one at a time.
8. **"What do the bands and bars mean?"** 95% ranges: where the true average very likely lies. No overlap means the difference is not luck.
9. **"Why the same seeds for every planner?"** So every planner faces the same requests and the same luck; any difference comes from the planner.
10. **"Is your extension obvious?"** We wrote the prediction down first, and the result surprised us: no limit at all was better. The limit itself was the cost.
11. **"Why does splitting lose when messages are lost?"** Probably because the second route is often longer; we did not test this separately.
12. **"What would you do next?"** Test pairs that last longer than one window, test the longer-route explanation, run the paper's large setup, and compare with the authors' code.

## 12. Check yourself

Cover the answers and try each question out loud.

| Question | Answer |
|---|---|
| What is a request? | an order for some number of entangled pairs between two stations, before a deadline |
| Why can a request wait but a pair cannot? | pairs are thrown away at the end of each window; requests try again until their deadline |
| What does q mean, and who sets it? | the chance one try works; we set it; the dice decide which tries actually work |
| ILP or heuristic: which is faster, which is better? | the heuristic is faster; the ILP finds the best plan |
| What is the blocking ratio? | the share of requests turned away; lower is better |
| In Toy 1, why does splitting help? | no single route has 4 pairs, but two routes give 2 + 2 |
| In Toy 2, why is the long route out? | 4 links lower the quality below what the request needs |
| When did splitting not help? | in the simulator, when messages were lost on the grid |
| What is our change, and the surprise? | lift the sharing limit on a request's last chance; removing it for everyone was even better |
| Name three checks. | a program that tries every answer, planted bugs, the 1,372-window check |
| What can our results not claim? | anything about real quantum hardware; they depend on our settings |
| What did AI do, and what did you do? | AI wrote the code and drafts; we directed, decided and checked |
| What is still open? | a classmate rerunning our work, and a new backup video |

## 13. The lab's checklist, short

`tracker.yaml` lists every requirement from the lab handout, plus some of our own, and a program checks each one. **52 of 54 are done.**

| The lab asked | Done |
|---|---|
| Notes on the paper in your own words, and every missing detail written down | `docs/paper_notes.md`, `ASSUMPTIONS.md` (27 choices) |
| Find out what QuNetSim can do (routes, loss, speed) and fix its version | week 1 tests; version 0.1.3.post1 |
| A one-page plan approved by the advisor, before any project code | `docs/scope_note.md`; approval recorded |
| Part A: model with NetworkX; three planners; tiny networks solved first; quick never beats best; 30 runs; a chart | all done; figure F1 |
| Part B: three networks; one route and 2 routes; loss settings; 20 runs; a chart and comparison with Part A | all done; figure F3 |
| Part C: one extension agreed early; prediction before results; same comparisons and seeds; a chart | all done; figure F4 |
| AI rules: keep an AI log; be able to explain everything; check library behaviour in its own code | all done |
| Hand in: 3 to 5 charts; a 4 to 6 page honest report with limits; slides; a rerun from the README | all done (report: 5 pages) |
| Another person reruns the code from the README | **still open: needs a classmate** |
| (ours) A backup video of the talk | **still open: needs recording again** |

## 14. The whole thing again, short

- A request needs pairs between two stations; links make short pairs; swaps join them.
- Time comes in windows; pairs expire at the end of each; requests can wait.
- The paper says splitting serves more requests. The direction held; its numbers did not repeat.
- In the simulator, splitting helped when pairs were scarce, but not when messages were lost.
- Lifting the sharing limit helped; removing it everywhere helped more.
- AI agents wrote the code; we directed, decided and checked; automatic checks judged every result.
- 52 of 54 checklist items are done; a classmate rerun and a backup video are still open.

## 15. Every Python file, explained (reference)

**How to read this part**

- Our AI agents wrote this code to our instructions. This part is how you learn what each file does, so you can explain any of it when asked.
- Each file has a bold line: its name and its job. "In one sentence" says what it is for.
- The bullets name its functions. A function is a named set of steps the program can run.
- Key files add "Step by step" (the main function, in order) and "Line by line" (real lines with line numbers, then their meaning).
- Small helpers get one line. Spend your time on the model files and Part B.
- A link joins two neighbouring stations. A short pair is a pair made across one link. A window is 10 slots (clock ticks).
- Planner names in the code: SP = one route (single path), MP = several routes (multipath); Heu = the quick planner, ILP = the best-possible planner, SPF = fewest stops. So MP-Heu is the quick planner allowed to split, and SP-ILP is the best-possible planner kept to one route. δ (delta) is the sharing limit: δ = 2 means a route may give one request at most half its thinnest link.

### The big picture

![Which file does what, in order. Top: Part A. Bottom: Part B.](img/plain/code_map.png)

**Part A, when you type python run_all.py --full:**

1. run_all.py runs each step as its own program, in order, and stops if one fails.
2. calibrate_n.py picks n, the pairs per request, which the paper never gives. The answer (2) goes into results/calibration_choice.yaml.
3. run_partA.py reads experiments/configs/small.yaml: 3 by 3 grid, 60 requests, 6 tries per link per window, 10 windows, q from 0.5 to 0.9, 30 seeds. A seed is the starting number that fixes the luck.
4. common.py makes one job per q, seed and planner (5 × 30 × 5 = 750 runs) and runs several at once on different processor cores.
5. Each run calls `simulate` in sim.py. model.py builds the grid, windows, requests and priorities. fidelity.py sets the limit of 4 middle stations.
6. In each window, every link gets 6 tries, each working with chance q. The tries that work are the link's capacity.
7. sim.py hands the waiting requests to one of five planners from methods.py: the heuristic (the quick planner) or the ILP (the best-possible planner), each with one route or several, or the fewest-stops baseline.
8. The planner gives back a plan: which requests, which routes, how many pairs on each.
9. The referee, `validate` in core.py, checks the plan. Any broken rule stops the run.
10. After 10 windows, sim.py computes the blocking ratio (share turned away) and Gamma (share of served requests that used several routes). One row goes into results/partA_small.csv.
11. Then the load test, the order check (audit_invariants.py) and our change (run_partC.py) run the same way.
12. make_figures.py and make_story_figure.py draw figures and write the report numbers. export_story.py copies them for the talk.

**Part B (also started by run_all.py):**

1. run_partB.py lists every run: E1 chain, E2 two-branch, E3 grid, E4 message loss, 20 seeds each.
2. Up to 3 worker programs each build one QuNetSim network (topologies.py). QuNetSim is a free program that pretends to be a quantum internet.
3. budget.py gives every link its tries. routing.py picks the routes and splits the pairs evenly.
4. delivery.py builds each pair with real quantum steps: short pairs, swaps, 2 bits sent, a fix, a check. One failed pair fails the request.
5. Results go into results/partB.csv; analytic.py's exact answers into results/partB_analytic.csv.
6. report_partB.py writes the summary, figure F3 and the report numbers.

### The model (src/qmp/)

The engine of Part A. Read in this order: core, model, fidelity, sim, heuristic, ilp, stats. Comments such as "# A12" in the code point to the numbered assumptions in ASSUMPTIONS.md.

**Start-up file: a label.** The file is `src/qmp/__init__.py`. One descriptive line. Small helper.

**core.py: the referee and the shared records.**

In one sentence: it defines what a request and a plan look like, and checks every plan against the rules, so all planners are judged alike.

- `edge`, `path_edges`: name a link smaller station first; turn a route such as 7-8-5 into its links.
- `Request`: id, start s, end d, pairs n, arrival slot a, slots needed h, deadline b, minimum quality f.
- `WindowInput`: what a planner sees: network map, each link's capacity (the code says "seats"), waiting requests, priorities, middle-station limit, tie-break seed.
- `Allocation`, `PlaceResult`: one served request with its routes and pairs; a planner's full answer with a status ("heuristic", "optimal", "time_limit", "error") and its seconds.
- `objective`: the plan's score: the sum of the served requests' priorities.
- `validate`: the referee. It lists every broken rule in plain words; an empty list means legal.

Step by step (`validate`):

1. For each served request: is it waiting now, served only once, and given a route?
2. For each route: at least 1 pair, right start and end, no station twice, at most 4 middle stations, real links, no link shared with its other routes.
3. Do the pairs add up to exactly n?
4. For every link: do the planned pairs fit its capacity?

It does not check the sharing limit (δ): that is the quick planner's own choice. Its error messages use older words: "road" for link and "city" for station.

Line by line:

- line 93: `if len(path) - 2 > win.max_mid[req.id]:`: stations on the route minus the two ends are middle stations; more than 4 means the pair's quality would be too low.
- line 104: `if total != req.n:`: all or nothing. Half an order never counts.
- line 108: `if load > cap:`: more pairs planned over this link than it made.

**model.py: the rule book of the network.**

In one sentence: it builds the grid, the windows, the random requests and each link's capacity.

- `FIG1_CAPACITIES`, `fig1_graph`: the paper's Figure 1 network (for tests).
- `grid`: stations 1 to 9, row by row, 12 links.
- `load_toys`: reads the hand-solved toys from tests/toy_expected.md.
- `windows`, `draw_pairs`: cut 100 slots into 10 windows; pick n (always 2 in our runs).
- `make_requests`: makes the random requests.
- `eligible_windows`, `rho_for`: the windows where a request can still finish, and its priority in each.
- `sample_capacity`: rolls the tries for every link.

Step by step (`make_requests`, for each of 60 requests):

1. Random start station, then a different end station.
2. Arrival slot from random arrival times averaging 2.5, never before slot 1.
3. Slots needed h from 1 to 4; deadline between a + h + 1 and 100; then n.

Line by line:

- line 55: `return [(w, (w - 1) * tc + 1, min(w * tc, T)) for w in range(1, count + 1)]`: window 1 is slots 1 to 10, window 2 is 11 to 20, and so on.
- line 93: `return {w: (i + 1) / len(elig) for i, w in enumerate(elig)}`: with 3 eligible windows the priorities are 1/3, 2/3 and 1. Priority 1 means last chance.
- line 101: `caps[(u, v)] = int(rng.binomial(M, prob))`: for every link, roll 6 dice that each come up with chance q, and count how many worked.

**fidelity.py: the quality limit.**

In one sentence: it turns "each short pair has quality 0.95 and a request needs 0.78" into "at most 4 middle stations".

- `werner_w`: turns quality F into a number w that multiplies at each swap (a standard formula; its name, the Werner model, matters only if asked).
- `path_fidelity`: the quality after joining a number of short pairs.
- `max_intermediate`: the most middle stations that keep quality at or above f.

Step by step (`max_intermediate`):

1. Error if f is 0.25 or less (there would be no limit).
2. Count links up: 5 give 0.781, enough; 6 give 0.746, too low.
3. 5 links means 4 middle stations.

Line by line:

- line 10: `return (4 * F - 1) / 3`: for F = 0.95, w = 0.933.
- line 28: `while path_fidelity(F, links + 1) >= f:`: add a link while the longer route is still good enough.

**sim.py: the clock (the paper's Algorithm 1).**

In one sentence: it plays one run, slot 1 to 100, for one seed and one planner, and records who was served.

- `SimConfig`, `WindowRecord`, `SimResult`: a run's settings, and what is kept per window and per run.
- `make_window_input`: packs one window; tie-break seed = run seed × 1000 + window.
- `check_legal`: stops the run on a planner error or a referee complaint.
- `summarize`: the blocking ratio and Gamma.
- `simulate`: the main function.
- `to_trace`: a replay file of the run, for QuantumLab and the talk.

Step by step (`simulate`):

1. Build the grid and windows. Make the requests with dice set by the seed only.
2. Work out eligible windows, priorities and the middle-station limit.
3. For each window: roll the capacities, list the waiting requests, call the planner, check with the referee, mark who was served.
4. At the end: blocking ratio, Gamma, total seconds, windows that hit the time limit.

Line by line:

- line 97: `capacity = sample_capacity(np.random.default_rng([cfg.seed, 1, w]), graph, cfg.M, cfg.q)`: the dice depend only on the seed and the window, so every planner sees the same link luck.
- line 98: `pending = [r for r in requests if r.id not in placed and w in eligible[r.id]]  # A25`: waiting means not served yet and still able to finish in this window.
- line 101: `check_legal(win, result, w)`: no plan is accepted without the referee.
- line 76: `blocking = (len(requests) - len(placed)) / len(requests) if requests else 0.0`: never served, divided by all requests.

**heuristic.py: the quick planner, the baseline, and our change.**

In one sentence: it serves requests one at a time, most urgent first, by walking greedily to find routes that share no link, then placing the pairs (the paper's Algorithms 2 and 3).

- `build_caps`, `remove_link`, `use_seats`: a working copy of free pairs per link; take used pairs off; drop empty links.
- `bottleneck`: free pairs on the route's thinnest link.
- `best_continuation`, `alpha_scores`, `pick_best`: score each next station; pick the best (ties: lowest number, or seeded dice).
- `greedy_walk`, `find_paths`: one walk from s to d; repeated walks, removing used links so routes share none.
- `choose_split`: how the n pairs go onto the routes, using the sharing limit δ.
- `delta_for`: Part C, our change: δ = 1 on a last chance.
- `request_order`: highest priority, then earlier arrival, then lower id.
- `place_heuristic`: the main function for MP-Heu (several routes) and SP-Heu (one).
- `shortest_paths`, `best_spf_path`, `place_spf`: the fewest-stops baseline SP-SPF: one shortest route, same δ test.

Step by step (`place_heuristic`):

1. Copy the free pairs per link; make tie-break dice.
2. For each request in priority order, find routes that share no link. A walk steps straight to d when d is a neighbour; otherwise it moves to the best-scoring unused neighbour. A dead end ends the search.
3. Drop routes with over 4 middle stations; sort widest first.
4. Pick δ: 2, or 1 on a last chance under the "deadline" rule.
5. One route whose thinnest link has n × δ free pairs takes all n. Otherwise, with splitting on, each route gives its thinnest link divided by δ, rounded down, until n is reached. If not, the request waits.
6. Take the carried pairs off the links. δ is only a test; only real pairs are taken off.

Line by line:

- line 89: `scores[i] = Fraction(min(graph_caps[k][i], beta), hops)`: score = the thinner of (the link to i) and (i's best onward route), divided by the links left to d. Wide and short wins.
- line 132: `if bc >= n * delta:  # A12: first qualifying path takes everything`: one route is enough if its thinnest link has n × δ. With n = 2, δ = 2: 4.
- line 140: `gamma = min(bc // delta, remaining)  # A8: seats consumed = gamma`: thinnest link 3, δ = 2: at most 1 pair. (A pair count, not the Gamma share.)
- line 149: `if policy == "deadline" and rho == 1.0:`: our change. On a last chance the sharing limit is lifted.

**ilp.py: the best-possible planner.**

In one sentence: it writes the window's planning question as equations, and HiGHS, a free solver program, finds the plan with the provably highest score.

- `_make_solver`, `_run`, `_usable`: HiGHS (or CBC, for tests), one processor helper, no "close enough"; label the answer "optimal", "time_limit" or "error".
- `_tie_weights`: tiny points (0.000001 in all) that prefer lower ids among equal-scoring plans.
- `_k_for`: most routes per request, K: by default the fewer links at s or d.
- `solve_arc` and its helpers: the paper's own equations, rules (2a) to (4c). Kept to check the faster form.
- `_candidate_paths`: every route from s to d that repeats no station, has at most 4 middle stations, and uses only links with pairs.
- `solve_path`: what the planners call: K = 1 goes to `solve_single_path`, else `solve_path_general`.
- `solve_single_path`: a smaller one-route version; the general one hit the 60-second limit on some windows, this one answers the same (tested) in under 0.1 s.
- `_canary_drop_capacity`: a test-only switch that removes the capacity rule, to prove the tests notice.

Step by step (`solve_path_general`):

1. Per request, a yes/no switch: served or not.
2. Per candidate route, a yes/no switch (used) and a whole number (pairs on it, 0 to n).
3. Pairs on all routes equal n if served, 0 if not. At most K routes.
4. Per link: one request's routes cross it at most once; all pairs fit its capacity; with δ given, one request uses at most capacity divided by δ (MP-ILP-delta).
5. Score: the served requests' priorities, plus tie points. HiGHS solves within 60 seconds; only a proven best answer is "optimal".

Line by line:

- line 24: `return pulp.HiGHS(msg=False, timeLimit=time_limit, gapRel=0, gapAbs=ABS_GAP, threads=1)`: prove the very best answer, with one helper, so reruns give the same plan.
- line 267: `prob += pulp.lpSum(pi[r.id, p] for p in ids) == r.n * X[r.id]`: served means exactly n pairs.
- line 295: `prob += pulp.lpSum(total) <= win.capacity.get(e, 0)   # (4c)`: all pairs on a link fit in what it made.

**stats.py: the plus-or-minus ranges.**

In one sentence: it gives the average over runs and its 95% range.

- `mean_ci`: average and half-width of the 95% range.
- `paired_diff_ci`: the same for two planners' difference, seed by seed.

Step by step (`mean_ci`):

1. Average the values. With fewer than 2, the range is 0.
2. Divide their spread by the square root of their count.
3. Multiply by the standard 95% factor (2.045 for 30 runs).

Line by line:

- line 17: `sem = float(x.std(ddof=1)) / np.sqrt(len(x))`: how much the average would wobble between batches of runs.
- line 23: `return mean_ci(np.asarray(a, dtype=float) - np.asarray(b, dtype=float), conf)`: subtract seed by seed first; this removes the shared luck.

### Part B in the quantum simulator (partB_qunetsim/)

A qubit is a quantum bit; each half of an entangled pair is one qubit.

**Start-up file: the memory fix.** The file is `partB_qunetsim/__init__.py`. It tells the number-crunching library to use 1 helper per program instead of 28. QuNetSim starts a separate small program for every qubit, and with 28 helpers each (about 1.5 GB) the computer ran out of memory.

**topologies.py: the three test networks.** It builds the chain A-B-C (`chain`), two 3-link routes S-a1-a2-D and S-b1-b2-D (`two_branch`), and the 3 by 3 grid n00 to n22 (`grid`). `build_hosts` creates QuNetSim's one network with a station per name, a connection per link, delay 0 and a 10-second wait limit.

**budget.py: the try budget.**

In one sentence: every link gets M tries per window, each working with chance q, with dice fixed by seed, window and link, so one-route and several-route runs see the same luck.

- `Budget`, `key`: tries left and dice per link; a-b and b-a are one link.
- `new_window`: refill every link to M tries with fresh dice.
- `attempt`, `hop_lands`: one try; keep trying until one works or tries run out.
- `dry_pair`, `dry_request`: the same logic with no simulator, to double-check.

Step by step (`attempt`):

1. Find the link, smaller name first.
2. No tries left: give back "none" (ran dry).
3. Otherwise use one try and draw a number from 0 to 1. Below q means it worked.

Line by line:

- line 24: `self.rngs = {k: np.random.default_rng([self.seed, window, i]) for k, i in self.link_index.items()}`: each link's dice come from (seed, window, link number).
- line 29: `if self.left[k] == 0:`: no tries left on this link this window.
- line 33: `return bool(self.rngs[k].random() < self.q)`: with q = 0.6, a draw of 0.41 works; 0.73 fails.

**delivery.py: building one pair for real.**

In one sentence: it builds one end-to-end entangled pair with real QuNetSim steps, and serves a request as a series of pairs, all or nothing.

- `Delivery`, `RequestResult`: results of a pair and a request, with a reason: "ok", "budget" or "timeout".
- `make_hop_pair`: one short pair on one link.
- `bell_measure`: the swap at a middle station.
- `read_bits`, `swap_and_correct`: swaps along the route, bits to the end, the fix.
- `check_correlation`: measure both ends; a good pair reads the same.
- `deliver_pair`, `serve_request`, `release_all`: one pair; one request; throw away unused qubits.

Step by step (`serve_request` and `deliver_pair`):

1. Deliver the pairs one after another. Each is checked by reading both ends, switching between two kinds of reading (called Z and X), so only a real entangled pair passes every time.
2. On each link, ask the budget for a try. None left: fail ("budget").
3. Make a real short pair with QuNetSim's `send_epr`. Too slow: fail ("timeout"). If the dice said the try failed, discard it and try again.
4. Each middle station measures its two qubits together (the swap) and sends 2 bits to the end.
5. The end applies an X fix, a Z fix, both or neither, depending on the bits.
6. Measure both ends. One failed pair fails the request; delivered pairs are wasted.

Line by line:

- line 46: `q_id, ack = hosts[a].send_epr(b, await_ack=True)`: really make a short pair between neighbours a and b, and wait for the receipt.
- line 60: `q_left.cnot(q_right)`: the swap starts: a two-qubit step, then a turn (H) and two measurements.
- line 97: `z_par ^= bits[0]`: track whether the 1s so far are odd or even in number; odd needs a fix.
- line 112: `return q_src.measure() == q_dst.measure()`: the pair passes if both ends agree.

**routing.py: choosing routes.**

In one sentence: one-route runs use QuNetSim's own router; several-route runs use up to k routes that share no link, with the pairs split evenly.

- `MAX_INTERMEDIATE`: at most 4 middle stations.
- `sp_route`: QuNetSim's default shortest route.
- `k_disjoint_paths`: up to k routes that share no link.
- `make_dispenser`: a routing function with exactly 3 inputs, as QuNetSim requires, that hands out routes in turn.
- `split_pairs`: n pairs split as evenly as possible.
- `crosscheck_native_swap`: QuNetSim's own swapping with our routes installed, pairs one after another (the code cites probe P8).

Step by step (`k_disjoint_paths`):

1. Copy the map without directions (QuNetSim stores each link both ways).
2. Ask NetworkX, a network library, for up to k routes sharing no link.
3. Keep those with at most 4 middle stations; sort shortest first.
4. If none is left, use the single shortest route.

Line by line:

- line 24: `found = list(nx.edge_disjoint_paths(undirected, source, dest, cutoff=k))`: up to k routes that share no link.
- line 52: `base, extra = divmod(n, len(paths))`: 5 pairs on 2 routes: 2 each, 1 left over, so 3 and 2.
- line 66: `net.quantum_routing_algo, net.use_ent_swap = dispenser, True`: install our routes and QuNetSim's swapping (cross-check only).

**analytic.py: the exact answer for the two-branch network.** `p_at_least` is the chance at least m of M tries work; `p_path` multiplies it over a route's links; `p_sp` is one 3-link route with all n pairs; `p_mp` is two routes with half each. Example, n = 4, M = 4: one route needs 4 of 4 tries on every link; two routes need 2 of 4.

**run_partB.py: the Part B runner.**

In one sentence: it lists every Part B run (E1 to E4, 20 seeds), runs up to 3 at once, and writes the results table files.

- Settings: `MAX_WORKERS = 3`, `SEEDS` 1 to 20, `QS` 0.5 to 0.9; `BIG_M = 100` tries in E4, so tries never run out.
- `Task`: one run's settings (experiment, network, SP or MP, k, q, M, n, drop rate, seed, windows, requests per window, wait).
- `tasks_main`: E1 chain (q 1.0, 0.6); E2 two-branch (n 2 and 4, five q, M = 4); E3 grid (M = 6, n 1 to 3, 4 requests per window; SP, MP with k = 2, and k = 3 as an extra).
- `tasks_drops`: E4: QuNetSim message drop 0 to 0.3, q = 1, so only the simulator causes failures.
- `requests_for_window`, `paths_for`: a window's requests; SP gets QuNetSim's route, MP gets `k_disjoint_paths`.
- `run_one`: one run (below).
- `init_worker`, `warm_up`, `run_task`, `run_group`, `kill_pool`: each worker builds one network and makes an untimed first pair; errors are written down, not fatal; every finished run is saved at once to results/partB_partial.jsonl; workers are force-stopped at the end.
- `write_outputs`, `write_analytic`, `smoke`, `crosscheck`, `main`: results files, the exact answers, a tiny test run, the QuNetSim-swap check, and the command-line switches (including `--resume` after a crash).

Step by step (`run_one`):

1. Make the try budget and an identical copy. Seed QuNetSim's loss dice; set its drop rate.
2. For each window, refill both budgets.
3. For each request: choose routes, split pairs, serve it in QuNetSim, and count.
4. With no message loss, replay the request on the copy without QuNetSim and count disagreements. Zero means the simulator used the dice as planned.
5. Give back one row: success rate = served divided by requests.

Line by line:

- line 90: `rng = np.random.default_rng([task.seed, 1000, window])`: grid requests depend only on seed and window, so SP and MP get the same ones.
- line 120: `loads = routing.split_pairs(n, paths_for(task, net, s, d))`: pick routes, share the pairs.
- line 129: `mismatches += int(dry_request(dice_check, loads) != res.served)`: each disagreement with the plain replay adds 1.

**report_partB.py: Part B summary, figure and numbers.** It reads the three Part B results table files and writes results/partB_summary.md (`summary`), figure F3 (`figure`) and report/partB.tex (`macros`). `wilson` gives a 95% range that still works when all runs succeed or all fail; `analytic_check` asks if each exact answer lies inside it.

**Probes (partB_qunetsim/probes/): first-week tests of what QuNetSim can do.** Each prints PASS, FAIL or OBSERVED.

- _common.py: shared helpers (build a network, request and measure a pair, count tries per link, run cases with a time limit).
- p1_chain.py: on A-B-C, 20 Z and 20 X checks test the end-to-end pair.
- p2_routing_hook.py: is an installed routing function really used?
- p3_loss.py: how QuNetSim's loss settings affect pairs and messages.
- p4_metering.py: counts pair tries per link, without editing QuNetSim.
- p5_memory_limit.py: what QuNetSim's stored-pair limit does.
- p6_runtime.py: times 1 to 16 requests in a row; figure F0.
- p7_failure_injection.py: three ways to add our try budget; the third (manual hop-by-hop swaps) is what delivery.py uses.
- p8_concurrency.py: are two requests at the same time safe? (QuNetSim issue 170.)
- run_probes.py: runs each probe separately and stops it if it hangs.

### The experiment scripts (experiments/)

**Start-up file: a label.** The file is `experiments/__init__.py`. One line.

**_bootstrap.py: lets the scripts find the code.** Small helper: adds src/ to the places Python looks for code, and applies the same memory fix.

**methods.py: the list of planners.** `METHODS` names 8 planners with fixed settings: SP-SPF, SP-Heu, MP-Heu (δ = 2), SP-ILP, MP-ILP, and for Part C MP-Heu-d1 (δ = 1 always), MP-Heu-deadline (our change) and MP-ILP-delta (best-possible keeping δ = 2). `ILP_TIME_LIMIT` is 60 seconds per window. Line 22, `"MP-Heu-deadline": partial(place_heuristic, multipath=True, delta=2, delta_policy="deadline"),`, shows our change is the quick planner plus one switch.

**common.py: shared helpers for the scripts.** `load_config` reads a settings file; `calibrated_n_spec` reads the chosen n; `shrink_for_quick` keeps 3 seeds and q 0.5 and 0.9; `make_jobs` and `run_job` make and run one job per setting, seed and planner; `run_pool` runs several at once on different processor cores; `write_csv_atomic` writes to a temporary file and renames it, so a crash never leaves half a file; `run_experiment` does it all.

**run_partA.py: runs Part A.** For `--config` small, load or large, it writes results/partA_small.csv (750 runs), results/partA_load.csv (q = 0.7, 20 to 100 requests) and, for small, replay files in results/traces/ (seeds 0 to 2).

**audit_invariants.py: checks the planners' order in every window.** `AuditPlacer` lets MP-Heu run but also solves MP-ILP-delta, MP-ILP, SP-Heu, SP-ILP-delta and SP-ILP on each window. A violation is a quick plan above the best plan with the same limit, or any best plan above a less limited one. Windows without proven answers count as "inconclusive". Any violation makes it fail. If a quick plan beat the best one, a planner would be wrong.

**run_partC.py: runs our change.** Six planners on the same setup and seeds as Part A, into results/partC.csv; then the verdict in results/partC_verdict.md. The rule, written before the first result: at q = 0.5, MP-Heu minus MP-Heu-deadline at least 0.03, with the lower end of its 95% range above 0.

**analysis.py: the verdict maths.** `paired_difference` (seed by seed), `is_supported` (the pre-written rule), `gap_closed` (share of the quick-to-best gap closed), `verdict_text`.

**calibrate_n.py: picks n.** MP-Heu runs for 16 candidate ranges; the one whose Gamma best matches the paper's Table I wins: uniform:2:2, meaning every request needs exactly 2 pairs. The blocking ratio is held out, so it stays a fair test.

**sensitivity.py: a "what if" study after Part A was frozen.** Two other readings of the paper's request rules; writes results/sensitivity.md and report/sensitivity.tex. Not run by run_all.py.

**outputs.py: the summary and report numbers.** results/partA_summary.md and report/numbers.tex: one named number per result, such as brMPHeuqFive (MP-Heu's blocking ratio at q = 0.5). Nothing typed by hand.

**make_figures.py and make_story_figure.py: the figures.** F1 (blocking ratio), F2 (Gamma), F4 (our change); S0 (the whole study) and report/story.tex (the quality example).

### The one command (run_all.py)

**run_all.py: runs everything in order.** `run_step` runs one script and stops on failure; `run_part_b` runs Part B and its report. `--quick`: 3 seeds, q 0.5 and 0.9, results in results/quick/. `--full`: calibrate, small, load, audit, Part C, Part B, figures, export_story.py (`--with-large` adds the 5 by 5 run).

### Checking tools (tools/)

**check_tracker.py: the lab checklist.** Each item in tracker.yaml has a real check: a file exists, contains text, a command succeeds, a human note, or git shows one file saved before another. It marks PASS, FAIL, TODO or MANUAL and writes .agent/TRACKER_STATUS.md.

**check_runs.py: enough runs.** At least 30 seeds per setting (Part A) or 20 (Part B).

**check_report.py: report length.** 4 to 6 pages, read from the log of LaTeX (the typesetting program that makes the report PDF).

**lint_slop.py: the style rules.** Fails on em dashes, emoji, hype words and some web styling tricks.

**md_to_pdf.py: short Markdown to PDF.** Through LaTeX; prints the page count.

### Talk tools (presentation/tools/)

**export_story.py: every number the talk shows.** It builds presentation/data/story.json only from generated files: the report numbers (`read_macros`), the hero request (`pick_hero`: the lowest-id request in run q = 0.5, seed 0 that SP-Heu turns away and MP-Heu serves), real code excerpts for the v3 talk (`SNIPPETS`), versions, the AI log, and a fingerprint of every input. `--check` only compares.

**snapshot_checklist.py: the checklist for the talk.** From the tracker's last run and git history it writes presentation/data/checklist.json, including proof the Part C prediction was saved before the first result.

**export_script_md.py: the v3 script on paper.** Fills the script's placeholders from story.json into SCRIPT_V3.md (PDF with `--pdf`).

**assets/ (fetch_sources.py, build_procedural.py, clean_and_export.py): 3D model helpers.** Download, build and clean the talk's 3D models in Blender (a free 3D program). Not part of the science.

### QuantumLab tools (quantumlab/tools/)

**check_contrast.py: colour check.** The site's colour pairs must be readable.

**export_data.py: QuantumLab's data.** Runs the real engine for the quick planners, reads the saved replays for the rest, and writes the site's five data files.

### Other small Python files

**quantumlab/py/: the Code Lab.** codelab_adapter.py turns a player's route choice into a planner checked by the referee; templates/, skeletons/ and solutions/ are starting code, blanks and answers.

**docs/img/plain/make_diagrams.py: guide pictures.** Draws the plain guide's diagrams.

### The tests (tests/)

A test is a small program that checks the code gives the expected answer. pytest runs them all.

**Setup**
- conftest.py: the same memory fix for the tests.

**Hand-solved examples**
- test_toys.py: both ILPs match the hand-solved toys, with HiGHS and CBC.
- test_heuristic_toys.py: the quick planner on the same toys.
- test_fig1_example.py: re-traces the paper's Figure 1 example.
- test_fidelity.py: the quality formula gives the paper's limits.

**The best-possible planner is right**
- test_ilp_equivalence.py: on 200 random windows, the fast form equals the paper's form.
- test_bruteforce.py: a try-everything solver agrees with the ILP.

**The quick planner is legal and never wins**
- test_invariants.py: in every window, the quick planner never scores above the best planner with the same limit, and that never scores above the best planner with no limit.
- test_heuristic_invariants.py: every quick plan passes the referee.

**The referee**
- test_core_validate.py: legal plans pass; each kind of illegal plan is caught.

**Planted bugs (canaries)**
- test_canaries.py: broken plans and a solver without the capacity rule are caught.
- test_canaries_engine.py: bugs planted in the engine make a real check fail.

**Model and clock**
- test_model.py: windows, eligibility, priorities, requests, capacity, same dice.
- test_sim.py: same seed, same result; no request served twice.
- test_methods_smoke.py: all 8 planners run.

**Part B**
- test_partB.py: budget, exact formula against random trials, routes, splitting, one real QuNetSim run.
- test_partB_paths.py: on the grid, about half the station pairs get a longer second route.

**The talks and QuantumLab**
- test_presentation.py: the talk's numbers equal a fresh export, the hero is real, files match their fingerprints.
- test_presentation_v3.py: the v3 script follows its rules (12 scenes, 10 minutes, code excerpts match the source).
- test_quantumlab_data.py: the site's data equals a fresh export; its referee matches the Python one.
- test_codelab.py: the Code Lab adapter, templates and solutions behave as promised.
