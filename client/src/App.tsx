import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import ScenarioSetupPage from "@/pages/scenario-setup";
import SimulationPage from "@/pages/simulation";
import FeedbackPage from "@/pages/feedback";
import EndScreenPage from "@/pages/end-screen";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={LoginPage} />
      <Route path="/register" component={RegisterPage} />
      <Route path="/setup" component={ScenarioSetupPage} />
      <Route path="/simulation/:sessionId" component={SimulationPage} />
      <Route path="/feedback/:sessionId" component={FeedbackPage} />
      <Route path="/complete/:sessionId" component={EndScreenPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
