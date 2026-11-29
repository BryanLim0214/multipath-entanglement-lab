"""Write presentation/story/SCRIPT_V3.md (and with --pdf the PDF): the v3 talk script as plain reading text.

Placeholders are filled from data/story.json exactly like js/text.js does, so the paper copy shows the same
numbers as the screen. Run: .venv\\Scripts\\python.exe presentation\\tools\\export_script_md.py [--check] [--pdf]
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PRES = ROOT / "presentation"
SCRIPT = PRES / "story" / "script_v3.json"
STORY = PRES / "data" / "story.json"
OUT = PRES / "story" / "SCRIPT_V3.md"
PLACEHOLDER = re.compile(r"\{\{(?:(pct):)?([A-Za-z0-9]+)\}\}")


def format_value(raw, mode):
    """One value as js/text.js formatValue shows it: a whole percent, or as written (5+ digit counts get commas)."""
    if mode == "pct":
        return f"{round(float(raw) * 100)}%"
    if re.fullmatch(r"\d{5,}", str(raw)):
        return f"{int(raw):,}"
    return str(raw)


def fill(template, num):
    """Replace {{key}} and {{pct:key}}; a missing key is an error, not a blank."""
    def one(m):
        if m.group(2) not in num:
            raise KeyError(f"story.json has no key {m.group(2)}")
        return format_value(num[m.group(2)], m.group(1) or "")
    return PLACEHOLDER.sub(one, template or "")


def words_of(step):
    """The vocabulary words a step introduces: none, one (a string) or several (a list)."""
    word = step.get("word")
    if not word:
        return []
    return [word] if isinstance(word, str) else list(word)


def word_line(word, vocab, num):
    """One 'New word' line: the word, its plain definition and an example."""
    entry = vocab[word]
    return f"**New word**: {word}: {fill(entry['plain'], num)} ({fill(entry['example'], num)})"


def step_lines(step, vocab, num, snippets):
    """The Markdown paragraphs of one step."""
    out = [f"**{step['id']}**", "", f"**On screen**: {fill(step['screen'], num)}", "",
           f"**Say**: {fill(step['say'], num)}", ""]
    if step.get("code"):
        s = snippets[step["code"]]
        out += [f"**Code on screen**: `{s['file']}`, lines {s['start']} to {s['end']}", ""]
    for word in words_of(step):
        out += [word_line(word, vocab, num), ""]
    if step.get("if_asked"):
        out += ["**If asked**:"]
        out += [f"- Q: {fill(qa['q'], num)} A: {fill(qa['a'], num)}" for qa in step["if_asked"]] + [""]
    if step.get("cue"):
        out += [f"Cue: {fill(step['cue'], num)}", ""]
    out += [f"Shot: {fill(step['shot'], num)}", "", f"Notes: {fill(step['notes'], num)}", ""]
    return out


def scene_lines(n, scene, vocab, num, snippets):
    """The Markdown section of one scene."""
    out = [f"## {n}. {fill(scene['title'], num)}", "", f"Scene {scene['id']}, {scene['budget_s']} s.", "",
           f"**Remember**: {fill(scene['remember'], num)}", ""]
    for step in scene["steps"]:
        out += step_lines(step, vocab, num, snippets)
    return out


def authors_text(authors):
    """Authors as one line, whether the script stores a string or a list."""
    return authors if isinstance(authors, str) else ", ".join(authors)


def build(script, story):
    """The whole SCRIPT_V3.md text."""
    num, snippets = story["num"], story["v3"]["snippets"]
    vocab = {v["word"]: v for v in script["vocabulary"]}
    out = [f"# {script['title']}", "", fill(script["subtitle"], num), "",
           f"{authors_text(script['authors'])}, {script['school']}", ""]
    for n, scene in enumerate(script["scenes"], 1):
        out += scene_lines(n, scene, vocab, num, snippets)
    out += ["## The whole thing again, short", ""] + [f"- {fill(line, num)}" for line in script["recap"]] + [""]
    out += ["## Vocabulary", "", "| Word | Plain meaning | Example |", "|---|---|---|"]
    out += [f"| {v['word']} | {fill(v['plain'], num)} | {fill(v['example'], num)} |" for v in script["vocabulary"]]
    return "\n".join(out) + "\n"


def pdf_text(md):
    """The Markdown with the vocabulary table turned into a bullet list, which md_to_pdf can typeset."""
    lines = []
    for line in md.splitlines():
        if re.fullmatch(r"\|[-| ]+\|", line) or line.startswith("| Word |"):
            continue
        if line.startswith("| "):
            word, plain, example = [c.strip() for c in line.strip("|").split("|")]
            line = f"- **{word}**: {plain} ({example})"
        lines.append(line)
    return "\n".join(lines) + "\n"


def write_pdf(md):
    """Typeset SCRIPT_V3.pdf next to the Markdown with tools/md_to_pdf.py (needs pdflatex)."""
    tmp = OUT.with_name("_script_v3_pdf.md")
    tmp.write_text(pdf_text(md), encoding="utf-8")
    try:
        subprocess.run([sys.executable, str(ROOT / "tools" / "md_to_pdf.py"), str(tmp)], check=True)
        tmp.with_suffix(".pdf").replace(OUT.with_suffix(".pdf"))
    finally:
        tmp.unlink(missing_ok=True)


def main():
    """Write SCRIPT_V3.md, or with --check exit 1 if the committed copy is stale."""
    if not SCRIPT.exists():
        sys.exit(f"{SCRIPT.relative_to(ROOT)} does not exist yet")
    md = build(json.loads(SCRIPT.read_text(encoding="utf-8")), json.loads(STORY.read_text(encoding="utf-8")))
    if "--check" in sys.argv:
        same = OUT.exists() and OUT.read_text(encoding="utf-8") == md
        print("SCRIPT_V3.md is up to date." if same else "SCRIPT_V3.md is stale: rerun export_script_md.py.")
        sys.exit(0 if same else 1)
    OUT.write_text(md, encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)}")
    if "--pdf" in sys.argv:
        write_pdf(md)


if __name__ == "__main__":
    main()
