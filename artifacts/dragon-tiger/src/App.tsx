import { Shell } from "@/components/layout/Shell";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { PasswordGate } from '@/components/PasswordGate';

import PredictorPage from "@/pages/predictor";
import HistoryPage from "@/pages/history";
import PatternsPage from "@/pages/patterns";
import BacktestPage from "@/pages/backtest";
import StatsPage from "@/pages/stats";

const queryClient = new QueryClient();

function Router() {
  return (
    <Shell>
      <Switch>
        <Route path="/" component={PredictorPage} />
        <Route path="/history" component={HistoryPage} />
        <Route path="/patterns" component={PatternsPage} />
        <Route path="/backtest" component={BacktestPage} />
        <Route path="/stats" component={StatsPage} />
        <Route component={NotFound} />
      </Switch>
    </Shell>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <PasswordGate>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <Router />
          </WouterRouter>
        </PasswordGate>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;