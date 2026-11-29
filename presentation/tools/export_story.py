"""Write presentation/data/story.json: every number the live talk shows, taken from generated files.

Sources are the report macros (report/numbers.tex, partB.tex, sensitivity.tex, all written from
results/), the QuantumLab exports, data/paper_values.yaml, ASSUMPTIONS.md and story/sources.md.
Run: .venv\\Scripts\\python.exe presentation\\tools\\export_story.py   (add --check to compare only)
"""
import hashlib
import json
import ast
import re
import subprocess
import sys
import textwrap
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


# ---------- v3 ("How we checked it"): code excerpts, versions, setup, checklist, AI log ----------
# key: (file, function, regex for the first line, number of lines, regex for the highlighted line)
SNIPPETS = {
    "capacity": ("src/qmp/model.py", "sample_capacity", r"caps = \{\}", 4, r"binomial"),
    "priority": ("src/qmp/model.py", "rho_for", r"elig = sorted", 2, r"return"),
    "window": ("src/qmp/sim.py", "simulate", r"result = placer\(win\)", 4, r"check_legal"),
    "checker": ("src/qmp/core.py", "validate", r"for e, load in sorted", 3, r"if load > cap"),
    "share": ("src/qmp/heuristic.py", "choose_split", r"chosen, remaining", 5, r"gamma = min"),
    "delta": ("src/qmp/heuristic.py", "delta_for", r"if policy", 3, r"return 1"),
    "goal": ("src/qmp/ilp.py", "solve_arc", r"prob \+= \(pulp\.lpSum\(r_rho", 2, r"r_rho"),
    "try": ("partB_qunetsim/budget.py", "attempt", r"k = self\.key", 6, r"return bool"),
    "swap": ("partB_qunetsim/delivery.py", "bell_measure", r"q_left\.cnot", 3, r"cnot"),
    "split": ("partB_qunetsim/routing.py", "split_pairs", r"base, extra", 3, r"divmod"),
}
MAX_SNIPPET_LINES = 6
MAX_SNIPPET_WIDTH = 90  # a few real lines are wider than 60 characters; none is cut
VERSION_KEYS = ["networkx", "numpy", "pulp", "highspy", "qunetsim", "matplotlib", "pyyaml", "pytest"]


def read_text(rel):
    """One repository file as text (universal newlines, so Windows and Unix copies agree)."""
    return (ROOT / rel).read_text(encoding="utf-8-sig")


def find_function(tree, name):
    """The first function (or method) called `name` in a parsed module."""
    for node in ast.walk(tree):
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)) and node.name == name:
            return node
    raise KeyError(f"no function {name}")


def snippet(file, func, start_rx, count, mark_rx):
    """One real code excerpt: its 1-based line numbers, dedented lines and the highlighted line."""
    lines = read_text(file).splitlines()
    node = find_function(ast.parse("\n".join(lines)), func)
    first = next(n for n in range(node.lineno, node.end_lineno + 1) if re.search(start_rx, lines[n - 1]))
    block = textwrap.dedent("\n".join(lines[first - 1:first - 1 + count])).splitlines()
    block = [line.rstrip() for line in block]
    assert len(block) == count <= MAX_SNIPPET_LINES, f"{func}: bad line count"
    assert max(len(line) for line in block) <= MAX_SNIPPET_WIDTH, f"{func}: a line is too wide"
    mark = next(i for i, line in enumerate(block) if re.search(mark_rx, line))
    return {"file": file, "func": func, "start": first, "end": first + count - 1, "code": block, "highlight": mark}


def read_versions():
    """Pinned versions from requirements.lock.txt, plus the Python version from the README's Setup heading."""
    pins = {}
    for line in read_text("requirements.lock.txt").splitlines():
        if "==" in line:
            name, version = line.strip().split("==", 1)
            pins[name.lower()] = version
    out = {k: pins[k] for k in VERSION_KEYS if k in pins}
    out["python"] = re.search(r"^## Setup \([^)]*Python (\d+\.\d+)\)", read_text("README.md"), re.M).group(1)
    return out


def repo_url():
    """The GitHub address of this repository (from git, with any user name or token removed)."""
    url = subprocess.run(["git", "remote", "get-url", "origin"], cwd=ROOT, capture_output=True, text=True,
                         check=True).stdout.strip()
    return re.sub(r"^(https?://)[^@/]+@", r"\1", url)


def readme_commands(*headings):
    """Command lines (comments removed) from every code block under the given README headings, in order."""
    text = read_text("README.md")
    cmds = []
    for heading in headings:
        section = re.search(rf"^## {re.escape(heading)}[^\n]*\n(.*?)(?=^## |\Z)", text, re.M | re.S).group(1)
        for block in re.findall(r"```\w*\n(.*?)```", section, re.S):
            for line in block.splitlines():
                cmd = re.split(r"\s+#\s", line.strip())[0].strip()
                if cmd:
                    cmds.append(cmd)
    return cmds


def checklist_summary(check):
    """Passed count, total count and the requirements that are not PASS (from data/checklist.json)."""
    status = check["status"]
    open_items = [{"id": i, "req": check["requirement"][i]} for i, v in status.items() if v != "PASS"]
    return {"pass": sum(1 for v in status.values() if v == "PASS"), "total": len(status), "open": open_items}


def first_sentence(text, limit=160):
    """The first sentence of a text, cut at a word boundary if longer than `limit` characters."""
    text = re.sub(r"\*\*", "", text).strip()
    m = re.match(r"^(.+?[.!?])(\s|$)", text)
    text = m.group(1) if m else text
    if len(text) <= limit:
        return text
    return text[:limit].rsplit(" ", 1)[0].rstrip(",;:") + "..."


def segments(cell):
    """Split the 'Kept ... Changed ... Rejected ...' text of an AI-log row into labelled parts."""
    parts = re.split(r"\*\*(Kept|Changed|Rejected)[^*]*\*\*:?", cell)
    found = {"Kept": "", "Changed": "", "Rejected": ""}
    for label, body in zip(parts[1::2], parts[2::2]):
        found[label] = (found[label] + " " + body.strip()).strip()
    for label, body in found.items():
        body = body.lstrip(" ,.:;")
        found[label] = body[:1].upper() + body[1:]
    if len(parts) == 1:
        found["Kept"] = cell
    return found


def read_ai_log():
    """Every row of the AI_LOG.md table as date, task, outcome, kept, changed, rejected (each trimmed)."""
    rows = []
    for line in read_text("AI_LOG.md").splitlines():
        cells = [c.strip() for c in re.split(r"(?<!\\)\|", line.strip().strip("|"))]
        if len(cells) == 4 and re.fullmatch(r"\d{4}-\d{2}-\d{2}", cells[0]):
            seg = segments(cells[3])
            rows.append({"date": cells[0], "task": first_sentence(cells[1]), "outcome": first_sentence(cells[2]),
                         **{k.lower(): first_sentence(v) if v else "" for k, v in seg.items()}})
    return rows


def read_agents():
    """Name and one-sentence role of every agent in .claude/agents/ (the description line of its front matter)."""
    out = []
    for path in sorted((ROOT / ".claude" / "agents").glob("*.md")):
        head = path.read_text(encoding="utf-8").split("---")[1]
        name = re.search(r"^name:\s*(.+)$", head, re.M).group(1).strip()
        desc = re.search(r"^description:\s*(.+)$", head, re.M).group(1).strip()
        out.append({"name": name, "role": first_sentence(desc)})
    return out


def v3_numbers(hero, check, counts):
    """The extra num keys for the v3 talk, each read from a config, a script constant or the data."""
    small = yaml.safe_load(read_text("experiments/configs/small.yaml"))
    load = yaml.safe_load(read_text("experiments/configs/load.yaml"))
    choice = yaml.safe_load(read_text("results/calibration_choice.yaml"))["choice"]  # "uniform:2:2"
    lo, hi = choice.split(":")[1:]
    assert lo == hi, "pairsPer expects a fixed pair count"
    pb = read_text("partB_qunetsim/run_partB.py")
    two_n = re.search(r"for n in \(([\d, ]+)\):", pb).group(1)
    drops = [float(x) for x in re.search(r"for drop in \(([\d., ]+)\):", pb).group(1).split(",")]
    qs = [float(x) for x in re.search(r"^QS = \[([\d., ]+)\]", pb, re.M).group(1).split(",")]
    fate = hero["fate"]["SP-Heu"]
    return {
        "slotsT": small["T"], "windowSlots": small["tc"][0], "windowCount": small["T"] // small["tc"][0],
        "requestsR": small["R"][0], "seedsA": small["seeds"], "pairsPer": lo,
        "qLow": min(small["q"]), "qHigh": max(small["q"]), "loadLo": load["R"][0], "loadHi": load["R"][-1],
        "pbTwoM": re.search(r'Task\("E2", "two_branch", method, k, q, (\d+),', pb).group(1),
        "pbTwoN": max(int(x) for x in two_n.split(",")), "pbTwoQ": max(qs),
        "pbGridM": re.search(r'Task\(exp, "grid", method, k, q, (\d+),', pb).group(1),
        "pbDrop": min(d for d in drops if d > 0),
        "quickSeeds": re.search(r"^QUICK_SEEDS = (\d+)", read_text("experiments/common.py"), re.M).group(1),
        "heroDeadline": hero["deadline_slot"], "heroWindows": fate["last_round"] - fate["first_round"] + 1,
        "heroRouteA": "-".join(map(str, hero["fate"]["MP-Heu"]["paths"][0]["nodes"])),
        "heroRouteB": "-".join(map(str, hero["fate"]["MP-Heu"]["paths"][1]["nodes"])),
        "heroRouteLinks": len(hero["fate"]["MP-Heu"]["paths"][0]["nodes"]) - 1,
        "checklistOpen": len(checklist_summary(check)["open"]), "hypothesisWhen": counts["predictionWhen"],
    }


def v3_block(check, versions):
    """Everything only the v3 talk needs: code excerpts, versions, setup, checklist and the AI log."""
    return {
        "snippets": {key: snippet(*spec) for key, spec in SNIPPETS.items()},
        "versions": versions,
        "setup": {"repo": repo_url(), "commands": readme_commands("Setup", "Rerun everything")},
        "checklist": checklist_summary(check),
        "ai": read_ai_log(),
        "agents": read_agents(),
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
    check = json.loads((ROOT / "presentation" / "data" / "checklist.json").read_text(encoding="utf-8"))
    versions = read_versions()
    for key, value in v3_numbers(hero, check, counts).items():
        num.setdefault(key, str(value))  # only keys the earlier talks did not define
    num["pythonVersion"] = versions["python"]
    num["qunetsimVersion"] = versions["qunetsim"]
    v3_sources = sorted({spec[0] for spec in SNIPPETS.values()})
    inputs = MACRO_FILES + v3_sources + [
                            "requirements.lock.txt", "README.md", "AI_LOG.md", "experiments/configs/small.yaml",
                            "experiments/configs/load.yaml", "results/calibration_choice.yaml",
                            "partB_qunetsim/run_partB.py", "experiments/common.py","quantumlab/data/arena.json", "quantumlab/data/fidelity.json",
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
        "v3": v3_block(check, versions),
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
