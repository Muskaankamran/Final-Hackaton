import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import GoogleSignInButton from "../components/GoogleSignInButton.jsx";
import PasswordInput from "../components/PasswordInput.jsx";
import { useAuth } from "../hooks/useAuth.js";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: "", email: "", password: "", confirmPassword: "", role: "customer" });
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function update(field) {
    return (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (form.password !== form.confirmPassword) {
      setError("Your passwords don’t match. Please check them and try again.");
      return;
    }
    if (!acceptedTerms) {
      setError("Please agree to the terms to create your account.");
      return;
    }
    setLoading(true);
    try {
      await register(form.fullName.trim(), form.email.trim(), form.password, form.role);
      navigate("/dashboard", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="form-page register-page">
      <span className="eyebrow">YOUR NEXT CHAPTER</span>
      <h2>Create your account</h2>
      <p className="form-intro">A better rhythm for the work you do together.</p>
      <GoogleSignInButton />
      <div className="auth-divider"><span>or create an account with email</span></div>
      <form className="auth-form" onSubmit={handleSubmit}>
        {error && <div className="form-alert" role="alert">{error}</div>}
        <label className="field" htmlFor="fullName">
          <span className="field-label">Full name</span>
          <input id="fullName" name="fullName" value={form.fullName} onChange={update("fullName")} placeholder="Your name" autoComplete="name" minLength={2} maxLength={80} required />
        </label>
        <label className="field" htmlFor="email">
          <span className="field-label">Email address</span>
          <input id="email" name="email" type="email" value={form.email} onChange={update("email")} placeholder="you@company.com" autoComplete="email" maxLength={254} required />
        </label>
        <div className="field-row">
          <PasswordInput id="password" label="Password" value={form.password} onChange={update("password")} autoComplete="new-password" />
          <PasswordInput id="confirmPassword" label="Confirm password" value={form.confirmPassword} onChange={update("confirmPassword")} autoComplete="new-password" />
        </div>
        <label className="field" htmlFor="role">
          <span className="field-label">I’m joining as</span>
          <select id="role" name="role" value={form.role} onChange={update("role")}>
            <option value="customer">Customer</option>
            <option value="employee">Employee</option>
            <option value="manager">Manager</option>
          </select>
        </label>
        <label className="check-label terms-check">
          <input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} />
          <span>I agree to Forma’s Terms of Service and Privacy Policy.</span>
        </label>
        <button className="button button-primary submit-button" type="submit" disabled={loading}>
          {loading ? <><span className="spinner" /> Creating account…</> : <>Create account <span aria-hidden="true">→</span></>}
        </button>
      </form>
      <p className="switch-auth">Already have an account? <Link to="/login">Sign in</Link></p>
      <p className="admin-note">Administrator access is provisioned securely, not through public sign-up.</p>
    </div>
  );
}
