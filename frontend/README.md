# Forma authentication

This frontend uses the existing Express API at `/api/auth`; it does not simulate sign-in. In development, the API defaults to `http://localhost:3000`. To use another backend, set `VITE_API_URL` in `frontend/.env.local` (copy `frontend/.env.example`) to the backend origin, without `/api/auth`.

## Run locally

1. Configure the existing backend `.env` with `MONGODB_URI`, a strong `JWT_SECRET`, and `FRONTEND_ORIGIN=http://localhost:5173`.
2. From `backend`, run `npm start`.
3. From `frontend`, run `npm run dev`.

The backend API provides:

- `POST /api/auth/register` and `POST /api/auth/login`
- `POST /api/auth/logout` and `GET /api/auth/me`
- `POST /api/auth/forgot-password` and `POST /api/auth/reset-password`
- `GET /api/auth/google` and `GET /api/auth/google/callback`

The frontend stores the returned JWT in session storage by default, or local storage when “Remember me” is selected. Requests also send the token as a bearer credential. The backend sets an HTTP-only cookie for compatible clients. User responses never include password hashes.

## Google sign-in

Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_CALLBACK_URL` on the backend. The local callback is `http://localhost:3000/api/auth/google/callback`; `FRONTEND_URL` should be `http://localhost:5173`. Configure a distinct, strong `GOOGLE_OAUTH_SESSION_SECRET` in production (the existing JWT secret is used only as a local fallback). OAuth state is stored in the Mongo-backed session and validated by Passport. After callback, the existing JWT is issued as an HTTP-only cookie and the browser is redirected without a token in the URL; the frontend verifies it through `/api/auth/me`. New Google accounts are assigned `customer`; existing verified-email accounts keep their existing roles.

In Google Cloud Console, create an OAuth client ID for a **Web application**, add `http://localhost:5173` under authorized JavaScript origins, and add the exact callback URI above under authorized redirect URIs. For production, add the deployed frontend origin and HTTPS backend callback URI as well, then set the matching `GOOGLE_CALLBACK_URL`, `FRONTEND_URL`, and `FRONTEND_ORIGIN` in the backend deployment environment. If the OAuth consent screen is in testing mode, add the test Google accounts as test users. Keep the client secret only in backend environment variables; never use a `VITE_` variable for it.

## Password reset email

Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_SECURE`, and `MAIL_FROM` on the backend, plus `FRONTEND_ORIGIN` so reset links point back to this app. Without SMTP configuration, reset requests return an explicit service-configuration error; no reset is simulated.

## Demo roles

The supported roles are `admin`, `manager`, `employee`, and `customer`. Public registration cannot create an administrator; the admin account must be provisioned through a controlled process. To seed one account per role, set `DEMO_USERS_JSON` on the backend to a JSON array containing `role`, `fullName`, `email`, and a unique password of at least 12 characters for each role, then run `npm run seed:demo` from `backend`. Existing email addresses are skipped and never overwritten. Do not commit demo passwords or put them in frontend code.

## Vercel

Set the frontend project root to `frontend` and define `VITE_API_URL` as the deployed backend origin in Vercel’s project environment variables. The included `vercel.json` sends client-side routes back to the SPA entry point. On the backend, set `FRONTEND_ORIGIN` to the exact deployed frontend origin (comma-separated if multiple origins are needed) and set `NODE_ENV=production`. The backend production URL and email credentials must come from the deployment environment; they are not hardcoded here.
