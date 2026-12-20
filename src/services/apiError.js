import { tournamentRequestError } from './tournamentRequests.mjs';
import i18n from '@/i18n';
import { apiErrorMessage } from './apiError.mjs';

export { isCanceledRequest } from './apiError.mjs';
export const getApiErrorMessage = (error, fallback) =>
  apiErrorMessage(error, key => i18n.global.t(key), fallback);

export const getTournamentErrorMessage = (error, fallback) =>
  tournamentRequestError(error, fallback, key => i18n.global.t(key));
