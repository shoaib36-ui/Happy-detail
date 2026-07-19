import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Activity, History, ListTree, Settings2, BarChart2 } from "lucide-react";

export function Shell({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Predict", icon: Activity },
    { href: "/history", label: "History", icon: History },
    { href: "/patterns", label: "Patterns", icon: ListTree },
    { href: "/backtest", label: "Backtest", icon: Settings2 },
    { href: "/stats", label: "Stats", icon: BarChart2 },
  ];

  return (
    <div className="min-h-screen w-full bg-[#0b0b2e] text-white flex flex-col">
      {/* Top Header */}
      <header className="w-full bg-[#0b0b2e] border-b border-[#1e1e50] px-4 py-4 flex flex-col items-center gap-2 sticky top-0 z-50 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#f5c518] flex items-center justify-center shadow-[0_0_12px_rgba(245,197,24,0.5)]">
            <span className="text-sm font-black text-[#0b0b2e]">PK</span>
          </div>
          <h1 className="text-xl font-black italic text-[#f5c518] tracking-widest drop-shadow-[0_0_8px_rgba(245,197,24,0.5)]">
            PAK 555 HACK
          </h1>
        </div>
        <span className="px-3 py-0.5 rounded-full bg-[#0d9488] text-white text-[10px] font-bold tracking-widest uppercase">
          Dragon vs Tiger Predictor
        </span>
      </header>

      {/* Nav Tabs */}
      <nav className="w-full bg-[#0f0f38] border-b border-[#1e1e50] flex overflow-x-auto hide-scrollbar">
        {navItems.map((item) => {
          const isActive = location === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 px-5 py-3 text-[10px] font-bold tracking-widest uppercase whitespace-nowrap flex-1 transition-all border-b-2 ${
                isActive
                  ? "border-[#f5c518] text-[#f5c518] bg-[#f5c518]/5"
                  : "border-transparent text-gray-500 hover:text-gray-300"
              }`}
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Page Content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>

      {/* Footer */}
      <footer className="text-center py-4 border-t border-[#1e1e50]">
        <p className="text-gray-600 text-xs">© 2024 PAK 555 HACK. All rights reserved.</p>
        <p className="text-gray-700 text-[10px] mt-0.5">For entertainment purposes only.</p>
      </footer>

      <style>{`
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}
