export const GOOGLE_REDIRECT_KEY = 'pokecircuit_google_redirect';

export function safeLoginRedirect(redirect, fallback = '/') {
  if (typeof redirect !== 'string' || !/^\/(?![\\/])/.test(redirect) || /[\\\s]/.test(redirect)) {
    return fallback;
  }

  const path = redirect.split(/[?#]/, 1)[0].replace(/\/+$/, '').toLowerCase();
  return ['/login', '/auth/callback'].includes(path) ? fallback : redirect;
}

export async function getSessionProfile(api, cookieOnly = false) {
  const { data: { data: user } } = await api.get('auth/me', { cookieOnly, timeout: 8000, withCredentials: true });
  return user;
}

export async function getCookieSession(api) {
  try {
    const user = await getSessionProfile(api, true);
    const id = user?.id ?? user?.userId ?? user?.user_id;
    if (id == null || id === '') throw new Error('Invalid authenticated user');
    return { user, id };
  } catch (error) {
    if (error.response?.status === 401) return null;
    throw error;
  }
}

export async function closeCookieSession(api) {
  try {
    await api.post('auth/logout', undefined, {
      cookieOnly: true,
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
