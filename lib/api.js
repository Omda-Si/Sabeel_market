function apiBase() {
  if (typeof window !== 'undefined') return '';
  return process.env.API_PROXY_TARGET || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000';
}

export function getApiUrl() {
  return apiBase();
}

export function friendlyError(error, locale = 'ar') {
  const message = error?.message || '';
  if (
    !message ||
    message === 'Request failed' ||
    message === 'Failed to fetch' ||
    message === 'Too many requests. Try again later.'
  ) {
    return locale === 'en'
      ? 'We could not load this content just now. Please try again.'
      : 'تعذر تحميل هذا المحتوى الآن. حاول مرة أخرى.';
  }
  return message;
}

export function getToken() {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('sabeel_access');
}

export function getRefreshToken() {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('sabeel_refresh');
}

export function getGuestToken() {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('sabeel_guest');
}

export function setGuestToken(token) {
  if (!token || typeof window === 'undefined') return;
  window.localStorage.setItem('sabeel_guest', token);
}

export function saveSession(session) {
  window.localStorage.setItem('sabeel_access', session.accessToken);
  window.localStorage.setItem('sabeel_refresh', session.refreshToken);
  window.localStorage.setItem('sabeel_user', JSON.stringify(session.user));
}

export function clearSession() {
  window.localStorage.removeItem('sabeel_access');
  window.localStorage.removeItem('sabeel_refresh');
  window.localStorage.removeItem('sabeel_user');
}

export function readStoredUser() {
  if (typeof window === 'undefined') return null;
  try {
    return JSON.parse(window.localStorage.getItem('sabeel_user') || 'null');
  } catch {
    return null;
  }
}

async function parse(response) {
  const text = await response.text();
  let data = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = {};
    }
  }
  if (!response.ok) {
    const fallback =
      response.status === 429
        ? 'Too many requests. Try again later.'
        : text && !text.startsWith('<')
          ? text.slice(0, 180)
          : 'Request failed';
    const error = new Error(data?.error?.message || fallback);
    error.status = response.status;
    error.details = data?.error;
    throw error;
  }
  return data;
}

let refreshInFlight = null;

async function refreshAccessToken() {
  if (typeof window === 'undefined') return null;
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return null;
    try {
      const response = await fetch(`${apiBase()}/api/v1/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
        cache: 'no-store',
      });
      const data = await parse(response);
      if (!data?.accessToken || !data?.refreshToken || !data?.user) return null;
      saveSession(data);
      return data.accessToken;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

export async function api(path, { method = 'GET', body, token, guest, headers } = {}) {
  const requestHeaders = { ...(headers || {}) };
  if (
    body &&
    !(body instanceof Blob) &&
    !(body instanceof ArrayBuffer) &&
    !(body instanceof Uint8Array)
  ) {
    requestHeaders['Content-Type'] = 'application/json';
  }
  const access = token === undefined ? getToken() : token;
  if (access) requestHeaders.Authorization = `Bearer ${access}`;
  const guestToken = guest === undefined ? getGuestToken() : guest;
  if (guestToken) requestHeaders['X-Guest-Token'] = guestToken;

  const requestBody =
    body && requestHeaders['Content-Type'] === 'application/json' ? JSON.stringify(body) : body;

  let response = await fetch(`${apiBase()}${path}`, {
    method,
    headers: requestHeaders,
    body: requestBody,
    cache: 'no-store',
  });

  if (response.status === 401 && token === undefined && access) {
    const nextAccess = await refreshAccessToken();
    if (nextAccess) {
      requestHeaders.Authorization = `Bearer ${nextAccess}`;
      response = await fetch(`${apiBase()}${path}`, {
        method,
        headers: requestHeaders,
        body: requestBody,
        cache: 'no-store',
      });
    }
  }

  const data = await parse(response);
  if (data?.cart?.guestToken) setGuestToken(data.cart.guestToken);
  return data;
}

export function formatSar(halalas, locale = 'ar') {
  const value = (Number(halalas) || 0) / 100;
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-SA' : 'en-SA', {
    style: 'currency',
    currency: 'SAR',
    maximumFractionDigits: 2,
  }).format(value);
}

export function t(locale, ar, en) {
  return locale === 'en' ? en : ar;
}
