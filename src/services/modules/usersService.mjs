export const accountPaths = {
  login: 'users/login',
  verify: 'users/verify-account',
  forgotPassword: 'users/forgot-password',
  resetPassword: 'users/reset-password',
  resendVerification: 'users/resend-verification-email',
};

export const createUsersService = http => ({
  list: (config) => http.get('users', config),
  getProfile: (id, config) => http.get(`users/${encodeURIComponent(id)}`, config),
  create: (payload, config) => http.post('users', payload, config),
  edit: (id, payload, config) => http.post(`users/edit/${encodeURIComponent(id)}`, payload, config),
  changePassword: (id, payload, config) => http.post(`users/edit/password/${encodeURIComponent(id)}`, payload, config),
  login: (payload, config) => http.post(accountPaths.login, payload, config),
  forgotPassword: (payload, config) => http.post(accountPaths.forgotPassword, payload, config),
  resetPassword: (payload, config) => http.post(accountPaths.resetPassword, payload, config),
  verify: (config) => http.get(accountPaths.verify, config),
  resendVerification: (payload, config) => http.post(accountPaths.resendVerification, payload, config),
});
