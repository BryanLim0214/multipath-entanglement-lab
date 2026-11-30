# Our project in plain English

For Panhapiseth Lim and Victor Akinmade (UTPB). Everything you need to understand our project, give the talk and answer questions, in plain words. Read sections 1 to 6 to understand it, 7 to give the talk, 8 to 11 to defend it, and 12 to check yourself.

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
| Part A: model with NetworkX; three methods; tiny networks solved first; quick never beats best; 30 runs; a chart | all done; figure F1 |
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
