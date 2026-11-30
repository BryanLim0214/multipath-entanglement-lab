# Our project in plain English

For Panhapiseth Lim and Victor Akinmade (UTPB). This guide tells you, in plain words, what the paper says, what we did, every program we used and what each one does, and every item on the checklist the lab asked for. No step assumes you already know the words; each word is explained the first time it appears.

**Who did the work, in one line.** We, the two students, directed the project and made the decisions. AI agents wrote all the code, the tests and most first drafts. Programs (automatic checks) decided whether a result stands. Section 5 explains this in detail.

**Read in this order.**
1. The story in one page (section 1).
2. The words you need (section 2).
3. What the paper says (section 3).
4. What we did, step by step (section 4).
5. How we used AI (section 5).
6. Every program, and what it does (section 6).
7. How the pieces connect (section 7).
8. The checklist the lab asked for (section 8).
9. Questions you may be asked (section 9).
10. Your presentation, slide by slide, as the instructor asked (section 10).
11. Solve the toy networks yourself (section 11).
12. The ILP's rules, one by one (section 12).
13. Why we chose each setting (section 13).
14. Odd things in our plots, and why (section 14).
15. What is new in our work (section 15).
16. Defend your work: hard questions and honest answers (section 16).
17. The whole thing again, short (section 17).

**Tip.** Do not memorize letters or formulas first. Learn what each thing does, then its name. The technical version of this guide, with the math, is `docs/GUIDE.md`.

## 1. The story in one page

Imagine a small network of 9 stations in a 3 by 3 grid. Neighbouring stations are joined by links.

People send requests like this one, a real request from our own simulation:

**Request 9: station 6 needs 2 entangled pairs shared with station 2, before time slot 45.**

![Request 9 on our 3 by 3 grid. The blue and green routes share no link, so the request can split its 2 pairs: one on each.](img/plain/grid_request9.png)

An entangled pair is two linked qubits, one at each end. It is the basic resource of a quantum network. Pairs can only be made across one link at a time, between neighbours. To connect station 6 with station 2, which are not neighbours, the network makes a pair on each link of a route (for example 6 to 5, and 5 to 2) and then joins them in the middle.

Making pairs often fails, and pairs do not last long. So the network cannot serve everyone. Some requests get turned away.

**The paper's question:** if one route does not have enough pairs, does it help to split a request's pairs over several routes at once? For request 9: one pair over the route 6-5-2 and one pair over the route 6-3-2.

**What happened to request 9 in our simulation:**
- The quick planner that may use only one route turned it away every time it tried.
- The quick planner that may split served it on its last chance, with one pair on 6-5-2 and one on 6-3-2.
- The best-possible planners served it earlier.

**Our project, in four sentences.**
1. Our AI agents, directed by us, rebuilt the paper's model on a computer and compared five planners on the same requests (Part A).
2. They tested the same idea in a quantum network simulator called QuNetSim, with real quantum steps (Part B).
3. We changed one rule in the quick planner and tested whether it helped (Part C).
4. Programs checked every answer, and we built a report, slides and two 3D talks to present it.

## 2. The words you need

**Words you will hear and cannot avoid.** They are on the slides and the instructor will use them, so learn these few first:
- **ILP:** the best-possible planner. It finds the best plan for each window by solving a math problem exactly. (It stands for integer linear program.)
- **Heuristic:** the quick planner. A fast rule of thumb that is not always the best.
- **Blocking ratio:** the share of requests turned away. Lower is better.
- **Multipath / single path:** splitting a request's pairs over several routes, or using one route.
- **QuNetSim:** a free program that pretends to be a quantum internet on your computer.
- **Seed:** the starting number that fixes a run's luck. Same seed, same luck.
- **q:** the chance that one try to make a pair works. We choose it.
- **95% interval (error bar):** the range where the true average very likely lies. If two ranges do not overlap, the difference is not luck.
- **README:** the instruction file at the top of the project that says how to install and run everything.
- **Constraint:** a rule the best-possible planner must obey (the instructions use this word).

| Word | Plain meaning | Example with our numbers |
|---|---|---|
| Qubit | The quantum version of a bit. | Each station holds qubits in its memory. |
| Entangled pair | Two linked qubits, one at each end. It carries no message by itself; it is a resource. | Request 9 needs 2 of them between stations 6 and 2. |
| Station | A place in the network that stores qubits and can join pairs. Also called a node. | Our network has 9 stations in a 3 by 3 grid. |
| Link | A connection between two neighbouring stations. Pairs are made across links. | Station 6 and station 5 share a link. |
| Short pair | A pair made across one link, between neighbours. It can be used once. | One short pair on link 6-5. |
| Swap | A middle station joins two short pairs into one longer pair. The two short pairs are used up. | Station 5 joins a 6-5 pair and a 5-2 pair into one 6-2 pair. |
| Endpoint pair | A pair between the two far ends, made by joining one short pair from every link of a route. | One 6-2 pair. |
| Route | A chain of links from one end to the other. | 6-5-2 is a route with 2 links. |
| Splitting (multipath) | Sending a request's pairs over more than one route that share no link. | 1 pair on 6-5-2, 1 pair on 6-3-2. |
| One route (single path) | All of a request's pairs go over one route. | 2 pairs on 6-5-2. |
| Request | An order: "station A needs this many pairs with station B before a deadline". | 60 requests in every run; each needs 2 pairs. |
| Slot | One tick of the clock. It has no length in seconds; it is a counting unit. | One run has 100 slots. |
| Window (a round) | A block of 10 slots. At the start, every link makes fresh pairs. At the end, unused pairs are thrown away. | One run has 10 windows. |
| Try | One attempt to make a pair on one link. | Each link gets 6 tries per window. |
| q | The chance that one try works. We choose it. | q = 0.5 means about half the tries work. |
| Capacity | How many tries worked on a link this window: its short pairs. | 6 tries at q = 0.5 give 3 pairs on average. |
| Planner | The program that decides which requests to serve and over which routes. | Five planners, below. |
| Quick planner | A fast rule of thumb from the paper (called the heuristic). | Decides in about 0.03 seconds per run. |
| Best-possible planner | Finds the best possible plan for each window (called the ILP, the exact planner). | Slower, but never worse within a window. |
| Turned-away share | The share of requests never served. Lower is better. Also called the blocking ratio. | 48% means 48 of every 100 requests were turned away. |
| Split share | Of the requests served, the share that used more than one route. Also called Gamma. | Used to choose how many pairs a request needs. |
| Sharing limit | A rule in the quick planner: a route gives one request at most half its weakest link, rounded down. Also called delta. | Our extension changes this rule. |
| Priority | Requests on their last chance go first. Also called rho. | A request that fits 5 windows gets 1/5, 2/5, and so on up to 5/5. |
| Quality (fidelity) | How good a pair is, from 0 to 1. Every swap lowers it a little. | Fresh pairs 0.95; a request needs at least 0.78, so a route may have at most 4 middle stations. |
| Run | One full simulation from slot 1 to slot 100, with its own requests and its own luck. | Part A: 30 runs per setting. |
| Seed | The starting number that fixes a run's random draws. The same seed gives every planner the same requests and the same luck. | Part A uses 30 seeds; Part B uses seeds 1 to 20. |
| Setting | One combination of choices: a planner, a value of q and a number of requests. | Quick one-route planner, q = 0.5, 60 requests. |

![How a swap works: the middle station B uses up two short pairs to link A and C. B then sends two ordinary bits so C can make a small fix.](img/plain/swap.png)

**What carries over from one window to the next?**
- Requests do. A request that was not served can try again in a later window, if it can still finish before its deadline.
- Pairs do not. Unused pairs are thrown away when the window ends.
- Half service does not count. A request gets all its pairs in one window, or nothing.

![Time in one run: 100 slots, grouped into 10 windows. Pairs are made fresh at the start of each window and thrown away at its end; requests can wait for the next window.](img/plain/windows.png)

**Who decides what?**

| We choose | The dice decide (from the seed) | We measure |
|---|---|---|
| q, the tries per link, the number of requests, the planner, the list of seeds | which tries work, when requests arrive, where they go | the turned-away share (Part A) or the served share (Part B) |

**If you see these letters** in the report or the paper:

| Letter | Full name | What it does |
|---|---|---|
| M | memories | the tries per link per window (6) |
| q | success chance | the chance one try works |
| n | demand | pairs a request needs (2 in our runs) |
| ρ (rho) | priority | last chance goes first |
| δ (delta) | sharing limit | how much of a route one request may take (2 means half) |
| Γ (Gamma) | split share | share of served requests that used several routes |
| BR | blocking ratio | turned-away share |
| ILP | integer linear program: a math problem a computer can solve exactly | the best-possible planner |

## 3. What the paper says

**Who and where.** J. Halder, E. Matus and G. Fettweis, "On the concurrent multipath entanglement distribution in quantum networks", IEEE GLOBECOM 2024 (a conference paper).

**The question.** Does splitting a request's pairs over several routes serve more requests than using one route?

**What the paper built.**
1. A model of the network: stations, links, windows, tries, requests with deadlines, priority, and a quality limit on route length.
2. A best-possible planner (the ILP) that finds the best plan for each window.
3. A quick planner (the heuristic) that walks toward the destination one step at a time and splits only when it must, with the sharing limit.

**What the paper claims.** Splitting turns away fewer requests. With its best-possible planners at q = 0.9, it reports 27% turned away when splitting against 42% with one route. It also says the quick planner does about as well as the best-possible one.

![From our 3D talk: a teaching example of one request split over two routes that share no link (the two gold arcs).](../slides/deck/img_v3/s1.3.jpg)

**What the paper leaves out.** Many details, for example how many pairs each request needs. We had to choose them; there are 27 such choices, all written down in `ASSUMPTIONS.md`.

## 4. What we did, step by step

Each step says who did what. "Agents" means our AI agents (section 5). "Programs" means automatic checks.

### Step 1: Read and plan

- **Agents** read the lab handout, the paper and the source code of QuNetSim, and wrote a plan and notes on the paper.
- **We** approved the plan. A critical review rejected the first extension idea before any work on it.
- **Advisor:** the one-page plan (the scope note) was approved; our record of that approval is in `docs/approvals/scope_approval.md`.

### Step 2: Write down what the paper leaves out

- **Agents** listed every missing detail and proposed a choice for each; **we** kept them. 27 choices, each with a number from A1 to A27, and the code cites the number wherever it uses one.
- The most important one: the paper never says how many pairs a request needs. It was chosen by a fixed rule: the value whose split share matched the paper's best. Answer: 2 pairs. The turned-away share was never used for this choice, so it stays a fair test.

### Step 3: Part A, our own model of the network

- **Agents** wrote the model in Python and five planners:

| Planner | What it does |
|---|---|
| Fewest stops | always takes the route with the fewest links (the lab's baseline) |
| Quick, one route | the paper's quick planner, not allowed to split |
| Quick, split | the paper's quick planner, allowed to split |
| Best-possible, one route | the exact planner, one route only |
| Best-possible, split | the exact planner, allowed to split |

- **Programs** ran every planner on the same requests and the same dice: 30 runs per setting, q from 0.5 to 0.9.
- **Results at q = 0.5** (share turned away, lower is better):

| Planner | Turned away |
|---|---|
| Fewest stops | 68% |
| Quick, one route | 69% |
| Quick, split | 48% |
| Best-possible, one route | 11% |
| Best-possible, split | 7% |

![Our Part A results (figure F1). How to read it: lower is better (fewer requests turned away). Left: from bad links (q = 0.5) to good links (q = 0.9). Right: from few requests to many. Blue = splitting allowed, orange = one route only; dashed = the quick planner, solid = the best-possible planner. The shaded band is the 95% range: where two bands do not overlap, the difference is not luck. 30 runs per point.](../figures/F1_partA_blocking.png)

- **What held up:** splitting turned fewer requests away for both kinds of planner, at every q we tested.
- **What did not repeat:** the paper's levels. At the paper's own setting (best-possible planners, q = 0.9) it prints 42% and 27%; our model turns away almost none (0% and 0%, rounded). Our best guess, tested only after Part A was frozen: the paper may need the pairs in every slot, not once per window; that reading lands much closer. Only the authors' code could confirm it.
- **Also different:** our quick planner is far behind the best-possible one (48% against 7%), not "about as good".

### Step 4: Part B, the quantum simulator

QuNetSim is a free program that pretends to be a quantum internet on your computer: it has stations, qubits, pairs, swaps and ordinary messages.

- **Agents** wrote the experiments. Each pair is built hop by hop with the real quantum steps: make a short pair on each link, the middle station measures its two qubits together (the swap), sends its two result bits to the far end in an ordinary message, and the far end makes a small correction.
- **What we set:** the network (a chain of 3 stations, two branches, and the 3 by 3 grid), tries per link, q, pairs per request, and 20 runs per setting.
- **What the dice decide:** which tries work.
- **What we measure:** the share of requests served.
- **Results:**
  - With tries scarce (4 tries per link, q = 0.9, a request for 4 pairs), splitting served 98% of requests and one route 31%.
  - On the grid with competing requests at q = 0.5: 67% against 58%.
  - **The surprise:** when the simulator lost 10% of messages on the grid, splitting served 28% and one route 39%. Splitting did worse in 34 of 60 side-by-side runs (each with the same luck for both). A likely reason, not tested separately: the second route is often longer, so it has more chances to lose a message.
![Our Part B results in QuNetSim (figure F3). How to read it: higher is better (more requests served); the bars are the 95% range; 20 runs per point. (a) Two separate branches with few tries: splitting wins by far. (b) The grid: splitting still wins. (c) The grid when messages get lost: the blue line (splitting) falls below the orange one.](../figures/F3_partB_success.png)

![From our 3D talk: the swap in the simulator. The middle station measures its two qubits; the two outer stations end up linked.](../slides/deck/img_v3/s6.2.jpg)

- **Checks:** all 32,056 delivered pairs gave matching answers, and the results matched the exact math in 22 of 22 settings.
- **Note:** Part B numbers cannot be compared directly with Part A numbers; it is a separate experiment with different rules.

### Step 5: Part C, our one-rule change (the extension)

**The rule we changed.** The quick planner's sharing limit lets a route give one request at most half its weakest link, rounded down. Our change: on a request's last chance, lift the limit.

**Try the rule yourself.**

![The rule change in pictures: the same route under the old rule and under our rule on a request's last chance.](img/plain/rule_change.png)

| | Old rule | Our rule, on the last chance |
|---|---|---|
| Short pairs on the weakest link | 3 | 3 |
| Pairs the request needs | 2 | 2 |
| Pairs allowed on this route | half of 3, rounded down = 1 | all 3 |
| Result | not enough | served (takes the 2 it needs) |

**How it was done, step by step.**
1. **Agents** researched extension ideas; a critical review rejected the first one (it was true by construction).
2. **We** chose the last-chance rule from their proposals and set the bar before any result: at least 3 percentage points fewer turned away. The prediction was saved in the project's history on Nov 17 at 19:51.
3. **Agents** wrote the change and its tests, including a planted bug where the planner ignores the limit.
4. **Programs** ran 30 runs per setting, with the same luck for every method; the first result came on Nov 18 at 13:56.
5. **We** corrected a draft claim that blamed the gap on greedy search alone.

**Results at q = 0.5** (turned away, lower is better):

| Version of the quick splitting planner | Turned away |
|---|---|
| Old rule | 48% |
| Our change | 25% |
| No sharing limit at all | 9% |
| Best-possible planner | 7% |

![Our Part C results (figure F4). How to read it: on the left, lower is better; green is our rule, purple is no limit at all, solid blue is the best-possible planner. On the right, how much our rule helped at each q; the dashed line is the bar we set before testing. 30 runs per point; bands and bars are 95% ranges.](../figures/F4_partC_extension.png)

- The prediction held: a cut of 23 percentage points (95% interval 21 to 24).
- **The surprise:** removing the limit for everyone did even better. So the sharing limit itself was holding the quick planner back. We report this plainly.

**Percentage points, not percent.** Going from 48% to 25% is a drop of 23 percentage points.

### Step 6: Check everything

- **Brute force:** a second program tries every possible answer on small cases; the best-possible planner must agree.
- **Planted bugs:** the code is broken on purpose in small ways; the tests must fail. Tests that never fail prove nothing.
- **The referee:** every plan is checked against the rules (no link asked for more pairs than it made, and so on). One illegal plan stops the whole run.
- **The audit:** in every one of 1,372 windows checked, the quick planner never scored above the best-possible one: 0 violations.
- **864 automatic tests,** all passing.
- **The checklist:** 52 of 54 items pass; the 2 open ones need people (section 8).
- **What these checks cannot show:** that our rules match real quantum hardware.

### Step 7: Write it up and present it

- A 5-page report in IEEE style (`report/main.pdf`), with every number generated from the results.
- Beamer slides (`slides/main.pdf`) and two PowerPoints: `slides/many_roads_or_one.pptx` (the hand-in deck) and `slides/what_we_built.pptx` (titled "What we made with AI agents": our work and the agent team). **The deck to present** is `slides/final_presentation.pptx`; it follows the instructor's required order (section 10).
- Two live 3D talks in the browser: "Many roads or one?" (open `presentation/index.html`) and "How we checked it" (open `presentation/index.html?v3`), with a printed script in `presentation/story/SCRIPT_V3.md`.
- QuantumLab, an interactive 3D teaching site (not graded).

## 5. How we used AI

**Who did what.**

| We, two students | Our AI agents | Programs (no opinions) |
|---|---|---|
| set the goal and the quality bar | read the paper, the handout and QuNetSim's source code | 864 automatic tests |
| gave the instructions and the rules | wrote all the code and the tests | the referee: rejects any illegal plan |
| approved the plans | ran the experiments and drew the figures | the audit: 1,372 windows, 0 violations |
| made the calls: which idea to drop, what counts as a result, the prediction before any result | drafted the report, the guides, both 3D talks and the slides | the checklist: 52 of 54 pass |
| checked every result and screenshot; kept, changed or rejected | reviewed the work as a hostile reviewer and a showrunner | they decide whether a result stands |

![Who did what: we directed, the AI agents built, and programs judged. Every result came back to us to keep, change or reject.](img/plain/who_did_what.png)

**The team.**
- **Claude Code** (Claude, by Anthropic) was the lead agent. It wrote plans, split the work into small tasks, did most of the writing of code and documents, ran the checks and reported back.
- **Three helper roles,** each a short written instruction file in `.claude/agents/`. They are instructions, not people.
  - **Builder:** builds one task at a time, tests first, touching only the files the task names.
  - **Hostile reviewer:** can only read. It hunts for mistakes and overclaims and must point to the exact file and line for every finding.
  - **Showrunner:** can only read. It checks each scene of the 3D talks: the script, the time, where each number comes from.
- **Codex** (OpenAI) gave 4 outside critiques in a read-only mode: of our talk screenshots and code (twice), of the plan for the second talk, and of the PowerPoint slides.
- **ChatGPT** made the 49-page study PDF; Claude checked it against the project.

![Our AI agent team: the lead agent splits the work among three roles; Codex was an outside critic.](img/plain/agent_team.png)

**How one task went.**
1. **Plan:** a written plan, approved by us.
2. **Build:** builder agents write the code and its tests.
3. **Review:** the hostile reviewer (code and claims), the showrunner (talk scenes), Codex (outside eyes).
4. **Machine checks:** the tests, the referee, the audit, the checklist.
5. **Log:** one row in `AI_LOG.md`: what we asked for, what came back, and our decision (kept, changed or rejected).

**The rules we gave the agents** (quoted from their instruction files).
- "Touch only the files your task names."
- "Never weaken a test to make it pass."
- "Never guess a function name." (Check every library function in its real source code.)
- "If you need a choice that has no A-number, stop and report it." (No silent assumptions.)
- "Numbers come from code in results/." (No typed numbers.)
- "Do not praise." and "Every finding must cite path:line." (For the hostile reviewer.)

**Mistakes we caught** (all recorded in `AI_LOG.md`).
- The report said "solved to optimality", but one planner had hit its 60-second time limit in 193 windows. Now an equivalent model proves every window optimal, and Part A was rerun.
- Part B ran all 740 runs but saved nothing (the program waited forever for helper programs inside the simulator that never stopped). Fixed, and everything rerun.
- An early "go" for QuNetSim was untested; two more tests ran before we relied on it.
- Two teaching comparisons taught something physically false; rewritten.
- A chart on a log scale made steady growth look like it was speeding up; redrawn.

**The AI log in numbers.** 35 rows over 5 working days; 9 of them record a rejection.

**Honest notes.**
- The log summarizes each piece of work; it is not a record of every single message.
- The report's AI statement names only Claude; Codex was used only to critique the talks and the slides.

## 6. Every program, and what it does

### Programs we installed (existing, free)

| Program | Think of it as | What it does in our project |
|---|---|---|
| Python 3.11 | the language | All the experiment code is written in it. We use 3.11 because QuNetSim breaks on newer versions. |
| NetworkX 3.3 | a map-maker for networks | Holds the stations and links; finds routes, and routes that share no link. |
| NumPy 1.26.4 | the dice | Makes the random draws (which tries work, when requests arrive), always from a seed so a run can be repeated exactly. |
| PuLP 2.9.0 | a translator into equations | Writes the planning question as equations for the best-possible planner. |
| HiGHS 1.7.2 | the equation solver | Finds the provably best answer to those equations. A second solver, CBC, double-checks it on the tiny test networks. |
| QuNetSim 0.1.3.post1 | a pretend quantum internet | Part B: makes pairs, does the swap (measure two qubits together), sends the two result bits, applies the correction. |
| EQSN 0.0.8 | the engine under QuNetSim | Holds the qubits. It starts a separate small program for every qubit, which is why Part B uses a lot of memory. |
| SciPy 1.13.1 | the statistics helper | Works out the 95% intervals (the error bars). |
| pandas 2.2.2 | a spreadsheet in code | Reads the results tables and summarizes them. |
| matplotlib 3.8.4 | the chart drawer | Draws figures F0 to F4 and S0. |
| PyYAML 6.0.1 | a settings reader | Reads the settings files and the checklist. |
| pytest 8.2.2 | the test runner | Runs the 864 automatic tests and says pass or fail. |
| LaTeX (MiKTeX) | a typesetter | Turns the report and the Beamer slides into PDFs. |
| Git and GitHub | a time machine and a shared folder | Saves every version of every file, keeps it online, and reruns our checks after every upload (GitHub Actions). |

**For the 3D talks and the decks:**

| Program | Think of it as | What it does |
|---|---|---|
| three.js | a 3D engine for web pages | Draws the 3D scenes of both talks in the browser. |
| GSAP | an animation helper | Moves the camera and the captions smoothly. |
| Tone.js | a music maker for web pages | Plays the first talk's music, made live from our results. |
| Playwright | a robot that uses a browser | Clicks through the talks in a real Chrome browser to check every step and take pictures for the decks. |
| pptxgenjs | a PowerPoint writer | Builds the PowerPoint decks from our data file. |

**AI tools:** Claude Code (the lead agent), Codex (outside critic), ChatGPT (the study PDF). See section 5.

### Programs our agents wrote (the project's own code)

We did not type this code, but you should know what each part does.

**The model** (`src/qmp/`)

| File | Think of it as | What it does |
|---|---|---|
| `model.py` | the rule book of the network | Builds the grid, cuts time into windows, rolls each link's tries, makes the requests, gives each request its priority. |
| `fidelity.py` | the quality calculator | Works out how much quality each swap loses, and so the limit of 4 middle stations. |
| `core.py` | the referee | Checks every plan against the rules and lists anything illegal. |
| `heuristic.py` | the quick planner | The paper's quick rule of thumb, the sharing limit, and our one-rule change (`delta_for`). |
| `ilp.py` | the best-possible planner | Writes each window's planning question as equations (with PuLP) and solves it (with HiGHS). |
| `sim.py` | the clock | Runs window after window: roll the links, ask the planner, check the plan with the referee, record who was served. |
| `stats.py` | the averager | Averages over runs and works out the 95% intervals. |

**Running the experiments** (`experiments/`)
- `calibrate_n.py` chooses 2 pairs per request by the fixed rule in step 2.
- `run_partA.py` runs Part A; `run_partC.py` runs the extension.
- `audit_invariants.py` is the audit: it checks the quick planner never beats the best-possible one in any window.
- `sensitivity.py` tests other readings of the paper, after Part A was frozen.
- `make_figures.py` draws the figures and writes every number the report prints.

**Part B** (`partB_qunetsim/`)
- `topologies.py` builds the three networks inside QuNetSim.
- `budget.py` gives each link its tries per window, with the same dice for one route and for splitting.
- `delivery.py` builds one end-to-end pair hop by hop: make, swap, send the bits, correct, check.
- `routing.py` picks the routes: QuNetSim's own route for one route; ours for splitting (up to 2 routes that share no link).
- `analytic.py` works out the exact answer with math, to check the simulator.
- `run_partB.py` runs the experiments; `report_partB.py` makes the summary and figure F3.
- `probes/` are the week 1 tests of what QuNetSim really does, run before we relied on it.

**Running everything**
- `run_all.py --quick` reruns a small version of everything with 3 seeds (about 40 seconds on our desktop). `run_all.py --full` runs it all.
- `tools/check_tracker.py` runs every checklist item. `tools/lint_slop.py` checks our writing rules. `tools/run_safe.ps1` runs one step at a time and refuses to start when the computer is low on memory.
- `tests/` holds the 864 automatic tests.

**The talks, decks and report**
- `presentation/`: the two 3D talks. `presentation/tools/export_story.py` collects every number from the results into one data file, `presentation/data/story.json`, which the talks and the decks read.
- `slides/`: the Beamer slides and the two PowerPoints, each built by a script in `slides/deck/`.
- `report/`: the 5-page report.
- `quantumlab/`: the interactive teaching site.

## 7. How the pieces connect

![From one command to every number in the report, the talks and the slides.](img/plain/pipeline.png)

1. One command starts everything: `run_all.py --full`.
2. The experiments run and save their results as tables in `results/`.
3. The figure script draws the charts into `figures/` and writes every number the report needs into `report/numbers.tex`.
4. `export_story.py` gathers those numbers into one data file, `presentation/data/story.json`.
5. The report reads its number file; the talks and the decks read `story.json`.

So no result is typed by hand anywhere. Change a result, run the chain again, and the report, the talks and the decks all change together. Tests fail if they ever disagree.

## 8. The checklist the lab asked for

The file `tracker.yaml` lists every requirement from the lab handout, plus some of our own (marked "ours"). A program, `tools/check_tracker.py`, checks each one. **Status: 52 of 54 done.** The 2 open items need people, not code.

### Week 1: getting ready

| What was asked, in plain words | What we did | Status |
|---|---|---|
| Write the paper's ideas in your own words: the network, the requests and the score, both planners, the settings | `docs/paper_notes.md` | done |
| List every missing detail as an assumption you must choose | `ASSUMPTIONS.md`, 27 choices | done |
| Find out how QuNetSim picks a route, and whether you can use your own | yes: it has a plug-in point for our own route choice (checked in our week 1 test P2) | done |
| Find which settings QuNetSim offers for loss, noise and memory | written down and tested (week 1 tests P3 and P5) | done |
| Time one run on a 6 to 10 station network | about 1.2 seconds for 16 requests; it grows roughly in a straight line (week 1 test P6) | done |
| (ours) Test link failures and splitting in QuNetSim before relying on them | week 1 tests P7 and P8, with saved results | done |
| Fix the QuNetSim version in a requirements file | 0.1.3.post1 in `requirements.txt` | done |
| A one-page plan: networks, measures, one extension, what you will cut | `docs/scope_note.md` | done |
| Your advisor approves the plan | recorded in `docs/approvals/scope_approval.md` (our record; the advisor's own reply is not stored) | done |
| No full project code before the approval | checked from the history of the files | done |

### Part A: our model

| What was asked | What we did | Status |
|---|---|---|
| Use NetworkX for the network; capacities, chances and requests as the paper defines; write down silent choices | `src/qmp/model.py` and `ASSUMPTIONS.md` | done |
| Three methods: a shortest-route baseline, the paper's best-possible planner, the paper's quick planner | all three, plus one-route versions: five planners | done |
| Work out the best answer for a tiny network by hand, as an independent check | two tiny networks were worked out step by step, with the AI giving hints, and saved before any planner code existed; a separate program that tries every answer confirmed them | done |
| Confirm the best-possible planner gives that answer | it does, with both solvers | done |
| Confirm the quick planner never beats the best-possible one | the audit: 1,372 windows, 0 violations | done |
| (ours) Planted bugs must be caught by the tests | they are | done |
| At least 30 runs per setting; average with a 95% interval | 30 seeds per setting | done |
| A chart of the turned-away share against load | figure F1, plus the load test | done |
| Compare with the paper's trends and explain differences | `docs/differences_from_paper.md` | done |

### Part B: the simulator

| What was asked | What we did | Status |
|---|---|---|
| Three networks: a chain, two separate branches, a small grid | all three | done |
| A one-route baseline using QuNetSim's own routing | yes | done |
| Your own routing for up to 2 routes, without editing the library | our routing function plugged into QuNetSim's hook | done |
| Set loss or noise with the simulator's settings and write the values down | lost messages from 0 to 30%, plus our try budget | done |
| Record success, quality if available, and time; at least 20 runs per setting | 20 seeds per setting | done |
| A table or chart comparing one route and splitting on at least two networks, and how it differs from Part A | figure F3 and `docs/partB_vs_partA.md` | done |
| If QuNetSim is too slow, tell your advisor early | not needed: reported "go" | done |

### Part C: the extension

| What was asked | What we did | Status |
|---|---|---|
| Pick one extension and agree on it with your advisor in week 1 | in the scope note | done |
| State your prediction before running anything | saved in the project's history on Nov 17 at 19:51; first result Nov 18 at 13:56 | done |
| Compare against the same baselines, with the same seeds and runs | yes | done |
| One chart, and whether the data supports the prediction | figure F4: supported | done |

### Rules for using AI

| What was asked | What we did | Status |
|---|---|---|
| Keep an AI log: what you asked for and what you changed or rejected | `AI_LOG.md`, 35 rows | done |
| Be able to explain every line you hand in and every result | explain-back sheets for weeks 2 to 4 (`docs/explain_back/`) and this guide | done |
| Check how the library behaves in QuNetSim's documentation or source code | `docs/qunetsim_feasibility.md` points to the exact source lines | done |
| Do not paste the paper into tools you are not allowed to use for it | permission recorded in `docs/approvals/scope_approval.md` | done |

**Be ready for this one.** "Explain every line" is a rule of the lab. The agents wrote the code, so section 6 of this guide is how you learn what each part does.

### Quality

| What was asked | What we did | Status |
|---|---|---|
| (ours) No AI-style filler in anything we hand in: no long dashes, emoji or hype words | `tools/lint_slop.py` finds none | done |

### Week 4: what we hand in

| What was asked | What we did | Status |
|---|---|---|
| 3 to 5 result charts | figures F1 to F4 (plus F0 and S0) | done |
| A 4 to 6 page report that says honestly what was and was not reproduced | `report/main.pdf`, 5 pages | done |
| The report follows the outline: paper summary, models and assumptions, Part A, Part B, extension, limitations, AI use | yes | done |
| State the three limits: the model is a simplification; the simulator is a rough check, not real hardware; results depend on the settings we chose | yes | done |
| (ours) A slide deck for the presentation | Beamer slides and two PowerPoints | done |
| Another person can rerun the code from the README (automatic check) | the quick rerun passes (about 40 seconds) | done |
| Another person can rerun the code from the README (a real person) | **not yet: a classmate still has to do it** | open |

### The live talks (all ours)

| What was asked | What we did | Status |
|---|---|---|
| Every number in the talk comes from the results through one data file | yes, through `export_story.py` | done |
| The first talk's script is complete and checked | yes | done |
| The second talk's script is complete and checked | yes | done |
| Every history fact in the talk has a checked source | yes | done |
| The storyboard is the single plan the showrunner checks against | yes | done |
| Every 3D model and texture is free to use and credited | yes | done |
| A PowerPoint to hand in, built from the same data | `slides/many_roads_or_one.pptx` | done |
| A program walks every step of the first talk and checks the layout | 0 problems | done |
| Every step of the first talk runs on both kinds of browser graphics | yes | done |
| The same layout check for the second talk | 0 problems | done |
| The same run-through for the second talk | yes | done |
| A recorded video of the talk as a backup for a weak classroom computer | **not yet: it must be recorded again, because the talk changed** | open |

## 9. Questions you may be asked

Short answers here; the hard questions, with fuller answers, are in section 16.

1. **What did the paper claim?** That splitting a request's pairs over several routes turns away fewer requests, and that its quick planner does about as well as the best-possible one.
2. **Did it hold?** The direction did: splitting turned away fewer requests in our model at every q we tested, and served more in the simulator when tries were scarce. The paper's exact numbers did not repeat, and its quick planner was not as good as it said.
3. **Why are your numbers so much lower than the paper's?** The paper leaves out details that set how busy the network is. Our best guess, tested after Part A was frozen: pairs needed in every slot, not once per window. That reading lands close to the paper, but only the authors' code could confirm it.
4. **What is your extension, and did it work?** On a request's last chance, the quick planner may use a route's whole weakest link. It worked: 48% down to 25% turned away. But removing the limit for everyone did even better (9%), so the limit itself was the problem.
5. **Did AI write your code?** Yes. Our AI agents wrote the code, the tests and most first drafts. We directed the work, made the decisions and checked every result with programs that do not trust the AI, and we logged each decision in `AI_LOG.md`.
6. **How do you know the AI did not make things up?** No number is typed; every number comes from the result files, and tests fail if anything disagrees. The referee, the brute-force check, the planted bugs and the audit all check the answers. We also caught real mistakes (section 5).
7. **What does NetworkX do? PuLP? QuNetSim?** NetworkX holds the map of stations and links and finds routes. PuLP writes the planning question as equations, and HiGHS solves them. QuNetSim pretends to be a quantum internet so we can run real quantum steps.
8. **Do you set the luck?** We set q, the chance a try works. The dice decide which tries actually work, and the seed fixes the dice so every planner faces the same luck.
9. **What is the difference between a run, a seed and a setting?** A run is one full simulation (100 slots). A seed fixes its dice. A setting is one combination of choices (planner, q, number of requests); each setting is run 30 times in Part A, once per seed.
10. **What carries over between windows?** Requests do, until their deadline. Pairs do not. Half service does not count.
11. **Why can't Part A and Part B numbers be compared?** They are different experiments with different rules: Part B picks routes before knowing which tries work, has no best-possible planner, and runs smaller workloads.
12. **What are the limits of your work?** Our model is a simplification (swaps always work, pairs do not fade inside a window). The simulator is a rough check, not real hardware. The results depend on the settings we chose and the 27 assumptions.
13. **What is still open?** A classmate rerunning our code from the README, and a new recording of the backup video.
14. **Can someone else rerun it?** Yes. Install Python 3.11 and the pinned libraries, then run `run_all.py --quick`. The README has the steps.

## 10. Your presentation, slide by slide

The instructor's document (`PresentationInstructions.docx`) asks for a 10 to 12 minute talk, 10 to 14 slides plus backup slides, in a fixed order. Our deck `slides/final_presentation.pptx` follows that order exactly: 14 main slides, then backup slides for questions. Aim for about 45 seconds per slide.

**Slide 1. Title.** **Asked:** project title, names, date, the paper. **On the slide:** "Does splitting the load help? Rechecking a quantum network study", both names, the date, and the paper's full citation.

![What slide 1 looks like.](img/plain/slides/slide01.jpg)
- **Say:** "We rebuilt a 2024 paper that says splitting a request over several routes serves more requests, we checked it in a quantum network simulator, and we tested one change of our own."

**Slide 2. Problem statement.** **Asked:** why people study multipath instead of single path. **On the slide:** Toy 1 drawn as a picture, and the paper's claim.

![What slide 2 looks like.](img/plain/slides/slide02.jpg)
- **Say:** "Pairs can only be made one link at a time, there are only a few per window, and they expire. One route can carry at most its weakest link. Here, a request for 4 pairs cannot fit on any one route, but split 2 and 2 it fits. That is why multipath is studied."

**Slide 3. Paper summary.** **Asked:** in your own words: the network model, the request model, the blocking ratio, the ILP against the heuristic. **On the slide:** four boxes.

![What slide 3 looks like.](img/plain/slides/slide03.jpg)
- **Say:** one or two sentences per box. Network: a grid, a few tries per link per window, pairs expire, routes limited to 4 middle stations. Requests: from, to, how many pairs, a deadline, all or nothing. Blocking ratio: the share never served; lower is better. ILP: the best plan per window, slow; heuristic: a fast rule of thumb with a sharing limit.

**Slide 4. Setup and assumptions.** **Asked:** Part A's network shape (the instructor says topology) and key assumptions; Part B's exact QuNetSim version (pinned means fixed), its network shapes, how splitting over 2 routes was plugged in (k = 2), and the loss settings. **On the slide:** both setups, small drawings of each network, five key assumptions.

![What slide 4 looks like.](img/plain/slides/slide04.jpg)
- **Say:** "Part A is our model on the 3 by 3 grid, 30 seeds per point. Where the paper is silent we wrote the choice down, for example 2 pairs per request. Part B uses QuNetSim 0.1.3.post1 on three networks. Our function picks 2 routes that share no link and plugs into QuNetSim's plug-in point for route choice (its routing hook). QuNetSim's own link loss does not touch entangled pairs, so each link gets a budget of tries; we also tested lost messages."

**Slide 5. Correctness check.** **Asked:** how you checked the ILP on a 4 to 6 station toy network solved by hand, and that the heuristic never beats the ILP. **On the slide:** both toys drawn with their answers, and four checks.

![What slide 5 looks like.](img/plain/slides/slide05.jpg)
- **Say:** "On Toy 1, one route serves 1 request and splitting serves both. On Toy 2, the quality limit rules out the long route, so the answer changes. These answers were worked out step by step before any solver code, with AI hints, and a brute-force program confirms them; our ILP gives the same answers. The heuristic never beat the ILP in any of 1,372 windows."
- **Be ready:** to redo Toy 1 on the board. Section 11 shows you how.

**Slide 6. Main plot (Part A).** **Asked:** blocking ratio against load for single path, ILP and heuristic, 30 seeds or more, means and 95% intervals. **On the slide:** figure F1 (against q and against load), with the run count and interval in the caption.

![What slide 6 looks like.](img/plain/slides/slide06.jpg)
- **Say:** "Lower is better. Blue is multipath, orange single path, dashed the heuristic, solid the ILP. Multipath is lower everywhere. 30 seeds per point; the bands are 95% intervals."

**Slide 7. Comparison with the paper.** **Asked:** do your trends match, and explain any gaps honestly. **On the slide:** what matched, what did not, and a table of other readings of the paper.

![What slide 7 looks like.](img/plain/slides/slide07.jpg)
- **Say:** "The trends match. The levels do not: at q = 0.9 the paper prints 42% and 27%, we get almost zero, because the paper leaves out what sets the load. Reading 'pairs needed in every slot' lands closest. Our heuristic is far behind the ILP, which led to our extension."

**Slide 8. Main plot (Part B).** **Asked:** single path against multipath success on at least two networks, 20 runs or more, with intervals. **On the slide:** figure F3 (two branches, grid, grid with lost messages) and a small table.

![What slide 8 looks like.](img/plain/slides/slide08.jpg)
- **Say:** "On the two branches with few tries, multipath serves 98% against 31%. On the grid, 67% against 58%. But when 10% of messages are lost, multipath does worse: 28% against 39%."

**Slide 9. Part B against Part A.** **Asked:** how the simulator differs from the model, and whether "multipath helps" still holds. **On the slide:** the differences, the verdict, and two real code excerpts.

![What slide 9 looks like.](img/plain/slides/slide09.jpg)
- **Say:** "The simulator picks routes first and then the dice decide, links share a try budget, and messages can be lost, so only the direction compares. Multipath helps when capacity is short, but not when messages are lost."

**Slide 10. Extension and hypothesis.** **Asked:** which extension, and the exact hypothesis written before running. **On the slide:** the rule, a worked example, the real code, and the hypothesis quoted from `docs/scope_note.md` with its date.

![What slide 10 looks like.](img/plain/slides/slide10.jpg)
- **Say:** "The paper's heuristic lets a request take at most half a route's weakest link. Our change: on a request's last chance, lift that limit. We wrote the prediction down before any result: at least 3 percentage points fewer turned away at q = 0.5."

**Slide 11. Extension result.** **Asked:** the result against the same comparison planners (baselines), seeds and runs. **On the slide:** figure F4, a bar chart, the verdict.

![What slide 11 looks like.](img/plain/slides/slide11.jpg)
- **Say:** "Supported: from 48% down to 25% turned away, a cut of 23 points. The surprise: no limit for everyone was even better, 9%, almost the ILP's 7%. So the limit itself was the cost."

**Slide 12. Limitations.** **Asked:** what was and was not reproduced; the model is a simplification; QuNetSim is only a rough check, not real hardware; the conclusions depend on your networks and settings. **On the slide:** a table and three boxes, one per required statement.

![What slide 12 looks like.](img/plain/slides/slide12.jpg)
- **Say:** read the four points; they are required. Then name the open questions.

**Slide 13. AI use and reproducibility.** **Asked:** how you used AI, one concrete example you checked, corrected or rejected against QuNetSim's code or your toy case, and that another person can reproduce your plots from the README. **On the slide:** how we used AI, the QuNetSim example, the README commands.

![What slide 13 looks like.](img/plain/slides/slide13.jpg)
- **Say:** "AI agents wrote our code, tests and plots and drafted our writing; we directed the work, made the decisions and checked everything. Example: the AI's plan used QuNetSim's built-in link loss; a test against QuNetSim's installed code showed it never touches entangled pairs, so we rejected it and built our own try budget. Anyone can rerun everything with the commands on screen."
- **Before the talk:** ask a classmate to follow the README and rerun it. The slide says this is still to be confirmed until it is done.

**Slide 14. Questions.** Three findings, the project's web address, and the tools we used. Then take questions; the backup slides cover the ILP's rules, the settings, the odd points in the plots, how we chose 2 pairs, the AI team, the real code and the test output.

![What slide 14 looks like.](img/plain/slides/slide14.jpg)

## 11. Solve the toy networks yourself

The lab asks you to work out the best answer for a tiny network by hand and check that the ILP gives the same answer. Our answers were worked out step by step with the AI giving hints, saved before any solver code existed, and checked by a brute-force program. Practice the steps below once on paper so you can do them in front of the class.

**Words you need here.** **Capacity** is the number of pairs a link has this window. A route's **bottleneck** is its smallest capacity: the most pairs that route can carry. A request is served only if it gets all its pairs. The score is the sum of the priorities of the served requests.

### Toy 1: is splitting needed?

**The network.** Five stations. The links and their pairs: 1-2 has 2, 2-5 has 2, 1-3 has 2, 3-5 has 2, 1-4 has 1, 4-5 has 1. Two requests, both from station 1 to station 5, both priority 1: r1 needs 4 pairs, r2 needs 1 pair.

![Toy 1. Left: the network; the numbers are each link's pairs. Right: the best plan.](img/plain/toy1.png)

**Step 1. List the routes from 1 to 5.** There are three: 1-2-5, 1-3-5 and 1-4-5.

**Step 2. Find each route's bottleneck.** 1-2-5: the smaller of 2 and 2, so 2. 1-3-5: 2. 1-4-5: 1.

**Step 3. One route only.** r1 needs a route with at least 4: none has it, so r1 is turned away. r2 needs 1: any route works. Score: 1.

**Step 4. Splitting allowed.** Put 2 of r1's pairs on 1-2-5 and 2 on 1-3-5. Put r2 on 1-4-5. Check every link: no link is asked for more than it has. Both requests are served. Score: 2. This is the best possible, because only 5 pairs can leave station 1 (2 + 2 + 1) and the two requests need exactly 5.

**Step 5. The quick planner, with its sharing limit.** A route may give one request at most half its bottleneck, rounded down: 1-2-5 gives 1, 1-3-5 gives 1, 1-4-5 gives 0. That is 2 in total, less than r1's 4, so r1 is turned away. For r2 on one route, the planner wants a bottleneck of at least 1 × 2 = 2: route 1-2-5 has it, so r2 is served. Score: 1, which is below the ILP's 2, as it must be.

**What Toy 1 proves.** Splitting can serve requests that one route cannot, and the sharing limit makes the quick planner worse than the ILP.

### Toy 2: does the quality limit bite?

**The network.** Six stations. A short top route 1-2-3 with 3 pairs on each link, and a long bottom route 1-4-5-6-3 with 2 pairs on each link. Fresh pairs have quality 0.95; a request needs at least 0.85. Two requests from 1 to 3: rA needs 4 pairs (priority 1), rB needs 3 pairs (priority 0.5).

![Toy 2: the long route breaks the quality limit, so only the short route can be used.](img/plain/toy2.png)

**Step 1. Work out how long a route may be.** Each link a pair crosses lowers its quality. The formula we use turns quality into a number w = (4 × 0.95 − 1) / 3 = 0.933. A route of L links keeps enough quality while w multiplied by itself L times is at least (4 × 0.85 − 1) / 3 = 0.8.
- 3 links: 0.933 × 0.933 × 0.933 = 0.813, at least 0.8, so it is fine.
- 4 links: 0.759, below 0.8, so it is too long.

So a route may have at most 3 links, which is at most 2 middle stations.

**Step 2. Which routes are allowed?** The short route 1-2-3 has 2 links: allowed. The long route 1-4-5-6-3 has 4 links: not allowed.

**Step 3. Serve what fits.** Only the short route is left, with 3 pairs. rA needs 4: turned away. rB needs 3: it fits exactly. Score: 0.5.

**Step 4. Why this is a good test.** Without the quality limit, rA could split over both routes (2 + 2, or 3 + 1) and be served for a score of 1.0, leaving too few pairs for rB. So if the code forgot the quality limit, it would give 1.0 instead of 0.5, and the test would catch it.

**Step 5. The quick planner.** It also drops the long route. rA: one route needs 4 × 2 = 8 pairs (it has 3), and the sharing limit allows only half of 3, rounded down, which is 1. Turned away. rB: needs 3 × 2 = 6 on one route, or 3 under the limit; it gets 1. Turned away. Score: 0, below the ILP's 0.5.

**What Toy 2 proves.** The quality limit, the priority weighting and the sharing limit all work as they should.

**Where these live.** The answers and hints are in `tests/toy_expected.md`; `tests/test_toys.py` checks that the ILP gives them with both solvers; `tests/test_bruteforce.py` checks the solver against a program that tries every answer.

## 12. The ILP's rules, one by one

The instructions say you must be able to explain every ILP constraint (each rule the best-possible planner must obey). Here they are in plain words, with the labels the paper and our code use (`src/qmp/ilp.py`).

| Rule | Plain words |
|---|---|
| Goal | Serve as many requests as possible, each counted by its priority (a request on its last chance counts most), plus a tiny tie-breaker so the answer is always the same. |
| (2a) path flow | A route used by a request leaves the source once, arrives at the destination once, and does not break in the middle. |
| (2b) and (2c) served | A request counts as served only if it uses at least one route, and it may use at most K routes. |
| (2e) and (2f) route-length limit | Mark each middle station a route passes; a route may pass at most I of them (I comes from the quality limit, 4 in our runs). |
| (3a) and (3b) all or nothing | Pairs may go only on routes in use, and a served request gets exactly n pairs in total. |
| (4a) and (4b) pairs on each link | On every link a route uses, count the pairs that route carries. (This is a standard way to keep the problem in a form the solver can handle.) |
| (4c) capacity | All requests together never use more pairs on a link than it made this window. |
| A7 no shared links | The routes of one request share no link. |

**If asked "which rule (constraint) matters most?"** Capacity (4c) and all-or-nothing (3b): together they are what make splitting useful.

## 13. Why we chose each setting

| Setting | Value | Why |
|---|---|---|
| Network, requests, tries, windows, quality | 3 by 3 grid, 60 requests, 6 tries, 10 windows of 10 slots, 0.95 and 0.78 | The paper's own small setup, so we can compare with it. |
| Link quality q | 0.5 to 0.9 | The paper's range. |
| Pairs per request | 2 | The paper never says. We picked the value whose split share matched the paper best, and never looked at blocking while choosing. |
| Load range | 20 to 100 requests, at q = 0.7 | From light to heavy around the paper's 60, at a middle q; the lab asks for blocking against load. |
| Seeds | 30 in Part A, 20 in Part B | The lab's minimums (the paper used 10), the same seeds for every method. |
| Part B tries per link | 4 on the two branches, 6 on the grid | Few enough that capacity is short, which is where splitting can matter. |
| Lost messages | 0, 0.1, 0.2, 0.3 | Enough loss to see failures; with q = 1, so only lost messages cause them. |
| Part B networks | chain, two branches, 3 by 3 grid | The lab's list; QuNetSim is slow (a separate small program for every qubit), so the networks stay small. |

## 14. Odd things in our plots, and why

- **Fewest stops and the quick one-route planner almost match** (68% and 69% at q = 0.5). The gain comes from being allowed to split, not from choosing routes cleverly.
- **The ILP's split share is not smooth.** Many plans are equally good; which one the solver returns decides how often it splits.
- **The heuristic is far behind the ILP.** The ILP forced to keep the sharing limit turns away 18%, the heuristic without the limit 9%, against 48% with both. The limit is most of the cost.
- **On the two branches, single path and multipath tie exactly under lost messages.** Both routes have 3 links and the same seed loses the same messages.
- **No limit at all can match the ILP over a whole run.** The ILP is only the best within each window, not over the whole run.
- **Our rule helps less as q rises.** With good links, few requests reach their last chance.
- **Multipath loses under lost messages on the grid.** Likely because the second route is often two links longer, so more messages can be lost; we did not test this separately.

## 15. What is new in our work

The paper gave the idea and the two planners. These parts are ours:
1. **An independent rebuild from the text alone,** with every missing detail written down (27 assumptions) and cited in the code, compared only with numbers the paper prints.
2. **Seven slips in the paper,** found by redoing its worked example step by step.
3. **A diagnosis of the heuristic's gap:** the sharing limit and the greedy walk are cheap alone but costly together.
4. **An explanation for the level gap,** tested after Part A was frozen: reading "pairs needed in every slot" lands close to the paper.
5. **A quantum-simulator check with real swap steps,** an exact-math check of the simulator, and a result the paper does not cover: splitting stops helping when messages get lost.
6. **An extension whose prediction was written down before any test,** whose honest answer is "the limit itself is the cost", not just "our rule wins".
7. **A way of working with AI that does not trust the AI:** written roles and rules for the agents, and programs (tests, a referee, brute force, planted bugs, an audit, a 54-item checklist) that decide whether a result stands.
8. **Presentation tools from the same data:** two 3D talks and the decks read every number from one data file, so they cannot drift from the results.

## 16. Defend your work: hard questions and honest answers

Answer in your own words; these are the facts behind each answer. If you do not know something, say so and say what you would check. That is always better than guessing.

1. **"Did AI do all the work?"** AI agents wrote the code and the first drafts. We set the goal and the rules, approved the plans, made the decisions (which reading of the paper, which extension, the bar for success), and checked every result with programs that do not trust the AI. Every decision is in `AI_LOG.md`, including 9 times we rejected AI work.
2. **"How do we know your code is right?"** Five independent checks: the toy networks (section 11), a brute-force program that tries every answer, bugs planted on purpose that the tests must catch, an audit of 1,372 windows where the heuristic never beat the ILP, and the ILP proving its answer optimal in all 750 runs. In Part B, the simulator matched exact math in 22 of 22 settings.
3. **"Your numbers do not match the paper. Did you make a mistake?"** The trends match; the levels do not. The paper leaves out details that set how busy the network is. We tested other readings after Part A was frozen, and reading "pairs needed in every slot" lands close to the paper. Under every reading, splitting never turns away more. We kept the reading we chose before seeing any results, so we did not tune toward the paper.
4. **"Isn't choosing 2 pairs per request tuning to get the answer?"** No. The paper never gives the number. We chose it by one fixed rule: the value whose split share matched the paper best. We never looked at the blocking ratio while choosing, so blocking stays a fair test.
5. **"Your heuristic is much worse than the ILP. Is that a bug?"** The audit shows it never beats the ILP in any window, which a buggy planner could easily do. The gap has a cause we measured: the ILP forced to keep the sharing limit turns away 18%, the heuristic without the limit 9%, against 48% with both. The limit is most of the cost, which is what our extension tested.
6. **"Why not use QuNetSim's own loss setting?"** Our week 1 tests showed its link loss never touches entangled pairs, its drop rate also loses ordinary messages, and faults injected into its own swap crash it. So each link gets a budget of tries. We still ran its drop rate as a separate test, and that is where multipath lost.
7. **"Why does Part B serve requests one after another?"** Sending several at once mixed up qubits in QuNetSim (a known issue, number 170), and 4 requests at once failed now and then with no speed-up. The lab allows sequential requests.
8. **"Can you compare Part A and Part B numbers?"** No. They are different experiments with different rules. Only the direction compares: multipath helps when capacity is short.
9. **"What do the shaded bands and error bars mean?"** They are 95% confidence intervals: the range where the true average very likely lies, given our runs. Where the bands do not overlap, the difference is very unlikely to be luck.
10. **"What are paired seeds, and why use them?"** A seed fixes the random draws. Every method gets the same seeds, so the same requests and the same luck. Any difference between methods then comes from the method, not from luck.
11. **"Are 30 runs enough?"** It is the lab's minimum (the paper used 10), and the intervals are narrow: about plus or minus 2 percentage points at q = 0.5.
12. **"Isn't your extension obvious?"** We wrote the prediction down before running it, and the result surprised us: removing the limit for everyone did even better. So the deadline was not what mattered; the limit itself was the cost. That is a finding, not an obvious result.
13. **"Why does multipath lose when messages are lost?"** Our best guess: on the grid the second route is often two links longer, so it has more chances to lose a message. We did not test this separately, and we say so.
14. **"Why didn't you run the paper's large setup?"** We put our time into the small setup with 30 seeds and into Parts B and C. The large setup is configured but not run.
15. **"Could someone else reproduce your plots?"** Yes: the README has the commands, the quick rerun is checked automatically, and `run_all.py --full` regenerates every plot. Ask a classmate to try it before the talk so you can say it was confirmed.
16. **"Explain this line of code."** Section 8 explains every file in plain words, and the backup slides show each code excerpt with a one-line explanation beside it.
17. **"What would you do next?"** Test whether saving pairs for later helps when pairs last longer than one window; test the longer-route explanation for message loss; run the large setup; and compare against the authors' code if they share it.

## 17. The whole thing again, short

- A request needs pairs between two stations. Links make short pairs; a swap joins them into an endpoint pair.
- Time comes in windows of 10 slots. Every window, each link gets 6 tries, and each try works with chance q.
- Unused pairs expire at the end of a window; waiting requests try again in the next one.
- The paper says splitting serves more requests. Our agents rebuilt the model, and the direction held, but the paper's numbers did not repeat.
- In the simulator, splitting helped when tries were scarce, but did worse when messages were lost.
- Our one-rule change helped; removing the limit everywhere helped more.
- AI agents wrote the code. We directed them, made the decisions and caught their mistakes. Programs checked every result.
- The checklist: 52 of 54 done; a classmate rerun and a new backup video are still open.
