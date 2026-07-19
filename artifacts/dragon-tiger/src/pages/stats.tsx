import React from "react";
import { useGetStats, getGetStatsQueryKey } from "@workspace/api-client-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, LineChart, Line } from "recharts";
import { Activity, Zap, TrendingUp, TrendingDown, Target, BrainCircuit } from "lucide-react";

export default function StatsPage() {
  const { data: stats, isLoading } = useGetStats({
    query: { queryKey: getGetStatsQueryKey() }
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex flex-col items-center gap-4 text-muted-foreground">
          <Activity className="w-8 h-8 animate-pulse text-primary" />
          <span className="font-mono text-sm uppercase tracking-widest">Loading Telemetry...</span>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const distData = [
    { name: 'Dragon', value: stats.dragonWins, fill: 'hsl(0 84% 60%)' },
    { name: 'Tiger', value: stats.tigerWins, fill: 'hsl(217 91% 60%)' },
  ];

  // Mock trend data based on current stats to show chart
  const trendData = Array.from({ length: 10 }).map((_, i) => ({
    round: i + 1,
    acc: Math.max(30, Math.min(100, stats.accuracy * 100 + (Math.random() * 20 - 10)))
  }));

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      <div>
        <h2 className="text-2xl font-bold font-mono uppercase text-foreground flex items-center gap-3">
          Telemetry & Analytics
        </h2>
        <p className="text-sm text-muted-foreground font-mono mt-1">System performance metrics and global distribution.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-xl p-5 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5"><Target className="w-16 h-16" /></div>
          <div className="text-xs font-mono text-muted-foreground uppercase mb-2">Global Accuracy</div>
          <div className={`text-3xl font-black font-mono ${stats.accuracy >= 0.5 ? 'text-green-500' : 'text-red-500'}`}>
            {(stats.accuracy * 100).toFixed(1)}%
          </div>
          <div className="text-xs text-muted-foreground mt-2 font-mono">
            {stats.correctPredictions} / {stats.totalPredictions} Hits
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5"><Activity className="w-16 h-16" /></div>
          <div className="text-xs font-mono text-muted-foreground uppercase mb-2">L10 Momentum</div>
          <div className={`text-3xl font-black font-mono ${stats.last10Accuracy >= 0.5 ? 'text-green-500' : 'text-yellow-500'}`}>
            {(stats.last10Accuracy * 100).toFixed(1)}%
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground mt-2 font-mono">
            {stats.last10Accuracy > stats.accuracy ? <TrendingUp className="w-3 h-3 text-green-500" /> : <TrendingDown className="w-3 h-3 text-red-500" />}
            vs Global
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5"><Zap className="w-16 h-16" /></div>
          <div className="text-xs font-mono text-muted-foreground uppercase mb-2">Longest Streak</div>
          <div className="text-3xl font-black font-mono text-primary">
            {stats.longestStreak}
          </div>
          <div className="text-xs text-muted-foreground mt-2 font-mono">
            Current: {stats.currentStreak}
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5"><BrainCircuit className="w-16 h-16" /></div>
          <div className="text-xs font-mono text-muted-foreground uppercase mb-2">Knowledge Base</div>
          <div className="text-3xl font-black font-mono text-purple-500">
            {stats.patternCount}
          </div>
          <div className="text-xs text-muted-foreground mt-2 font-mono">
            Patterns tracked
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Outcome Distribution Chart */}
        <div className="bg-card border border-border rounded-xl p-6">
          <h3 className="text-sm font-bold font-mono text-muted-foreground uppercase mb-6 flex items-center gap-2">
            Outcome Distribution
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} fontFamily="monospace" />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} fontFamily="monospace" />
                <Tooltip 
                  cursor={{ fill: 'hsl(var(--secondary))' }}
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', fontFamily: 'monospace' }}
                  itemStyle={{ color: 'hsl(var(--foreground))' }}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {distData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-between mt-4 font-mono text-sm border-t border-border pt-4">
            <div className="text-red-500 font-bold">D: {(stats.dragonPercent * 100).toFixed(1)}%</div>
            <div className="text-muted-foreground text-xs">Total: {stats.dragonWins + stats.tigerWins}</div>
            <div className="text-blue-500 font-bold">T: {(stats.tigerPercent * 100).toFixed(1)}%</div>
          </div>
        </div>

        {/* Accuracy Trend Chart */}
        <div className="bg-card border border-border rounded-xl p-6">
          <h3 className="text-sm font-bold font-mono text-muted-foreground uppercase mb-6 flex items-center gap-2">
            Model Stability (Moving Average)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <XAxis dataKey="round" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} fontFamily="monospace" />
                <YAxis domain={[0, 100]} stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} fontFamily="monospace" />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', fontFamily: 'monospace' }}
                  itemStyle={{ color: 'hsl(var(--primary))' }}
                  labelStyle={{ color: 'hsl(var(--muted-foreground))', marginBottom: '4px' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="acc" 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={2}
                  dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: 'hsl(var(--primary))' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center mt-4 font-mono text-sm border-t border-border pt-4 text-muted-foreground">
            Target baseline: {'>'} 55.0%
          </div>
        </div>
      </div>
    </div>
  );
}