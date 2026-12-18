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
2. In Render, create a new Blueprint from the repository and apply `render.yaml`. It creates the Django API and a PostgreSQL database. The API runs migrations and adds the sample catalogue at startup if the database is empty.
3. The Render Blueprint sets `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`, and `CSRF_TRUSTED_ORIGINS` to the Vercel production origin `https://frontend-teja-77e6.vercel.app`. If you change the Vercel domain, update these variables in Render. The API root returns a status response; product data is at `/api/products/`.
4. The Vercel configuration proxies `/api/*` to `https://fitgear-api-ib8v.onrender.com/api/*`, keeping browser requests on the frontend origin for cookie-based login. Update that destination if Render assigns a different API URL, then redeploy Vercel.

The Render Blueprint generates `SECRET_KEY` and stores application data in PostgreSQL. The free database expires after 30 days; upgrade it before then to keep the data. The free Render web service may sleep when idle. Password-reset emails use Django's console backend until an SMTP provider is configured with `EMAIL_BACKEND`, `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `EMAIL_USE_TLS`, and `DEFAULT_FROM_EMAIL` in Render.

Do not run `python manage.py seed_demo` in production: it creates development demo accounts. The startup command seeds only the sample catalogue and creates a seller with no usable password. Create a production administrator with `python manage.py createsuperuser` from a Render shell on a paid service.
