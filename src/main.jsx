import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { GroupProvider, useGroup } from "./contexts/GroupContext";
import AuthPage from "./pages/AuthPage";
import OnboardingPage from "./pages/OnboardingPage";
import SetPasswordPage from "./pages/SetPasswordPage";
import { setActiveGroup } from "./utils/storage";

function AppRouter() {
  const { user, loading: authLoading, recoveryMode } = useAuth();
  const { group, loading: groupLoading } = useGroup();

  // Fijar el grupo activo ANTES de montar <App/>: sus efectos cargan datos filtrados por grupo
  // y corren antes que los efectos de este componente.
  if (group?.id) setActiveGroup(group.id);

  if (authLoading || groupLoading) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-orange-300 border-t-orange-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return <AuthPage />;
  if (recoveryMode) return <SetPasswordPage />;
  if (!group) return <OnboardingPage />;
  return <App key={group.id} />;
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthProvider>
      <GroupProvider>
        <AppRouter />
      </GroupProvider>
    </AuthProvider>
  </StrictMode>
);
