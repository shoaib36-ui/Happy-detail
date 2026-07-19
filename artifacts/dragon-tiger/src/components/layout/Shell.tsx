import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Activity, History, ListTree, Settings2, BarChart2 } from "lucide-react";

export function Shell({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Predictor", icon: Activity },
    { href: "/history", label: "History", icon: History },
    { href: "/patterns", label: "Patterns", icon: ListTree },
    { href: "/backtest", label: "Backtest", icon: Settings2 },
    { href: "/stats", label: "Stats", icon: BarChart2 },
  ];

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden text-foreground">
      {/* Sidebar */}
      <div className="w-64 border-r border-border bg-card flex flex-col hidden md:flex">
        <div className="p-6 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-gradient-to-br from-red-500 to-blue-500 flex items-center justify-center">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight font-mono uppercase">
              D<span className="text-red-500">/</span>T Engine
            </h1>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href} className={`flex items-center gap-3 px-4 py-3 rounded-md transition-all duration-200 font-mono text-sm ${isActive ? "bg-accent text-white border-l-2 border-red-500 box-glow-red/20" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"}`}>
                <item.icon className={`w-4 h-4 ${isActive ? "text-red-500" : ""}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border">
          <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
            <span>SYS_STATUS</span>
            <span className="text-green-500 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              ONLINE
            </span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        {/* Mobile Header */}
        <div className="md:hidden flex items-center justify-between p-4 border-b border-border bg-card">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-red-500" />
            <span className="font-bold font-mono">D/T ENGINE</span>
          </div>
        </div>

        <main className="flex-1 overflow-auto bg-background p-4 md:p-8">
          {children}
        </main>
      </div>
      
      {/* Mobile Nav */}
      <nav className="md:hidden border-t border-border bg-card p-2 flex justify-around">
        {navItems.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.href} href={item.href} className={`flex flex-col items-center gap-1 p-2 rounded-md ${isActive ? "text-red-500" : "text-muted-foreground"}`}>
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] font-mono">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
