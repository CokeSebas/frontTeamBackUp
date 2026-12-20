import { AxiosError } from 'axios';

export const CONTRACT = 'application/vnd.pokecircuit.v1+json';

function isEnvelope(item) {
  return ['success', 'error'].includes(item?.status) && Number.isInteger(item?.code);
}

// Only GET users/:id historically returned an array of envelopes.
export function normalizeResponse(body, httpStatus, url = '') {
  const profile = /\/users\/\d+\/?(?:[?#]|$)/.test(url) && Array.isArray(body) &&
    body.length === 1 && isEnvelope(body[0]);
  const imageError = /(?:^|\/)teams\/read-images\/?$/.test(url) && body?.data?.status === 'error';
  const item = imageError ? body.data : profile ? body[0] : body?.salida?.[0] ?? body;
  const wrapped = isEnvelope(item);
  if (httpStatus >= 400 || item?.status === 'error' || item?.code === 'IMAGES_REQUIRED') {
    const detail = item?.message;
    const result = {
      status: 'error',
      code: httpStatus >= 400 ? httpStatus : (item?.code >= 400 ? item.code : 400),
      message: Array.isArray(detail) ? detail.join(' ') : detail || 'Error en la solicitud',
      data: null,
    };
    const id = item?.errorCode || (typeof item?.code === 'string' ? item.code : undefined);
    if (id) result.errorCode = id;
    if (item?.canResendVerification === true) result.canResendVerification = true;
    if (item?.errors) result.errors = item.errors;
    return result;
  }
  if (wrapped) {
    const { datos, torneo, ...rest } = item;
    return { ...rest, code: httpStatus, data: item.data ?? datos ?? torneo ?? null };
  }
  return { status: 'success', code: httpStatus, message: item?.message || '', data: item ?? null };
}

export function installApiResponse(api) {
  api.defaults.headers.common.Accept = CONTRACT + ', application/json';
  api.interceptors.response.use(response => {
    if (response.status === 204 || ![undefined, '', 'json'].includes(response.config.responseType)) return response;
    response.data = normalizeResponse(response.data, response.status, response.config.url);
    if (response.data.status === 'error') {
      throw new AxiosError(response.data.message, AxiosError.ERR_BAD_RESPONSE, response.config, response.request, response);
    }
    return response;
  }, error => {
    if (error.response) {
      const response = error.response;
      response.data = normalizeResponse(response.data, response.status, error.config?.url);
    }
    return Promise.reject(error);
  });
}

export function listData(body) {
  return Array.isArray(body?.data) ? body.data : [];
}
