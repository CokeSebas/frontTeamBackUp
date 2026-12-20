import test from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';
import { installApiSession } from '../src/services/apiSession.mjs';
import { tournamentRequestError } from '../src/services/tournamentRequests.mjs';

test('las cargas HTML conservan archivo e ID y envían el token sin fijar Content-Type', async () => {
  const requests = [];
  const client = axios.create({ baseURL: 'https://api.test/api/', adapter: async (config) => {
    requests.push(config);
    return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
  } });
  installApiSession(client, { isAuthenticated: true, authMethod: 'bearer', token: 'session-token', checkExpiry: () => false }, 'key');
  for (const endpoint of ['tournament-rounds/upload-round', 'tournament-results/upload-results', 'tournament-standing/upload-standing']) {
    const form = new FormData();
    form.append('file', new Blob(['html'], { type: 'text/html' }), 'round.html');
    await client.post(`${endpoint}/42`, form);
    const request = requests.at(-1);
    assert.equal(request.url, `${endpoint}/42`);
    assert.equal(request.headers.Authorization, 'Bearer session-token');
    assert.equal(request.headers['x-api-key'], 'key');
    assert.notEqual(request.headers.getContentType(), 'application/json');
    assert.equal(request.data.get('file').name, 'round.html');
  }
});

test('top players envía el token y conserva el cuerpo JSON', async () => {
  const client = axios.create({ baseURL: 'https://api.test/api/', adapter: async config => ({ config }) });
  installApiSession(client, { isAuthenticated: true, authMethod: 'bearer', token: 'session-token', checkExpiry: () => false }, 'key');
  const { config } = await client.post('tournament-top-players/bulk', { tournamentId: 42, players: [] });
  assert.equal(config.headers.Authorization, 'Bearer session-token');
  assert.equal(JSON.parse(config.data).tournamentId, 42);
});

test('los errores de sesión y permisos se distinguen de los errores de validación', () => {
  assert.match(tournamentRequestError({ response: { status: 401 } }, 'fallback'), /sesión/i);
  assert.match(tournamentRequestError({ response: { status: 403 } }, 'fallback'), /permisos/i);
  assert.equal(tournamentRequestError({ response: { status: 400, data: { message: 'Archivo inválido' } } }, 'fallback'), 'Archivo inválido');
  assert.equal(tournamentRequestError({}, 'fallback'), 'fallback');
});
