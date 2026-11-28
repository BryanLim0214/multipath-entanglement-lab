"""Write presentation/data/story.json: every number the live talk shows, taken from generated files.

Sources are the report macros (report/numbers.tex, partB.tex, sensitivity.tex, all written from
results/), the QuantumLab exports, data/paper_values.yaml, ASSUMPTIONS.md and story/sources.md.
Run: .venv\\Scripts\\python.exe presentation\\tools\\export_story.py   (add --check to compare only)
"""
import hashlib
import json
import re
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "presentation" / "data" / "story.json"
MACRO_FILES = ["report/numbers.tex", "report/partB.tex", "report/sensitivity.tex"]
MACRO = re.compile(r"\\newcommand\{\\([A-Za-z]+)\}\{([^{}]*)\}")
PLAIN_VALUE = re.compile(r"^-?\d+(\.\d+)?$|^[a-z ]+$")
LANDSCAPE_METHODS = ["SP-SPF", "SP-Heu", "MP-Heu", "SP-ILP", "MP-ILP"]


def read_macros():
    """Every plain number or word macro from the generated report files, keyed by macro name."""
    num = {}
    for rel in MACRO_FILES:
        for name, value in MACRO.findall((ROOT / rel).read_text(encoding="utf-8")):
            if PLAIN_VALUE.match(value.strip()):
                num[name] = value.strip()
    return num


def count_rows(path, pattern):
    """Count the lines of a Markdown file that match a regex (assumption rows, numbered slips)."""
    rx = re.compile(pattern)
    return sum(1 for line in path.read_text(encoding="utf-8").splitlines() if rx.match(line))


def read_sources():
    """The history milestones table from presentation/story/sources.md, as a list of dicts."""
    path = ROOT / "presentation" / "story" / "sources.md"
    rows = []
    for line in path.read_text(encoding="utf-8").splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) >= 6 and re.fullmatch(r"H\d+", cells[0]):
            rows.append({"id": cells[0], "year": int(cells[1]), "kid": cells[2], "fact": cells[3],
                         "citation": cells[4], "link": cells[5]})
    return rows


def read_assumptions():
    """The id and topic of every assumption row in ASSUMPTIONS.md (the cards in scene s4)."""
    rows = []
    for line in (ROOT / "ASSUMPTIONS.md").read_text(encoding="utf-8").splitlines():
        m = re.match(r"^\| (A\d+) \| ([^|]+)\|", line)
        if m:
            topic = m.group(2).strip().replace("\\|", "|").replace("n^r", "n").replace("P_ij", "P")
            rows.append({"id": m.group(1), "topic": topic})
    return sorted(rows, key=lambda r: int(r["id"][1:]))


def timeline(history):
    """The thread of time: a few history stops for context, then our project's stops, each with
    its checklist items, their status and the date of its evidence (story/journey.json and
    data/checklist.json)."""
    journey = json.loads((ROOT / "presentation" / "story" / "journey.json").read_text(encoding="utf-8"))
    check = json.loads((ROOT / "presentation" / "data" / "checklist.json").read_text(encoding="utf-8"))
    by_id = {h["id"]: h for h in history}
    stops = [{"kind": "history", **by_id[i]} for i in journey["history"]]
    for stop in journey["stops"]:
        items = [{"id": i, "req": check["requirement"][i], "status": check["status"][i]} for i in stop["items"]]
        dated = check["dates"][stop["id"]]
        stops.append({"kind": "work", "id": stop["id"], "label": dated["label"], "date": dated["date"],
                      "hash": dated["hash"], "dated_by": dated["kind"], "title": stop["title"], "kid": stop["kid"],
                      "fact": stop["fact"], "evidence": stop["evidence"], "items": items})
    passed = sum(1 for v in check["status"].values() if v == "PASS")
    proof = check["proof"]
    return stops, {"checklistPass": str(passed), "checklistTotal": str(len(check["status"])),
                   "predictionWhen": proof["prediction"]["label"], "predictionHash": proof["prediction"]["hash"],
                   "firstResultWhen": proof["first_result"]["label"], "firstResultHash": proof["first_result"]["hash"]}


HERO_RUN = "0.5/0"


def fates(run, trace):
    """Per request: the window it was served in, its route(s), and its first and last waiting
    windows (the same rule as quantumlab/js/arena-model.js computeFates)."""
    out = {r[0]: {"served": None, "paths": None, "first": None, "last": None} for r in run["requests"]}
    for w, win in enumerate(trace["windows"]):
        for rid in win["eligible"]:
            f = out[rid]
            f["first"] = w if f["first"] is None else f["first"]
            f["last"] = w
        for alloc in win["allocations"]:
            out[alloc["request"]]["served"] = w
            out[alloc["request"]]["paths"] = [{"nodes": p["nodes"], "pairs": p["pairs"]} for p in alloc["paths"]]
    return out


def pick_hero(arena):
    """The hero of the talk: the lowest-id request in run 0.5/0 that the quick planner turns away
    on one route (SP-Heu) and serves when splitting is allowed (MP-Heu). Also its fate in the other
    replays, so the story can follow it without inventing anything."""
    run = arena["runs"][HERO_RUN]
    f = {name: fates(run, run["traces"][name]) for name in ("SP-Heu", "MP-Heu", "SP-Heu-d1", "MP-Heu-d1", "SP-ILP", "MP-ILP")}
    hero = next(r for r in run["requests"]
                if f["SP-Heu"][r[0]]["served"] is None and f["SP-Heu"][r[0]]["first"] is not None
                and f["MP-Heu"][r[0]]["served"] is not None)
    rid, s, d, n, a, h, b = hero

    def fate(name):
        x = f[name][rid]
        return {"served_round": None if x["served"] is None else x["served"] + 1, "paths": x["paths"],
                "first_round": x["first"] + 1, "last_round": x["last"] + 1}

    blocked = {name: sum(1 for r in run["requests"] if f[name][r[0]]["served"] is None) for name in ("SP-Heu", "MP-Heu")}
    info = {"run": HERO_RUN, "id": rid, "from": s, "to": d, "pairs": n, "deadline_slot": b,
            "fate": {name: fate(name) for name in f}, "requests_in_run": len(run["requests"]),
            "turned_away_in_run": blocked}
    mp = info["fate"]["MP-Heu"]
    nums = {
        "heroId": str(rid), "heroFrom": str(s), "heroTo": str(d), "heroPairs": str(n),
        "heroSplitRound": str(mp["served_round"]), "heroLastRound": str(mp["last_round"]),
        "heroSplitRoutes": str(len(mp["paths"])),
        "heroNoRuleRound": str(info["fate"]["MP-Heu-d1"]["served_round"]),
        "heroBestOneRouteRound": str(info["fate"]["SP-ILP"]["served_round"]),
        "heroRunRequests": str(len(run["requests"])),
        "heroRunAwaySP": str(blocked["SP-Heu"]), "heroRunAwayMP": str(blocked["MP-Heu"]),
    }
    return info, nums


def landscape(arena):
    """Blocking ratio mean and 95% CI half-width per method and q (30 seeds, results/partA_small.csv)."""
    summary = arena["summary"]["blocking_ratio"]
    qs = sorted(summary, key=float)
    return {
        "q": [float(q) for q in qs],
        "methods": LANDSCAPE_METHODS,
        "mean": [[round(summary[q][m]["mean"], 4) for q in qs] for m in LANDSCAPE_METHODS],
        "ci": [[round(summary[q][m]["ci"], 4) for q in qs] for m in LANDSCAPE_METHODS],
        "n": summary[qs[0]][LANDSCAPE_METHODS[0]]["n"],
    }


def sha(rel):
    """sha256 of one input file, so a stale export is easy to spot."""
    return hashlib.sha256((ROOT / rel).read_bytes()).hexdigest()


def build():
    """Assemble the story data from the generated inputs."""
    arena = json.loads((ROOT / "quantumlab/data/arena.json").read_text(encoding="utf-8"))
    fidelity = json.loads((ROOT / "quantumlab/data/fidelity.json").read_text(encoding="utf-8"))
    fig1 = json.loads((ROOT / "quantumlab/data/fig1_steps.json").read_text(encoding="utf-8"))
    paper = yaml.safe_load((ROOT / "data/paper_values.yaml").read_text(encoding="utf-8"))
    num = read_macros()
    assumptions = count_rows(ROOT / "ASSUMPTIONS.md", r"^\| A\d+ \|")
    text = (ROOT / "ASSUMPTIONS.md").read_text(encoding="utf-8")
    slips_block = text.split("## Paper inconsistencies we found", 1)[1].split("## ", 1)[0]
    slips = sum(1 for line in slips_block.splitlines() if re.match(r"^\d+\. ", line))
    num.update({
        "assumptionCount": str(assumptions),
        "paperSlipCount": str(slips),
        "seedsPartA": str(arena["summary"]["blocking_ratio"]["0.5"]["MP-ILP"]["n"]),
        "gridCities": str(arena["config"]["rows"] * arena["config"]["cols"]),
        "attemptsM": str(arena["config"]["M"]),
        "requestsR": str(arena["config"]["R"]),
        "linkFidelityF": str(arena["config"]["F"]),
        "minFidelityf": str(arena["config"]["f"]),
        "maxMiddle": str(arena["config"]["max_middle_on"]),
    })
    hero, hero_nums = pick_hero(arena)
    num.update(hero_nums)
    history = read_sources()
    stops, counts = timeline(history)
    num.update(counts)
    inputs = MACRO_FILES + ["quantumlab/data/arena.json", "quantumlab/data/fidelity.json",
                            "quantumlab/data/fig1_steps.json", "data/paper_values.yaml", "ASSUMPTIONS.md", "presentation/story/sources.md",
                            "presentation/story/journey.json", "presentation/data/checklist.json"]
    return {
        "meta": {"note": "Generated by presentation/tools/export_story.py. Do not edit by hand.",
                 "inputs_sha256": {rel: sha(rel) for rel in inputs}},
        "num": dict(sorted(num.items())),
        "paper": {"blocking_ratio_q09": paper["small"]["blocking_ratio_at_q09"]},
        "landscape": landscape(arena),
        "fidelity": fidelity,
        "fig1": {k: fig1[k] for k in ("request", "links", "steps")},
        "config": arena["config"],
        "history": history,
        "timeline": stops,
        "hero": hero,
        "assumptions": read_assumptions(),
    }


def main():
    """Write story.json, or with --check exit 1 if the committed copy is stale."""
    text = json.dumps(build(), indent=1, ensure_ascii=False) + "\n"
    if "--check" in sys.argv:
        same = OUT.exists() and OUT.read_text(encoding="utf-8") == text
        print("story.json is up to date." if same else "story.json is stale: rerun the exporter.")
        sys.exit(0 if same else 1)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(text, encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
