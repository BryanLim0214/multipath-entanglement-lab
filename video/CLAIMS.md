# Claims ledger: every fact in the film, its source, and its picture

Source keys are from `presentation/data/story.json` (`num.*`, `hero.*`, `paper.*`), generated from `results/`.

| Scene | Claim (as spoken) | Source | Visual |
|---|---|---|---|
| hook | each link gets six tries per window | config M = 6 (`experiments/configs/small.yaml`) | real coin flipping six times over a link |
| hook | request 9: station 6 to station 2, 2 pairs, by slot 45; turned away on one route | `hero.from/to/pairs/deadline_slot`, `hero.fate.SP-Heu.served_round = null` (run q = 0.5, seed 0) | paper ticket "6 → 2 · 2 pairs · by slot 45", hourglass, "turned away" stamp; chip "real request from our runs" |
| title | a 2024 study | Halder, Matus, Fettweis, IEEE GLOBECOM 2024 | title card with citation |
| parts | nine stations, three by three grid | config rows = cols = 3 | brass pegs on the board |
| tries | q = chance a try works; q = 0.5 and 0.9 used | config q 0.5 to 0.9 | coin; loaded coin |
| swap | middle station measures its two particles; both short pairs used up | `docs/PLAIN_GUIDE.md` 3.2; `partB_qunetsim/delivery.py` | two glass beads click into one long thread |
| rules | unused pairs thrown away at window end; requests wait; all or nothing | ASSUMPTIONS A25, model | hourglass empties, beads shatter; ticket stays |
| chain | route carries its weakest link (5, 2, 4 → 2) | illustrative example (guide 3.3) | real steel chain with tags; label "Illustrative" |
| toy | Toy 1: weakest links 2, 2, 1; split 2 + 2 fits | `tests/toy_expected.md` | Toy 1 board |
| claim | paper: 27% split vs 42% one route, best planner, q = 0.9 | `paper.blocking_ratio_q09` | two big numbers with the paper's citation |
| rebuild | five planners, sixty requests | config methods (5), R = 60 | five planner tiles |
| seed | thirty seeds per setting, same luck for every planner | config seeds 0–29 | real die; the same flips replayed for each planner |
| checks | Toy 1: best planner serves both; brute force agrees; 1,372 windows, quick never beat best | `tests/test_toys.py`, `test_bruteforce.py`, `num.auditWindows = 1372`, `num.auditViolations = 0` | board + counter |
| resultA | q = 0.5: quick 69% → 48%; best 11% → 7%; split won at every setting | `num.brSPHeuqFive = 0.69`, `brMPHeuqFive = 0.48`, `brSPILPqFive = 0.11`, `brMPILPqFive = 0.07`; F1 | F1 built in steps |
| gap | paper 42/27 at q = 0.9; ours almost zero | `paper.*`, `num.brSPILPqNine = 0.00`, `brMPILPqNine = 0.00` | side-by-side bars |
| sim | QuNetSim builds pairs step by step with swaps and messages | Part B, `delivery.py` | 3D swap with message particles |
| simwin | two branches: split 98%, one route 31% (4 pairs, 4 tries, q = 0.9) | `num.pbTwoBranchMPnFourqNine = 0.98`; slide 8 (31%) | two roads, served counters |
| simloss | 1 in 10 messages lost: split 28% vs one route 39% (grid, q = 1) | `num.pbFourGridMPnVardOne = 0.28`, `pbFourGridSPnVardOne = 0.39`, `pbDrop = 0.1` | messages dropping on a long route; label "likely reason, not tested" |
| lock | quick planner: at most half a route's weakest link | heuristic δ = 2 (`src/qmp/heuristic.py`) | padlock on half the chain |
| predict | prediction ≥ 3 points, saved the day before the first result | `docs/scope_note.md`; committed Nov 17 19:51, first result Nov 18 13:56 | sealed envelope, two dates |
| resultC | 48% → 25%; no limit 9%; best planner 7% | `num.brMPHeuqFive = 0.48`, `brMPHeuDeadqFive = 0.25`, `brMPHeuDoneqFive = 0.09`, `brMPILPqFive = 0.07` | F4 bars |
| limits | joins always work; pairs don't fade in a window; simulator is a rough check; holds only for our settings | report Limitations; slide 12 | four flip cards |
| ai_team | AI agents wrote the code; lead = Claude Code (Anthropic); helpers builder / hostile reviewer / showrunner are written instruction files; Codex (OpenAI) gave outside critiques | `.claude/agents/*.md`, `AI_LOG.md` (Codex rows, Nov 27) | 3D cards shot; logos |
| ai_rules | the five rules, quoted | `.claude/agents/builder.md` lines 11, 13, 19, 20, 21 (verbatim on screen) | code-window quote |
| ai_loop | 35 decisions logged, 9 record a rejection | `AI_LOG.md`: 35 table rows; 9 whose last column says rejected (counted 2026-11-30) | loop diagram, counters |
| ai_reject | QuNetSim link loss never touches entangled pairs, so we wrote our own tries | `AI_LOG.md` (Nov 17), probe P3; `partB_qunetsim/budget.py` lines 28-33 (verbatim on screen) | REJECTED stamp; code |
| callback | request 9 served by the quick planner with splitting on its last chance (window 5): one pair on 6-5-2, one on 6-3-2 | `hero.fate.MP-Heu.served_round = 5`, `paths` | board: two routes light up |
