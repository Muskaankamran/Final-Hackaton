import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";

export default function ProtectedRoute() {
  const { user, status, error, refreshSession } = useAuth();
  const location = useLocation();

  if (status === "loading") return <div className="screen-loader">Verifying your session…</div>;
  if (status === "error") {
    return (
      <main className="session-error">
        <span className="eyebrow">Connection issue</span>
        <h1>We couldn’t verify your session.</h1>
        <p>{error}</p>
        <button className="button button-primary" onClick={refreshSession}>Try again</button>
      </main>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}
