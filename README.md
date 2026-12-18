# FitGear

Full-stack fitness gear store: React + Vite frontend, Django REST Framework API, JWT authentication, and SQLite for local development. Production uses PostgreSQL.

## Run locally

```powershell
cd backend
..\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`. Set `VITE_API_URL=http://localhost:8000` in `frontend/.env` for local development. Register an account and choose seller to access seller tools.

## Deploy with Vercel and Render

The repository includes a Render Blueprint at `render.yaml` and Vercel SPA routing at `frontend/vercel.json`.

1. Push this project to GitHub.
2. In Render, create a new Blueprint from the repository and apply `render.yaml`. It creates the Django API and a managed PostgreSQL database. The API runs migrations during deploy.
3. Once Render creates the API URL, set `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`, and `CSRF_TRUSTED_ORIGINS` on the `fitgear-api` service to the Vercel site origin, including `https://` and no trailing slash. For example, `https://fitgear.vercel.app`. Redeploy the API after setting them.
4. In Vercel, import the same GitHub repository and set **Root Directory** to `frontend`. Set the build command to `npm run build`, output directory to `dist`, and add `VITE_API_URL` with the Render API origin, for example `https://fitgear-api.onrender.com`. Deploy.
5. If Vercel assigns a different project URL, update the three Render origin variables to that exact URL and redeploy the API.

The login uses secure cross-site cookies in production. Browsers may block third-party cookies between the default `vercel.app` and `onrender.com` domains. For reliable sign-in, configure custom domains for the frontend and API under the same parent domain (for example `shop.example.com` and `api.example.com`), then use the frontend origin for the three Render origin variables and the API origin for `VITE_API_URL`.

The Render Blueprint generates `SECRET_KEY` and stores application data in PostgreSQL. The database is on Render's free plan and expires after 30 days; upgrade it before then to keep the data. The free Render web service may sleep when idle. Password-reset emails use Django's console backend until an SMTP provider is configured with `EMAIL_BACKEND`, `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `EMAIL_USE_TLS`, and `DEFAULT_FROM_EMAIL` in Render.

Do not run `python manage.py seed_demo` in production: it creates development demo accounts. Create a production administrator with `python manage.py createsuperuser` from the Render shell. The demo catalogue can be seeded locally for development.
