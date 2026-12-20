import { monitorSession } from '../services/idleSession.mjs';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { closeCookieSession, getCookieSession, getSessionProfile } from '../services/googleSession.mjs';
import { clearSessionStorage, resolveSessionIdentity, restoreBearer, saveSession } from '../services/sessionService.mjs';

export const createAuthStore = (api) => defineStore('auth', () => {
  const session = ref(null);
  const sessionReady = ref(false);
  const version = ref(0);
  let pending;
  const user = computed(() => session.value?.user ?? null);
  const token = computed(() => session.value?.token ?? '');
  const idUser = computed(() => session.value?.userId ?? null);
  const isAuthenticated = computed(() => !!session.value);
  const isAdmin = computed(() => user.value?.isAdmin === true);
  const authMethod = computed(() => session.value ? (token.value ? 'bearer' : 'cookie') : null);

  let stopMonitoring;
  const activityKey = id => 'pokecircuit_activity_' + id;

  async function renew() {
    const current = version.value;
    const { data: { data } } = await api.post('auth/refresh', undefined, { timeout: 8000 });
    if (current !== version.value || !token.value) return;
    const identity = resolveSessionIdentity(null, data?.token);
    if (identity && String(identity.userId) === String(idUser.value)) {
      session.value.token = identity.token;
      localStorage.setItem('token', identity.token);
    }
  }

  function setSession(value, restoring = false) {
    stopMonitoring?.();
    version.value++;
    session.value = value;
    sessionReady.value = true;
    if (!value || typeof window === 'undefined') return;
    const key = activityKey(value.userId);
    if (!restoring || !localStorage.getItem(key)) localStorage.setItem(key, String(Date.now()));
    stopMonitoring = monitorSession({
      key, renew,
      expire() {
        const cookie = authMethod.value === 'cookie';
        clearSession();
        const redirect = () => window.location.replace('/login');
        if (cookie) closeCookieSession(api).then(redirect, redirect);
        else redirect();
      },
    });
  }

  async function refreshBearerProfile() {
    const current = version.value;
    try {
      const data = await getSessionProfile(api);
      if (current === version.value && data?.id != null) updateProfile(data);
    } catch (error) {
      // A network failure should not destroy a valid local session.
      if (error.authFailure === 'session') throw error;
    }
  }

  async function login(profile, jwt, id) {
    const identity = resolveSessionIdentity(null, jwt);
    if (!identity || String(identity.userId) !== String(id)) throw new Error('INVALID_USER_TOKEN');
    saveSession(profile, jwt);
    setSession({ ...identity, user: profile });
    await refreshBearerProfile();
  }

  async function confirmCookieSession(restoring = false) {
    const current = version.value;
    const result = await getCookieSession(api);
    if (!result || current !== version.value) return false;
    saveSession(result.user, '');
    setSession({ user: result.user, userId: result.id, token: '' }, restoring);
    return isAuthenticated.value;
  }

  async function initialize() {
    if (pending) return pending;
    if (sessionReady.value) return;
    if (!pending) {
      const current = version.value;
      pending = confirmCookieSession(true).catch(() => false).then(() => {
        if (current !== version.value) return;
        setSession(restoreBearer(), true);
        if (authMethod.value === 'bearer') return refreshBearerProfile().catch(() => {});
      }).finally(() => { pending = null; });
    }
    await pending;
  }

  function updateProfile(profile) {
    if (!profile || !session.value || (profile.id != null && String(profile.id) !== String(idUser.value))) return;
    session.value.user = { ...user.value, ...profile };
    saveSession(user.value, token.value);
  }

  function clearSession() {
    if (session.value) localStorage.removeItem(activityKey(idUser.value));
    clearSessionStorage();
    setSession(null);
  }

  function checkExpiry() {
    if (token.value && !resolveSessionIdentity(null, token.value)) {
      clearSession();
      return true;
    }
    return false;
  }

  function getSessionIdentity() {
    return session.value ? { userId: idUser.value } : null;
  }

  async function logout() {
    if (authMethod.value === 'cookie') await closeCookieSession(api);
    clearSession();
  }

  return {
    isAuthenticated, isAdmin, user, token, idUser, authMethod, sessionReady, version,
    login, initialize, confirmCookieSession, getSessionIdentity, logout,
    updateProfile, checkExpiry, clearSession, isLoggedIn: () => isAuthenticated.value,
  };
});
