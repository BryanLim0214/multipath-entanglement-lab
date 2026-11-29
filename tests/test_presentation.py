"""Checks for the live talk in presentation/: its numbers come from data, both scripts are complete
and fit the run time (10 minutes for v2), every milestone has a source, the hero request is real, the checklist snapshot
is current, every 3D asset is credited, and the vendored files are unchanged.

v2 ("One request's night", story/script_v2.json, js/scenes2/) is the default talk; v1
(story/script.json, js/scenes/) stays as the fallback behind ?v1. v3 ("How we checked it",
story/script_v3.json, js/scenes3/) has its own checks in tests/test_presentation_v3.py; here it only
gets the shared checks (placeholders, scene count and run time, scene modules).
"""
import hashlib
import importlib.util
import json
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
PRES = ROOT / "presentation"
PLACEHOLDER = re.compile(r"\{\{(?:pct:)?([A-Za-z0-9]+)\}\}")

# name: (script, scene registry, scene count, scene whose kid lines may type years, run time in s)
SCRIPTS = {
    "v1": ("story/script.json", "js/scenes/index.js", 13, "s1", 900),
    "v2": ("story/script_v2.json", "js/scenes2/index.js", 10, "s2", 600),
    "v3": ("story/script_v3.json", "js/scenes3/index.js", 12, None, 600),
}
THREE_LEVEL = [name for name in SCRIPTS if name != "v3"]  # v3 steps have screen/say, not kid/student/expert


def need_files(name, *rels):
    """Skip a v3 check while its script or scene registry has not been built yet."""
    for rel in rels:
        if name == "v3" and not (PRES / rel).exists():
            pytest.skip(f"{rel} does not exist yet")


def load(rel):
    return json.loads((PRES / rel).read_text(encoding="utf-8"))


def exporter():
    spec = importlib.util.spec_from_file_location("export_story", PRES / "tools" / "export_story.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def all_steps(script):
    return [(scene, step) for scene in script["scenes"] for step in scene["steps"]]


def test_story_json_matches_a_fresh_export():
    fresh = json.dumps(exporter().build(), indent=1, ensure_ascii=False) + "\n"
    assert (PRES / "data" / "story.json").read_text(encoding="utf-8") == fresh, "rerun presentation/tools/export_story.py"


@pytest.mark.parametrize("name", SCRIPTS)
def test_every_placeholder_resolves(name):
    need_files(name, SCRIPTS[name][0])
    num = load("data/story.json")["num"]
    missing = []
    for scene, step in all_steps(load(SCRIPTS[name][0])):
        for field in ("kid", "student", "expert", "notes", "shot"):
            for key in PLACEHOLDER.findall(step.get(field, "")):
                if key not in num:
                    missing.append(f"{step['id']}.{field}: {key}")
    assert not missing, missing


@pytest.mark.parametrize("name", SCRIPTS)
def test_percent_placeholders_are_fractions(name):
    need_files(name, SCRIPTS[name][0])
    num = load("data/story.json")["num"]
    for _, step in all_steps(load(SCRIPTS[name][0])):
        for field in ("kid", "student", "expert"):
            for key in re.findall(r"\{\{pct:([A-Za-z0-9]+)\}\}", step.get(field, "")):
                assert 0 <= float(num[key]) <= 1.5, f"{step['id']}: {key}"


@pytest.mark.parametrize("name", SCRIPTS)
def test_scene_count_and_run_time(name):
    """v1 is the 15-minute cut; v2 and v3 run 10 minutes."""
    need_files(name, SCRIPTS[name][0])
    path, _, count, _, seconds = SCRIPTS[name]
    script = load(path)
    assert [s["id"] for s in script["scenes"]] == [f"s{i}" for i in range(count)]
    assert sum(s["budget_s"] for s in script["scenes"]) == seconds


@pytest.mark.parametrize("name", THREE_LEVEL)
def test_every_step_has_three_levels_a_cue_and_notes(name):
    for scene, step in all_steps(load(SCRIPTS[name][0])):
        assert step["id"].startswith(scene["id"] + ".")
        for field in ("kid", "student", "expert", "cue", "notes"):
            assert step.get(field, "").strip(), f"{step['id']} has no {field}"


@pytest.mark.parametrize("name", THREE_LEVEL)
def test_kid_lines_have_no_typed_numbers(name):
    path, _, _, years_scene, _ = SCRIPTS[name]
    for scene, step in all_steps(load(path)):
        if scene["id"] == years_scene:
            continue  # years, each backed by story/sources.md
        bare = PLACEHOLDER.sub("", step["kid"])
        assert not re.search(r"\d", bare), f"{step['id']} kid line types a number: {step['kid']}"


@pytest.mark.parametrize("name", SCRIPTS)
def test_every_scene_has_a_module(name):
    need_files(name, SCRIPTS[name][0], SCRIPTS[name][1])
    path, registry, _, _, _ = SCRIPTS[name]
    index = (PRES / registry).read_text(encoding="utf-8")
    exported = re.search(r"export const SCENES = \{([^}]*)\}", index).group(1)
    for scene in load(path)["scenes"]:
        assert re.search(rf"\b{scene['id']}\b", exported), scene["id"]


def test_storyboard_covers_every_v1_scene():
    board = (PRES / "story" / "STORYBOARD.md").read_text(encoding="utf-8")
    for scene in load("story/script.json")["scenes"]:
        assert f"| {scene['id']} |" in board, scene["id"]
        assert f"{scene['budget_s']} s" in board, scene["id"]


def test_every_milestone_has_a_checked_source():
    story = load("data/story.json")
    history = {h["id"]: h for h in story["history"]}
    assert len(history) >= 10
    for h in history.values():
        assert 1900 < h["year"] <= 2026 and h["citation"] and h["link"], h["id"]
    wanted = [m for s in load("story/script.json")["scenes"] for st in s["steps"] for m in st.get("milestones", [])]
    assert set(wanted) == set(history), "v1 scene s1 must show every milestone in sources.md exactly"


def test_v2_chapters_state_a_part_a_question_and_a_shot():
    script = load("story/script_v2.json")
    last = script["scenes"][-1]["id"]
    for scene in script["scenes"]:
        assert scene.get("part"), scene["id"]
        if scene["id"] not in ("s0", last):  # the prologue and the epilogue ask nothing
            assert scene.get("question", "").endswith("?"), f"{scene['id']} needs the question it answers"
        for step in scene["steps"]:
            assert step.get("shot", "").strip(), f"{step['id']} has no shot"


def test_v2_thread_stops_exist_and_the_journey_is_complete():
    """The talk's milestones exist; the project journey (shown in the deck and the guide) is complete."""
    story = load("data/story.json")
    stops = {t["id"]: t for t in story["timeline"]}
    shown = [m for s in load("story/script_v2.json")["scenes"] for st in s["steps"] for m in st.get("milestones", [])]
    assert all(m in stops for m in shown), [m for m in shown if m not in stops]
    work = [t["id"] for t in story["timeline"] if t["kind"] == "work"]
    assert work == [f"J{i}" for i in range(1, len(work) + 1)], "the journey stops run J1, J2, ... in order"
    tracker = (ROOT / "tracker.yaml").read_text(encoding="utf-8")
    for t in story["timeline"]:
        for item in t.get("items", []):
            assert re.search(rf"\b{re.escape(item['id'])}\b", tracker), f"{t['id']}: {item['id']} is not in tracker.yaml"


def test_v2_script_never_types_the_hero():
    text = (PRES / "story" / "script_v2.json").read_text(encoding="utf-8")
    assert not re.search(r"request \d", text), "use {{heroId}}; the exporter picks the hero from the data"


def test_the_hero_is_real_and_its_story_matches_the_traces():
    hero = load("data/story.json")["hero"]
    run = json.loads((ROOT / "quantumlab" / "data" / "arena.json").read_text(encoding="utf-8"))["runs"][hero["run"]]
    req = next(r for r in run["requests"] if r[0] == hero["id"])
    assert (req[1], req[2], req[3]) == (hero["from"], hero["to"], hero["pairs"])

    def served(trace):
        return [w for w, win in enumerate(run["traces"][trace]["windows"]) if any(a["request"] == hero["id"] for a in win["allocations"])]

    assert served("SP-Heu") == [] and hero["fate"]["SP-Heu"]["served_round"] is None
    assert served("MP-Heu") == [hero["fate"]["MP-Heu"]["served_round"] - 1]
    assert len(hero["fate"]["MP-Heu"]["paths"]) >= 2, "the hero is served by splitting"
    assert hero["fate"]["MP-Heu"]["served_round"] == hero["fate"]["SP-Heu"]["last_round"], "served on its last chance"
    assert served("MP-Heu-d1") == [hero["fate"]["MP-Heu-d1"]["served_round"] - 1]
    assert len(hero["fate"]["MP-Heu-d1"]["paths"]) == 1, "with the rule off it gets through on one route"


def test_checklist_snapshot_matches_the_current_tracker():
    snap = load("data/checklist.json")
    # Hashed as text (universal newlines), like snapshot_checklist.py, so line endings do not matter.
    digest = hashlib.sha256((ROOT / "tracker.yaml").read_text(encoding="utf-8").encode("utf-8")).hexdigest()
    assert snap["tracker_sha256"] == digest, "rerun tools/check_tracker.py, then presentation/tools/snapshot_checklist.py"


def test_every_asset_is_credited_with_its_hash():
    credits = (PRES / "assets" / "ATTRIBUTION.md").read_text(encoding="utf-8")
    rows = dict(re.findall(r"^\| (models/\S+|textures/\S+) \|.*\| ([0-9a-f]{64}) \|$", credits, re.M))
    files = [p for p in (PRES / "assets").rglob("*") if p.suffix in (".glb", ".webp")]
    assert files, "no assets found"
    for p in files:
        rel = p.relative_to(PRES / "assets").as_posix()
        assert rel in rows, f"{rel} has no row in ATTRIBUTION.md"
        assert hashlib.sha256(p.read_bytes()).hexdigest() == rows[rel], f"{rel} changed; update its sha256"


def test_vendored_files_match_their_hashes():
    sources = (PRES / "vendor" / "SOURCES.md").read_text(encoding="utf-8")
    rows = re.findall(r"^([0-9a-f]{64})  (.+)$", sources, re.M)
    assert len(rows) > 50
    for digest, rel in rows:
        assert hashlib.sha256((PRES / "vendor" / rel.strip()).read_bytes()).hexdigest() == digest, rel
