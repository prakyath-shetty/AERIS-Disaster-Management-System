import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import { useLanguage } from "./context/useLanguage";

const HomePage = lazy(() => import("./pages/HomePage"));
const SOSPage = lazy(() => import("./pages/SOSPage"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const AdminLogin = lazy(() => import("./pages/AdminLogin"));
const AuthoritiesPage = lazy(() => import("./pages/AuthoritiesPages"));
const CitizenAuthPage = lazy(() => import("./pages/CitizenAuthPage"));
const MyIncidentsPage = lazy(() => import("./pages/MyIncidentsPage"));

function App() {
  const { t } = useLanguage();
  return (
    <BrowserRouter>
      <Suspense fallback={<main className="empty-state" role="status">{t("loading")}</main>}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/sos" element={<SOSPage />} />
          <Route path="/admin-login" element={<AdminLogin />} />
          <Route path="/citizen-auth" element={<CitizenAuthPage />} />
          <Route path="/dashboard" element={
            <ProtectedRoute roles={["AUTHORITY", "ADMIN"]}><Dashboard /></ProtectedRoute>
          } />
          <Route path="/authorities" element={
            <ProtectedRoute roles={["ADMIN"]}><AuthoritiesPage /></ProtectedRoute>
          } />
          <Route path="/my-incidents" element={
            <ProtectedRoute roles={["CITIZEN"]}><MyIncidentsPage /></ProtectedRoute>
          } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
