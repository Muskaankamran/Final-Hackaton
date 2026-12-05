import { Link } from "react-router-dom";

function SparkleIcon() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 2.5 19.2 12.8 29.5 16l-10.3 3.2L16 29.5l-3.2-10.3L2.5 16l10.3-3.2L16 2.5Z" />
    </svg>
  );
}

export default function AuthLayout({ children }) {
  return (
    <main className="auth-shell">
      <aside className="brand-panel">
        <div className="brand-panel-glow" />
        <Link className="brand" to="/login" aria-label="Forma home">
          <span className="brand-mark"><SparkleIcon /></span>
          <span>forma<span className="brand-period">.</span></span>
        </Link>
        <div className="brand-message">
          <span className="brand-kicker"><span className="status-dot" /> YOUR WORK, IN GOOD COMPANY</span>
          <h1>Make room<br />for <em>great work.</em></h1>
          <p>A calmer, clearer way to bring your team together and move the work that matters forward.</p>
          <div className="brand-note">
            <div className="avatar-stack" aria-hidden="true">
              <span>J</span><span>M</span><span>A</span><span>+</span>
            </div>
            <span>Made for teams that make things happen.</span>
          </div>
        </div>
        <div className="brand-footer">
          <span>© 2026 Forma Workspace</span>
          <span className="brand-footer-links"><Link to="/login">Privacy</Link><Link to="/login">Terms</Link></span>
        </div>
      </aside>
      <section className="auth-panel">
        <div className="mobile-brand">
          <Link className="brand" to="/login">
            <span className="brand-mark"><SparkleIcon /></span><span>forma<span className="brand-period">.</span></span>
          </Link>
        </div>
        <div className="auth-content">{children}</div>
        <p className="auth-security"><span aria-hidden="true">⌑</span> Secure sign-in · Your data stays yours</p>
      </section>
    </main>
  );
}
