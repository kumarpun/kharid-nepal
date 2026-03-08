export function getToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('kharid-nepal-token');
}

export function getRefreshToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('kharid-nepal-refresh-token');
}

export function setTokens(accessToken, refreshToken) {
  localStorage.setItem('kharid-nepal-token', accessToken);
  localStorage.setItem('kharid-nepal-refresh-token', refreshToken);
}

export function clearTokens() {
  localStorage.removeItem('kharid-nepal-token');
  localStorage.removeItem('kharid-nepal-refresh-token');
}

export function getUser() {
  const token = getToken();
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    if (payload.exp * 1000 < Date.now()) {
      clearTokens();
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function isTokenExpiringSoon() {
  const token = getToken();
  if (!token) return false;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return (payload.exp * 1000 - Date.now()) < 60000;
  } catch {
    return false;
  }
}

export async function refreshAccessToken() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;

  try {
    const res = await fetch('/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) {
      clearTokens();
      return false;
    }
    const data = await res.json();
    setTokens(data.accessToken, data.refreshToken);
    window.dispatchEvent(new Event('auth-updated'));
    return true;
  } catch {
    clearTokens();
    return false;
  }
}

export async function authFetch(url, options = {}) {
  if (isTokenExpiringSoon()) {
    await refreshAccessToken();
  }

  const token = getToken();
  const headers = {
    ...options.headers,
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
  }

  const res = await fetch(url, { ...options, headers });

  if (res.status === 401) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      headers['Authorization'] = `Bearer ${getToken()}`;
      return fetch(url, { ...options, headers });
    }
  }

  return res;
}
