The script loses beginners before it explains the problem, then asks the professor to accept conclusions stronger than the evidence described. The biggest failures are undefined time units, an example that changes halfway through, simulated operations called “real,” and a final summary that drops the limitations.

I’m reviewing the supplied narration, not independently verifying the paper or code. Where information is missing, I flag it rather than invent it. Panel labels: **College**, **School**, **Professor**, **Viewer**.

1. **`hook`**

   **Breakpoints:** “In each time window”; “Each try is a coin flip”; “before the clock reaches slot forty-five”; “On one route, the pairs never come.”

   **Panel:** College and School: “What is a window? Is a slot the same thing? What is a route?” Professor: “You later vary the success probability, so why declare every try a coin flip?” Viewer: “You have given me station numbers before giving me a reason to care.”

   “Rare” also clashes with the later success chance of nine tenths. The coin must represent an attempt, not a quantum particle.

   **Rewrite:**
   > Request number nine is running out of time. Station six needs two linked quantum pairs with station two before its deadline: slot forty-five on the clock. A route is a path through the network. Using just one route, the request fails. Could splitting it across routes save it? Start with a link between neighbouring stations. In each time window, a round of attempts, it gets six tries to make a pair. Each coin toss represents a try: heads makes a pair; tails makes nothing. Tails. Tails again.

   **Remaining gap:** The script never establishes how slots relate to windows. That relationship needs a verified explanation if it matters to the presentation. A clock graphic cannot supply missing narration.

2. **`title`**

   **Breakpoint:** “Stick around: by the end, you'll see why two weak roads can beat one.”

   **Panel:** Viewer: “You just asked a question. Stop advertising the answer.” College: “Are roads different from routes?”

   **Rewrite:**
   > We rechecked a twenty twenty-four quantum network study. Its question: can splitting a request across routes help it succeed, and when does splitting fail?

   Use **route** consistently. Cutting “Stick around: by the end” pays for useful definitions elsewhere.

3. **`parts`**

   **Breakpoints:** “The network trades in entangled pairs”; “linked so that measuring one tells you about the other.”

   **Panel:** College: “What does ‘trades in’ mean?” School: “Is this just two objects with matching properties?” Professor: “This explanation invites a classical interpretation of entanglement.”

   The supplied definition gives beginners a working association, but does not distinguish entanglement from ordinary correlation. Do not pretend it explains the physics fully.

   **Rewrite:**
   > What are we trying to make? Entangled pairs: two quantum particles whose measurement results are linked. Each station holds one particle of a pair. Our network has nine stations in a three by three grid, with links between neighbours. Each link can make a pair only between those neighbours. We call that a short pair.

   This also makes clear that a pair is distributed between stations; it is not a bead travelling down a road.

4. **`tries`**

   **Breakpoints:** “each link flips its coin six times”; “The chance of heads is called q.”

   **Panel:** School: “Are these actual coins in the network?” College: “Why do I need a letter?”

   **Rewrite:**
   > Each link gets six attempts per window. We call the chance that an attempt succeeds q. When q is one half, a fair coin represents the attempt. When q is nine tenths, success is more likely: our coin represents a loaded coin.

   Keep **q** because the class presentation may use it. Attach it to success probability before attaching it to the prop.

5. **`swap`**

   **Breakpoints:** “the station in the middle joins them”; “the two far stations now share one long pair.”

   **Panel:** College: “One middle station for a whole route?” School: “Does joining mean moving the particles together?”

   The narration shifts from an arbitrary route to a single intermediate station without saying so.

   **Rewrite:**
   > Station six and station two are not neighbours. We need short pairs along a route between them. At a joining station, we measure its two particles together. This uses up the two short pairs and leaves a pair shared between stations farther apart. That operation is called a swap. It lets us connect short pairs into a long pair.

   This explains the operation without implying that an entire route always has one middle station.

6. **`rules`**

   **Breakpoint:** “Two pairs, or it doesn't count.”

   **Panel:** School: “Does every request need two? Your next example needs four.”

   **Rewrite:**
   > Two rules make this hard. At the end of a window, unused pairs are thrown away. Requests can wait for the next window; pairs cannot. Each request needs its full amount. For request nine, that means two pairs. Anything less does not count.

   The phrase “for request nine” prevents a general rule from acquiring an accidental fixed demand.

7. **`chain`**

   **Breakpoints:** “the route can carry two”; “Not the sum. Not the average. Its weakest link.”

   **Panel:** College: “Carry two what?” Professor: “Your transport language suggests pairs pass through links, although you just explained that swapping consumes them.” Viewer: “The last three fragments sound like a trailer.”

   **Rewrite:**
   > Why split a request? A route works like a chain: its weakest link limits it. Making each long pair uses a short pair from every link along the route. Here, the links made five, two, and four short pairs. We can make two long pairs before the middle link runs out. Adding or averaging the counts would give the wrong answer.

   The chain now represents a capacity constraint, not the physical movement of entanglement.

8. **`toy`**

   **Breakpoint:** “their weakest links are two, two, and one.”

   **Panel:** College: “Two links? Two particles? Two attempts?”

   **Rewrite:**
   > Suppose a request needs four pairs. Three routes can make two, two, and one long pairs, limited by their weakest links. None can fill the request alone. But the routes that can each make two share no link. Split the request between them: two plus two fills it.

   Keep “share no link.” It is the condition that makes the addition meaningful.

9. **`claim`**

   **Breakpoints:** “their best planner and good links”; “One route turned away forty-two.”

   **Panel:** College: “What is a planner?” Professor: “Best by what criterion? What counts as good?” School: “Forty-two requests or percent?”

   **Rewrite:**
   > That is the idea in the twenty twenty-four paper by Halder, Matus and Fettweis. A planner chooses how to serve requests. With their best planner and good links, splitting turned away twenty-seven percent of requests. Restricting requests to one route turned away forty-two percent. We set out to check that comparison.

   **Remaining gap:** “Good links” needs the paper’s actual setting if it matters to the comparison. Do not silently equate it with nine tenths unless verified.

10. **`rebuild`**

    **Breakpoints:** “Five planners face the same sixty requests”; “solves each window exactly, like a puzzle.”

    **Panel:** Professor: “Why five? Which ones am I supposed to remember? Exactly optimizes what?” Viewer: “You asked ‘Did it hold up?’ and then withheld the answer.”

    **Rewrite:**
    > How did we check it? We directed A I agents to rebuild the paper’s model in Python. We compared five planners using the same sixty requests. Here, focus on the best and quick planners. The best finds the plan that serves the most requests within each window. The quick planner handles requests one at a time, most urgent first.

    “Within each window” matters: do not let “best” imply that it optimizes the whole future.

11. **`seed`**

    **Breakpoint:** “This die stands for the seed.”

    **Panel:** College: “You have replaced an unexplained letter with an unexplained programming word.” School: “Does the die generate the actual outcomes?”

    **Rewrite:**
    > Could one planner simply get luckier? We give them the same requests and the same success and failure outcomes. A seed is the starting number that makes those random outcomes repeatable; the die represents that number. Same seed, same requests, same flips. We ran thirty seeds for every setting.

    The opening question gives this procedural passage stakes. The die represents the starting number, not the network’s success probability.

12. **`checks`**

    **Breakpoints:** “On the four-pair example”; “serves both requests”; “the quick planner never beat the best one.”

    **Panel:** Everyone: “Both? There was only one request.” Professor: “Never beating the best is a consistency check, not proof that either implementation is correct.”

    **Rewrite:**
    > Before trusting the results, we tested tiny networks with known answers. In a test involving a four-pair request, the best planner splits and serves both requests in that test. A separate program tries every possible plan and agrees. Across one thousand three hundred seventy-two windows, the quick planner never beats the best, a consistency check, not proof by itself.

    **Unresolved:** This preserves the stated test outcome, but the second request remains unspecified. You cannot fully repair this example under the no-new-facts constraint. Either supply its verified setup or stop presenting it as the earlier example.

13. **`resultA`**

    **Breakpoints:** “Then the results. Lower is better”; “The best planner went from eleven down to seven.”

    **Panel:** School: “Lower what?” College: “Eleven what, and which condition comes first?” Viewer: “This is a scoreboard without labels.”

    **Rewrite:**
    > Did splitting reduce rejected requests? With a success chance of one half per attempt, the quick planner rejected sixty-nine percent using one route and forty-eight percent when allowed to split. The best planner rejected eleven percent using one route and seven percent when allowed to split. Splitting helped at every setting we tried.

    Spend words on labels. A chart is not a substitute for saying what the numbers measure.

14. **`gap`**

    **Breakpoints:** “the paper reports forty-two and twenty-seven percent”; “The paper leaves out what makes its network busy, so our network stayed calm”; “The direction held.”

    **Panel:** Professor: “You have identified missing information, then asserted that it caused the discrepancy.” College: “Direction of what?”

    **Rewrite:**
    > Did we match the paper’s numbers? No. With good links, it reports forty-two percent rejected using one route and twenty-seven percent with splitting. We got almost zero. The paper does not fully specify what makes its network busy; ours had little congestion. Splitting still helped, but we did not reproduce the reported rejection rates.

    This separates the missing setup information from an unproven causal explanation.

15. **`sim`**

    **Breakpoints:** “a real quantum simulator”; “pretends to be a quantum internet”; “real short pairs, a real swap.”

    **Panel:** Professor: “Are these physical particles or simulated ones? Pick one.” College: “You just told me the quantum operations were real.”

    **Rewrite:**
    > Does splitting still help when we simulate the steps needed to make a pair? We used Q-Net-Sim, free software for simulating a quantum network. It models short pairs, the swap that joins them, and a message needed to finish the job.

    Use **QuNetSim** as the displayed name and “Q-Net-Sim” as the spoken pronunciation. Remove every “real” attached to simulated pairs or swaps.

16. **`simwin`**

    **Breakpoints:** “When tries are scarce, splitting shines”; “it served ninety-eight percent.”

    **Panel:** Viewer: “‘Shines’ is sales copy.” School: “Previously the numbers counted failures. Now they count successes?”

    **Rewrite:**
    > Now count requests served, rather than rejected. In our simulator test with scarce attempts, splitting across two separate routes served ninety-eight percent. Using one route served thirty-one percent.

    **Remaining gap:** The simulator’s network and workload are not described here. Do not let the audience assume these are the same conditions as the nine-station planner experiment.

17. **`simloss`**

    **Breakpoints:** “twenty-eight percent, against thirty-nine”; “One lost message ruins a pair, and one ruined pair fails the whole request.”

    **Panel:** School: “Which number belongs to splitting?” Professor: “Does losing any pair necessarily fail a request, even if enough other pairs remain?”

    **Rewrite:**
    > Then we let the simulator lose one message in ten. Splitting served twenty-eight percent of requests; one route served thirty-nine percent. Why the reversal? Swaps need messages to arrive. The second route is often longer, so it sends more messages that could be lost. A lost message can ruin a pair. If that leaves too few pairs, the request fails. That is our best explanation; we did not test it separately.

    Keep the final admission. Without it, the mechanism sounds experimentally established.

18. **`lock`**

    **Breakpoints:** “Why was it so far behind the best one?”; “at most half of its weakest link”; “Think of it as a padlock.”

    **Panel:** College: “Half a link?” School: “A padlock blocks everything. Your rule allows half.” Professor: “You are presenting the cause before testing it.”

    **Rewrite:**
    > Could a sharing rule explain the quick planner’s poor result? The best planner has no such rule. The quick planner lets a route give one request at most half the pairs its weakest link allows. Think of a padlock on the rest, reserving capacity for other requests.

    The padlock must cover the restricted capacity, not the entire route.

19. **`predict`**

    **Breakpoints:** “a request's last chance”; “at least three percentage points fewer.”

    **Panel:** College: “Last chance before what?” School: “Is three percentage points the same as three percent?”

    **Rewrite:**
    > We changed that rule: on a request’s last chance before its deadline, open the reserved capacity. Before running it, we predicted a drop of at least three percentage points in rejected requests, the difference between the old and new percentages. We saved that prediction the day before the first result.

    This explains percentage points without adding a numerical example.

20. **`resultC`**

    **Breakpoints:** “It worked”; “Remove the padlock for everyone, and it fell to nine”; “The deadline didn't matter.”

    **Panel:** Professor: “Which setting? What does nine measure? Your comparison does not establish that deadlines do not matter.”

    **Rewrite:**
    > Did we meet the prediction? Rejected requests fell from forty-eight percent to twenty-five percent. Removing the sharing limit for everyone reduced that to nine percent, close to the best planner’s seven percent. In this comparison, removing the limit entirely helped more than making an exception at the deadline.

    The original final sentence is an overclaim. The result supports a narrower comparison.

21. **`limits`**

    **Breakpoints:** “joins always work”; “pairs don't fade inside a window.”

    **Panel:** School: “But you just said swaps fail when messages are lost.” College: “Are joins and swaps different things?”

    **Rewrite:**
    > What did we leave out? In our planning model, swaps always succeed, and pairs do not lose quality during a window. The separate simulator test is a rough check, not a quantum computer. Our results apply only to the networks and settings we tested.

    Naming the **planning model** resolves the apparent contradiction with the message-loss experiment.

22. **`ai`**

    **Breakpoints:** “programs that don't trust the A I”; “Every decision is in our log”; “anyone can rerun the whole study.”

    **Panel:** Professor: “Programs do not trust anything. You said the agents wrote the tests too. What made the checks meaningful?” Viewer: “This closing claim sounds like a press release unless I can actually find the log and rerun instructions.”

    **Rewrite:**
    > Who wrote the code? A I agents wrote our code, tests and first drafts. We directed the work, set goals, made decisions, and checked every result with programs that tested the outputs. For example, the A I proposed using Q-Net-Sim’s built-in link loss. We read Q-Net-Sim’s code: that setting never affects entangled pairs. We rejected the plan and implemented our own success-or-failure trials, the coin flips. Every decision is in our log, and anyone can rerun the whole study.

    Keep the authorship admission explicit. Keep the last sentence only if the log and rerunnable materials support it; wording cannot substitute for those artifacts.

23. **`callback`**

    **Breakpoints:** “Yes”; “It hurts when messages get lost”; “the rule meant to be fair is the one holding you back.”

    **Panel:** Professor: “Does request nine have the same conditions in the opening and closing comparisons?” Viewer: “You ended a technical project with a motivational slogan.”

    **Rewrite:**
    > Could request nine have been saved? In our test, yes. Allowed to split, the quick planner served it at its last chance: one pair on each of two routes. Splitting helped in our scarce-pair test and hurt in our message-loss test. Removing the quick planner’s sharing limit reduced rejected requests further.

    **Remaining check:** The opening and callback need a genuinely comparable request-nine example. The narration alone does not establish that.

24. **`thanks`**

    **Breakpoint:** “Now, let's walk through it together.”

    **Panel:** Viewer: “We just did. Are the students about to repeat the film?” Professor: “Tell us what this introduction has prepared us to evaluate.”

    **Rewrite:**
    > Now we’ll present our checks, the mismatch with the paper, and the change we tested.

    This gives the live presentation a purpose.

**Attention and length**

The main attention risks are the procedural stretch from `rebuild` through `checks`, the consecutive numerical comparisons from `resultA` through `gap`, and the late explanation in `ai`. Without timed narration, I cannot honestly identify a measured stretch exceeding thirty seconds. These are the sections to time first.

Use the questions proposed above at the start of `seed`, `resultA`, `gap`, and `resultC`. They give the audience something specific to resolve.

Pay for definitions by cutting “Stick around: by the end,” “like a puzzle,” “Then the results. Lower is better,” “splitting shines,” “Then came the surprise,” and the final fairness slogan. These swaps keep the revision broadly the same length. Do not pay for clarity by cutting the mismatch, the untested explanation, the limitations, or the AI disclosure.

**TOP TWELVE changes: exact old → new text**

1. **Stop treating every attempt as a fair coin.**

   **Old:** “Each try is a coin flip.”

   **New:** “Each coin toss represents a try.”

2. **Define the planner before comparing planners.**

   **Old:** “With their best planner and good links, splitting turned away twenty-seven percent of requests. One route turned away forty-two.”

   **New:** “A planner chooses how to serve requests. With their best planner and good links, splitting turned away twenty-seven percent of requests. One route turned away forty-two percent.”

3. **Replace the puzzle metaphor with the objective.**

   **Old:** “The best planner solves each window exactly, like a puzzle.”

   **New:** “The best planner finds the plan that serves the most requests within each window.”

4. **Stop silently adding a request to the earlier example.**

   **Old:** “On the four-pair example, the best planner splits and serves both requests, and a program that tries every possible plan agrees.”

   **New:** “In a test involving a four-pair request, the best planner splits and serves both requests in that test. A program that tries every possible plan agrees.”

   This fixes the false callback, but the test setup still needs clarification.

5. **Withdraw the unsupported explanation for the reproduction gap.**

   **Old:** “The paper leaves out what makes its network busy, so our network stayed calm. The direction held. The numbers did not.”

   **New:** “The paper does not fully specify what makes its network busy; ours had little congestion. Splitting still helped, but we did not reproduce the rejection rates.”

6. **Stop calling simulated operations real.**

   **Old:** “Here every pair is built step by step: real short pairs, a real swap, and a message to finish the job.”

   **New:** “It models short pairs, the swap that joins them, and a message needed to finish the job.”

7. **Announce the switch from failures to successes.**

   **Old:** “When tries are scarce, splitting shines. On two separate roads, it served ninety-eight percent of requests. One route served thirty-one.”

   **New:** “Now count requests served. With scarce attempts, splitting across two separate routes served ninety-eight percent. One route served thirty-one percent.”

8. **Fix the absolute claim about losing a pair.**

   **Old:** “One lost message ruins a pair, and one ruined pair fails the whole request.”

   **New:** “A lost message can ruin a pair. If too few pairs remain, the request fails.”

9. **Explain what the padlock actually restricts.**

   **Old:** “a route may give one request at most half of its weakest link. Think of it as a padlock, saving room for others.”

   **New:** “a route may give one request at most half the pairs its weakest link allows. Think of a padlock on the rest, reserving capacity for others.”

10. **Withdraw the claim that deadlines do not matter.**

    **Old:** “The deadline didn't matter. The padlock itself was the cost.”

    **New:** “Removing the sharing limit entirely helped more than the deadline exception.”

11. **Replace the claim that checking programs distrust AI.**

    **Old:** “We set the goals, made the decisions, and checked every result with programs that don't trust the A I.”

    **New:** “We directed the work, set goals, made decisions, and checked every result with programs that tested the outputs.”

12. **Keep the final conclusion inside the tested conditions.**

    **Old:** “Splitting helps when pairs are scarce. It hurts when messages get lost. And sometimes the rule meant to be fair is the one holding you back.”

    **New:** “Splitting helped in our scarce-pair test and hurt in our message-loss test. Removing the quick planner’s sharing limit reduced rejected requests further.”

**Verdict: No.**

A beginner could retain “several routes sometimes help.” They could not reliably follow the whole film and then distinguish the paper’s model, your reconstruction, the separate simulator experiments, and the sharing-limit extension.

The professor would also challenge the unexplained second request, the asserted cause of the reproduction gap, and “The deadline didn’t matter.” Fix those, define the time units, and label every numerical comparison. Strong visuals cannot repair missing conditions or unsupported conclusions.
