# Video plan: "One request, two roads" (about 10 minutes)

Played before the class presentation, so the audience already knows the story, the words and the pictures when the slides come up. It is a film, not a presentation: one real request is followed from start to finish, and every idea the slides use is shown happening.

## 1. Lessons we are not repeating (from the STS film, the Petoi video and the other projects)

| What went wrong before | What we do instead |
|---|---|
| Small text on big dark frames; cards parked top-left; empty space (STS contact sheets) | Every frame is composed edge to edge around one subject; labels sit on the object; minimum 40 px body, 60 px titles |
| Dense tables and charts that were "decoding exercises" (14-scenario chart) | At most one comparison per shot, built in steps; the plot is taught ("how to read it") before the number lands |
| A grey or flat 3D world, "half-made CG" | Real objects rendered in Blender with real materials (brass coins, resin dice, glass beads, a wooden board, a steel chain), proper lighting and depth of field |
| Robotic or monotone voice; time-stretching | drama-3 with per-scene and per-phrase directions; never time-stretched; length fitted by cutting words |
| Inaudible or generic music; a whoosh on every cut | An original score with one recurring motif; few sound effects, each tied to an event (a coin landing, a chain snapping) |
| Stale on-screen text after script edits; numbers that disagreed between scenes | Every number comes from `presentation/data/story.json`; every cue is checked by `check_cues.py`; one claims ledger |
| Static holds, boring cuts, bad camera angles (WoW film, AMV notes) | A shot list with a camera move and a reason for every shot; no hold over 6 s; transitions that carry an object from one shot to the next |
| Approving from small contact sheets | Full-size stills of every key moment checked by eye before the long render |
| Vocabulary confusion (this project) | One vocabulary, the same as the guide and slides: station, link, short pair, route, window, try, request, priority |

## 2. Style (to confirm with three style frames before production)

**"Infographics Show" pace and clarity, but premium, not generic cartoon:**
- **2D layer:** flat, bold infographic motion graphics. Clean vector shapes, thick confident lines, a small strong palette (UTPB orange for the request, teal for "served", vermilion for "turned away", slate for the network), big kinetic numbers, labels that pop onto objects, icon pictograms instead of cartoon people. Constant purposeful motion, like the channel, but no stock characters or faces.
- **3D layer (Blender, Cycles):** real objects on a tabletop: the network as brass pegs on a dark wooden board joined by threads; **real coins** for tries (heads = the try works); **a real die** for the seed; **glass beads** for short pairs; **an hourglass** for a window; **a steel chain** for the weakest link; **paper tickets** for requests.
- **Mixed on purpose:** 3D object shots for the physical intuition, 2D for the logic and the numbers, and match cuts between them (a real coin flips into a flat coin icon; the board's threads turn into the 2D grid).

**Gate:** three style frames for you to approve before anything else is built:
1. the 3D board with coins mid-flip;
2. a 2D infographic beat (the weakest link with numbers);
3. a mixed frame (the real chain with 2D labels).

## 3. The story (chapters titled as questions)

**The analogy carried through:** each link flips coins to make pairs. A route is a chain, only as strong as its weakest link. Splitting a request is using two chains at once.

**The real trace carried through:** request 9 from our real run (q = 0.5, seed 0). Station 6 needs 2 pairs with station 2 before slot 45. The quick planner kept to one route turns it away; allowed to split, it serves request 9 on its last chance; the best planner serves it in window 3.

| Time | Chapter | What happens on screen | Criteria it covers |
|---|---|---|---|
| 0:00–0:45 | **Cold open** | Close-up: a coin spins on a link and lands tails. Again. A ticket "6 to 2, 2 pairs, by slot 45" waits as an hourglass runs out and the ticket is stamped "turned away". "Could request 9 have been saved?" | Hook, the problem |
| 0:45–1:05 | Title + promise | Title; "By the end you will know why two weak roads can beat one, and when they can't." | Title |
| 1:05–2:40 | **What is a quantum network made of?** | Board of 9 stations; a link makes short pairs by flipping 6 coins per window (q = chance of heads); a swap joins two short pairs at a middle station (the beads click together); pairs vanish when the hourglass empties; requests wait | Network and request model, q, windows, swap |
| 2:40–3:50 | **Why would anyone split a request?** | The steel chain with tags 5, 2, 4; it can lift only 2; Toy 1 board: no single chain carries 4, two chains do; the paper's claim 27% vs 42% | Problem statement, weakest link, paper summary |
| 3:50–5:15 | **Did the paper's claim hold up?** | Our rebuild: the real die rolls seeds 1 to 30, the same luck for every planner; the best planner vs the quick planner; checks (Toy 1 solved on the board, brute force, 1,372 windows); the F1 result built in steps (69% vs 48%); honest gap: the paper's levels did not repeat | Setup, correctness, Part A plot, comparison with the paper |
| 5:15–6:45 | **Does it survive a real quantum simulator?** | QuNetSim: the swap done for real; tries made scarce: 98% vs 31%; the surprise: when messages get lost, splitting falls to 28% vs 39%, because a longer second chain has more places to break | Part B setup and results, Part B vs Part A |
| 6:45–8:15 | **Can a small change close the gap?** | The sharing limit as a padlock on half of a chain; our rule: unlock it on the last chance; the prediction sealed in an envelope before testing; result 48% to 25%; the twist: no lock at all, 9% | Part C hypothesis and result |
| 8:15–8:40 | **What can't we claim?** | Limits on four cards that flip | Limitations |
| 8:40–10:10 | **How did two students build this with AI agents?** | The agent team as real printed instruction cards dealt onto the board (Claude Code lead with the real Anthropic/Claude logos; builder, hostile reviewer, showrunner; Codex with the real OpenAI logo); the real rules from `.claude/agents/builder.md` highlighted line by line as they are spoken; the loop (we ask → builder → reviewer → programs judge → we keep, change or reject) with a live counter: 35 decisions, 9 rejections; the rejected QuNetSim link-loss plan stamped "rejected" with the same stamp as the cold open | AI use (multi-agent system, prompts), reproducibility |
| 10:10–10:40 | Callback + thanks | Back to the board: request 9's two chains light up on its last chance; "Thank you" | Ending |
| 10:40–11:00 | Credits | Sources, tools, AI and synthetic-voice disclosure | Honesty |

Runtime cap: **11:00** (raised from 10:30 for the AI chapter). Narration: 1,323 words, about 9.1 minutes of speech.

## 4. Voice

- **Narrator:** your Fish clone (Panhapiseth Lim), on drama-3 with scene and phrase directions. The key is read only from `E:\Petoi\presentation\video\.env`.
- **No co-host by default.** Dr. Kumar is from a different course. If you want a second voice (for example Victor), we need a clone and his permission.
- **Budget:** $3.87 available; a full take costs about $0.11. Spending cap $1.00, including retakes.

## 5. Sound

- The original score (`score.py`) with a four-note motif on: the title, the key idea (weakest link), the big result, the surprise, and the callback.
- Sound effects only for real events: a coin landing, beads clicking, a chain snapping, a stamp, a padlock opening. CC0 or synthesized, credited.
- Mixed to −16 LUFS, music at least 18.5 dB under the voice, dips before reveals.

## 6. Build pipeline (from the paper-explainer-video skill)

1. **Script and truth:**
   - `video/script.py` and `video/CLAIMS.md` (every number from `story.json`);
   - a hostile beginner-panel review by Codex.
   - **Gate:** you read the script.
2. **Style frames** (section 2). **Gate:** you approve the look.
3. **Voice:** plan, gen, Whisper check, build, pitch check.
4. **Blender shots:**
   - one `.blend` scene (board, coins, die, beads, hourglass, chain, tickets) with CC0 materials and HDRIs from Poly Haven;
   - scripted cameras, physics for the coin flips and die roll;
   - rendered as image sequences timed to the narration.
5. **Remotion film** (2D infographics plus the Blender clips): one act per chapter, every animation keyed to a spoken word.
6. **Review loop:**
   - text QA;
   - contact sheets checked by eye;
   - a hostile Codex frame review;
   - full-size stills of key moments;
   - fix, then repeat.
7. **Audio and captions:** score, mix, captions (≤2 lines, ≤42 characters per line).
8. **Final:** per-act renders, assembly, QA report (runtime, loudness, freeze, black frames, Whisper WER).
   - **Deliverables:** a clean MP4, a captioned MP4, and VTT/SRT files.

## 7. What I need from you

1. Approve this story and chapter plan, or change it.
2. After step 1: read the script.
3. After step 2: approve the style frames.
