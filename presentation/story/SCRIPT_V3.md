# How we checked it

Rebuilding a quantum network study, step by step

Panhapiseth Lim, Victor Akinmade, University of Texas of the Permian Basin

## 1. Why we did this

Scene s0, 25 s.

**Remember**: We checked a published idea by rebuilding it and testing one change.

**s0.1**

**On screen**: With AI agents, we rebuilt a published quantum network study and tested one change.

**Say**: A quantum network shares linked qubits between faraway places. A team in Dresden published a way to share them better. With a team of AI agents that we set up and directed, we rebuilt their model on a computer, checked it, tried it in a quantum simulator, and changed one rule. The agents wrote the code; we made the decisions and checked the results. This talk shows exactly how.

**New word**: qubit: the smallest piece of quantum information; a station stores some (two linked qubits, one at each end, make a pair)

**If asked**:
- Q: Which paper? A: Halder, Matus and Fettweis, published at the IEEE GLOBECOM conference: sharing quantum links over several routes at once.
- Q: Is this the same project as the other talk? A: Same project, same numbers. The other talk tells it as a story; this one shows how we did it.

Shot: door: a slow push from the studio entrance to the bench; settles on the paper and the three empty trays before any text.

Notes: Say both names. Point at the three trays: our model, the simulator, our change. That is the whole talk.

## 2. One request, two pairs

Scene s1, 55 s.

**Remember**: A request asks for pairs between two ends; links supply the short pairs that make them.

**s1.1**

**On screen**: Request 9: station 6 needs 2 pairs with station 2.

**Say**: Our model is a small map of 9 stations. Neighbours are joined by links. A request is an order: here, station 6 needs 2 pairs with station 2 before a deadline. It is a real request from our own simulation, and we will follow it.

**New word**: station: a place in the network that stores qubits and can join pairs (our map has 9 stations in a three by three grid)

**New word**: link: a direct connection between two neighbouring stations (station 6 has a link to each of its neighbours)

**New word**: request: an order: one station needs some pairs with another before a deadline (request 9 needs 2 pairs from station 6 to station 2)

**If asked**:
- Q: Is this request from the paper? A: No. It is one of 60 requests in one of our own simulations, picked by a fixed rule in our code.
- Q: Why a grid? A: The paper's small test uses a three by three grid, so we used the same map.

Shot: modelTop: push from the Our model tray down to overhead; stations rise, links light between neighbours, the request card appears at its start station.

Notes: Point at the start station, then the end station.

**s1.2**

**On screen**: Each link makes short pairs. Joining one per link makes one endpoint pair.

**Say**: A link can only make short pairs: two linked qubits, one at each neighbour. To connect the two ends, the request uses a route, a chain of links. Route 6-5-2 has 2 links, so one endpoint pair uses one short pair on each link.

**New word**: short pair: two linked qubits across one link, made by one try that worked; used once, then gone (a link with three short pairs can help three endpoint pairs)

**New word**: route: the chain of links between the two ends of a request (route 6-5-2 has 2 links)

**New word**: endpoint pair: a pair shared by the two ends of a route, made by joining one short pair from every link (on a two-link route, one endpoint pair uses two short pairs)

**If asked**:
- Q: How does a middle station get two qubits? A: Each pair of neighbours makes its own short pairs. A middle station keeps one qubit from each side, so it holds two.
- Q: Can a short pair be used twice? A: No. Joining uses it up. Every endpoint pair needs fresh short pairs.

Shot: modelTop: the route lights; one short-pair bead appears on each of its links; the beads join into one gold arc between the ends.

Notes: Count on the screen: two links, one short pair each, gives one endpoint pair.

**s1.3**

**On screen**: One route not enough? Split the pairs across routes that share no link.

**Say**: Say a request needs three endpoint pairs. The top route can make two, the bottom route only one. Together, three. Each endpoint pair uses one short pair on every link, so that is two links times two, plus two links times one: six short pairs in all. The paper's claim is that splitting like this turns fewer requests away.

**If asked**:
- Q: Why can't the two routes share a link? A: Then we would count that link's short pairs twice. Different requests may share a link; one request's routes may not.
- Q: What did the paper find? A: With its best-possible planners and q of 90%, one route turned away 42% of requests and splitting 27%.

Shot: modelTop: a small two-route example replaces the grid on the tray; six beads count up; then a plate shows the paper's claim with its conditions.

Notes: The paper's numbers are for its best planner at a high chance per try. Never compare them with our quick-planner numbers later.

## 3. What we installed

Scene s2, 45 s.

**Remember**: We connected existing tools with our own model and checking code.

**s2.1**

**On screen**: We got the paper, set up Python 3.11, and shared our code on GitHub.

**Say**: We downloaded the paper from IEEE Xplore through the UTPB library. Our code is in a public GitHub repository, so anyone can get it; the paper itself stays off GitHub for copyright. We used Python 3.11, because the quantum simulator breaks on newer versions, and we pinned every library to an exact version.

**If asked**:
- Q: Why not the newest Python? A: QuNetSim 0.1.3.post1 breaks on Python versions newer than 3.11. It is a known issue in that project.
- Q: Is the paper in the repository? A: No. It is copyrighted, so it stays on our own computers.

Shot: bench: pull back to the whole bench; the paper on its stand, a repository card, and a flat terminal plate with the real setup commands.

Notes: Read the first two commands on the plate: make the Python environment, install the pinned libraries.

**s2.2**

**On screen**: Each tool has one job; code our AI agents wrote connects and checks them.

**Say**: NetworkX draws the map of stations and links. NumPy rolls the dice. PuLP writes the planning question as equations, and a solver called HiGHS finds the best answer. QuNetSim simulates the real quantum steps. The code our AI agents wrote, to our instructions, holds the model, the planners and every check.

**If asked**:
- Q: Did you change QuNetSim? A: No. We installed it as it is and worked around its limits in the project's code, for example by serving requests one after another.
- Q: How would I run it? A: Install the pinned libraries, run the tests, then the quick rerun with 3 seeds. The commands are in the README.

Shot: bench: branches grow from an 'our code' block to five tool blocks, each with a plain job label; the terminal plate stays flat to the camera.

Notes: One job per tool. Do not explain the solver.

## 4. Time, tries and waiting

Scene s3, 70 s.

**Remember**: Requests can wait for another window; short pairs cannot.

**s3.1**

**On screen**: Time moves in slots. Every 10 slots make one window.

**Say**: A slot is one tick of the model's clock; it has no length in seconds. A window is a block of 10 slots. Our simulation lasts 100 slots, so it has 10 windows.

**New word**: slot: one tick of the model's clock; it has no length in seconds (one run has 100 slots)

**New word**: window: a block of slots; fresh short pairs at the start, unused ones thrown away at the end (10 slots make one window, so 10 windows per run)

**If asked**:
- Q: How long is a slot in real life? A: The model does not say. It is a counting unit, like turns in a board game.
- Q: Why use windows at all? A: Quantum memory fades. The paper keeps it simple: a short pair lasts one window, then it is thrown away.

Shot: strip: a locked front view of the time strip; slots light left to right, then settle into groups.

Notes: Point at the gaps between windows.

**s3.2**

**On screen**: Each window, every link gets 6 tries. Each try works with chance q.

**Say**: At the start of each window, every link gets 6 tries to make short pairs. We choose q, the chance that one try works. With q at 50%, about half the tries work, but the dice decide which ones. Unused short pairs are thrown away when the window ends.

**New word**: try: one attempt to make a short pair on one link; it works or it fails (each link gets 6 tries per window)

**New word**: q: the chance that one try works; we choose it (q of 50% means about half the tries work)

**If asked**:
- Q: Do we pick which tries work? A: No. We set the odds, q. The dice decide each try. With q at 50%, a link might get two short pairs in one window and four in the next.
- Q: Why are leftovers thrown away? A: Real memory fades. The model uses a sharp cut-off at the end of each window.

Shot: strip: close on one link of the model under the first window; its tries flip to worked or failed; worked ones become beads; at the window's edge the unused beads fade.

Notes: Say it plainly: we set the odds, the dice decide.

**s3.3**

**On screen**: Requests wait for the next window. Short pairs never do.

**Say**: Request 9 can be served in any of its first 5 windows, before its deadline at slot 45. Each time it is not served, it waits for the next window and its priority climbs. When the quick splitting planner finally serves it, it is window 5, its last chance.

**New word**: priority: how urgent a request is; it climbs each window and is highest on its last chance (request 9 is most urgent in window 5)

**If asked**:
- Q: What carries over to the next window? A: Requests do, if their deadline allows. Short pairs never do, and half an order never counts.
- Q: How does priority climb? A: By an equal step each window, reaching its top value on the request's last chance.

Shot: strip: the request card slides along the strip window by window; its priority badge fills step by step and turns gold on its last window.

Notes: This answers the most common question: requests carry over, short pairs do not.

**s3.4**

**On screen**: One run is the whole simulation. Each model setting gets 30 runs.

**Say**: A run is one full simulation, first slot to last, with its own requests and its own dice. A seed is the number that fixes those dice, so every planner faces exactly the same requests and tries. A setting is one combination of choices, like a planner and a value of q. We ran every model setting 30 times, and every simulator setting 20 times, and took the average.

**New word**: run: one full simulation from the first slot to the last, with its own requests and dice (each model setting has 30 runs)

**New word**: seed: the starting number that fixes a run's dice, so every method gets the same requests and tries (the same seed gives every planner the same dice)

**New word**: setting: one combination of choices we test, such as a planner plus a value of q (quick planner, q of 50%, 60 requests)

**If asked**:
- Q: What did we change between settings? A: The planner, q from 50% to 90%, and the number of requests from 20 to 100.
- Q: Why the same seeds for everyone? A: So a difference comes from the planner, not from easier dice. The seeds are fixed numbers in our settings, not picked after looking.

Shot: strip: the strip folds into one run card; the card fans out into a stack; each card carries its seed number.

Notes: Seed, run, setting: in that order.

## 5. One window, in the code

Scene s4, 65 s.

**Remember**: Every plan passes the same checker.

**s4.1**

**On screen**: Step one: every link rolls its tries and counts what worked.

**Say**: This is our real code. For every link, the computer rolls 6 tries at chance q and counts how many worked. That count is the link's supply of short pairs for this window.

**Code on screen**: `src/qmp/model.py`, lines 98 to 101

**If asked**:
- Q: What does binomial mean in the code? A: A ready-made way to count successes among a fixed number of tries, each with the same chance.

Shot: code: the camera holds still; the code plate sits at screen left; the matching links on the model pulse as the highlighted line is read.

Notes: Read only the highlighted line.

**s4.2**

**On screen**: Step two: who may go now, and who goes first.

**Say**: A request may use a window only if its whole job fits inside that window and before its deadline. Its priority is how far it is through its chances, so requests on their last chance go first.

**Code on screen**: `src/qmp/model.py`, lines 92 to 93

**If asked**:
- Q: What is the Greek letter in the paper? A: Rho. It is the paper's symbol for priority.

Shot: code: same pose; waiting request cards line up beside the model in priority order.

Notes: Keep it short; the idea was shown on the strip.

**s4.3**

**On screen**: Step three: the planner proposes; the checker rejects anything illegal.

**Say**: The planner picks routes and pair counts for the waiting requests. Then one checker re-checks every plan with the same rules: real links only, no link used twice by one request, never more pairs than a link has, and all of an order or none. If a plan breaks a rule, the whole run stops.

**Code on screen**: `src/qmp/sim.py`, lines 100 to 103

**New word**: planner: the code that decides which requests get which routes in a window (we compared five planners)

**New word**: checker: the code that re-checks every plan against the rules and stops the run if one is broken (one checker for all five planners)

**If asked**:
- Q: Does the checker trust the planner? A: No. It re-checks every plan from scratch, for all five planners.
- Q: Has it ever stopped a run? A: In our tests we plant broken planners on purpose, and it stops them. All our planned runs finished, so no real plan broke a rule.

Shot: code: a deliberately illegal plan, one link overbooked, flashes red and is rejected; the legal plan locks in gold.

Notes: This is why we trust the numbers that follow.

## 6. Five planners, one fair test

Scene s5, 70 s.

**Remember**: Every planner faced the same requests and the same dice.

**s5.1**

**On screen**: Five planners, the same requests, the same dice.

**Say**: We compared five planners: a shortest-route baseline; the paper's quick planner, which may split, and our one-route version of it; and a best-possible planner, on one route and split, which finds the plan that serves the most urgent requests in each window. All five get exactly the same requests and tries.

**If asked**:
- Q: Is the best-possible planner perfect? A: It finds the best plan for the current window, by a score that favours urgent requests. It cannot see future windows, so it is not perfect over a whole run.
- Q: What makes the quick planner quick? A: It serves requests one by one in priority order and never goes back. The best-possible planner weighs all the choices together.

Shot: results: five planner cards in a row; one input tray duplicates into five identical copies, one per card.

Notes: Code names under each card: SP-SPF, SP-Heu, MP-Heu, SP-ILP, MP-ILP.

**s5.2**

**On screen**: Splitting turned fewer requests away, for both kinds of planner.

**Say**: With q at 50%, the quick planner on one route turned away 69% of requests; allowed to split, 48%. The best-possible planner: 11% on one route, 7% split. Each bar is the average of 30 runs. Splitting was never worse, and it helped most when tries were scarce or requests were many.

**If asked**:
- Q: Why is the best-possible planner so much lower? A: Partly better choices, and partly because the quick planner keeps a sharing limit. We test that limit in our change.
- Q: Do these match the paper? A: The direction matches. The paper's levels do not: with our guessed request size, our best-possible planners turn away far fewer requests than theirs.

Shot: results: a fixed frontal view; four bars rise in pairs, one route beside split, value labels on plates.

Notes: Never put these next to the paper's numbers: a different planner and a different q.

**s5.3**

**On screen**: We picked 2 pairs per request by matching the paper's split share.

**Say**: The split share is the part of served requests that used more than one route: ten served and three split is thirty percent. The paper never said how many pairs a request needs, so we tried several choices and kept the one whose split share best matched theirs: 2 pairs. We did not tune it on the turned-away numbers.

**New word**: split share: the part of served requests that used more than one route (ten served, three split: a split share of thirty percent)

**If asked**:
- Q: Why does that matter? A: Tuning on the result we report would be unfair. The split share is a different measure, so the comparison stays honest.
- Q: What were the split shares? A: Ours fell from 64% to 33% as q rose; the paper's from 66% to 45%.

Shot: results: ten request tokens, three marked as split; then a small dial settles on the chosen number of pairs.

Notes: The paper calls the split share Gamma.

## 7. How a swap works

Scene s6, 55 s.

**Remember**: The middle station uses up its two qubits to link the outer two.

**s6.1**

**On screen**: A new example: three stations in a row. The middle holds two qubits.

**Say**: Now we leave our model and go into the quantum simulator. This is a separate test with its own requests. Station A shares a short pair with station B, and B shares another with C. So B holds two qubits, one from each pair.

**If asked**:
- Q: How did B get two qubits? A: Each short pair is made between neighbours. B made one with A and one with C, and keeps one qubit of each.
- Q: Does request 9 continue here? A: No. The simulator tests are separate experiments with their own requests.

Shot: sim, then simOrbit: enter the simulator tray; one slow orbit reveals B's two qubits; then hold still.

Notes: Say the word separate.

**s6.2**

**On screen**: B measures its two qubits together; A and C end up linked.

**Say**: This is a swap. B measures its two qubits together. Both short pairs are used up, and A and C are now linked. B sends its two result bits to C in an ordinary message, and C makes a small correction. The code does exactly these steps with QuNetSim's real operations.

**Code on screen**: `partB_qunetsim/delivery.py`, lines 60 to 62

**New word**: swap: a middle station measures its two qubits together so that its two neighbours become linked (B swaps, and A and C end up linked)

**If asked**:
- Q: Is anything sent faster than light? A: No. C needs B's ordinary message before the link can be used.
- Q: Do the old short pairs survive? A: No. Both are used up to make the one longer link.

Shot: simOrbit: B's qubits flash and dim; the two short arcs dissolve; a pulse travels from B to C; C glows; a long arc from A to C appears.

Notes: Swapping builds the link. Using the link later, for example teleporting, is a different step we did not do.

## 8. What the simulator tested

Scene s7, 50 s.

**Remember**: Splitting helped when tries were scarce, but not when messages got lost.

**s7.1**

**On screen**: We set the knobs; the dice decide; we count served requests.

**Say**: In the simulator we chose the map, the tries per link, q, the request size, and one route or split. Here: two separate routes, 4 tries per link, q at 90%, a request for 4 pairs, 20 runs. One route served 31% of requests; splitting served 98%.

**Code on screen**: `partB_qunetsim/budget.py`, lines 28 to 33

**If asked**:
- Q: Why is one route so bad here? A: On one route every single try must work. Worked out with a formula, that is about 28%; the simulator measured 31%.
- Q: Did both get the same dice? A: Yes: the same 20 seeds and the same dice for one route and for split.

Shot: sim: the two-route map with a try counter on each link; counters tick down; the one-route side stalls while the split side completes.

Notes: The formula and the measured value differ a little because runs are random.

**s7.2**

**On screen**: When messages got lost, splitting did worse.

**Say**: In a separate test the simulator drops messages at random, while tries always work and are plentiful. With 10% of messages lost on the grid, one route served 39% of requests and splitting only 28%. Our best guess: the second route is often longer, so more of its messages can be lost.

**If asked**:
- Q: So does splitting help or not? A: It helped when tries were scarce. It hurt when messages were lost. The kind of failure matters.
- Q: How often was splitting worse? A: Across every loss level we tried on the grid, worse in 34 of 60 runs and better in none; the rest were ties.

Shot: sim: the settings plate swaps to 'tries plenty, messages lost'; message pulses vanish part way along the longer route.

Notes: Our best guess is not proven: we did not test it separately.

## 9. Our one-rule change

Scene s8, 60 s.

**Remember**: Lifting the limit on a request's last chance helped; lifting it everywhere helped more.

**s8.1**

**On screen**: The sharing limit: a request may take half a route's weakest link.

**Say**: The paper's quick planner has a sharing limit: one request may take only half of a route's weakest link, rounded down. Say the weakest link has three short pairs and our request needs two. Half of three, rounded down, is one. Not enough for this route alone, so the planner must find another route or turn the request away, even though the short pairs are there.

**Code on screen**: `src/qmp/heuristic.py`, lines 138 to 142

**New word**: sharing limit: the quick planner's rule that one request may take only half of a route's weakest link, rounded down (weakest link three, half rounded down is one)

**If asked**:
- Q: Why have a limit at all? A: It saves room for other requests. The cost is turning some requests away.
- Q: Is the limit in the paper? A: Yes. The paper sets it for its quick planner; it calls it delta.

Shot: change: close on the change tray; the weakest link shows three beads; a translucent limit gauge stops at one; the demand marker sits at two.

Notes: Point at the gauge, then the demand marker.

**s8.2**

**On screen**: Our change: on a request's last chance, lift the limit.

**Say**: Our change is one rule in the code: when a request is on its last chance, the limit is lifted, so it may take the two it needs from the three. Our prediction was committed on Nov 17 19:51, before our first result on Nov 18 13:56: it would cut the share turned away by at least 3% of all requests, with a gain clearly above zero.

**Code on screen**: `src/qmp/heuristic.py`, lines 149 to 151

**If asked**:
- Q: Why write the prediction first? A: So we could not adjust it after seeing the results. The dates are in our project history.

Shot: change: the code plate with its highlighted line; then two date cards slide in, the prediction before the result.

Notes: Read the date cards aloud.

**s8.3**

**On screen**: It worked. Lifting the limit everywhere worked even better.

**Say**: With q at 50%, the quick split planner turned away 48% of requests. With our change, 25%. With no limit at all, 9%, close to the best-possible planner's 7%. So the limit itself was the main cost, and we report both findings.

**If asked**:
- Q: So is your change the best fix? A: No. Lifting the limit everywhere did better in our tests. Our change is a tested idea, not the best method.
- Q: How sure are you? A: Over 30 matched runs, the share turned away fell by between 21% and 24% of all requests.

Shot: results: a fixed frontal view; four bars: the old rule, our change, no limit, best possible.

Notes: Say it proudly: an honest finding beats a flattering one.

## 10. How we checked ourselves

Scene s9, 40 s.

**Remember**: We tested that our tests catch mistakes.

**s9.1**

**On screen**: We checked answers by brute force, with planted bugs, and with an audit.

**Say**: A second program tries every possible answer on small cases, and the solver must agree with it. We plant bugs on purpose to prove our tests catch them. And in every one of 1372 windows we checked, the quick planner scored no higher than the best-possible planner: 0 violations.

**If asked**:
- Q: Does this prove the model is right? A: No. It shows the code follows our rules. Whether the rules match real hardware is a separate question.

Shot: checks: three cards appear over the bench: a brute-force search, a planted bug caught, the audit counter.

Notes: The planted bugs are the strongest point: tests that never fail prove nothing.

**s9.2**

**On screen**: Our checklist: 52 of 54 items are done. 2 are still open.

**Say**: We turned the lab handout into a checklist that a program checks automatically. 52 of 54 items are done. The open ones are named on screen; they need people, not code.

**If asked**:
- Q: Can someone else rerun it? A: Yes. Install the libraries, then one command runs a quick check with 3 seeds. The README has the steps.

Shot: checks: a checklist board with green ticks and the open items named in plain words.

Notes: Read the open items aloud. Do not claim a classmate has rerun it.

## 11. How AI helped

Scene s10, 35 s.

**Remember**: AI helped make and review the work; evidence decided what we kept.

**s10.1**

**On screen**: AI helped build and review; we logged its use and checked what we kept.

**Say**: We used Claude in Claude Code, with three helper roles set up as prompts: a builder, a hostile reviewer, and a showrunner for the talks. We also asked Codex, from OpenAI, for outside critiques. Our AI log records what we asked for, and what we kept, changed or rejected. The lab's rule: we must be able to explain every line.

**If asked**:
- Q: Did AI write the code? A: AI drafted much of the code, tests and text to our instructions. We checked the results, read the code, and logged what we changed or rejected.
- Q: Give an example of a rejection. A: Our first extension idea was rejected after a critical review showed it was true by construction.
- Q: Are the reviewers real people? A: No. They are AI roles. The real checks are the tests, the checker and our own reading.

Shot: log: the bench turns toward the log stand; one real log row moves through asked, made, checked, kept or rejected.

Notes: Say 'we'. Do not invent who did what.

## 12. What held up

Scene s11, 30 s.

**Remember**: The direction held, the paper's levels did not, and our change helped.

**s11.1**

**On screen**: What held up, what did not, and how to rerun it.

**Say**: Three things to remember. Splitting helped in our model, and in the simulator when tries were scarce; on the grid it did worse when messages were lost. Our numbers did not match the paper's levels. And our one-rule change helped, but lifting the limit everywhere helped more. Everything is on GitHub, with one command to rerun. Thank you.

**If asked**:
- Q: What would you do next? A: Run the paper's large network, add swaps that can fail, and have a classmate rerun everything from the README.

Shot: final: a gentle pullback to the whole bench; three finding plates; the repository address and the rerun command; a still final frame.

Notes: Stop talking on the final frame and take questions.

## The whole thing again, short

- A request needs pairs between two stations. Links make short pairs; a route joins one from every link into an endpoint pair.
- Time comes in slots, grouped into windows. Each window, every link gets fresh tries, each working with chance q.
- Leftover short pairs expire when a window ends. Unserved requests wait for their next window, and their priority climbs.
- One run is one full simulation. A seed fixes its dice. Every setting ran many times, with the same seeds for every method.
- Five planners faced the same requests: splitting turned fewer requests away, for the quick planner and the best-possible one.
- In the simulator, a middle station swaps: it measures its two qubits and its neighbours end up linked.
- Splitting helped when tries were scarce, but on the grid it did worse when messages were lost.
- Our change lifts the sharing limit on a request's last chance. It helped; lifting the limit everywhere helped more.
- Checks: a brute-force search, planted bugs, an audit, and one checker for every plan.
- AI drafted and reviewed to our instructions; our log records what we kept, changed or rejected.

## Vocabulary

| Word | Plain meaning | Example |
|---|---|---|
| qubit | the smallest piece of quantum information; a station stores some | two linked qubits, one at each end, make a pair |
| station | a place in the network that stores qubits and can join pairs | our map has 9 stations in a three by three grid |
| link | a direct connection between two neighbouring stations | station 6 has a link to each of its neighbours |
| request | an order: one station needs some pairs with another before a deadline | request 9 needs 2 pairs from station 6 to station 2 |
| short pair | two linked qubits across one link, made by one try that worked; used once, then gone | a link with three short pairs can help three endpoint pairs |
| route | the chain of links between the two ends of a request | route 6-5-2 has 2 links |
| endpoint pair | a pair shared by the two ends of a route, made by joining one short pair from every link | on a two-link route, one endpoint pair uses two short pairs |
| try | one attempt to make a short pair on one link; it works or it fails | each link gets 6 tries per window |
| q | the chance that one try works; we choose it | q of 50% means about half the tries work |
| slot | one tick of the model's clock; it has no length in seconds | one run has 100 slots |
| window | a block of slots; fresh short pairs at the start, unused ones thrown away at the end | 10 slots make one window, so 10 windows per run |
| priority | how urgent a request is; it climbs each window and is highest on its last chance | request 9 is most urgent in window 5 |
| run | one full simulation from the first slot to the last, with its own requests and dice | each model setting has 30 runs |
| seed | the starting number that fixes a run's dice, so every method gets the same requests and tries | the same seed gives every planner the same dice |
| setting | one combination of choices we test, such as a planner plus a value of q | quick planner, q of 50%, 60 requests |
| planner | the code that decides which requests get which routes in a window | we compared five planners |
| checker | the code that re-checks every plan against the rules and stops the run if one is broken | one checker for all five planners |
| split share | the part of served requests that used more than one route | ten served, three split: a split share of thirty percent |
| swap | a middle station measures its two qubits together so that its two neighbours become linked | B swaps, and A and C end up linked |
| sharing limit | the quick planner's rule that one request may take only half of a route's weakest link, rounded down | weakest link three, half rounded down is one |
