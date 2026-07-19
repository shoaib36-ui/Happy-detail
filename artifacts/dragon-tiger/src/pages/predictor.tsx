import React, { useEffect, useMemo, useRef } from "react";
import {
  useGetPrediction,
  useGetHistory,
  useAddHistory,
  getGetHistoryQueryKey,
  getGetStatsQueryKey,
  getGetPatternsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Zap, ListTree } from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// UTILITY: Build Big Road columns
// ─────────────────────────────────────────────────────────────────────────────
function buildBigRoadCols(beadPlate: Array<{ result: string }>): string[][] {
  const MAX_ROWS = 6;
  const cols: string[][] = [];
  let cur: string[] = [];
  let last = "";

  for (const entry of beadPlate) {
    const r = entry.result;
    if (r !== last && last !== "") {
      cols.push(cur);
      cur = [];
    }
    cur.push(r);
    last = r;
    if (cur.length >= MAX_ROWS) {
      cols.push(cur);
      cur = [];
      last = "";
    }
  }
  if (cur.length > 0) cols.push(cur);
  return cols;
}

// ─────────────────────────────────────────────────────────────────────────────
// UTILITY: Build derived road (Big Eye Boy / Small Road / Cockroach)
// ─────────────────────────────────────────────────────────────────────────────
function buildDerivedRoad(cols: string[][], offset: number): string[] {
  const result: string[] = [];
  for (let c = offset + 1; c < cols.length; c++) {
    for (let r = 0; r < cols[c].length; r++) {
      if (r === 0) {
        const refLen = cols[c - 1 - offset]?.length ?? 0;
        result.push(refLen > 1 ? "R" : "B");
      } else {
        const prevLen = cols[c - 1]?.length ?? 0;
        result.push(prevLen > r - 1 ? "R" : "B");
      }
    }
  }
  return result;
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPONENT: RoadCard wrapper
// ─────────────────────────────────────────────────────────────────────────────
function RoadCard({
  title,
  emoji,
  children,
  count,
  subtitle,
}: {
  title: string;
  emoji: string;
  children: React.ReactNode;
  count: number;
  subtitle?: string;
}) {
  return (
    <div className="bg-[#13133a] border border-[#2a2a5a] rounded-2xl overflow-hidden">
      <div className="px-4 py-3 border-b border-[#2a2a5a] flex items-center justify-between">
        <div>
          <span className="text-[#f5c518] font-black text-xs tracking-widest uppercase">
            {emoji} {title}
          </span>
          {subtitle && (
            <p className="text-gray-600 text-[10px] mt-0.5">{subtitle}</p>
          )}
        </div>
        <span className="text-gray-500 text-xs font-mono">n={count}</span>
      </div>
      {children}
    </div>
  );
}

// small legend dot
function Dot({
  color,
  label,
  small,
}: {
  color: string;
  label: string;
  small?: boolean;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <div className={`rounded-full border ${small ? "w-3 h-3" : "w-4 h-4"} ${color}`} />
      <span className={`text-gray-400 font-bold ${small ? "text-[9px]" : "text-[10px]"}`}>
        {label}
      </span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PATTERN 1: Bead Plate (珠盘路) — simple sequential grid, 6 rows tall
// ─────────────────────────────────────────────────────────────────────────────
function BeadPlate({ beadPlate }: { beadPlate: Array<{ result: string }> }) {
  const ROWS = 6;
  const grid: string[][] = [];
  let col: string[] = [];
  for (const entry of beadPlate) {
    col.push(entry.result);
    if (col.length >= ROWS) {
      grid.push(col);
      col = [];
    }
  }
  if (col.length > 0) grid.push(col);
  const visible = grid.slice(-18);

  return (
    <RoadCard
      title="Bead Plate"
      emoji="🟣"
      count={beadPlate.length}
      subtitle="珠盘路 — Sequence order (top to bottom, left to right)"
    >
      <div className="p-4 overflow-x-auto">
        {beadPlate.length === 0 ? (
          <p className="text-gray-600 text-sm py-3 text-center">
            D ya T dabao — Bead Plate yahan dikhega
          </p>
        ) : (
          <div
            className="inline-grid gap-1"
            style={{
              gridTemplateRows: `repeat(${ROWS}, 2rem)`,
              gridTemplateColumns: `repeat(${visible.length}, 2rem)`,
            }}
          >
            {visible.map((c, ci) =>
              Array.from({ length: ROWS }).map((_, ri) => {
                const r = c[ri];
                if (!r)
                  return (
                    <div
                      key={`${ci}-${ri}`}
                      className="w-8 h-8 rounded-full border border-[#2a2a5a]/20"
                    />
                  );
                return (
                  <div
                    key={`${ci}-${ri}`}
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-[11px] border-2 ${
                      r === "D"
                        ? "bg-red-600 border-red-400 text-white shadow-[0_0_8px_rgba(239,68,68,0.5)]"
                        : "bg-blue-600 border-blue-400 text-white shadow-[0_0_8px_rgba(96,165,250,0.5)]"
                    }`}
                  >
                    {r}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
      <div className="px-4 pb-3 flex items-center gap-4">
        <Dot color="bg-red-600 border-red-400" label="Dragon" />
        <Dot color="bg-blue-600 border-blue-400" label="Tiger" />
      </div>
    </RoadCard>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PATTERN 2: Big Road (大路) — main road
// ─────────────────────────────────────────────────────────────────────────────
function BigRoad({ beadPlate }: { beadPlate: Array<{ result: string }> }) {
  const MAX_ROWS = 6;
  const cols = useMemo(() => buildBigRoadCols(beadPlate), [beadPlate]);
  const visible = cols.slice(-18);

  return (
    <RoadCard
      title="Big Road"
      emoji="🎯"
      count={beadPlate.length}
      subtitle="大路 — Same = stack down, Change = new column"
    >
      <div className="p-4 overflow-x-auto">
        {beadPlate.length === 0 ? (
          <p className="text-gray-600 text-sm py-3 text-center">
            Result record karo — Big Road yahan dikhega
          </p>
        ) : (
          <div
            className="inline-grid gap-1"
            style={{
              gridTemplateRows: `repeat(${MAX_ROWS}, 2rem)`,
              gridTemplateColumns: `repeat(${visible.length}, 2rem)`,
            }}
          >
            {visible.map((col, ci) =>
              Array.from({ length: MAX_ROWS }).map((_, ri) => {
                const r = col[ri];
                if (!r)
                  return (
                    <div
                      key={`${ci}-${ri}`}
                      className="w-8 h-8 rounded-full border border-[#2a2a5a]/20"
                    />
                  );
                return (
                  <div
                    key={`${ci}-${ri}`}
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-[11px] border-2 ${
                      r === "D"
                        ? "bg-red-600 border-red-400 text-white shadow-[0_0_8px_rgba(239,68,68,0.5)]"
                        : "bg-blue-600 border-blue-400 text-white shadow-[0_0_8px_rgba(96,165,250,0.5)]"
                    }`}
                  >
                    {r}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
      <div className="px-4 pb-3 flex items-center gap-4">
        <Dot color="bg-red-600 border-red-400" label="Dragon" />
        <Dot color="bg-blue-600 border-blue-400" label="Tiger" />
        <span className="text-gray-700 text-[10px] ml-auto">↓ same  → change</span>
      </div>
    </RoadCard>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PATTERNS 3/4/5: Derived Roads (Big Eye Boy / Small Road / Cockroach)
// ─────────────────────────────────────────────────────────────────────────────
function DerivedRoad({
  beadPlate,
  offset,
  title,
  emoji,
  subtitle,
}: {
  beadPlate: Array<{ result: string }>;
  offset: number;
  title: string;
  emoji: string;
  subtitle: string;
}) {
  const cols = useMemo(() => buildBigRoadCols(beadPlate), [beadPlate]);
  const flat = useMemo(() => buildDerivedRoad(cols, offset), [cols, offset]);

  const ROWS = 4;
  const grid: string[][] = [];
  let col: string[] = [];
  for (const r of flat) {
    col.push(r);
    if (col.length >= ROWS) {
      grid.push(col);
      col = [];
    }
  }
  if (col.length > 0) grid.push(col);
  const visible = grid.slice(-20);

  return (
    <RoadCard title={title} emoji={emoji} count={flat.length} subtitle={subtitle}>
      <div className="p-3 overflow-x-auto">
        {flat.length === 0 ? (
          <p className="text-gray-600 text-[11px] py-2 text-center">
            Zyada data chahiye activate hone ke liye
          </p>
        ) : (
          <div
            className="inline-grid gap-1"
            style={{
              gridTemplateRows: `repeat(${ROWS}, 1.4rem)`,
              gridTemplateColumns: `repeat(${visible.length}, 1.4rem)`,
            }}
          >
            {visible.map((c, ci) =>
              Array.from({ length: ROWS }).map((_, ri) => {
                const v = c[ri];
                if (!v)
                  return (
                    <div
                      key={`${ci}-${ri}`}
                      className="w-[1.4rem] h-[1.4rem] rounded-full border border-[#2a2a5a]/20"
                    />
                  );
                return (
                  <div
                    key={`${ci}-${ri}`}
                    className={`w-[1.4rem] h-[1.4rem] rounded-full border-2 ${
                      v === "R"
                        ? "bg-red-600/80 border-red-400 shadow-[0_0_5px_rgba(239,68,68,0.4)]"
                        : "bg-blue-600/80 border-blue-400 shadow-[0_0_5px_rgba(96,165,250,0.4)]"
                    }`}
                  />
                );
              })
            )}
          </div>
        )}
      </div>
      <div className="px-3 pb-2 flex items-center gap-3">
        <Dot color="bg-red-600 border-red-400" label="Repeat" small />
        <Dot color="bg-blue-600 border-blue-400" label="Change" small />
      </div>
    </RoadCard>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PATTERN 6: Last Results Strip — last 20 quick view
// ─────────────────────────────────────────────────────────────────────────────
function LastResultsStrip({ beadPlate }: { beadPlate: Array<{ result: string }> }) {
  const last20 = beadPlate.slice(-20);
  const dCount = last20.filter((x) => x.result === "D").length;
  const tCount = last20.filter((x) => x.result === "T").length;
  const dPct = last20.length ? Math.round((dCount / last20.length) * 100) : 50;

  return (
    <div className="bg-[#13133a] border border-[#2a2a5a] rounded-2xl overflow-hidden">
      <div className="px-4 py-3 border-b border-[#2a2a5a] flex items-center justify-between">
        <span className="text-[#f5c518] font-black text-xs tracking-widest uppercase">
          🔥 Last 20 Results
        </span>
        <div className="flex items-center gap-3 text-xs font-black">
          <span className="text-red-400">D:{dCount}</span>
          <span className="text-blue-400">T:{tCount}</span>
        </div>
      </div>
      <div className="p-4 space-y-3">
        {/* Result bubbles */}
        <div className="flex flex-wrap gap-1.5">
          {last20.length === 0 ? (
            <p className="text-gray-600 text-sm w-full text-center py-2">
              Koi result nahi abhi tak
            </p>
          ) : (
            last20.map((entry, i) => (
              <div
                key={i}
                className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-[11px] border-2 ${
                  entry.result === "D"
                    ? "bg-red-600 border-red-400 text-white shadow-[0_0_6px_rgba(239,68,68,0.4)]"
                    : "bg-blue-600 border-blue-400 text-white shadow-[0_0_6px_rgba(96,165,250,0.4)]"
                }`}
              >
                {entry.result}
              </div>
            ))
          )}
        </div>
        {/* D vs T progress bar */}
        {last20.length > 0 && (
          <div>
            <div className="h-3 rounded-full overflow-hidden bg-blue-600 relative">
              <div
                className="h-full bg-red-600 transition-all duration-500"
                style={{ width: `${dPct}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] font-bold mt-1">
              <span className="text-red-400">Dragon {dPct}%</span>
              <span className="text-blue-400">Tiger {100 - dPct}%</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PATTERN 7: Streak Pattern Visual — consecutive streak blocks
// ─────────────────────────────────────────────────────────────────────────────
function StreakPatternVisual({ beadPlate }: { beadPlate: Array<{ result: string }> }) {
  // Build streak blocks: [{result, count}]
  const streaks: { result: string; count: number }[] = useMemo(() => {
    const blocks: { result: string; count: number }[] = [];
    for (const entry of beadPlate) {
      if (blocks.length && blocks[blocks.length - 1].result === entry.result) {
        blocks[blocks.length - 1].count++;
      } else {
        blocks.push({ result: entry.result, count: 1 });
      }
    }
    return blocks.slice(-16);
  }, [beadPlate]);

  return (
    <div className="bg-[#13133a] border border-[#2a2a5a] rounded-2xl overflow-hidden">
      <div className="px-4 py-3 border-b border-[#2a2a5a]">
        <span className="text-[#f5c518] font-black text-xs tracking-widest uppercase">
          📊 Streak Pattern
        </span>
        <p className="text-gray-600 text-[10px] mt-0.5">Consecutive runs — number = streak length</p>
      </div>
      <div className="p-4 overflow-x-auto">
        {streaks.length === 0 ? (
          <p className="text-gray-600 text-sm py-2 text-center">Koi data nahi</p>
        ) : (
          <div className="flex gap-2 items-end min-h-[80px]">
            {streaks.map((block, i) => {
              const height = Math.min(block.count * 20, 80);
              return (
                <div key={i} className="flex flex-col items-center gap-1">
                  <span className="text-[10px] font-black text-gray-400">{block.count}</span>
                  <div
                    className={`w-8 rounded-t-lg border-2 transition-all ${
                      block.result === "D"
                        ? "bg-red-600/80 border-red-400 shadow-[0_0_8px_rgba(239,68,68,0.4)]"
                        : "bg-blue-600/80 border-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.4)]"
                    }`}
                    style={{ height: `${height}px` }}
                  />
                  <span
                    className={`text-[10px] font-black ${
                      block.result === "D" ? "text-red-400" : "text-blue-400"
                    }`}
                  >
                    {block.result}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PATTERN 8: Hot & Cold — which side is dominant in last 30
// ─────────────────────────────────────────────────────────────────────────────
function HotColdPanel({ beadPlate }: { beadPlate: Array<{ result: string }> }) {
  const last30 = beadPlate.slice(-30);
  const dCount = last30.filter((x) => x.result === "D").length;
  const tCount = last30.filter((x) => x.result === "T").length;
  const hot = dCount >= tCount ? "D" : "T";
  const cold = hot === "D" ? "T" : "D";
  const hotCount = hot === "D" ? dCount : tCount;
  const coldCount = cold === "D" ? dCount : tCount;

  // Alternation rate
  let alternations = 0;
  for (let i = 1; i < last30.length; i++) {
    if (last30[i].result !== last30[i - 1].result) alternations++;
  }
  const altRate = last30.length > 1 ? Math.round((alternations / (last30.length - 1)) * 100) : 0;

  // Current streak
  let streakCount = 0;
  let streakResult = "";
  if (beadPlate.length > 0) {
    streakResult = beadPlate[beadPlate.length - 1].result;
    for (let i = beadPlate.length - 1; i >= 0; i--) {
      if (beadPlate[i].result === streakResult) streakCount++;
      else break;
    }
  }

  return (
    <div className="bg-[#13133a] border border-[#2a2a5a] rounded-2xl overflow-hidden">
      <div className="px-4 py-3 border-b border-[#2a2a5a]">
        <span className="text-[#f5c518] font-black text-xs tracking-widest uppercase">
          🌡️ Hot &amp; Cold — Last 30
        </span>
      </div>
      <div className="p-4 grid grid-cols-2 gap-3">
        {/* HOT */}
        <div className={`rounded-xl border-2 p-3 text-center ${
          hot === "D" ? "border-red-500/50 bg-red-500/10" : "border-blue-500/50 bg-blue-500/10"
        }`}>
          <div className="text-lg font-black text-[#f5c518]">🔥 HOT</div>
          <div className={`text-4xl font-black mt-1 ${hot === "D" ? "text-red-400" : "text-blue-400"}`}>
            {hot}
          </div>
          <div className="text-xs text-gray-400 font-bold mt-1">
            {hot === "D" ? "Dragon" : "Tiger"} — {hotCount}x
          </div>
        </div>
        {/* COLD */}
        <div className={`rounded-xl border-2 p-3 text-center ${
          cold === "D" ? "border-red-500/30 bg-red-500/5" : "border-blue-500/30 bg-blue-500/5"
        }`}>
          <div className="text-lg font-black text-blue-300">❄️ COLD</div>
          <div className={`text-4xl font-black mt-1 opacity-60 ${cold === "D" ? "text-red-400" : "text-blue-400"}`}>
            {cold}
          </div>
          <div className="text-xs text-gray-400 font-bold mt-1">
            {cold === "D" ? "Dragon" : "Tiger"} — {coldCount}x
          </div>
        </div>
        {/* Alternation rate */}
        <div className="col-span-2 rounded-xl border border-[#2a2a5a] p-3 flex items-center justify-between">
          <div>
            <div className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Alternation Rate</div>
            <div className="text-xs text-gray-400 mt-0.5">D↔T switch frequency</div>
          </div>
          <div className={`text-2xl font-black ${altRate >= 60 ? "text-green-400" : altRate >= 40 ? "text-yellow-400" : "text-red-400"}`}>
            {altRate}%
          </div>
        </div>
        {/* Current streak */}
        {streakResult && (
          <div className="col-span-2 rounded-xl border border-[#2a2a5a] p-3 flex items-center justify-between">
            <div>
              <div className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Current Streak</div>
              <div className="text-xs text-gray-400 mt-0.5">Running consecutive</div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-3xl font-black ${streakResult === "D" ? "text-red-500" : "text-blue-400"}`}>
                {streakResult}
              </span>
              <span className="text-2xl font-black text-white">×{streakCount}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────────────────────────────────────
export default function PredictorPage() {
  const queryClient = useQueryClient();

  const { data: history = [], isLoading: isLoadingHistory } = useGetHistory({
    query: { queryKey: getGetHistoryQueryKey() },
  });

  const historySequence = useMemo(
    () => history.slice(0, 50).map((h) => h.result),
    [history]
  );

  // oldest→newest for road maps
  const beadPlate = useMemo(
    () => [...history].reverse().slice(-60),
    [history]
  );

  const {
    mutate: getPrediction,
    data: predictionResult,
    isPending: isPredicting,
  } = useGetPrediction();

  const { mutate: addHistory, isPending: isAdding } = useAddHistory({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetHistoryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetPatternsQueryKey() });
      },
    },
  });

  const prevSeqRef = useRef<string>("");
  useEffect(() => {
    const seq = historySequence.join("");
    if (seq !== prevSeqRef.current && !isLoadingHistory) {
      prevSeqRef.current = seq;
      getPrediction({ data: { history: historySequence as any } });
    }
  }, [historySequence, isLoadingHistory, getPrediction]);

  const handleInput = (result: "D" | "T") => {
    if (isAdding) return;
    addHistory({
      data: {
        result,
        predictedResult: predictionResult?.prediction as any,
        wasCorrect: predictionResult
          ? predictionResult.prediction === result
          : null,
      },
    });
  };

  const pData = predictionResult;
  const isD = pData?.prediction === "D";
  const isT = pData?.prediction === "T";

  const confColor = (c: number) =>
    c >= 80 ? "#22c55e" : c >= 60 ? "#f5c518" : c >= 40 ? "#f97316" : "#6b7280";

  return (
    <div className="max-w-lg mx-auto px-4 py-5 space-y-4">

      {/* ── NEXT PREDICTION ── */}
      <div className="bg-[#13133a] border border-[#2a2a5a] rounded-2xl overflow-hidden shadow-xl">
        <div className="px-5 py-3 border-b border-[#2a2a5a] flex items-center justify-between">
          <span className="text-[#f97316] font-black tracking-widest text-sm uppercase flex items-center gap-2">
            <Zap className="w-4 h-4" /> NEXT PREDICTION
          </span>
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              isPredicting ? "bg-yellow-400 animate-pulse" : "bg-green-400"
            }`}
          />
        </div>

        <div className="p-6 flex flex-col items-center gap-5 min-h-[200px] justify-center">
          {!pData ? (
            <div className="flex flex-col items-center gap-3 text-gray-500">
              {isPredicting ? (
                <Loader2 className="w-10 h-10 animate-spin text-[#f5c518]" />
              ) : (
                <>
                  <div className="w-14 h-14 rounded-full bg-[#f97316]/10 border-2 border-[#f97316]/30 flex items-center justify-center">
                    <Zap className="w-6 h-6 text-[#f97316]/50" />
                  </div>
                  <p className="text-sm font-bold tracking-widest uppercase text-gray-500">
                    Neeche D ya T dabao
                  </p>
                </>
              )}
            </div>
          ) : (
            <div className="w-full flex flex-col items-center gap-4 animate-in fade-in zoom-in duration-400">
              <div className="flex items-center justify-center gap-8 w-full">
                <div
                  className={`flex flex-col items-center transition-all duration-300 ${
                    isD ? "scale-110" : "opacity-25"
                  }`}
                >
                  <div
                    className={`text-7xl font-black ${
                      isD
                        ? "text-red-500 drop-shadow-[0_0_20px_rgba(239,68,68,0.8)]"
                        : "text-gray-600"
                    }`}
                  >
                    D
                  </div>
                  <span className="text-xs font-bold tracking-widest text-gray-400 mt-1 uppercase">
                    Dragon
                  </span>
                </div>

                <div className="flex flex-col items-center">
                  <Zap
                    className={`w-8 h-8 ${
                      isD ? "text-red-500" : "text-blue-500"
                    } animate-pulse`}
                  />
                  <span className="text-gray-500 font-black text-sm mt-1">VS</span>
                </div>

                <div
                  className={`flex flex-col items-center transition-all duration-300 ${
                    isT ? "scale-110" : "opacity-25"
                  }`}
                >
                  <div
                    className={`text-7xl font-black ${
                      isT
                        ? "text-blue-400 drop-shadow-[0_0_20px_rgba(96,165,250,0.8)]"
                        : "text-gray-600"
                    }`}
                  >
                    T
                  </div>
                  <span className="text-xs font-bold tracking-widest text-gray-400 mt-1 uppercase">
                    Tiger
                  </span>
                </div>
              </div>

              <div className="w-full space-y-2 mt-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-gray-400 uppercase tracking-widest">
                    Confidence
                  </span>
                  <span
                    style={{ color: confColor(pData.confidence) }}
                    className="font-black"
                  >
                    {pData.confidence.toFixed(1)}% — {pData.confidenceLabel}
                  </span>
                </div>
                <div className="h-3 rounded-full bg-[#0b0b2e] border border-[#2a2a5a] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${pData.confidence}%`,
                      backgroundColor: confColor(pData.confidence),
                      boxShadow: `0 0 10px ${confColor(pData.confidence)}88`,
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── D / T BUTTONS ── */}
      <div className="grid grid-cols-2 gap-4">
        <button
          onClick={() => handleInput("D")}
          disabled={isAdding}
          className="relative group h-28 rounded-2xl bg-[#13133a] border-2 border-red-900/40 hover:border-red-500 transition-all duration-300 disabled:opacity-50 flex flex-col items-center justify-center gap-1 active:scale-95"
        >
          <div className="absolute inset-0 rounded-2xl bg-red-500/0 group-hover:bg-red-500/8 transition-colors" />
          {isAdding ? (
            <Loader2 className="w-8 h-8 text-red-500 animate-spin" />
          ) : (
            <>
              <span className="text-4xl font-black text-red-500 group-hover:scale-110 transition-transform drop-shadow-[0_0_10px_rgba(239,68,68,0.6)]">
                D
              </span>
              <span className="text-xs font-bold tracking-widest text-red-400/80 uppercase">
                Dragon
              </span>
            </>
          )}
        </button>

        <button
          onClick={() => handleInput("T")}
          disabled={isAdding}
          className="relative group h-28 rounded-2xl bg-[#13133a] border-2 border-blue-900/40 hover:border-blue-500 transition-all duration-300 disabled:opacity-50 flex flex-col items-center justify-center gap-1 active:scale-95"
        >
          <div className="absolute inset-0 rounded-2xl bg-blue-500/0 group-hover:bg-blue-500/8 transition-colors" />
          {isAdding ? (
            <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
          ) : (
            <>
              <span className="text-4xl font-black text-blue-400 group-hover:scale-110 transition-transform drop-shadow-[0_0_10px_rgba(96,165,250,0.6)]">
                T
              </span>
              <span className="text-xs font-bold tracking-widest text-blue-400/80 uppercase">
                Tiger
              </span>
            </>
          )}
        </button>
      </div>

      {/* ════════════════════════════════════════════════════════
          ALL 8 DT PATTERNS
          ════════════════════════════════════════════════════════ */}

      {/* PATTERN 1: Last 20 Results Strip */}
      <LastResultsStrip beadPlate={beadPlate} />

      {/* PATTERN 2: Hot & Cold */}
      <HotColdPanel beadPlate={beadPlate} />

      {/* PATTERN 3: Bead Plate */}
      <BeadPlate beadPlate={beadPlate} />

      {/* PATTERN 4: Big Road */}
      <BigRoad beadPlate={beadPlate} />

      {/* PATTERN 5: Big Eye Boy */}
      <DerivedRoad
        beadPlate={beadPlate}
        offset={1}
        title="Big Eye Boy"
        emoji="👁️"
        subtitle="大眼仔路 — Red=Repeat, Blue=Change (Big Road offset 1)"
      />

      {/* PATTERN 6: Small Road */}
      <DerivedRoad
        beadPlate={beadPlate}
        offset={2}
        title="Small Road"
        emoji="🔵"
        subtitle="小路 — Red=Repeat, Blue=Change (Big Road offset 2)"
      />

      {/* PATTERN 7: Cockroach Road */}
      <DerivedRoad
        beadPlate={beadPlate}
        offset={3}
        title="Cockroach Road"
        emoji="🪲"
        subtitle="蟑螂路 — Red=Repeat, Blue=Change (Big Road offset 3)"
      />

      {/* PATTERN 8: Streak Pattern Visual */}
      <StreakPatternVisual beadPlate={beadPlate} />

      {/* ── AI SIGNALS ── */}
      {pData?.signals && pData.signals.length > 0 && (
        <div className="bg-[#13133a] border border-[#2a2a5a] rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#2a2a5a]">
            <span className="text-[#f5c518] font-black text-xs tracking-widest uppercase">
              ⚡ AI Signal Layers
            </span>
          </div>
          <div className="p-4 space-y-4">
            {pData.signals.map((signal, idx) => {
              const dSig = signal.direction === "D";
              const neutral = signal.direction === "NEUTRAL";
              const col = neutral ? "#6b7280" : dSig ? "#ef4444" : "#60a5fa";
              return (
                <div key={idx} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-gray-300">{signal.name}</span>
                    <span style={{ color: col }}>{signal.value}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#0b0b2e] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${signal.weight * 100}%`,
                        backgroundColor: col,
                        boxShadow: `0 0 6px ${col}66`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── TOP PATTERNS ── */}
      {pData?.topPatterns && pData.topPatterns.length > 0 && (
        <div className="bg-[#13133a] border border-[#2a2a5a] rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#2a2a5a] flex items-center gap-2">
            <ListTree className="w-4 h-4 text-[#f5c518]" />
            <span className="text-[#f5c518] font-black text-xs tracking-widest uppercase">
              Dominant Patterns
            </span>
          </div>
          <div>
            {pData.topPatterns.map((pattern, idx) => (
              <div
                key={idx}
                className="px-4 py-3 border-b border-[#2a2a5a]/50 last:border-0 flex items-center justify-between"
              >
                <div className="flex gap-1">
                  {pattern.pattern.split("").map((char, i) => (
                    <span
                      key={i}
                      className={`w-5 h-5 rounded text-[9px] flex items-center justify-center font-black ${
                        char === "D"
                          ? "bg-red-500/20 text-red-400 border border-red-500/30"
                          : "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                      }`}
                    >
                      {char}
                    </span>
                  ))}
                </div>
                <div className="text-right text-xs font-mono">
                  <div className="text-gray-400">
                    →{" "}
                    <span
                      className={`font-black ${
                        pattern.prediction === "D" ? "text-red-400" : "text-blue-400"
                      }`}
                    >
                      {pattern.prediction}
                    </span>
                  </div>
                  <div className="text-green-400 font-black">
                    {(pattern.successRate * 100).toFixed(1)}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── SOCIAL LINKS ── */}
      <div className="pt-2 space-y-3">
        <a
          href="https://chat.whatsapp.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-3 w-full py-3.5 rounded-xl bg-[#25d366] hover:bg-[#1ebe5d] text-white font-bold text-sm tracking-widest uppercase transition-all active:scale-95 shadow-lg"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
          JOIN WHATSAPP GROUP
        </a>
        <div className="grid grid-cols-2 gap-3">
          <a
            href="#"
            className="flex items-center justify-center gap-2 py-3 rounded-xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-bold text-xs tracking-widest uppercase transition-all active:scale-95"
          >
            🎮 GAME DOWNLOAD
          </a>
          <a
            href="https://youtube.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 py-3 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white font-bold text-xs tracking-widest uppercase transition-all active:scale-95"
          >
            ▶ YOUTUBE
          </a>
        </div>
      </div>
    </div>
  );
}
