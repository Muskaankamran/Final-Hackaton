import { useState } from "react";
import { authApi } from "../services/authApi.js";

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.9Z" />
      <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.1A20 20 0 0 0 24 44Z" />
      <path fill="#FBBC05" d="M12.6 27.8a12 12 0 0 1 0-7.6v-5.1H5.8a20 20 0 0 0 0 17.8l6.8-5.1Z" />
      <path fill="#EA4335" d="M24 11.8c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 5.9 29.5 4 24 4A20 20 0 0 0 5.8 15.1l6.8 5.1c1.6-4.8 6.1-8.4 11.4-8.4Z" />
    </svg>
  );
}

export default function GoogleSignInButton() {
  const [error, setError] = useState("");

  function startGoogleSignIn() {
    setError("");
    try {
      window.location.assign(authApi.googleLoginUrl());
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <>
      <button className="google-signin-button" type="button" onClick={startGoogleSignIn}>
        <GoogleLogo />
        <span>Continue with Google</span>
      </button>
      {error && <div className="form-alert google-button-error" role="alert">{error}</div>}
    </>
  );
}
