import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { OnboardingGate } from "@/components/onboarding-gate";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Ask from "@/pages/ask";
import FaqList from "@/pages/faq-list";
import FaqDetail from "@/pages/faq-detail";
import History from "@/pages/history";
import Settings from "@/pages/settings";
import Privacy from "@/pages/privacy";
import Safety from "@/pages/safety";
import Terms from "@/pages/terms";
import LocalHelp from "@/pages/local-help";
import ShareView from "@/pages/share-view";
import AdminGuides from "@/pages/admin-guides";
import Welcome from "@/pages/welcome";
import Layout from "@/components/layout";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function AppRoutes() {
  return (
    <Switch>
      <Route path="/welcome" component={Welcome} />
      <Route>
        <Layout>
          <Switch>
            <Route path="/" component={Home} />
            <Route path="/ask" component={Ask} />
            <Route path="/ask/:id" component={Ask} />
            <Route path="/faq" component={FaqList} />
            <Route path="/faq/:id" component={FaqDetail} />
            <Route path="/history" component={History} />
            <Route path="/settings" component={Settings} />
            <Route path="/privacy" component={Privacy} />
            <Route path="/safety" component={Safety} />
            <Route path="/terms" component={Terms} />
            <Route path="/help/local" component={LocalHelp} />
            <Route path="/share/:token" component={ShareView} />
            <Route path="/admin/guides" component={AdminGuides} />
            <Route component={NotFound} />
          </Switch>
        </Layout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <OnboardingGate>
            <AppRoutes />
          </OnboardingGate>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
