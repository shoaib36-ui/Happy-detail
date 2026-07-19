import React from "react";
import { useGetHistory, useClearHistory, getGetHistoryQueryKey, getGetStatsQueryKey, getGetPatternsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Trash2, CheckCircle2, XCircle, ArrowRight } from "lucide-react";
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
    if (confirm("WARNING: This will wipe all system memory and reset patterns. Proceed?")) {
      clearHistory();
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold font-mono uppercase text-foreground flex items-center gap-3">
            System Log <span className="text-xs px-2 py-1 bg-secondary rounded text-muted-foreground">n={history.length}</span>
          </h2>
          <p className="text-sm text-muted-foreground font-mono mt-1">Raw sequence execution history.</p>
        </div>
        
        <button
          onClick={handleClear}
          disabled={isClearing || history.length === 0}
          className="flex items-center gap-2 px-4 py-2 bg-destructive/10 hover:bg-destructive/20 text-destructive border border-destructive/30 rounded-md font-mono text-sm uppercase transition-colors disabled:opacity-50"
        >
          <Trash2 className="w-4 h-4" />
          Purge Data
        </button>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-secondary/50 font-mono text-xs uppercase text-muted-foreground border-b border-border">
                <th className="px-6 py-4 font-semibold">ID</th>
                <th className="px-6 py-4 font-semibold">Timestamp</th>
                <th className="px-6 py-4 font-semibold">Predicted</th>
                <th className="px-6 py-4 font-semibold">Result</th>
                <th className="px-6 py-4 font-semibold">Accuracy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground font-mono text-sm">
                    No history detected in system memory.
                  </td>
                </tr>
              ) : (
                history.map((entry) => (
                  <tr key={entry.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="px-6 py-4 font-mono text-sm text-muted-foreground">
                      #{entry.id}
                    </td>
                    <td className="px-6 py-4 font-mono text-sm text-muted-foreground">
                      {format(new Date(entry.createdAt), "HH:mm:ss.SSS")}
                    </td>
                    <td className="px-6 py-4">
                      {entry.predictedResult ? (
                        <div className={`inline-flex w-8 h-8 rounded-full items-center justify-center font-bold text-sm ${entry.predictedResult === 'D' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-blue-500/10 text-blue-500 border border-blue-500/20'}`}>
                          {entry.predictedResult}
                        </div>
                      ) : (
                        <span className="text-muted-foreground font-mono text-xs">N/A</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className={`inline-flex w-8 h-8 rounded-full items-center justify-center font-bold text-sm ${entry.result === 'D' ? 'bg-red-500/20 text-red-500 border border-red-500/50 box-glow-red' : 'bg-blue-500/20 text-blue-500 border border-blue-500/50 box-glow-blue'}`}>
                        {entry.result}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {entry.wasCorrect === true ? (
                        <span className="flex items-center gap-2 text-green-500 font-mono text-sm">
                          <CheckCircle2 className="w-4 h-4" />
                          MATCH
                        </span>
                      ) : entry.wasCorrect === false ? (
                        <span className="flex items-center gap-2 text-red-500 font-mono text-sm opacity-70">
                          <XCircle className="w-4 h-4" />
                          MISS
                        </span>
                      ) : (
                        <span className="text-muted-foreground font-mono text-xs">---</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}