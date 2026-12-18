import { defineStore } from 'pinia';
import { ref } from 'vue';
import api from '@/services/api';
import { API_URL } from '@/config/config';
import { closeCookieSession, getCookieSession, resolveSessionIdentity } from '@/services/googleSession.mjs';

export const useAuthStore = defineStore('auth', () => {
  // Estado
  const isAuthenticated = ref(false);
  const user = ref(null);
  const token = ref('');
  const idUser = ref('');
  const cookieSession = ref(false);

  // Acciones
  function login(userData, authToken, id) {
    cookieSession.value = false;
    isAuthenticated.value = true;
    user.value = userData;
    token.value = authToken;
    idUser.value = id;
  }

  async function confirmCookieSession() {
    const session = await getCookieSession(api, API_URL);
    if (!session) return false;

    clearLegacySession();
    login(session.user, '', session.id);
    cookieSession.value = true;
    return true;
  }

  function getSessionIdentity() {
    const cookieUserId = cookieSession.value ? idUser.value : null;
    return resolveSessionIdentity(cookieUserId, cookieSession.value ? null : localStorage.getItem('token'));
  }

  function clearLegacySession() {
    localStorage.removeItem('token');
    localStorage.removeItem('userName');
    sessionStorage.removeItem('isAdmin');
    sessionStorage.removeItem('isOrganizer');
  }

  async function logout() {
    if (cookieSession.value) await closeCookieSession(api, API_URL);
    clearLegacySession();
    cookieSession.value = false;
    isAuthenticated.value = false;
    user.value = null;
    token.value = '';
    idUser.value = '';
  }

  // Funciones opcionales para verificar el estado
  function isLoggedIn() {
    return isAuthenticated.value;
  }

  return {
    isAuthenticated,
    user,
    token,
    idUser,
    login,
    confirmCookieSession,
    getSessionIdentity,
    logout,
    isLoggedIn,
  };
});
