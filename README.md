# 📚 BookHaven Website

A modern full-stack online bookstore and admin platform built with **HTML, CSS, JavaScript**, **Django REST Framework**, **JWT & Clerk authentication**, and **Razorpay checkout**.

## 🌐 Live Demo

- **Vercel:** https://book-haven-website-tau.vercel.app
- **GitHub Pages:** https://chetanj2929.github.io/BookHaven-Website/frontend/index.html

## ✨ Features

### Storefront
- 📖 Browse catalog, trending picks, promotional offers, and digital eBooks
- 🔍 Search, category filters, quick view, and physical vs. eBook format toggle
- 🛒 Persistent shopping cart with live server sync and guest-to-user cart merge
- ❤️ Wishlist management (add/remove and sync across sessions)
- 🎟️ Promo / coupon codes and Razorpay checkout (with built-in payment modal fallback)
- 📦 Order history, tracking, and cancellation
- ⭐ Customer ratings and reviews (with moderation)
- 📱 Responsive editorial UI with toast notifications and accessible modals

### Authentication & Backend
- 👤 User registration, login, logout, and profile management
- 🔐 Dual auth support: **SimpleJWT** (`Bearer` tokens with automatic refresh) and **Clerk** session sync
- ⚡ Decoupled REST API with single-source-of-truth live book fetching (`cache: 'no-store'`)
- 🛠️ Role-gated **Admin Dashboard** (`admin.html` / `admin-login.html`) for managing books, stock, orders, reviews, and user accounts
- 🗄️ Flexible database config via `dj-database-url` (SQLite locally, PostgreSQL on Render, MySQL supported via PyMySQL)

## 🧰 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | HTML5, CSS3, Vanilla JavaScript, Lucide Icons |
| **Backend** | Python, Django, Django REST Framework, WhiteNoise, Gunicorn |
| **Auth** | SimpleJWT, Clerk |
| **Payments** | Razorpay Standard Checkout |
| **Database** | SQLite (dev) / PostgreSQL (Render) / MySQL (`PyMySQL`) |
| **Deployment** | Render (`render.yaml`, `Procfile`), Vercel, GitHub Pages |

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
│   ├── bookhaven-admin.html     # Legacy admin console view
│   └── assets/                  # Images and media assets
├── backend/
│   ├── manage.py
│   ├── requirements.txt
│   ├── .env.example
│   ├── bookhaven/               # Django settings, root URLs, health & admin API
│   ├── books/                   # Catalog, trending, offers, seed command
│   ├── orders/                  # Cart, checkout, orders, wishlist
│   ├── reviews/                 # Ratings & moderated reviews
│   ├── users/                   # Registration, login, JWT & Clerk auth
│   ├── test_api_endpoints.py    # Local API endpoint smoke test
│   └── ADMIN_BACKEND_GUIDE.md   # Admin API reference notes
├── API.md                       # Public REST API documentation
├── DEPLOYMENT.md                # Render deployment guide
├── FRONTEND_INTEGRATION.md      # Frontend integration guide
├── render.yaml                  # Render Blueprint configuration
├── Procfile                     # Gunicorn process definition
├── start.ps1                    # PowerShell launcher (Windows)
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
python manage.py seed_books
python manage.py createsuperuser   # For admin dashboard access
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

> **Windows tip:** You can also run `.\start.ps1` to launch both servers in one command. Note that `start.ps1` starts Django on port `8001`, while `frontend/api.js` and `frontend/admin-api.js` default to `http://127.0.0.1:8000/api` on localhost (override via `window.BOOKHAVEN_API_URL` if needed).

### 3. Smoke Test

```bash
python backend/test_api_endpoints.py
```

## 🔗 Key API Endpoints

| Area | Prefix | Purpose |
| :--- | :--- | :--- |
| Health | `/api/health/`, `/health/` | Uptime probe |
| Auth | `/api/auth/` | Register, login, logout, profile, JWT refresh, Clerk sync |
| Books | `/api/books/` | Catalog, trending, offers, detail |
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
