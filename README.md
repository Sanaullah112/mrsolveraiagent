# MR SOLVER Student Communication Agent: Frontend (React + Vite + Tailwind)

Styled after the MR SOLVER logo: deep navy, bright orange and gold on white.
It talks to the Express backend through `/api`. No data is stored in the browser except the login token.

## Pages
Dashboard, Student Management (CRUD, search, filters, CSV/Excel import, export, bulk select), AI Message Generator,
Create Announcement (channel, audience, attachment, preview, draft, approve, schedule), Campaigns (WhatsApp / Email / SMS / scheduled),
Campaign detail (live recipient statuses, retry failed, cancel), Message History (filters), Settings (institute, integration status, password, users, audit log).

## Run in development
On Windows, npm uses PowerShell for project scripts so the app also runs when its folder path contains `&`.
```bash
cd backend  && npm install && cp .env.example .env && npm start     # API on :5000
cd frontend && npm install && npm run dev                            # UI on :5173 (proxies /api to :5000)
```
Open http://localhost:5173 and sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from the backend `.env`.
For dev, set `CORS_ORIGIN=http://localhost:5173` in the backend `.env`.

## Production (one server, one URL)
```bash
cd frontend && npm install && npm run build      # creates frontend/dist
cd ../backend && npm start                       # Express serves /api and the built frontend
```
The backend serves `../frontend/dist` automatically. Put Nginx with HTTPS in front (see the backend README).
If the API is on a different domain, set `VITE_API_URL` to its base URL before building (for example, your Render backend URL). Configure `CORS_ORIGIN` on the backend to include the deployed frontend's origin. Email provider credentials belong in the backend host's environment, not in Vercel's frontend environment.
