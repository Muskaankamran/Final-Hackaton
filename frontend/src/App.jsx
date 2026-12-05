import "./App.css";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useNavigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import { useAuth } from "./hooks/useAuth.js";
import AuthLayout from "./components/AuthLayout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import ForgotPasswordPage from "./pages/ForgotPasswordPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import OAuthCallbackPage from "./pages/OAuthCallbackPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";

function PublicOnly() {
  const { status, user } = useAuth();
  if (status === "loading") return <div className="screen-loader">Loading your workspace…</div>;
  if (user) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}

function DashboardRedirect() {
  const { user } = useAuth();
  const role = user?.role === "user" ? "customer" : user?.role;
  return <Navigate to={`/dashboard/${role || "customer"}`} replace />;
}

function RoleDashboard({ role }) {
  const { user } = useAuth();
  const actualRole = user?.role === "user" ? "customer" : user?.role;
  if (actualRole !== role) {
    return <Navigate to={`/dashboard/${actualRole || "customer"}`} replace />;
  }
  return <DashboardPage role={role} />;
}

function NotFound() {
  const navigate = useNavigate();
  return (
    <main className="not-found">
      <span className="eyebrow">404 · Page not found</span>
      <h1>This page is off the map.</h1>
      <p>The page may have moved, or the link may be incorrect.</p>
      <button className="button button-primary" onClick={() => navigate("/")}>Back to sign in</button>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/oauth/callback" element={<OAuthCallbackPage />} />
          <Route element={<PublicOnly />}>
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<AuthLayout><LoginPage /></AuthLayout>} />
            <Route path="/register" element={<AuthLayout><RegisterPage /></AuthLayout>} />
            <Route path="/forgot-password" element={<AuthLayout><ForgotPasswordPage /></AuthLayout>} />
            <Route path="/reset-password" element={<AuthLayout><ForgotPasswordPage resetMode /></AuthLayout>} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<DashboardRedirect />} />
            <Route path="/dashboard/admin" element={<RoleDashboard role="admin" />} />
            <Route path="/dashboard/manager" element={<RoleDashboard role="manager" />} />
            <Route path="/dashboard/employee" element={<RoleDashboard role="employee" />} />
            <Route path="/dashboard/customer" element={<RoleDashboard role="customer" />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
