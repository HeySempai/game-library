import { StrictMode, useEffect } from "react";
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

  useEffect(() => {
    if (group?.id) setActiveGroup(group.id);
  }, [group]);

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
  return <App />;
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
