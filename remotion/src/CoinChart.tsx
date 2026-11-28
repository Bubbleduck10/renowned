// Real coin chart, animated: candles draw in, live market-cap ticker, buy/sell markers, % result.
// Data from tools/coin_chart.py (public/charts/<symbol>.json). Plus an Icy-branded animated PnL card.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, Grain, fontFamily } from "./components/fx";
import { Sfx } from "./components/effects";

type ChartData = { symbol: string; name: string; supply: number; candles: number[][]; markers: { t: number; kind: string }[] };
export type CoinChartProps = { chart: string; buyIdx?: number; sellIdx?: number; title?: string };

const fmt = (v: number) => (v >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : v >= 1e3 ? `$${(v / 1e3).toFixed(0)}K` : `$${v.toFixed(0)}`);

const useChart = (file: string) => {
  const [data, setData] = useState<ChartData | null>(null);
  const [handle] = useState(() => delayRender("load chart"));
  useEffect(() => {
    fetch(staticFile(file)).then((r) => r.json()).then((d) => { setData(d); continueRender(handle); });
  }, [file, handle]);
  return data;
};

export const CoinChart: React.FC<CoinChartProps> = ({ chart, buyIdx, sellIdx, title }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const d = useChart(chart);
  if (!d) return null;
  const c = d.candles;
  const n = c.length;
  // auto markers: lowest close in the first 60% = buy, highest close after it = sell
  const bi = buyIdx ?? c.slice(0, Math.floor(n * 0.6)).reduce((m, x, i, arr) => (x[4] < arr[m][4] ? i : m), 0);
  const si = sellIdx ?? c.reduce((m, x, i) => (i > bi && x[4] > c[m][4] ? i : m), bi + 1);
  const DRAW = 4 * fps;
  const shown = Math.min(n, Math.floor(interpolate(f, [10, 10 + DRAW], [1, n], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.quad) })));
  const lo = Math.min(...c.map((x) => x[3])), hi = Math.max(...c.map((x) => x[2]));
  const X0 = 60, X1 = 1020, Y0 = 560, Y1 = 1320;
  const x = (i: number) => X0 + ((i + 0.5) / n) * (X1 - X0);
  const y = (v: number) => Y1 - ((v - lo) / (hi - lo || 1)) * (Y1 - Y0);
  const cw = Math.max(2, ((X1 - X0) / n) * 0.62);
  const cur = c[Math.max(0, shown - 1)][4] * d.supply;
  const buyF = 10 + Math.round((bi / n) * DRAW), sellF = 10 + Math.round((si / n) * DRAW);
  const gain = (c[si][4] / c[bi][4] - 1) * 100;
  const endF = 10 + DRAW + 10;
  const gs = spring({ frame: f - endF, fps, config: { damping: 11 } });
  const Marker: React.FC<{ i: number; kind: "buy" | "sell"; at: number }> = ({ i, kind, at }) => {
    const s = spring({ frame: f - at, fps, config: { damping: 10, stiffness: 200 } });
    if (f < at) return null;
    const col = kind === "buy" ? COLORS.green : COLORS.yellow;
    const yy = kind === "buy" ? y(c[i][3]) + 30 : y(c[i][2]) - 30;
    const dir = kind === "buy" ? 1 : -1;
    return (
      <g transform={`translate(${x(i)} ${yy}) scale(${s})`}>
        <polygon points={`0,0 ${-26},${dir * 40} ${26},${dir * 40}`} fill={col} />
        <rect x={-70} y={dir > 0 ? 46 : -96} width={140} height={50} rx={12} fill={col} />
        <text x={0} y={dir > 0 ? 82 : -60} textAnchor="middle" fontFamily={fontFamily} fontWeight={900} fontSize={32} fill="#000">{kind.toUpperCase()}</text>
      </g>
    );
  };
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 35%, #121a28, #05070b 75%)" }}>
      <div style={{ position: "absolute", top: 170, width: "100%", textAlign: "center", fontFamily }}>
        <div style={{ fontSize: 44, fontWeight: 600, color: "#9aa4b2" }}>{title ?? d.name}</div>
        <div style={{ fontSize: 96, fontWeight: 900, color: "#fff" }}>${d.symbol}</div>
        <div style={{ fontSize: 64, fontWeight: 900, color: COLORS.green, fontVariantNumeric: "tabular-nums", textShadow: `0 0 24px ${COLORS.green}77` }}>MC {fmt(cur)}</div>
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {[0, 1, 2, 3, 4].map((k) => <line key={k} x1={X0} x2={X1} y1={Y0 + (k * (Y1 - Y0)) / 4} y2={Y0 + (k * (Y1 - Y0)) / 4} stroke="#1f2633" strokeWidth={2} />)}
        {c.slice(0, shown).map((k, i) => {
          const up = k[4] >= k[1];
          const col = up ? COLORS.green : COLORS.red;
          return (
            <g key={i}>
              <line x1={x(i)} x2={x(i)} y1={y(k[2])} y2={y(k[3])} stroke={col} strokeWidth={2} />
              <rect x={x(i) - cw / 2} y={y(Math.max(k[1], k[4]))} width={cw} height={Math.max(2, Math.abs(y(k[1]) - y(k[4])))} fill={col} />
            </g>
          );
        })}
        <Marker i={bi} kind="buy" at={buyF} />
        <Marker i={si} kind="sell" at={sellF} />
      </svg>
      <Sequence from={buyF}><Sfx name="pop_hard" at={0} volume={0.45} /></Sequence>
      <Sequence from={sellF}><Sfx name="coin_prize" at={0} volume={0.45} /></Sequence>
      <Sequence from={endF}><Sfx name="imp_future_bass" at={0} volume={0.5} /></Sequence>
      {f >= endF ? (
        <div style={{ position: "absolute", top: 1400, width: "100%", textAlign: "center", fontFamily, fontWeight: 900, fontSize: 170, color: COLORS.green,
          transform: `scale(${gs})`, textShadow: `0 0 40px ${COLORS.green}aa` }}>+{gain.toFixed(0)}%</div>
      ) : null}
      <Grain opacity={0.05} />
    </AbsoluteFill>
  );
};

export type PnLCardProps = { token: string; profit: number; invested: number; pct: number; date?: string; handle?: string };

/** Icy-branded animated PnL card (from numbers — no screen recording needed). */
export const PnLCard: React.FC<PnLCardProps> = ({ token, profit, invested, pct, date = "", handle = "@icyfusionpf" }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 14 } });
  const p = interpolate(f, [8, 45], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const win = profit >= 0;
  const col = win ? COLORS.green : COLORS.red;
  const money = (v: number) => `${v < 0 ? "-" : "+"}$${Math.abs(v) >= 1e6 ? (Math.abs(v) / 1e6).toFixed(2) + "M" : Math.abs(v) >= 1e3 ? (Math.abs(v) / 1e3).toFixed(1) + "K" : Math.abs(v).toFixed(0)}`;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #16202f, #04060a 75%)", justifyContent: "center", alignItems: "center" }}>
      {f > 44 && f < 52 ? <Sfx name="coin_prize" at={0} volume={0.4} /> : null}
      <div style={{ width: 900, borderRadius: 48, padding: 60, background: "linear-gradient(160deg, #1b2433, #0c1118)", border: `3px solid ${col}55`,
        boxShadow: `0 40px 120px rgba(0,0,0,.7), 0 0 80px ${col}22`, transform: `scale(${0.85 + 0.15 * s}) rotate(${(1 - s) * -4}deg)`, opacity: s, fontFamily, color: "#fff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 38, color: "#9aa4b2", fontWeight: 600 }}><span>${token}</span><span>{date}</span></div>
        <div style={{ fontSize: 170, fontWeight: 900, color: col, marginTop: 20, letterSpacing: -6, textShadow: `0 0 40px ${col}88`, fontVariantNumeric: "tabular-nums" }}>
          {money(profit * p)}
        </div>
        <div style={{ display: "flex", gap: 40, marginTop: 30, fontSize: 40 }}>
          <div><div style={{ color: "#9aa4b2", fontSize: 30 }}>INVESTED</div>${invested.toLocaleString()}</div>
          <div><div style={{ color: "#9aa4b2", fontSize: 30 }}>RETURN</div><span style={{ color: col }}>{win ? "+" : ""}{(pct * p).toFixed(0)}%</span></div>
        </div>
        <div style={{ marginTop: 40, fontSize: 34, color: COLORS.yellow, fontWeight: 900 }}>{handle}</div>
      </div>
    </AbsoluteFill>
  );
};
