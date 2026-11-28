"""Pull a coin's real price history so Remotion can animate it (CoinChart composition).

    python coin_chart.py <mint> [--hours 24] [--res 15] [--end "2026-11-04 15:00"] [--buy "2026-11-04 09:30"] [--sell "..."]

res = candle size in minutes (1, 5, 15). Writes remotion/public/charts/<symbol>.json:
  {symbol, name, mint, supply, res, candles:[[t,o,h,l,c,v]...], markers:[{t, kind:"buy"|"sell"}]}
Times are local time (your PC's clock). Market cap = price x supply (from DexScreener).
"""
import argparse, json, os, re, time, urllib.request
from datetime import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {"User-Agent": "IcyEdits/1.0", "Accept": "application/json"}


def get(url):
    for attempt in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                return json.loads(r.read())
        except Exception as e:
            if attempt == 2: raise
            time.sleep(4)


def ts(s):
    return int(datetime.strptime(s, "%Y-%m-%d %H:%M").timestamp()) if s else None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("mint"); ap.add_argument("--hours", type=float, default=24); ap.add_argument("--res", type=int, default=15)
    ap.add_argument("--end"); ap.add_argument("--buy", action="append", default=[]); ap.add_argument("--sell", action="append", default=[])
    a = ap.parse_args()
    ds = get(f"https://api.dexscreener.com/latest/dex/tokens/{a.mint}")
    pairs = sorted(ds.get("pairs") or [], key=lambda p: -(p.get("liquidity", {}) or {}).get("usd", 0))
    if not pairs: raise SystemExit("coin not found on DexScreener")
    p = pairs[0]
    sym, name = p["baseToken"]["symbol"], p["baseToken"]["name"]
    price = float(p.get("priceUsd") or 0); mc = p.get("marketCap") or p.get("fdv") or 0
    supply = mc / price if price else 1e9
    end = ts(a.end) or int(time.time())
    agg = a.res if a.res in (1, 5, 15) else 15
    need = int(a.hours * 60 / agg)
    candles = []
    before = end
    while len(candles) < need:
        o = get(f"https://api.geckoterminal.com/api/v2/networks/solana/pools/{p['pairAddress']}/ohlcv/minute?aggregate={agg}"
                f"&limit={min(1000, need - len(candles))}&currency=usd&token={a.mint}&before_timestamp={before}")
        lst = o.get("data", {}).get("attributes", {}).get("ohlcv_list", [])
        if not lst: break
        candles += lst; before = min(c[0] for c in lst); time.sleep(2.2)
    candles = sorted({c[0]: c for c in candles}.values())
    markers = [{"t": ts(x), "kind": "buy"} for x in a.buy] + [{"t": ts(x), "kind": "sell"} for x in a.sell]
    os.makedirs(os.path.join(ROOT, "remotion", "public", "charts"), exist_ok=True)
    slug = re.sub(r"[^a-z0-9]+", "-", sym.lower()).strip("-") or a.mint[:6]
    out = os.path.join(ROOT, "remotion", "public", "charts", f"{slug}.json")
    json.dump({"symbol": sym, "name": name, "mint": a.mint, "supply": supply, "res": agg, "candles": candles, "markers": markers}, open(out, "w"))
    lo = min(c[3] for c in candles) * supply; hi = max(c[2] for c in candles) * supply
    print(f"${sym}: {len(candles)} candles ({agg}m), MC range ${lo:,.0f} - ${hi:,.0f} -> {out}")


if __name__ == "__main__":
    main()
