export const createTournamentsService = http => ({
  list: (config) => http.get('tournaments', config),
  create: (payload, config) => http.post('tournaments', payload, config),
  getByUser: (id, config) => http.get(`tournaments/torneos-user/${encodeURIComponent(id)}`, config),
  withStanding: (id, config) => http.get(`tournaments/with-standing/${encodeURIComponent(id)}`, config),
  latestRound: (id, config) => http.get(`tournament-rounds/latest-round/${encodeURIComponent(id)}`, config),
  results: (id, config) => http.get(`tournament-results/latest-round/results/${encodeURIComponent(id)}`, config),
  standings: (id, config) => http.get(`tournament-standing/${encodeURIComponent(id)}`, config),
  top: (id, config) => http.get(`tournament-top-players/tops/${encodeURIComponent(id)}`, config),
  saveTop: (payload, config) => http.post('tournament-top-players/bulk', payload, config),
  uploadRound: (id, payload, config) => http.post(`tournament-rounds/upload-round/${encodeURIComponent(id)}`, payload, config),
  uploadResults: (id, payload, config) => http.post(`tournament-results/upload-results/${encodeURIComponent(id)}`, payload, config),
  uploadStanding: (id, payload, config) => http.post(`tournament-standing/upload-standing/${encodeURIComponent(id)}`, payload, config),
});
