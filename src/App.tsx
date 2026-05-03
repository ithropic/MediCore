import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

// BUG FIX: Removed the .tsx extensions from these imports!
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

import DashboardScreen from "./components/health/DashboardScreen";
import PlannerScreen from "./components/health/PlannerScreen";
import AddMedicationScreen from "./components/health/AddMedicationScreen";
import ProfileScreen from "./components/health/ProfileScreen";
import AssistantScreen from "./components/health/AssistantScreen";
import { MedicationProvider } from "./store/MedicationStore";
import { UserProvider } from "./store/UserStore";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <UserProvider>
      <MedicationProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />}>
                <Route index element={<DashboardScreen />} />
                <Route path="planner" element={<PlannerScreen />} />
                <Route path="add" element={<AddMedicationScreen />} />
                <Route path="assistant" element={<AssistantScreen />} />
                <Route path="profile" element={<ProfileScreen />} />
              </Route>
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </MedicationProvider>
    </UserProvider>
  </QueryClientProvider>
);

export default App;