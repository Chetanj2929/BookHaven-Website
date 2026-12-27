/* =========================================================================
   BookHaven Admin — API layer
   ========================================================================= */

const BookHavenAdmin = (() => {
  const getApiBase = () => {
    if (window.BOOKHAVEN_API_BASE) return window.BOOKHAVEN_API_BASE.replace(/\/+$/, '');
    if (window.BOOKHAVEN_API_URL) return window.BOOKHAVEN_API_URL.replace(/\/+$/, '');
    if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
      return 'http://127.0.0.1:8000/api';
    }
    return 'https://bookhaven-api-4qge.onrender.com/api';
  };

  let API_BASE = getApiBase();

  const STORAGE = {
    access: 'bh_admin_access',
    refresh: 'bh_admin_refresh',
    user: 'bh_admin_user',
  };

  const tokens = {
    getAccess: () => localStorage.getItem(STORAGE.access),
    getRefresh: () => localStorage.getItem(STORAGE.refresh),
    getUser: () => {
      try { return JSON.parse(localStorage.getItem(STORAGE.user) || 'null'); }
      catch { return null; }
    },
    set: (access, refresh, user) => {
      if (access) localStorage.setItem(STORAGE.access, access);
      if (refresh) localStorage.setItem(STORAGE.refresh, refresh);
      if (user) localStorage.setItem(STORAGE.user, JSON.stringify(user));
    },
    clear: () => {
      localStorage.removeItem(STORAGE.access);
      localStorage.removeItem(STORAGE.refresh);
      localStorage.removeItem(STORAGE.user);
    },
  };

  class ApiError extends Error {
    constructor(message, code, status, details) {
      super(message);
      this.code = code;
      this.status = status;
      this.details = details;
    }
  }

  let refreshPromise = null;

  async function refreshAccessToken() {
    const refresh = tokens.getRefresh();
    if (!refresh) throw new ApiError('No refresh token', 'NO_REFRESH', 401);

    if (!refreshPromise) {
      refreshPromise = (async () => {
        const opts = {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh }),
        };
        let res;
        try {
          res = await fetch(`${API_BASE}/auth/token/refresh/`, opts);
        } catch (networkErr) {
          const altPort = API_BASE.includes(':8001') ? [':8001', ':8000'] : (API_BASE.includes(':8000') ? [':8000', ':8001'] : null);
          if (!altPort) throw networkErr;
          const altBase = API_BASE.replace(altPort[0], altPort[1]);
          res = await fetch(`${altBase}/auth/token/refresh/`, opts);
          API_BASE = altBase;
        }
        if (!res.ok) throw new ApiError('Session expired', 'AUTHENTICATION_REQUIRED', res.status);
        const data = await res.json().catch(() => ({}));
        if (!data || !data.access) throw new ApiError('Session expired', 'AUTHENTICATION_REQUIRED', res.status);
        tokens.set(data.access, data.refresh || null, null);
        return data.access;
      })()
        .finally(() => { refreshPromise = null; });
    }
    return refreshPromise;
  }

  async function apiFetch(path, options = {}, _retried = false) {
    const { skipAuth = false, ...fetchOptions } = options;
    const url = path.startsWith('http') ? path : `${API_BASE}${path}`;
    const headers = { 'Content-Type': 'application/json', ...(fetchOptions.headers || {}) };
    if (!skipAuth) {
      const access = tokens.getAccess();
      if (access) headers.Authorization = `Bearer ${access}`;
    }

    let res;
    try {
      res = await fetch(url, { ...fetchOptions, headers });
    } catch (networkErr) {
      const altPort = API_BASE.includes(':8001') ? [':8001', ':8000'] : (API_BASE.includes(':8000') ? [':8000', ':8001'] : null);
      if (altPort) {
        try {
          const altUrl = url.replace(altPort[0], altPort[1]);
          res = await fetch(altUrl, { ...fetchOptions, headers });
          API_BASE = API_BASE.replace(altPort[0], altPort[1]);
        } catch {
          throw new ApiError('Could not reach the server. Check your connection.', 'NETWORK_ERROR', 0);
        }
      } else {
        throw new ApiError('Could not reach the server. Check your connection.', 'NETWORK_ERROR', 0);
      }
    }

    if (!skipAuth && res.status === 401 && !_retried && tokens.getRefresh()) {
      try {
        await refreshAccessToken();
        return apiFetch(path, options, true);
      } catch {
        tokens.clear();
        redirectToLogin();
        throw new ApiError('Your session expired. Please sign in again.', 'AUTHENTICATION_REQUIRED', 401);
      }
    }

    if (res.status === 204) return null;

    let body = null;
    try { body = await res.json(); } catch { /* empty body */ }

    if (!res.ok) {
      const err = body?.error;
      if (!skipAuth && res.status === 401) { tokens.clear(); redirectToLogin(); }
      throw new ApiError(
        err?.message || body?.detail || `Request failed (${res.status})`,
        err?.code || (res.status === 403 ? 'PERMISSION_DENIED' : 'REQUEST_FAILED'),
        res.status,
        err?.details || (!err && body && typeof body === 'object' ? body : undefined),
      );
    }
    return body;
  }

  function redirectToLogin(reason) {
    if (!location.pathname.endsWith('admin-login.html')) {
      const params = new URLSearchParams();
      params.set('next', location.pathname + location.search);
      if (reason) params.set('error', reason);
      location.href = `admin-login.html?${params.toString()}`;
    }
  }

  /* ---------------------------------- Auth ---------------------------------- */

  async function login(email, password) {
    const data = await apiFetch('/auth/login/', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      skipAuth: true,
    });
    tokens.set(data.access, data.refresh, data.user);
    return data.user;
  }

  async function logout() {
    const refresh = tokens.getRefresh();
    try {
      if (refresh) {
        const opts = {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh }),
        };
        const url = `${API_BASE}/auth/logout/`;
        try {
          await fetch(url, opts);
        } catch {
          const altPort = API_BASE.includes(':8001') ? [':8001', ':8000'] : (API_BASE.includes(':8000') ? [':8000', ':8001'] : null);
          if (altPort) await fetch(url.replace(altPort[0], altPort[1]), opts);
        }
      }
    } catch { /* best effort — clear locally regardless */ }
    tokens.clear();
    location.href = 'admin-login.html';
  }

  async function fetchMe() {
    const user = await apiFetch('/auth/me/');
    tokens.set(null, null, user);
    return user;
  }

  function isAuthenticated() {
    return Boolean(tokens.getAccess() || tokens.getRefresh());
  }

  /** Fail-closed: only explicit staff/superuser accounts may enter admin console. */
  function isAdminUser(user) {
    if (!user || typeof user !== 'object') return false;
    return user.is_staff === true || user.is_superuser === true;
  }

  async function requireAdmin() {
    if (!isAuthenticated()) { redirectToLogin(); return null; }
    try {
      const user = await fetchMe();
      if (!isAdminUser(user)) {
        tokens.clear();
        redirectToLogin('unauthorized');
        return null;
      }
      return user;
    } catch {
      redirectToLogin();
      return null;
    }
  }

  /* ---------------------------------- Stats ---------------------------------- */

  const stats = {
    get: () => apiFetch('/admin/stats/'),
  };

  /* ---------------------------------- Books ---------------------------------- */

  const books = {
    list: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return apiFetch(`/admin/books/${qs ? `?${qs}` : ''}`);
    },
    create: (payload) => apiFetch('/admin/books/', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id, payload) => apiFetch(`/admin/books/${id}/`, { method: 'PATCH', body: JSON.stringify(payload) }),
    remove: (id) => apiFetch(`/admin/books/${id}/`, { method: 'DELETE' }),
  };

  /* ---------------------------------- Orders ---------------------------------- */

  const orders = {
    list: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return apiFetch(`/admin/orders/${qs ? `?${qs}` : ''}`);
    },
    updateStatus: (id, status) =>
      apiFetch(`/admin/orders/${id}/status/`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  };

  /* ---------------------------------- Reviews ---------------------------------- */

  const reviews = {
    list: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return apiFetch(`/admin/reviews/${qs ? `?${qs}` : ''}`);
    },
    approve: (id) => apiFetch(`/admin/reviews/${id}/approve/`, { method: 'PATCH' }),
    remove: (id) => apiFetch(`/reviews/${id}/`, { method: 'DELETE' }),
  };

  /* ---------------------------------- Accounts ---------------------------------- */

  const accounts = {
    list: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return apiFetch(`/admin/users/${qs ? `?${qs}` : ''}`);
    },
    setBanned: (id, banned) =>
      apiFetch(`/admin/users/${id}/`, { method: 'PATCH', body: JSON.stringify({ is_active: !banned }) }),
  };

  return {
    ApiError, apiFetch, login, logout, fetchMe, isAuthenticated, isAdminUser,
    requireAdmin, tokens, stats, books, orders, reviews, accounts,
  };
})();
