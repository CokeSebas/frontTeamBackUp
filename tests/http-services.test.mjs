import test from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';
import { createHttp } from '../src/services/http.mjs';
import { installApiResponse, CONTRACT } from '../src/services/apiResponse.mjs';
import { installApiSession } from '../src/services/apiSession.mjs';
import { apiErrorMessage, isCanceledRequest } from '../src/services/apiError.mjs';

const routes = [
  ['users', 'list', 'get', 'users'],
  ['users', 'getProfile', 'get', 'users/:id'],
  ['users', 'create', 'post', 'users'],
  ['users', 'edit', 'post', 'users/edit/:id'],
  ['users', 'changePassword', 'post', 'users/edit/password/:id'],
  ['users', 'login', 'post', 'users/login'],
  ['users', 'forgotPassword', 'post', 'users/forgot-password'],
  ['users', 'resetPassword', 'post', 'users/reset-password'],
  ['users', 'verify', 'get', 'users/verify-account'],
  ['users', 'resendVerification', 'post', 'users/resend-verification-email'],
  ['pokemon', 'list', 'get', 'pokemon'],
  ['pokemon', 'catalog', 'get', 'pokemon-seeder'],
  ['pokemon', 'getById', 'get', 'pokemon/:id'],
  ['pokemon', 'getPrivate', 'get', 'pokemon/poke-user/:id'],
  ['pokemon', 'getByUser', 'get', 'pokemon/pokes-user/:id'],
  ['pokemon', 'create', 'post', 'pokemon'],
  ['pokemon', 'edit', 'post', 'pokemon/edit/:id'],
  ['teams', 'list', 'get', 'teams'],
  ['teams', 'home', 'get', 'teams/teams-home'],
  ['teams', 'getById', 'get', 'teams/:id'],
  ['teams', 'getPrivate', 'get', 'teams/team-user/:id'],
  ['teams', 'getByUser', 'get', 'teams/teams-user/:id'],
  ['teams', 'getSheet', 'get', 'teams/teamsheet-user/:id'],
  ['teams', 'create', 'post', 'teams'],
  ['teams', 'readImages', 'post', 'teams/read-images'],
  ['formats', 'list', 'get', 'formats'],
  ['formats', 'subformats', 'get', 'subformats'],
  ['tournaments', 'list', 'get', 'tournaments'],
  ['tournaments', 'create', 'post', 'tournaments'],
  ['tournaments', 'getByUser', 'get', 'tournaments/torneos-user/:id'],
  ['tournaments', 'withStanding', 'get', 'tournaments/with-standing/:id'],
  ['tournaments', 'latestRound', 'get', 'tournament-rounds/latest-round/:id'],
  ['tournaments', 'results', 'get', 'tournament-results/latest-round/results/:id'],
  ['tournaments', 'standings', 'get', 'tournament-standing/:id'],
  ['tournaments', 'top', 'get', 'tournament-top-players/tops/:id'],
  ['tournaments', 'saveTop', 'post', 'tournament-top-players/bulk'],
  ['tournaments', 'uploadRound', 'post', 'tournament-rounds/upload-round/:id'],
  ['tournaments', 'uploadResults', 'post', 'tournament-results/upload-results/:id'],
  ['tournaments', 'uploadStanding', 'post', 'tournament-standing/upload-standing/:id'],
  ['matches', 'getByUser', 'get', 'matches/tournament-users/:id'],
  ['matches', 'detail', 'post', 'matches/tournament-detail'],
  ['matches', 'runDetail', 'post', 'matches/run-detail'],
  ['matches', 'saveRun', 'patch', 'matches/run'],
  ['notifications', 'list', 'get', 'notification'],
];

const services = {};
const baseURL = 'https://example.test/api/';
const calls = [];
const api = axios.create({
  baseURL,
  adapter: async config => {
    calls.push(config);
    return { config, status: 200, data: { status: 'success', code: 200, data: [7], pagination: { total: 1 } } };
  },
});
installApiResponse(api);
installApiSession(api, { checkExpiry: () => false, isAuthenticated: true, authMethod: 'bearer', token: 'test', version: 1 }, 'key');
for (const domain of new Set(routes.map(([name]) => name))) {
  const module = await import('../src/services/modules/' + domain + 'Service.mjs');
  const factory = 'create' + domain[0].toUpperCase() + domain.slice(1) + 'Service';
  services[domain] = module[factory](createHttp(api));
}

for (const [domain, method, verb, route] of routes) {
  test(domain + '.' + method + ' preserves method, path, params, body and cancellation', async () => {
    const signal = new AbortController().signal;
    const args = route.includes(':id') ? ['7/8'] : [];
    if (verb !== 'get') args.push({ value: 1 });
    const result = await services[domain][method](...args, { params: { page: 2 }, signal });
    const config = calls.at(-1);
    assert.equal(config.method, verb);
    assert.equal(api.getUri(config), baseURL + route.replace(':id', '7%2F8') + '?page=2');
    assert.equal(config.signal, signal);
    assert.ok(config.headers.Accept.includes(CONTRACT));
    if (verb !== 'get') assert.deepEqual(JSON.parse(config.data), { value: 1 });
    assert.deepEqual(result.data, [7]);
    assert.equal(result.pagination.total, 1);
  });
}

test('uploads keep multipart bodies; canceled calls never reach the adapter', async () => {
  const form = new FormData();
  form.append('file', new Blob(['html']), 'round.html');
  await services.tournaments.uploadRound(7, form);
  assert.equal(calls.at(-1).data, form);
  await services.teams.readImages(form);
  assert.equal(calls.at(-1).data, form);
  const controller = new AbortController();
  controller.abort();
  const start = calls.length;
  await assert.rejects(services.teams.list({ signal: controller.signal }), isCanceledRequest);
  assert.equal(calls.length, start);
});

test('HTTP failures select translated messages without exposing server details', () => {
  const translate = key => key;
  for (const [status, key] of [[413, 'tooLarge'], [429, 'rateLimit'], [503, 'server']]) {
    assert.equal(apiErrorMessage({ response: { status, data: { message: 'private' } } }, translate), 'httpErrors.' + key);
  }
  assert.equal(apiErrorMessage({ code: 'ERR_NETWORK' }, translate), 'httpErrors.network');
  assert.equal(apiErrorMessage({ code: 'ETIMEDOUT' }, translate), 'httpErrors.timeout');
  assert.equal(apiErrorMessage({ name: 'AbortError' }, translate), '');
  assert.equal(apiErrorMessage({ response: { status: 400, data: { message: 'bad email' } } }, translate), 'bad email');
  assert.equal(apiErrorMessage({}, translate, 'fallback'), 'fallback');
});
