import { installApiResponse } from '../src/services/apiResponse.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';
import { createPinia } from 'pinia';
import { createAuthStore } from '../src/stores/createAuthStore.mjs';
import { installApiSession } from '../src/services/apiSession.mjs';

const base = 'https://api.test/api/';
const jwt = exp => 'e30.' + Buffer.from(JSON.stringify({ userId: 7, exp })).toString('base64url') + '.signature';
const valid = jwt(4000000000);

function storage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  };
}

function setup() {
  for (const key of ['localStorage', 'sessionStorage']) {
    Object.defineProperty(globalThis, key, { configurable: true, value: storage() });
  }
  const requests = [];
  const state = { expired: 0 };
  const api = axios.create({ baseURL: base, adapter: async config => {
    requests.push(config);
    if (state.failure) throw Object.assign(new Error('HTTP'), { config, response: state.failure });
    return { config, status: 200, data: state.profile };
  } });
  installApiResponse(api);
  const auth = createAuthStore(api)(createPinia());
  installApiSession(api, auth, 'test-key', () => state.expired++);
  return { api, auth, requests, state };
}

test('restore Bearer once and authorize new modules without endpoint lists', async () => {
  const { api, auth, requests, state } = setup();
  localStorage.setItem('token', valid);
  state.failure = { status: 401 };
  await Promise.all([auth.initialize(), auth.initialize()]);
  assert.equal(requests.length, 2);
  assert.equal(requests[1].headers.Authorization, 'Bearer ' + valid);
  assert.equal(requests[0].headers.Authorization, undefined);
  assert.equal(auth.idUser, 7);
  assert.equal(auth.sessionReady, true);
  state.failure = null;
  const { config } = await api.get('new-module');
  assert.equal(config.headers.Authorization, 'Bearer ' + valid);
  assert.equal(config.withCredentials, false);
  await auth.logout();
  assert.equal(localStorage.getItem('token'), null);
  assert.equal(auth.isAuthenticated, false);
});

test('cookie takes precedence, restores roles and logs out without a bearer', async () => {
  const { api, auth, state, requests } = setup();
  localStorage.setItem('token', valid);
  state.profile = { id: 8, isOrganizer: true };
  await auth.initialize();
  assert.equal(auth.user.isOrganizer, true);
  assert.equal(auth.authMethod, 'cookie');
  assert.equal(localStorage.getItem('token'), null);
  const { config } = await api.get(base + 'matches');
  assert.equal(config.withCredentials, true);
  assert.equal(config.headers.Authorization, undefined);
  await auth.logout();
  assert.equal(requests.at(-1).url, 'auth/logout');
  assert.equal(auth.idUser, null);
});

test('admin access requires a confirmed role, not cached flags or organizer access', async () => {
  const { auth, state } = setup();
  localStorage.setItem('token', valid);
  sessionStorage.setItem('isAdmin', 'true');
  state.failure = { status: 503 };
  await auth.initialize();
  assert.equal(auth.isAdmin, false);
  state.failure = null;
  state.profile = { id: 7, isOrganizer: true, isAdmin: false };
  await auth.confirmCookieSession();
  assert.equal(auth.isAdmin, false);
  state.profile = { id: 7, isAdmin: true };
  await auth.confirmCookieSession();
  assert.equal(auth.isAdmin, true);
  await auth.logout();
  assert.equal(auth.isAdmin, false);
});

test('invalid and expired tokens never restore a session', async () => {
  for (const token of ['invalid', jwt(1)]) {
    const { auth, state } = setup();
    state.failure = { status: 401 };
    localStorage.setItem('token', token);
    await auth.initialize();
    assert.equal(auth.isAuthenticated, false);
    assert.equal(localStorage.getItem('token'), null);
  }
});

test('reject external destinations before dispatch', async () => {
  const { api, auth, requests } = setup();
  await auth.login({ id: 7 }, valid, 7);
  requests.length = 0;
  for (const url of ['https://evil.test/api/', base + '../other', '//evil.test/api/']) {
    await assert.rejects(api.get(url));
  }
  assert.equal(requests.length, 0);
});

test('only a session rejection invalidates the current login', async () => {
  const { api, auth, state, requests } = setup();
  await auth.login({ id: 7 }, valid, 7);
  assert.equal(localStorage.getItem('token'), valid);
  auth.updateProfile({ id: 7, isOrganizer: true });
  assert.equal(auth.user.isOrganizer, true);
  const invalid = { message: 'Token inv\u00e1lido' };
  state.failure = { status: 401, data: invalid };
  await assert.rejects(api.post('users/login'));
  assert.equal(requests.at(-1).headers.Authorization, undefined);
  for (const status of [403, 429, 500]) {
    state.failure = { status, data: invalid };
    await assert.rejects(api.get('teams'));
  }
  state.failure = { status: 401, data: { message: 'API Key requerida' } };
  await assert.rejects(api.get('teams'), { authFailure: 'api-key' });
  assert.equal(auth.isAuthenticated, true);
  state.failure = { status: 401, data: invalid };
  await assert.rejects(api.get('teams'), { authFailure: 'session' });
  assert.equal(auth.isAuthenticated, false);
  assert.equal(state.expired, 1);
});

test('late 401 does not clear a more recent login', async () => {
  const { api, auth, state } = setup();
  state.profile = { id: 7, isAdmin: true };
  await auth.login({ id: 7 }, valid, 7);
  assert.equal(auth.user.isAdmin, true);
  let rejectRequest;
  const started = new Promise(resolve => {
    rejectRequest = resolve;
  });
  const request = api.get('teams', { adapter: config => new Promise((_, reject) => {
    rejectRequest(() => reject({ config, response: { status: 401, data: { message: 'Token inv\u00e1lido' } } }));
  }) });
  const rejectOld = await started;
  await auth.login({ id: 7 }, valid, 7);
  rejectOld();
  await assert.rejects(request);
  assert.equal(auth.isAuthenticated, true);
  assert.equal(state.expired, 0);
});
