import React, { useState, useEffect, useMemo, useRef } from "react";
import { 
  useGetPrediction, 
  useGetHistory, 
  useAddHistory, 
  getGetHistoryQueryKey,
  getGetStatsQueryKey,
  getGetPatternsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Activity, Target, Zap, ShieldAlert, Crosshair, BarChart3 } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export default function PredictorPage() {
  const queryClient = useQueryClient();
  
  // History query
  const { data: history = [], isLoading: isLoadingHistory } = useGetHistory({
    query: { queryKey: getGetHistoryQueryKey() }
  });

  // Extract history string array for prediction
  const historySequence = useMemo(() => {
    return history.slice(0, 50).map(h => h.result); // Get most recent 50
  }, [history]);

  // Reverse history for the bead plate (oldest to newest in the grid)
  const beadPlate = useMemo(() => {
    return [...history].reverse().slice(-40); // show up to 40 beads
  }, [history]);

  // Mutations
  const { mutate: getPrediction, data: predictionResult, isPending: isPredicting } = useGetPrediction();
  const { mutate: addHistory, isPending: isAdding } = useAddHistory({
    mutation: {
      onSuccess: () => {
        // Invalidate all related queries
        queryClient.invalidateQueries({ queryKey: getGetHistoryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetPatternsQueryKey() });
      }
    }
  });

  // Auto-fetch prediction when history changes
  const prevSequenceRef = useRef<string>("");
  useEffect(() => {
    const seqStr = historySequence.join("");
    if (seqStr !== prevSequenceRef.current && !isLoadingHistory) {
      prevSequenceRef.current = seqStr;
      getPrediction({ data: { history: historySequence as any } });
    }
  }, [historySequence, isLoadingHistory, getPrediction]);

  const handleInput = (result: "D" | "T") => {
    if (isAdding) return;
    
    // Add to history
    addHistory({
      data: {
        result,
        predictedResult: predictionResult?.prediction as any,
        wasCorrect: predictionResult ? predictionResult.prediction === result : null
      }
    });
  };

  // Render variables
  const pData = predictionResult;
  const isD = pData?.prediction === "D";
  const isT = pData?.prediction === "T";

  const getConfidenceColor = (conf: number) => {
    if (conf >= 80) return "bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.8)]";
    if (conf >= 60) return "bg-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.8)]";
    if (conf >= 40) return "bg-orange-500";
    return "bg-gray-500";
  };

  const getConfidenceText = (conf: number) => {
    if (conf >= 80) return "text-green-500";
    if (conf >= 60) return "text-yellow-500";
    if (conf >= 40) return "text-orange-500";
    return "text-gray-500";
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-20">
      {/* Top Section - Predictor & Inputs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Terminal Display */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="bg-card border border-border rounded-xl overflow-hidden relative">
            {/* Header */}
            <div className="bg-secondary/50 border-b border-border px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2 font-mono text-sm font-bold text-muted-foreground">
                <Target className="w-4 h-4" />
                TARGET_ACQUISITION
              </div>
              <div className="flex gap-2">
                <div className={`h-2 w-2 rounded-full ${isPredicting ? 'bg-yellow-500 animate-pulse' : 'bg-green-500'}`} />
              </div>
            </div>

            {/* Content */}
            <div className="p-8 flex flex-col items-center justify-center min-h-[250px] relative z-10">
              {/* Background watermark */}
              <div className="absolute inset-0 opacity-5 pointer-events-none flex items-center justify-center">
                <Target className="w-64 h-64" />
              </div>

              {!pData ? (
                <div className="flex flex-col items-center gap-4 text-muted-foreground">
                  <Activity className="w-12 h-12 animate-pulse" />
                  <p className="font-mono text-lg uppercase">Awaiting Data Sequence...</p>
                </div>
              ) : (
                <div className="w-full flex flex-col items-center gap-8 animate-in fade-in zoom-in duration-500">
                  <div className="flex items-center justify-center gap-12 w-full">
                    <div className={`flex flex-col items-center transition-all ${isD ? 'scale-110' : 'opacity-30'}`}>
                      <div className={`text-6xl md:text-8xl font-black tracking-tighter ${isD ? 'text-red-500 text-glow-red' : 'text-muted'}`}>
                        D
                      </div>
                      <span className="font-mono mt-2 font-bold tracking-widest uppercase">Dragon</span>
                    </div>

                    <div className="flex flex-col items-center justify-center px-4">
                      <Zap className={`w-10 h-10 ${isD ? 'text-red-500' : 'text-blue-500'} animate-pulse`} />
                      <span className="font-mono font-bold mt-2 text-xl">VS</span>
                    </div>

                    <div className={`flex flex-col items-center transition-all ${isT ? 'scale-110' : 'opacity-30'}`}>
                      <div className={`text-6xl md:text-8xl font-black tracking-tighter ${isT ? 'text-blue-500 text-glow-blue' : 'text-muted'}`}>
                        T
                      </div>
                      <span className="font-mono mt-2 font-bold tracking-widest uppercase">Tiger</span>
                    </div>
                  </div>

                  <div className="w-full max-w-md space-y-2 mt-4">
                    <div className="flex justify-between font-mono text-sm uppercase">
                      <span className="text-muted-foreground">Sys.Confidence</span>
                      <span className={`font-bold ${getConfidenceText(pData.confidence)}`}>
                        {pData.confidence.toFixed(1)}% [{pData.confidenceLabel}]
                      </span>
                    </div>
                    <Progress 
                      value={pData.confidence} 
                      className="h-3 bg-secondary/50" 
                      indicatorClassName={getConfidenceColor(pData.confidence)} 
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Road Map (Bead Plate) */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="bg-secondary/50 border-b border-border px-4 py-2 flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-muted-foreground uppercase flex items-center gap-2">
                <BarChart3 className="w-3 h-3" />
                Live Sequence Map
              </span>
              <span className="font-mono text-xs text-muted-foreground">n={beadPlate.length}</span>
            </div>
            <div className="p-4 overflow-x-auto">
              <div className="flex gap-2 min-w-max">
                {beadPlate.length === 0 ? (
                  <div className="text-muted-foreground font-mono text-sm py-2">No history</div>
                ) : (
                  beadPlate.map((entry, idx) => (
                    <div 
                      key={idx} 
                      className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                        entry.result === 'D' 
                          ? 'bg-red-500/20 text-red-500 border border-red-500/50 box-glow-red' 
                          : 'bg-blue-500/20 text-blue-500 border border-blue-500/50 box-glow-blue'
                      } animate-in zoom-in-50 duration-300`}
                    >
                      {entry.result}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar - Inputs & Analytics */}
        <div className="space-y-6">
          {/* Input Controls */}
          <div className="bg-card border border-border rounded-xl p-4 space-y-4 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-500 via-purple-500 to-blue-500" />
            
            <h3 className="font-mono text-sm font-bold text-muted-foreground uppercase flex items-center gap-2">
              <ShieldAlert className="w-4 h-4" />
              Record Outcome
            </h3>
            
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => handleInput("D")}
                disabled={isAdding}
                className="relative group h-24 rounded-lg bg-card border-2 border-red-900/50 hover:border-red-500 hover:box-glow-red transition-all duration-300 disabled:opacity-50 overflow-hidden flex flex-col items-center justify-center"
              >
                <div className="absolute inset-0 bg-red-500/5 group-hover:bg-red-500/10 transition-colors" />
                <span className="text-3xl font-black text-red-500 group-hover:scale-110 transition-transform">D</span>
                <span className="font-mono text-xs text-red-500/80 mt-1 uppercase">Dragon</span>
              </button>
              
              <button
                onClick={() => handleInput("T")}
                disabled={isAdding}
                className="relative group h-24 rounded-lg bg-card border-2 border-blue-900/50 hover:border-blue-500 hover:box-glow-blue transition-all duration-300 disabled:opacity-50 overflow-hidden flex flex-col items-center justify-center"
              >
                <div className="absolute inset-0 bg-blue-500/5 group-hover:bg-blue-500/10 transition-colors" />
                <span className="text-3xl font-black text-blue-500 group-hover:scale-110 transition-transform">T</span>
                <span className="font-mono text-xs text-blue-500/80 mt-1 uppercase">Tiger</span>
              </button>
            </div>
          </div>

          {/* AI Signals */}
          {pData?.signals && pData.signals.length > 0 && (
            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="bg-secondary/50 border-b border-border px-4 py-2">
                <span className="font-mono text-xs font-bold text-muted-foreground uppercase flex items-center gap-2">
                  <Crosshair className="w-3 h-3" />
                  Neural Signals
                </span>
              </div>
              <div className="p-4 space-y-3">
                {pData.signals.map((signal, idx) => {
                  const isD = signal.direction === 'D';
                  const isNeutral = signal.direction === 'NEUTRAL';
                  const colorClass = isNeutral ? 'text-gray-500 bg-gray-500' : isD ? 'text-red-500 bg-red-500' : 'text-blue-500 bg-blue-500';
                  const textColor = isNeutral ? 'text-gray-400' : isD ? 'text-red-400' : 'text-blue-400';
                  
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between text-xs font-mono">
                        <span className="text-foreground">{signal.name}</span>
                        <span className={`font-bold ${textColor}`}>{signal.value}</span>
                      </div>
                      <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                        <div 
                          className={`h-full ${colorClass}`}
                          style={{ width: `${signal.weight * 100}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Streak Info */}
          {pData?.streakInfo && pData.streakInfo.length >= 2 && (
            <div className="bg-card border border-border rounded-xl p-4 flex items-center justify-between">
              <div>
                <div className="font-mono text-xs text-muted-foreground uppercase mb-1">Active Streak</div>
                <div className="flex items-center gap-2">
                  <span className={`text-2xl font-black ${pData.streakInfo.current === 'D' ? 'text-red-500' : 'text-blue-500'}`}>
                    {pData.streakInfo.current}
                  </span>
                  <span className="font-mono text-xl font-bold">x{pData.streakInfo.length}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono text-xs text-muted-foreground uppercase mb-1">Break Prob.</div>
                <div className="font-mono text-lg text-yellow-500 font-bold">
                  {(pData.streakInfo.breakProbability * 100).toFixed(1)}%
                </div>
              </div>
            </div>
          )}

          {/* Top Patterns */}
          {pData?.topPatterns && pData.topPatterns.length > 0 && (
            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="bg-secondary/50 border-b border-border px-4 py-2">
                <span className="font-mono text-xs font-bold text-muted-foreground uppercase flex items-center gap-2">
                  <ListTree className="w-3 h-3" />
                  Dominant Patterns
                </span>
              </div>
              <div className="p-0">
                {pData.topPatterns.map((pattern, idx) => (
                  <div key={idx} className="px-4 py-3 border-b border-border last:border-0 flex items-center justify-between">
                    <div className="flex gap-1">
                      {pattern.pattern.split('').map((char, i) => (
                        <span key={i} className={`w-4 h-4 rounded text-[9px] flex items-center justify-center font-bold ${char === 'D' ? 'bg-red-500/20 text-red-500' : 'bg-blue-500/20 text-blue-500'}`}>
                          {char}
                        </span>
                      ))}
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-xs text-muted-foreground">predicts <span className={pattern.prediction === 'D' ? 'text-red-500 font-bold' : 'text-blue-500 font-bold'}>{pattern.prediction}</span></div>
                      <div className="text-sm font-bold text-green-400">{(pattern.successRate * 100).toFixed(1)}%</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Ensure lucide icon ListTree is imported properly in components if missing
import { ListTree } from "lucide-react";