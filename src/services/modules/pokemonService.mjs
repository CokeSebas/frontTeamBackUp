export const createPokemonService = http => ({
  list: (config) => http.get('pokemon', config),
  catalog: (config) => http.get('pokemon-seeder', config),
  getById: (id, config) => http.get(`pokemon/${encodeURIComponent(id)}`, config),
  getPrivate: (id, config) => http.get(`pokemon/poke-user/${encodeURIComponent(id)}`, config),
  getByUser: (id, config) => http.get(`pokemon/pokes-user/${encodeURIComponent(id)}`, config),
  create: (payload, config) => http.post('pokemon', payload, config),
  edit: (id, payload, config) => http.post(`pokemon/edit/${encodeURIComponent(id)}`, payload, config),
});
