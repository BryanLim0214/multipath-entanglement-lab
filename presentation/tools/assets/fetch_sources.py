"""Download the third-party source files for presentation/assets into a work folder.

Usage: python fetch_sources.py <work_dir>

Every source is CC0 or public domain and downloads without an account:
Kenney packs (kenney.nl), one NASA 3D Resources model (github.com/nasa/NASA-3D-Resources)
and two ambientCG texture sets. Each archive is treated as untrusted data: it is saved to
<work_dir>/downloads/ and extracted into its own new, empty folder under <work_dir>/src/,
with every member path checked so nothing lands outside that folder. Nothing from an
archive is ever executed. A manifest with the URL and sha256 of every download is written
to <work_dir>/src/manifest.json.
"""
import hashlib
import http.cookiejar
import json
import re
import sys
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

UA = "Mozilla/5.0 (asset-fetch)"
KENNEY = ["city-kit-suburban", "city-kit-commercial", "city-kit-industrial", "mini-characters"]
NASA_RAW = "https://raw.githubusercontent.com/nasa/NASA-3D-Resources/master/3D%20Models/"
NASA = {"nasa-tdrs-a": "Tracking and Data Relay Satellites (TDRS) (A)/Tracking and Data Relay Satellites (TDRS) (A).glb"}
AMBIENTCG = ["Ground099", "Rock061"]

jar = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))


def get(url, referer=None):
    req = urllib.request.Request(url, headers={"User-Agent": UA, **({"Referer": referer} if referer else {})})
    with opener.open(req, timeout=300) as r:
        return r.read()


def save(data, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    return hashlib.sha256(data).hexdigest()


def extract(zip_path, dest):
    dest.mkdir(parents=True, exist_ok=False)  # must be new and empty
    root = dest.resolve()
    with zipfile.ZipFile(zip_path) as z:
        for name in z.namelist():
            target = (root / name).resolve()
            if root not in target.parents and target != root:
                raise ValueError(f"unsafe path in {zip_path.name}: {name}")
        z.extractall(root)


def main(work):
    dl, src = work / "downloads", work / "src"
    manifest = {}
    for pack in KENNEY:
        page_url = f"https://kenney.nl/assets/{pack}"
        page = get(page_url).decode("utf-8", "replace")
        dl_id = re.search(r"data-download-id='([0-9a-f]+)'", page).group(1)
        url = json.loads(get(f"https://kenney.nl/download-link/{dl_id}", referer=page_url))["url"]
        zp = dl / f"kenney-{pack}.zip"
        manifest[f"kenney-{pack}"] = {"page": page_url, "sha256": save(get(url), zp)}
        extract(zp, src / f"kenney-{pack}")
    for key, rel in NASA.items():
        url = NASA_RAW + urllib.parse.quote(rel)
        (src / key).mkdir(parents=True, exist_ok=False)
        manifest[key] = {"page": url, "sha256": save(get(url), src / key / "model.glb")}
    for asset in AMBIENTCG:
        url = f"https://ambientcg.com/get?file={asset}_1K-JPG.zip"
        zp = dl / f"ambientcg-{asset}.zip"
        manifest[f"ambientcg-{asset}"] = {"page": f"https://ambientcg.com/view?id={asset}", "sha256": save(get(url), zp)}
        extract(zp, src / f"ambientcg-{asset}")
    (src / "manifest.json").write_text(json.dumps(manifest, indent=1) + "\n", encoding="utf-8")
    print(json.dumps(manifest, indent=1))


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve())
