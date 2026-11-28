"""Find openly-licensed images by description and drop them into the Remotion project.

    python find_image.py "shiba inu dog" [--n 8] [--cutout]

Searches Openverse (Flickr etc.) and Wikimedia Commons, keeping only licences that allow
commercial use + modification (CC0, public domain, CC BY, CC BY-SA). Downloads the matches to
remotion/public/images/<slug>/NN.jpg, writes a numbered contact sheet (for picking), and logs
title / author / licence / source for every file in images/CREDITS.json — CC BY / BY-SA need a
credit line (e.g. in the TikTok caption or description).
--cutout also makes NN_cut.png with the background removed (sticker-ready).
"""
import argparse, io, json, os, re, sys, urllib.parse, urllib.request
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMAGES = os.path.join(ROOT, "remotion", "public", "images")
UA = {"User-Agent": "IcyEditsImageSearch/1.0 (personal video editing)"}
OK_WIKI = re.compile(r"^(CC0|Public domain|PD|CC BY(-SA)? [0-9.]+|CC BY(-SA)?)", re.I)


def get(url, binary=False):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        data = r.read()
    return data if binary else json.loads(data)


def openverse(q, n):
    url = ("https://api.openverse.org/v1/images/?" + urllib.parse.urlencode(
        {"q": q, "page_size": n, "license_type": "commercial,modification", "mature": "false"}))
    out = []
    for r in get(url).get("results", []):
        out.append(dict(url=r.get("url"), title=r.get("title") or "", creator=r.get("creator") or "",
                        license=f"CC {r['license'].upper()} {r.get('license_version') or ''}".strip()
                        if r["license"] not in ("cc0", "pdm") else r["license"].upper(),
                        source=r.get("foreign_landing_url") or r.get("url"), via="openverse"))
    return out


def wikimedia(q, n):
    url = ("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({
        "action": "query", "generator": "search", "gsrsearch": f"{q} filetype:bitmap", "gsrnamespace": 6,
        "gsrlimit": n, "prop": "imageinfo", "iiprop": "url|extmetadata", "iiurlwidth": 1200, "format": "json"}))
    out = []
    for p in (get(url).get("query", {}).get("pages", {}) or {}).values():
        ii = p["imageinfo"][0]; md = ii.get("extmetadata", {})
        lic = (md.get("LicenseShortName", {}) or {}).get("value", "")
        if not OK_WIKI.match(lic): continue
        artist = re.sub(r"<[^>]+>", "", (md.get("Artist", {}) or {}).get("value", "")).strip()
        out.append(dict(url=ii.get("thumburl") or ii["url"], title=p["title"].replace("File:", ""), creator=artist,
                        license=lic, source=ii.get("descriptionurl"), via="wikimedia"))
    return out


def cutout(path):
    from rembg import remove
    img = Image.open(path).convert("RGBA")
    cut = remove(img)
    bbox = cut.getbbox()
    if bbox: cut = cut.crop(bbox)
    dst = path.rsplit(".", 1)[0] + "_cut.png"
    cut.save(dst)
    return dst


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("query"); ap.add_argument("--n", type=int, default=8); ap.add_argument("--cutout", action="store_true")
    a = ap.parse_args()
    slug = re.sub(r"[^a-z0-9]+", "-", a.query.lower()).strip("-")[:40]
    folder = os.path.join(IMAGES, slug); os.makedirs(folder, exist_ok=True)
    found = []
    for fn in (openverse, wikimedia):
        try: found += fn(a.query, a.n)
        except Exception as e: print(f"{fn.__name__} failed: {e}", file=sys.stderr)
    credits_path = os.path.join(IMAGES, "CREDITS.json")
    credits = json.load(open(credits_path)) if os.path.exists(credits_path) else {}
    thumbs, saved = [], []
    for item in found:
        if len(saved) >= a.n: break
        try:
            img = Image.open(io.BytesIO(get(item["url"], binary=True))).convert("RGB")
        except Exception:
            continue
        img.thumbnail((1600, 1600))
        name = f"{len(saved) + 1:02d}.jpg"
        path = os.path.join(folder, name); img.save(path, quality=90)
        rel = f"images/{slug}/{name}"
        credits[rel] = {k: item[k] for k in ("title", "creator", "license", "source", "via")}
        saved.append((rel, path)); thumbs.append(img.copy())
        if a.cutout: print("  cutout ->", os.path.relpath(cutout(path), os.path.join(ROOT, "remotion", "public")))
    json.dump(credits, open(credits_path, "w"), indent=1)
    # numbered contact sheet
    if thumbs:
        W, H, C = 300, 300, 4
        rows = (len(thumbs) + C - 1) // C
        sheet = Image.new("RGB", (W * C, H * rows), "black"); d = ImageDraw.Draw(sheet)
        try: font = ImageFont.truetype("arialbd.ttf", 34)
        except Exception: font = ImageFont.load_default()
        for i, t in enumerate(thumbs):
            t.thumbnail((W, H)); x, y = (i % C) * W, (i // C) * H
            sheet.paste(t, (x + (W - t.width) // 2, y + (H - t.height) // 2))
            d.rectangle([x, y, x + 52, y + 44], fill="black"); d.text((x + 8, y + 4), f"{i + 1:02d}", fill="yellow", font=font)
        sheet_path = os.path.join(folder, "_sheet.jpg"); sheet.save(sheet_path, quality=85)
        print("sheet:", sheet_path)
    for rel, _ in saved:
        c = credits[rel]; print(f"{rel}  [{c['license']}]  {c['title'][:50]} — {c['creator'][:30]}")
    if not saved: print("no usable images found — try simpler words, or generate one with AI")


if __name__ == "__main__":
    main()
