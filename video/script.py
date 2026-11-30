"""Narration for the pre-talk film "One request, two routes" (draft v2, after the Codex beginner-panel review).

speaker: "bryan" (Fish voice clone of Panhapiseth Lim; drama-3).
chapter: which chapter of PLAN.md the scene belongs to.
Every claim maps to presentation/data/story.json or the report (see CLAIMS.md).
Say "we"; AI agents wrote the code and we directed, decided and checked. Never claim hand-solving.
Vocabulary is the same as the guide and slides: station, link, short pair, route, slot, window, try, request,
planner (quick planner, best planner), sharing limit (the padlock). Numbers are written as words for the voice.
"""

SCENES = [
    # ---- Cold open -------------------------------------------------------------------------------
    dict(id="hook", chapter="open", speaker="bryan", text=(
        "Request number nine is running out of time. Station six needs two linked quantum pairs with station two, "
        "and the clock stops at slot forty-five. Along the way sits a link. In each time window, it gets six tries to make a pair. "
        "Think of each try as a coin toss. Heads, a pair is made. Tails, nothing. "
        "Tails. Tails again. Kept to one route, the pairs never line up. The clock runs out, and request nine is turned away. "
        "So could it have been saved?")),
    dict(id="title", chapter="open", speaker="bryan", text=(
        "We rechecked a quantum network study from twenty twenty-four. "
        "Stick around: by the end, you'll see why two weak routes can beat one, and when they can't.")),

    # ---- 1. What is a quantum network made of? --------------------------------------------------
    dict(id="parts", chapter="parts", speaker="bryan", text=(
        "First, what are we trying to make? Entangled pairs: two particles whose measurements are linked, "
        "with one particle held at each station. Our network has nine stations in a three by three grid, "
        "with links between neighbours. A link can only make a pair between its two neighbours. We call that a short pair.")),
    dict(id="tries", chapter="parts", speaker="bryan", text=(
        "The clock ticks in slots, and every ten slots make one window. In each window, every link gets six tries. "
        "The chance that a try works is called q. When q is one half, each try is a fair coin. "
        "When q is nine tenths, the coin is loaded in our favour.")),
    dict(id="swap", chapter="parts", speaker="bryan", text=(
        "But station six and station two are not neighbours. So the network makes a short pair on every link of a route, "
        "and each station in between joins them. It measures its two particles together. "
        "Both short pairs are used up, and the stations on either side now share one longer pair. This join is called a swap.")),
    dict(id="rules", chapter="parts", speaker="bryan", text=(
        "Two more rules make this hard. When a window ends, every unused pair is thrown away. "
        "Requests can wait for the next window. Pairs can't. "
        "And every request is all or nothing. For request nine, that means two pairs, in the same window.")),

    # ---- 2. Why would anyone split a request? ----------------------------------------------------
    dict(id="chain", chapter="split", speaker="bryan", text=(
        "So why would anyone split a request? Because a route works like a chain. "
        "Every long pair needs one short pair from every link along the route. "
        "Here, the links made five, two, and four short pairs. After two long pairs, the middle link is empty. "
        "So this route can deliver two. Not the sum. Not the average. Its weakest link.")),
    dict(id="toy", chapter="split", speaker="bryan", text=(
        "Now a request needs four pairs. Three routes lead there, and their weakest links allow two, two, and one. "
        "No single route is enough. But two of them share no link, so split the request: two plus two, and it fits.")),
    dict(id="claim", chapter="split", speaker="bryan", text=(
        "That is the idea behind a twenty twenty-four paper by Halder, Matus and Fettweis. "
        "A planner decides which requests to serve, and how. With the paper's best planner and good links, "
        "splitting turned away twenty-seven percent of requests. One route turned away forty-two percent. We set out to check that.")),

    # ---- 3. Did the claim hold up? (Part A) -------------------------------------------------------
    dict(id="rebuild", chapter="partA", speaker="bryan", text=(
        "How do you check a paper? Our A I agents, directed by us, rebuilt its model in Python. "
        "Two planners matter most. The best planner finds the best possible plan for each window. "
        "The quick planner decides one request at a time, most urgent first.")),
    dict(id="seed", chapter="partA", speaker="bryan", text=(
        "Could one planner just get luckier? Not here. This die stands for the seed: the starting number that fixes every coin toss. "
        "Same seed, same requests, same tosses, for every planner. We ran thirty seeds for every setting.")),
    dict(id="checks", chapter="partA", speaker="bryan", text=(
        "Before trusting any result, we tested tiny networks with known answers. "
        "In one, a request wants four pairs and another wants one. The best planner splits the big one and serves both, "
        "and a separate program that tries every possible plan agrees. "
        "And in one thousand three hundred seventy-two windows, the quick planner never beat the best one.")),
    dict(id="resultA", chapter="partA", speaker="bryan", text=(
        "So, does splitting help? With coin-toss links, the quick planner kept to one route turned away sixty-nine percent of requests. "
        "Allowed to split, forty-eight. The best planner went from eleven percent down to seven. "
        "Splitting helped at every setting we tried.")),
    dict(id="gap", chapter="partA", speaker="bryan", text=(
        "Did we match the paper's numbers? No. On good links it reports forty-two and twenty-seven percent. We got almost zero. "
        "The paper doesn't say exactly what made its network so busy, and ours stayed calm. "
        "When we tried other readings of the paper, our numbers came much closer to its own. "
        "So the direction held. The numbers did not.")),

    # ---- 4. Does it survive a quantum simulator? (Part B) ---------------------------------------
    dict(id="sim", chapter="partB", speaker="bryan", text=(
        "Our model is a simplification. So does splitting survive a quantum network simulator? "
        "Q-Net-Sim is free software that simulates each step: the short pairs, the swap that joins them, "
        "and the message that finishes the job.")),
    dict(id="simwin", chapter="partB", speaker="bryan", text=(
        "Now we count requests served. On two separate routes, with only four tries per link and four pairs per request, "
        "splitting served ninety-eight percent. One route served thirty-one.")),
    dict(id="simloss", chapter="partB", speaker="bryan", text=(
        "But then we let the simulator lose one message in ten. Splitting served twenty-eight percent. One route served thirty-nine. "
        "Why the reversal? A swap only works if its messages arrive. The second route is often longer, so it sends more messages, "
        "and more of them can get lost. In our simulator, one ruined pair fails the whole request. "
        "That's our best explanation. We didn't test it separately.")),

    # ---- 5. Can a small change close the gap? (Part C) -------------------------------------------
    dict(id="lock", chapter="partC", speaker="bryan", text=(
        "Back to the quick planner. Why was it so far behind the best one? "
        "It has a rule the best planner doesn't: a route may give one request at most half of what its weakest link can deliver. "
        "Think of a padlock on the other half, saving room for others.")),
    dict(id="predict", chapter="partC", speaker="bryan", text=(
        "So we tried one small change. On a request's last chance before its deadline, open the padlock. "
        "Before running anything, we wrote down a prediction: at least three percentage points fewer requests turned away. "
        "We saved it the day before the first result.")),
    dict(id="resultC", chapter="partC", speaker="bryan", text=(
        "Did it work? Yes. Requests turned away fell from forty-eight percent to twenty-five. "
        "Then the surprise. Remove the padlock for every request, and it fell to nine, close to the best planner's seven. "
        "The last-chance exception helped. But the padlock itself was the bigger cost.")),

    # ---- 6. What can't we claim, and how was it built? ------------------------------------------
    dict(id="limits", chapter="honest", speaker="bryan", text=(
        "What can't we claim? In our planning model, joins always work, and pairs don't fade inside a window. "
        "The simulator is a rough check, not a quantum computer. "
        "And everything holds only for the networks and settings we chose.")),
    # ---- 7. How did two students build this? (AI agents) -----------------------------------------
    dict(id="ai_team", chapter="agents", speaker="bryan", text=(
        "And here's the honest part: we didn't type the code. A I agents did. "
        "The lead was Claude Code, from Anthropic. It split the work among three helpers, and each helper is just a written set of instructions. "
        "A builder writes one task and its tests. A hostile reviewer's only job is to find our mistakes. "
        "A showrunner checks the talks. And Codex, from Open A I, gave outside critiques.")),
    dict(id="ai_rules", chapter="agents", speaker="bryan", text=(
        "We gave them strict rules. Touch only the files your task names. Never weaken a test to make it pass. "
        "Never guess a function name: check the library's real code. Never type a result by hand. "
        "And if a choice isn't written down, stop and ask us.")),
    dict(id="ai_loop", chapter="agents", speaker="bryan", text=(
        "Then every task went through the same loop. We asked. A builder built. The reviewer attacked. "
        "Programs judged, with tests that know the right answers and a rule checker for every plan. "
        "And we decided: keep it, change it, or reject it. Our log holds thirty-five of those decisions, and nine are rejections.")),
    dict(id="ai_reject", chapter="agents", speaker="bryan", text=(
        "Here's one. The A I planned to make links fail with the simulator's built-in link loss. "
        "We read Q-Net-Sim's own code: that setting never touches entangled pairs. "
        "So we rejected the plan and built our own coin tosses instead. "
        "And anyone can rerun the whole study from our instructions.")),

    # ---- Callback and thanks ---------------------------------------------------------------------
    dict(id="callback", chapter="end", speaker="bryan", text=(
        "So, could request nine have been saved? In the same run, yes. Allowed to split, the quick planner served it on its very last chance: "
        "one pair on each of two routes. Splitting helped when pairs were scarce, and hurt when messages got lost. "
        "And the rule meant to save room for others turned out to be the biggest cost.")),
    dict(id="thanks", chapter="end", speaker="bryan", text=(
        "Thank you for watching. Now we'll walk you through our checks, the gap with the paper, and the change we tested.")),
]

# written form -> how the voice should say it
SPOKEN = [
    ("Q-Net-Sim", "Q Net Sim"),
    ("Fettweis", "Fett-vice"),
    ("Halder", "Hall-der"),
    ("A I", "A.I."),
]
