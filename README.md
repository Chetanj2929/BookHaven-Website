# 📚 BookHaven Website

A modern full-stack online bookstore and admin platform built with **HTML, CSS, JavaScript**, **Django REST Framework**, **JWT & Clerk authentication**, and **Razorpay checkout**.

## 🌐 Live Demo

- **Storefront (GitHub Pages):** https://chetanj2929.github.io/BookHaven-Website/frontend/index.html
- **Admin Console (GitHub Pages):** https://chetanj2929.github.io/BookHaven-Website/frontend/admin-login.html
- **Backend API (Render):** https://bookhaven-api-4qge.onrender.com/api/health/

> **Note:** The Render backend runs on the free tier, so the first request after idle sleep may take ~20–30 seconds to wake up. (An optional `vercel.json` config is included in case you choose to deploy on Vercel later.)

## ✨ Features

### Storefront
- 📖 Browse catalog, trending picks, promotional offers, and digital eBooks
- 🔍 Search, category filters, quick view, and physical vs. eBook format toggle
- 🛒 Persistent shopping cart with live server sync, stock/eBook caps (`1–99`), and guest-to-user cart merge
- ❤️ Wishlist management (including clean removal of titles later hidden by an admin)
- 🎟️ Server-validated promo / coupon codes (`CLASSIC30`, `SELFHELP150`, `EBOOK25`, `NEWREADER40`, `WEEKEND200`) and Razorpay Test Mode checkout (with built-in simulated payment modal preview)
- 📦 Order history, tracking, cancellation (with atomic physical restock), and refund status tracking
- ⭐ Customer ratings and reviews (with moderation and accurate non-duplicated review counts)
- 📱 Responsive editorial UI (desktop, tablet, and `360px` mobile) with toast notifications and accessible focus-managed modals

### Authentication & Backend
- 👤 User registration, login, logout, and profile management
- 🔐 Dual auth support: **SimpleJWT** (`Bearer` tokens with rotation & automatic refresh) and **Clerk** session sync
- 🛡️ Public auth and catalog endpoints ignore stale `Bearer` headers, with strict input validation and PostgreSQL-safe integer bounds
- ⚡ Decoupled REST API with single-source-of-truth live book fetching (`cache: 'no-store'`) and `:8000`↔`:8001` local port fallback
- 🛠️ Role-gated **Admin Dashboard** (`admin.html` / `admin-login.html`) with pagination, filters, confirmation modals, and atomic order status transitions (`orders/services.py`)
- 🗄️ Flexible database config via `dj-database-url` (SQLite locally, PostgreSQL on Render with auto-seeding via `seed_books --if-empty`, MySQL supported via PyMySQL)

## 🧰 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | HTML5, CSS3, Vanilla JavaScript, Lucide Icons |
| **Backend** | Python, Django, Django REST Framework, WhiteNoise, Gunicorn |
| **Auth** | SimpleJWT, Clerk |
| **Payments** | Razorpay Standard Checkout |
| **Database** | SQLite (dev) / PostgreSQL (Render) / MySQL (`PyMySQL`) |
| **Deployment** | Render (`render.yaml`, `Procfile`), GitHub Pages (optional `vercel.json`) |

## 🏗️ Project Structure

```text
BookHaven-Website/
├── .github/workflows/
│   └── static.yml               # GitHub Pages deployment workflow
├── frontend/
│   ├── index.html               # Customer storefront
│   ├── styles.css               # Storefront styling
│   ├── script.js                # Storefront UI interactions
│   ├── api.js                   # Storefront REST API & Clerk integration
│   ├── admin-login.html         # Admin console sign-in
│   ├── admin.html               # Admin dashboard (live API)
│   ├── admin-api.js             # Admin REST API client
│   ├── bookhaven-admin.html     # Redirect shim to admin.html
│   └── assets/                  # Images and media assets
├── backend/
│   ├── manage.py
│   ├── requirements.txt
│   ├── .env.example
│   ├── bookhaven/               # Django settings, root URLs, pagination, exceptions, health & admin API
│   ├── books/                   # Catalog, trending, ebooks, offers, idempotent seed_books command
│   ├── orders/                  # Cart, checkout, orders, wishlist, atomic status service (services.py)
│   ├── reviews/                 # Ratings & moderated reviews
│   ├── users/                   # Registration, login, JWT refresh & Clerk auth
│   ├── test_api_endpoints.py    # Local API endpoint smoke test
│   └── ADMIN_BACKEND_GUIDE.md   # Admin API reference notes
├── API.md                       # Public REST API documentation
├── DEPLOYMENT.md                # Render deployment guide
├── FRONTEND_INTEGRATION.md      # Frontend integration guide
├── render.yaml                  # Render Blueprint (auto-migrate + seed_books --if-empty)
├── vercel.json                  # Optional Vercel static config (outputDirectory: frontend)
├── Procfile                     # Gunicorn process definition
├── start.ps1                    # ASCII-safe PowerShell launcher (no-store :8080 + Django :8000)
├── LICENSE
└── README.md
```

## 🚀 Local Setup

### 1. Backend (Django API — port `8000`)

```bash
cd backend
python -m venv venv

# Windows (PowerShell)
.\venv\Scripts\Activate.ps1
# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
```

Create `backend/.env` from `backend/.env.example` (optional for local SQLite dev), then run migrations and seed sample books:

```bash
python manage.py migrate
python manage.py seed_books --if-empty   # Safe idempotent seed + resets PostgreSQL PK sequences
python manage.py createsuperuser         # For admin dashboard access
python manage.py runserver 8000
```

- API base: `http://127.0.0.1:8000/api/`
- Health check: `http://127.0.0.1:8000/api/health/`
- Django admin: `http://127.0.0.1:8000/admin/`

### 2. Frontend (static server — port `8080`)

In a second terminal from the repository root:

```bash
python -m http.server 8080 --directory frontend
```

Open:
- Storefront: `http://127.0.0.1:8080/index.html`
- Admin Console: `http://127.0.0.1:8080/admin-login.html`

> **Windows tip:** You can also run `.\start.ps1` to launch both servers in one command — a `Cache-Control: no-store` static server on port `8080` and Django on port `8000` (pure ASCII for Windows PowerShell 5.1 compatibility). `frontend/api.js` and `frontend/admin-api.js` default to `http://127.0.0.1:8000/api` on localhost with automatic `:8000`↔`:8001` fallback (override via `window.BOOKHAVEN_API_URL` if needed).

### 3. Checks & Smoke Test

```bash
python backend/manage.py check
python backend/manage.py makemigrations --check --dry-run
python backend/test_api_endpoints.py
```

## 🔗 Key API Endpoints

| Area | Prefix | Purpose |
| :--- | :--- | :--- |
| Health | `/api/health/`, `/health/` | Uptime probe |
| Auth | `/api/auth/` | Register, login, logout, profile, JWT refresh, Clerk sync |
| Books | `/api/books/` | Catalog, trending, eBooks, offers, detail |
| Orders | `/api/orders/` | Cart, checkout, order history, wishlist |
| Reviews | `/api/reviews/` | Book reviews & ratings |
| Admin | `/api/admin/` | Staff-only CRUD for books, orders, reviews, and users |

## 📖 Documentation

- [API.md](API.md) — Public REST API reference
- [FRONTEND_INTEGRATION.md](FRONTEND_INTEGRATION.md) — Connecting a frontend to the API
- [DEPLOYMENT.md](DEPLOYMENT.md) — Deploying the backend on Render (`render.yaml`)
- [backend/ADMIN_BACKEND_GUIDE.md](backend/ADMIN_BACKEND_GUIDE.md) — Admin backend guide

## 📄 License

This project is licensed under the MIT License — see [LICENSE](LICENSE) for details.
