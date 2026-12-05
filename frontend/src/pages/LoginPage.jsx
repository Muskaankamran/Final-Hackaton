import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import PasswordInput from "../components/PasswordInput.jsx";
import GoogleSignInButton from "../components/GoogleSignInButton.jsx";
import { useAuth } from "../hooks/useAuth.js";

const googleErrorMessages = {
  google_failed: "Google sign-in didn’t complete. Please try again or use your email and password.",
  google_unavailable: "Google sign-in isn’t configured on this server yet."
};

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const displayedError = error || googleErrorMessages[searchParams.get("error")] || "";

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email.trim(), password, rememberMe);
      navigate(location.state?.from?.pathname || "/dashboard", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="form-page">
      <span className="eyebrow">WELCOME BACK</span>
      <h2>Sign in to your space</h2>
      <p className="form-intro">Pick up where you left off. Your team is right here.</p>
      <GoogleSignInButton />
      <div className="auth-divider"><span>or continue with email</span></div>
      <form className="auth-form" onSubmit={handleSubmit}>
        {displayedError && <div className="form-alert" role="alert">{displayedError}</div>}
        <label className="field" htmlFor="email">
          <span className="field-label">Email address</span>
          <input
            id="email"
            name="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@company.com"
            autoComplete="email"
            maxLength={254}
            required
          />
        </label>
        <PasswordInput
          id="password"
          label="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
        />
        <div className="form-options">
          <label className="check-label">
            <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} />
            <span>Remember me</span>
          </label>
          <Link className="text-link" to="/forgot-password">Forgot password?</Link>
        </div>
        <button className="button button-primary submit-button" type="submit" disabled={loading}>
          {loading ? <><span className="spinner" /> Signing in…</> : <>Sign in <span aria-hidden="true">→</span></>}
        </button>
      </form>
      <p className="switch-auth">New to Forma? <Link to="/register">Create an account</Link></p>
    </div>
  );
}
