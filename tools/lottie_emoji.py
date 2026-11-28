"""Download Google's animated Noto emoji (Lottie JSON) for animated stickers.

    python lottie_emoji.py fire rocket money_with_wings 1f4af ...

Names map to codepoints below (or pass a codepoint like 1f525). Saved to
remotion/public/lottie/<name>.json — use <LottieSticker src="lottie/fire.json"/>.
Licence: Noto animated emoji, CC BY 4.0 (credit "Animated emoji by Google").
"""
import os, sys, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAMES = {"fire": "1f525", "rocket": "1f680", "money_with_wings": "1f4b8", "money_bag": "1f4b0", "hundred": "1f4af",
         "eyes": "1f440", "skull": "1f480", "party": "1f389", "chart_up": "1f4c8", "chart_down": "1f4c9", "gem": "1f48e",
         "crown": "1f451", "mind_blown": "1f92f", "clown": "1f921", "cry": "1f62d", "laugh": "1f602", "check": "2705",
         "cross": "274c", "warning": "26a0_fe0f", "alarm": "1f6a8", "hourglass": "23f3", "money_face": "1f911", "sunglasses": "1f60e",
         "thinking": "1f914", "pray": "1f64f", "muscle": "1f4aa", "explode": "1f4a5", "lightning": "26a1", "target": "1f3af"}
out = os.path.join(ROOT, "remotion", "public", "lottie"); os.makedirs(out, exist_ok=True)
for arg in sys.argv[1:]:
    code = NAMES.get(arg, arg); name = arg if arg in NAMES else code
    url = f"https://fonts.gstatic.com/s/e/notoemoji/latest/{code}/lottie.json"
    try:
        data = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "IcyEdits/1.0"}), timeout=30).read()
        open(os.path.join(out, f"{name}.json"), "wb").write(data); print(f"{name}: {len(data)//1024} KB")
    except Exception as e:
        print(f"{name}: failed ({e})")
