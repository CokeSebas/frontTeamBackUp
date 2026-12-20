// Keep the contract (including pagination and sheet metadata), not Axios internals.
export function createHttp(api) {
  const body = response => response.data;
  return {
    get: (path, config) => api.get(path, config).then(body),
    post: (path, payload, config) => api.post(path, payload, config).then(body),
    patch: (path, payload, config) => api.patch(path, payload, config).then(body),
  };
}
