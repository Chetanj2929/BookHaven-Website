/**
 * BookHaven — Django REST API Integration Layer
 * ==============================================
 * Exclusive owner of catalog, trending, offer, and eBook fetching.
 * Always uses cache: 'no-store' on GET requests so storefront reads
 * reflect real-time admin changes immediately.
 */

(function () {
  'use strict';

  const getApiBase = () => {
    if (window.BOOKHAVEN_API_BASE) return window.BOOKHAVEN_API_BASE.replace(/\/+$/, '');
    if (window.BOOKHAVEN_API_URL) return window.BOOKHAVEN_API_URL.replace(/\/+$/, '');
    if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
      return 'http://127.0.0.1:8000/api';
    }
    return 'https://bookhaven-api-4qge.onrender.com/api';
  };

  let API_BASE = getApiBase();
  window.wishlist = window.wishlist || [];

  function getToken() { return localStorage.getItem('bh_access_token'); }
  function setTokens(access, refresh) {
    if (access) localStorage.setItem('bh_access_token', access);
    if (refresh) localStorage.setItem('bh_refresh_token', refresh);
  }
  function clearTokens() {
    localStorage.removeItem('bh_access_token');
    localStorage.removeItem('bh_refresh_token');
  }

  function isTokenExpired(token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return Date.now() >= (payload.exp * 1000) - 30000;
    } catch (_) {
      return true;
    }
  }

  let refreshPromise = null;
  let clerkSyncPromise = null;

  async function refreshAccessToken() {
    const refreshToken = localStorage.getItem('bh_refresh_token');
    if (!refreshToken) return null;
    if (!refreshPromise) {
      refreshPromise = (async () => {
        const opts = {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh: refreshToken }),
        };
        let r;
        try {
          r = await fetch(`${API_BASE}/auth/token/refresh/`, opts);
        } catch (networkErr) {
          const swap = API_BASE.includes(':8000') ? [':8000', ':8001'] : (API_BASE.includes(':8001') ? [':8001', ':8000'] : null);
          if (!swap) throw networkErr;
          const altBase = API_BASE.replace(swap[0], swap[1]);
          r = await fetch(`${altBase}/auth/token/refresh/`, opts);
          API_BASE = altBase;
        }
        const data = await r.json().catch(() => ({}));
        if (r.ok && data.access) {
          setTokens(data.access, data.refresh || refreshToken);
          return data.access;
        }
        return null;
      })()
        .catch(() => null)
        .finally(() => { refreshPromise = null; });
    }
    return refreshPromise;
  }

  async function resyncWithClerk() {
    if (!window.Clerk || !window.Clerk.user || typeof window.Clerk.session?.getToken !== 'function') {
      return null;
    }
    if (!clerkSyncPromise) {
      clerkSyncPromise = (async () => {
        const clerkToken = await window.Clerk.session.getToken();
        if (!clerkToken) return null;
        const opts = {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clerk_token: clerkToken }),
        };
        let syncRes;
        try {
          syncRes = await fetch(`${API_BASE}/auth/clerk-sync/`, opts);
        } catch (networkErr) {
          const swap = API_BASE.includes(':8000') ? [':8000', ':8001'] : (API_BASE.includes(':8001') ? [':8001', ':8000'] : null);
          if (!swap) throw networkErr;
          const altBase = API_BASE.replace(swap[0], swap[1]);
          syncRes = await fetch(`${altBase}/auth/clerk-sync/`, opts);
          API_BASE = altBase;
        }
        const syncData = await syncRes.json().catch(() => ({}));
        if (syncRes.ok && syncData.access) {
          setTokens(syncData.access, syncData.refresh);
          return syncData.access;
        }
        return null;
      })()
        .catch(() => null)
        .finally(() => { clerkSyncPromise = null; });
    }
    return clerkSyncPromise;
  }

  async function apiRequest(method, path, body = null, auth = false, isRetry = false) {
    const headers = { 'Content-Type': 'application/json' };
    if (auth) {
      const token = getToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;
    }
    const opts = { method, headers };
    if (method === 'GET') opts.cache = 'no-store';
    if (body !== null && body !== undefined) opts.body = JSON.stringify(body);

    try {
      let res;
      try {
        res = await fetch(`${API_BASE}${path}`, opts);
      } catch (networkErr) {
        const swap = API_BASE.includes(':8000') ? [':8000', ':8001'] : (API_BASE.includes(':8001') ? [':8001', ':8000'] : null);
        if (!swap) throw networkErr;
        const altBase = API_BASE.replace(swap[0], swap[1]);
        res = await fetch(`${altBase}${path}`, opts);
        API_BASE = altBase;
      }
      let data = await res.json().catch(() => ({}));

      if (auth && res.status === 401 && !isRetry) {
        let newAccess = await refreshAccessToken();
        if (!newAccess) newAccess = await resyncWithClerk();
        if (newAccess) {
          opts.headers['Authorization'] = `Bearer ${newAccess}`;
          res = await fetch(`${API_BASE}${path}`, opts);
          data = await res.json().catch(() => ({}));
        } else if (getToken() || localStorage.getItem('bh_refresh_token')) {
          clearTokens();
          localStorage.removeItem('currentUser');
          localStorage.removeItem('bookCart');
          localStorage.removeItem('bookOrders');
          localStorage.removeItem('bookReviews');
          localStorage.removeItem('bh_applied_coupon');
          window._appliedCoupon = '';
          if (typeof currentUser !== 'undefined') currentUser = null;
          window.currentUser = null;
          if (window.cart) window.cart.length = 0;
          window.wishlist = [];
          if (typeof ordersDB !== 'undefined' && Array.isArray(ordersDB)) ordersDB.length = 0;
          if (typeof reviewsDB !== 'undefined' && reviewsDB && typeof reviewsDB === 'object') {
            Object.keys(reviewsDB).forEach(k => delete reviewsDB[k]);
          }
          updateWishlistUI();
          if (typeof updateCartCount === 'function') updateCartCount();
          if (typeof updateUIForLoggedOutUser === 'function') updateUIForLoggedOutUser();
          if (typeof showNotification === 'function') showNotification('Session expired — please sign in again.', 'info');
        }
      }

      return { ok: res.ok, status: res.status, data };
    } catch (err) {
      console.warn('[BookHaven API] Network error:', err.message);
      return { ok: false, status: 0, data: { detail: 'Could not connect to server.' } };
    }
  }
  window.apiRequest = apiRequest;

  function extractError(data) {
    if (typeof window.extractApiErrorMessage === 'function') {
      return window.extractApiErrorMessage(data);
    }
    if (!data) return 'Something went wrong.';
    if (typeof data === 'string') return data;
    if (data.error && data.error.message) return data.error.message;
    if (data.detail) return data.detail;
    return 'Something went wrong.';
  }

  async function fetchAllPaginated(path) {
    const collected = [];
    let url = path;
    let guard = 0;
    while (url && guard < 20) {
      guard += 1;
      const reqPath = url.startsWith(API_BASE) ? url.slice(API_BASE.length) : url;
      const { ok, data } = await apiRequest('GET', reqPath);
      if (!ok) return collected.length ? { ok: true, items: collected } : { ok: false, items: [] };
      if (Array.isArray(data)) {
        collected.push(...data);
        break;
      }
      if (Array.isArray(data.results)) collected.push(...data.results);
      url = data.next ? data.next.replace(/^https?:\/\/[^/]+(?=\/api\/)/, '').replace(/^\/api/, '') : null;
    }
    return { ok: true, items: collected };
  }

  // ─── Clerk Authentication ────────────────────────────────────────────────────

  let clerkSignInPromise = null;
  let lastSyncedClerkId = null;

  async function initClerkAuth() {
    const clerk = window.Clerk;
    if (!clerk) return;

    if (typeof clerk.addListener === 'function') {
      clerk.addListener(async ({ user }) => {
        if (user) {
          await onClerkSignIn(user);
        } else {
          lastSyncedClerkId = null;
        }
      });
    }

    if (clerk.user) {
      await onClerkSignIn(clerk.user);
    }
  }

  async function onClerkSignIn(clerkUser) {
    const clerk = window.Clerk;
    const clerkId = clerkUser?.id || null;
    if (clerkId && clerkId === lastSyncedClerkId && getToken()) return;
    if (clerkSignInPromise) return clerkSignInPromise;

    clerkSignInPromise = (async () => {
      try {
        const clerkToken = await clerk.session.getToken();
        if (!clerkToken) return;

        const { ok, data } = await apiRequest('POST', '/auth/clerk-sync/', { clerk_token: clerkToken });
        if (!ok) {
          console.warn('[BookHaven] Clerk sync failed:', data);
          if (typeof showNotification === 'function') showNotification(extractError(data), 'error');
          return;
        }

        setTokens(data.access, data.refresh);
        if (clerkId) lastSyncedClerkId = clerkId;
        const userObj = {
          ...data.user,
          name: data.user.display_name || clerkUser.fullName || clerkUser.primaryEmailAddress?.emailAddress?.split('@')[0] || 'Reader',
          email: data.user.email || clerkUser.primaryEmailAddress?.emailAddress || '',
          picture: clerkUser.imageUrl || '',
        };
        if (typeof currentUser !== 'undefined') currentUser = userObj;
        window.currentUser = userObj;
        localStorage.setItem('currentUser', JSON.stringify(userObj));

        if (typeof updateUIForLoggedInUser === 'function') updateUIForLoggedInUser();
        if (typeof ModalManager !== 'undefined') ModalManager.close('login-modal');

        await mergeGuestCartToServer();
        await Promise.all([syncCartFromServer(), syncWishlistFromServer(), syncOrdersFromServer()]);
      } catch (err) {
        console.warn('[BookHaven] onClerkSignIn error:', err);
      }
    })().finally(() => { clerkSignInPromise = null; });

    return clerkSignInPromise;
  }

  window.handleLogout = async function () {
    try {
      const refresh = localStorage.getItem('bh_refresh_token');
      if (refresh) {
        await apiRequest('POST', '/auth/logout/', { refresh }, false);
      }
    } catch (_) { /* ignore */ }

    clearTokens();
    localStorage.removeItem('currentUser');
    localStorage.removeItem('bookCart');
    localStorage.removeItem('bookOrders');
    localStorage.removeItem('bookReviews');
    localStorage.removeItem('bh_applied_coupon');
    window._appliedCoupon = '';
    if (typeof currentUser !== 'undefined') currentUser = null;
    window.currentUser = null;
    if (window.cart) window.cart.length = 0;
    else window.cart = [];
    window.wishlist = [];
    if (typeof ordersDB !== 'undefined' && Array.isArray(ordersDB)) ordersDB.length = 0;
    if (typeof reviewsDB !== 'undefined' && reviewsDB && typeof reviewsDB === 'object') {
      Object.keys(reviewsDB).forEach(k => delete reviewsDB[k]);
    }
    lastSyncedClerkId = null;
    updateWishlistUI();
    if (typeof updateUIForLoggedOutUser === 'function') updateUIForLoggedOutUser();

    if (window.Clerk && window.Clerk.user && typeof window.Clerk.signOut === 'function') {
      try { await window.Clerk.signOut(); } catch (_) {}
    }

    if (typeof showNotification === 'function') showNotification('Signed out successfully.', 'success');
  };

  (function bootClerk() {
    const cachedUser = (() => {
      try { return JSON.parse(localStorage.getItem('currentUser') || 'null'); }
      catch { return null; }
    })();
    if (cachedUser && !cachedUser.clerk_user_id && !cachedUser.email) {
      clearTokens();
      localStorage.removeItem('currentUser');
    }

    const TIMEOUT = 10000;
    const start = Date.now();
    function tryInit() {
      if (window.Clerk) {
        window.Clerk.load({
          appearance: {
            variables: {
              colorPrimary: '#7A263A',
              colorBackground: '#F8F5EF',
              colorText: '#1C1C1A',
              colorInputBackground: '#FFFFFF',
              colorInputText: '#1C1C1A',
              borderRadius: '4px',
            },
          },
        })
          .then(() => { initClerkAuth(); })
          .catch((err) => { console.warn('[BookHaven] Clerk.load() failed:', err); });
        return;
      }
      if (Date.now() - start > TIMEOUT) return;
      setTimeout(tryInit, 150);
    }
    tryInit();
  })();

  // ─── Books Service ──────────────────────────────────────────────────────────

  function mapApiBook(b) {
    return {
      id: b.id,
      title: b.title,
      author: b.author,
      price: Number(b.price) || 0,
      ebookPrice: b.ebook_price,
      category: b.category,
      image: b.image_url || '',
      rating: Number(b.user_rating ?? b.rating) || 4.0,
      reviews: Number(b.total_reviews ?? b.reviews_count) || 0,
      ebook: Boolean(b.is_ebook),
      badge: b.badge || '',
      description: b.description || '',
      stock: typeof b.stock === 'number' ? b.stock : 0,
    };
  }

  window.BookService = {
    async fetchAll(params = {}) {
      const merged = { page_size: 200, ...params };
      const qs = new URLSearchParams(merged).toString();
      const { ok, items } = await fetchAllPaginated(`/books/${qs ? '?' + qs : ''}`);
      if (!ok) return null;
      return items.map(mapApiBook).sort((a, b) => a.id - b.id);
    },
    async fetchOne(id) {
      const { ok, data } = await apiRequest('GET', `/books/${id}/`);
      return ok ? mapApiBook(data) : null;
    },
  };

  window.refreshBooksData = async function () {
    const books = await window.BookService.fetchAll();
    if (Array.isArray(books)) {
      window.books = books;
      return books;
    }
    return null;
  };

  window.fetchAndRenderBooks = fetchAndRenderBooks;

  let catalogReqSeq = 0;

  async function fetchAndRenderBooks(filter = 'all') {
    const container = document.getElementById('books-container');
    if (!container) return;

    const seq = ++catalogReqSeq;
    container.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:3rem;color:var(--text-secondary)">Loading curated catalog…</div>';

    const params = {};
    if (filter === 'eBook') params.ebook = 'true';
    else if (filter !== 'all') params.category = filter;

    const books = await window.BookService.fetchAll(params);
    if (seq !== catalogReqSeq) return;
    const countDisplay = document.getElementById('catalog-count-display');

    if (books === null) {
      container.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:3rem;color:var(--text-secondary)">Could not reach the BookHaven catalog. Please check your connection and refresh.</div>';
      if (countDisplay) countDisplay.textContent = 'Catalog unavailable';
      return;
    }

    if (filter === 'all') {
      window.books = books;
    } else {
      const existing = new Set((window.books || []).map(b => b.id));
      books.forEach(b => { if (!existing.has(b.id)) (window.books = window.books || []).push(b); });
    }

    if (books.length === 0) {
      container.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:3rem;color:var(--text-secondary)">No volumes found in this selection.</div>';
      if (countDisplay) countDisplay.textContent = '0 titles found';
      return;
    }

    if (countDisplay) {
      if (filter === 'all') countDisplay.textContent = `Showing all ${books.length} titles`;
      else if (filter === 'eBook') countDisplay.textContent = `Showing ${books.length} eBook${books.length === 1 ? '' : 's'}`;
      else countDisplay.textContent = `Showing ${books.length} title${books.length === 1 ? '' : 's'} in ${filter}`;
    }

    container.innerHTML = books.map(book => buildBookCard(book)).join('');
    if (filter === 'all') {
      if (typeof renderBestsellers === 'function') {
        const activeTab = document.querySelector('.bestseller-tab.active');
        renderBestsellers(activeTab ? activeTab.dataset.bestsellerTab : 'all');
      }
      if (typeof renderNewArrivals === 'function') renderNewArrivals();
    }
    if (typeof observeBookCards === 'function') observeBookCards();
  }

  async function fetchAndRenderTrending() {
    const container = document.getElementById('trending-container');
    if (!container) return;
    const { ok, data } = await apiRequest('GET', '/books/trending/');
    if (!ok || !Array.isArray(data)) return;
    window.trendingBooks = data.map(t => ({
      rank: t.rank,
      bookId: t.book.id,
      weeklyChange: t.weekly_change,
      hot: t.is_hot,
      book: mapApiBook(t.book),
    }));
    if (typeof renderTrending === 'function') renderTrending();
  }

  async function fetchAndRenderOffers() {
    const container = document.getElementById('offers-container');
    if (!container) return;
    const { ok, items } = await fetchAllPaginated('/books/offers/?page_size=50');
    if (!ok) return;
    window.offers = items.map(o => ({
      gradient: o.gradient_class,
      discount: o.discount,
      title: o.title,
      desc: o.description,
      code: o.code,
      expiry: o.expiry_label,
      hours: o.hours_remaining,
    }));
    if (typeof renderOffers === 'function') renderOffers();
  }

  async function fetchAndRenderEbooks() {
    const container = document.getElementById('ebooks-container');
    if (!container) return;
    const { ok, items } = await fetchAllPaginated('/books/ebooks/?page_size=100');
    if (!ok) return;
    container.innerHTML = items.map(b => buildBookCard(mapApiBook(b))).join('');
    if (typeof observeBookCards === 'function') observeBookCards();
  }

  // Cross-tab catalog freshness sync when admin edits books
  window.addEventListener('storage', (e) => {
    if (e.key === 'bh_catalog_version') {
      const activePill = document.querySelector('.filter-pill.active');
      fetchAndRenderBooks(activePill ? activePill.dataset.category : 'all');
      fetchAndRenderTrending();
      fetchAndRenderOffers();
      fetchAndRenderEbooks();
    }
  });

  // ─── Wishlist ───────────────────────────────────────────────────────────────

  window.syncWishlistFromServer = async function syncWishlistFromServer() {
    if (!getToken()) return;
    const { ok, data } = await apiRequest('GET', '/orders/wishlist/', null, true);
    if (ok && Array.isArray(data.items)) {
      window.wishlist = data.items;
      updateWishlistUI();
    }
  };

  function updateWishlistUI() {
    document.querySelectorAll('.book-wishlist-btn').forEach(btn => {
      const bid = Number(btn.dataset.wishlistBook);
      const isWishlisted = window.wishlist.some(w => (w.book || w.id || w) == bid);
      btn.classList.toggle('active', isWishlisted);
      const svg = btn.querySelector('svg');
      if (svg) svg.setAttribute('fill', isWishlisted ? 'currentColor' : 'none');
    });
    document.querySelectorAll('.wishlist-btn').forEach(btn => {
      const bid = Number(btn.dataset.wishlistBook);
      const isWishlisted = window.wishlist.some(w => (w.book || w.id || w) == bid);
      btn.style.color = isWishlisted ? '#ef4444' : 'inherit';
      btn.textContent = isWishlisted ? '♥' : '♡';
    });
    if (typeof window.renderWishlistItems === 'function') window.renderWishlistItems();
    const countEl = document.getElementById('wishlist-count');
    if (countEl) countEl.textContent = String(window.wishlist.length);
  }

  window.toggleWishlist = async function (bookId) {
    if (!getToken()) {
      showNotification('Please sign in to save titles to your wishlist.', 'info');
      openLogin('login');
      return;
    }
    const { ok, data } = await apiRequest('POST', '/orders/wishlist/toggle/', { book_id: Number(bookId) }, true);
    if (ok && data.wishlist) {
      window.wishlist = data.wishlist.items || [];
      updateWishlistUI();
      showNotification(data.message || 'Wishlist updated.', 'success');
    } else {
      showNotification(extractError(data), 'error');
    }
  };

  // ─── Cart Sync & Merge ──────────────────────────────────────────────────────

  function mapServerCart(items) {
    return (items || []).map(item => ({
      _cartItemId: item.id,
      cartId: `${item.book.id}-${item.format || 'physical'}`,
      id: item.book.id,
      title: item.book.title + (item.format === 'ebook' ? ' (eBook)' : ''),
      author: item.book.author,
      category: item.book.category,
      image: item.book.image_url || '',
      price: item.unit_price,
      format: item.format,
      quantity: item.quantity,
    }));
  }

  window.mergeGuestCartToServer = async function () {
    if (!getToken()) return;
    const guestItems = (window.cart || []).filter(i => i.id && !i._cartItemId);
    let failedCount = 0;
    for (const item of guestItems) {
      const { ok } = await apiRequest('POST', '/orders/cart/add/', {
        book_id: item.id,
        format: item.format || 'physical',
        quantity: item.quantity || 1,
      }, true);
      if (!ok) failedCount += 1;
    }
    if (failedCount > 0 && typeof showNotification === 'function') {
      showNotification(`${failedCount} guest bag item(s) could not be synced due to stock or availability.`, 'info');
    }
  };

  window.syncCartFromServer = async function syncCartFromServer() {
    if (!getToken()) return;
    const { ok, data } = await apiRequest('GET', '/orders/cart/', null, true);
    if (!ok) return;
    const newItems = mapServerCart(data.items);
    if (window.cart) {
      window.cart.length = 0;
      window.cart.push(...newItems);
    } else {
      window.cart = newItems;
    }
    try { localStorage.setItem('bookCart', JSON.stringify(window.cart)); } catch (_) {}
    if (typeof updateCartCount === 'function') updateCartCount();
  };

  window.addToCart = async function (bookId, format = 'physical', quantity = 1) {
    const qty = Math.max(1, parseInt(quantity, 10) || 1);
    const cartId = `${bookId}-${format}`;
    const myCart = window.cart || [];

    if (!getToken()) {
      const book = await window.BookService.fetchOne(bookId);
      if (!book) {
        showNotification('Could not load book details.', 'error');
        return;
      }
      if (format === 'ebook' && !book.ebook) {
        showNotification('This title is not available as an eBook.', 'error');
        return;
      }
      const existing = myCart.find(c => c.cartId === cartId || (c.id == bookId && c.format === format));
      const desiredQty = (existing ? (existing.quantity || 1) : 0) + qty;
      if (format === 'physical' && desiredQty > book.stock) {
        showNotification(book.stock <= 0 ? `"${book.title}" is currently out of stock.` : `Only ${book.stock} cop${book.stock === 1 ? 'y' : 'ies'} available in stock.`, 'error');
        return;
      }
      if (existing) {
        existing.quantity = desiredQty;
      } else {
        myCart.push({
          cartId,
          id: book.id,
          title: book.title + (format === 'ebook' ? ' (eBook)' : ''),
          author: book.author,
          category: book.category,
          image: book.image || '',
          price: format === 'ebook' ? (book.ebookPrice ?? Math.round((book.price || 0) * 0.6)) : (book.price || 0),
          format,
          quantity: qty,
        });
      }
      window.cart = myCart;
      try { localStorage.setItem('bookCart', JSON.stringify(myCart)); } catch (_) {}
      if (typeof updateCartCount === 'function') updateCartCount();
      showNotification(`"${book.title}" added to bag.`, 'success');
      return;
    }

    const { ok, data } = await apiRequest('POST', '/orders/cart/add/', {
      book_id: Number(bookId),
      format,
      quantity: qty,
    }, true);
    if (ok) {
      const newItems = mapServerCart(data.items);
      if (window.cart) {
        window.cart.length = 0;
        window.cart.push(...newItems);
      } else {
        window.cart = newItems;
      }
      try { localStorage.setItem('bookCart', JSON.stringify(window.cart)); } catch (_) {}
      if (typeof updateCartCount === 'function') updateCartCount();
      const added = window.cart.find(c => c.id == bookId && c.format === format);
      showNotification(`"${(added && added.title) || 'Book'}" added to bag.`, 'success');
    } else {
      showNotification(extractError(data), 'error');
    }
  };

  // Settings save handler wired cleanly from script.js
  window.handleSettingsSave = async function () {
    const name = (document.getElementById('settings-name')?.value || '').trim();
    const phone = (document.getElementById('settings-phone')?.value || '').trim();
    const address = (document.getElementById('settings-address')?.value || '').trim();
    if (!name) return showNotification('Name cannot be empty.', 'error');
    if (!getToken()) {
      showNotification('Please sign in to save account settings.', 'info');
      return;
    }
    const { ok, data } = await apiRequest('PUT', '/auth/me/', { name, phone, address }, true);
    if (!ok) return showNotification(extractError(data), 'error');
    const updated = { ...(window.currentUser || currentUser || {}), ...data, name: data.display_name || data.name || name };
    if (typeof currentUser !== 'undefined') currentUser = updated;
    window.currentUser = updated;
    try { localStorage.setItem('currentUser', JSON.stringify(updated)); } catch (_) {}
    if (typeof updateUIForLoggedInUser === 'function') updateUIForLoggedInUser();
    if (typeof ModalManager !== 'undefined') ModalManager.close('settings-modal');
    showNotification('Preferences updated.', 'success');
  };

  // ─── Checkout & Orders ──────────────────────────────────────────────────────

  function mapServerOrder(o) {
    return {
      id: o.tracking_id,
      placedAt: new Date(o.created_at).getTime(),
      books: (o.items || []).map(i => {
        let image = i.image_url || '';
        if (!image) {
          const localBook = (window.books || []).find(b => b.id === i.book);
          image = localBook ? (localBook.image || '') : '';
        }
        return {
          id: i.book || 0,
          title: i.title,
          author: i.author,
          image,
          price: i.unit_price,
          quantity: i.quantity,
          format: i.format,
        };
      }),
      total: o.total,
      method: o.payment_method,
      couponCode: o.coupon_code || '',
      discountAmount: o.discount_amount || 0,
      isOnlinePayment: Boolean(o.payment_method && /(card|net banking|wallet|upi|razorpay)/i.test(o.payment_method)),
      status: o.status,
      isServerOrder: true,
      user: (window.currentUser && window.currentUser.name) || 'Reader',
    };
  }

  window.syncOrdersFromServer = async function () {
    if (!getToken()) return false;
    const { ok, data } = await apiRequest('GET', '/orders/', null, true);
    if (!ok) return false;
    const list = Array.isArray(data) ? data : (data.results || []);
    if (typeof ordersDB !== 'undefined' && Array.isArray(ordersDB)) {
      ordersDB.length = 0;
      list.forEach(o => ordersDB.push(mapServerOrder(o)));
      try { localStorage.setItem('bookOrders', JSON.stringify(ordersDB)); } catch (_) {}
    }
    return true;
  };

  let apiPendingOrderBooks = [];
  window.afterPaymentSuccess = function () {
    if (typeof closePaymentModal === 'function') closePaymentModal();
    setTimeout(() => {
      if (typeof openReviewModal === 'function') openReviewModal(apiPendingOrderBooks);
    }, 350);
  };

  window.executePaymentLogic = async function (method, gatewayPaymentId = '', isExternalGateway = false) {
    const cartSnapshot = (window.cart || []).map(i => ({ ...i }));
    const totals = typeof window.computeCartTotals === 'function'
      ? window.computeCartTotals(cartSnapshot)
      : {
          subtotal: cartSnapshot.reduce((s, i) => s + (i.price || 0) * (i.quantity || 1), 0),
          discount: 0,
          code: '',
          shippingCost: 0,
          finalTotal: cartSnapshot.reduce((s, i) => s + (i.price || 0) * (i.quantity || 1), 0),
        };

    const activeUser = window.currentUser || (typeof currentUser !== 'undefined' ? currentUser : null);
    if (!activeUser || !getToken()) {
      showNotification('Please sign in to complete checkout.', 'info');
      if (typeof closePaymentModal === 'function') closePaymentModal();
      if (typeof openLogin === 'function') openLogin('login');
      return;
    }

    const couponToSend = totals.discount > 0 ? totals.code : '';
    const { ok, status, data } = await apiRequest('POST', '/orders/checkout/', {
      coupon_code: couponToSend,
      payment_method: method,
      delivery_address: activeUser.address || '',
    }, true);

    let txnId, total, purchasedBooks, warningBanner = '';

    if (ok && data.order) {
      const mapped = mapServerOrder(data.order);
      txnId = mapped.id;
      total = mapped.total;
      purchasedBooks = mapped.books;
      if (typeof ordersDB !== 'undefined' && Array.isArray(ordersDB)) {
        ordersDB.unshift(mapped);
        try { localStorage.setItem('bookOrders', JSON.stringify(ordersDB)); } catch (_) {}
      }
      if (typeof window.clearAppliedCoupon === 'function') window.clearAppliedCoupon(false);
    } else if (!isExternalGateway) {
      // Never fake success for internal checkout failures (e.g., 400 out-of-stock / invalid coupon).
      showNotification(extractError(data) || 'Order could not be placed. Please review your bag.', 'error');
      if (status === 400) {
        await window.syncCartFromServer();
      }
      if (status >= 400 || status === 0) {
        if (typeof renderPaymentModal === 'function') renderPaymentModal();
      }
      return;
    } else {
      // External gateway already captured payment — preserve proof for manual reconciliation.
      txnId = gatewayPaymentId || ('RZP_' + Date.now().toString().slice(-10));
      total = totals.finalTotal;
      purchasedBooks = cartSnapshot;
      warningBanner = `<div class="pay-manual-warning">Payment reference <strong>${escHtml(txnId)}</strong> was captured, but order sync failed (${escHtml(extractError(data))}). Please save this reference for manual support review.</div>`;
      if (typeof saveOrderRecord === 'function') {
        saveOrderRecord(cartSnapshot, total, txnId, method);
      }
    }

    const safeTxnArg = escHtml(String(txnId || '').replace(/[^A-Za-z0-9_-]/g, ''));
    const ebookItems = purchasedBooks.filter(b => b.format === 'ebook');
    const ebookDownloadsHtml = ebookItems.length > 0 ? `
      <div class="ebook-downloads-section" style="margin-top:1.2rem;">
        <div class="ebook-downloads-title">Your eBooks are ready to download</div>
        <div class="ebook-download-list">
          ${ebookItems.map(b => {
            const safeBid = Number(b.id) || 0;
            return `
            <div class="ebook-download-item">
              <span class="ebook-download-name">${escHtml((b.title || '').replace(' (eBook)', ''))}</span>
              <button type="button" class="ebook-download-btn" id="dl-${safeBid}" onclick="downloadEbookPDF(${safeBid}, '${safeTxnArg}')">
                Download PDF
              </button>
            </div>`;
          }).join('')}
        </div>
      </div>` : '';

    const body = document.getElementById('payment-modal-body');
    if (body) {
      const userEmail = activeUser.email || 'your registered email';
      body.innerHTML = `
        <div class="pay-success">
          <div class="pay-success-circle">✓</div>
          <h3>${warningBanner ? 'Payment Captured — Sync Pending' : 'Order Confirmed'}</h3>
          ${warningBanner}
          <p style="font-size:1.1rem;font-weight:800;">${formatINR(total)} paid</p>
          <p>via <strong>${escHtml(method)}</strong></p>
          <div class="txn-id">Order Ref: ${escHtml(txnId)}</div>
          <p style="margin-top:0.8rem;font-size:0.88rem;">Confirmation recorded for <strong>${escHtml(userEmail)}</strong></p>
          ${ebookDownloadsHtml}
          <div style="display:flex;gap:0.8rem;margin-top:1.5rem;">
            <button type="button" class="submit-btn" style="flex:1;" onclick="closePaymentModal();openTrackingModal('${safeTxnArg}')">Track Order</button>
            <button type="button" class="submit-btn submit-btn-secondary" style="flex:1;" onclick="afterPaymentSuccess()">Rate Books</button>
          </div>
        </div>`;
    }

    if (window.cart) window.cart.length = 0;
    else window.cart = [];
    localStorage.removeItem('bookCart');
    if (typeof updateCartCount === 'function') updateCartCount();
    apiPendingOrderBooks = purchasedBooks;
    if (typeof ModalManager !== 'undefined') ModalManager.open('payment-modal');
    showNotification(warningBanner ? 'Payment received — contact support with your reference.' : 'Order confirmed successfully.', warningBanner ? 'info' : 'success');
  };

  window.openOrdersModal = async function (triggerEl) {
    if (!getToken()) {
      openLogin('login', triggerEl);
      return;
    }
    const body = document.getElementById('orders-modal-body');
    if (body) body.innerHTML = '<div style="text-align:center;padding:2.5rem;color:var(--text-secondary)">Loading your orders…</div>';
    if (typeof ModalManager !== 'undefined') ModalManager.open('orders-modal', triggerEl);

    const synced = await window.syncOrdersFromServer();
    if (!synced && typeof showNotification === 'function') {
      showNotification('Could not refresh orders. Showing saved history.', 'info');
    }
    if (typeof renderOrdersModal === 'function') renderOrdersModal();
  };

  // ─── Reviews ────────────────────────────────────────────────────────────────

  const originalShowAllReviews = window.showAllReviews;
  window.showAllReviews = async function (bookId) {
    const bid = Number(bookId);
    const body = document.getElementById('review-modal-body');
    if (!Number.isFinite(bid) || bid <= 0) {
      if (typeof showNotification === 'function') showNotification('Invalid book reference.', 'error');
      return;
    }
    if (body) body.innerHTML = '<div style="text-align:center;padding:2.5rem;color:var(--text-secondary)">Loading reader reviews…</div>';
    if (typeof ModalManager !== 'undefined') ModalManager.open('review-modal');

    const { ok, data } = await apiRequest('GET', `/reviews/?book=${bid}`);
    if (ok) {
      const reviewList = Array.isArray(data) ? data : (data.results || []);
      reviewsDB[bid] = reviewList.map(r => ({
        id: r.id,
        user: r.user_name || 'Anonymous',
        rating: r.rating,
        text: r.text,
        date: new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      }));
    } else if (body && typeof showNotification === 'function') {
      showNotification('Could not refresh reader reviews.', 'info');
    }
    if (originalShowAllReviews) await originalShowAllReviews(bid);
  };

  window.submitReview = async function (bookId) {
    if (!getToken()) {
      showNotification('Please sign in to leave a review.', 'info');
      openLogin('login');
      return;
    }
    const ta = document.getElementById('review-text');
    const text = ta ? ta.value.trim().slice(0, 500) : '';
    const rating = document.querySelectorAll('#star-picker .star.selected').length;
    if (rating === 0) {
      showNotification('Please select a star rating.', 'error');
      return;
    }
    const { ok, data } = await apiRequest('POST', '/reviews/create/', {
      book: Number(bookId),
      rating,
      text,
    }, true);
    if (!ok) {
      showNotification(extractError(data), 'error');
      return;
    }
    const active = window.currentUser || (typeof currentUser !== 'undefined' ? currentUser : null);
    if (active) {
      active.reviews_count = (Number(active.reviews_count) || 0) + 1;
      try { localStorage.setItem('currentUser', JSON.stringify(active)); } catch (_) {}
    }
    showNotification('Review submitted — pending moderation.', 'success');
    if (typeof window.advanceReviewQueue === 'function') window.advanceReviewQueue();
  };

  // ─── Session Restore ────────────────────────────────────────────────────────

  async function restoreSession() {
    const cachedUser = localStorage.getItem('currentUser');
    if (!cachedUser) {
      if (typeof updateUIForLoggedOutUser === 'function') updateUIForLoggedOutUser();
      return;
    }
    try {
      const parsed = JSON.parse(cachedUser);
      if (!parsed || (!parsed.name && !parsed.email)) throw new Error('invalid');
      if (typeof currentUser !== 'undefined') currentUser = parsed;
      window.currentUser = parsed;
      if (typeof updateUIForLoggedInUser === 'function') updateUIForLoggedInUser();

      let token = getToken();
      if (token && isTokenExpired(token)) {
        token = await refreshAccessToken();
      }
      if (token && !isTokenExpired(token)) {
        const meRes = await apiRequest('GET', '/auth/me/', null, true);
        if (meRes.ok && meRes.data && meRes.data.email) {
          const freshUser = {
            ...parsed,
            ...meRes.data,
            name: meRes.data.name || meRes.data.display_name || parsed.name || meRes.data.email.split('@')[0],
          };
          if (typeof currentUser !== 'undefined') currentUser = freshUser;
          window.currentUser = freshUser;
          try { localStorage.setItem('currentUser', JSON.stringify(freshUser)); } catch (_) {}
          if (typeof updateUIForLoggedInUser === 'function') updateUIForLoggedInUser();
        }
        if (getToken()) {
          await Promise.all([
            window.syncCartFromServer(),
            window.syncWishlistFromServer(),
            window.syncOrdersFromServer(),
          ]);
        }
      } else if (!(window.Clerk && window.Clerk.user)) {
        clearTokens();
        localStorage.removeItem('currentUser');
        localStorage.removeItem('bookCart');
        localStorage.removeItem('bookOrders');
        localStorage.removeItem('bookReviews');
        localStorage.removeItem('bh_applied_coupon');
        window._appliedCoupon = '';
        if (typeof currentUser !== 'undefined') currentUser = null;
        window.currentUser = null;
        if (window.cart) window.cart.length = 0;
        window.wishlist = [];
        if (typeof ordersDB !== 'undefined' && Array.isArray(ordersDB)) ordersDB.length = 0;
        if (typeof reviewsDB !== 'undefined' && reviewsDB && typeof reviewsDB === 'object') {
          Object.keys(reviewsDB).forEach(k => delete reviewsDB[k]);
        }
        updateWishlistUI();
        if (typeof updateCartCount === 'function') updateCartCount();
        if (typeof updateUIForLoggedOutUser === 'function') updateUIForLoggedOutUser();
      }
    } catch (_) {
      clearTokens();
      localStorage.removeItem('currentUser');
      if (typeof currentUser !== 'undefined') currentUser = null;
      window.currentUser = null;
      if (typeof updateUIForLoggedOutUser === 'function') updateUIForLoggedOutUser();
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await Promise.all([
      fetchAndRenderBooks('all'),
      fetchAndRenderTrending(),
      fetchAndRenderOffers(),
      fetchAndRenderEbooks(),
    ]);
    restoreSession();
  });

  async function checkBackendHealth() {
    try {
      const res = await fetch(`${API_BASE}/books/?page_size=1`, { signal: AbortSignal.timeout(3000) });
      if (res.ok) console.info('%cBookHaven API connected', 'color: #10b981; font-weight: bold;');
      else console.warn('BookHaven API responded with status', res.status);
    } catch {
      console.warn('BookHaven API is currently unreachable.');
    }
  }
  checkBackendHealth();
})();
