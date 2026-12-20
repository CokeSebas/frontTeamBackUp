export const createMatchesService = http => ({
  getByUser: (id, config) => http.get(`matches/tournament-users/${encodeURIComponent(id)}`, config),
  detail: (payload, config) => http.post('matches/tournament-detail', payload, config),
  runDetail: (payload, config) => http.post('matches/run-detail', payload, config),
  saveRun: (payload, config) => http.patch('matches/run', payload, config),
});
