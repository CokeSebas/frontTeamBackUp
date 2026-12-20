import { accountPaths } from './modules/usersService.mjs';

const publicPaths = new Set(Object.values(accountPaths));

export function installApiSession(api, auth, apiKey, onExpired) {
  const origin = typeof window === 'undefined' ? undefined : window.location.origin;
  const base = new URL(api.defaults.baseURL, origin);
  api.interceptors.request.use(config => {
    const target = new URL(api.getUri({ ...config, params: undefined }), origin);
    if (target.origin !== base.origin || !target.pathname.startsWith(base.pathname)) {
      throw new Error('Destino de API no autorizado');
    }
    const path = target.pathname.slice(base.pathname.length).replace(/\/+$/, '');
    config.headers.set('x-api-key', apiKey);
    config.headers.delete('Authorization');
    config.withCredentials ??= true;
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      config.headers.delete('Content-Type');
    }
    if (!config.cookieOnly && !publicPaths.has(path) && !(path === 'users' && config.method === 'post')) {
      if (auth.checkExpiry()) {
        onExpired();
        config.withCredentials = false;
      }
      if (auth.isAuthenticated) {
        config.sessionVersion = auth.version;
        if (auth.authMethod === 'bearer') {
          config.headers.set('Authorization', 'Bearer ' + auth.token);
          config.withCredentials = false;
        }
      }
    }
    return config;
  });

  api.interceptors.response.use(response => response, error => {
    if (error.response?.status === 401) {
      const message = String(error.response.data?.message || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const id = error.response.data?.errorCode;
      if (id === 'INVALID_API_KEY' || (!id && /api[ -]?key/i.test(message))) {
        error.authFailure = 'api-key';
      } else if (auth.isAuthenticated && error.config?.sessionVersion === auth.version &&
                 (['INVALID_TOKEN', 'SESSION_EXPIRED'].includes(id) || (!id && /^(Token (invalido|de autenticacion requerido)|Sesion (invalida|requerida)|Cuenta no activa)$/i.test(message)))) {
        error.authFailure = 'session';
        auth.clearSession();
        onExpired();
      }
    }
    return Promise.reject(error);
  });
}
