# FieldPulse Frontend (React + Vite)

Modern, responsive React application for Field Officers and Administrators, designed for independent deployment on **Vercel**.

## Tech Stack
- **React 18 + Vite**
- **Tailwind CSS** (responsive mobile-first layout)
- **React Router v6** (role-protected routes + `vercel.json` SPA rewrites)
- **Leaflet + React-Leaflet** (interactive OpenStreetMap maps for farmer surveys & officer GPS pins)
- **Recharts** (14-day survey trend & district distribution charts)
- **Axios** (REST API client with Bearer JWT auth)

## Local Development

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`. Ensure the FastAPI backend is running on `http://127.0.0.1:8000` (or update `VITE_API_BASE_URL` in `.env`).

### Scripts
- `npm run dev` — start local Vite dev server
- `npm run build` — build production bundle into `dist/`
- `npm run lint` — run ESLint checks

## Deploying to Vercel

1. **Push `frontend/` to its own GitHub repository**.
2. Open [Vercel](https://vercel.com), click **Add New -> Project**, and import your `field-survey-frontend` repository.
3. Configure build settings (auto-detected for Vite):
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add the Environment Variable in Vercel Project Settings:
   - `VITE_API_BASE_URL` = `https://<your-pa-username>.pythonanywhere.com` *(no trailing slash)*
5. Deploy! `vercel.json` handles SPA client-side routing (`/* -> /index.html`).
6. Ensure your PythonAnywhere backend's `CORS_ORIGINS` includes your Vercel URL (e.g., `https://fieldpulse.vercel.app`).
