import { Navigate } from "react-router-dom";
import { useAuth } from "@/app/providers/auth-provider";

const ROLE_HOME: Record<string, string> = {
  driver: "/driver",
  mechanic: "/mechanic",
  dispatcher: "/dispatch",
  supervisor: "/supervisor",
  company_admin: "/admin/company",
  super_admin: "/platform",
};

/** Sends an authenticated user to the correct dashboard for their role. */
function RoleRedirect() {
  const { role, status } = useAuth();

  if (status === "unauthenticated") return <Navigate to="/login" replace />;
  if (!role) return <Navigate to="/login" replace />;

  return <Navigate to={ROLE_HOME[role] ?? "/login"} replace />;
}

export { RoleRedirect };
