import React, { useState } from "react";
import { useGetPatterns, getGetPatternsQueryKey } from "@workspace/api-client-react";
import { Search, ArrowUpDown, ChevronDown, ChevronUp } from "lucide-react";

export default function PatternsPage() {
  const { data: patterns = [], isLoading } = useGetPatterns({
    query: { queryKey: getGetPatternsQueryKey() }
  });

  const [sortField, setSortField] = useState<"successRate" | "totalSeen" | "pattern">("successRate");
  const [sortAsc, setSortAsc] = useState(false);

  const sortedPatterns = [...patterns].sort((a, b) => {
    let valA = a[sortField];
    let valB = b[sortField];
    if (typeof valA === 'string' && typeof valB === 'string') {
      return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    if (sortAsc) return (valA as number) - (valB as number);
    return (valB as number) - (valA as number);
  });

  const handleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const SortIcon = ({ field }: { field: string }) => {
    if (sortField !== field) return <ArrowUpDown className="w-3 h-3 ml-1 opacity-30" />;
    return sortAsc ? <ChevronUp className="w-3 h-3 ml-1" /> : <ChevronDown className="w-3 h-3 ml-1" />;
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold font-mono uppercase text-foreground flex items-center gap-3">
          Pattern Matrix
        </h2>
        <p className="text-sm text-muted-foreground font-mono mt-1">Identified sequences and statistical outcomes.</p>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-secondary/50 font-mono text-xs uppercase text-muted-foreground border-b border-border">
                <th 
                  className="px-6 py-4 font-semibold cursor-pointer hover:text-foreground transition-colors"
                  onClick={() => handleSort('pattern')}
                >
                  <div className="flex items-center">Sequence <SortIcon field="pattern" /></div>
                </th>
                <th 
                  className="px-6 py-4 font-semibold cursor-pointer hover:text-foreground transition-colors"
                  onClick={() => handleSort('totalSeen')}
                >
                  <div className="flex items-center">Sample Size <SortIcon field="totalSeen" /></div>
                </th>
                <th className="px-6 py-4 font-semibold">Distribution (D/T)</th>
                <th className="px-6 py-4 font-semibold">Dominant Next</th>
                <th 
                  className="px-6 py-4 font-semibold cursor-pointer hover:text-foreground transition-colors"
                  onClick={() => handleSort('successRate')}
                >
                  <div className="flex items-center">Win Rate <SortIcon field="successRate" /></div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sortedPatterns.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground font-mono text-sm">
                    {isLoading ? 'Analyzing sequences...' : 'No patterns established. Need more data.'}
                  </td>
                </tr>
              ) : (
                sortedPatterns.map((ptn, idx) => (
                  <tr key={idx} className="hover:bg-secondary/20 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex gap-1">
                        {ptn.pattern.split('').map((char, i) => (
                          <span 
                            key={i} 
                            className={`w-5 h-5 rounded text-[10px] flex items-center justify-center font-bold font-mono ${
                              char === 'D' ? 'bg-red-500/20 text-red-500 border border-red-500/30' : 'bg-blue-500/20 text-blue-500 border border-blue-500/30'
                            }`}
                          >
                            {char}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-sm text-muted-foreground">
                      {ptn.totalSeen}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1 w-32">
                        <div className="flex justify-between text-[10px] font-mono">
                          <span className="text-red-500">{ptn.nextD}</span>
                          <span className="text-blue-500">{ptn.nextT}</span>
                        </div>
                        <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden flex">
                          <div 
                            className="h-full bg-red-500"
                            style={{ width: `${(ptn.nextD / ptn.totalSeen) * 100}%` }}
                          />
                          <div 
                            className="h-full bg-blue-500"
                            style={{ width: `${(ptn.nextT / ptn.totalSeen) * 100}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`font-mono font-bold ${ptn.dominantNext === 'D' ? 'text-red-500' : 'text-blue-500'}`}>
                        {ptn.dominantNext === 'D' ? 'DRAGON' : 'TIGER'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className={`font-mono font-bold ${ptn.successRate > 0.6 ? 'text-green-500' : ptn.successRate > 0.5 ? 'text-yellow-500' : 'text-gray-500'}`}>
                          {(ptn.successRate * 100).toFixed(1)}%
                        </span>
                      </div>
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