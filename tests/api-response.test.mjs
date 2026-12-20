import test from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';
import { CONTRACT, installApiResponse, listData, normalizeResponse } from '../src/services/apiResponse.mjs';
import { installApiSession } from '../src/services/apiSession.mjs';

test('legacy and negotiated payloads agree without changing domain arrays', () => {
  const item = { status: 'success', code: 200, message: 'ok', data: { id: 2 } };
  for (const body of [item, { salida: [item] }, [item]]) {
    assert.deepEqual(normalizeResponse(body, 200, '/api/users/2'), item);
  }
  assert.deepEqual(listData(normalizeResponse([item], 200, '/api/matches')), [item]);
  assert.deepEqual(normalizeResponse({ ...item, data: undefined, datos: [2] }, 200).data, [2]);
  assert.deepEqual(normalizeResponse({ ...item, data: undefined, torneo: { id: 2 } }, 200).data, item.data);
  assert.deepEqual(normalizeResponse({ round: { id: 4 } }, 200).data, { round: { id: 4 } });
});

test('metadata, image payloads and empty lists survive normalization', () => {
  const sheet = { status: 'success', code: 200, data: [], teamJson: 'paste', dataUser: { id: 2 },
    pagination: { page: 1, limit: 10, total: 0, totalPages: 0 } };
  assert.deepEqual(normalizeResponse(sheet, 200), sheet);
  const image = { status: 'success', pokemon: [], warnings: ['review'] };
  assert.deepEqual(normalizeResponse(image, 201).data, image);
  assert.equal(normalizeResponse({ code: 'VERIFICATION_TOKEN_INVALID' }, 401).errorCode, 'VERIFICATION_TOKEN_INVALID');
});

test('Axios negotiates the contract and rejects legacy errors sent as HTTP success', async () => {
  const api = axios.create({ adapter: async config => {
    assert.ok(config.headers.Accept.includes(CONTRACT));
    return { config, status: 202, data: { salida: [{ status: 'error', code: 202, message: 'duplicate' }] } };
  } });
  installApiResponse(api);
  await assert.rejects(api.post('users'), error => error.response.data.message === 'duplicate');
});

test('functional codes take precedence over messages for session invalidation', async () => {
  let id = 'INVALID_CREDENTIALS';
  const api = axios.create({ baseURL: 'https://api.test/api/', adapter: async config => {
    throw Object.assign(new Error(), { config, response: {
      status: 401, data: { errorCode: id, message: id === 'INVALID_TOKEN' ? 'Expired' : 'Token inválido' },
    } });
  } });
  let expired = 0;
  const auth = { version: 1, isAuthenticated: true, checkExpiry: () => false, clearSession: () => expired++ };
  installApiResponse(api);
  installApiSession(api, auth, 'key', () => {});
  await assert.rejects(api.get('teams'));
  assert.equal(expired, 0);
  id = 'INVALID_TOKEN';
  await assert.rejects(api.get('teams'));
  assert.equal(expired, 1);
});
