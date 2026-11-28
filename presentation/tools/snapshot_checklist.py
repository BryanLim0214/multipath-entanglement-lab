"""Save the lab checklist status and the dates of our work for the live talk.

Reads .agent/TRACKER_STATUS.md (written by tools/check_tracker.py), tracker.yaml and git history,
and writes presentation/data/checklist.json, which export_story.py reads. Run it after the tracker:
  .venv\\Scripts\\python.exe tools\\check_tracker.py
  .venv\\Scripts\\python.exe presentation\\tools\\snapshot_checklist.py
"""
import hashlib
import json
import re
import subprocess
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "presentation" / "data" / "checklist.json"
MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
# The prediction for the extension was written before any extension result existed (C-hypothesis-first).
PROOF = {"prediction": "docs/scope_note.md", "first_result": "results/partC.csv"}


def statuses():
    """Status per checklist id from the tracker's last run, and the date of that run."""
    text = (ROOT / ".agent" / "TRACKER_STATUS.md").read_text(encoding="utf-8")
    run_date = re.search(r"(\d{4}-\d{2}-\d{2})", text.splitlines()[0]).group(1)
    rows = {}
    for line in text.splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) >= 3 and re.fullmatch(r"[A-Z][A-Za-z0-9-]+", cells[0]) and cells[0] != "ID":
            rows[cells[0]] = cells[2]
    return run_date, rows


def first_commit(rel, mode="first"):
    """The first commit that added a file (or, with mode "last", its last commit on main): short
    hash and local time (YYYY-MM-DD HH:MM)."""
    if mode == "last":
        cmd = ["git", "log", "-1", "main", "--format=%h|%ad", "--date=format:%Y-%m-%d %H:%M", "--", rel]
    else:
        cmd = ["git", "log", "--diff-filter=A", "--format=%h|%ad", "--date=format:%Y-%m-%d %H:%M", "--", rel]
    out = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, check=True).stdout.strip().splitlines()
    if not out:
        return None
    h, when = out[-1].split("|")
    return {"hash": h, "when": when}


def label(when):
    """'YYYY-MM-DD HH:MM' or 'YYYY-MM-DD' as a short label such as 'Nov 17 20:21'."""
    day, _, clock = when.partition(" ")
    y, m, d = day.split("-")
    return f"{MONTHS[int(m) - 1]} {int(d)}" + (f" {clock}" if clock else "")


def main():
    run_date, status = statuses()
    tracker_text = (ROOT / "tracker.yaml").read_text(encoding="utf-8")
    tracker = yaml.safe_load(tracker_text)
    req = {item["id"]: item["req"] for item in tracker["items"]}
    journey = json.loads((ROOT / "presentation" / "story" / "journey.json").read_text(encoding="utf-8"))
    dates = {}
    for stop in journey["stops"]:
        if stop["evidence"] == "tracker.yaml":
            dates[stop["id"]] = {"date": run_date, "label": label(run_date), "hash": None, "kind": "tracker run"}
            continue
        mode = stop.get("evidence_mode", "first")
        c = first_commit(stop["evidence"], mode)
        dates[stop["id"]] = {"date": c["when"], "label": label(c["when"]), "hash": c["hash"], "kind": f"{mode} commit"}
    proof = {}
    for key, rel in PROOF.items():
        c = first_commit(rel)
        proof[key] = {"file": rel, "hash": c["hash"], "when": c["when"], "label": label(c["when"])}
    snapshot = {
        "note": "Written by presentation/tools/snapshot_checklist.py from the tracker's last run and git history.",
        "tracker_run": run_date,
        "tracker_sha256": hashlib.sha256(tracker_text.encode("utf-8")).hexdigest(),
        "status": {k: status.get(k, "MISSING") for k in req},
        "requirement": req,
        "dates": dates,
        "proof": proof,
    }
    OUT.write_text(json.dumps(snapshot, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    passed = sum(1 for v in snapshot["status"].values() if v == "PASS")
    print(f"wrote {OUT.relative_to(ROOT)}: {passed} of {len(req)} PASS")


if __name__ == "__main__":
    main()
