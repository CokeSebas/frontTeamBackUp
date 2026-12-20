import { jwtDecode } from 'jwt-decode';

export function resolveSessionIdentity(cookieUserId, legacyToken) {
  if (cookieUserId != null && cookieUserId !== '') return { userId: cookieUserId, token: '' };
  if (!legacyToken) return null;

  try {
    const decoded = jwtDecode(legacyToken);
    const userId = decoded.userId ?? decoded.id ?? decoded.sub;
    if (decoded.purpose || !Number.isSafeInteger(Number(userId)) || Number(userId) <= 0 || (decoded.exp != null && (!Number.isFinite(decoded.exp) || Date.now() >= decoded.exp * 1000))) return null;
    return { userId, token: legacyToken };
  } catch {
    return null;
  }
}

export function clearSessionStorage() {
  localStorage.removeItem('token');
  localStorage.removeItem('userName');
  sessionStorage.removeItem('isAdmin');
  sessionStorage.removeItem('isOrganizer');
}

export function saveSession(user, token) {
  clearSessionStorage();
  if (token) localStorage.setItem('token', token);
  const name = [user.name, user.lastName].filter(Boolean).join(' ').trim();
  if (name) localStorage.setItem('userName', name);
  sessionStorage.setItem('isOrganizer', String(Boolean(user.isOrganizer)));
}

export function restoreBearer() {
  const identity = resolveSessionIdentity(null, localStorage.getItem('token'));
  if (!identity) {
    clearSessionStorage();
    return null;
  }
  return {
    ...identity,
    user: {
      id: identity.userId,
      name: localStorage.getItem('userName') || '',
      isAdmin: false,
      isOrganizer: sessionStorage.getItem('isOrganizer') === 'true',
    },
  };
}
