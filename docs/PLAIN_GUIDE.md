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
10. The whole thing again, short (section 10).

**Tip.** Do not memorize letters or formulas first. Learn what each thing does, then its name. The technical version of this guide, with the math, is `docs/GUIDE.md`.

## 1. The story in one page

Imagine a small network of 9 stations in a 3 by 3 grid. Neighbouring stations are joined by links.

People send requests like this one, a real request from our own simulation:

**Request 9: station 6 needs 2 entangled pairs shared with station 2, before time slot 45.**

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

**What carries over from one window to the next?**
- Requests do. A request that was not served can try again in a later window, if it can still finish before its deadline.
- Pairs do not. Unused pairs are thrown away when the window ends.
- Half service does not count. A request gets all its pairs in one window, or nothing.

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
| ILP | integer linear program | the best-possible planner |

## 3. What the paper says

**Who and where.** J. Halder, E. Matus and G. Fettweis, "On the concurrent multipath entanglement distribution in quantum networks", IEEE GLOBECOM 2024 (a conference paper).

**The question.** Does splitting a request's pairs over several routes serve more requests than using one route?

**What the paper built.**
1. A model of the network: stations, links, windows, tries, requests with deadlines, priority, and a quality limit on route length.
2. A best-possible planner (the ILP) that finds the best plan for each window.
3. A quick planner (the heuristic) that walks toward the destination one step at a time and splits only when it must, with the sharing limit.

**What the paper claims.** Splitting turns away fewer requests. With its best-possible planners at q = 0.9, it reports 27% turned away when splitting against 42% with one route. It also says the quick planner does about as well as the best-possible one.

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
  - **The surprise:** when the simulator lost 10% of messages on the grid, splitting served 28% and one route 39%. Splitting did worse in 34 of 60 paired runs. A likely reason, not tested separately: the second route is often longer, so it has more chances to lose a message.
- **Checks:** all 32,056 delivered pairs gave matching answers, and the results matched the exact math in 22 of 22 settings.
- **Note:** Part B numbers cannot be compared directly with Part A numbers; it is a separate experiment with different rules.

### Step 5: Part C, our one-rule change (the extension)

**The rule we changed.** The quick planner's sharing limit lets a route give one request at most half its weakest link, rounded down. Our change: on a request's last chance, lift the limit.

**Try the rule yourself.**

| | Old rule | Our rule, on the last chance |
|---|---|---|
| Short pairs on the weakest link | 3 | 3 |
| Pairs the request needs | 2 | 2 |
| Pairs allowed on this route | half of 3, rounded down = 1 | all 3 |
| Result | not enough | served (takes the 2 it needs) |

**How it was done, step by step.**
1. **Agents** researched extension ideas; a critical review rejected the first one (it was true by construction).
2. **We** chose the last-chance rule from their proposals and set the bar before any result: at least 3 percentage points fewer turned away. The prediction was committed on Nov 17 at 19:51.
3. **Agents** wrote the change and its tests, including a planted bug where the planner ignores the limit.
4. **Programs** ran 30 paired runs per setting; the first result came on Nov 18 at 13:56.
5. **We** corrected a draft claim that blamed the gap on greedy search alone.

**Results at q = 0.5** (turned away, lower is better):

| Version of the quick splitting planner | Turned away |
|---|---|
| Old rule | 48% |
| Our change | 25% |
| No sharing limit at all | 9% |
| Best-possible planner | 7% |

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
- Beamer slides (`slides/main.pdf`) and two PowerPoints: `slides/many_roads_or_one.pptx` (the hand-in deck) and `slides/what_we_built.pptx` (titled "What we made with AI agents": our work and the agent team).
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

**The team.**
- **Claude Code** (Claude, by Anthropic) was the lead agent. It wrote plans, split the work into small tasks, did most of the writing of code and documents, ran the checks and reported back.
- **Three helper roles,** each a short written instruction file in `.claude/agents/`. They are instructions, not people.
  - **Builder:** builds one task at a time, tests first, touching only the files the task names.
  - **Hostile reviewer:** can only read. It hunts for mistakes and overclaims and must point to the exact file and line for every finding.
  - **Showrunner:** can only read. It checks each scene of the 3D talks: the script, the time, where each number comes from.
- **Codex** (OpenAI) gave 4 outside critiques in a read-only mode: of our talk screenshots and code (twice), of the plan for the second talk, and of the PowerPoint slides.
- **ChatGPT** made the 49-page study PDF; Claude checked it against the project.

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
- Part B ran all 740 runs but saved nothing (the program waited forever for simulator workers that never stop). Fixed, and everything rerun.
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
| EQSN 0.0.8 | the engine under QuNetSim | Holds the qubits. It starts one process per qubit, which is why Part B uses a lot of memory. |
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
| Find out how QuNetSim picks a route, and whether you can use your own | yes, through its routing hook (tested in probe P2) | done |
| Find which settings QuNetSim offers for loss, noise and memory | documented, with tests (probes P3 and P5) | done |
| Time one run on a 6 to 10 station network | about 1.2 seconds for 16 requests; it grows roughly in a straight line (probe P6) | done |
| (ours) Test link failures and splitting in QuNetSim before relying on them | probes P7 and P8, with saved results | done |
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
| State your prediction before running anything | committed Nov 17 at 19:51; first result Nov 18 at 13:56 | done |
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

## 10. The whole thing again, short

- A request needs pairs between two stations. Links make short pairs; a swap joins them into an endpoint pair.
- Time comes in windows of 10 slots. Every window, each link gets 6 tries, and each try works with chance q.
- Unused pairs expire at the end of a window; waiting requests try again in the next one.
- The paper says splitting serves more requests. Our agents rebuilt the model, and the direction held, but the paper's numbers did not repeat.
- In the simulator, splitting helped when tries were scarce, but did worse when messages were lost.
- Our one-rule change helped; removing the limit everywhere helped more.
- AI agents wrote the code. We directed them, made the decisions and caught their mistakes. Programs checked every result.
- The checklist: 52 of 54 done; a classmate rerun and a new backup video are still open.
