"""Draw the plain-English diagrams used in docs/PLAIN_GUIDE.md (white background, large labels).

Run: .venv\\Scripts\\python.exe docs\\img\\plain\\make_diagrams.py
The toy networks are read from tests/toy_expected.md, so the pictures match the tests.
"""
import re
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch  # noqa: E402

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
BLUE, ORANGE, GREEN, GOLD, RED, GREY, INK = "#0072B2", "#D55E00", "#009E73", "#E69F00", "#C0392B", "#8A8A8A", "#1B1B1B"
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 13})


def save(fig, name):
    fig.savefig(HERE / name, dpi=200, bbox_inches="tight", facecolor="white")
    plt.close(fig)
    print("wrote", name)


def canvas(w, h):
    fig, ax = plt.subplots(figsize=(w, h))
    ax.set_aspect("equal")
    ax.axis("off")
    return fig, ax


def station(ax, xy, label, color=INK, fill="white", r=0.28, fs=13):
    ax.add_patch(plt.Circle(xy, r, facecolor=fill, edgecolor=color, linewidth=2.2, zorder=3))
    ax.text(xy[0], xy[1], str(label), ha="center", va="center", fontsize=fs, fontweight="bold", color=color, zorder=4)


def link(ax, a, b, color=GREY, lw=2.5, ls="-", label=None, lcolor=INK, z=1):
    ax.plot([a[0], b[0]], [a[1], b[1]], color=color, linewidth=lw, linestyle=ls, zorder=z, solid_capstyle="round")
    if label is not None:
        ax.text((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, str(label), ha="center", va="center", fontsize=12,
                fontweight="bold", color=lcolor, zorder=5,
                bbox=dict(boxstyle="round,pad=0.18", facecolor="white", edgecolor=color, linewidth=1.2))


def box(ax, x, y, w, h, title, body, color):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.05,rounding_size=0.15",
                                facecolor="white", edgecolor=color, linewidth=2.2))
    ax.text(x + w / 2, y + h - 0.32, title, ha="center", va="top", fontsize=13.5, fontweight="bold", color=color)
    ax.text(x + w / 2, y + h - 0.85, body, ha="center", va="top", fontsize=11, color=INK, linespacing=1.45)


def arrow(ax, a, b, color=INK, ls="-", text=None):
    ax.add_patch(FancyArrowPatch(a, b, arrowstyle="-|>", mutation_scale=18, color=color, linewidth=2, linestyle=ls))
    if text:
        ax.text((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.22, text, ha="center", va="bottom", fontsize=10.5, color=color)


def toys():
    """The two toy networks, read from tests/toy_expected.md."""
    block = (ROOT / "tests" / "toy_expected.md").read_text(encoding="utf-8").split("```yaml")[1].split("```")[0]
    out = {}
    for name in ("toy1", "toy2"):
        part = block.split(f"{name}:")[1].split("\ntoy")[0]
        edges = eval(re.search(r"edges: (\[.*\])", part).group(1))  # a plain list of [u, v, capacity]
        out[name] = {(min(u, v), max(u, v)): c for u, v, c in edges}
    return out


def grid_request9():
    fig, ax = canvas(6.4, 5.2)
    pos = {r * 3 + c + 1: (c * 1.6, -r * 1.6) for r in range(3) for c in range(3)}
    for k in range(1, 10):
        if k % 3:
            link(ax, pos[k], pos[k + 1])
        if k <= 6:
            link(ax, pos[k], pos[k + 3])
    link(ax, pos[6], pos[5], BLUE, 6, z=2)
    link(ax, pos[5], pos[2], BLUE, 6, z=2)
    link(ax, pos[6], pos[3], GREEN, 6, z=2)
    link(ax, pos[3], pos[2], GREEN, 6, z=2)
    for k, xy in pos.items():
        station(ax, xy, k, color=GOLD if k in (6, 2) else INK, fill="#FFF6E5" if k in (6, 2) else "white")
    ax.text(pos[6][0] + 0.45, pos[6][1], "start", va="center", fontsize=12, color=GOLD, fontweight="bold")
    ax.text(pos[2][0], pos[2][1] + 0.45, "end", ha="center", fontsize=12, color=GOLD, fontweight="bold")
    ax.text(1.6, -3.95, "Route A: 6-5-2 carries 1 pair", color=BLUE, fontsize=12.5, fontweight="bold", ha="center")
    ax.text(1.6, -4.45, "Route B: 6-3-2 carries 1 pair", color=GREEN, fontsize=12.5, fontweight="bold", ha="center")
    ax.set_title("Request 9: station 6 needs 2 pairs with station 2", fontsize=14, fontweight="bold")
    ax.set_xlim(-0.6, 4.0)
    ax.set_ylim(-4.75, 0.75)
    save(fig, "grid_request9.png")


def swap():
    fig, axes = plt.subplots(1, 3, figsize=(12.5, 3.4))
    titles = ["1. Make two short pairs", "2. B measures its two qubits", "3. A and C now share a pair"]
    for i, ax in enumerate(axes):
        ax.set_aspect("equal")
        ax.axis("off")
        A, B, C = (0, 0), (2, 0), (4, 0)
        if i == 0:
            link(ax, A, B, BLUE, 4, ls=(0, (2, 2)))
            link(ax, B, C, BLUE, 4, ls=(0, (2, 2)))
            ax.text(1, 0.45, "pair", ha="center", color=BLUE, fontsize=11)
            ax.text(3, 0.45, "pair", ha="center", color=BLUE, fontsize=11)
        if i == 1:
            link(ax, A, B, "#BBBBBB", 3, ls=(0, (2, 2)))
            link(ax, B, C, "#BBBBBB", 3, ls=(0, (2, 2)))
            ax.add_patch(FancyArrowPatch((2.2, -0.55), (3.8, -0.55), arrowstyle="-|>", mutation_scale=16, color=ORANGE, linewidth=2))
            ax.text(3, -0.95, "message: 2 ordinary bits", ha="center", color=ORANGE, fontsize=10.5)
        if i == 2:
            ax.add_patch(FancyArrowPatch(A, C, connectionstyle="arc3,rad=-0.45", arrowstyle="-", color=GREEN, linewidth=4))
            ax.text(2, 1.15, "one long pair", ha="center", color=GREEN, fontsize=11, fontweight="bold")
            ax.text(3.7, -0.85, "C makes a small fix", ha="center", color=ORANGE, fontsize=10)
        for xy, lab in ((A, "A"), (B, "B"), (C, "C")):
            station(ax, xy, lab, color=GOLD if (i == 1 and lab == "B") else INK, fill="#FFF6E5" if (i == 1 and lab == "B") else "white")
        ax.set_title(titles[i], fontsize=13, fontweight="bold")
        ax.set_xlim(-0.6, 5.0)
        ax.set_ylim(-1.3, 1.5)
    fig.text(0.5, -0.02, "B holds one qubit of each short pair. Measuring them together uses both short pairs up and links A with C.",
             ha="center", fontsize=11.5, color=INK)
    save(fig, "swap.png")


def windows():
    fig, ax = plt.subplots(figsize=(12.5, 2.9))
    ax.axis("off")
    for s in range(100):
        w = s // 10
        x = s * 0.12 + w * 0.18
        color = "#DCEBF7" if w != 2 else "#FFE2B8"
        ax.add_patch(plt.Rectangle((x, 0), 0.1, 0.5, facecolor=color, edgecolor="white"))
    for w in range(10):
        ax.text(w * 1.38 + 0.6, 0.62, f"window {w + 1}", ha="center", fontsize=9.5, color=INK)
    ax.text(0.0, -0.35, "1 small square = 1 slot (a tick of the clock).  10 slots = 1 window.  100 slots = 1 run.", fontsize=11.5)
    ax.annotate("start of a window:\nevery link makes fresh pairs", xy=(2.76, 0.5), xytext=(0.6, 1.55), fontsize=10.5,
                arrowprops=dict(arrowstyle="-|>", color=BLUE), color=BLUE)
    ax.annotate("end of a window:\nunused pairs are thrown away", xy=(4.06, 0.5), xytext=(4.4, 1.55), fontsize=10.5,
                arrowprops=dict(arrowstyle="-|>", color=RED), color=RED)
    ax.annotate("", xy=(7.0, 0.25), xytext=(4.3, 0.25), arrowprops=dict(arrowstyle="-|>", color=GREEN, linewidth=2.2))
    ax.text(8.9, 1.55, "a request that was not served\nwaits and tries again next window,\nuntil its deadline", fontsize=10.5, color=GREEN)
    ax.set_xlim(-0.1, 14.0)
    ax.set_ylim(-0.6, 2.5)
    save(fig, "windows.png")


def toy1(caps):
    fig, axes = plt.subplots(1, 2, figsize=(12.5, 4.3))
    pos = {1: (0, 0), 2: (2, 1.4), 3: (2, -1.4), 4: (2, 0), 5: (4, 0)}
    for k, ax in enumerate(axes):
        ax.set_aspect("equal")
        ax.axis("off")
        for (u, v), c in caps.items():
            color = GREY
            if k == 1:
                color = BLUE if (u, v) in ((1, 2), (2, 5), (1, 3), (3, 5)) else GREEN
            link(ax, pos[u], pos[v], color, 3 if k == 0 else 5, label=c, lcolor=INK)
        for n, xy in pos.items():
            station(ax, xy, n)
        ax.set_xlim(-0.6, 4.6)
        ax.set_ylim(-2.2, 2.1)
    axes[0].set_title("Toy 1: the numbers are each link's pairs", fontsize=13, fontweight="bold")
    axes[0].text(2, -2.1, "r1 needs 4 pairs from 1 to 5; r2 needs 1.\nNo single route has 4 (they carry 2, 2 and 1).", ha="center", fontsize=11)
    axes[1].set_title("The best plan: split r1 two and two", fontsize=13, fontweight="bold")
    axes[1].text(2, -2.1, "r1: 2 pairs on 1-2-5 and 2 on 1-3-5 (blue).\nr2: 1 pair on 1-4-5 (green). Both served.", ha="center", fontsize=11)
    save(fig, "toy1.png")


def toy2(caps):
    fig, ax = canvas(8.5, 4.0)
    pos = {1: (0, 1.3), 2: (2, 1.3), 3: (4, 1.3), 4: (0, -0.3), 5: (2, -0.3), 6: (4, -0.3)}
    long_route = {(1, 4), (4, 5), (5, 6), (3, 6)}
    for (u, v), c in caps.items():
        if (u, v) in long_route:
            link(ax, pos[u], pos[v], "#BBBBBB", 3, ls=(0, (3, 2)), label=c, lcolor=GREY)
        else:
            link(ax, pos[u], pos[v], GREEN, 5, label=c)
    for n, xy in pos.items():
        station(ax, xy, n, color=INK if n in (1, 2, 3) else GREY)
    ax.text(2, 2.0, "short route 1-2-3: 2 links, allowed (3 pairs)", ha="center", color=GREEN, fontsize=12, fontweight="bold")
    ax.text(2, -1.05, "long route 1-4-5-6-3: 4 links, too long for the quality limit", ha="center", color=RED, fontsize=12, fontweight="bold")
    ax.text(2, -1.55, "rB needs 3 pairs: fits on the short route.  rA needs 4: turned away.", ha="center", fontsize=11.5)
    ax.set_xlim(-0.6, 4.6)
    ax.set_ylim(-1.8, 2.4)
    save(fig, "toy2.png")


def rule_change():
    fig, axes = plt.subplots(2, 1, figsize=(11, 5.6))
    rows = [("Old rule: a route may give one request at most half its weakest link, rounded down",
             "half of 3, rounded down = 1 pair.  The request needs 2: not enough, turned away.", RED),
            ("Our rule, on a request's last chance: no limit",
             "it may take all 3, uses the 2 it needs: served.", GREEN)]
    for ax, (title, result, color) in zip(axes, rows):
        ax.set_aspect("equal")
        ax.axis("off")
        P = [(0, 0), (4, 0), (8, 0)]
        link(ax, P[0], P[1], GREY, 4, label="5 pairs")
        link(ax, P[1], P[2], color, 6, label="3 pairs (weakest)")
        for i, xy in enumerate(P):
            station(ax, xy, i + 1)
        ax.text(4, -0.75, result, ha="center", va="center", fontsize=12, color=color, fontweight="bold")
        ax.set_title(title, fontsize=12.5, loc="left")
        ax.set_xlim(-0.6, 8.6)
        ax.set_ylim(-1.1, 0.6)
    save(fig, "rule_change.png")


def who_did_what():
    fig, ax = canvas(13, 4.2)
    box(ax, 0, 0, 3.8, 3.4, "We (two students)", "set the goal and the bar\ngave instructions and rules\napproved the plans\nmade the decisions\nchecked every result", GREEN)
    box(ax, 4.6, 0, 3.8, 3.4, "Our AI agents", "read the paper and sources\nwrote the code and tests\nran the experiments\ndrafted report and slides\nreviewed each other", GOLD)
    box(ax, 9.2, 0, 3.8, 3.4, "Programs", "(no opinions)\nautomatic tests\nthe referee (rule checker)\nthe audit\nthe checklist\ndecide if a result stands", BLUE)
    arrow(ax, (3.85, 1.9), (4.55, 1.9), INK)
    arrow(ax, (8.45, 1.9), (9.15, 1.9), INK)
    ax.add_patch(FancyArrowPatch((11.1, -0.1), (1.9, -0.1), connectionstyle="arc3,rad=-0.12", arrowstyle="-|>", mutation_scale=18, color=GREEN, linewidth=2))
    ax.text(6.5, -1.55, "results come back to us: we keep, change or reject them, and write it in the AI log", ha="center", fontsize=11.5, color=GREEN)
    ax.set_xlim(-0.2, 13.2)
    ax.set_ylim(-1.8, 3.6)
    save(fig, "who_did_what.png")


def pipeline():
    fig, ax = canvas(14, 2.9)
    steps = [("One command", "run_all.py"), ("Result tables", "results/"), ("Charts and\nreport numbers", "\nfigures/, report/"),
             ("One data file", "story.json"), ("Report, talks\nand slides", "\nall read the\nsame numbers")]
    for i, (t, s) in enumerate(steps):
        x = i * 2.85
        box(ax, x, 0, 2.5, 2.2, t, s, BLUE if i < 4 else GREEN)
        if i:
            arrow(ax, (x - 0.33, 1.1), (x - 0.03, 1.1))
    ax.set_xlim(-0.2, 14.0)
    ax.set_ylim(-0.2, 2.4)
    save(fig, "pipeline.png")


def agent_team():
    fig, ax = canvas(12.5, 5.6)
    box(ax, 0.2, 3.8, 3.4, 1.5, "Us", "goal, rules, decisions", GREEN)
    box(ax, 4.6, 3.8, 4.4, 1.5, "Claude Code: the lead agent", "plans, splits the work, runs checks", GOLD)
    arrow(ax, (3.65, 4.55), (4.55, 4.55))
    roles = [("Builder", "builds one task\nwith its tests", BLUE), ("Hostile reviewer", "only reads; hunts\nmistakes", RED),
             ("Showrunner", "only reads; checks\nthe 3D talks", GOLD)]
    for i, (t, s, c) in enumerate(roles):
        x = 1.2 + i * 3.4
        box(ax, x, 0.6, 3.0, 2.0, t, s, c)
        arrow(ax, (6.8, 3.75), (x + 1.5, 2.65), GREY)
    box(ax, 10.2, 3.8, 2.2, 1.5, "Codex", "outside critic", GREY)
    arrow(ax, (9.05, 4.55), (10.15, 4.55), GREY, ls="--")
    ax.set_xlim(0, 12.6)
    ax.set_ylim(0.3, 5.5)
    save(fig, "agent_team.png")


def code_map():
    """Which file does what, in order, for Part A and Part B."""
    fig, ax = canvas(15.5, 6.4)
    a = [("model.py", "makes the network,\nthe tries and\nthe requests"), ("sim.py", "runs window\nafter window"),
         ("heuristic.py\nilp.py", "the planners\npropose a plan"), ("core.py", "the referee\nchecks the plan"),
         ("results/", "tables of\nevery run"), ("make_figures.py", "charts and\nreport numbers")]
    b = [("run_partB.py", "runs the\nexperiments"), ("topologies.py\nrouting.py", "the networks\nand the routes"),
         ("budget.py", "tries left\non each link"), ("delivery.py", "builds each pair\nstep by step\nin QuNetSim"),
         ("results/", "tables of\nevery run"), ("report_partB.py", "summary and\nthe chart")]
    ax.text(0, 6.05, "Part A: our model (src/qmp/ and experiments/)", fontsize=13.5, fontweight="bold", color=BLUE)
    ax.text(0, 2.75, "Part B: the QuNetSim simulator (partB_qunetsim/)", fontsize=13.5, fontweight="bold", color=GREEN)
    for row, (items, y, col) in enumerate(((a, 3.55, BLUE), (b, 0.25, GREEN))):
        for i, (t_, s_) in enumerate(items):
            x = i * 2.62
            box(ax, x, y, 2.4, 2.2, t_, ("\n" + s_) if "\n" in t_ else s_, col)
            if i:
                arrow(ax, (x - 0.3, y + 1.1), (x - 0.03, y + 1.1))
    ax.text(7.8, -0.45, "run_all.py runs everything in order; export_story.py gathers the numbers for the talks and slides", ha="center", fontsize=11.5, color=INK)
    ax.set_xlim(-0.2, 15.6)
    ax.set_ylim(-0.7, 6.4)
    save(fig, "code_map.png")


if __name__ == "__main__":
    t = toys()
    grid_request9()
    swap()
    windows()
    toy1(t["toy1"])
    toy2(t["toy2"])
    rule_change()
    who_did_what()
    pipeline()
    agent_team()
    code_map()
