import { jwtDecode } from 'jwt-decode';

export const GOOGLE_REDIRECT_KEY = 'pokecircuit_google_redirect';

export function safeLoginRedirect(redirect, fallback = '/') {
  if (typeof redirect !== 'string' || !/^\/(?![\\/])/.test(redirect) || /[\\\s]/.test(redirect)) {
    return fallback;
  }

  const path = redirect.split(/[?#]/, 1)[0].replace(/\/+$/, '').toLowerCase();
  return ['/login', '/auth/callback'].includes(path) ? fallback : redirect;
}

export async function getCookieSession(api, baseUrl) {
  try {
    const { data: user } = await api.get(`${baseUrl}auth/me`, {
      withCredentials: true,
      timeout: 8000,
    });
    const id = user?.id ?? user?.userId ?? user?.user_id;
    if (id == null || id === '') throw new Error('Invalid authenticated user');
    return { user, id };
  } catch (error) {
    if (error.response?.status === 401) return null;
    throw error;
  }
}

export async function closeCookieSession(api, baseUrl) {
  try {
    await api.post(`${baseUrl}auth/logout`, undefined, {
      headers: { 'Content-Type': null },
      withCredentials: true,
      timeout: 8000,
    });
  } catch (error) {
    if (error.response?.status !== 401) throw error;
  }
}

export function callbackErrorKey(query) {
  if (query.error === 'access_denied' || query.errorCode === 'access_denied') {
    return 'googleAuth.denied';
  }
  return ['error', 'errorCode', 'error_description'].some((key) => key in query)
    ? 'googleAuth.failed'
    : '';
}

export function resolveSessionIdentity(cookieUserId, legacyToken) {
  if (cookieUserId != null && cookieUserId !== '') return { userId: cookieUserId, token: '' };
  if (!legacyToken) return null;

  try {
    const decoded = jwtDecode(legacyToken);
    const userId = decoded.userId ?? decoded.id ?? decoded.sub;
    if (!userId || (decoded.exp != null && Date.now() >= decoded.exp * 1000)) return null;
    return { userId, token: legacyToken };
  } catch {
    return null;
  }
}

export function enableApiCookies(config, apiUrl, pageOrigin) {
  const apiBase = new URL(apiUrl, pageOrigin);
  const base = config.baseURL ? new URL(config.baseURL, pageOrigin) : apiBase;
  const target = new URL(config.url || '', base);
  if (target.origin === apiBase.origin) config.withCredentials ??= true;
}
