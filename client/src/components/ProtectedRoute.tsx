import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";

const ProtectedRoute = ({
  children,
  roles,
}: {
  children: ReactNode;
  roles?: string[];
}) => {
  const token = localStorage.getItem("token");
  const user = localStorage.getItem("user");
  if (!token || !user) return <Navigate to="/admin-login" replace />;
  const role = (() => {
    try {
      const parsed = JSON.parse(user) as { role?: unknown };
      return typeof parsed.role === "string" ? parsed.role.toUpperCase() : "";
    } catch {
      return "";
    }
  })();
  if (!role) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    return <Navigate to="/admin-login" replace />;
  }
  if (roles && !roles.includes(role)) {
    return <Navigate to={role === "CITIZEN" ? "/my-incidents" : "/"} replace />;
  }
  return <>{children}</>;
};

export default ProtectedRoute;
