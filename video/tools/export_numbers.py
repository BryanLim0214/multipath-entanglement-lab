"""Copy the project's generated numbers (presentation/data/story.json "num") into the film, so every number on
screen comes from the results, never typed by hand. Run after any rerun of the study."""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..", "..")
story = json.load(open(os.path.join(ROOT, "presentation", "data", "story.json"), encoding="utf-8"))
num = {k: float(v) for k, v in story["num"].items() if str(v).replace(".", "", 1).lstrip("-").isdigit()}
num["paperBRSPILPqNine"] = float(story["paper"]["blocking_ratio_q09"]["SP-ILP"])
num["paperBRMPILPqNine"] = float(story["paper"]["blocking_ratio_q09"]["MP-ILP"])
out = os.path.join(HERE, "..", "film", "src", "numbers.json")
json.dump(num, open(out, "w"), indent=0, sort_keys=True)
print(len(num), "numbers ->", out)
