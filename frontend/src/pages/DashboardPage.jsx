import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";

const roleDetails = {
  admin: { label: "Administrator", description: "Your workspace is ready for its next big move.", initials: "AD" },
  manager: { label: "Manager", description: "Bring people, priorities, and progress into focus.", initials: "MG" },
  employee: { label: "Employee", description: "Your next great piece of work starts here.", initials: "EM" },
  customer: { label: "Customer", description: "Everything you need, thoughtfully brought together.", initials: "CU" }
};

export default function DashboardPage({ role }) {
  const { user, logout } = useAuth();
  const [logoutError, setLogoutError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const details = roleDetails[role] || roleDetails.customer;
  const displayName = user?.fullName || user?.username || "there";

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError("");
    try {
      await logout();
    } catch (error) {
      setLogoutError(error.message);
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <main className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <Link className="brand dashboard-brand" to="/dashboard">
          <span className="brand-mark"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2.5 19.2 12.8 29.5 16l-10.3 3.2L16 29.5l-3.2-10.3L2.5 16l10.3-3.2L16 2.5Z" /></svg></span>
          <span>forma<span className="brand-period">.</span></span>
        </Link>
        <div className="workspace-label">WORKSPACE</div>
        <div className="sidebar-item sidebar-item-active"><span className="sidebar-icon">▦</span> Overview</div>
        <div className="sidebar-bottom">
          <div className="user-mini"><span className="user-avatar">{displayName.slice(0, 1).toUpperCase()}</span><span><strong>{displayName}</strong><small>{details.label}</small></span></div>
          <button className="logout-button" onClick={handleLogout} disabled={loggingOut}>
            <span aria-hidden="true">↗</span> {loggingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </aside>
      <section className="dashboard-main">
        <header className="dashboard-topbar"><span>Workspace / Overview</span><span className="topbar-status"><i /> All systems ready</span></header>
        <div className="dashboard-content">
          {logoutError && <div className="form-alert" role="alert">{logoutError}</div>}
          <span className="eyebrow">YOUR WORKSPACE</span>
          <h1>Good to have you here, {displayName.split(" ")[0]}.</h1>
          <p className="dashboard-lead">{details.description}</p>
          <div className="dashboard-grid">
            <article className="welcome-card">
              <div className="welcome-orbit orbit-one" /><div className="welcome-orbit orbit-two" />
              <span className="welcome-icon">{details.initials}</span>
              <div className="welcome-copy">
                <span className="eyebrow">A SPACE TO DO YOUR BEST WORK</span>
                <h2>Welcome to your workspace.</h2>
                <p>Your {details.label.toLowerCase()} account is set up and ready. This is a starting point for the dashboard your hackathon project needs.</p>
              </div>
            </article>
            <article className="role-card">
              <span className="card-overline">YOUR ACCESS</span>
              <span className="role-pill"><i /> {details.label}</span>
              <h3>Signed in as</h3>
              <p>{user?.email}</p>
              <div className="card-divider" />
              <span className="card-overline">ACCOUNT HOLDER</span>
              <strong className="account-name">{displayName}</strong>
            </article>
          </div>
        </div>
        <footer className="dashboard-footer">A little more focus. A lot more possibility.</footer>
      </section>
    </main>
  );
}
