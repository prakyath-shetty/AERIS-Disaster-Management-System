
import ProtectedRoute from "./components/ProtectedRoute";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import HomePage from "./pages/HomePage";
import SOSPage from "./pages/SOSPage";
import Dashboard from "./pages/Dashboard";
import AdminLogin from "./pages/AdminLogin";
import AuthoritiesPage from "./pages/AuthoritiesPages";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />

        <Route path="/sos" element={<SOSPage />} />

        <Route
  path="/dashboard"
  element={
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  }
/>
<Route
  path="/authorities"
  element={
    <ProtectedRoute>
      <AuthoritiesPage />
    </ProtectedRoute>
  }
/>
        <Route
        path="/admin/login"
        element={<AdminLogin />}
/>
      </Routes>
    </BrowserRouter>
  );
}

export default App;