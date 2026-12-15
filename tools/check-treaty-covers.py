#!/usr/bin/env python3
"""Check treaty artwork: data/treaty-covers.json against assets/treaty-covers/. Needs Pillow."""
import hashlib, json, pathlib, sys
from PIL import Image

root = pathlib.Path(__file__).resolve().parent.parent
rows = json.loads((root / "data/treaty-reference.json").read_text())
covers = json.loads((root / "data/treaty-covers.json").read_text())
folder = root / "assets/treaty-covers"
# Law books are not treaties, and the 1783 Treaty of Paris keeps its original scan.
need = {r["id"] for r in rows if r["era"] != "Legal Reference"} - {"treaty-of-paris-1783"}
bad, seen = [], {}
for key, c in covers.items():
    if key not in need:
        bad.append(f"{key}: not a treaty that needs artwork")
    if c.get("file") != key + ".webp":
        bad.append(f"{key}: file must be named {key}.webp")
    if not c.get("shows"):
        bad.append(f"{key}: 'shows' is empty")
    f = folder / (key + ".webp")
    if not f.is_file():
        bad.append(f"{key}: picture file is missing")
        continue
    with Image.open(f) as im:
        if im.format != "WEBP" or im.size != (600, 900):
            bad.append(f"{key}: is {im.format} {im.size}, must be WEBP 600x900")
    if f.stat().st_size > 200_000:
        bad.append(f"{key}: over 200 KB")
    digest = hashlib.sha256(f.read_bytes()).hexdigest()
    if digest in seen:
        bad.append(f"{key}: same picture as {seen[digest]}")
    seen[digest] = key
if folder.is_dir():
    bad += [f"{f.name}: not listed in treaty-covers.json" for f in folder.iterdir() if f.stem not in covers or f.suffix != ".webp"]
missing = sorted(need - set(covers))
print(f"{len(need) - len(missing)} of {len(need)} treaties have artwork.")
if missing:
    print("Still needed: " + ", ".join(missing))
if bad:
    print("Problems:\n  " + "\n  ".join(bad))
sys.exit(1 if bad or missing else 0)
