import React, { useState } from "react";
import { useRunBacktest } from "@workspace/api-client-react";
import { Play, RotateCcw, AlertTriangle, ShieldCheck } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export default function BacktestPage() {
  const [sequence, setSequence] = useState("");
  const { mutate: runBacktest, data: result, isPending, isError } = useRunBacktest();

  const handleRun = () => {
    const chars = sequence.toUpperCase().replace(/[^DT]/g, '').split('') as Array<"D"|"T">;
    if (chars.length < 10) {
      alert("Minimum sequence length is 10 characters.");
      return;
    }
    runBacktest({ data: { sequence: chars, windowSize: 5 } });
  };

  const getAccuracyColor = (acc: number) => {
    if (acc >= 60) return "text-green-500";
    if (acc >= 50) return "text-yellow-500";
    return "text-red-500";
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h2 className="text-2xl font-bold font-mono uppercase text-foreground flex items-center gap-3">
          Algorithm Backtest
        </h2>
        <p className="text-sm text-muted-foreground font-mono mt-1">Simulate prediction engine against historical strings.</p>
      </div>

      {/* Input Section */}
      <div className="bg-card border border-border rounded-xl p-6 space-y-4">
        <label className="block text-sm font-mono text-muted-foreground uppercase">Data Sequence (D/T)</label>
        <textarea 
          value={sequence}
          onChange={(e) => setSequence(e.target.value.toUpperCase().replace(/[^DT]/g, ''))}
          placeholder="e.g. DDTTDDTDDTTDDT..."
          className="w-full bg-background border border-border rounded-md p-4 font-mono text-lg text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all resize-y min-h-[120px] uppercase tracking-[0.2em]"
        />
        <div className="flex items-center justify-between">
          <div className="text-xs font-mono text-muted-foreground">
            Length: {sequence.length} (Min 10 required)
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setSequence("")}
              className="px-4 py-2 font-mono text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Clear
            </button>
            <button
              onClick={handleRun}
              disabled={isPending || sequence.length < 10}
              className="flex items-center gap-2 px-6 py-2 bg-primary text-primary-foreground font-mono text-sm font-bold uppercase rounded-md hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_15px_rgba(255,255,255,0.2)]"
            >
              {isPending ? <RotateCcw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              {isPending ? 'Executing...' : 'Run Simulation'}
            </button>
          </div>
        </div>
      </div>

      {isError && (
        <div className="bg-destructive/10 border border-destructive text-destructive p-4 rounded-md font-mono text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          Simulation failed. Check sequence validity.
        </div>
      )}

      {/* Results Section */}
      {result && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-card border border-border rounded-xl p-4 flex flex-col items-center justify-center text-center">
              <span className="text-xs font-mono text-muted-foreground uppercase mb-1">Total Rounds</span>
              <span className="text-3xl font-bold font-mono">{result.totalRounds}</span>
            </div>
            
            <div className="bg-card border border-border rounded-xl p-4 flex flex-col items-center justify-center text-center relative overflow-hidden">
              <div className="absolute inset-0 bg-green-500/5" />
              <span className="text-xs font-mono text-muted-foreground uppercase mb-1 relative z-10">Overall Accuracy</span>
              <span className={`text-3xl font-bold font-mono relative z-10 ${getAccuracyColor(result.accuracy * 100)}`}>
                {(result.accuracy * 100).toFixed(1)}%
              </span>
            </div>

            <div className="bg-card border border-border rounded-xl p-4 flex flex-col items-center justify-center text-center">
              <span className="text-xs font-mono text-muted-foreground uppercase mb-1 text-red-500">Dragon Accuracy</span>
              <span className="text-2xl font-bold font-mono text-red-500">
                {(result.dragonAccuracy * 100).toFixed(1)}%
              </span>
            </div>

            <div className="bg-card border border-border rounded-xl p-4 flex flex-col items-center justify-center text-center">
              <span className="text-xs font-mono text-muted-foreground uppercase mb-1 text-blue-500">Tiger Accuracy</span>
              <span className="text-2xl font-bold font-mono text-blue-500">
                {(result.tigerAccuracy * 100).toFixed(1)}%
              </span>
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="bg-secondary/50 border-b border-border px-4 py-3 flex items-center gap-2 font-mono text-sm font-bold text-muted-foreground uppercase">
              <ShieldCheck className="w-4 h-4" />
              Round-by-Round Breakdown
            </div>
            <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-card z-10 shadow-sm">
                  <tr className="font-mono text-xs uppercase text-muted-foreground border-b border-border">
                    <th className="px-4 py-3 font-semibold">Round</th>
                    <th className="px-4 py-3 font-semibold">Context (Tail)</th>
                    <th className="px-4 py-3 font-semibold">Prediction</th>
                    <th className="px-4 py-3 font-semibold">Actual</th>
                    <th className="px-4 py-3 font-semibold">Conf.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {result.roundResults.map((r, idx) => (
                    <tr key={idx} className={r.correct ? 'bg-green-500/5' : 'bg-red-500/5'}>
                      <td className="px-4 py-3 font-mono text-sm text-muted-foreground">#{r.round}</td>
                      <td className="px-4 py-3 font-mono text-xs tracking-widest opacity-60">
                        {r.history.slice(-8)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`font-mono font-bold ${r.predicted === 'D' ? 'text-red-500' : 'text-blue-500'}`}>
                          {r.predicted}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`font-mono font-bold ${r.actual === 'D' ? 'text-red-500' : 'text-blue-500'}`}>
                          {r.actual}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-sm">
                        <span className={r.correct ? 'text-green-500' : 'text-red-500 opacity-60'}>
                          {r.confidence.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}