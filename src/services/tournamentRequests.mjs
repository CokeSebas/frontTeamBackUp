const tournamentWriteEndpoint = /(?:^|\/)tournament-(?:rounds\/upload-round|results\/upload-results|standing\/upload-standing|top-players\/bulk)(?:\/|[?#]|$)/;

export function prepareTournamentRequest(config, token) {
  if (String(config.method).toLowerCase() !== 'post' || !tournamentWriteEndpoint.test(config.url || '')) return config;

  if (token) config.headers.Authorization = `Bearer ${token}`;
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    if (typeof config.headers.delete === 'function') config.headers.delete('Content-Type');
    else {
      delete config.headers['Content-Type'];
      delete config.headers['content-type'];
    }
  }
  return config;
}

export function tournamentRequestError(error, fallback) {
  if (error?.response?.status === 401) return 'Tu sesión no está disponible, es inválida o ha vencido. Inicia sesión nuevamente.';
  if (error?.response?.status === 403) return 'No tienes permisos para realizar esta operación en el torneo.';
  const message = error?.response?.data?.message;
  return typeof message === 'string' && message.trim() ? message : fallback;
}
