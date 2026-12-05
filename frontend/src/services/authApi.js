const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const apiOrigin = (configuredApiUrl || (import.meta.env.DEV ? "http://localhost:3000" : "")).replace(/\/+$/, "");
const authBaseUrl = apiOrigin
  ? `${apiOrigin.endsWith("/api") ? apiOrigin : `${apiOrigin}/api`}/auth`
  : "";

async function request(path, { method = "GET", body, token } = {}) {
  if (!authBaseUrl) {
    throw new Error("VITE_API_URL is missing. Set it to your deployed backend URL in the frontend environment.");
  }

  let response;
  try {
    response = await fetch(`${authBaseUrl}${path}`, {
      method,
      credentials: "include",
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
  } catch {
    throw new Error(`Could not reach the authentication server at ${apiOrigin}. Check the backend URL and deployment status.`);
  }

  let result = {};
  try {
    result = await response.json();
  } catch {
    // Non-JSON gateway errors are reported below with their HTTP status.
  }
  if (!response.ok) {
    const message = result.message || `The authentication server returned an error (${response.status}).`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return result;
}

export const authApi = {
  googleLoginUrl: () => {
    if (!authBaseUrl) {
      throw new Error("VITE_API_URL is missing. Set it to your deployed backend URL in the frontend environment.");
    }
    return `${authBaseUrl}/google`;
  },
  login: (email, password) => request("/login", { method: "POST", body: { email, password } }),
  register: (fullName, email, password, role) => request("/register", {
    method: "POST",
    body: { fullName, email, password, role }
  }),
  me: (token) => request("/me", { token }),
  logout: (token) => request("/logout", { method: "POST", token }),
  forgotPassword: (email) => request("/forgot-password", { method: "POST", body: { email } }),
  resetPassword: (email, token, password) => request("/reset-password", {
    method: "POST",
    body: { email, token, password }
  })
};
