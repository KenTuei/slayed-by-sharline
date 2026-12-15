# Slayed By Sharline Frontend

Customer storefront and account portal, Admin dashboard and Operations portal. Built with React, TypeScript, Vite and Tailwind CSS.

## Local development

Prerequisites: Node.js/npm compatible with the Vite version in `package-lock.json`, and the backend running locally for API-backed features.

From `frontend/`:

```powershell
npm ci
npm run dev
```

Vite normally serves the app at `http://localhost:5173`. With `VITE_API_BASE_URL` unset or empty, requests under `/api` are proxied to `http://localhost:8080`; start the backend separately. Set `VITE_API_BASE_URL` only when the API is hosted at a different origin.

## Environment variables

Copy `.env.example` to `.env` for local overrides:

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | API base URL. Leave empty to use the local Vite proxy. |
| `VITE_GOOGLE_OAUTH_CLIENT_ID` | Google Identity Services Web client ID. It must match the backend `GOOGLE_OAUTH_CLIENT_ID`. This is a public client ID, not a client secret. |

Do not put private credentials in frontend variables. Vite exposes `VITE_*` values to browser code.

## Available checks

```powershell
npm run lint
npm test
npm run build
```

The build runs TypeScript project checks before creating the Vite production bundle. `npm run preview` serves a local production build for review.

## Deployment

The app uses client-side routes; `vercel.json` rewrites paths to `index.html`. Configure the production Vercel project with the required `VITE_API_BASE_URL` for the Render API and the matching `VITE_GOOGLE_OAUTH_CLIENT_ID` when Google Sign-In is enabled. Configure the API origin, CORS, cookies, database and provider credentials on the backend host as described in [backend/README.md](../backend/README.md). Do not store API secrets in Vercel frontend variables.
