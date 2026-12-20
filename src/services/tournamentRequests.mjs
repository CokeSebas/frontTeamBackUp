import { apiErrorMessage } from './apiError.mjs';

export function tournamentRequestError(error, fallback, translate = () => fallback) {
  if (error?.authFailure === 'api-key') return 'Error de configuraci\u00f3n de la API.';
  if (error?.response?.status === 401) return 'Tu sesión no está disponible, es inválida o ha vencido. Inicia sesión nuevamente.';
  if (error?.response?.status === 403) return 'No tienes permisos para realizar esta operación en el torneo.';
  return apiErrorMessage(error, translate, fallback);
}
