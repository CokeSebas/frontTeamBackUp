import test from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';
import { callbackErrorKey, closeCookieSession, getCookieSession, safeLoginRedirect } from '../src/services/googleSession.mjs';

const httpError = (status) => Object.assign(new Error(String(status)), { response: { status } });

test('confirma la sesión con cookies e interpreta un 401 como ausencia de sesión', async () => {
  const user = { id: 42, name: 'Test' };
  const api = { get: async (url, config) => {
    assert.equal(url, 'auth/me');
    assert.equal(config.withCredentials, true);
    return { data: { data: user } };
  } };
  assert.deepEqual(await getCookieSession(api), { user, id: 42 });
  await assert.rejects(getCookieSession({ get: async () => ({ data: {} }) }));
  assert.equal(await getCookieSession({ get: async () => { throw httpError(401); } }), null);
  await assert.rejects(getCookieSession({ get: async () => { throw httpError(503); } }), /503/);
});

test('cierra la sesión por POST con cookies y distingue un fallo de una sesión ya cerrada', async () => {
  const api = axios.create({
    headers: { 'Content-Type': 'application/json' },
    adapter: async (config) => {
      assert.equal(config.method, 'post');
      assert.equal(config.url, 'auth/logout');
      assert.equal(config.data, undefined);
      assert.equal(config.headers.toJSON()['Content-Type'], undefined);
      assert.equal(config.withCredentials, true);
      return { status: 204, config };
    },
  });
  await closeCookieSession(api);
  await closeCookieSession({ post: async () => { throw httpError(401); } });
  await assert.rejects(closeCookieSession({ post: async () => { throw httpError(503); } }), /503/);
});

test('el callback preserva destinos internos y no muestra texto de error del backend', () => {
  assert.equal(safeLoginRedirect('/vgc/teams?format=vgc#latest'), '/vgc/teams?format=vgc#latest');
  for (const unsafe of ['//other.test', '/\\other.test', 'https://other.test', '/login', '/auth/callback?error=1']) {
    assert.equal(safeLoginRedirect(unsafe), '/');
  }
  assert.equal(callbackErrorKey({}), '');
  assert.equal(callbackErrorKey({ error: 'access_denied' }), 'googleAuth.denied');
  assert.equal(callbackErrorKey({ errorCode: 'backend_failure' }), 'googleAuth.failed');
});

test('cookie identity does not require or expose a JWT, while local login keeps its Bearer token', async () => {
  const { resolveSessionIdentity } = await import('../src/services/sessionService.mjs');
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const token = (claims) => [encode({ alg: 'HS256' }), encode(claims), 'signature'].join('.');
  const legacy = token({ userId: 22, exp: Math.floor(Date.now() / 1000) + 60 });

  assert.deepEqual(resolveSessionIdentity(7, legacy), { userId: 7, token: '' });
  assert.deepEqual(resolveSessionIdentity(null, legacy), { userId: 22, token: legacy });
  assert.equal(resolveSessionIdentity(null, token({ userId: 22, exp: 1 })), null);
  assert.equal(resolveSessionIdentity(null, 'invalid'), null);
});
