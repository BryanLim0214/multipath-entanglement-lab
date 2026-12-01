# Our project in plain English

For Panhapiseth Lim and Victor Akinmade (UTPB). This guide explains the whole project in plain words, so you can understand it, present every slide and answer questions. Read sections 1 to 3 first (the project, the words, the hard ideas with pictures). Section 8 shows how to solve the two toy networks step by step, then how to work out every other number by hand (H1 to H11). Section 9 covers the explainer film and every slide: what is on it, what to say and what you may be asked. Section 13 is a quiz to test yourself. Section 14 goes through all 54 checklist items: what each means, the proof, and where this guide teaches it.

**Who did the work.** We, the two students, directed the project and made the decisions. AI agents wrote the code, the tests and most first drafts. Automatic checks decided whether a result stands.

## 1. The whole project on one page

Imagine 9 stations in a 3 by 3 grid. Neighbouring stations are joined by links. A **request** asks for some entangled pairs between two stations before a deadline. An **entangled pair** is two linked qubits, one at each end: the basic resource of a quantum network.

A pair can only be made across one link, between neighbours. To connect two far stations, the network makes a pair on every link of a **route** and joins them at the middle stations. Making pairs often fails, and pairs do not last, so some requests get turned away.

**The paper's question:** if one route does not have enough pairs, does it help to **split** a request over several routes that share no link?

![Request 9, a real request from our runs: station 6 needs 2 pairs with station 2. Splitting puts one pair on the blue route and one on the green route.](img/plain/grid_request9.png)

**What we did, in four lines.**
1. Our AI agents, directed by us, rebuilt the paper's model and compared five planners on the same requests (Part A).
2. We checked the idea in a quantum network simulator called QuNetSim (Part B).
3. We changed one rule and tested it, with our prediction written down first (Part C).
4. Automatic checks tested every answer; we made a report, slides, two 3D talks and a 9-minute explainer film to play before the talk.

**The numbers to remember**

| What | Number |
|---|---|
| The paper's claim (its best planner, good links, q = 0.9) | 27% turned away when splitting, 42% with one route |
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
- **95% range (error bar, band):** where the true average very likely lies. If two ranges do not overlap, the difference is not luck.
- **Constraint:** a rule the best-possible planner must obey.

**The other words, with our numbers**

| Word | Plain meaning | Our numbers |
|---|---|---|
| Station | a place in the network that holds qubits | 9 in the grid |
| Link | a direct connection between two neighbouring stations | 12 in the grid |
| Route | a chain of links from the start station to the end station | at most 5 links |
| Short pair | an entangled pair made across one link; used once | |
| Swap (join) | a middle station joins two short pairs into one longer pair | both short pairs are used up |
| Slot | one tick of the clock | 100 per run |
| Window | a block of slots; fresh pairs at the start, leftovers thrown away at the end | 10 slots each, 10 per run |
| Try | one attempt to make a short pair on one link | 6 per link per window |
| Run | one full simulation, slot 1 to 100 | 30 per setting (Part A), 20 (Part B) |
| Setting | one choice of planner, q and number of requests | |
| Priority | how urgent a request is; 1 means its last chance | |
| Sharing limit | the quick planner lets a route give one request at most half its weakest link | our change lifts it |
| Quality (fidelity) | how good a pair is; every swap lowers it a little | so a route may have at most 4 middle stations |

## 3. Hard ideas, made easy

These are the ideas that are easiest to get wrong. Each one has a picture, the place where people usually get stuck, and a question to check yourself.

### 3.1 Links, short pairs and end-to-end pairs

- A **link** is like a road between two neighbouring stations.
- In each window, every link gets **6 tries**. Each try works with chance **q**. Every try that works gives one **short pair** across that link.
- A request between two far stations needs **end-to-end pairs**. One end-to-end pair is built from **one short pair on every link of its route**, joined at the middle stations.
- So a route with 2 links uses 2 short pairs for each end-to-end pair. Request 9 needs 2 pairs over 2-link routes: that uses 4 short pairs in total.
- Another example: a request for 3 pairs, split 2 over one 2-link route and 1 over another 2-link route, uses 2 × 2 + 1 × 2 = **6 short pairs**.

**Where people get stuck:** a link, a short pair and a request are three different things. The link is the road. A short pair is one usable "trip" on that road in this window. A request is an order for end-to-end pairs.

**Check yourself:** a route has 3 links. How many short pairs does it use to deliver 2 end-to-end pairs? (Answer: 6, because each pair uses one short pair on each of the 3 links.)

### 3.2 The swap: how a middle station joins two short pairs

![How a swap works. B holds one qubit of each short pair; measuring them together uses both up and links A with C. B then sends 2 ordinary bits so C can make a small fix.](img/plain/swap.png)

- Station B sits between A and C. The short pair A-B leaves one qubit at B. The short pair B-C leaves another qubit at B. **That is how B holds two qubits.**
- B measures its two qubits together. This uses up both short pairs, and A and C end up sharing one longer pair.
- B sends 2 ordinary bits (a normal message) to C, and C makes a small fix depending on those bits.
- Every swap lowers the pair's quality a little (section 3.7).
- In Part B, QuNetSim does these steps for real, one by one.

**Where people get stuck:** nothing travels from A to C. The swap links them without sending a qubit the whole way.

**Check yourself:** after the swap, can B use its two qubits again? (Answer: no, the measurement used them up.)

### 3.3 The weakest link: how much one route can carry

![How to find a route's weakest link, and why it caps the route.](img/plain/weakest_link.png)

**How to find it, in two steps:**
1. Write down the number of short pairs on each link of the route.
2. Take the **smallest** number. That is the weakest link, and it is the most end-to-end pairs this route can carry.

**Why:** every end-to-end pair uses one short pair on **every** link of the route. In the picture, each pair takes one from 5, one from 2 and one from 4. After 2 pairs, the middle link is empty, so a third pair cannot be built, even though the other links still have pairs left.

**Where people get stuck:** it is not the sum of the numbers (5 + 2 + 4) and not the average. It is the smallest one, like a chain that breaks at its weakest link.

**Check yourself:** a route has links with 3, 6 and 4 pairs. How many end-to-end pairs can it carry? (Answer: 3.)

### 3.4 Splitting: routes that share no link

- A request that needs more pairs than any single route can carry may **split** its pairs over several routes.
- The routes must **share no link**. Then each link's pairs are counted once, and the routes do not take pairs from each other.
- Splitting adds the routes together: if route A carries 2 and route B carries 2, the request can get 4.
- Several **different requests** may still use the same link. Then they share that link's pairs, and the total they use can never be more than the link has.

**Where people get stuck:** "share no link" is about the routes of one request. Two different requests may share a link; they just cannot use more pairs than it has.

**Check yourself:** route A carries at most 2 and route B at most 1, and they share no link. What is the most a split request can get? (Answer: 3.)

### 3.5 Time: slots, windows and runs

![Time in one run: 100 slots in 10 windows. Pairs are made fresh at the start of each window and thrown away at its end. A request that was not served waits for the next window, until its deadline.](img/plain/windows.png)

- **Slot:** one tick of the clock. **Window:** 10 slots. **Run:** 100 slots, so 10 windows.
- At the start of every window, every link makes fresh short pairs (6 tries each).
- At the end of every window, unused pairs are thrown away. **Pairs never carry over.**
- A request that was not served **does** carry over: it waits and tries again in the next window, until its deadline.
- **All or nothing:** a request gets all its pairs in one window, or nothing. Half an order does not count.

**Where people get stuck:** "fresh pairs each window" means the network starts every window from zero pairs. Only the waiting requests remain.

**Check yourself:** a request needs 2 pairs and gets only 1 in window 3. What happens? (Answer: it counts as not served in window 3, and it waits for window 4 if its deadline allows.)

### 3.6 Priority and the last chance

![Request 9 from our real run (q = 0.5, seed 0): its five chances, its priority in each, and which planner served it when.](img/plain/priority9.png)

- Each request has a set of windows in which it could still finish before its deadline. Request 9 has 5: windows 1 to 5.
- Its **priority** in each window is "which chance this is, out of all its chances": 1/5, 2/5, 3/5, 4/5, and 1 in window 5. **Priority 1 means last chance.**
- The planners serve higher priority first, and the best planner's score is the sum of the priorities of the requests it serves.
- Request 9's real story: the best planners served it in window 3; the quick planner allowed to split served it on its last chance (window 5); the quick planner kept to one route never served it, so it was turned away.

**Where people get stuck:** priority is not fixed. It rises each window the request waits.

**Check yourself:** a request has 4 chances. What is its priority in its second chance? (Answer: 2/4, which is 0.5.)

### 3.7 The quality limit: why a route may have at most 4 middle stations

![Quality of the final pair after 1 to 6 links. Fresh short pairs have quality 0.95.](img/plain/quality_bars.png)

- Fresh short pairs have quality 0.95. Every swap lowers the quality of the final pair a little.
- Our main runs need quality at least 0.78. The chart shows that 5 links still give 0.781, but 6 links give only 0.746. So a route may have **at most 5 links, which is 4 middle stations**.
- Toy 2 needs 0.85, so there a route may have at most 3 links (2 middle stations).
- The paper does not name the formula it used. We used a standard one (the Werner formula) that matches both limits the paper prints (assumption A5).

**The formula, only if asked:** turn quality F into a number w = (4F − 1) ÷ 3. Each link multiplies w. The final quality is (3 × w^L + 1) ÷ 4 for L links. For F = 0.95, w = 0.933.

**Check yourself:** with fresh quality 0.95 and a requirement of 0.85, can a route with 4 links be used? (Answer: no, 4 links give 0.819, below 0.85.)

### 3.8 The two planners and the sharing limit

![The sharing limit: the same route under the old rule and under our rule on a request's last chance.](img/plain/rule_change.png)

- **The best-possible planner (ILP)** looks at all waiting requests in a window together and finds the plan with the highest score, and proves that no plan is better. It is slow.
- **The quick planner (heuristic)** goes one request at a time, most urgent first, finds routes quickly, and never changes an earlier choice.
- The quick planner also has a **sharing limit**: a route may give one request at most half its weakest link, rounded down. The idea is to save room for other requests. The best planner has no such limit.
- That limit is the main reason the quick planner is far behind the best one (48% against 7% turned away at q = 0.5). Our extension lifts the limit on a request's last chance.

**Where people get stuck:** in the code the limit is called δ (delta). δ = 2 means "at most half"; δ = 1 means "no limit".

**Check yourself:** a route's weakest link has 5 pairs. Under the sharing limit, how many may it give one request? (Answer: half of 5, rounded down, is 2.)

### 3.9 Seeds and luck: who decides what

| Who decides | What |
|---|---|
| **We** choose | q, the tries per link, the number of requests, the planner, and the seeds (starting numbers) |
| **The dice** decide (fixed by the seed) | which tries work, and when each request arrives and what it asks for |
| **We measure** | the share turned away (Part A) or served (Part B) |

- "Do we set the luck?" We set the starting number, not the outcomes. A seed fixes the whole sequence of dice rolls.
- **Same seed, same luck:** every planner gets the same requests and the same link luck. So any difference between planners comes from the planner, not from luck.

**Check yourself:** why do we use the same 30 seeds for every planner? (Answer: so the comparison is fair: same requests, same dice.)

### 3.10 The share turned away, and what the 95% range means

![What the 95% range means, with our real runs at q = 0.5: 30 runs for each planner.](img/plain/ci_real.png)

- **Blocking ratio** = requests never served ÷ all requests. Lower is better.
- One run gives one number. We repeat it with 30 seeds and take the **average**.
- The **95% range** is where the true average very likely lies. In the picture the two black bars are far apart, so the difference between one route (69%) and splitting (48%) is not luck.
- In the plots, the shaded bands are these ranges, one at every point.

**Where people get stuck:** the range is about the average, not about single runs. Single runs (the dots) spread out much more.

**Check yourself:** two bands overlap a lot. Can you claim one planner is better? (Answer: no, the difference could be luck.)

### 3.11 Part B: the try budget and lost messages

![A likely reason splitting lost in Part B when messages were lost: the second route is often longer.](img/plain/message_loss.png)

- **What Part B sets:** the network (chain, two branches, grid), the tries per link (4 on the branches, 6 on the grid), q, the message loss rate, and 20 seeds.
- **The try budget:** QuNetSim's own "link loss" setting never affects entangled pairs (we checked its code). So we give each link a budget of tries per window, each working with chance q, like in Part A.
- **Lost messages:** QuNetSim can drop messages. A lost message ruins a pair, and one ruined pair fails the whole request. A split request uses a second route that is often longer, so it sends more messages and has more chances to lose one. This is the likely reason splitting did worse under message loss (we did not test it separately).

**Check yourself:** why can't we compare Part B's numbers with Part A's? (Answer: different rules. Part B picks routes before the dice roll, has no best planner, and can lose messages. Only the direction can be compared.)

### 3.12 Gamma, and how we chose 2 pairs per request

- **Gamma** is the share of served requests that used more than one route.
- The paper never says how many pairs a request needs. We tried 16 options and kept the one whose Gamma best matched the paper's printed table (its Table I): **every request needs 2 pairs**.
- We never looked at the share turned away while choosing, so that result stays a fair test.

**Where people get stuck:** Gamma comes from our own runs. We compared it with the paper's printed values only to choose the number of pairs.

### 3.13 The paper's work and ours

| The paper (Halder, Matus, Fettweis) | We |
|---|---|
| defined the model and the two planners | rebuilt both from the written paper |
| ran its experiments and printed results | ran our own, with 30 seeds, the same luck for every planner, and 95% ranges |
| left out many details | filled in 27 of them and wrote each one down (ASSUMPTIONS.md) |
| did not use a quantum simulator | checked the idea in QuNetSim (Part B) |
| | tested one change of our own (Part C), with the prediction written first |

## 4. What the paper says

J. Halder, E. Matus and G. Fettweis, "On the Concurrent Multipath Entanglement Distribution in Quantum Networks", IEEE GLOBECOM 2024.
- **It built** a model of the network (stations, links, windows, tries, requests with deadlines, a quality limit) and two planners: a best-possible one (ILP) and a quick one (heuristic) with a sharing limit.
- **It claims** splitting turns away fewer requests (27% against 42% at good links, best planner), and that the quick planner is almost as good as the best one.
- **It leaves out** many details, for example how many pairs each request needs. We had to choose them: 27 choices, written down in `ASSUMPTIONS.md`.

## 5. What we did and what we found

**Part A: our model.** Five planners on the same requests and the same luck: fewest stops, quick (one route or split), best-possible (one route or split). 30 runs per point.

![Part A (figure F1). How to read it: lower is better. Left: from bad links (q = 0.5) to good links (q = 0.9). Right: from few requests to many. Blue = splitting, orange = one route; dashed = quick planner, solid = best planner. The shaded band is the 95% range.](../figures/F1_partA_blocking.png)

- **Held up:** splitting turned fewer requests away, for both planners, at every setting we tried.
- **Did not repeat:** the paper's levels. At good links the paper prints 42% and 27%; we get almost 0%. The paper leaves out what makes the network busy. We tested other readings later, and "a request needs its pairs in every slot" lands closest to the paper; only the authors' code could confirm it.
- **Also different:** our quick planner is far behind the best one (48% against 7%), not "almost as good".

**Part B: the quantum simulator.** In QuNetSim each pair is built step by step with real quantum steps: make short pairs, swap at the middle, send the two bits, fix. We set the network, the tries per link, q and 20 runs per setting; the dice decide which tries work.

![Part B (figure F3). How to read it: higher is better (more requests served); bars are the 95% range. (a) two separate branches with few tries: splitting wins by far; (b) the grid: splitting still wins; (c) the grid when messages get lost: splitting falls below one route.](../figures/F3_partB_success.png)

- Splitting helped when tries were scarce: 98% against 31%, and 67% against 58% on the grid.
- **Surprise:** when 10% of messages were lost, splitting did worse: 28% against 39%, worse in 34 of 60 runs.
- The simulator matched the exact math in 22 of 22 settings, and all 32,056 delivered pairs passed the check that both ends agree.

**Part C: our one-rule change.** On a request's last chance, lift the sharing limit (section 3.8). We wrote the prediction down first (17 November): at least 3 points fewer turned away at q = 0.5.

![Part C (figure F4). Left: lower is better; green = our rule, purple = no limit at all, solid blue = best planner. Right: how much our rule helped; the dashed line is the bar we set before testing.](../figures/F4_partC_extension.png)

- **It worked:** 48% down to 25%, a cut of 23 percentage points (going from 48% to 25% is 23 points).
- **Surprise:** removing the limit for everyone was even better, 9%, close to the best planner's 7%. So the limit itself was the cost.

**How we checked it.** A program that tries every possible answer on small cases agrees with the best planner (this is called brute force). Bugs planted on purpose are caught by the tests. Every plan passes a rule checker. In 1,372 windows the quick planner never beat the best one. 864 automatic tests pass. What these checks cannot show: that our rules match real quantum hardware.

## 6. How we used AI

![Who did what: we directed, the AI agents built, automatic checks judged. Every result came back to us to keep, change or reject.](img/plain/who_did_what.png)

- **The team:** Claude Code (by Anthropic) led. It handed tasks to three helper roles written as instructions: a **builder** (writes one task with its tests), a **hostile reviewer** (only reads and hunts mistakes), a **showrunner** (only reads and checks the 3D talks). **Codex** (by OpenAI) gave outside critiques. They are instructions, not people.
- **The rules we gave them,** for example: "Touch only the files your task names." "Never weaken a test to make it pass." "Never guess a function name." "If you need a choice that has no A-number, stop and report it."
- **Every piece of AI work** is a row in `AI_LOG.md` with our decision: 35 rows; 9 record a rejection.
- **Mistakes we caught:** the report claimed every result was proven best when 193 cases had run out of time (fixed and rerun); Part B once ran 740 runs and saved nothing (fixed and rerun); an early "go" for QuNetSim was untested (more tests first); two teaching comparisons taught something false (rewritten).
- **The film:** the same agents wrote the explainer film's animation and 3D code. Its narration is a synthetic copy of Panhapiseth's voice (Fish Audio), and the credits say so.
- **The example for slide 13:** the AI's plan used QuNetSim's built-in link loss; our test (probe P3) and QuNetSim's own code showed it never affects entangled pairs, so we rejected the plan and gave each link a budget of tries instead.

## 7. The tools and the code, in plain words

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

![How the pieces connect: one command produces every number in the report, the talks and the slides, so they cannot disagree.](img/plain/pipeline.png)

Section 16 goes through every Python file: what it is for, its functions, and real lines translated into plain words.

## 8. Solve it yourself: the toys and every number

The lab asks you to work out the best answer for a tiny network yourself and check that the best planner gets it. Our answers were worked out step by step with hints from an AI assistant, saved before any planner code existed, and confirmed by a program that tries every possible plan. Practice these steps once on paper, so you can do Toy 1 on the board if asked.

**How to solve any toy, in five steps**
1. **List every route** from the start station to the end station (no station twice).
2. **Find each route's weakest link** (its smallest number, section 3.3).
3. **Drop routes that are too long** for the quality limit (section 3.7).
4. **Serve requests** to get the highest score (the sum of the priorities served). Then check every link: the pairs used on it must not be more than it has.
5. **Ask whether any plan could do better.** Look for a station or a group of links that every pair must cross.

### Toy 1: is splitting needed?

**The setup.** Five stations. The numbers are each link's short pairs in this window. Two requests from station 1 to station 5, both priority 1: **r1 needs 4 pairs, r2 needs 1.** The quality limit allows 4 middle stations, which is more than any route here has, so it does not matter in Toy 1.

![Toy 1. Left: the network. Right: the best plan.](img/plain/toy1.png)

**Step 1. List the routes from 1 to 5.** There are three: 1-2-5, 1-3-5 and 1-4-5.

**Step 2. Find each route's weakest link.**

![The three routes and their weakest links.](img/plain/toy1_routes.png)

| Route | Its links | Weakest link (smallest) | Most pairs it can carry |
|---|---|---|---|
| 1-2-5 | 2 and 2 | 2 | 2 |
| 1-3-5 | 2 and 2 | 2 | 2 |
| 1-4-5 | 1 and 1 | 1 | 1 |

**Step 3. The one-route planner** (every request on a single route).
- r1 needs 4. No route carries 4 (the most is 2). So r1 is turned away.
- r2 needs 1. Any route carries 1. So r2 is served.
- **Score: 1** (one request of priority 1).

**Step 4. The splitting planner** (a request may use several routes that share no link).
- r1 puts 2 pairs on 1-2-5 and 2 pairs on 1-3-5. That is 4.
- r2 puts 1 pair on 1-4-5.
- Now check every link (this check is called the capacity check):

| Link | Pairs it has | r1 uses | r2 uses | Left over |
|---|---|---|---|---|
| 1-2 | 2 | 2 | 0 | 0 |
| 2-5 | 2 | 2 | 0 | 0 |
| 1-3 | 2 | 2 | 0 | 0 |
| 3-5 | 2 | 2 | 0 | 0 |
| 1-4 | 1 | 0 | 1 | 0 |
| 4-5 | 1 | 0 | 1 | 0 |

- No link is used beyond what it has. Both requests are served. **Score: 2.**

**Step 5. Why 2 is the best possible.**

![Why no plan can beat 2: only 5 pairs can leave station 1.](img/plain/toy1_station1.png)

Every pair from 1 to 5 must leave station 1 over link 1-2, 1-3 or 1-4. Together they have 2 + 2 + 1 = 5 pairs. The two requests need 4 + 1 = 5. So the best plan has to use every one of those pairs, and serving both requests (score 2) is the most any plan can do. Other splits also score 2 (for example r1 = 2 + 1 + 1, and r2 on a route with a pair left); the score is the same.

**Step 6. The quick planner, with its sharing limit.**

| Route | Weakest link | The most it may give one request (half, rounded down) |
|---|---|---|
| 1-2-5 | 2 | 1 |
| 1-3-5 | 2 | 1 |
| 1-4-5 | 1 | 0 |

- Both requests have priority 1, so the quick planner breaks the tie by arrival, then by number: r1 goes first.
- r1 needs 4. On one route it would need a weakest link of at least 4 × 2 = 8: none has it. Split, the routes may give 1 + 1 + 0 = 2, which is less than 4. **r1 is turned away.**
- r2 needs 1. One route needs a weakest link of at least 1 × 2 = 2: route 1-2-5 has it. **r2 is served.**
- **Score: 1.** That is below the best planner's 2, as it must be: the quick planner should never beat the best one.

**What Toy 1 proves:** splitting is needed to serve both requests, and the sharing limit makes the quick planner worse than the best one.

**Common mistakes**
- Adding a route's links (2 + 2 = 4) instead of taking the smallest. A route carries its weakest link: 2.
- Forgetting all or nothing: giving r1 only 3 of its 4 pairs counts as nothing.
- Letting two requests use more pairs on one link than it has.

**Practice (answers below)**
1. In Toy 1, r1 now needs 3 pairs instead of 4. What do the one-route planner, the splitting planner and the quick planner score?
2. In Toy 1, link 1-4 now has 0 pairs. What is the best possible score now?

**Answers**
1. One route: no route carries 3, so r1 is turned away and r2 is served: **1**. Splitting: r1 takes 2 on 1-2-5 and 1 on 1-3-5, and r2 takes the pair left on 1-3-5 (or 1-4-5): **2**. Quick planner: r1 would need 1 + 1 + 0 = 2, less than 3, so it is turned away; r2 is served: **1**.
2. Now only 2 + 2 = 4 pairs can leave station 1, but the requests need 5. So both cannot be served. Serving either one scores 1 (both have priority 1). Best possible: **1**.

**Say it on the board in one minute:** "Three routes from 1 to 5. Their weakest links are 2, 2 and 1, so no single route carries 4 and r1 fails on one route: score 1. Split, r1 takes 2 and 2 on the top two routes and r2 takes the bottom one; every link is used exactly up to its number: score 2. Nothing can beat 2, because only 5 pairs can leave station 1 and the requests need exactly 5. The quick planner may take only half of each weakest link, 1 + 1 + 0 = 2, so it cannot serve r1: score 1, below the best, as it should be."

### Toy 2: does the quality limit matter?

**The setup.** Six stations. A short route 1-2-3 with 3 pairs on each link, and a long route 1-4-5-6-3 with 2 pairs on each link. Fresh quality 0.95; a request needs at least 0.85. Two requests from 1 to 3: **rA needs 4 pairs (priority 1); rB needs 3 pairs (priority 0.5).**

**Step 1. How long may a route be?** Read the quality chart in section 3.7: 3 links give 0.860 (enough), 4 links give 0.819 (too low). So a route may have **at most 3 links**, which is 2 middle stations.

The same with the formula: w = (4 × 0.95 − 1) ÷ 3 = 0.933. A request needing 0.85 needs w^L ≥ (4 × 0.85 − 1) ÷ 3 = 0.8. Then 0.933^3 = 0.813 is enough, and 0.933^4 = 0.759 is not.

**Step 2. Which routes are allowed?**

![Toy 2: the long route breaks the quality limit, so only the short route can be used.](img/plain/toy2.png)

| Route | Links | Allowed? | Weakest link |
|---|---|---|---|
| 1-2-3 | 2 | yes | 3 |
| 1-4-5-6-3 | 4 | no, too long for quality 0.85 | 2 |

**Step 3. Serve what fits, for the highest score.**
- Only the short route is left, and it carries at most 3.
- rA needs 4: it does not fit, so it is turned away.
- rB needs 3: it fits exactly.
- **Score: 0.5** (rB's priority). Splitting does not help, because the only other route is not allowed.

**Step 4. Why this toy is a good test.** If a program forgot the quality limit, the long route would be allowed. Then rA could split 2 + 2 (or 3 + 1) over both routes and be served, which leaves at most 1 pair for rB. Serving rA scores 1.0, more than rB's 0.5. So a program without the limit would answer **1.0** instead of **0.5**, and the test would catch it.

**Step 5. The quick planner.**
- rA (priority 1) goes first. One route would need a weakest link of 4 × 2 = 8; split, the short route may give half of 3, rounded down, = 1. Not enough: turned away.
- rB needs 3. One route would need 3 × 2 = 6; split gives 1. Not enough: turned away.
- **Score: 0**, below the best planner's 0.5.

**What Toy 2 proves:** the quality limit, the priority weights and the sharing limit all work as they should.

**Practice:** what would Toy 2 score if the request only needed quality 0.78, like our main runs? (Answer: 5 links are allowed, so the long route is allowed. rA splits over both routes and is served; rB is then turned away. Score **1.0**, the same as "without the limit".)

### Every other number, by hand

The toys are not the only thing you can work out on paper. Every number below comes from our real results, and each takes one or two lines with a calculator. If someone asks "where does that number come from?", you can show them.

**H1. How many short pairs does a link make?** (Part A, 6 tries per link, each works with chance q)
- On average: tries × q. At q = 0.5: 6 × 0.5 = **3 short pairs** per link per window.
- Chance of **no** pair at all: every try fails, 0.5 × 0.5 × 0.5 × 0.5 × 0.5 × 0.5 = 1/64 = **1.6%**.
- Chance of **at least 2**: there are 64 equally likely outcomes; 1 has zero successes and 6 have exactly one, so 64 − 1 − 6 = 57 have at least 2: 57/64 = **89%**.
- Chance of **at least 4**: outcomes with 4, 5 or 6 successes: 15 + 6 + 1 = 22, so 22/64 = **34%**. (15 is the number of ways to pick which 4 of the 6 tries work.)

**H2. Why the sharing limit hurts so much** (a picture of request 9, as if it were alone in the network)
- Request 9 needs 2 pairs over 2-link routes, at q = 0.5.
- **Quick planner, one route:** with the sharing limit, a route may give one request at most half its weakest link. To give 2, the weakest link needs at least 2 × 2 = 4 pairs. Both links need at least 4: 34% × 34% = **12%** per window. Even with the other 2-link route as a backup, it is only 1 − 0.88 × 0.88 = **22%**.
- **Quick planner, split 1 + 1:** each route gives 1, so each link needs at least 2 pairs. Four links: 89% × 89% × 89% × 89% = **63%** per window.
- That is why splitting helps the quick planner so much: the limit asks less of each route when the pairs are spread out. (In the real runs other requests compete for the same links, so the real numbers are lower. This is a picture, not our result.)

**H3. The share turned away in one run** (blocking ratio)
- Run with seed 0, q = 0.5, the quick planner allowed to split: 60 requests, 25 never served.
- Blocking ratio = 25 ÷ 60 = **41.7%**. It served 35.

**H4. Gamma in one run** (the share of served requests that used more than one route)
- Same run: 21 of the 35 served requests used two routes. Gamma = 21 ÷ 35 = **0.60**.

**H5. The average and its 95% range** (the "± 0.02" in our tables)
- The 30 runs for that planner at q = 0.5 turned away between 23 and 34 of the 60 requests. Their average is **47.7%**.
- How much the runs spread (the standard deviation): **4.7 points**.
- The 95% range is average ± t × spread ÷ √(number of runs). For 30 runs, t = 2.045 (from a t table; it is a little more than 2 because 30 runs is not very many).
- 2.045 × 4.7 ÷ √30 = 2.045 × 4.7 ÷ 5.48 = **1.8 points**. So the true average very likely lies between **46% and 49%**. Our table prints this as 0.48 ± 0.02.

**H6. A route's quality after L links** (section 3.7)
- w = (4 × 0.95 − 1) ÷ 3 = 2.8 ÷ 3 = **0.933**.
- 5 links: 0.933^5 = 0.708. Quality = (3 × 0.708 + 1) ÷ 4 = **0.781**: just above 0.78, allowed.
- 6 links: 0.933^6 = 0.661. Quality = (3 × 0.661 + 1) ÷ 4 = **0.746**: too low.

**H7. Priority, window by window** (section 3.6)
- Priority = which chance this is ÷ how many chances the request has.
- Request 9 has 5 chances: 1/5 = 0.2, 2/5 = 0.4, 3/5 = 0.6, 4/5 = 0.8, 5/5 = **1 (last chance)**.

**H8. Part C's rule on one route** (section 3.8)
- A route's weakest link has 3 pairs. A request needs 2 on one route.
- **Old rule:** the route may give at most half of 3, rounded down = 1. Not enough: turned away.
- **Our rule, on the request's last chance only:** no halving, so the route may give all 3. 3 ≥ 2: **served**.
- In the code this is `delta_for` in `src/qmp/heuristic.py`: it returns 1 (no halving) when the priority is exactly 1, and 2 (halve) otherwise.

**H9. Part C's results as percentages**
- 47.7% turned away, down to 24.9%: 47.7 − 24.9 = **22.8 percentage points** fewer. Our bar, written before testing, was at least 3 points. The paired 95% range of that drop was 21.3 to 24.3 points, all above 3: **supported**.
- "Points" is not "percent": 22.8 ÷ 47.7 = 48%, so it turned away **about half as many** requests.
- How much of the gap to the best planner it closed: (47.7 − 24.9) ÷ (47.7 − 7.1) = 22.8 ÷ 40.6 = **56%**. Removing the limit everywhere (8.8%) closes (47.7 − 8.8) ÷ 40.6 = **96%**.

**H10. Part B's two-branch result, from the math alone** (4 tries per link, q = 0.9, each branch has 3 links, the request needs 4 pairs)
- **One route:** every one of its 3 links needs all 4 tries to work. One link: 0.9 × 0.9 × 0.9 × 0.9 = 0.656. Three links: 0.656 × 0.656 × 0.656 = **28%**. QuNetSim measured **31% ± 5%**.
- **Split 2 + 2:** every link of both branches (6 links) needs at least 2 of its 4 tries. Failing that means 0 successes (0.1^4 = 0.0001) or exactly 1 (4 × 0.9 × 0.1^3 = 0.0036). So one link: 1 − 0.0001 − 0.0036 = 0.996. Six links: 0.996^6 = **98%**. QuNetSim measured **98%**.
- This is the "simulator matched the exact math" check: `partB_qunetsim/analytic.py` does exactly these sums for all 22 settings, and every one agreed.

**H11. Part B's chain, the sanity check** (2 links, 4 tries, q = 0.6, 1 pair)
- Each link needs at least 1 success: 1 − 0.4^4 = 1 − 0.0256 = 0.974. Two links: 0.974 × 0.974 = **95%**. QuNetSim measured **96%**.

**Practice (answers below)**
1. At q = 0.7 with 6 tries, how many short pairs does a link make on average?
2. A run turns away 12 of 60 requests. What is the blocking ratio?
3. A request has 4 chances. What is its priority in window 3 of them?
4. A route's weakest link has 5 pairs and a request needs 3. Is it served under the old rule? Under our last-chance rule?
5. In Part B with q = 0.8 (two branches, 4 tries, 4 pairs), what is the chance one route succeeds?

**Answers**
1. 6 × 0.7 = 4.2.
2. 12 ÷ 60 = 20%.
3. 3/4 = 0.75.
4. Old rule: half of 5, rounded down, is 2, less than 3: turned away. Last chance: all 5, at least 3: served.
5. One link: 0.8^4 = 0.41. Three links: 0.41^3 = 0.069, about 7%. QuNetSim measured 8% ± 4%.

## 9. Your talk, slide by slide

The instructor asks for 10 to 12 minutes and 10 to 14 slides in a fixed order. Our deck, `slides/final_presentation.pptx`, has 14 slides (about 45 seconds each), then backup slides. For each slide below: what is on it, what to say, the idea behind it, and what you may be asked.

### Before the talk: the explainer film (9 minutes 25 seconds)

A narrated film that plays **before** the talk, so the class arrives at slide 1 already knowing the words. It is not part of the 10 to 12 minutes.

- **Where it is:** `video/deliverables/Multipath_entanglement_explainer_captioned.mp4` (with subtitles burned in) and the same film without subtitles, plus `.srt` and `.vtt` subtitle files. The video files are too big for GitHub; they are on Gofile at https://gofile.io/d/OrpKgEGZ. Play it from a downloaded copy, not over the classroom Wi-Fi.
- **The story it tells,** following one real request, request 9 (station 6 to station 2, needs 2 pairs), from our run with q = 0.5 and seed 0:

| Chapter | What you see | The point |
|---|---|---|
| Opening | request 9 turned away, in a 3D scene with coins, cords, a ticket and an hourglass | one request, one question: could it have been served? |
| 1. What a network is made of | links, coin-toss tries, short pairs, swaps, windows | the words from sections 2 and 3 |
| 2. Why splitting can help | the weakest link, the "need" of one long pair, the paper's claim | sections 3.3 and 3.4 |
| 3. Part A | our rebuild; a die stands for the seed (same luck for every planner); the 1,372-window check; the results | section 5 |
| 4. Part B | the QuNetSim logo, the two-branch network (31% against 98%), and lost messages reversing it (39% against 28%) | sections 3.11 and 5 |
| 5. Part C | a padlock for the sharing limit; the prediction dated before the result; 48% down to 25% | sections 3.8 and 5 |
| 6. What we can't claim | four honest limits | slide 12 |
| 7. How we used AI | Claude Code and three helper roles as cards, Codex as outside critic, the builder's real rules, 35 logged decisions with 9 rejections, and the rejected QuNetSim plan | section 6 |
| Ending | request 9 again: served on its last chance, one pair on each route | the callback to the opening |

- **How it was made:** AI agents (Claude Code) wrote the animation code (Remotion) and the 3D scenes (Blender), to our directions. The music and sound effects are generated by a program, not copied. **The narration is a synthetic copy of Panhapiseth's voice** made with Fish Audio; the credits say so. Every number on screen is read from our results files, and a speech-recognition check confirmed the voice matches the script.
- **If asked "is that your voice?":** "It is a synthetic copy of my voice, made with Fish Audio from my own recording; the credits say so."
- **If asked "did you animate it?":** "AI agents wrote the animation and 3D code to our script and directions. We decided what it shows, checked every frame and every number, and rejected changes that would have cut what we needed."

### Slide 1: Title

![Slide 1.](img/plain/slides/slide01.jpg)

- **On the slide:** the title, the paper's full citation, our names, UTPB and the date (December 2026).
- **Say:** "A 2024 IEEE paper says that splitting a request for entangled pairs over several routes serves more requests. We rebuilt it, checked it in a quantum network simulator, and tested one change. AI agents wrote our code, and we explain exactly how on slide 13."
- **If asked "what is GLOBECOM?":** a large yearly IEEE conference on communications; the paper appeared there in 2024.

### Slide 2: Problem statement

![Slide 2.](img/plain/slides/slide02.jpg)

- **On the slide:** the Toy 1 drawing, four short boxes (pairs are made link by link; they are scarce and short-lived; requests are all or nothing; one route has a ceiling), and the paper's claim: 27% against 42%.
- **Say:** "Pairs can only be made across one link, and middle stations join them. Each link makes only a few per window, by chance, and they expire. A request needs all of its pairs before its deadline. One route can carry at most its weakest link. Here a request for 4 pairs fits on no single route, but split over routes that share no link, it fits. The paper claims 27% turned away with splitting against 42% with one route."
- **The idea behind it:** sections 3.1, 3.3 and 3.4.
- **If asked "why not just use the best single route?":** its weakest link may be too small; splitting adds routes together.
- **If asked "at what settings is 27% against 42%?":** the paper's best planners, with good links (q = 0.9).

### Slide 3: Paper summary

![Slide 3.](img/plain/slides/slide03.jpg)

- **On the slide:** four boxes: network model, request model, blocking ratio, ILP against heuristic.
- **Say each box in one sentence:** "A grid; each link tries 6 times per window with chance q; pairs expire; each join lowers quality, so a route may have at most 4 middle stations. A request has a start, an end, a number of pairs and a deadline; all or nothing. The blocking ratio is the share never served; lower is better. The ILP finds the best plan for each window; the heuristic is a fast rule of thumb with a sharing limit."
- **Key point for later:** the ILP has no sharing limit; the heuristic does.
- **The idea behind it:** sections 3.5 to 3.8.
- **If asked "what does M = 6 mean?":** each link has 6 memories, so 6 tries per window.
- **If asked "why is the ILP slow?":** it considers every combination of requests and routes and proves the best one.

### Slide 4: Setup and assumptions

![Slide 4.](img/plain/slides/slide04.jpg)

- **On the slide:** left, Part A (the 3 by 3 grid, our settings, five key assumptions); right, Part B (QuNetSim version, three networks, how splitting was plugged in, how failures were made, lost messages, 20 seeds).
- **Say:** "Part A is our Python model: the 3 by 3 grid, 60 requests per run, 6 tries per link, q from 0.5 to 0.9, and a load test from 20 to 100 requests, with 30 seeds per point. Where the paper is silent we wrote our choice down; here are five of the 27. Part B uses QuNetSim 0.1.3.post1 on Python 3.11, on a chain, two separate branches and the grid. Our function picks 2 routes that share no link and plugs into QuNetSim's route choice. QuNetSim's own link loss does not affect entangled pairs, so each link gets a budget of tries; and we test lost messages with its message drop rate."
- **The five assumptions, in plain words:** A1: the paper never says how many pairs a request needs; we chose 2 (section 3.12). A3: we read the paper's arrival formula as arrival times. A5: the route-length limit comes from a standard quality formula (section 3.7). A8: a pair uses one short pair per link, and the sharing limit caps one request. A27: a request needs its pairs once per window, not in every slot.
- **If asked "why Python 3.11?":** QuNetSim breaks on newer versions.
- **If asked "why give links a try budget in Part B?":** to make failures happen in a way that matches Part A, since QuNetSim's own link loss never touches entangled pairs.

### Slide 5: Correctness check

![Slide 5.](img/plain/slides/slide05.jpg)

- **On the slide:** both toy networks with their answers, and four checks: worked out first, confirmed twice, the heuristic never above the ILP, and the ILP proven best.
- **Say:** "Before trusting the ILP we checked it on two tiny networks. In Toy 1 the three routes carry 2, 2 and 1, so no single route carries 4; the best one-route plan serves 1 request and the best split plan serves both. In Toy 2, quality 0.85 allows only 2 middle stations, so the long route is out; the ILP serves the smaller request, worth 0.5, and without the limit it would serve the bigger one, worth 1.0. The answers were worked out step by step with AI hints, saved before any planner code, and confirmed by a program that tries every plan. Then: the heuristic never beat the ILP in any of 1,372 windows, and the ILP proved its answer best in all 750 runs."
- **The idea behind it:** section 8. Be ready to do Toy 1 on the board.
- **If asked "did you solve the toys by hand?":** "We worked them out step by step with an AI assistant giving hints, before any planner code existed, and a brute-force program confirms them. I can walk through Toy 1 now."
- **If asked "what does proven best mean?":** the solver showed that no other plan scores higher, and no window ran out of time.

### Slide 6: Part A main plot

![Slide 6.](img/plain/slides/slide06.jpg)

- **On the slide:** figure F1 (left: share turned away as links get better; right: as requests increase), with run counts and 95% bands.
- **Say:** "Lower is better. Left: as links get better, fewer requests are turned away. Dashed lines are the quick planner, solid lines the best planner; blue is splitting, orange one route. At q = 0.5: the quick planner turns away 69% on one route against 48% split; the best planner 11% against 7%. Right: more requests, more turned away; at 100 requests, 52% against 37% for the quick planner. 30 seeds per point; the bands do not overlap where we claim a difference. The two circles are the paper's printed values."
- **The idea behind it:** sections 3.9 and 3.10.
- **If asked "what is SP-SPF?":** one route, the one with the fewest stops; the simplest baseline.
- **If asked "why are the bands so thin?":** 30 runs with the same luck for every planner make the average precise.

### Slide 7: Comparison with the paper

![Slide 7.](img/plain/slides/slide07.jpg)

- **On the slide:** what matches (four trends), the gaps explained, and a table of other readings of the paper.
- **Say:** "The direction matched: splitting blocks less, blocking falls as links get better, the quick planner splits less as links get better, and the ILP is much slower. The levels did not match: at q = 0.9 the paper prints 42% and 27%, and we get 0%. The paper leaves out what sets the load. After freezing Part A we tested other readings; 'a request needs its pairs in every slot' gives 35% and 19%, the closest. We do not claim that is what the authors did; only their code could confirm it. The quick planner is far behind the best one, not comparable; the sharing limit explains most of that, which led to our extension."
- **If asked "is your lower number a bug?":** the trends match, every check passes, and other readings move our numbers close to the paper's; we kept the reading we chose before seeing results.
- **If asked "what is the split share?":** Gamma, the share of served requests that used more than one route (section 3.12); ours is lower than the paper's for the ILP because many equally good plans exist.

### Slide 8: Part B results

![Slide 8.](img/plain/slides/slide08.jpg)

- **On the slide:** figure F3 and a table: (a) two branches 31% against 98%; (b) the grid 58% against 67%; (c) the grid with 10% of messages lost 39% against 28%.
- **Say:** "Higher is better here: the share served. With two separate branches and few tries, splitting serves 98% against 31%, and the thin black line, the exact math, matches the simulator. On the grid with competing requests, splitting still helps, 67% against 58%. The surprise: when messages get lost, splitting does worse on the grid, 28% against 39%. 20 seeds per point."
- **The idea behind it:** section 3.11.
- **If asked "where is fidelity?":** QuNetSim does not report it, so we checked every delivered pair instead: all 32,056 gave matching answers at both ends.
- **If asked "what is the thin black line?":** the exact answer from a formula for the two-branch network; it lies inside the simulator's range in all 22 settings.

### Slide 9: Part B against Part A

![Slide 9.](img/plain/slides/slide09.jpg)

- **On the slide:** how the simulator differs from the model, the paired counts, and two real code lines (one try on a link, and the line that plugs our routes into QuNetSim).
- **Say:** "The simulator is different: routes are fixed before the dice roll, links share a try budget, requests go one after another, and messages can be lost. So we compare directions, not numbers. The direction holds when capacity is short: splitting was better in 164 of 200 paired runs on the two branches and 95 of 100 on the grid. It fails under message loss: worse in 34 of 60 grid runs. The code is real; our AI agents wrote it, and it was checked against the exact math and QuNetSim's installed code."
- **Reading the code:** lines 28 to 33 of budget.py: find the link; if it has no tries left, give up; otherwise use one try, and it works if a random number between 0 and 1 is below q.
- **If asked "why not compare numbers?":** different rules (no ILP, no priority, routes chosen before the dice), so only the direction is meaningful.

### Slide 10: Our extension and prediction

![Slide 10.](img/plain/slides/slide10.jpg)

- **On the slide:** the rule (lift the sharing limit on the last chance), a small table (3 pairs, a request for 2: the old rule allows 1, our rule allows all 3), the real code (three lines), and the prediction quoted word for word.
- **Say:** "The paper's quick planner lets a request take at most half of a route's weakest link; the best planner has no such limit. Our rule: on a request's last chance, lift the limit. In the table: 3 pairs, a request for 2; the old rule allows 1, our rule all 3. Our prediction, written before any test: at q = 0.5, at least 3 points fewer turned away, with the 95% range above zero. It was saved on 17 November, before the first result on 18 November."
- **The idea behind it:** sections 3.6 and 3.8.
- **If asked "why this extension?":** the lab lists "heuristic variants" as an option, and the sharing limit was the most likely cause of the gap to the ILP.
- **If asked "how do you prove the prediction came first?":** the project's history shows the date it was saved, and the checklist checks that order automatically.

### Slide 11: Part C result

![Slide 11.](img/plain/slides/slide11.jpg)

- **On the slide:** figure F4 and three boxes: supported, the surprise, and what it means.
- **Say:** "The prediction held: our rule cut the share turned away from 48% to 25% at q = 0.5, 23 percentage points, and the 95% range (21 to 24) is far above our bar of 3. Same seeds and settings as Part A. The surprise: removing the limit for everyone did even better, 9%, close to the ILP's 7%; that closes 96% of the gap. So the deadline did not matter; the limit itself was the cost. The gain shrinks as links get better."
- **If asked "so is your rule useful?":** it helps, but simply removing the limit helps more; we report that honestly.
- **If asked "what does 96% of the gap mean?":** the gap from the quick planner (48%) to the best planner (7%) is 41 points; removing the limit closes 39 of them.

### Slide 12: Limitations

![Slide 12.](img/plain/slides/slide12.jpg)

- **On the slide:** a table of what we reproduced and what we did not, and three boxes the instructions require.
- **Say all four:** "What we reproduced and what we did not (the table). Our model is a simplification: joins always work, pairs do not fade inside a window, and quality only limits route length. QuNetSim is only a qualitative check, not real hardware. And every conclusion holds only for the networks and settings we chose and our 27 written assumptions." Then name the open questions; it is fine to say you do not know.
- **If asked "what would you do next?":** test pairs that last longer than one window, test the longer-route explanation, run the paper's large setup, and compare with the authors' code.

### Slide 13: AI use and rerunning

![Slide 13.](img/plain/slides/slide13.jpg)

- **On the slide:** how we used AI, one AI output we rejected after checking QuNetSim's code, and the five commands to rerun everything.
- **Say:** "AI agents wrote our code, tests and plots and drafted our writing; we directed the work, made the decisions and checked everything, and every decision is in the AI log: 35 entries, 9 rejections. The example: the AI planned to use QuNetSim's built-in link loss; our test and QuNetSim's installed code showed it never affects entangled pairs, so we rejected it and built our own try budget. To rerun: the commands on screen. The quick rerun is checked automatically. A classmate rerun is still to be confirmed." (Update that line if a classmate has done it.)
- **If asked "did AI do all the work?":** see question 1 in section 12.
- **If asked "how do you know the AI's code is right?":** programs that do not trust the AI check it: the toys, brute force, planted bugs, the rule checker and the audit.

### Slide 14: Questions

![Slide 14.](img/plain/slides/slide14.jpg)

- **On the slide:** three findings and the repository address.
- **Say:** "The direction held; the paper's levels did not; our one-rule change helped, and removing the limit helped more. Thank you; we are happy to take questions."
- **The backup slides** follow: the planner's rules, the settings, the odd points in the plots, choosing 2 pairs, who did what, the agent team, how we prompted, mistakes caught, and real screens, code and test output. Use them to answer questions.

**Before the talk:** ask a classmate to follow the README (the project's instruction file) and rerun it; slide 13 says this is still to be confirmed until they do.

## 10. The planner's rules (the ILP constraints)

The instructions say you must be able to explain every rule of the best-possible planner. Here they are, each with what it means in Toy 1.

| Rule | Plain words | In Toy 1 |
|---|---|---|
| Goal | serve as many requests as possible, each counted by its priority | serving r1 and r2 scores 1 + 1 = 2 |
| Path flow (2a) | a route leaves the start once, reaches the end once, and does not break | 1-2-5 is a real route from 1 to 5 |
| Served (2b, 2c) | a request counts as served only if it uses at least one route, and at most K routes | r1 uses 2 routes |
| Route length (2e, 2f) | a route may pass at most 4 middle stations (from the quality limit) | every route here has 1 middle station |
| All or nothing (3a, 3b) | pairs go only on routes in use, and a served request gets exactly its n pairs | r1 gets exactly 4: 2 + 2 |
| Pairs per link (4a, 4b) | count, on every link a route uses, the pairs that route carries | link 1-2 carries r1's 2 pairs |
| Capacity (4c) | all requests together never use more pairs on a link than it made | link 1-4 has 1 and r2 uses 1 |
| No shared links | one request's routes share no link | r1's two routes share no link |

**If asked which rule matters most:** capacity and all-or-nothing; together they are what make splitting useful.

## 11. Why we chose each setting, and odd points in the plots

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

## 12. Hard questions and honest answers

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
11. **"Why does splitting lose when messages are lost?"** Probably because the second route is often longer, so more messages can be lost; we did not test this separately.
12. **"What would you do next?"** Test pairs that last longer than one window, test the longer-route explanation, run the paper's large setup, and compare with the authors' code.
13. **"Why does a route carry only its weakest link?"** Every end-to-end pair needs one short pair on every link of the route, so the link with the fewest pairs runs out first.
14. **"Why must split routes share no link?"** So each link's pairs are counted once and the routes do not take pairs from each other.
15. **"What happens to unused pairs?"** They are thrown away at the end of the window. Requests that were not served wait for the next window.
16. **"Why at most 4 middle stations?"** Each join lowers quality; with fresh quality 0.95, 5 links still give 0.781, just above the required 0.78, and 6 links give 0.746.

## 13. Check yourself

Cover the answers and try each question out loud.

| Question | Answer |
|---|---|
| What is a request? | an order for some number of entangled pairs between two stations, before a deadline |
| What is the difference between a link and a short pair? | the link is the connection; a short pair is one pair made across it in this window |
| How many short pairs does one end-to-end pair use on a 3-link route? | 3, one on every link |
| How do you find a route's weakest link? | write each link's number and take the smallest |
| A route has links 4, 2, 5. How many pairs can it carry? | 2 |
| Why can a request wait but a pair cannot? | pairs are thrown away at the end of each window; requests try again until their deadline |
| What does q mean, and who sets it? | the chance one try works; we set it; the dice decide which tries actually work |
| What does priority 1 mean? | the request's last chance |
| ILP or heuristic: which is faster, which is better? | the heuristic is faster; the ILP finds the best plan |
| What is the sharing limit? | the quick planner lets a route give one request at most half its weakest link |
| What is the blocking ratio? | the share of requests turned away; lower is better |
| In Toy 1, why does splitting help? | no single route has 4 pairs, but two routes give 2 + 2 |
| In Toy 1, why can no plan beat 2? | only 5 pairs can leave station 1, and the requests need exactly 5 |
| In Toy 2, why is the long route out? | 4 links lower the quality to 0.819, below the 0.85 needed |
| When did splitting not help? | in the simulator, when messages were lost on the grid |
| What is our change, and the surprise? | lift the sharing limit on a request's last chance; removing it for everyone was even better |
| Name three checks. | a program that tries every answer, planted bugs, the 1,372-window check |
| What can our results not claim? | anything about real quantum hardware; they depend on our settings |
| What did AI do, and what did you do? | AI wrote the code and drafts; we directed, decided and checked |
| At q = 0.5, how many short pairs does a link make per window, on average? | 6 tries × 0.5 = 3 |
| Where does "48% ± 2" come from? | the average of 30 runs, ± 2.045 × spread ÷ √30 (H5) |
| Why did one route serve only 31% in Part B's two branches? | all 4 tries on all 3 links must work: 0.9^12 = 28% (H10) |
| Our rule cut 47.7% to 24.9%. How many points, and what share? | 22.8 points; about half as many turned away (H9) |
| What is still open? | a classmate rerunning our work, and a new backup video of the 3D talk |

## 14. The lab's checklist, item by item

`tracker.yaml` lists every requirement from the lab handout, plus some of our own (marked "ours"). A program, `tools/check_tracker.py`, checks each one against a real file, a test or the git history. **52 of 54 are done. The 2 still open need people:** a classmate rerunning our code, and a new backup video of the talk.

For each item: what it means in plain words, the proof, and where this guide teaches it (or the number you can work out by hand).

**Week 1: read the paper, test the simulator, fix the plan**

| Item | In plain words | Proof | Learn it / show it |
|---|---|---|---|
| W1-notes | the paper's model, requests, both planners and test setup, in our own words | `docs/paper_notes.md` | section 4 |
| W1-assumptions | every detail the paper leaves out, written down as our choice | `ASSUMPTIONS.md`, 27 choices (A1 to A27) | sections 3.12, 3.13, 11 |
| W1-qns-routing | how QuNetSim picks a route, and whether we can plug in our own | `docs/qunetsim_feasibility.md`, Q1: yes, through its routing hook | B-multi below |
| W1-qns-knobs | which loss, noise or memory settings QuNetSim has | same file, Q2: message loss (`packet_drop_rate`) and a memory limit; its link loss never touches pairs | section 3.11 |
| W1-qns-runtime | how long one simulator run takes, and how it grows | figure F0 and its data file | section 11 (why the networks are small) |
| W1-qns-failure-concurrency (ours) | test, with saved data, that we can make links fail and send split requests | probes P7 and P8 | section 12, questions 6 and 7 |
| W1-qns-version | pin the QuNetSim version | `requirements.txt`: 0.1.3.post1 | section 7 |
| W1-scope | a one-page plan: networks, measures, the extension, what we cut | `docs/scope_note.md` | slide 10 |
| W1-approved | the advisor approves that plan | `docs/approvals/scope_approval.md` | |
| W1-no-early-code | no project code before the approval | the git history: nothing in `src/` before that date | |

**Part A: our model**

| Item | In plain words | Proof | Learn it / show it |
|---|---|---|---|
| A-model | build the network with NetworkX, as the paper defines it; mark every choice | `src/qmp/model.py`, with A-numbers in the comments | sections 3.1 to 3.5, 16 |
| A-methods | three planners: fewest stops, the best-possible one (ILP), the quick one (heuristic) | smoke tests pass | sections 3.8, 10 |
| A-toy-first | solve tiny networks by hand **before** writing the best planner | `tests/toy_expected.md` was saved before `src/qmp/ilp.py` existed | section 8, Toy 1 and Toy 2 |
| A-toy-match | the best planner gets the hand answer | `tests/test_toys.py` passes | Toy 1 scores 2, Toy 2 scores 0.5 |
| A-heu-le-ilp | the quick planner never beats the best one | 1,372 windows checked; brute-force tests pass | Toy 1: quick 1, best 2 |
| A-canaries (ours) | bugs planted on purpose are caught by the tests | `tests/test_canaries.py` passes | section 5 |
| A-seeds | at least 30 seeds per setting; average with a 95% range | `tools/check_runs.py` | H5: 47.7% ± 1.8 |
| A-plot | the share turned away against load, for every planner | figure F1 | section 5, slide 6 |
| A-differences | put our plot next to the paper's; explain each gap | `docs/differences_from_paper.md` | section 5, slide 7, question 3 |

**Part B: the quantum simulator**

| Item | In plain words | Proof | Learn it / show it |
|---|---|---|---|
| B-topologies | a chain, two separate branches, a small grid | `partB_qunetsim/topologies.py` | H10, H11 |
| B-single | one route, the shortest, as the baseline | `partB_qunetsim/routing.py` | slide 8 |
| B-multi | our own routing: up to 2 routes that share no link, through QuNetSim's hook, without editing the library | same file | section 3.4 |
| B-failure | set link loss or noise with the simulator's settings and write the values down | `docs/partB_setup.md`: message loss, the try budget, q | section 3.11 |
| B-runs | record success, time and quality if available; at least 20 runs; average with a range | `results/partB.csv`, 20 seeds each | H10: 28% by hand, 31% measured |
| B-plot | compare one route and splitting on at least two networks, plus a paragraph on how this differs from Part A | figure F3, `docs/partB_vs_partA.md` | section 3.11, slide 9 |
| B-fallback | tell the advisor by week 2, day 3, if QuNetSim is too slow | feasibility reported "go"; no fallback needed | |

**Part C: our extension**

| Item | In plain words | Proof | Learn it / show it |
|---|---|---|---|
| C-agreed | pick one extension and agree on it in week 1 | `docs/scope_note.md`, "Extension" | section 3.8 |
| C-hypothesis-first | write the prediction before running anything | the scope note (17 November) was saved before the first result (18 November) | H9 |
| C-same-baselines | the same planners, seeds and runs as Part A | `tools/check_runs.py` with the same seeds | section 3.9 |
| C-plot | one plot, plus whether the data supports the prediction | figure F4, `results/partC_verdict.md`: supported | H8, H9 |

**AI rules**

| Item | In plain words | Proof | Learn it / show it |
|---|---|---|---|
| AI-log | list what we asked the AI to do and what we changed or rejected | `AI_LOG.md`: 35 rows, 9 rejections | section 6 |
| AI-explain | be able to explain every line and every result | `docs/explain_back/` weeks 2 to 4, and this guide | sections 8 and 16 |
| AI-verify-lib | check the library's behaviour in its own code | the feasibility notes cite QuNetSim's own files | section 3.11, slide 13 |
| AI-paper-text | don't paste the paper's text into tools not allowed for it | approved as written in the scope note | |

**Quality bar (ours)**

| Item | In plain words | Proof | Learn it / show it |
|---|---|---|---|
| Q-no-slop | no fake-looking AI style in anything we hand in | `tools/lint_slop.py` passes | |

**What we hand in**

| Item | In plain words | Proof | Learn it / show it |
|---|---|---|---|
| D-plots | 3 to 5 result plots | F1 to F4 | section 5 |
| D-report | a 4 to 6 page report, honest about what did and didn't repeat | `report/main.pdf`, 5 pages | section 5 |
| D-outline | the report has the sections the lab lists, including the AI statement | `report/main.tex` | |
| D-limitations | say our model is simplified, QuNetSim is not real hardware, and results depend on our settings | the report's limitations section | slide 12, section 12 |
| D-slides (ours) | the slide deck | `slides/final_presentation.pptx` | section 9 |
| D-rerun | the whole project reruns from the README | `python run_all.py --quick` passes | section 7 |
| D-rerun-human | **a real person** reruns it from the README | **still open: ask a classmate** | |

**The live talks and the film (ours)**

| Item | In plain words | Proof | Learn it / show it |
|---|---|---|---|
| P-story-data | every number in the 3D talk comes from our results | `export_story.py --check` | |
| P-script | the 3D talk's script is complete | `tests/test_presentation.py` | |
| P3-script | the second talk's script is complete, and its code excerpts match the real files | `tests/test_presentation_v3.py` | |
| P-sources | every history date in the talk has a checked source | `presentation/story/sources.md` | |
| P-storyboard | one storyboard that the checking agent compares against | `presentation/story/STORYBOARD.md` | |
| P-assets | every 3D model and texture is free to use and credited | `presentation/assets/ATTRIBUTION.md` | |
| P-handin-deck | a PowerPoint built from the same data | `slides/many_roads_or_one.pptx` | |
| P-audit, P3-audit | a program checks every scene: nothing floating, nothing clipped, labels readable | audit reports: 0 failures | |
| P-smoke, P3-smoke | every step renders on fast and slow graphics, with no errors | smoke reports: 0 failures | |
| P-backup | **a recorded video of the 3D talk**, in case the classroom computer is slow | **still open: record it again** (the explainer film is a different video and does not count) | |

## 15. The whole thing again, short

- A request needs pairs between two stations; links make short pairs; swaps join them.
- A route carries at most its weakest link; splitting adds routes that share no link.
- Time comes in windows; pairs expire at the end of each; requests can wait.
- The paper says splitting serves more requests. The direction held; its numbers did not repeat.
- In the simulator, splitting helped when pairs were scarce, but not when messages were lost.
- Lifting the sharing limit helped; removing it everywhere helped more.
- AI agents wrote the code; we directed, decided and checked; automatic checks judged every result.
- You can work out every key number by hand: the toys, H1 to H11 in section 8.
- 52 of 54 checklist items are done; a classmate rerun and a backup video of the 3D talk are still open.
- A 9-minute explainer film plays before the talk; its voice is a synthetic copy of Panhapiseth's.

## 16. Every Python file, explained (reference)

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
