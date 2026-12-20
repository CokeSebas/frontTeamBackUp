export const createTeamsService = http => ({
  share: id => http.post('shared-teams/' + encodeURIComponent(id), {}),
  openShared: code => http.get('shared-teams/' + encodeURIComponent(code)),
  list: (config) => http.get('teams', config),
  home: (config) => http.get('teams/teams-home', config),
  getById: (id, config) => http.get(`teams/${encodeURIComponent(id)}`, config),
  getPrivate: (id, config) => http.get(`teams/team-user/${encodeURIComponent(id)}`, config),
  getByUser: (id, config) => http.get(`teams/teams-user/${encodeURIComponent(id)}`, config),
  getSheet: (id, config) => http.get(`teams/teamsheet-user/${encodeURIComponent(id)}`, config),
  create: (payload, config) => http.post('teams', payload, config),
  readImages: (payload, config) => http.post('teams/read-images', payload, config),
});
