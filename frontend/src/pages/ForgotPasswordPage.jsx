import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PasswordInput from "../components/PasswordInput.jsx";
import { authApi } from "../services/authApi.js";

export default function ForgotPasswordPage({ resetMode = false }) {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isReset = resetMode && Boolean(token);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (isReset && password !== confirmPassword) {
      setError("Your passwords don’t match. Please try again.");
      return;
    }
    setLoading(true);
    try {
      const result = isReset
        ? await authApi.resetPassword(email.trim(), token, password)
        : await authApi.forgotPassword(email.trim());
      setMessage(result.message);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="form-page">
      <Link className="back-link" to="/login"><span aria-hidden="true">←</span> Back to sign in</Link>
      <span className="eyebrow">{isReset ? "A FRESH START" : "ACCOUNT RECOVERY"}</span>
      <h2>{isReset ? "Choose a new password" : "Forgot your password?"}</h2>
      <p className="form-intro">
        {isReset
          ? "Choose a new password for your Forma account."
          : "It happens. Share your email and we’ll send you a secure reset link."}
      </p>
      <form className="auth-form" onSubmit={handleSubmit}>
        {error && <div className="form-alert" role="alert">{error}</div>}
        {message && <div className="form-success" role="status">{message}</div>}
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
            readOnly={isReset}
          />
        </label>
        {isReset && (
          <>
            <PasswordInput id="password" label="New password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" />
            <PasswordInput id="confirmPassword" label="Confirm new password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" />
          </>
        )}
        <button className="button button-primary submit-button" type="submit" disabled={loading}>
          {loading ? <><span className="spinner" /> {isReset ? "Updating password…" : "Sending link…"}</> : <>{isReset ? "Update password" : "Send reset link"} <span aria-hidden="true">→</span></>}
        </button>
      </form>
      {message && isReset && <p className="switch-auth"><Link to="/login">Return to sign in</Link></p>}
    </div>
  );
}
