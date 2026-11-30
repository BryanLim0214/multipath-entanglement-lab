"""Fish Audio settings for the pre-talk film (see the paper-explainer-video skill, references/voice.md).
The API key is read from ENV_PATH only; it is never copied here."""

VOICES = {"bryan": "7d218a0224824a9bafb03b9be5e37fed"}      # Fish voice clone of Panhapiseth (Bryan) Lim
MODEL_FOR = {"bryan": "drama-3"}

DIRECTIONS = {
    "hook": "quiet suspense, storyteller leaning in, close to the listener",
    "title": "warm, confident, a small smile",
    "parts": "curious and clear, like showing a friend something new",
    "tries": "relaxed, playful with the coin idea",
    "swap": "careful and clear, a little wonder",
    "rules": "matter-of-fact, then firm on the rule",
    "chain": "building to a reveal, then a confident landing",
    "toy": "brisk and bright, a small aha at the end",
    "claim": "neutral, measured, reporting a claim",
    "rebuild": "practical and direct",
    "seed": "light, reassuring",
    "checks": "careful, steady, trustworthy",
    "resultA": "confident, quietly pleased",
    "gap": "honest and calm, a beat of disappointment",
    "sim": "curious, raising the stakes",
    "simwin": "quietly impressed",
    "simloss": "a turn, puzzled, then thoughtful and explaining",
    "lock": "curious detective, figuring it out",
    "predict": "serious, careful, a promise",
    "resultC": "pleased, then genuinely surprised",
    "limits": "honest and calm, plain",
    "ai_team": "direct and sincere, owning it, a little proud of the team",
    "ai_rules": "firm and crisp, reading out the rules one by one",
    "ai_loop": "steady rhythm, confident, then plain on the numbers",
    "ai_reject": "storyteller, a small twist, then calm and sure",
    "callback": "warm callback, satisfied, reflective",
    "thanks": "warm, smiling, friendly",
}

INLINE = {
    "hook": [("Tails. Tails again.", "a little tense"), ("So could it have been saved?", "soft, wondering")],
    "chain": [("Not the sum.", "slow, deliberate")],
    "gap": [("So the direction held.", "plain and firm")],
    "simloss": [("Why the reversal?", "puzzled"), ("That's our best explanation.", "honest, lower")],
    "resultC": [("Then the surprise.", "genuinely surprised")],
    "callback": [("And the rule meant to save room", "a wry smile")],
    "ai_team": [("we didn't type the code.", "plain, honest")],
    "ai_reject": [("Here's one.", "leaning in")],
}

PACE = "natural conversational pace"
VOCAB = ("QuNetSim, Q Net Sim, Halder, Matus, Fettweis, entangled pairs, short pair, swap, station, link, route, "
         "slot, window, request nine, q, seed, planner, padlock, percentage points, A.I., Claude Code, Anthropic, Codex, OpenAI, showrunner")
HOMOPHONES = {"cue": "q", "queue": "q", "kyu": "q", "q-net-sim": "q net sim", "qnetsim": "q net sim"}
ENV_PATH = r"E:\Petoi\presentation\video\.env"
PAUSE_CAP = 0.38
PART_GAP = 0.14
