import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Snowfall } from "./components/Snowfall";
import { InstallPrompt } from "./components/InstallPrompt";
import { ThemeProvider } from "./lib/theme";
import { LandingPage } from "./pages/LandingPage";
import { JoinPage } from "./pages/JoinPage";
import { DashboardPage } from "./pages/DashboardPage";
import { AdminPage } from "./pages/AdminPage";

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <Snowfall />
        <InstallPrompt />

        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/join/:token" element={<JoinPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ThemeProvider>
    </BrowserRouter>
  );
}
