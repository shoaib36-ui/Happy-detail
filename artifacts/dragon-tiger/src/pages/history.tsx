import React from "react";
import { useGetHistory, useClearHistory, getGetHistoryQueryKey, getGetStatsQueryKey, getGetPatternsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Trash2, CheckCircle2, XCircle } from "lucide-react";
import { format } from "date-fns";

export default function HistoryPage() {
  const queryClient = useQueryClient();
  const { data: history = [], isLoading } = useGetHistory({
    query: { queryKey: getGetHistoryQueryKey() }
  });

  const { mutate: clearHistory, isPending: isClearing } = useClearHistory({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetHistoryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetPatternsQueryKey() });
      }
    }
  });

  const handleClear = () => {
    if (confirm("Sab history delete ho jaye gi. Confirm?")) clearHistory();
  };

  const correct = history.filter(h => h.wasCorrect === true).length;
  const accuracy = history.length > 0 ? ((correct / history.length) * 100).toFixed(1) : "0.0";

  return (
    <div className="max-w-lg mx-auto px-4 py-5 space-y-4">

      {/* Header */}
      <div className="bg-[#13133a] border border-[#2a2a5a] rounded-2xl p-4 flex items-center justify-between">
        <div>
          <h2 className="text-[#f5c518] font-black tracking-widest text-sm uppercase">📋 Game History</h2>
          <p className="text-gray-500 text-xs mt-0.5">{history.length} rounds recorded • {accuracy}% accuracy</p>
        </div>
        <button
          onClick={handleClear}
          disabled={isClearing || history.length === 0}
          className="flex items-center gap-2 px-3 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 rounded-xl text-xs font-bold uppercase tracking-widest transition-all disabled:opacity-40"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear
        </button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Total", value: history.length, color: "#f5c518" },
          { label: "Correct", value: correct, color: "#22c55e" },
          { label: "Accuracy", value: `${accuracy}%`, color: "#60a5fa" },
        ].map(s => (
          <div key={s.label} className="bg-[#13133a] border border-[#2a2a5a] rounded-xl p-3 text-center">
            <div className="text-xl font-black" style={{ color: s.color }}>{s.value}</div>
            <div className="text-gray-500 text-[10px] font-bold uppercase tracking-widest mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* History List */}
      <div className="bg-[#13133a] border border-[#2a2a5a] rounded-2xl overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-gray-500 text-sm">Loading...</div>
        ) : history.length === 0 ? (
          <div className="p-8 text-center text-gray-600 text-sm">No history yet. Record some results!</div>
        ) : (
          <div className="divide-y divide-[#2a2a5a]/50">
            {history.map((entry, idx) => (
              <div key={entry.id ?? idx} className="px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-gray-600 text-xs font-mono w-6">#{history.length - idx}</span>
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-sm ${
                    entry.result === "D"
                      ? "bg-red-500/20 text-red-400 border border-red-500/40"
                      : "bg-blue-500/20 text-blue-400 border border-blue-500/40"
                  }`}>
                    {entry.result}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">{entry.result === "D" ? "Dragon" : "Tiger"}</div>
                    <div className="text-[10px] text-gray-600">
                      {entry.createdAt ? format(new Date(entry.createdAt), "MMM d, HH:mm") : "—"}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {entry.predictedResult && (
                    <span className={`text-xs px-2 py-0.5 rounded-full font-bold border ${
                      entry.predictedResult === "D"
                        ? "bg-red-500/10 text-red-400 border-red-500/30"
                        : "bg-blue-500/10 text-blue-400 border-blue-500/30"
                    }`}>
                      AI: {entry.predictedResult}
                    </span>
                  )}
                  {entry.wasCorrect === true && <CheckCircle2 className="w-5 h-5 text-green-400" />}
                  {entry.wasCorrect === false && <XCircle className="w-5 h-5 text-red-400" />}
                  {entry.wasCorrect === null && <span className="w-5 h-5 text-gray-600 text-xs">—</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
