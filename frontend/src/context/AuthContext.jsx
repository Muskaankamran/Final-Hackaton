import { useCallback, useEffect, useMemo, useState } from "react";
import { AuthContext } from "./authContext.js";
import { authApi } from "../services/authApi.js";

const STORAGE_KEY = "hackathon-auth-session";

function readStoredSession() {
  for (const storage of [window.localStorage, window.sessionStorage]) {
    try {
      const saved = storage.getItem(STORAGE_KEY);
      if (saved) return { ...JSON.parse(saved), storage };
    } catch {
      storage.removeItem(STORAGE_KEY);
    }
  }
  return null;
}

function clearStoredSession() {
  window.localStorage.removeItem(STORAGE_KEY);
  window.sessionStorage.removeItem(STORAGE_KEY);
}

function saveStoredSession(token, user, rememberMe) {
  clearStoredSession();
  const storage = rememberMe ? window.localStorage : window.sessionStorage;
  storage.setItem(STORAGE_KEY, JSON.stringify({ token, user }));
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState({ user: null, token: null, status: "loading", error: "" });

  const refreshSession = useCallback(async () => {
    const saved = readStoredSession();
    if (!saved) {
      setSession({ user: null, token: null, status: "ready", error: "" });
      return;
    }
    const token = saved?.token || null;
    setSession((current) => ({ ...current, token, status: "loading", error: "" }));
    try {
      const result = await authApi.me(token);
      saveStoredSession(token, result.user, saved?.storage === window.localStorage);
      setSession({ user: result.user, token, status: "ready", error: "" });
    } catch (error) {
      if (error.status === 401) {
        clearStoredSession();
        setSession({ user: null, token: null, status: "ready", error: "" });
      } else {
        setSession({ user: null, token, status: "error", error: error.message });
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(async () => {
      const saved = readStoredSession();
      if (!saved) {
        if (active) setSession({ user: null, token: null, status: "ready", error: "" });
        return;
      }
      const token = saved?.token || null;
      try {
        const result = await authApi.me(token);
        if (active) {
          saveStoredSession(token, result.user, saved?.storage === window.localStorage);
          setSession({ user: result.user, token, status: "ready", error: "" });
        }
      } catch (error) {
        if (!active) return;
        if (error.status === 401) {
          clearStoredSession();
          setSession({ user: null, token: null, status: "ready", error: "" });
        } else {
          setSession({ user: null, token, status: "error", error: error.message });
        }
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const completeSignIn = useCallback((result, rememberMe = false) => {
    saveStoredSession(result.token, result.user, rememberMe);
    setSession({ user: result.user, token: result.token, status: "ready", error: "" });
  }, []);

  const completeCookieSignIn = useCallback((user) => {
    saveStoredSession(null, user, true);
    setSession({ user, token: null, status: "ready", error: "" });
  }, []);

  const login = useCallback(async (email, password, rememberMe) => {
    const result = await authApi.login(email, password);
    completeSignIn(result, rememberMe);
    return result.user;
  }, [completeSignIn]);

  const register = useCallback(async (fullName, email, password, role) => {
    const result = await authApi.register(fullName, email, password, role);
    completeSignIn(result);
    return result.user;
  }, [completeSignIn]);

  const logout = useCallback(async () => {
    const token = session.token;
    try {
      await authApi.logout(token);
    } finally {
      clearStoredSession();
      setSession({ user: null, token: null, status: "ready", error: "" });
    }
  }, [session.token]);

  const value = useMemo(() => ({
    ...session,
    login,
    register,
    completeCookieSignIn,
    logout,
    refreshSession
  }), [session, login, register, completeCookieSignIn, logout, refreshSession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
