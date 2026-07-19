import React, { useEffect, useRef, useState } from "react";
import {
  useGetPrediction,
  useGetHistory,
  useAddHistory,
  getGetHistoryQueryKey,
  getGetStatsQueryKey,
  getGetPatternsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";

// ─────────────────────────────────────────────────────────────────────────────
// Helper: map D/T to full display names & colors
// ─────────────────────────────────────────────────────────────────────────────
const RESULT_META: Record<
  string,
  { label: string; emoji: string; cardCls: string; textCls: string; dotCls: string }
> = {
  D: {
    label: "DRAGON",
    emoji: "🐲",
    cardCls:
      "bg-cyan-400 border-cyan-300 text-black shadow-[0_0_24px_rgba(34,211,238,0.5)]",
    textCls: "text-cyan-400",
    dotCls: "bg-cyan-400 border-cyan-300",
  },
  T: {
    label: "TIGER",
    emoji: "🐯",
    cardCls:
      "bg-orange-400 border-orange-300 text-black shadow-[0_0_24px_rgba(251,146,60,0.5)]",
    textCls: "text-orange-400",
    dotCls: "bg-orange-400 border-orange-300",
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────────────────────────────────────
export default function PredictorPage() {
  const queryClient = useQueryClient();
  const [analyzing, setAnalyzing] = useState(false);
  const [showResult, setShowResult] = useState(false);

  const { data: history = [], isLoading: isLoadingHistory } = useGetHistory({
    query: { queryKey: getGetHistoryQueryKey() },
  });

  const historySequence = React.useMemo(
    () => history.slice(0, 50).map((h) => h.result),
    [history]
  );

  const {
    mutate: getPrediction,
    data: predictionResult,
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

  // Auto-fetch prediction when history changes
  const prevSeqRef = useRef<string>("");
  useEffect(() => {
    const seq = historySequence.join("");
    if (seq !== prevSeqRef.current && !isLoadingHistory) {
      prevSeqRef.current = seq;
      getPrediction({ data: { history: historySequence as any } });
    }
  }, [historySequence, isLoadingHistory, getPrediction]);

  // "GET PREDICTION" button handler — show analyzing animation then result
  const handleGetPrediction = () => {
    if (analyzing) return;
    setShowResult(false);
    setAnalyzing(true);
    setTimeout(() => {
      setAnalyzing(false);
      setShowResult(true);
    }, 1500);
  };

  // Record result button handler
  const handleRecord = (result: "D" | "T") => {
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
    setShowResult(false);
  };

  const pData = predictionResult;
  const predicted = pData?.prediction as "D" | "T" | undefined;
  const meta = predicted ? RESULT_META[predicted] : null;

  // History: oldest first, last 30 items
  const recentHistory = [...history].reverse().slice(-30);

  return (
    <div className="min-h-screen pb-16 px-4 max-w-md mx-auto flex flex-col items-center gap-5 pt-5">

      {/* ── NEXT PREDICTION CARD ── */}
      <div className="w-full rounded-2xl bg-[#13133a] border border-[#2a2a5a] overflow-hidden shadow-xl">
        <div className="px-5 py-3 border-b border-[#2a2a5a] flex items-center justify-between">
          <span className="text-yellow-400 font-black tracking-widest text-sm uppercase flex items-center gap-2">
            ⚡ NEXT PREDICTION
          </span>
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              analyzing ? "bg-yellow-400 animate-pulse" : "bg-green-400"
            }`}
          />
        </div>

        {/* Result display area */}
        <div className="flex items-center justify-center min-h-40 p-6">
          <AnimatePresence mode="wait">
            {analyzing ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center gap-3"
              >
                <div className="w-16 h-16 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin" />
                <p className="text-yellow-500 font-mono text-sm animate-pulse tracking-widest uppercase">
                  ANALYZING PATTERNS...
                </p>
              </motion.div>
            ) : showResult && meta && predicted ? (
              <motion.div
                key="result"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ type: "spring", stiffness: 260, damping: 20 }}
                className={`w-full rounded-2xl py-8 px-4 flex flex-col items-center justify-center gap-2 shadow-lg border-2 ${meta.cardCls}`}
              >
                <div className="flex items-center gap-3 font-black text-4xl">
                  <span>{meta.emoji}</span>
                  <span>{meta.label}</span>
                </div>
                <p className="opacity-80 font-bold text-lg">
                  Confidence: {pData?.confidence?.toFixed(0) ?? "??"}%
                </p>
                <p className="text-xs font-bold opacity-70 uppercase tracking-widest mt-1">
                  {pData?.confidenceLabel ?? ""}
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="ready"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center gap-2 text-center"
              >
                <p className="text-gray-500 font-mono text-sm tracking-widest uppercase">
                  READY FOR NEXT ROUND
                </p>
                <p className="text-gray-600 text-xs">
                  Tap button to generate next probability
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* GET PREDICTION button */}
        <div className="px-5 pb-5">
          <button
            onClick={handleGetPrediction}
            disabled={analyzing}
            className="w-full h-16 rounded-xl text-white text-xl font-black uppercase tracking-widest bg-gradient-to-r from-orange-500 to-orange-600 border border-orange-400 shadow-[0_4px_20px_rgba(249,115,22,0.4)] hover:from-orange-400 hover:to-orange-500 transition-all active:scale-95 disabled:opacity-60"
          >
            {analyzing ? "ANALYZING..." : "GET PREDICTION"}
          </button>
        </div>
      </div>

      {/* ── RECORD RESULT (after getting prediction) ── */}
      {showResult && !analyzing && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full"
        >
          <p className="text-center text-gray-400 text-xs font-bold tracking-widest uppercase mb-3">
            Ab result record karo
          </p>
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => handleRecord("D")}
              disabled={isAdding}
              className="h-20 rounded-2xl font-black text-2xl flex flex-col items-center justify-center gap-1 bg-cyan-500/20 border-2 border-cyan-400 text-cyan-300 hover:bg-cyan-500/30 transition-all active:scale-95 disabled:opacity-50"
            >
              <span>🐲</span>
              <span className="text-sm tracking-widest uppercase">Dragon</span>
            </button>
            <button
              onClick={() => handleRecord("T")}
              disabled={isAdding}
              className="h-20 rounded-2xl font-black text-2xl flex flex-col items-center justify-center gap-1 bg-orange-500/20 border-2 border-orange-400 text-orange-300 hover:bg-orange-500/30 transition-all active:scale-95 disabled:opacity-50"
            >
              <span>🐯</span>
              <span className="text-sm tracking-widest uppercase">Tiger</span>
            </button>
          </div>
        </motion.div>
      )}

      {/* ── HISTORY: last 30 results as colored cards ── */}
      {recentHistory.length > 0 && (
        <div className="w-full bg-[#13133a] border border-[#2a2a5a] rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#2a2a5a] flex items-center justify-between">
            <span className="text-yellow-400 font-black text-xs tracking-widest uppercase">
              📋 Previous Results
            </span>
            <span className="text-gray-500 text-xs font-mono">
              Last {recentHistory.length}
            </span>
          </div>
          <div className="p-4 flex flex-wrap gap-2">
            {recentHistory.map((entry, i) => {
              const m = RESULT_META[entry.result as string];
              if (!m) return null;
              return (
                <div
                  key={i}
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-xs font-black ${m.cardCls}`}
                >
                  <span>{m.emoji}</span>
                  <span>{m.label}</span>
                  {entry.wasCorrect !== null && (
                    <span className="ml-1 opacity-60 text-[10px]">
                      {entry.wasCorrect ? "✓" : "✗"}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* D vs T count bar */}
          {(() => {
            const dCount = recentHistory.filter((x) => x.result === "D").length;
            const tCount = recentHistory.filter((x) => x.result === "T").length;
            const total = dCount + tCount;
            const dPct = total ? Math.round((dCount / total) * 100) : 50;
            return (
              <div className="px-4 pb-4 space-y-1">
                <div className="h-3 rounded-full overflow-hidden flex">
                  <div
                    className="h-full bg-cyan-500 transition-all duration-500"
                    style={{ width: `${dPct}%` }}
                  />
                  <div className="h-full bg-orange-500 flex-1" />
                </div>
                <div className="flex justify-between text-[10px] font-black">
                  <span className="text-cyan-400">🐲 Dragon {dPct}% ({dCount})</span>
                  <span className="text-orange-400">🐯 Tiger {100 - dPct}% ({tCount})</span>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ── AI SIGNALS (shown after prediction) ── */}
      {showResult && pData?.signals && pData.signals.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="w-full bg-[#13133a] border border-[#2a2a5a] rounded-2xl overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-[#2a2a5a]">
            <span className="text-yellow-400 font-black text-xs tracking-widest uppercase">
              🧠 AI Analysis
            </span>
          </div>
          <div className="p-4 space-y-3">
            {pData.signals.map((signal, idx) => {
              const dSig = signal.direction === "D";
              const neutral = signal.direction === "NEUTRAL";
              const col = neutral ? "#6b7280" : dSig ? "#22d3ee" : "#fb923c";
              const label = neutral ? signal.value : dSig ? `→ ${signal.value} (DRAGON)` : `→ ${signal.value} (TIGER)`;
              return (
                <div key={idx} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-gray-300">{signal.name}</span>
                    <span style={{ color: col }}>{label}</span>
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
        </motion.div>
      )}

      {/* ── SOCIAL LINKS ── */}
      <div className="w-full space-y-3 pt-2">
        <a
          href="https://whatsapp.com/channel/0029Valilem42Dca81uxDo3g/6385"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-3 w-full py-4 rounded-xl bg-[#25d366] hover:bg-[#1ebe5d] text-white font-bold text-sm tracking-widest uppercase transition-all active:scale-95 shadow-lg"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
          JOIN WHATSAPP GROUP
        </a>
        <div className="grid grid-cols-2 gap-3">
          <a
            href="#"
            className="flex items-center justify-center gap-2 py-3.5 rounded-xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-bold text-xs tracking-widest uppercase transition-all active:scale-95"
          >
            🎮 GAME DOWNLOAD
          </a>
          <a
            href="https://youtube.com/@dragonvstigertrickslive"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 py-3.5 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white font-bold text-xs tracking-widest uppercase transition-all active:scale-95"
          >
            ▶ YOUTUBE
          </a>
        </div>
      </div>
    </div>
  );
}
