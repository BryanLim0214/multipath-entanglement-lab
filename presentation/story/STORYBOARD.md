# Storyboard: Many roads or one?

This is the plan for the 15-minute live talk. The words on screen live in `script.json`, in three levels per step: kid, student and expert. Every number on screen is a `{{key}}` filled from `../data/story.json`, which `../tools/export_story.py` writes from `results/` and the generated report macros. History facts come from `sources.md`. The `showrunner` agent checks every scene against this file.

**Concept: the network plays itself.** The real traces drive both the picture and the music. Every placed pair is a note, every request lost for good is an off-key thud, and single path and multipath are two voices replaying the same dice. The room hears multipath win, then hears both honest twists.

**Look: ink and light.** The palette is warm graphite with porcelain cities, filament roads and photon gold. The method colors never change: multipath is blue, single path is vermillion and the extension is green. Titles are set in Fraunces, captions in Atkinson Hyperlegible and numbers in JetBrains Mono.

**Glossary.** The words used on screen and what each one really means are listed in `script.json` under `glossary`.

## Run of show

| Scene | Title | Budget | Steps | Picture | Sound | Data |
|---|---|---|---|---|---|---|
| s0 | Two bits of light | 40 s | s0.1, s0.2 | Darkness, one point of light, a pair is born and splits; the two strands start the thread; the title | Silence, one low tone, two glass bells a fifth apart split left and right; the title boom | none |
| s1 | The thread of time | 120 s | s1.1 to s1.5 | The camera travels along a double helix of light (an entangled pair through time); one click per milestone: the ring lights up and an editorial card shows year, kid line, fact and citation; drag to scrub | A warm drone; one bell per milestone, lower for older years | `sources.md` H1 to H13 |
| s2 | The world of the study | 110 s | s2.1 to s2.4 | The 3 by 3 grid builds; paper planes fill seats and the buzzer empties them; a middle city joins two pairs and phones both ends; grey paint grows hop by hop until the pair fails | City taps, launch whooshes, glass landings, soft misses, the buzzer, the join (two tones slide into one), phone chirps | `fidelity.json`, `attemptsM` |
| s3 | The question | 40 s | s3.1, s3.2 | One request on one vermillion road, then split over two blue roads; then one hundred requests per side, with the paper's turned-away share dropping out | One route hums, two roads hum; thuds for each turned-away request | `paperBRMPILPqNine`, `paperBRSPILPqNine` |
| s4 | Rebuilding it | 70 s | s4.1 to s4.3 | A wall of cards, one per real assumption; the paper's worked example replays step by step on its own graph; the seven slips | Paper ticks speeding up; one tick per walk step; a dry click per slip | `assumptions`, `fig1`, `auditWindows`, `paperSlipCount` |
| s5 | Same dice, two worlds | 90 s | s5.1 to s5.3 | Two grids replay one real run (seed 0, q = 0.5) round by round; a scoreboard between them; one real request is followed (turned away on one route, served when split); the 30-run result rises at the end | The data plays the music: plucks for one route on the left, glass bells for split on the right, thuds for requests lost | `quantumlab/data/arena.json`, `brSPHeuqFive`, `brMPHeuqFive` |
| s6 | Every result at once | 70 s | s6.1 to s6.3 | One ribbon of light per method across q, with interval shells; the paper's two printed values as gold rings far above ours; the gap between the quick and best-possible, split planners | Each ribbon draws with rising tones (height plays pitch); two high gold bells; an unresolved question motif | `landscape`, `paper` |
| s7 | Why our numbers are lower | 40 s | s7.1 | Pillars for the other reading rise toward the gold rings | Rising tones | `sensBRPerSlot*` |
| s8 | Inside the simulator | 80 s | s8.1 to s8.3 | Pairs built hop by hop on the two-route map; split wins when seats are short; on the grid, a 2-road route against a split whose second route has 4 roads, where more messages drop out of the air on the longer route | Landings, joins, chirps, two matching clicks; a crackle for each lost message, over a darker chord | `pb*` macros from `report/partB.tex` |
| s9 | The spare seat | 80 s | s9.1 to s9.3 | One route, six seats: three taken, three saved and glowing green; the buzzer; the saved seats dissolve unused; the numbers fall | A held green note; an answer to the question motif; the buzzer, a falling shimmer, silence, then the resolving chord | `brMPHeu*`, `ext*` |
| s10 | Your turn: the luck dial | 80 s | s10.1, s10.2 | Live planes at the chosen q; the measured share turned away; the spare-seat switch | The harmony brightens with luck; the dissonance clears with the rule off | `landscape`, `brMPHeuDone*`, `brMPILP*` |
| s11 | What held up | 50 s | s11.1, s11.2 | The grid alive with split pairs, the thread of time rising behind it back to 1935; the verdict, then the three limits | The pair motif, resolved; then the drone | `assumptionCount`, `pbWorseFourGrid` (the exception) |
| s12 | Thank you | 30 s | s12.1 | Thank you, the QR code to the live site, names | Two bells a fifth apart, one last time | none |

The budgets add up to 900 s, which is 15 minutes.

## Rules every scene follows

- Kid lines use no jargon and no typed numbers. History years in s1 are the one exception, and they come from `sources.md`.
- Both honest twists are shown plainly: splitting does worse under lost messages on the grid (s8.3), and the spare-seat rule, not the deadline, is the cost (s9.3). The paper's levels were not reproduced, and the talk says so (s6.2).
- Every effect belongs to an event. Nothing glows unless it emits in the story.
- One note per delivered pair in the twin worlds, so both voices sound the same amount per served request.
- Next plays a step with motion; Back jumps instantly. In s1, Next first steps through the milestones of the current step. Keys: arrows or PageUp/PageDown (clickers), E for the expert layer, M to mute, B to blank the screen, P for the presenter view, Q to cycle quality, F for full screen, 1 to 5 and S in the luck dial.
