import { useEffect, useState } from "react";
import { useAuth } from "../hooks/useAuth.js";
import { authApi } from "../services/authApi.js";

export default function OAuthCallbackPage() {
  const { completeCookieSignIn } = useAuth();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(async () => {
      try {
        const result = await authApi.me();
        if (active) {
          completeCookieSignIn(result.user);
          window.location.replace("/dashboard");
        }
      } catch (requestError) {
        if (!active) return;
        if (requestError.status === 401) {
          window.location.replace("/login?error=google_failed");
          return;
        }
        setError(requestError.message);
      }
    });
    return () => {
      active = false;
    };
  }, [attempt, completeCookieSignIn]);

  if (error) {
    return (
      <main className="session-error">
        <span className="eyebrow">GOOGLE SIGN-IN</span>
        <h1>We couldn’t complete sign-in.</h1>
        <p>{error}</p>
        <button className="button button-primary" onClick={() => { setError(""); setAttempt((value) => value + 1); }}>
          Try again
        </button>
      </main>
    );
  }

  return (
    <div className="screen-loader">Completing Google sign-in…</div>
  );
}
