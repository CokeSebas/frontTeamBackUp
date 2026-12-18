import axios from 'axios';
import { API_URL } from '@/config/config';
import { enableApiCookies } from './googleSession.mjs';
import { prepareTournamentRequest } from './tournamentRequests.mjs';

const api = axios.create({
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': 'pc_live_7f9a2c8e4d6b1a5f3c0e9d8b7a2f6c4e'
  }
});

api.interceptors.request.use((config) => {
  enableApiCookies(config, API_URL, window.location.origin);

  const token = localStorage.getItem('token');
  const isProtectedResource = /(?:^|\/)(?:users|pokemon|teams)(?:\/|[?#]|$)/.test(config.url || '');

  if (token && isProtectedResource) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  prepareTournamentRequest(config, token);

  return config;
});

export default api;
