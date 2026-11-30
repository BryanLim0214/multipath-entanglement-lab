"""Printed textures for the Blender props (tickets, instruction cards, stamps), set in the film's two fonts.

Run with the project venv: python video/tools/printing.py  (writes video/assets/gen/*.png)
"""
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, "..", "assets", "fonts")
GEN = os.path.join(HERE, "..", "assets", "gen")
LOGOS = os.path.join(HERE, "..", "..", "slides", "deck", "logos")
ICONS = os.path.join(HERE, "..", "..", "slides", "deck", "icons")
INK, GREY, ORANGE, TEAL, VERM = (24, 26, 30), (92, 94, 100), (227, 82, 5), (31, 138, 132), (194, 65, 12)
STAMP_RED, STAMP_TEAL = (150, 34, 6), (14, 104, 98)


def mona(size, weight=800, width=96):
    f = ImageFont.truetype(os.path.join(FONTS, "MonaSans.ttf"), size)
    f.set_variation_by_axes([width, weight])          # axes: Width, Weight
    return f


def mono(size, weight=700):
    f = ImageFont.truetype(os.path.join(FONTS, "MartianMono.ttf"), size)
    f.set_variation_by_axes([weight, 100])            # axes: Weight, Width
    return f


def paper(w, h, tint=(239, 231, 214), seed=4):
    rnd = random.Random(seed)
    im = Image.new("RGB", (w, h), tint)
    px = im.load()
    for _ in range(w * h // 9):
        x, y = rnd.randrange(w), rnd.randrange(h)
        dlt = rnd.randint(-9, 6)
        r, g, b = px[x, y]
        px[x, y] = (max(0, r + dlt), max(0, g + dlt), max(0, b + dlt))
    return im.filter(ImageFilter.GaussianBlur(0.6))


def ticket9():
    im = paper(2048, 1024)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 2047, 150], fill=ORANGE)
    d.text((70, 26), "REQUEST No. 9", font=mono(84, 800), fill=(255, 246, 236))
    d.text((70, 230), "FROM STATION", font=mono(46, 500), fill=GREY)
    d.text((70, 280), "6", font=mono(320, 800), fill=INK)
    d.text((520, 390), "→", font=mona(200, 800), fill=ORANGE)
    d.text((960, 230), "TO STATION", font=mono(46, 500), fill=GREY)
    d.text((960, 280), "2", font=mono(320, 800), fill=INK)
    for y in range(210, 960, 40):
        d.line([1430, y, 1430, y + 20], fill=(150, 145, 135), width=6)
    d.text((1490, 230), "NEEDS", font=mono(46, 500), fill=GREY)
    d.text((1490, 290), "2 pairs", font=mona(130, 800), fill=INK)
    d.text((1490, 560), "DEADLINE", font=mono(46, 500), fill=GREY)
    d.text((1490, 620), "slot 45", font=mona(130, 800), fill=INK)
    d.text((70, 900), "REAL REQUEST · RUN q = 0.5 · SEED 0", font=mono(40, 500), fill=(110, 112, 118))
    im.save(os.path.join(GEN, "ticket9.png"))


def role_card(name, role, lines, logo, accent, out, icon=None, quote=None, source=""):
    """A printed instruction card for one agent role (1024 x 1434, like a playing card)."""
    im = paper(1024, 1434, tint=(244, 238, 226), seed=hash(name) % 97)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 1023, 22], fill=accent)
    d.rounded_rectangle([40, 40, 983, 1393], radius=36, outline=(205, 196, 180), width=4)
    if logo:
        lg = Image.open(os.path.join(LOGOS, logo)).convert("RGBA")
        lg.thumbnail((300, 170))
        im.paste(lg, (90, 110), lg)
    elif icon:
        ic = Image.open(os.path.join(ICONS, icon + "_dark.png")).convert("RGBA").resize((170, 170))
        tint = Image.new("RGBA", ic.size, accent + (255,))
        tint.putalpha(ic.getchannel("A"))
        im.paste(tint, (90, 110), tint)
    d.text((90, 330), name, font=mona(92, 850, 92), fill=INK)
    d.text((92, 450), role, font=mono(40, 600), fill=accent)
    d.line([92, 540, 932, 540], fill=(205, 196, 180), width=4)
    y = 590
    for line in lines:
        d.ellipse([92, y + 24, 112, y + 44], fill=accent)
        d.text((136, y), line, font=mona(54, 600, 100), fill=(52, 54, 60))
        y += 96
    if quote:
        d.rounded_rectangle([92, 940, 932, 1230], radius=24, fill=(234, 226, 211))
        d.rectangle([92, 940, 104, 1230], fill=accent)
        yy = 975
        for ln in quote:
            d.text((140, yy), ln, font=mona(50, 700, 96), fill=INK)
            yy += 70
        d.text((140, yy + 18), source, font=mono(26, 500), fill=(120, 120, 126))
    d.text((92, 1300), "A WRITTEN SET OF INSTRUCTIONS", font=mono(28, 500), fill=(140, 140, 146))
    im.save(os.path.join(GEN, out))


def stamp(text, colour, out, w=1400, h=420):
    """A rubber-stamp impression (transparent PNG) with worn ink."""
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([14, 14, w - 14, h - 14], radius=40, outline=colour + (255,), width=26)
    size = 230
    f = mona(size, 900, 88)
    while d.textlength(text, font=f) > w - 150:
        size -= 6
        f = mona(size, 900, 88)
    tw = d.textlength(text, font=f)
    d.text(((w - tw) / 2, (h - size * 1.18) / 2), text, font=f, fill=colour + (255,))
    rnd = random.Random(7)
    px = im.load()
    for _ in range(w * h // 5):
        x, y = rnd.randrange(w), rnd.randrange(h)
        r, g, b, a = px[x, y]
        if a:
            px[x, y] = (r, g, b, int(a * rnd.uniform(0.2, 0.9)))
    im = im.filter(ImageFilter.GaussianBlur(1.2))
    im.save(os.path.join(GEN, out))


if __name__ == "__main__":
    ticket9()
    role_card("Claude Code", "LEAD AGENT · ANTHROPIC", ["plans the work", "splits it into tasks", "runs the checks"],
              "claude.png", ORANGE, "card_lead.png")
    role_card("Builder", "HELPER ROLE", ["builds one task", "writes its tests first", "touches only its files"], None, TEAL, "card_builder.png", icon="hammer",
              quote=["“Never weaken a test", "to make it pass.”"], source="FROM builder.md")
    role_card("Hostile reviewer", "HELPER ROLE", ["only reads", "hunts our mistakes", "cites file and line"], None, VERM, "card_reviewer.png", icon="scan-search",
              quote=["“Do not praise.”"], source="FROM hostile-reviewer.md")
    role_card("Showrunner", "HELPER ROLE", ["only reads", "checks the talks", "against the storyboard"], None, (91, 107, 127), "card_showrunner.png", icon="clapperboard",
              quote=["“You never edit,", "create or delete files.”"], source="FROM showrunner.md")
    role_card("Codex", "OUTSIDE CRITIC · OPENAI", ["a second opinion", "from a different", "AI company"], "openai.png", INK, "card_codex.png")
    stamp("TURNED AWAY", STAMP_RED, "stamp_turned_away.png")
    stamp("SERVED", STAMP_TEAL, "stamp_served.png", w=1000)
    stamp("REJECTED", STAMP_RED, "stamp_rejected.png", w=1200)
    print("printed")
