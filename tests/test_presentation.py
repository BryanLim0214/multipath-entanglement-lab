"""Checks for the live talk in presentation/: its numbers come from data, its script is complete
and fits 15 minutes, every history milestone has a source, and the vendored files are unchanged.
"""
import hashlib
import importlib.util
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PRES = ROOT / "presentation"
PLACEHOLDER = re.compile(r"\{\{(?:pct:)?([A-Za-z0-9]+)\}\}")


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


def test_every_placeholder_resolves():
    num = load("data/story.json")["num"]
    script = load("story/script.json")
    missing = []
    for scene, step in all_steps(script):
        for field in ("kid", "student", "expert", "notes"):
            for key in PLACEHOLDER.findall(step.get(field, "")):
                if key not in num:
                    missing.append(f"{step['id']}.{field}: {key}")
    assert not missing, missing


def test_percent_placeholders_are_fractions():
    num = load("data/story.json")["num"]
    for _, step in all_steps(load("story/script.json")):
        for field in ("kid", "student", "expert"):
            for key in re.findall(r"\{\{pct:([A-Za-z0-9]+)\}\}", step[field]):
                assert 0 <= float(num[key]) <= 1.5, f"{step['id']}: {key}"


def test_script_has_thirteen_scenes_in_fifteen_minutes():
    script = load("story/script.json")
    ids = [s["id"] for s in script["scenes"]]
    assert ids == [f"s{i}" for i in range(13)]
    assert sum(s["budget_s"] for s in script["scenes"]) == 900


def test_every_step_has_three_levels_a_cue_and_notes():
    for scene, step in all_steps(load("story/script.json")):
        assert step["id"].startswith(scene["id"] + ".")
        for field in ("kid", "student", "expert", "cue", "notes"):
            assert step.get(field, "").strip(), f"{step['id']} has no {field}"


def test_kid_lines_have_no_typed_numbers():
    for scene, step in all_steps(load("story/script.json")):
        if scene["id"] == "s1":
            continue  # years, each backed by story/sources.md
        bare = PLACEHOLDER.sub("", step["kid"])
        assert not re.search(r"\d", bare), f"{step['id']} kid line types a number: {step['kid']}"


def test_storyboard_covers_every_scene():
    board = (PRES / "story" / "STORYBOARD.md").read_text(encoding="utf-8")
    script = load("story/script.json")
    for scene in script["scenes"]:
        assert f"| {scene['id']} |" in board, scene["id"]
        assert f"{scene['budget_s']} s" in board, scene["id"]


def test_every_milestone_has_a_checked_source():
    story = load("data/story.json")
    history = {h["id"]: h for h in story["history"]}
    assert len(history) >= 10
    for h in history.values():
        assert 1900 < h["year"] <= 2026 and h["citation"] and h["link"], h["id"]
    wanted = [m for s in load("story/script.json")["scenes"] for st in s["steps"] for m in st.get("milestones", [])]
    assert set(wanted) == set(history), "scene s1 must show every milestone in sources.md exactly"


def test_every_scene_has_a_module():
    index = (PRES / "js" / "scenes" / "index.js").read_text(encoding="utf-8")
    exported = re.search(r"export const SCENES = \{([^}]*)\}", index).group(1)
    for scene in load("story/script.json")["scenes"]:
        assert re.search(rf"\b{scene['id']}\b", exported), scene["id"]


def test_vendored_files_match_their_hashes():
    sources = (PRES / "vendor" / "SOURCES.md").read_text(encoding="utf-8")
    rows = re.findall(r"^([0-9a-f]{64})  (.+)$", sources, re.M)
    assert len(rows) > 50
    for digest, rel in rows:
        assert hashlib.sha256((PRES / "vendor" / rel).read_bytes()).hexdigest() == digest, rel
