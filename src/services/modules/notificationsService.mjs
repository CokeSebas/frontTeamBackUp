export const createNotificationsService = http => ({
  list: (config) => http.get('notification', config),
});
