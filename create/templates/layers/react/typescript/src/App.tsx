import React, { useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import Scroll from "./components/common/Scroll";
import Loading from "./components/common/Loading";
import PwaInstallPrompt from "./components/common/PwaInstallPrompt";
import { useAuthStore } from "./store/useAuthStore";
import { useUiStore } from "./store/useUiStore";
import { useNotificationStore } from "./store/useNotificationStore";
import NotFound from "./components/common/NotFound";
import Unauthorized from "./components/common/Unauthorized";
import ProtectedRoute from "./components/layout/ProtectedRoute";
import SidebarLayout from "./components/layout/SidebarLayout";

const App = () => {
  const { getMe, isCheckingAuth } = useAuthStore();
  const theme = useUiStore((s) => s.theme);
  const syncPushStatus = useNotificationStore((s) => s.syncPushStatus);

  useEffect(() => {
    void getMe();
    void syncPushStatus();
  }, [getMe, syncPushStatus]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", theme);
    }
  }, [theme]);

  if (isCheckingAuth) {
    return (
      <div className="flex h-screen items-center justify-center bg-base-100">
        <Loading />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-base-100 text-base-content">
      <Toaster position="top-right" />
      <Scroll />
      <PwaInstallPrompt />
      <Routes>
        <Route path="/" element={<Home />} />

        {/* Auth Page Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/unauthorized" element={<Unauthorized />} />

        {/* Protected Routes wrapped in ProtectedRoute and SidebarLayout */}
        <Route
          element={
            <ProtectedRoute>
              <SidebarLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
        </Route>

        {/* Fallback Route */}
        <Route path="/*" element={<NotFound />} />
      </Routes>
    </div>
  );
};

export default App;
