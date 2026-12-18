import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { SubscriptionProvider } from "@/contexts/SubscriptionContext";
import Index from "./pages/Index";
import Home from "./pages/Home";
import DeckSelection from "./pages/DeckSelection";
import Gameplay from "./pages/Gameplay";
import Favorites from "./pages/Favorites";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";
import Auth from "./pages/Auth";
import Pricing from "./pages/Pricing";
import ManageSubscription from "./pages/ManageSubscription";
import Onboarding from "./pages/Onboarding";
import Support from "./pages/Support";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService";
import Friends from "./pages/Friends";
import ResetPassword from "./pages/ResetPassword";
import AppLayout from "./components/app/AppLayout";
import Us from "./pages/Us";
import Dates from "./pages/Dates";
import DailyCard from "./pages/DailyCard";
import DesireMatch from "./pages/DesireMatch";
import TruthOrDare from "./pages/TruthOrDare";
import CoupleReport from "./pages/CoupleReport";
import { PaywallProvider } from "./contexts/PaywallContext";
import { useGlobalHaptics } from "./hooks/useGlobalHaptics";

const GlobalHaptics = () => {
  useGlobalHaptics();
  return null;
};

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <SubscriptionProvider>
        <Toaster />
        <Sonner />
        <GlobalHaptics />
        <BrowserRouter>
          <PaywallProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/onboarding" element={<Onboarding />} />
            {/* Tabbed screens share the background and bottom nav */}
            <Route element={<AppLayout />}>
              <Route path="/home" element={<Home />} />
              <Route path="/decks" element={<DeckSelection />} />
              <Route path="/us" element={<Us />} />
              <Route path="/dates" element={<Dates />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
            <Route path="/daily" element={<DailyCard />} />
            <Route path="/desire" element={<DesireMatch />} />
            <Route path="/truth-or-dare" element={<TruthOrDare />} />
            <Route path="/report" element={<CoupleReport />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/subscription" element={<ManageSubscription />} />
            <Route path="/play" element={<Gameplay />} />
            <Route path="/favorites" element={<Favorites />} />
            <Route path="/friends" element={<Friends />} />
            <Route path="/support" element={<Support />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<TermsOfService />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
          </PaywallProvider>
        </BrowserRouter>
      </SubscriptionProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
