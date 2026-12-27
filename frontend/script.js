function getApiBaseUrl() {
  if (window.BOOKHAVEN_API_BASE) return window.BOOKHAVEN_API_BASE.replace(/\/+$/, '');
  if (window.BOOKHAVEN_API_URL) return window.BOOKHAVEN_API_URL.replace(/\/+$/, '');
  if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
    return 'http://127.0.0.1:8000/api';
  }
  return 'https://bookhaven-api-4qge.onrender.com/api';
}
window.getApiBaseUrl = getApiBaseUrl;

// ---- Security & Formatting Utilities ----
function escHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

function generateEditorialCoverSvg(title, author, category) {
  const escXml = (v) => String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

  const safeTitle = (title || 'Selected Works').toUpperCase();
  const safeAuthor = (author || 'BookHaven Curator').toUpperCase();
  const safeCat = (category || 'Edition').toUpperCase();
  const cat = (category || 'Classics').toLowerCase();

  let bg1 = '#2B121A', bg2 = '#15080D', accent = '#D4AF37', accentLight = '#F3E5AB';
  if (cat.includes('scifi') || cat.includes('sci-fi')) {
    bg1 = '#0D1B2A'; bg2 = '#060B12'; accent = '#7EB6D9'; accentLight = '#E3F2FD';
  } else if (cat.includes('self') || cat.includes('philosophy') || cat.includes('business')) {
    bg1 = '#132A13'; bg2 = '#081408'; accent = '#DDA15E'; accentLight = '#FEFAE0';
  } else if (cat.includes('mystery') || cat.includes('thriller') || cat.includes('crime')) {
    bg1 = '#1F1E24'; bg2 = '#0E0D10'; accent = '#C19A6B'; accentLight = '#FFFFFF';
  } else if (cat.includes('fiction') || cat.includes('romance')) {
    bg1 = '#3A1E14'; bg2 = '#1C0D08'; accent = '#E0A96D'; accentLight = '#FBF5EE';
  }

  const words = safeTitle.split(/\s+/).filter(Boolean);
  let line1 = '', line2 = '', line3 = '';
  if (words.length <= 2) {
    line1 = words.join(' ');
  } else if (words.length <= 4) {
    line1 = words.slice(0, 2).join(' ');
    line2 = words.slice(2).join(' ');
  } else {
    line1 = words.slice(0, 2).join(' ');
    line2 = words.slice(2, 4).join(' ');
    line3 = words.slice(4).join(' ');
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450" width="300" height="450">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bg1}" />
      <stop offset="100%" stop-color="${bg2}" />
    </linearGradient>
    <linearGradient id="spine" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#000" stop-opacity="0.4" />
      <stop offset="100%" stop-color="#000" stop-opacity="0" />
    </linearGradient>
    <linearGradient id="foil" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${accentLight}" />
      <stop offset="50%" stop-color="${accent}" />
      <stop offset="100%" stop-color="${accentLight}" />
    </linearGradient>
  </defs>
  <rect width="300" height="450" fill="url(#bg)" />
  <rect x="0" y="0" width="20" height="450" fill="url(#spine)" />
  <rect x="22" y="22" width="256" height="406" fill="none" stroke="${accent}" stroke-width="1.5" opacity="0.65" />
  <rect x="29" y="29" width="242" height="392" fill="none" stroke="${accent}" stroke-width="0.75" stroke-dasharray="3,3" opacity="0.4" />
  <text x="150" y="106" fill="${accent}" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="8.5" font-weight="700" letter-spacing="3" text-anchor="middle" opacity="0.85">${escXml(safeCat)}</text>
  <line x1="115" y1="120" x2="185" y2="120" stroke="${accent}" stroke-width="0.75" opacity="0.5" />
  <text x="150" y="${line3 ? 180 : (line2 ? 195 : 210)}" fill="url(#foil)" font-family="Georgia, serif" font-size="${safeTitle.length > 22 ? 16 : 19}" font-weight="700" letter-spacing="1.5" text-anchor="middle">${escXml(line1)}</text>
  ${line2 ? `<text x="150" y="${line3 ? 208 : 225}" fill="url(#foil)" font-family="Georgia, serif" font-size="${safeTitle.length > 22 ? 16 : 19}" font-weight="700" letter-spacing="1.5" text-anchor="middle">${escXml(line2)}</text>` : ''}
  ${line3 ? `<text x="150" y="236" fill="url(#foil)" font-family="Georgia, serif" font-size="${safeTitle.length > 22 ? 15 : 17}" font-weight="700" letter-spacing="1.5" text-anchor="middle">${escXml(line3)}</text>` : ''}
  <polygon points="150,265 153,269 150,273 147,269" fill="${accent}" opacity="0.6"/>
  <text x="150" y="325" fill="#E8E4DD" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="10.5" font-weight="500" letter-spacing="2.5" text-anchor="middle">${escXml(safeAuthor)}</text>
  <line x1="80" y1="365" x2="220" y2="365" stroke="${accent}" stroke-width="0.5" opacity="0.3" />
  <text x="150" y="385" fill="${accent}" font-family="Georgia, serif" font-size="8.5" font-weight="600" letter-spacing="3" text-anchor="middle" opacity="0.75">BOOKHAVEN • CURATED</text>
</svg>`;

  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.trim()).replace(/'/g, '%27');
}

function formatINR(n) {
  const num = Number(n);
  return `₹${(Number.isFinite(num) ? num : 0).toLocaleString('en-IN')}`;
}

function extractApiErrorMessage(data, fallback = 'Something went wrong. Please try again.') {
  if (!data) return fallback;
  if (typeof data === 'string') return data;
  if (data.error && typeof data.error === 'object') {
    const details = data.error.details;
    if (details && typeof details === 'object') {
      const vals = Object.values(details);
      for (const v of vals) {
        if (Array.isArray(v) && v.length) return String(v[0]);
        if (typeof v === 'string' && v.trim()) return v;
      }
    }
    if (data.error.message) return String(data.error.message);
  }
  if (data.detail) return String(data.detail);
  const vals = Object.values(data);
  if (vals.length) {
    const first = vals[0];
    if (Array.isArray(first) && first.length) return String(first[0]);
    if (typeof first === 'string') return first;
  }
  return fallback;
}
window.extractApiErrorMessage = extractApiErrorMessage;

function showNotification(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  container.querySelectorAll('.toast-notification').forEach(el => el.remove());

  const toast = document.createElement('div');
  const safeType = (type === 'error' || type === 'info') ? type : 'success';
  toast.className = `toast-notification toast-${safeType}`;
  toast.setAttribute('role', safeType === 'error' ? 'alert' : 'status');
  const stroke = safeType === 'error' ? '#ef4444' : (safeType === 'info' ? '#93c5fd' : '#B28A4A');
  toast.innerHTML = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2">
      ${safeType === 'error'
        ? '<circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line>'
        : '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>'}
    </svg>
    <span>${escHtml(message)}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('toast-leaving');
    setTimeout(() => toast.remove(), 300);
  }, 2800);
}

// ---- Scroll Lock (locks both <html> & <body> to prevent background scroll bleed) ----
function lockBodyScroll() {
  document.documentElement.classList.add('bh-scroll-locked');
  document.body.classList.add('bh-scroll-locked');
  document.documentElement.style.overflow = 'hidden';
  document.body.style.overflow = 'hidden';
}

function unlockBodyScrollIfIdle() {
  const anyOpen = document.querySelector(
    '.modal.active, .cart-drawer-overlay.active, .search-modal.active, .mobile-nav-drawer.active'
  );
  if (!anyOpen) {
    document.documentElement.classList.remove('bh-scroll-locked');
    document.body.classList.remove('bh-scroll-locked');
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
  }
}

// ---- Coupons & Totals (exact parity with backend orders/views.py) ----
const COUPON_MAP = {
  CLASSIC30:   { type: 'percent', value: 30, rule: 'classics' },
  SELFHELP150: { type: 'flat',    value: 150, rule: 'selfhelp2' },
  EBOOK25:     { type: 'percent', value: 25, rule: 'ebooks' },
  NEWREADER40: { type: 'percent', value: 40, rule: 'firstOrderTopItem' },
  WEEKEND200:  { type: 'flat',    value: 200, rule: 'min800' },
};

let cart = [];
try {
  const savedCart = localStorage.getItem('bookCart');
  if (savedCart) cart = JSON.parse(savedCart);
  if (!Array.isArray(cart)) cart = [];
} catch (_) {
  cart = [];
}
window.cart = cart;
let currentUser = null;
let ordersDB = [];
try {
  ordersDB = JSON.parse(localStorage.getItem('bookOrders') || '[]');
  if (!Array.isArray(ordersDB)) ordersDB = [];
} catch (_) {
  ordersDB = [];
}
let reviewsDB = {};
try {
  reviewsDB = JSON.parse(localStorage.getItem('bookReviews') || '{}');
  if (!reviewsDB || typeof reviewsDB !== 'object') reviewsDB = {};
} catch (_) {
  reviewsDB = {};
}

window._appliedCoupon = (localStorage.getItem('bh_applied_coupon') || '').trim().toUpperCase();

function resolveItemCategory(item) {
  if (item && item.category) return String(item.category);
  const found = (window.books || []).find(b => b.id === Number(item && item.id));
  return found && found.category ? String(found.category) : '';
}

function evaluateCoupon(code, items) {
  const normalized = String(code || '').trim().toUpperCase();
  if (!normalized || normalized === 'AUTO APPLIED') {
    return { code: '', discount: 0, error: '' };
  }
  const spec = COUPON_MAP[normalized];
  if (!spec) {
    return { code: normalized, discount: 0, error: `Invalid coupon code "${normalized}".` };
  }
  const list = Array.isArray(items) ? items : [];
  const subtotal = list.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.quantity) || 1), 0);
  if (list.length === 0 || subtotal <= 0) {
    return { code: normalized, discount: 0, error: '' };
  }

  if (spec.rule === 'classics') {
    const eligible = list.filter(i => resolveItemCategory(i) === 'Classics')
      .reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.quantity) || 1), 0);
    if (eligible <= 0) return { code: normalized, discount: 0, error: 'CLASSIC30 applies only to Classics books.' };
    return { code: normalized, discount: Math.round(eligible * spec.value / 100), error: '' };
  }
  if (spec.rule === 'selfhelp2') {
    const qty = list.filter(i => resolveItemCategory(i) === 'Self-Help')
      .reduce((s, i) => s + (Number(i.quantity) || 1), 0);
    if (qty < 2) return { code: normalized, discount: 0, error: 'SELFHELP150 requires at least 2 Self-Help books.' };
    return { code: normalized, discount: Math.min(spec.value, subtotal), error: '' };
  }
  if (spec.rule === 'ebooks') {
    const eligible = list.filter(i => i.format === 'ebook')
      .reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.quantity) || 1), 0);
    if (eligible <= 0) return { code: normalized, discount: 0, error: 'EBOOK25 applies only to eBooks.' };
    return { code: normalized, discount: Math.round(eligible * spec.value / 100), error: '' };
  }
  if (spec.rule === 'firstOrderTopItem') {
    const priorActive = (ordersDB || []).some(o => {
      const st = String(o.status || '').toLowerCase();
      return st !== 'cancelled' && st !== 'refunded';
    });
    if (priorActive) return { code: normalized, discount: 0, error: 'NEWREADER40 is valid only for first-time buyers.' };
    const topPrice = list.reduce((mx, i) => Math.max(mx, Number(i.price) || 0), 0);
    return { code: normalized, discount: Math.round(topPrice * spec.value / 100), error: '' };
  }
  if (spec.rule === 'min800') {
    if (subtotal < 800) return { code: normalized, discount: 0, error: 'WEEKEND200 requires a cart subtotal of at least ₹800.' };
    return { code: normalized, discount: Math.min(spec.value, subtotal), error: '' };
  }
  return { code: normalized, discount: 0, error: `Invalid coupon code "${normalized}".` };
}

function computeCartTotals(items) {
  const list = Array.isArray(items) ? items : (window.cart || []);
  const subtotal = list.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.quantity) || 1), 0);
  if (list.length === 0 || subtotal <= 0) {
    return { subtotal: 0, code: '', discount: 0, couponError: '', discountedSubtotal: 0, shippingCost: 0, finalTotal: 0 };
  }
  const ev = evaluateCoupon(window._appliedCoupon || '', list);
  const discountedSubtotal = Math.max(subtotal - ev.discount, 0);
  const shippingCost = discountedSubtotal >= 999 ? 0 : 80;
  return {
    subtotal,
    code: ev.code,
    discount: ev.discount,
    couponError: ev.error,
    discountedSubtotal,
    shippingCost,
    finalTotal: discountedSubtotal + shippingCost,
  };
}
window.computeCartTotals = computeCartTotals;

function applyCouponCode(rawCode) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) {
    clearAppliedCoupon(true);
    return;
  }
  if (code === 'AUTO APPLIED') {
    showNotification('Free delivery applies automatically on orders of ₹999 or more.', 'info');
    return;
  }
  const prevCode = window._appliedCoupon || '';
  const prevValid = prevCode ? !evaluateCoupon(prevCode, cart).error : false;
  const ev = evaluateCoupon(code, cart);
  if (ev.error) {
    if (!prevValid) {
      window._appliedCoupon = '';
      try { localStorage.removeItem('bh_applied_coupon'); } catch (_) {}
    }
    openCart();
    const statusEl = document.getElementById('cart-coupon-status');
    if (statusEl) {
      statusEl.style.display = 'flex';
      statusEl.className = 'cart-coupon-status error';
      statusEl.innerHTML = prevValid
        ? `<span>${escHtml(ev.error)} Keeping <strong>${escHtml(prevCode)}</strong>.</span><button type="button" class="coupon-remove-btn" onclick="clearAppliedCoupon()">Remove</button>`
        : `<span>${escHtml(ev.error)}</span>`;
    }
    showNotification(ev.error, 'error');
    return;
  }
  window._appliedCoupon = code;
  try { localStorage.setItem('bh_applied_coupon', code); } catch (_) {}
  openCart();
  showNotification(
    ev.discount > 0 ? `Promo "${code}" applied — saved ${formatINR(ev.discount)}.` : `Promo "${code}" saved for checkout.`,
    'success'
  );
}

function clearAppliedCoupon(rerender = true) {
  window._appliedCoupon = '';
  try { localStorage.removeItem('bh_applied_coupon'); } catch (_) {}
  const input = document.getElementById('cart-coupon-input');
  if (input) input.value = '';
  if (rerender && document.getElementById('cart-modal')?.classList.contains('active')) {
    openCart();
  }
}
window.applyCouponCode = applyCouponCode;
window.clearAppliedCoupon = clearAppliedCoupon;

// ---- Auth UI ----
function updateUIForLoggedInUser() {
  const dropdown = document.getElementById('user-account-dropdown');
  const avatar = document.getElementById('user-avatar');
  const loginBtn = document.getElementById('login-btn');
  const nameEl = document.getElementById('menu-user-name');
  const emailEl = document.getElementById('menu-user-email');
  const adminLink = document.getElementById('admin-panel-link');
  const logoutBtn = document.getElementById('logout-btn');

  if (!currentUser) { updateUIForLoggedOutUser(); return; }
  if (dropdown) { dropdown.style.display = 'block'; dropdown.classList.add('logged-in'); }
  if (avatar) {
    avatar.style.display = 'flex';
    avatar.classList.add('active');
    const displayName = (currentUser.name || currentUser.display_name || currentUser.email || 'U').trim();
    avatar.textContent = displayName.charAt(0).toUpperCase();
  }
  if (loginBtn) loginBtn.style.display = 'none';
  if (nameEl) nameEl.textContent = currentUser.name || currentUser.display_name || 'Reader';
  if (emailEl) emailEl.textContent = currentUser.email || '';
  if (adminLink) {
    adminLink.style.display = (currentUser.is_staff || currentUser.is_superuser) ? '' : 'none';
    adminLink.href = 'admin.html';
  }
  if (logoutBtn) logoutBtn.style.display = 'flex';
}

function updateUIForLoggedOutUser() {
  const dropdown = document.getElementById('user-account-dropdown');
  const avatar = document.getElementById('user-avatar');
  const loginBtn = document.getElementById('login-btn');
  const userMenu = document.getElementById('user-menu');
  const adminLink = document.getElementById('admin-panel-link');
  const nameEl = document.getElementById('menu-user-name');
  const emailEl = document.getElementById('menu-user-email');
  const logoutBtn = document.getElementById('logout-btn');

  if (dropdown) { dropdown.style.display = 'none'; dropdown.classList.remove('logged-in'); }
  if (avatar) { avatar.style.display = 'none'; avatar.classList.remove('active'); avatar.textContent = ''; }
  if (loginBtn) loginBtn.style.display = '';
  if (userMenu) userMenu.classList.remove('active');
  if (adminLink) adminLink.style.display = 'none';
  if (nameEl) nameEl.textContent = 'Guest Reader';
  if (emailEl) emailEl.textContent = 'Sign in to sync your library';
  if (logoutBtn) logoutBtn.style.display = 'none';

  document.getElementById('login-form')?.reset();
  document.getElementById('signup-form')?.reset();
  const wishlistCount = document.getElementById('wishlist-count');
  if (wishlistCount) wishlistCount.textContent = '0';
  document.querySelectorAll('.book-wishlist-btn').forEach(btn => {
    btn.classList.remove('active');
    const svg = btn.querySelector('svg');
    if (svg) svg.setAttribute('fill', 'none');
  });
  ['orders-modal', 'wishlist-modal', 'profile-modal', 'settings-modal', 'payment-modal', 'review-modal', 'tracking-modal', 'refund-modal'].forEach(id => {
    if (typeof ModalManager !== 'undefined' && document.getElementById(id)?.classList.contains('active')) {
      ModalManager.close(id, false);
    }
  });
  ['orders-modal-body', 'wishlist-body', 'profile-modal-body', 'tracking-modal-body', 'refund-modal-body'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = '';
  });
  document.getElementById('settings-form')?.reset();
  updateCartCount();
}
window.updateUIForLoggedInUser = updateUIForLoggedInUser;
window.updateUIForLoggedOutUser = updateUIForLoggedOutUser;

// ---- Payment Animation Timers (cancelled on close/Escape) ----
let _payAnimTimers = [];
function clearPaymentAnimTimers() {
  _payAnimTimers.forEach(t => clearTimeout(t));
  _payAnimTimers = [];
  const closeBtn = document.getElementById('payment-close-btn');
  if (closeBtn) closeBtn.style.pointerEvents = 'auto';
}

// ---- Centralized Modal Manager ----
const ModalManager = {
  activeModal: null,
  lastFocusedEl: null,

  open(modalId, triggerEl = null) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    if (this.activeModal && this.activeModal !== modal) {
      this.close(this.activeModal.id, false);
    }
    this.activeModal = modal;
    this.lastFocusedEl = triggerEl || document.activeElement;
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    lockBodyScroll();

    setTimeout(() => {
      if (modal.id === 'cart-modal') {
        const closeBtn = modal.querySelector('#cart-close-btn');
        if (closeBtn) closeBtn.focus();
        return;
      }
      const candidates = Array.from(modal.querySelectorAll('input:not([disabled]):not([type="hidden"]), button:not([disabled])'));
      const focusTarget = candidates.find(el => el.offsetParent !== null);
      if (focusTarget) focusTarget.focus();
    }, 60);
  },

  close(modalId = null, restoreFocus = true) {
    const modal = modalId ? document.getElementById(modalId) : this.activeModal;
    if (!modal) return;
    if (modal.id === 'payment-modal') clearPaymentAnimTimers();
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    if (this.activeModal === modal) this.activeModal = null;
    unlockBodyScrollIfIdle();
    if (restoreFocus && this.lastFocusedEl && typeof this.lastFocusedEl.focus === 'function') {
      try { this.lastFocusedEl.focus(); } catch (_) {}
      this.lastFocusedEl = null;
    }
  },
};
window.ModalManager = ModalManager;

function clearAuthErrors() {
  document.querySelectorAll('#login-modal .form-input').forEach(el => el.classList.remove('input-error'));
  document.querySelectorAll('#login-modal .form-error-msg').forEach(el => {
    el.textContent = '';
    el.classList.remove('visible');
    el.style.display = 'none';
  });
}

function showAuthFieldError(inputId, errorId, message) {
  const input = document.getElementById(inputId);
  const errorEl = document.getElementById(errorId);
  if (input) input.classList.add('input-error');
  if (errorEl) {
    errorEl.textContent = message;
    errorEl.classList.add('visible');
    errorEl.style.display = 'block';
  }
}

function switchAuthTab(tab) {
  clearAuthErrors();
  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');
  const modalTitle = document.getElementById('auth-title');
  const modalSubtitle = document.getElementById('auth-subtitle');
  if (!loginForm || !signupForm || !modalTitle) return;
  if (tab === 'login') {
    loginForm.style.display = '';
    signupForm.style.display = 'none';
    modalTitle.textContent = 'Welcome to BookHaven';
    if (modalSubtitle) modalSubtitle.textContent = 'Sign in to manage your reading wishlist, order tracking, and library.';
    setTimeout(() => document.getElementById('login-email')?.focus(), 50);
  } else {
    signupForm.style.display = '';
    loginForm.style.display = 'none';
    modalTitle.textContent = 'Create Reader Account';
    if (modalSubtitle) modalSubtitle.textContent = 'Join BookHaven to save your wishlist, sync your bag, and track orders.';
    setTimeout(() => document.getElementById('signup-name')?.focus(), 50);
  }
}

function openLogin(tab = 'login', triggerEl = null) {
  clearAuthErrors();
  switchAuthTab(tab);
  ModalManager.open('login-modal', triggerEl);
}
function closeLogin() { clearAuthErrors(); ModalManager.close('login-modal'); }
window.openLogin = openLogin;
window.closeLogin = closeLogin;
window.switchAuthTab = switchAuthTab;

async function handleLogin(e) {
  if (e) e.preventDefault();
  clearAuthErrors();

  const email = (document.getElementById('login-email')?.value || '').trim();
  const password = document.getElementById('login-password')?.value || '';

  let hasError = false;
  if (!email) {
    showAuthFieldError('login-email', 'error-login-email', 'Email address is required.');
    hasError = true;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showAuthFieldError('login-email', 'error-login-email', 'Please enter a valid email address.');
    hasError = true;
  }
  if (!password) {
    showAuthFieldError('login-password', 'error-login-password', 'Password is required.');
    hasError = true;
  }
  if (hasError) return;

  const btn = document.getElementById('login-submit-btn');
  const origText = btn ? btn.textContent : 'Sign In';
  if (btn) { btn.disabled = true; btn.textContent = 'Signing in…'; }

  try {
    let ok = false, data = {};
    if (typeof window.apiRequest === 'function') {
      const resp = await window.apiRequest('POST', '/auth/login/', { email, password }, false);
      ok = resp.ok;
      data = resp.data || {};
    } else {
      const res = await fetch(`${getApiBaseUrl()}/auth/login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      ok = res.ok;
      data = await res.json().catch(() => ({}));
    }
    if (!ok || !data.access) {
      showAuthFieldError('login-password', 'error-login-password', extractApiErrorMessage(data, 'Invalid email or password.'));
      return;
    }

    localStorage.setItem('bh_access_token', data.access);
    if (data.refresh) localStorage.setItem('bh_refresh_token', data.refresh);
    currentUser = {
      ...data.user,
      name: data.user.name || data.user.display_name || email.split('@')[0],
      email: data.user.email || email,
      loginDate: new Date().toISOString(),
    };
    window.currentUser = currentUser;
    try { localStorage.setItem('currentUser', JSON.stringify(currentUser)); } catch (_) {}
    updateUIForLoggedInUser();

    if (typeof window.mergeGuestCartToServer === 'function') await window.mergeGuestCartToServer();
    await Promise.all([
      typeof window.syncWishlistFromServer === 'function' ? window.syncWishlistFromServer() : null,
      typeof window.syncCartFromServer === 'function' ? window.syncCartFromServer() : null,
      typeof window.syncOrdersFromServer === 'function' ? window.syncOrdersFromServer() : null,
    ]);

    closeLogin();
    showNotification(`Welcome back, ${currentUser.name}.`, 'success');
  } catch (_) {
    showAuthFieldError('login-password', 'error-login-password', 'Unable to reach the server. Please try again.');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = origText; }
  }
}

async function handleSignup(e) {
  if (e) e.preventDefault();
  clearAuthErrors();

  const name = (document.getElementById('signup-name')?.value || '').trim();
  const email = (document.getElementById('signup-email')?.value || '').trim();
  const password = document.getElementById('signup-password')?.value || '';
  const confirm = document.getElementById('signup-confirm')?.value || '';

  let hasError = false;
  if (!name || name.length < 2) {
    showAuthFieldError('signup-name', 'error-signup-name', 'Full Name is required (minimum 2 characters).');
    hasError = true;
  }
  if (!email) {
    showAuthFieldError('signup-email', 'error-signup-email', 'Email address is required.');
    hasError = true;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showAuthFieldError('signup-email', 'error-signup-email', 'Please enter a valid email address.');
    hasError = true;
  }
  if (!password) {
    showAuthFieldError('signup-password', 'error-signup-password', 'Password is required.');
    hasError = true;
  } else if (password.length < 8) {
    showAuthFieldError('signup-password', 'error-signup-password', 'Password must be at least 8 characters long.');
    hasError = true;
  }
  if (!confirm) {
    showAuthFieldError('signup-confirm', 'error-signup-confirm', 'Please confirm your password.');
    hasError = true;
  } else if (password !== confirm) {
    showAuthFieldError('signup-confirm', 'error-signup-confirm', 'Passwords do not match.');
    hasError = true;
  }
  if (hasError) {
    const firstErr = document.querySelector('#signup-form .form-error-msg.visible');
    if (firstErr) firstErr.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    return;
  }

  const btn = document.getElementById('signup-submit-btn');
  const origText = btn ? btn.textContent : 'Create Account';
  if (btn) { btn.disabled = true; btn.textContent = 'Creating Account…'; }

  try {
    let status = 0, data = {};
    if (typeof window.apiRequest === 'function') {
      const resp = await window.apiRequest('POST', '/auth/register/', { name, email, password, confirm_password: confirm }, false);
      status = resp.status;
      data = resp.data || {};
    } else {
      const res = await fetch(`${getApiBaseUrl()}/auth/register/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, confirm_password: confirm }),
      });
      status = res.status;
      data = await res.json().catch(() => ({}));
    }
    if (status !== 201 || !data.user) {
      const details = (data.error && data.error.details) || data;
      if (details.name) showAuthFieldError('signup-name', 'error-signup-name', Array.isArray(details.name) ? details.name[0] : String(details.name));
      if (details.email) showAuthFieldError('signup-email', 'error-signup-email', Array.isArray(details.email) ? details.email[0] : String(details.email));
      if (details.password) showAuthFieldError('signup-password', 'error-signup-password', Array.isArray(details.password) ? details.password[0] : String(details.password));
      if (details.confirm_password) showAuthFieldError('signup-confirm', 'error-signup-confirm', Array.isArray(details.confirm_password) ? details.confirm_password[0] : String(details.confirm_password));
      if (!details.name && !details.email && !details.password && !details.confirm_password) {
        showAuthFieldError('signup-confirm', 'error-signup-confirm', extractApiErrorMessage(data, 'Could not create account.'));
      }
      return;
    }

    if (data.access) localStorage.setItem('bh_access_token', data.access);
    if (data.refresh) localStorage.setItem('bh_refresh_token', data.refresh);
    currentUser = {
      ...data.user,
      name: data.user.name || name,
      email: data.user.email || email,
      signupDate: new Date().toISOString(),
    };
    window.currentUser = currentUser;
    try { localStorage.setItem('currentUser', JSON.stringify(currentUser)); } catch (_) {}
    updateUIForLoggedInUser();

    if (typeof window.mergeGuestCartToServer === 'function') await window.mergeGuestCartToServer();
    await Promise.all([
      typeof window.syncWishlistFromServer === 'function' ? window.syncWishlistFromServer() : null,
      typeof window.syncCartFromServer === 'function' ? window.syncCartFromServer() : null,
      typeof window.syncOrdersFromServer === 'function' ? window.syncOrdersFromServer() : null,
    ]);

    closeLogin();
    showNotification(`Account created. Welcome, ${currentUser.name}.`, 'success');
  } catch (_) {
    showAuthFieldError('signup-confirm', 'error-signup-confirm', 'Unable to reach the server. Please try again.');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = origText; }
  }
}
window.handleLogin = handleLogin;
window.handleSignup = handleSignup;

function handleLogout() {
  currentUser = null;
  window.currentUser = null;
  localStorage.removeItem('currentUser');
  localStorage.removeItem('bh_access_token');
  localStorage.removeItem('bh_refresh_token');
  localStorage.removeItem('bookCart');
  localStorage.removeItem('bookOrders');
  localStorage.removeItem('bookReviews');
  localStorage.removeItem('bh_applied_coupon');
  window._appliedCoupon = '';
  cart = [];
  window.cart = cart;
  ordersDB = [];
  reviewsDB = {};
  window.wishlist = [];
  updateUIForLoggedOutUser();
  showNotification('Signed out successfully.', 'success');
}
window.handleLogout = handleLogout;

// ---- User Menu ----
function toggleUserMenu(e) {
  if (e) e.stopPropagation();
  document.getElementById('user-menu')?.classList.toggle('active');
}
function closeUserMenu() {
  document.getElementById('user-menu')?.classList.remove('active');
}

// ---- Books ----
function generateBooks(filter = 'all') {
  if (window.fetchAndRenderBooks) window.fetchAndRenderBooks(filter);
}

function buildBookCard(book) {
  const isWishlisted = Array.isArray(window.wishlist) && window.wishlist.some(w => (w.book || w.id || w) == book.id);
  const ebookPrice = book.ebookPrice ?? Math.round((Number(book.price) || 0) * 0.6);
  const ebookBadge = book.ebook ? `<span class="book-card-ebook-price">eBook ${formatINR(ebookPrice)}</span>` : '';
  const badgeClass = book.badge === 'Hot' ? 'badge-hot' : (book.badge === 'Classic' ? 'badge-classic' : '');
  const badgeHtml = book.badge ? `<span class="book-badge ${badgeClass}">${escHtml(book.badge)}</span>` : '';
  const fallbackSvg = generateEditorialCoverSvg(book.title, book.author, book.category);
  const outOfStock = typeof book.stock === 'number' && book.stock <= 0;

  return `
    <div class="book-card" data-id="${book.id}">
      <div class="book-card-cover-wrap">
        ${badgeHtml}
        <button type="button" class="book-wishlist-btn ${isWishlisted ? 'active' : ''}" data-wishlist-book="${book.id}" aria-label="Save to Wishlist">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="${isWishlisted ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
          </svg>
        </button>
        <img src="${escHtml(book.image || fallbackSvg)}"
             alt="${escHtml(book.title)}"
             class="book-card-image"
             loading="lazy"
             onload="if(this.naturalWidth<=1||this.naturalHeight<=1){this.onerror=null;this.onload=null;this.src='${fallbackSvg}';}"
             onerror="this.onerror=null;this.onload=null;this.src='${fallbackSvg}';" />
        <div class="book-card-spine"></div>
        <div class="book-card-quick-actions">
          <button type="button" class="book-quick-view-btn" data-quick-view>Quick View</button>
        </div>
      </div>
      <div class="book-card-body">
        <span class="book-card-category">${escHtml(book.category || 'Literature')}</span>
        <h3 class="book-card-title">${escHtml(book.title)}</h3>
        <p class="book-card-author">by ${escHtml(book.author)}</p>
        <div class="book-card-rating">
          <span class="rating-stars">${'★'.repeat(Math.round(book.rating || 4))}${'☆'.repeat(5 - Math.round(book.rating || 4))}</span>
          <span>${Number(book.rating || 4).toFixed(1)} (${(Number(book.reviews) || 0).toLocaleString()})</span>
        </div>
        <div class="book-card-footer">
          <div class="book-card-price-wrap">
            <span class="book-card-price">${formatINR(book.price)}</span>
            ${ebookBadge}
          </div>
          <button type="button" class="btn-add-bag" data-add-to-cart ${outOfStock && !book.ebook ? 'disabled' : ''}>
            ${outOfStock ? (book.ebook ? 'Buy eBook' : 'Out of Stock') : 'Add to Bag'}
          </button>
        </div>
      </div>
    </div>`;
}

// ---- Trending ----
function renderTrending() {
  const container = document.getElementById('trending-container');
  if (!container) return;
  const trendingData = window.trendingBooks || [];
  container.innerHTML = trendingData.map(t => {
    const book = t.book;
    if (!book) return '';
    const rankFormatted = String(t.rank).padStart(2, '0');
    const fallbackSvg = generateEditorialCoverSvg(book.title, book.author, book.category);
    const outOfStock = typeof book.stock === 'number' && book.stock <= 0;
    return `
      <div class="trending-card-ranked" data-id="${book.id}">
        <div class="trending-rank-col">
          <span class="trending-rank-num">${rankFormatted}</span>
          <span class="trending-growth-badge">${escHtml(t.weeklyChange)}</span>
        </div>
        <img class="trending-book-cover"
             data-quick-view
             src="${escHtml(book.image || fallbackSvg)}"
             alt="${escHtml(book.title)}"
             loading="lazy"
             onload="if(this.naturalWidth<=1||this.naturalHeight<=1){this.onerror=null;this.onload=null;this.src='${fallbackSvg}';}"
             onerror="this.onerror=null;this.onload=null;this.src='${fallbackSvg}';" />
        <div class="trending-book-info">
          <h4 class="trending-book-title" data-quick-view>${escHtml(book.title)}</h4>
          <span class="trending-book-author">by ${escHtml(book.author)}</span>
          <span class="trending-book-price">${formatINR(book.price)}</span>
          <button type="button" class="btn-add-bag" style="margin-top:0.6rem;width:fit-content;" data-add-trending="${book.id}" data-trending-fmt="${outOfStock && book.ebook ? 'ebook' : 'physical'}" ${outOfStock && !book.ebook ? 'disabled' : ''}>
            ${outOfStock ? (book.ebook ? '+ Buy eBook' : 'Out of Stock') : '+ Add to Bag'}
          </button>
        </div>
      </div>`;
  }).join('');
}

// ---- Offers (persistent countdown timestamps so re-renders never reset timers) ----
const offerTimers = {};
function renderOffers() {
  const container = document.getElementById('offers-container');
  if (!container) return;
  const offers = window.offers || [];
  if (offers.length === 0) return;

  container.innerHTML = offers.map((o, idx) => {
    const timerId = 'timer-' + idx;
    const isAuto = o.hours == null || String(o.code || '').toUpperCase() === 'AUTO APPLIED';
    const timerHtml = !isAuto
      ? `<div class="offer-timer-wrap">
           <div class="offer-timer-kicker"><span class="pulse-beacon"></span> Ends In:</div>
           <div class="offer-timer" id="${timerId}">
             <div class="timer-block"><span class="timer-num" id="${timerId}-h">--</span><span class="timer-label">Hrs</span></div>
             <div class="timer-block"><span class="timer-num" id="${timerId}-m">--</span><span class="timer-label">Min</span></div>
             <div class="timer-block"><span class="timer-num" id="${timerId}-s">--</span><span class="timer-label">Sec</span></div>
           </div>
         </div>`
      : `<div class="offer-expiry">
           <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
           <span>Automatic • ₹999 or more</span>
         </div>`;

    const codeArea = isAuto
      ? `<span class="offer-auto-pill">Automatic</span>`
      : `<button type="button" class="offer-copy-btn" data-copy-idx="${idx}" title="Copy coupon code">
           <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
           <span>Copy</span>
         </button>`;

    return `
      <div class="offer-card ${escHtml(o.gradient)}">
        <div class="offer-corner-deco"></div>
        <div class="offer-card-watermark"></div>
        <div class="offer-card-main">
          <div class="offer-header-row">
            <span class="offer-badge-pill">${isAuto ? 'Patron Privilege' : 'Limited Courtesy'}</span>
            <span class="offer-voucher-num">VOUCHER #0${idx + 1}</span>
          </div>
          <div class="offer-discount">${escHtml(o.discount)}</div>
          <h3 class="offer-title">${escHtml(o.title)}</h3>
          <p class="offer-desc">${escHtml(o.desc)}</p>
        </div>
        <div class="offer-perforation">
          <span class="offer-notch offer-notch-left"></span>
          <div class="offer-perforation-line"></div>
          <span class="offer-notch offer-notch-right"></span>
        </div>
        <div class="offer-card-footer-area">
          <div class="offer-code-row">
            <div class="offer-code-box">
              <span class="offer-code-label">${isAuto ? 'STATUS' : 'PROMO CODE'}</span>
              <div class="offer-code" id="code-${idx}">${escHtml(isAuto ? 'No Code Needed' : o.code)}</div>
            </div>
            ${codeArea}
          </div>
          <div class="offer-bottom">${timerHtml}</div>
        </div>
      </div>`;
  }).join('');

  offers.forEach((o, idx) => {
    if (o.hours == null || String(o.code || '').toUpperCase() === 'AUTO APPLIED') return;
    const key = `bh_offer_end_${o.code || idx}`;
    const dbHours = Number(o.hours);
    let savedEnd = 0;
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        if (raw.startsWith('{')) {
          const parsed = JSON.parse(raw);
          if (parsed && Number(parsed.hours) === dbHours && Number(parsed.endMs) > 0) {
            savedEnd = Number(parsed.endMs);
          }
        } else if (Number(raw) > 0) {
          savedEnd = Number(raw);
        }
      }
    } catch (_) {}
    if (!offerTimers[key] || offerTimers[`${key}_hours`] !== dbHours) {
      offerTimers[key] = savedEnd > 0 ? savedEnd : (Date.now() + dbHours * 3600000);
      offerTimers[`${key}_hours`] = dbHours;
      try { localStorage.setItem(key, JSON.stringify({ hours: dbHours, endMs: offerTimers[key] })); } catch (_) {}
    }
    updateTimer(idx, key);
  });

  if (!window._offerIntervalStarted) {
    window._offerIntervalStarted = true;
    setInterval(() => {
      (window.offers || []).forEach((o, i) => {
        if (o.hours == null || String(o.code || '').toUpperCase() === 'AUTO APPLIED') return;
        updateTimer(i, `bh_offer_end_${o.code || i}`);
      });
    }, 1000);
  }

  if (!container.dataset.hasCopyListener) {
    container.addEventListener('click', e => {
      const btn = e.target.closest('[data-copy-idx]');
      if (!btn) return;
      const idx = Number(btn.dataset.copyIdx);
      const list = window.offers || [];
      const code = (list[idx] && list[idx].code) || '';
      if (!code) return;
      const origHtml = btn.dataset.origHtml || (btn.dataset.origHtml = btn.innerHTML);
      navigator.clipboard.writeText(code).then(() => {
        showNotification(`Coupon "${code}" copied.`, 'success');
        if (btn._copyTimer) clearTimeout(btn._copyTimer);
        btn.classList.add('copied');
        btn.textContent = 'Copied';
        btn._copyTimer = setTimeout(() => {
          btn._copyTimer = null;
          btn.classList.remove('copied');
          btn.innerHTML = origHtml;
        }, 1800);
      }).catch(() => showNotification(`Code: ${code}`, 'info'));
    });
    container.dataset.hasCopyListener = 'true';
  }
}

function updateTimer(idx, key) {
  const endMs = offerTimers[key];
  const wrap = document.getElementById(`timer-${idx}`);
  if (!endMs || !wrap) return;
  const remaining = endMs - Date.now();
  if (remaining <= 0) {
    if (wrap.dataset.expired !== '1') {
      wrap.dataset.expired = '1';
      wrap.innerHTML = '<span class="offer-expired-label">Offer ended</span>';
    }
    return;
  }
  delete wrap.dataset.expired;
  const h = Math.floor(remaining / 3600000);
  const m = Math.floor((remaining % 3600000) / 60000);
  const s = Math.floor((remaining % 60000) / 1000);
  const pad = n => String(n).padStart(2, '0');
  const hEl = document.getElementById(`timer-${idx}-h`);
  const mEl = document.getElementById(`timer-${idx}-m`);
  const sEl = document.getElementById(`timer-${idx}-s`);
  if (hEl) hEl.textContent = pad(h);
  if (mEl) mEl.textContent = pad(m);
  if (sEl) sEl.textContent = pad(s);
}

// ---- Cart ----
function addToCart(id, format = 'physical', quantity = 1) {
  if (typeof window.addToCart === 'function' && window.addToCart !== addToCart) {
    return window.addToCart(id, format, quantity);
  }
  const book = (window.books || []).find(b => b.id === Number(id));
  if (!book) return;
  const qty = Math.max(1, Number(quantity) || 1);
  const cartId = `${book.id}-${format}`;
  const itemPrice = format === 'ebook' ? (book.ebookPrice ?? Math.round((Number(book.price) || 0) * 0.6)) : Number(book.price) || 0;
  const existing = cart.find(item => item.cartId === cartId);
  const desiredQty = (existing ? (Number(existing.quantity) || 1) : 0) + qty;
  if (format === 'physical' && typeof book.stock === 'number' && desiredQty > book.stock) {
    showNotification(
      book.stock <= 0 ? `"${book.title}" is currently out of stock.` : `Only ${book.stock} cop${book.stock === 1 ? 'y' : 'ies'} available in stock.`,
      'error'
    );
    return;
  }
  if (existing) existing.quantity = desiredQty;
  else {
    cart.push({
      id: book.id,
      cartId,
      category: book.category,
      author: book.author,
      image: book.image || '',
      quantity: qty,
      price: itemPrice,
      format,
      title: book.title + (format === 'ebook' ? ' (eBook)' : ''),
    });
  }
  try { localStorage.setItem('bookCart', JSON.stringify(cart)); } catch (_) {}
  updateCartCount();
  showNotification(`"${book.title}" added to bag.`, 'success');
}

function updateCartCount() {
  const countEl = document.getElementById('cart-count');
  if (!countEl) return;
  const count = cart.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
  countEl.textContent = String(count);
}

function openCart(triggerEl = null) {
  const modal = document.getElementById('cart-modal');
  const itemsDiv = document.getElementById('cart-items');
  const totalDiv = document.getElementById('cart-total');
  if (!modal || !itemsDiv || !totalDiv) return;

  const countLabel = document.getElementById('cart-item-count-label');
  const subtotalDiv = document.getElementById('cart-subtotal');
  const shippingDiv = document.getElementById('cart-shipping-cost');
  const discountRow = document.getElementById('cart-discount-row');
  const discountLabel = document.getElementById('cart-discount-label');
  const discountVal = document.getElementById('cart-discount-value');
  const couponInput = document.getElementById('cart-coupon-input');
  const couponStatus = document.getElementById('cart-coupon-status');
  const meterText = document.getElementById('free-shipping-text');
  const meterFill = document.getElementById('free-shipping-fill');

  const totalCount = cart.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
  if (countLabel) countLabel.textContent = `${totalCount} volume${totalCount === 1 ? '' : 's'}`;

  // Keep guest cart prices/titles synced with live catalog whenever loaded.
  if (!localStorage.getItem('bh_access_token') && Array.isArray(window.books) && window.books.length > 0 && cart.length > 0) {
    let changed = false;
    cart.forEach(item => {
      const liveBook = window.books.find(b => Number(b.id) === Number(item.id));
      if (!liveBook) return;
      const livePrice = item.format === 'ebook'
        ? (liveBook.ebookPrice ?? Math.round((Number(liveBook.price) || 0) * 0.6))
        : (Number(liveBook.price) || 0);
      const liveTitle = liveBook.title + (item.format === 'ebook' ? ' (eBook)' : '');
      if (item.price !== livePrice || item.title !== liveTitle || item.image !== (liveBook.image || '') || item.category !== liveBook.category) {
        item.price = livePrice;
        item.title = liveTitle;
        item.image = liveBook.image || '';
        item.category = liveBook.category;
        changed = true;
      }
    });
    if (changed) {
      try { localStorage.setItem('bookCart', JSON.stringify(cart)); } catch (_) {}
    }
  }

  const totals = computeCartTotals(cart);
  if (couponInput && !couponInput.matches(':focus')) {
    couponInput.value = totals.code || '';
  }

  if (cart.length === 0) {
    itemsDiv.innerHTML = `
      <div style="text-align:center;padding:4rem 1.5rem;color:var(--text-secondary);">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#B28A4A" stroke-width="1.5" style="margin:0 auto 1.25rem auto;">
          <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
          <line x1="3" y1="6" x2="21" y2="6"></line>
          <path d="M16 10a4 4 0 0 1-8 0"></path>
        </svg>
        <h3 style="font-family:var(--font-serif);font-size:1.35rem;margin-bottom:0.5rem;color:var(--text-primary);">Your Reading Bag is Empty</h3>
        <p style="font-size:0.9rem;color:var(--text-muted);max-width:280px;margin:0 auto 1.5rem auto;">Explore our curated shelves and discover books worth keeping.</p>
        <a href="#books" onclick="closeCart();" class="btn btn-editorial-secondary" style="font-size:0.8rem;padding:0.6rem 1.25rem;">Browse Catalogue</a>
      </div>`;
    if (subtotalDiv) subtotalDiv.textContent = formatINR(0);
    if (shippingDiv) shippingDiv.textContent = 'Calculated at checkout';
    if (discountRow) discountRow.style.display = 'none';
    if (couponStatus) {
      if (totals.code) {
        couponStatus.style.display = 'flex';
        couponStatus.className = 'cart-coupon-status';
        couponStatus.innerHTML = `<span>Promo <strong>${escHtml(totals.code)}</strong> saved for your next book.</span><button type="button" class="coupon-remove-btn" onclick="clearAppliedCoupon()">Remove</button>`;
      } else {
        couponStatus.style.display = 'none';
        couponStatus.innerHTML = '';
      }
    }
    totalDiv.textContent = formatINR(0);
    if (meterText) meterText.textContent = 'Add ₹999 for complimentary standard courier delivery';
    if (meterFill) meterFill.style.width = '0%';
  } else {
    if (subtotalDiv) subtotalDiv.textContent = formatINR(totals.subtotal);
    if (discountRow && discountLabel && discountVal) {
      if (totals.discount > 0) {
        discountRow.style.display = 'flex';
        discountLabel.textContent = `Discount (${totals.code})`;
        discountVal.textContent = `-${formatINR(totals.discount)}`;
      } else {
        discountRow.style.display = 'none';
      }
    }
    if (couponStatus) {
      if (totals.couponError) {
        couponStatus.style.display = 'flex';
        couponStatus.className = 'cart-coupon-status error';
        couponStatus.innerHTML = `<span>${escHtml(totals.couponError)}</span><button type="button" class="coupon-remove-btn" onclick="clearAppliedCoupon()">Remove</button>`;
      } else if (totals.code && totals.discount > 0) {
        couponStatus.style.display = 'flex';
        couponStatus.className = 'cart-coupon-status success';
        couponStatus.innerHTML = `<span><strong>${escHtml(totals.code)}</strong> applied — saved ${formatINR(totals.discount)}.</span><button type="button" class="coupon-remove-btn" onclick="clearAppliedCoupon()">Remove</button>`;
      } else {
        couponStatus.style.display = 'none';
        couponStatus.innerHTML = '';
      }
    }
    const isFreeShipping = totals.shippingCost === 0;
    if (shippingDiv) shippingDiv.textContent = isFreeShipping ? 'FREE' : formatINR(totals.shippingCost);
    totalDiv.textContent = formatINR(totals.finalTotal);

    const remaining = Math.max(0, 999 - totals.discountedSubtotal);
    if (meterText) {
      meterText.textContent = isFreeShipping
        ? 'You unlocked complimentary standard courier delivery!'
        : `Add ${formatINR(remaining)} more for complimentary delivery`;
    }
    if (meterFill) meterFill.style.width = `${Math.min(100, Math.round((totals.discountedSubtotal / 999) * 100))}%`;

    itemsDiv.innerHTML = cart.map(item => {
      const cId = escHtml(item.cartId || `${item.id}-${item.format || 'physical'}`);
      item.cartId = item.cartId || `${item.id}-${item.format || 'physical'}`;
      const fallbackSvg = generateEditorialCoverSvg(item.title, item.author || 'Author', item.category || 'Books');
      const coverSrc = (item.image && item.image.trim()) ? item.image : fallbackSvg;
      return `
      <div class="cart-item" data-cart-id="${cId}">
        <div class="cart-item-thumb">
          <img src="${escHtml(coverSrc)}" alt="${escHtml(item.title)}" class="cart-item-img"
               onload="if(this.naturalWidth<=1||this.naturalHeight<=1){this.onerror=null;this.onload=null;this.src='${fallbackSvg}';}"
               onerror="this.onerror=null;this.onload=null;this.src='${fallbackSvg}';" />
        </div>
        <div class="cart-item-info">
          <div class="cart-item-title">${escHtml(item.title)}</div>
          <div class="cart-item-author">by ${escHtml(item.author || 'Author')}</div>
          <div class="cart-item-meta">
            <span class="cart-item-fmt ${item.format === 'ebook' ? 'badge-ebook' : 'badge-physical'}">
              ${item.format === 'ebook' ? 'Instant eBook' : 'Physical Book'}
            </span>
            <span class="cart-item-unit">${formatINR(item.price)} each</span>
          </div>
          <div class="cart-item-actions">
            <div class="cart-qty-ctrl">
              <button type="button" onclick="changeCartQty('${cId}', -1)" class="cart-qty-btn" aria-label="Decrease quantity">−</button>
              <span class="cart-qty-num">${Number(item.quantity) || 1}</span>
              <button type="button" onclick="changeCartQty('${cId}', 1)" class="cart-qty-btn" aria-label="Increase quantity">+</button>
            </div>
            <button type="button" onclick="removeCartItem('${cId}')" class="cart-remove-btn" aria-label="Remove item">Remove</button>
          </div>
        </div>
        <div class="cart-item-total">${formatINR((Number(item.price) || 0) * (Number(item.quantity) || 1))}</div>
      </div>`;
    }).join('');
  }

  ModalManager.open('cart-modal', triggerEl);
}

function closeCart() { ModalManager.close('cart-modal'); }
window.openCart = openCart;
window.closeCart = closeCart;

window.changeCartQty = async function (cartId, delta) {
  const item = cart.find(i => String(i.cartId) === String(cartId) || `${i.id}-${i.format}` === String(cartId));
  if (!item) return;
  const newQty = (Number(item.quantity) || 1) + delta;
  if (newQty <= 0) return window.removeCartItem(cartId);

  const token = localStorage.getItem('bh_access_token');
  if (token && item._cartItemId && typeof window.apiRequest === 'function') {
    const { ok, data } = await window.apiRequest('PUT', `/orders/cart/update/${item._cartItemId}/`, { quantity: newQty }, true);
    if (!ok) {
      showNotification(extractApiErrorMessage(data, 'Could not update bag quantity.'), 'error');
      return;
    }
    await window.syncCartFromServer();
    openCart();
    return;
  }

  if (item.format === 'ebook' && delta > 0 && newQty > 99) {
    showNotification('Maximum 99 copies of an eBook per order.', 'error');
    return;
  }
  if (item.format === 'physical' && delta > 0) {
    const book = (window.books || []).find(b => b.id === Number(item.id));
    if (book && typeof book.stock === 'number' && newQty > book.stock) {
      showNotification(`Only ${book.stock} cop${book.stock === 1 ? 'y' : 'ies'} of "${book.title}" available in stock.`, 'error');
      return;
    }
  }
  item.quantity = newQty;
  window.cart = cart;
  try { localStorage.setItem('bookCart', JSON.stringify(cart)); } catch (_) {}
  updateCartCount();
  openCart();
};

window.removeCartItem = async function (cartId) {
  const idx = cart.findIndex(i => String(i.cartId) === String(cartId) || `${i.id}-${i.format}` === String(cartId));
  if (idx === -1) return;
  const serverItemId = cart[idx]._cartItemId;
  const token = localStorage.getItem('bh_access_token');

  if (token && serverItemId && typeof window.apiRequest === 'function') {
    const { ok, data } = await window.apiRequest('DELETE', `/orders/cart/remove/${serverItemId}/`, null, true);
    if (!ok) {
      showNotification(extractApiErrorMessage(data, 'Could not remove item.'), 'error');
      return;
    }
    await window.syncCartFromServer();
    openCart();
    showNotification('Volume removed from your bag.');
    return;
  }

  cart.splice(idx, 1);
  window.cart = cart;
  try { localStorage.setItem('bookCart', JSON.stringify(cart)); } catch (_) {}
  updateCartCount();
  openCart();
  showNotification('Volume removed from your bag.');
};

function checkout() {
  if (cart.length === 0) return showNotification('Your reading bag is empty.', 'error');
  const activeUser = currentUser || window.currentUser;
  if (!activeUser) {
    showNotification('Please sign in to proceed with checkout.', 'info');
    closeCart();
    openLogin('login');
    return;
  }

  const totals = computeCartTotals(cart);
  if (totals.couponError) {
    showNotification(totals.couponError, 'error');
    return;
  }
  const finalTotal = totals.finalTotal;
  const razorpayKey = window.RAZORPAY_KEY_ID || '';
  const hasRealKey = razorpayKey.startsWith('rzp_') && razorpayKey.length > 20;

  if (typeof window.Razorpay !== 'undefined' && hasRealKey) {
    closeCart();
    const options = {
      key: razorpayKey,
      amount: Math.round(finalTotal * 100),
      currency: 'INR',
      name: 'BookHaven',
      description: `Checkout for ${cart.length} volume${cart.length > 1 ? 's' : ''}`,
      image: 'assets/crest.svg',
      prefill: {
        name: activeUser.name || 'Patron Reader',
        email: activeUser.email || '',
        contact: activeUser.phone || '9876543210',
      },
      theme: { color: '#6B1D2F' },
      modal: { ondismiss: () => showNotification('Payment window closed.', 'info') },
      handler: function (response) {
        const paymentId = response.razorpay_payment_id || ('RZP_' + Date.now());
        if (typeof window.executePaymentLogic === 'function') {
          window.executePaymentLogic('Razorpay Online Payment', paymentId, true);
        } else {
          processPaymentSuccess('Razorpay Online Payment', paymentId, finalTotal);
        }
      },
    };
    try {
      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        showNotification(`Payment issue: ${resp.error?.description || 'Payment unsuccessful'}. Try another method.`, 'error');
        setTimeout(() => openPaymentModal(), 600);
      });
      rzp.open();
      return;
    } catch (err) {
      console.warn('Razorpay window error:', err);
    }
  }

  closeCart();
  openPaymentModal();
}

// ---- Payment Modal ----
let _pendingOrderBooks = [];
let _activePayTab = 'upi';
let _selectedBank = null;
let _selectedWallet = null;
let _upiId = '';
let _cardData = { number: '', name: '', expiry: '', cvv: '' };

function capturePaymentDraft() {
  const upiEl = document.getElementById('upi-id-input');
  if (upiEl) _upiId = upiEl.value;
  const numEl = document.getElementById('card-number');
  if (numEl) _cardData.number = numEl.value;
  const nameEl = document.getElementById('card-name');
  if (nameEl) _cardData.name = nameEl.value;
  const expEl = document.getElementById('card-expiry');
  if (expEl) _cardData.expiry = expEl.value;
  const cvvEl = document.getElementById('card-cvv');
  if (cvvEl) _cardData.cvv = cvvEl.value;
}

function openPaymentModal(triggerEl = null) {
  clearPaymentAnimTimers();
  _pendingOrderBooks = [...cart];
  _activePayTab = 'upi';
  _selectedBank = null;
  _selectedWallet = null;
  _upiId = '';
  _cardData = { number: '', name: '', expiry: '', cvv: '' };
  renderPaymentModal();
  ModalManager.open('payment-modal', triggerEl);
}
function closePaymentModal() { clearPaymentAnimTimers(); ModalManager.close('payment-modal'); }
window.openPaymentModal = openPaymentModal;
window.closePaymentModal = closePaymentModal;

function renderPaymentModal() {
  const totals = computeCartTotals(cart);
  const body = document.getElementById('payment-modal-body');
  if (!body) return;

  const banks = [['SBI', 'State Bank of India'], ['HDFC', 'HDFC Bank'], ['ICICI', 'ICICI Bank'], ['Axis', 'Axis Bank'], ['Kotak', 'Kotak Bank'], ['PNB', 'Punjab National Bank']];
  const wallets = ['Paytm', 'Amazon Pay', 'Mobikwik', 'JioMoney', 'Freecharge', 'PhonePe Wallet'];

  body.innerHTML = `
    <div class="modal-header" style="margin-bottom:1rem;">
      <div class="section-kicker">CHECKOUT</div>
      <h2 class="modal-title">Secure Payment</h2>
      <p style="color:var(--text-secondary);font-size:0.85rem;margin-top:0.2rem;">Simulated checkout preview · 256-bit SSL layout</p>
    </div>

    <div class="payment-order-bar">
      <div>
        <div class="payment-order-label">Order Total</div>
        <div style="font-size:0.82rem;color:var(--text-secondary);">
          ${cart.length} item${cart.length === 1 ? '' : 's'}${totals.discount > 0 ? ` · Saved ${formatINR(totals.discount)}` : ''}
        </div>
      </div>
      <div class="payment-order-amount">${formatINR(totals.finalTotal)}</div>
    </div>

    <div class="payment-tabs">
      <button type="button" class="pay-tab ${_activePayTab === 'upi' ? 'active' : ''}" onclick="switchPayTab('upi')">UPI</button>
      <button type="button" class="pay-tab ${_activePayTab === 'card' ? 'active' : ''}" onclick="switchPayTab('card')">Card</button>
      <button type="button" class="pay-tab ${_activePayTab === 'netbanking' ? 'active' : ''}" onclick="switchPayTab('netbanking')">Net Banking</button>
      <button type="button" class="pay-tab ${_activePayTab === 'wallet' ? 'active' : ''}" onclick="switchPayTab('wallet')">Wallets</button>
    </div>

    <div class="pay-panel ${_activePayTab === 'upi' ? 'active' : ''}" id="panel-upi">
      <div class="upi-apps">
        <button type="button" class="upi-app-btn phonepe" onclick="handleUPIApp('PhonePe')">PhonePe</button>
        <button type="button" class="upi-app-btn gpay" onclick="handleUPIApp('Google Pay')">Google Pay</button>
        <button type="button" class="upi-app-btn paytm" onclick="handleUPIApp('Paytm')">Paytm</button>
        <button type="button" class="upi-app-btn bhim" onclick="handleUPIApp('BHIM')">BHIM</button>
      </div>
      <div class="upi-handle-note">Enter any valid UPI handle format (for example <code>reader@upi</code>) to continue. Live PSP verification requires a configured payment backend.</div>
      <div class="upi-input-row">
        <input type="text" class="form-input" id="upi-id-input" placeholder="e.g. name@upi or 9876543210@ybl" value="${escHtml(_upiId)}" />
        <button type="button" class="upi-verify-btn" onclick="verifyUPI()">Verify</button>
      </div>
      <button type="button" class="pay-now-btn" onclick="processPayment('UPI — Instant')">Pay ${formatINR(totals.finalTotal)}</button>
    </div>

    <div class="pay-panel ${_activePayTab === 'card' ? 'active' : ''}" id="panel-card">
      <div class="card-visual-wrap">
        <div class="card-visual" id="card-visual">
          <div class="card-face card-front">
            <div class="card-chip"></div>
            <div class="card-number-display" id="cv-number">${escHtml(_cardData.number || '•••• •••• •••• ••••')}</div>
            <div class="card-bottom-row">
              <div><div class="card-label">Card Holder</div><div class="card-value" id="cv-name">${escHtml((_cardData.name || 'YOUR NAME').toUpperCase())}</div></div>
              <div><div class="card-label">Expires</div><div class="card-value" id="cv-expiry">${escHtml(_cardData.expiry || 'MM/YY')}</div></div>
              <div class="card-network" id="cv-network">CARD</div>
            </div>
          </div>
          <div class="card-face card-back">
            <div class="card-stripe"></div>
            <div class="card-cvv-row"><span>CVV</span><div class="cvv-box" id="cv-cvv">${_cardData.cvv ? '•'.repeat(_cardData.cvv.length) : '•••'}</div></div>
          </div>
        </div>
      </div>
      <div class="card-inputs">
        <div>
          <label class="form-label" for="card-number">Card Number</label>
          <input type="text" class="form-input" id="card-number" placeholder="1234 5678 9012 3456" maxlength="19" value="${escHtml(_cardData.number)}" oninput="formatCardNumber(this)" />
        </div>
        <div>
          <label class="form-label" for="card-name">Name on Card</label>
          <input type="text" class="form-input" id="card-name" placeholder="Jane Reader" value="${escHtml(_cardData.name)}" oninput="_cardData.name=this.value;const el=document.getElementById('cv-name');if(el)el.textContent=(this.value||'YOUR NAME').toUpperCase();" />
        </div>
        <div class="card-row">
          <div>
            <label class="form-label" for="card-expiry">Expiry Date</label>
            <input type="text" class="form-input" id="card-expiry" placeholder="MM / YY" maxlength="7" value="${escHtml(_cardData.expiry)}" oninput="formatExpiry(this)" />
          </div>
          <div>
            <label class="form-label" for="card-cvv">CVV</label>
            <input type="password" class="form-input" id="card-cvv" placeholder="•••" maxlength="4" value="${escHtml(_cardData.cvv)}"
              onfocus="document.getElementById('card-visual')?.classList.add('flipped')"
              onblur="document.getElementById('card-visual')?.classList.remove('flipped')"
              oninput="_cardData.cvv=this.value;const el=document.getElementById('cv-cvv');if(el)el.textContent=this.value.replace(/./g,'•')||'•••';" />
          </div>
        </div>
      </div>
      <button type="button" class="pay-now-btn" onclick="processPayment('Card')">Pay ${formatINR(totals.finalTotal)}</button>
    </div>

    <div class="pay-panel ${_activePayTab === 'netbanking' ? 'active' : ''}" id="panel-netbanking">
      <div class="bank-list">
        ${banks.map(([code, label]) => `
          <button type="button" class="bank-item ${_selectedBank === code ? 'selected' : ''}" data-bank="${escHtml(code)}">${escHtml(label)}</button>`).join('')}
      </div>
      <button type="button" class="pay-now-btn" id="nb-pay-btn" onclick="processPayment('Net Banking — '+(_selectedBank||''))" ${!_selectedBank ? 'disabled' : ''}>Pay ${formatINR(totals.finalTotal)}</button>
    </div>

    <div class="pay-panel ${_activePayTab === 'wallet' ? 'active' : ''}" id="panel-wallet">
      <div class="wallet-list">
        ${wallets.map(name => `
          <button type="button" class="wallet-item ${_selectedWallet === name ? 'selected' : ''}" data-wallet="${escHtml(name)}">${escHtml(name)}</button>`).join('')}
      </div>
      <button type="button" class="pay-now-btn" id="wallet-pay-btn" onclick="processPayment('Wallet — '+(_selectedWallet||''))" ${!_selectedWallet ? 'disabled' : ''}>Pay ${formatINR(totals.finalTotal)}</button>
    </div>`;

  body.querySelectorAll('[data-bank]').forEach(btn => {
    btn.addEventListener('click', () => selectBank(btn.dataset.bank));
  });
  body.querySelectorAll('[data-wallet]').forEach(btn => {
    btn.addEventListener('click', () => selectWallet(btn.dataset.wallet));
  });
}

function switchPayTab(tab) {
  capturePaymentDraft();
  _activePayTab = tab;
  renderPaymentModal();
}
function selectBank(code) {
  _selectedBank = code;
  document.querySelectorAll('.bank-item').forEach(el => el.classList.toggle('selected', el.dataset.bank === code));
  const btn = document.getElementById('nb-pay-btn');
  if (btn) btn.disabled = false;
}
function selectWallet(name) {
  _selectedWallet = name;
  document.querySelectorAll('.wallet-item').forEach(el => el.classList.toggle('selected', el.dataset.wallet === name));
  const btn = document.getElementById('wallet-pay-btn');
  if (btn) btn.disabled = false;
}
function handleUPIApp(app) { processPayment('UPI — ' + app); }

const UPI_REGEX = /^[\w.\-+]{2,}@[a-zA-Z]{2,}$/;
function verifyUPI() {
  const id = (document.getElementById('upi-id-input')?.value || '').trim();
  _upiId = id;
  if (!UPI_REGEX.test(id)) return showNotification('Enter a valid UPI ID (e.g. name@upi).', 'error');
  showNotification(`${id} format verified.`, 'success');
}

function formatCardNumber(input) {
  const v = input.value.replace(/\D/g, '').slice(0, 16);
  input.value = v.replace(/(.{4})/g, '$1 ').trim();
  _cardData.number = input.value;
  const displayEl = document.getElementById('cv-number');
  if (displayEl) displayEl.textContent = v.padEnd(16, '•').replace(/(.{4})/g, '$1 ').trim();
  const net = document.getElementById('cv-network');
  if (net) net.textContent = v[0] === '4' ? 'VISA' : (v[0] === '5' ? 'MC' : ((v.startsWith('34') || v.startsWith('37')) ? 'AMEX' : 'CARD'));
}

function formatExpiry(input) {
  let v = input.value.replace(/\D/g, '').slice(0, 4);
  if (v.length > 2) v = v.slice(0, 2) + ' / ' + v.slice(2);
  input.value = v;
  _cardData.expiry = v;
  const el = document.getElementById('cv-expiry');
  if (el) el.textContent = v || 'MM/YY';
}

function validateCardFields() {
  capturePaymentDraft();
  const digits = _cardData.number.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 16) return 'Enter a valid card number (13–16 digits).';
  if (!_cardData.name.trim()) return 'Enter the cardholder name.';
  const expMatch = _cardData.expiry.replace(/\s+/g, '').match(/^(\d{2})\/(\d{2})$/);
  if (!expMatch) return 'Enter card expiry as MM / YY.';
  const mm = Number(expMatch[1]);
  const yy = 2000 + Number(expMatch[2]);
  if (mm < 1 || mm > 12) return 'Expiry month must be between 01 and 12.';
  const now = new Date();
  const curY = now.getFullYear();
  const curM = now.getMonth() + 1;
  if (yy < curY || (yy === curY && mm < curM)) return 'This card has expired.';
  if (!/^\d{3,4}$/.test(_cardData.cvv)) return 'Enter a valid 3- or 4-digit CVV.';
  return '';
}

function processPayment(method) {
  if (method === 'UPI — Instant') {
    const id = (document.getElementById('upi-id-input')?.value || '').trim();
    if (!UPI_REGEX.test(id)) return showNotification('Enter a valid UPI ID (e.g. name@upi).', 'error');
  } else if (method === 'Card') {
    const err = validateCardFields();
    if (err) return showNotification(err, 'error');
  } else if (method.startsWith('Net Banking') && !_selectedBank) {
    return showNotification('Please select a bank.', 'error');
  } else if (method.startsWith('Wallet') && !_selectedWallet) {
    return showNotification('Please select a wallet.', 'error');
  }

  clearPaymentAnimTimers();
  const body = document.getElementById('payment-modal-body');
  if (!body) return;

  body.innerHTML = `
    <div class="pay-processing" style="text-align:center;padding:2rem 1rem;">
      <p style="margin-bottom:1.8rem;font-weight:800;font-size:1.25rem;color:var(--text-primary);">Preparing Your Shipment…</p>
      <button type="button" class="ship-btn animating" id="shipping-anim-btn" style="width:280px;margin:0 auto;pointer-events:none;">
        <span class="default-text">Processing…</span>
        <span class="success-text">Order Confirmed</span>
        <div class="truck"><div class="box"></div><div class="cabin"></div><div class="engine"></div><div class="wheels"><span class="wheel front"></span><span class="wheel back"></span></div></div>
        <div class="road"></div>
      </button>
      <small style="display:block;margin-top:1.8rem;color:var(--text-secondary);">Securing checkout via <strong>${escHtml(method)}</strong></small>
    </div>`;

  const animBtn = document.getElementById('shipping-anim-btn');
  const closeBtn = document.getElementById('payment-close-btn');
  if (closeBtn) closeBtn.style.pointerEvents = 'none';

  _payAnimTimers.push(
    setTimeout(() => { if (animBtn) animBtn.classList.add('box-dropped'); }, 600),
    setTimeout(() => { if (animBtn) animBtn.classList.add('driving-off'); }, 1400),
    setTimeout(() => {
      if (animBtn) {
        animBtn.classList.remove('animating', 'box-dropped', 'driving-off');
        animBtn.classList.add('success-state');
      }
    }, 2000),
    setTimeout(() => {
      if (closeBtn) closeBtn.style.pointerEvents = 'auto';
      executePaymentLogic(method);
    }, 2500)
  );
}

function processPaymentSuccess(method, txnId, total) {
  const safeTxnArg = escHtml(String(txnId || '').replace(/[^A-Za-z0-9_-]/g, ''));
  const purchasedBooks = [...cart];
  saveOrderRecord(purchasedBooks, total, txnId, method);
  const ebookItems = purchasedBooks.filter(b => b.format === 'ebook');
  const ebookDownloadsHtml = ebookItems.length > 0 ? `
    <div class="ebook-downloads-section" style="margin-top:1.2rem;">
      <div class="ebook-downloads-title">Your eBooks are ready to download</div>
      <div class="ebook-download-list">
        ${ebookItems.map(b => {
          const bid = Number(b.id) || 0;
          return `<div class="ebook-download-item"><span class="ebook-download-name">${escHtml((b.title || '').replace(' (eBook)', ''))}</span><button type="button" class="ebook-download-btn" id="dl-${bid}" onclick="downloadEbookPDF(${bid}, '${safeTxnArg}')">Download PDF</button></div>`;
        }).join('')}
      </div>
    </div>` : '';

  const body = document.getElementById('payment-modal-body');
  if (body) {
    const userEmail = (currentUser && currentUser.email) || 'your registered email';
    body.innerHTML = `
      <div class="pay-success">
        <div class="pay-success-circle">✓</div>
        <h3>Order Confirmed</h3>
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
  cart = [];
  window.cart = cart;
  localStorage.removeItem('bookCart');
  clearAppliedCoupon(false);
  updateCartCount();
  _pendingOrderBooks = purchasedBooks;
  ModalManager.open('payment-modal');
  showNotification('Order confirmed.', 'success');
}
window.processPaymentSuccess = processPaymentSuccess;

function executePaymentLogic(method) {
  const totals = computeCartTotals(cart);
  const txnId = 'TXN' + Date.now().toString().slice(-10).toUpperCase();
  processPaymentSuccess(method, txnId, totals.finalTotal);
}

function afterPaymentSuccess() {
  closePaymentModal();
  setTimeout(() => openReviewModal(_pendingOrderBooks), 350);
}

// ---- eBook PDF Download (uses live record, falling back to order snapshot if deleted/inactive) ----
async function downloadEbookPDF(bookId, orderId = '') {
  const numericId = Number(bookId) || 0;
  let book = numericId > 0 ? await window.BookService.fetchOne(numericId) : null;
  if (!book && orderId) {
    const order = (ordersDB || []).find(o => String(o.id) === String(orderId));
    const snap = order && (order.books || []).find(b => Number(b.id || 0) === numericId && b.format === 'ebook');
    if (snap) {
      book = {
        id: numericId,
        title: String(snap.title || 'Digital Edition').replace(/\s*\(eBook\)$/i, ''),
        author: snap.author || 'Unknown Author',
        category: snap.category || 'Digital Edition',
        description: snap.description || '',
      };
    }
  }
  if (!book) return showNotification('This edition is no longer available for download.', 'error');
  if (typeof window.jspdf === 'undefined' && typeof jsPDF === 'undefined') {
    return showNotification('PDF library is still loading. Try again shortly.', 'info');
  }

  const btn = document.getElementById('dl-' + numericId);
  if (btn) { btn.classList.add('downloading'); btn.textContent = 'Generating…'; }
  try {
    const { jsPDF } = window.jspdf || { jsPDF: window.jsPDF };
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    doc.setFillColor(248, 245, 239);
    doc.rect(0, 0, pageW, pageH, 'F');
    doc.setFillColor(122, 38, 58);
    doc.rect(0, 0, pageW, 38, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('BOOKHAVEN DIGITAL EDITION', pageW / 2, 22, { align: 'center' });
    doc.setTextColor(28, 28, 26);
    doc.setFontSize(24);
    doc.text(doc.splitTextToSize(book.title, pageW - 40), pageW / 2, 74, { align: 'center' });
    doc.setFontSize(13);
    doc.setFont('helvetica', 'italic');
    doc.text(`by ${book.author}`, pageW / 2, 102, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    const summary = book.description || `${book.title} (${book.category}) — preview excerpt generated by BookHaven.`;
    doc.text(doc.splitTextToSize(summary, pageW - 44), 22, 128);
    doc.setFontSize(9);
    doc.setTextColor(110, 105, 98);
    doc.text('Preview PDF generated locally by BookHaven storefront.', pageW / 2, pageH - 16, { align: 'center' });
    const safeTitle = book.title.replace(/[^a-z0-9]/gi, '_').slice(0, 40) || 'Book';
    doc.save(`BookHaven_${safeTitle}_Preview.pdf`);
    showNotification(`Preview PDF downloaded for "${book.title}".`, 'success');
  } catch (err) {
    console.error('PDF generation error:', err);
    showNotification('PDF generation failed. Please try again.', 'error');
  } finally {
    if (btn) { btn.classList.remove('downloading'); btn.textContent = 'Download PDF'; }
  }
}

// ---- Orders, Tracking & Refunds ----
const DELIVERY_STEPS = [
  { key: 'pending',    title: 'Order Placed',     desc: 'Your order has been received.' },
  { key: 'confirmed',  title: 'Confirmed',        desc: 'Order confirmed and queued for packing.' },
  { key: 'processing', title: 'Preparing',        desc: 'Books are being packed for dispatch.' },
  { key: 'shipped',    title: 'Shipped',          desc: 'Handed over to our courier partner.' },
  { key: 'delivered',  title: 'Delivered',        desc: 'Delivered successfully. Enjoy your reading.' },
];

function getOrderStep(order) {
  const s = String(order.status || 'confirmed').toLowerCase();
  if (s === 'delivered') return 4;
  if (s === 'shipped') return 3;
  if (s === 'processing') return 2;
  if (s === 'confirmed') return 1;
  return 0;
}

function saveOrders() {
  try { localStorage.setItem('bookOrders', JSON.stringify(ordersDB)); } catch (_) {}
}

function saveOrderRecord(books, total, txnId, method) {
  const isOnlinePayment = Boolean(method && /(card|net banking|wallet|upi|razorpay)/i.test(method));
  ordersDB.unshift({
    id: txnId,
    placedAt: Date.now(),
    books: (books || []).map(b => ({
      id: b.id, title: b.title, author: b.author, image: b.image || '',
      price: b.price, quantity: b.quantity, format: b.format || 'physical',
    })),
    total, method, isOnlinePayment, status: 'confirmed',
    cancelledAt: null, refundInitiatedAt: null,
    user: currentUser ? currentUser.name : 'Guest',
  });
  saveOrders();
}

function openOrdersModal(triggerEl) {
  renderOrdersModal();
  ModalManager.open('orders-modal', triggerEl);
}
function closeOrdersModal() { ModalManager.close('orders-modal'); }

function renderOrdersModal() {
  const body = document.getElementById('orders-modal-body');
  if (!body) return;
  if (!ordersDB.length) {
    body.innerHTML = `
      <div class="modal-header">
        <div class="section-kicker">PATRON HISTORY</div>
        <h2 class="modal-title">My Orders</h2>
      </div>
      <div style="text-align:center;padding:3rem 1rem;color:var(--text-secondary);">
        <p style="font-weight:700;color:var(--text-primary);font-size:1.1rem;">No orders yet</p>
        <p style="margin-top:0.5rem;">Your orders will appear here after checkout.</p>
      </div>`;
    return;
  }

  body.innerHTML = `
    <div class="modal-header" style="margin-bottom:1.25rem;">
      <div class="section-kicker">PATRON HISTORY</div>
      <h2 class="modal-title">My Orders</h2>
      <p style="color:var(--text-secondary);font-size:0.88rem;">${ordersDB.length} order${ordersDB.length === 1 ? '' : 's'}</p>
    </div>
    ${ordersDB.map(order => {
      const safeId = escHtml(order.id);
      const d = new Date(order.placedAt || Date.now());
      const dateStr = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
      const statusLower = String(order.status || 'confirmed').toLowerCase();
      const isCancelled = statusLower === 'cancelled' || statusLower === 'refunded';
      const canCancel = statusLower === 'pending' || statusLower === 'confirmed';
      const badgeLabel = statusLower.charAt(0).toUpperCase() + statusLower.slice(1);
      const badgeClass = statusLower === 'cancelled' ? 'status-cancelled'
        : (statusLower === 'refunded' ? 'status-refunded'
        : (statusLower === 'delivered' ? 'status-delivered'
        : (statusLower === 'pending' ? 'status-pending' : 'status-confirmed')));
      const ebookItems = (order.books || []).filter(b => b.format === 'ebook');
      const ebookSection = !isCancelled && ebookItems.length ? `
        <div class="ebook-downloads-section">
          <div class="ebook-downloads-title">Digital Editions Ready</div>
          <div class="ebook-download-list">
            ${ebookItems.map(b => `<div class="ebook-download-item"><span class="ebook-download-name">${escHtml((b.title || '').replace(' (eBook)', ''))}</span><button type="button" class="ebook-download-btn" onclick="downloadEbookPDF(${Number(b.id) || 0}, '${safeId}')">Download PDF</button></div>`).join('')}
          </div>
        </div>` : '';
      return `
        <div class="order-card" id="order-card-${safeId}">
          <div class="order-card-header">
            <div>
              <div class="order-id">#${safeId}</div>
              <div class="order-date">${escHtml(dateStr)} • ${escHtml(order.method || 'UPI')}</div>
            </div>
            <span class="order-status-badge ${badgeClass}">${escHtml(badgeLabel)}</span>
          </div>
          <div class="order-books-row">
            ${(order.books || []).map(b => {
              const fb = generateEditorialCoverSvg(b.title, b.author, 'Books');
              return `<img class="order-book-thumb" src="${escHtml(b.image || fb)}" alt="${escHtml(b.title)}" title="${escHtml(b.title)}" onerror="this.onerror=null;this.src='${fb}'" />`;
            }).join('')}
          </div>
          ${ebookSection}
          <div class="order-footer">
            <div class="order-total" style="${isCancelled ? 'text-decoration:line-through;opacity:0.55;' : ''}">${formatINR(order.total)}</div>
            <div style="display:flex;gap:0.6rem;flex-wrap:wrap;">
              ${!isCancelled ? `<button type="button" class="track-order-btn" onclick="openTrackingModal('${safeId}')">Track Order</button>` : ''}
              ${canCancel ? `<button type="button" class="cancel-order-btn" onclick="promptCancelOrder('${safeId}')">Cancel</button>` : ''}
              ${isCancelled && order.isOnlinePayment ? `<button type="button" class="track-refund-btn" onclick="openRefundModal('${safeId}')">Track Refund</button>` : ''}
            </div>
          </div>
        </div>`;
    }).join('')}`;
}

function openTrackingModal(orderId) {
  const order = ordersDB.find(o => o.id === orderId);
  if (!order) return;
  const body = document.getElementById('tracking-modal-body');
  if (!body) return;
  const step = getOrderStep(order);
  const placedTs = order.placedAt ? new Date(order.placedAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  const progressPct = Math.round((step / (DELIVERY_STEPS.length - 1)) * 100);
  body.innerHTML = `
    <div class="modal-header" style="margin-bottom:1rem;">
      <div class="section-kicker">ORDER STATUS</div>
      <h2 class="modal-title">Track #${escHtml(order.id)}</h2>
      <p style="color:var(--text-secondary);font-size:0.85rem;">Paid via ${escHtml(order.method || 'UPI')} • ${formatINR(order.total)}${placedTs ? ` • Placed ${escHtml(placedTs)}` : ''}</p>
    </div>
    <div class="delivery-progress-bar"><div class="delivery-progress-fill" style="width:${progressPct}%"></div></div>
    <div class="delivery-stepper">
      ${DELIVERY_STEPS.map((s, i) => `
        <div class="step-item ${i < step ? 'done' : (i === step ? 'active' : '')}">
          <div class="step-icon">${i <= step ? '✓' : '○'}</div>
          <div class="step-content">
            <div class="step-title">${escHtml(s.title)}</div>
            ${i === 0 && placedTs ? `<div class="step-time">${escHtml(placedTs)}</div>` : ''}
            ${i === step ? `<div class="step-desc">${escHtml(s.desc)}</div>` : ''}
          </div>
        </div>`).join('')}
    </div>
    <button type="button" class="submit-btn" style="margin-top:1.25rem;" onclick="closeTrackingModal()">Close</button>`;
  ModalManager.open('tracking-modal');
}
function closeTrackingModal() { ModalManager.close('tracking-modal'); }

function promptCancelOrder(orderId) {
  const order = ordersDB.find(o => o.id === orderId);
  if (!order) return;
  const st = String(order.status || '').toLowerCase();
  if (st !== 'pending' && st !== 'confirmed') {
    showNotification('Only pending or confirmed orders can be cancelled.', 'error');
    return;
  }
  const card = document.getElementById('order-card-' + orderId);
  if (!card) return;
  const existing = card.querySelector('.cancel-confirm-box');
  if (existing) { existing.remove(); return; }
  const safeId = escHtml(orderId);
  const box = document.createElement('div');
  box.className = 'cancel-confirm-box';
  box.innerHTML = `
    <h4>Cancel Order #${safeId}?</h4>
    <p>Are you sure you want to cancel this order?${order.isOnlinePayment ? ` Refund of <strong>${formatINR(order.total)}</strong> will be initiated.` : ''}</p>
    <div class="cancel-confirm-actions">
      <button type="button" class="btn-cancel-confirm" onclick="confirmCancelOrder('${safeId}')">Yes, Cancel</button>
      <button type="button" class="btn-cancel-dismiss" onclick="dismissCancelConfirm('${safeId}')">Keep Order</button>
    </div>`;
  card.appendChild(box);
}

function dismissCancelConfirm(orderId) {
  document.getElementById('order-card-' + orderId)?.querySelector('.cancel-confirm-box')?.remove();
}

async function confirmCancelOrder(orderId) {
  const idx = ordersDB.findIndex(o => o.id === orderId);
  if (idx === -1) return;
  const order = ordersDB[idx];
  if (localStorage.getItem('bh_access_token') && typeof window.apiRequest === 'function') {
    const { ok, data } = await window.apiRequest('POST', `/orders/${encodeURIComponent(orderId)}/cancel/`, {}, true);
    if (!ok) {
      showNotification(extractApiErrorMessage(data, 'Could not cancel order.'), 'error');
      return;
    }
    order.status = (data.order && data.order.status) || 'cancelled';
  } else {
    order.status = 'cancelled';
  }
  order.cancelledAt = Date.now();
  saveOrders();
  showNotification('Order cancelled.', 'success');
  renderOrdersModal();
  regenerateBookCards();
}

function openRefundModal(orderId) {
  const order = ordersDB.find(o => o.id === orderId);
  if (!order || !order.isOnlinePayment) return;
  const body = document.getElementById('refund-modal-body');
  if (!body) return;
  const isRefunded = String(order.status || '').toLowerCase() === 'refunded';
  body.innerHTML = `
    <div class="modal-header" style="margin-bottom:1rem;">
      <div class="section-kicker">REFUND STATUS</div>
      <h2 class="modal-title">Order #${escHtml(order.id)}</h2>
    </div>
    <div class="refund-banner">
      <div class="refund-banner-label">${isRefunded ? 'Refund Completed' : 'Refund Pending'}</div>
      <div class="refund-banner-amount">${formatINR(order.total)}</div>
      <div class="refund-banner-note">${isRefunded ? 'Confirmed refunded by store administrator.' : 'Refund status updates automatically once processed by BookHaven.'}</div>
    </div>
    <button type="button" class="submit-btn" style="margin-top:1.25rem;" onclick="closeRefundModal()">Close</button>`;
  ModalManager.open('refund-modal');
}
function closeRefundModal() { ModalManager.close('refund-modal'); }

// ---- Reviews ----
let reviewQueue = [];
let reviewIndex = 0;
let currentReviewData = { rating: 0, text: '' };
const starLabels = ['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent'];

function saveReviews() {
  try { localStorage.setItem('bookReviews', JSON.stringify(reviewsDB)); } catch (_) {}
}

function openReviewModal(purchasedBooks, triggerEl) {
  reviewQueue = purchasedBooks || [];
  reviewIndex = 0;
  currentReviewData = { rating: 0, text: '' };
  renderReviewStep();
  ModalManager.open('review-modal', triggerEl);
}
function closeReviewModal() { ModalManager.close('review-modal'); }

function advanceReviewQueue() {
  reviewIndex += 1;
  currentReviewData = { rating: 0, text: '' };
  renderReviewStep();
}
window.advanceReviewQueue = advanceReviewQueue;

function renderReviewStep() {
  const body = document.getElementById('review-modal-body');
  if (!body) return;
  if (reviewIndex >= reviewQueue.length) {
    body.innerHTML = `
      <div class="review-success">
        <h3>Thank You</h3>
        <p>Your feedback helps fellow readers discover worthwhile books. Submitted reviews appear once approved by moderation.</p>
        <button type="button" class="submit-btn" style="margin-top:1.5rem;" onclick="closeReviewModal();regenerateBookCards();">Back to Books</button>
      </div>`;
    return;
  }

  const book = reviewQueue[reviewIndex];
  const fb = generateEditorialCoverSvg(book.title, book.author, 'Books');
  const dots = Array.from({ length: reviewQueue.length }, (_, i) =>
    `<div class="review-step-dot ${i <= reviewIndex ? 'active' : ''}"></div>`).join('');

  body.innerHTML = `
    <div class="modal-header" style="margin-bottom:1rem;">
      <div class="section-kicker">READER FEEDBACK</div>
      <h2 class="modal-title">Rate Your Purchase</h2>
      <p style="color:var(--text-secondary);font-size:0.88rem;">Book ${reviewIndex + 1} of ${reviewQueue.length}</p>
    </div>
    <div class="review-steps">${dots}</div>
    <div class="review-book-row">
      <img class="review-book-thumb" src="${escHtml(book.image || fb)}" alt="${escHtml(book.title)}" onerror="this.onerror=null;this.src='${fb}'" />
      <div class="review-book-info">
        <div class="review-book-title">${escHtml(book.title)}</div>
        <div class="review-book-author">${escHtml(book.author)}</div>
      </div>
    </div>
    <div class="form-label">Your Rating</div>
    <div class="star-picker" id="star-picker">
      ${[1, 2, 3, 4, 5].map(n => `<button type="button" class="star" data-val="${n}" aria-label="${n} star${n > 1 ? 's' : ''}">★</button>`).join('')}
    </div>
    <div class="star-label" id="star-label">Select a star rating</div>
    <div class="form-group" style="margin-top:1rem;">
      <label class="form-label" for="review-text">Your Review (optional)</label>
      <textarea class="review-textarea" id="review-text" placeholder="Share what stood out to you..." maxlength="500">${escHtml(currentReviewData.text)}</textarea>
      <div class="char-counter"><span id="char-count">${currentReviewData.text.length}</span>/500</div>
    </div>
    <div class="review-nav">
      <button type="button" class="btn-secondary" onclick="skipReview()">Skip</button>
      <button type="button" class="btn-submit-review" id="submit-review-btn" onclick="submitReview(${Number(book.id) || 0})" disabled>Submit Review</button>
    </div>`;

  bindStarPicker();
  const ta = document.getElementById('review-text');
  if (ta) ta.addEventListener('input', (e) => {
    currentReviewData.text = e.target.value;
    const c = document.getElementById('char-count');
    if (c) c.textContent = String(e.target.value.length);
  });
}

function bindStarPicker() {
  const stars = document.querySelectorAll('#star-picker .star');
  stars.forEach(star => {
    star.addEventListener('mouseenter', () => {
      const val = Number(star.dataset.val);
      stars.forEach((s, i) => s.classList.toggle('hovered', i < val));
      const lbl = document.getElementById('star-label');
      if (lbl) lbl.textContent = starLabels[val] || '';
    });
    star.addEventListener('mouseleave', () => {
      stars.forEach(s => s.classList.remove('hovered'));
      const lbl = document.getElementById('star-label');
      if (lbl) lbl.textContent = currentReviewData.rating ? starLabels[currentReviewData.rating] : 'Select a star rating';
    });
    star.addEventListener('click', () => {
      currentReviewData.rating = Number(star.dataset.val);
      stars.forEach((s, i) => s.classList.toggle('selected', i < currentReviewData.rating));
      const lbl = document.getElementById('star-label');
      if (lbl) lbl.textContent = starLabels[currentReviewData.rating];
      const btn = document.getElementById('submit-review-btn');
      if (btn) btn.disabled = false;
    });
  });
}

function submitReview(bookId) {
  if (typeof window.submitReview === 'function' && window.submitReview !== submitReview) {
    return window.submitReview(bookId);
  }
  const ta = document.getElementById('review-text');
  const text = ta ? ta.value.trim().slice(0, 500) : '';
  if (currentReviewData.rating === 0) return showNotification('Please select a star rating.', 'error');
  const review = {
    id: Date.now(),
    user: currentUser ? currentUser.name.slice(0, 60) : 'Anonymous',
    rating: currentReviewData.rating,
    text,
    date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
  };
  if (!reviewsDB[bookId]) reviewsDB[bookId] = [];
  reviewsDB[bookId].unshift(review);
  saveReviews();
  advanceReviewQueue();
}

function skipReview() { advanceReviewQueue(); }

function regenerateBookCards() {
  const activeFilter = document.querySelector('.filter-pill.active');
  if (typeof window.fetchAndRenderBooks === 'function') {
    window.fetchAndRenderBooks(activeFilter ? activeFilter.dataset.category : 'all');
  }
}

async function showAllReviews(bookId) {
  const bid = Number(bookId);
  const book = await window.BookService.fetchOne(bid);
  const body = document.getElementById('review-modal-body');
  if (!body) return;
  if (!book) {
    body.innerHTML = `
      <div class="modal-header" style="margin-bottom:1rem;">
        <div class="section-kicker">READER REVIEWS</div>
        <h2 class="modal-title">Reviews Unavailable</h2>
      </div>
      <div style="text-align:center;padding:2rem 1rem;color:var(--text-secondary);">Could not load reviews for this title. Please check your connection and try again.</div>
      <button type="button" class="submit-btn" style="margin-top:1rem;" onclick="closeReviewModal()">Close</button>`;
    const modal = document.getElementById('review-modal');
    if (!modal || !modal.classList.contains('active')) ModalManager.open('review-modal');
    return;
  }
  const allReviews = reviewsDB[bid] || [];

  body.innerHTML = `
    <div class="modal-header" style="margin-bottom:1rem;">
      <div class="section-kicker">READER REVIEWS</div>
      <h2 class="modal-title">${escHtml(book.title)}</h2>
      <p style="color:var(--text-secondary);font-size:0.88rem;">by ${escHtml(book.author)}</p>
    </div>
    ${allReviews.length === 0
      ? `<div style="text-align:center;padding:2rem 1rem;color:var(--text-secondary);">No reader-submitted reviews have been published for this title yet.</div>`
      : `<div style="display:flex;flex-direction:column;gap:0.85rem;">
           ${allReviews.map(r => `
             <div class="book-review-item">
               <div class="review-item-header">
                 <div class="review-user-avatar">${escHtml((r.user || 'A').charAt(0).toUpperCase())}</div>
                 <div>
                   <div class="review-user-name">${escHtml(r.user || 'Anonymous')}</div>
                   <div class="review-date">${escHtml(r.date || '')}</div>
                 </div>
                 <div class="review-stars">${'★'.repeat(Math.min(5, r.rating || 0))}${'☆'.repeat(5 - Math.min(5, r.rating || 0))}</div>
               </div>
               ${r.text ? `<div class="review-text">${escHtml(r.text)}</div>` : ''}
             </div>`).join('')}
         </div>`}
    <button type="button" class="submit-btn" style="margin-top:1.5rem;" onclick="closeReviewModal()">Close</button>`;

  const modal = document.getElementById('review-modal');
  if (!modal || !modal.classList.contains('active')) {
    ModalManager.open('review-modal');
  }
}

// ---- Profile & Settings ----
function openProfileModal(triggerEl) {
  if (!currentUser) return openLogin('login', triggerEl);
  renderProfileModal();
  ModalManager.open('profile-modal', triggerEl);
}
function closeProfileModal() { ModalManager.close('profile-modal'); }

function renderProfileModal() {
  const body = document.getElementById('profile-modal-body');
  if (!body || !currentUser) return;
  const displayName = currentUser.name || currentUser.display_name || 'Reader';
  const initials = displayName.split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2) || 'R';
  const totalOrders = ordersDB.length;
  const totalBooks = ordersDB.reduce((sum, o) => sum + (o.books || []).reduce((s, b) => s + (Number(b.quantity) || 1), 0), 0);
  const totalReviews = typeof currentUser.reviews_count === 'number'
    ? currentUser.reviews_count
    : Object.values(reviewsDB).flat().filter(r => r.user === displayName).length;
  const memberSince = new Date(currentUser.date_joined || currentUser.signupDate || currentUser.loginDate || Date.now())
    .toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  body.innerHTML = `
    <div class="modal-header" style="margin-bottom:1.25rem;">
      <div class="section-kicker">PATRON PROFILE</div>
      <h2 class="modal-title">${escHtml(displayName)}</h2>
      <p style="color:var(--text-secondary);font-size:0.85rem;">Member since ${escHtml(memberSince)}</p>
    </div>
    <div class="profile-avatar-section">
      <div class="profile-avatar-big">${escHtml(initials)}</div>
      <div style="font-size:0.9rem;color:var(--text-secondary);">${escHtml(currentUser.email || '')}</div>
    </div>
    <div class="profile-stats">
      <div class="profile-stat"><span class="profile-stat-value">${totalOrders}</span><span class="profile-stat-label">Orders</span></div>
      <div class="profile-stat"><span class="profile-stat-value">${totalBooks}</span><span class="profile-stat-label">Books</span></div>
      <div class="profile-stat"><span class="profile-stat-value">${totalReviews}</span><span class="profile-stat-label">Reviews</span></div>
    </div>
    <button type="button" class="submit-btn" onclick="closeProfileModal();openSettingsModal();">Edit Account Preferences</button>`;
}

function openSettingsModal(triggerEl) {
  if (!currentUser) return openLogin('login', triggerEl);
  document.getElementById('settings-name').value = currentUser.name || '';
  document.getElementById('settings-email').value = currentUser.email || '';
  document.getElementById('settings-phone').value = currentUser.phone || '';
  document.getElementById('settings-address').value = currentUser.address || '';
  ModalManager.open('settings-modal', triggerEl);
}
function closeSettingsModal() { ModalManager.close('settings-modal'); }

function handleSettingsSave(e) {
  if (e) e.preventDefault();
  if (typeof window.handleSettingsSave === 'function' && window.handleSettingsSave !== handleSettingsSave) {
    return window.handleSettingsSave();
  }
  showNotification('Settings service unavailable — please reload the page.', 'error');
}

// ---- Wishlist Modal ----
window.renderWishlistItems = function () {
  const body = document.getElementById('wishlist-body');
  if (!body) return;
  const wList = window.wishlist || [];
  if (!wList.length) {
    body.innerHTML = '<div style="text-align:center;color:var(--text-secondary);padding:2rem;">Your wishlist is empty.</div>';
    return;
  }
  body.innerHTML = `<div class="wishlist-grid">${wList.map(item => {
    const b = item.book_details || item;
    const fb = generateEditorialCoverSvg(b.title, b.author, b.category);
    const coverImg = b.image || b.image_url || fb;
    const safeId = Number(b.id) || 0;
    const isHidden = b.is_active === false;
    const outOfStock = typeof b.stock === 'number' && b.stock <= 0;
    const hasEbook = Boolean(b.is_ebook ?? b.ebook);
    const btnFmt = outOfStock && hasEbook ? 'ebook' : 'physical';
    const btnLabel = isHidden ? 'Unavailable' : (outOfStock ? (hasEbook ? 'Buy eBook' : 'Out of Stock') : 'Add to Bag');
    const disabledAttr = (isHidden || (outOfStock && !hasEbook)) ? 'disabled' : '';
    return `
      <div class="wishlist-item">
        <button type="button" class="wishlist-btn" data-wishlist-book="${safeId}" aria-label="Remove from wishlist">♥</button>
        <img src="${escHtml(coverImg)}" alt="${escHtml(b.title)}" onerror="this.onerror=null;this.src='${fb}'" />
        <div class="wishlist-item-title" title="${escHtml(b.title)}">${escHtml(b.title)}</div>
        <div class="wishlist-item-author">${escHtml(b.author)}</div>
        <button type="button" class="btn btn-primary btn-full" style="padding:0.4rem;font-size:0.78rem;" ${disabledAttr} onclick="addToCart(${safeId}, '${btnFmt}')">${btnLabel}</button>
      </div>`;
  }).join('')}</div>`;
};

async function openWishlistModal(triggerEl) {
  if (!currentUser) return openLogin('login', triggerEl);
  if (typeof window.syncWishlistFromServer === 'function') await window.syncWishlistFromServer();
  window.renderWishlistItems();
  ModalManager.open('wishlist-modal', triggerEl);
}
function closeWishlistModal() { ModalManager.close('wishlist-modal'); }

// ---- Journal Essay Reader Modal ----
const JOURNAL_ESSAYS = [
  {
    kicker: 'READING GUIDE',
    title: 'What to Read When You Need a Fresh Start',
    meta: 'October 2026 • 6 min read',
    category: 'Self-Help',
    paragraphs: [
      'A meaningful reset rarely begins with dramatic declarations. More often, it starts quietly—with a single hour set aside in the morning and a book that asks better questions than yesterday’s routine.',
      'Begin with Atomic Habits to examine the friction inside your daily environment, then pair it with Deep Work to reclaim uninterrupted attention. Both rewards come from subtraction rather than volume.',
      'When you are ready for perspective beyond productivity, reach for The Alchemist or Sapiens—reminding yourself that reinvention is as much about curiosity as discipline.',
    ],
  },
  {
    kicker: 'PHILOSOPHY',
    title: '7 Books That Will Radically Shift How You Think',
    meta: 'September 2026 • 8 min read',
    category: 'Business',
    paragraphs: [
      'The best non-fiction operates like a new optical lens: once you have read it, familiar conversations, markets, and choices reveal patterns you simply could not see before.',
      'Thinking, Fast and Slow dismantles overconfidence in snap judgments, while Psychology of Money reveals why temperament outlasts raw intelligence over long horizons.',
      'Pair those foundations with Zero to One and A Brief History of Time to stretch both practical strategy and cosmic imagination.',
    ],
  },
  {
    kicker: 'CLASSIC LITERATURE',
    title: 'The Underrated Classics Truly Worth Re-Reading',
    meta: 'August 2026 • 5 min read',
    category: 'Classics',
    paragraphs: [
      'Books assigned in school often arrive years before we have lived enough to recognize their quiet humor, heartbreak, or political urgency.',
      'Returning to 1984, Brave New World, or The Great Gatsby as an adult feels like discovering a completely different edition—the prose has not moved, but you have.',
      'Read slowly, underline freely, and notice which line stops you twice.',
    ],
  },
];

function openEssayModal(essayIdx, triggerEl = null) {
  const essay = JOURNAL_ESSAYS[Number(essayIdx)] || JOURNAL_ESSAYS[0];
  const body = document.getElementById('essay-modal-body');
  if (!body || !essay) return;
  body.innerHTML = `
    <div class="section-kicker">${escHtml(essay.kicker)}</div>
    <h2 class="modal-title" id="essay-modal-title">${escHtml(essay.title)}</h2>
    <div class="journal-meta" style="margin:0.4rem 0 1.25rem 0;">${escHtml(essay.meta)}</div>
    <div class="essay-body-copy">
      ${essay.paragraphs.map(p => `<p>${escHtml(p)}</p>`).join('')}
    </div>
    <div style="margin-top:1.75rem;display:flex;gap:0.75rem;flex-wrap:wrap;">
      <button type="button" class="btn btn-editorial-primary" id="essay-browse-btn" data-category="${escHtml(essay.category)}">Browse ${escHtml(essay.category)} Books</button>
      <button type="button" class="btn btn-outline" data-close-modal>Close</button>
    </div>`;
  const browseBtn = document.getElementById('essay-browse-btn');
  if (browseBtn) {
    browseBtn.addEventListener('click', () => {
      ModalManager.close('essay-modal');
      const pill = document.querySelector(`.filter-pill[data-category="${essay.category}"]`);
      if (pill) pill.click();
      document.getElementById('books')?.scrollIntoView({ behavior: 'smooth' });
    });
  }
  ModalManager.open('essay-modal', triggerEl);
}
window.openEssayModal = openEssayModal;

// ---- Quick View ----
const QV_DESCRIPTIONS = {
  Classics: 'A timeless masterpiece that has shaped literature and culture for generations.',
  'Self-Help': 'A practical guide packed with strategies to sharpen focus and build durable habits.',
  Fiction: 'An immersive story rich with atmosphere, unforgettable characters, and narrative drive.',
  Mystery: 'A gripping page-turner layered with twists that keep you guessing to the final page.',
  'Sci-Fi': 'A visionary journey through speculative worlds, science, and human imagination.',
  Biography: 'An intimate portrait of an extraordinary life, defining choices, and lasting legacy.',
  Business: 'Frameworks, case studies, and durable lessons for builders and leaders.',
};

let _qvBook = null;
let _qvFmt = 'physical';
let _qvQty = 1;
let qvReqSeq = 0;

async function showQuickView(bookId, triggerEl) {
  const seq = ++qvReqSeq;
  const book = await window.BookService.fetchOne(bookId);
  if (seq !== qvReqSeq) return;
  if (!book) { showNotification('Could not load book details.', 'error'); return; }
  _qvBook = book;
  _qvQty = 1;
  const outOfStock = typeof book.stock === 'number' && book.stock <= 0;
  _qvFmt = (outOfStock && book.ebook) ? 'ebook' : 'physical';

  const desc = (book.description && book.description.trim()) || QV_DESCRIPTIONS[book.category] || QV_DESCRIPTIONS.Classics;
  const ebookPrice = book.ebookPrice ?? Math.round((book.price || 0) * 0.6);
  const totalReviews = (Number(book.reviews) || 0).toLocaleString();
  const availabilityText = outOfStock
    ? (book.ebook ? 'Print out of stock · eBook available' : 'Out of Stock')
    : (book.stock <= 5 ? `Only ${book.stock} left in stock` : 'In Stock');
  const maxQty = _qvFmt === 'physical' ? Math.max(1, book.stock || 1) : 99;
  const fallbackSvg = generateEditorialCoverSvg(book.title, book.author, book.category);

  const body = document.getElementById('quick-view-body');
  if (!body) return;
  body.innerHTML = `
    <div class="qv-body">
      <div class="qv-cover-side">
        <img class="qv-cover-img" src="${escHtml(book.image || fallbackSvg)}" alt="${escHtml(book.title)}"
             onload="if(this.naturalWidth<=1||this.naturalHeight<=1){this.onerror=null;this.onload=null;this.src='${fallbackSvg}';}"
             onerror="this.onerror=null;this.onload=null;this.src='${fallbackSvg}';" />
      </div>
      <div class="qv-details-side">
        <div class="qv-badge-row">
          ${book.badge ? `<span class="qv-badge">${escHtml(book.badge)}</span>` : ''}
          <span class="qv-badge">${escHtml(book.category)}</span>
          ${book.ebook ? '<span class="qv-badge">eBook</span>' : ''}
        </div>
        <h2 class="qv-title" id="qv-title">${escHtml(book.title)}</h2>
        <div class="qv-author">by ${escHtml(book.author)}</div>
        <div class="qv-rating-row">
          <span class="qv-stars">${'★'.repeat(Math.round(book.rating || 4))}${'☆'.repeat(5 - Math.round(book.rating || 4))}</span>
          <span class="qv-rating-num">${Number(book.rating || 4).toFixed(1)}</span>
          <button type="button" class="qv-reviews-link" onclick="showAllReviews(${book.id})">${totalReviews} reviews</button>
        </div>
        <div class="qv-divider"></div>
        <p class="qv-desc">${escHtml(desc)}</p>
        <dl class="qv-metadata-grid">
          <div class="qv-meta-item"><dt>Category</dt><dd>${escHtml(book.category)}</dd></div>
          <div class="qv-meta-item"><dt>Format</dt><dd>${book.ebook ? 'Physical + eBook' : 'Physical Only'}</dd></div>
          <div class="qv-meta-item"><dt>Availability</dt><dd>${escHtml(availabilityText)}</dd></div>
        </dl>
        <div class="qv-format-toggles">
          <button type="button" class="qv-fmt-toggle ${_qvFmt === 'physical' ? 'selected' : ''}" id="qv-fmt-physical" ${outOfStock ? 'disabled' : ''} onclick="selectQVFormat('physical')">
            <span class="qv-fmt-name">Physical${outOfStock ? ' (Sold Out)' : ''}</span>
            <span class="qv-fmt-price">${formatINR(book.price)}</span>
          </button>
          ${book.ebook ? `
            <button type="button" class="qv-fmt-toggle ${_qvFmt === 'ebook' ? 'selected' : ''}" id="qv-fmt-ebook" onclick="selectQVFormat('ebook')">
              <span class="qv-fmt-name">eBook</span>
              <span class="qv-fmt-price">${formatINR(ebookPrice)}</span>
            </button>` : ''}
        </div>
        <div class="qv-qty-row">
          <label for="qv-qty-input" class="qv-qty-label">Quantity</label>
          <div class="qv-qty-controls">
            <button type="button" class="qv-qty-btn" onclick="changeQVQuantity(-1)" aria-label="Decrease quantity">−</button>
            <input type="number" id="qv-qty-input" class="qv-qty-input" value="1" min="1" max="${maxQty}" readonly />
            <button type="button" class="qv-qty-btn" onclick="changeQVQuantity(1)" aria-label="Increase quantity">+</button>
          </div>
        </div>
        <button type="button" class="btn btn-editorial-primary btn-full" id="qv-add-btn" ${outOfStock && !book.ebook ? 'disabled' : ''} onclick="qvAddToCart(${book.id})">
          ${outOfStock && !book.ebook ? 'Out of Stock' : 'Add to Bag'}
        </button>
      </div>
    </div>`;
  ModalManager.open('quick-view-modal', triggerEl);
}

function selectQVFormat(fmt) {
  if (!_qvBook) return;
  if (fmt === 'physical' && _qvBook.stock <= 0) return;
  _qvFmt = fmt;
  document.getElementById('qv-fmt-physical')?.classList.toggle('selected', fmt === 'physical');
  document.getElementById('qv-fmt-ebook')?.classList.toggle('selected', fmt === 'ebook');
  const input = document.getElementById('qv-qty-input');
  if (input) {
    const max = fmt === 'physical' ? Math.max(1, _qvBook.stock || 1) : 99;
    input.max = String(max);
    if (Number(input.value) > max) input.value = String(max);
    _qvQty = Number(input.value);
  }
}

function changeQVQuantity(delta) {
  const input = document.getElementById('qv-qty-input');
  if (!input) return;
  const max = Number(input.max) || 99;
  const val = Math.max(1, Math.min(max, (parseInt(input.value, 10) || 1) + delta));
  input.value = String(val);
  _qvQty = val;
}

function qvAddToCart(bookId) {
  const id = bookId || (_qvBook && _qvBook.id);
  if (!id) return;
  addToCart(id, _qvFmt, _qvQty);
}

function closeQuickView() { ModalManager.close('quick-view-modal'); }

window.showQuickView = showQuickView;
window.openQuickView = showQuickView;
window.closeQuickView = closeQuickView;
window.selectQVFormat = selectQVFormat;
window.changeQVQuantity = changeQVQuantity;
window.qvAddToCart = qvAddToCart;
window.handleSettingsSave = handleSettingsSave;
window.submitReview = submitReview;
window.showAllReviews = showAllReviews;
window.openWishlistModal = openWishlistModal;

// ---- Scroll Reveal ----
function observeBookCards() {
  const cards = document.querySelectorAll('.book-card:not(.visible)');
  if (!cards.length) return;
  setTimeout(() => {
    document.querySelectorAll('.book-card:not(.visible)').forEach(c => c.classList.add('visible'));
  }, 1200);
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        setTimeout(() => entry.target.classList.add('visible'), i * 60);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.05, rootMargin: '180px 0px' });
  cards.forEach(card => observer.observe(card));
}

// ---- Cinematic Intro ----
function initCinematicIntro() {
  const overlay = document.getElementById('intro-overlay');
  const video = document.getElementById('intro-video');
  const skipBtn = document.getElementById('skip-intro-btn');
  const replayBtn = document.getElementById('replay-intro-btn');
  if (!overlay || !video) return;

  let dismissTimer = null;
  let hideTimer = null;
  function dismissIntro() {
    if (dismissTimer) { clearTimeout(dismissTimer); dismissTimer = null; }
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
    overlay.classList.add('fade-out');
    try { video.pause(); } catch (_) {}
    sessionStorage.setItem('bookhaven_intro_seen', 'true');
    hideTimer = setTimeout(() => { hideTimer = null; overlay.style.display = 'none'; unlockBodyScrollIfIdle(); }, 750);
  }

  video.addEventListener('ended', () => setTimeout(dismissIntro, 500));
  video.addEventListener('error', dismissIntro);

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced || sessionStorage.getItem('bookhaven_intro_seen')) {
    overlay.style.display = 'none';
  } else {
    video.currentTime = 0;
    const playPromise = video.play();
    if (playPromise !== undefined) playPromise.catch(dismissIntro);
    dismissTimer = setTimeout(dismissIntro, 10500);
  }

  if (skipBtn) skipBtn.addEventListener('click', (e) => { e.preventDefault(); dismissIntro(); });
  if (replayBtn) {
    replayBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (dismissTimer) { clearTimeout(dismissTimer); dismissTimer = null; }
      if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
      overlay.style.display = 'flex';
      overlay.classList.remove('fade-out');
      lockBodyScroll();
      video.currentTime = 0;
      video.play().catch(dismissIntro);
      dismissTimer = setTimeout(dismissIntro, 10500);
    });
  }
  window.replayIntro = () => replayBtn?.click();
}

// ---- Debounced Search Modal (with race guard & focus restore) ----
let searchTriggerEl = null;
function initSearchModal() {
  const modal = document.getElementById('search-modal');
  const trigger = document.getElementById('search-trigger-btn');
  const closeBtn = document.getElementById('search-modal-close');
  const backdrop = document.getElementById('search-modal-backdrop');
  const input = document.getElementById('global-search-input');
  const resultsList = document.getElementById('search-results-list');
  const heading = document.getElementById('search-results-heading');
  const tags = document.querySelectorAll('.search-tag');
  if (!modal || !input) return;

  let searchSeq = 0;
  let debounceTimer = null;

  function openSearch() {
    searchTriggerEl = document.activeElement;
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    lockBodyScroll();
    setTimeout(() => input.focus(), 100);
    renderSearchResults(input.value.trim());
    if (typeof window.refreshBooksData === 'function') {
      window.refreshBooksData().then(() => {
        if (modal.classList.contains('active')) renderSearchResults(input.value.trim());
      }).catch(() => {});
    }
  }

  function closeSearch() {
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    input.value = '';
    unlockBodyScrollIfIdle();
    if (searchTriggerEl && typeof searchTriggerEl.focus === 'function') {
      try { searchTriggerEl.focus(); } catch (_) {}
      searchTriggerEl = null;
    }
  }
  window.closeSearchModal = closeSearch;

  if (trigger) trigger.addEventListener('click', openSearch);
  if (closeBtn) closeBtn.addEventListener('click', closeSearch);
  if (backdrop) backdrop.addEventListener('click', closeSearch);

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (modal.classList.contains('active')) closeSearch();
      else openSearch();
    }
  });

  input.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    const val = input.value.trim();
    debounceTimer = setTimeout(() => renderSearchResults(val), 250);
  });

  tags.forEach(tag => {
    tag.addEventListener('click', () => {
      input.value = tag.dataset.query || '';
      renderSearchResults(input.value.trim());
    });
  });

  async function renderSearchResults(query) {
    if (!resultsList) return;
    const seq = ++searchSeq;
    if (heading) heading.textContent = query ? `Results for "${query}"` : 'Suggested Books';
    const matched = await window.BookService.fetchAll(query ? { search: query } : {});
    if (seq !== searchSeq) return;
    if (!matched || matched.length === 0) {
      resultsList.innerHTML = `<div style="padding:1.5rem;text-align:center;color:var(--text-muted);font-size:0.9rem;">No volumes found matching "${escHtml(query)}".</div>`;
      return;
    }
    resultsList.innerHTML = matched.slice(0, 6).map(b => {
      const fallbackSvg = generateEditorialCoverSvg(b.title, b.author, b.category);
      return `
        <div class="search-result-row" onclick="window.closeSearchModal();openQuickView(${Number(b.id) || 0});">
          <img src="${escHtml(b.image || fallbackSvg)}" alt="${escHtml(b.title)}" class="search-result-thumb" loading="lazy"
               onload="if(this.naturalWidth<=1||this.naturalHeight<=1){this.onerror=null;this.onload=null;this.src='${fallbackSvg}';}"
               onerror="this.onerror=null;this.onload=null;this.src='${fallbackSvg}';" />
          <div class="search-result-details">
            <div class="search-result-title">${escHtml(b.title)}</div>
            <div class="search-result-author">${escHtml(b.author)} • ${escHtml(b.category || 'Books')}</div>
          </div>
          <div class="search-result-price">${formatINR(b.price)}</div>
        </div>`;
    }).join('');
  }
}

// ---- Bestsellers, New Arrivals, Carousel, Mobile Drawer ----
function renderBestsellers(tab = 'all') {
  const container = document.getElementById('bestsellers-container');
  if (!container) return;
  const allBooks = window.books || [];
  const list = tab === 'all' ? allBooks : allBooks.filter(b => b.category === tab);
  container.innerHTML = list.slice(0, 8).map(b => buildBookCard(b)).join('');
  observeBookCards();
}

function initBestsellerTabs() {
  const tabs = document.querySelectorAll('.bestseller-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      renderBestsellers(tab.dataset.bestsellerTab);
    });
  });
}

function renderNewArrivals() {
  const container = document.getElementById('new-arrivals-container');
  if (!container) return;
  const fresh = [...(window.books || [])].sort((a, b) => a.id - b.id).slice(-8).reverse();
  container.innerHTML = fresh.map(b => buildBookCard(b)).join('');
  observeBookCards();
}

function initTrendingCarousel() {
  const wrap = document.querySelector('.trending-carousel-wrap');
  const prevBtn = document.getElementById('trending-prev');
  const nextBtn = document.getElementById('trending-next');
  if (!wrap || !prevBtn || !nextBtn) return;
  prevBtn.addEventListener('click', () => wrap.scrollBy({ left: -340, behavior: 'smooth' }));
  nextBtn.addEventListener('click', () => wrap.scrollBy({ left: 340, behavior: 'smooth' }));
}

function initMobileDrawer() {
  const toggle = document.getElementById('mobile-nav-toggle');
  const drawer = document.getElementById('mobile-nav-drawer');
  const closeBtn = document.getElementById('mobile-nav-close');
  const backdrop = document.getElementById('drawer-backdrop');
  if (!toggle || !drawer) return;

  function openDrawer() {
    drawer.classList.add('active');
    backdrop?.classList.add('active');
    lockBodyScroll();
  }
  function closeDrawer() {
    drawer.classList.remove('active');
    backdrop?.classList.remove('active');
    unlockBodyScrollIfIdle();
  }
  window.closeMobileDrawer = closeDrawer;

  toggle.addEventListener('click', openDrawer);
  closeBtn?.addEventListener('click', closeDrawer);
  backdrop?.addEventListener('click', closeDrawer);
  drawer.querySelectorAll('a').forEach(a => a.addEventListener('click', closeDrawer));
}

function initCategoryCards() {
  document.querySelectorAll('.category-card[data-category]').forEach(card => {
    card.addEventListener('click', () => {
      const cat = card.dataset.category;
      const pill = document.querySelector(`.filter-pill[data-category="${cat}"]`);
      if (pill) pill.click();
      else if (typeof window.fetchAndRenderBooks === 'function') window.fetchAndRenderBooks(cat);
      document.getElementById('books')?.scrollIntoView({ behavior: 'smooth' });
    });
  });
  document.getElementById('filter-ebook-btn')?.addEventListener('click', () => {
    const pill = document.querySelector('.filter-pill[data-ebook-filter]');
    if (pill) pill.click();
    document.getElementById('books')?.scrollIntoView({ behavior: 'smooth' });
  });
}

// Prevent Cart Drawer wheel scroll from bleeding into the background page
function initCartScrollContainment() {
  const overlay = document.getElementById('cart-modal');
  if (!overlay) return;
  overlay.addEventListener('wheel', (e) => {
    const itemsEl = e.target.closest('.cart-drawer-items');
    if (!itemsEl) {
      e.preventDefault();
      return;
    }
    const atTop = itemsEl.scrollTop <= 0 && e.deltaY < 0;
    const atBottom = itemsEl.scrollTop + itemsEl.clientHeight >= itemsEl.scrollHeight - 1 && e.deltaY > 0;
    if (atTop || atBottom) e.preventDefault();
  }, { passive: false });
}

// ---- Main Event Wiring ----
document.addEventListener('DOMContentLoaded', () => {
  try {
    const savedUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
    if (savedUser && (savedUser.name || savedUser.email)) {
      currentUser = savedUser;
      window.currentUser = savedUser;
      updateUIForLoggedInUser();
    } else {
      updateUIForLoggedOutUser();
    }
  } catch (_) {
    localStorage.removeItem('currentUser');
    updateUIForLoggedOutUser();
  }

  document.querySelectorAll('.filter-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const cat = btn.dataset.category || 'all';
      if (typeof window.fetchAndRenderBooks === 'function') window.fetchAndRenderBooks(cat);
    });
  });

  function handleBookContainerClick(e) {
    const card = e.target.closest('.book-card');
    if (!card) return;
    const id = Number(card.getAttribute('data-id'));
    const fmtBtn = e.target.closest('[data-fmt]');
    if (fmtBtn) {
      e.stopPropagation();
      const clickedFmt = fmtBtn.dataset.fmt;
      card.querySelectorAll('.format-btn').forEach(b => b.classList.remove('selected'));
      fmtBtn.classList.add('selected');
      const b = (window.books || []).find(bk => bk.id === id);
      if (b) {
        const priceEl = card.querySelector('.book-card-price, .book-price');
        if (priceEl) priceEl.textContent = formatINR(clickedFmt === 'ebook' ? (b.ebookPrice ?? Math.round(b.price * 0.6)) : b.price);
        const addBtnEl = card.querySelector('[data-add-to-cart]');
        if (addBtnEl) {
          const soldOut = clickedFmt === 'physical' && b.stock <= 0;
          addBtnEl.disabled = soldOut;
          addBtnEl.textContent = soldOut ? 'Out of Stock' : 'Add to Bag';
        }
      }
      return;
    }
    const qvBtn = e.target.closest('[data-quick-view]');
    if (qvBtn) { e.stopPropagation(); showQuickView(id, qvBtn); return; }
    const addBtn = e.target.closest('[data-add-to-cart]');
    if (addBtn) {
      e.stopPropagation();
      const selectedFmtBtn = card.querySelector('.format-btn.selected');
      const b = (window.books || []).find(bk => bk.id === id);
      let fmt = selectedFmtBtn ? selectedFmtBtn.dataset.fmt : 'physical';
      if (!selectedFmtBtn && b && b.stock <= 0 && b.ebook) fmt = 'ebook';
      addToCart(id, fmt, 1);
      return;
    }
    const wBtn = e.target.closest('.wishlist-btn, .book-wishlist-btn');
    if (wBtn) {
      e.stopPropagation();
      if (window.toggleWishlist) window.toggleWishlist(Number(wBtn.dataset.wishlistBook || id));
      return;
    }
    const revBtn = e.target.closest('[data-see-reviews]');
    if (revBtn) { e.stopPropagation(); showAllReviews(Number(revBtn.dataset.seeReviews || id)); }
  }

  ['books-container', 'bestsellers-container', 'new-arrivals-container', 'ebooks-container'].forEach(cid => {
    document.getElementById(cid)?.addEventListener('click', handleBookContainerClick);
  });

  document.getElementById('trending-container')?.addEventListener('click', (e) => {
    const qvBtn = e.target.closest('[data-quick-view]');
    if (qvBtn) {
      const card = qvBtn.closest('.trending-card, .trending-card-ranked');
      const id = card ? Number(card.getAttribute('data-id')) : Number(qvBtn.dataset.id);
      if (id) showQuickView(id, qvBtn);
      return;
    }
    const btn = e.target.closest('[data-add-trending]');
    if (btn) {
      e.stopPropagation();
      addToCart(Number(btn.dataset.addTrending), btn.dataset.trendingFmt || 'physical', 1);
    }
  });

  document.querySelectorAll('.journal-read-more[data-essay-id]').forEach(btn => {
    btn.addEventListener('click', () => openEssayModal(btn.dataset.essayId, btn));
  });

  document.getElementById('login-btn')?.addEventListener('click', (e) => { e.preventDefault(); openLogin('login', e.currentTarget); });
  document.getElementById('cart-btn')?.addEventListener('click', (e) => { e.preventDefault(); openCart(e.currentTarget); });
  document.getElementById('checkout-btn')?.addEventListener('click', checkout);
  document.getElementById('cart-apply-coupon-btn')?.addEventListener('click', () => {
    applyCouponCode(document.getElementById('cart-coupon-input')?.value || '');
  });
  document.getElementById('cart-coupon-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyCouponCode(e.currentTarget.value || '');
    }
  });
  document.getElementById('user-avatar')?.addEventListener('click', toggleUserMenu);
  document.getElementById('logout-btn')?.addEventListener('click', (e) => {
    e.preventDefault();
    (window.handleLogout || handleLogout)();
  });

  document.getElementById('login-form')?.addEventListener('submit', handleLogin);
  document.getElementById('signup-form')?.addEventListener('submit', handleSignup);
  document.getElementById('to-signup')?.addEventListener('click', (e) => { e.preventDefault(); switchAuthTab('signup'); });
  document.getElementById('to-login')?.addEventListener('click', (e) => { e.preventDefault(); switchAuthTab('login'); });
  document.getElementById('forgot-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    showNotification('Password reset emails require an SMTP server in production.', 'info');
  });

  document.querySelectorAll('[data-action]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const action = el.dataset.action;
      closeUserMenu();
      if (action === 'orders') openOrdersModal();
      else if (action === 'profile') openProfileModal();
      else if (action === 'wishlist') openWishlistModal();
      else if (action === 'settings') openSettingsModal();
    });
  });

  document.getElementById('settings-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    (window.handleSettingsSave || handleSettingsSave)(e);
  });

  document.getElementById('wishlist-btn-header')?.addEventListener('click', () => openWishlistModal());
  document.getElementById('wishlist-body')?.addEventListener('click', (e) => {
    const wBtn = e.target.closest('.wishlist-btn');
    if (wBtn && window.toggleWishlist) {
      e.stopPropagation();
      window.toggleWishlist(Number(wBtn.dataset.wishlistBook));
    }
  });

  document.addEventListener('click', (e) => {
    const userMenu = document.getElementById('user-menu');
    const userAvatar = document.getElementById('user-avatar');
    if (userMenu && userAvatar && !userAvatar.contains(e.target) && !userMenu.contains(e.target)) {
      userMenu.classList.remove('active');
    }
    if (e.target.classList.contains('modal-backdrop') || e.target.classList.contains('cart-drawer-backdrop')) {
      const m = e.target.closest('.modal, .cart-drawer-overlay');
      if (m && m.id) ModalManager.close(m.id);
      return;
    }
    const closeBtn = e.target.closest('.close-modal, [data-close-modal], .cart-drawer-close');
    if (closeBtn && !closeBtn.classList.contains('modal-backdrop') && !closeBtn.classList.contains('cart-drawer-backdrop')) {
      const m = closeBtn.closest('.modal, .cart-drawer-overlay');
      if (m && m.id) {
        e.preventDefault();
        e.stopPropagation();
        ModalManager.close(m.id);
      }
    }
  });

  // Single global Escape handler (closes search, drawer, then active modal)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const sm = document.getElementById('search-modal');
      if (sm && sm.classList.contains('active')) { window.closeSearchModal?.(); return; }
      const drawer = document.getElementById('mobile-nav-drawer');
      if (drawer && drawer.classList.contains('active')) { window.closeMobileDrawer?.(); return; }
      if (ModalManager.activeModal) ModalManager.close(ModalManager.activeModal.id);
    }
  });

  initCinematicIntro();
  initSearchModal();
  initBestsellerTabs();
  initTrendingCarousel();
  initMobileDrawer();
  initCategoryCards();
  initCartScrollContainment();
});

window.addEventListener('scroll', () => {
  const header = document.querySelector('header');
  if (header) header.classList.toggle('header-scrolled', window.scrollY > 40);
});
