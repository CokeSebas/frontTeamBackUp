import axios from 'axios';

export function isCanceledRequest(error) {
  return axios.isCancel(error) || error?.code === 'ERR_CANCELED' ||
    error?.name === 'CanceledError' || error?.name === 'AbortError';
}

export function apiErrorMessage(error, translate, fallback = '') {
  if (isCanceledRequest(error)) return '';
  const { status, data } = error?.response || {};
  if (error?.authFailure === 'api-key' || data?.errorCode === 'INVALID_API_KEY') return translate('httpErrors.configuration');
  if (status === 413) return translate('httpErrors.tooLarge');
  if (status === 429) return translate('httpErrors.rateLimit');
  if (status >= 500) return translate('httpErrors.server');
  if (['ECONNABORTED', 'ETIMEDOUT'].includes(error?.code)) return translate('httpErrors.timeout');
  if (!status && (error?.code === 'ERR_NETWORK' || error?.request)) return translate('httpErrors.network');
  const message = data?.message ?? data?.error;
  return typeof message === 'string' && message.trim() ? message : fallback;
}
