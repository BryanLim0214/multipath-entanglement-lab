"""Checks for the v3 talk ("How we checked it", presentation/story/script_v3.json).

The rules are written as functions that return a list of problems, so they run on the real script and on a
tiny made-up script (a good one and a bad one) that proves each rule can fail. Tests on the real script skip
until story/script_v3.json exists. Code excerpts in data/story.json are compared with the source files.
"""
import importlib.util
import json
import re
import subprocess
import sys
import textwrap
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
PRES = ROOT / "presentation"
SCRIPT = PRES / "story" / "script_v3.json"
PLACEHOLDER = re.compile(r"\{\{(?:pct:)?([A-Za-z0-9]+)\}\}")
BANNED = ["night", "nights", "round", "rounds", "luck", "seat", "seats", "plane", "planes", "tonight"]
MAX_SCREEN_WORDS = 14
SCENES, SECONDS = 12, 600
PAPER_KEY = re.compile(r"^paperBR")
QUICK_KEY = re.compile(r"^br(SP|MP)Heu")


def load_module(name):
    spec = importlib.util.spec_from_file_location(name, PRES / "tools" / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def story():
    return json.loads((PRES / "data" / "story.json").read_text(encoding="utf-8"))


def words_of(step):
    word = step.get("word")
    return [] if not word else [word] if isinstance(word, str) else list(word)


def talk_fields(script):
    """Every spoken or shown text of the script as (where, text): screen, say, remember, questions, answers, vocabulary."""
    out = []
    for scene in script["scenes"]:
        out.append((f"{scene['id']}.remember", scene.get("remember", "")))
        for step in scene["steps"]:
            out += [(f"{step['id']}.screen", step.get("screen", "")), (f"{step['id']}.say", step.get("say", ""))]
            for i, qa in enumerate(step["if_asked"] if isinstance(step.get("if_asked"), list) else []):
                out += [(f"{step['id']}.q{i}", qa.get("q", "")), (f"{step['id']}.a{i}", qa.get("a", ""))]
    for v in script.get("vocabulary", []):
        out += [(f"vocab {v['word']}.plain", v.get("plain", "")), (f"vocab {v['word']}.example", v.get("example", ""))]
    return out


def whole_word(word, text):
    """True if `word` appears as a whole word in `text`, allowing a plural s or es, ignoring case."""
    return re.search(rf"\b{re.escape(word)}(s|es)?\b", text, re.I) is not None


# ---------- the rules; each returns a list of problems ----------
def schema_problems(script):
    bad = []
    for scene in script["scenes"]:
        for key in ("title", "remember", "budget_s"):
            if not scene.get(key):
                bad.append(f"{scene['id']} has no {key}")
        for step in scene["steps"]:
            for key in ("screen", "say", "shot", "notes"):
                if not str(step.get(key, "")).strip():
                    bad.append(f"{step['id']} has no {key}")
            if not isinstance(step.get("if_asked"), list):
                bad.append(f"{step['id']} if_asked is not a list")
            if isinstance(step.get("word"), list) and not 1 <= len(step["word"]) <= 3:
                bad.append(f"{step['id']} introduces {len(step['word'])} words at once")
    return bad


def placeholder_problems(script, num):
    bad = []
    for scene in script["scenes"]:
        for step in scene["steps"]:
            for field in ("shot", "notes", "cue"):
                bad += [f"{step['id']}.{field}: {k}" for k in PLACEHOLDER.findall(step.get(field, "")) if k not in num]
    for where, text in talk_fields(script):
        for mode, key in re.findall(r"\{\{(pct:)?([A-Za-z0-9]+)\}\}", text):
            if key not in num:
                bad.append(f"{where}: {key} is not in story.json")
            elif mode and not 0 <= float(num[key]) <= 1.5:
                bad.append(f"{where}: pct:{key} is not a fraction")
    return bad


def screen_length_problems(script, num):
    fill = load_module("export_script_md").fill
    return [f"{s['id']}: {len(fill(s['screen'], num).split())} words on screen"
            for sc in script["scenes"] for s in sc["steps"] if len(fill(s["screen"], num).split()) > MAX_SCREEN_WORDS]


def digit_problems(script):
    return [f"{where}: types a number: {text}" for where, text in talk_fields(script)
            if re.search(r"\d", PLACEHOLDER.sub("", text))]


def banned_problems(script):
    bad = []
    for where, text in talk_fields(script):
        if where.startswith("vocab") or where.endswith((".screen", ".say", ".remember")) or re.search(r"\.[qa]\d", where):
            bad += [f"{where}: uses '{w}'" for w in BANNED if re.search(rf"\b{w}\b", text, re.I)]
    return bad


def vocabulary_problems(script):
    vocab = [v["word"] for v in script["vocabulary"]]
    steps = [s for sc in script["scenes"] for s in sc["steps"]]
    introduced = [(i, w) for i, s in enumerate(steps) for w in words_of(s)]
    bad = [f"{w} is not in the vocabulary" for _, w in introduced if w not in vocab]
    bad += [f"{w} is introduced {sum(1 for _, x in introduced if x == w)} times" for w in vocab
            if sum(1 for _, x in introduced if x == w) != 1]
    for k, w in introduced:
        bad += [f"{w} (step {steps[k]['id']}) already appears on screen at {steps[j]['id']}"
                for j in range(k) if whole_word(w, steps[j]["screen"])]
    return bad


def code_key_problems(script, snippets):
    return [f"{s['id']}: code key {s['code']} is not in v3.snippets"
            for sc in script["scenes"] for s in sc["steps"] if s.get("code") and s["code"] not in snippets]


def budget_problems(script):
    bad = []
    if [s["id"] for s in script["scenes"]] != [f"s{i}" for i in range(SCENES)]:
        bad.append(f"scenes are not s0 to s{SCENES - 1}")
    total = sum(s["budget_s"] for s in script["scenes"])
    if total != SECONDS:
        bad.append(f"budgets sum to {total}, not {SECONDS}")
    return bad


def paper_mix_problems(script):
    bad = []
    for scene in script["scenes"]:
        for step in scene["steps"]:
            keys = set(PLACEHOLDER.findall(json.dumps(step)))
            if any(PAPER_KEY.match(k) for k in keys) and any(QUICK_KEY.match(k) for k in keys):
                bad.append(f"{step['id']} shows the paper's numbers and the quick planner's together")
    return bad


# ---------- the rules applied to a made-up script, so each one is shown to be able to fail ----------
GOOD = {
    "vocabulary": [{"word": "station", "plain": "a town on the map", "example": "{{gridCities}} stations in all"},
                   {"word": "link", "plain": "a road between two stations", "example": "{{qLow}} chance per try"}],
    "scenes": [{"id": "s0", "title": "One", "remember": "We checked it.", "budget_s": 600, "steps": [
        {"id": "s0.1", "screen": "A station on the map", "say": "This is a station.", "word": "station",
         "if_asked": [{"q": "Why?", "a": "Because."}], "shot": "wide", "notes": "n", "code": "capacity"},
        {"id": "s0.2", "screen": "The link between them", "say": "A link joins two stations.", "word": ["link"],
         "if_asked": [], "shot": "close", "notes": "n"}]}],
}
BAD = {
    "vocabulary": [{"word": "station", "plain": "a town with 9 houses", "example": "x"},
                   {"word": "link", "plain": "a road", "example": "x"}, {"word": "unused", "plain": "p", "example": "e"}],
    "scenes": [{"id": "s0", "title": "One", "remember": "Tonight we count 5.", "budget_s": 500, "steps": [
        {"id": "s0.1", "screen": "A link joins one two three four five six seven eight nine ten eleven twelve thirteen",
         "say": "The luck of the round.", "word": "station", "if_asked": [{"q": "Why 7?", "a": "Because."}],
         "shot": "wide", "notes": "{{paperBR}} {{brSPHeu}}", "code": "nope"},
        {"id": "s0.2", "screen": "A station", "say": "ok", "word": "link", "if_asked": "no", "shot": "", "notes": "n"}]}],
}
MISSING_KEY = {**GOOD, "scenes": [{**GOOD["scenes"][0], "remember": "{{nokey}}"}]}
NUM = {"gridCities": "9", "qLow": "0.5", "paperBR": "0.1", "brSPHeu": "0.3"}


def test_the_rules_accept_a_good_script():
    assert not (schema_problems(GOOD) + placeholder_problems(GOOD, NUM) + screen_length_problems(GOOD, NUM)
                + digit_problems(GOOD) + banned_problems(GOOD) + vocabulary_problems(GOOD)
                + code_key_problems(GOOD, {"capacity": {}}) + paper_mix_problems(GOOD))


@pytest.mark.parametrize("rule", [
    lambda: schema_problems(BAD), lambda: placeholder_problems(MISSING_KEY, NUM),
    lambda: screen_length_problems(BAD, NUM), lambda: digit_problems(BAD), lambda: banned_problems(BAD),
    lambda: vocabulary_problems(BAD), lambda: code_key_problems(BAD, {}), lambda: paper_mix_problems(BAD),
    lambda: budget_problems(BAD),
], ids=["schema", "placeholder", "screen", "digits", "banned", "vocabulary", "code", "paper_mix", "budget"])
def test_each_rule_can_fail(rule):
    assert rule()


def test_a_word_used_on_an_earlier_screen_is_caught():
    bad = vocabulary_problems(BAD)
    assert any("already appears on screen" in p for p in bad)
    assert any("unused is introduced 0 times" in p for p in bad)


# ---------- the code excerpts, against the source files ----------
def test_snippets_exist_and_match_the_source_files():
    snippets = story()["v3"]["snippets"]
    assert set(snippets) == {"capacity", "priority", "window", "checker", "share", "delta", "goal", "try", "swap", "split"}
    for key, s in snippets.items():
        lines = (ROOT / s["file"]).read_text(encoding="utf-8").splitlines()[s["start"] - 1:s["end"]]
        assert textwrap.dedent("\n".join(lines)).splitlines() == s["code"], f"{key} drifted from {s['file']}"
        assert len(s["code"]) <= 6 and 0 <= s["highlight"] < len(s["code"]), key


# ---------- the real script ----------
@pytest.fixture(scope="module")
def script():
    if not SCRIPT.exists():
        pytest.skip("presentation/story/script_v3.json does not exist yet")
    return json.loads(SCRIPT.read_text(encoding="utf-8"))


def test_schema(script):
    assert not schema_problems(script)


def test_placeholders_resolve(script):
    assert not placeholder_problems(script, story()["num"])


def test_screen_text_is_short(script):
    assert not screen_length_problems(script, story()["num"])


def test_no_typed_numbers(script):
    assert not digit_problems(script)


def test_no_banned_words(script):
    assert not banned_problems(script)


def test_vocabulary_is_introduced_once_and_before_use(script):
    assert not vocabulary_problems(script)


def test_code_keys_exist(script):
    assert not code_key_problems(script, story()["v3"]["snippets"])


def test_twelve_scenes_and_ten_minutes(script):
    assert not budget_problems(script)


def test_paper_and_quick_planner_numbers_never_share_a_step(script):
    assert not paper_mix_problems(script)


def test_script_markdown_is_fresh(script):
    run = subprocess.run([sys.executable, str(PRES / "tools" / "export_script_md.py"), "--check"],
                         capture_output=True, text=True)
    assert run.returncode == 0, run.stdout + run.stderr
