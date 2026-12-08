import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { isAccountCreationSuccessful, getVerifiedSession, saveVerifiedSession, verificationError, resendVerification } from '../src/services/accountFlow.mjs';

test('el registro exitoso con token nulo no crea una sesión', async () => {
  assert.equal(isAccountCreationSuccessful({ status: 'success', data: { token: null } }), true);
  const registration = await readFile(new URL('../src/views/ViewCreateAccount.vue', import.meta.url), 'utf8');
  const router = await readFile(new URL('../src/router/index.js', import.meta.url), 'utf8');
  assert.doesNotMatch(registration, /authStore\.login|localStorage\.setItem\s*\(\s*['"]token/);
  assert.match(router, /if\s*\(!authStore\.isAuthenticated\)/);
});

test('la activación guarda el token de sesión y autentica al usuario', () => {
  const session = getVerifiedSession({ salida: [{ status: 'success', data: { token: 'session-token', user: { id: 7 } } }] });
  const saved = [];
  const logins = [];
  saveVerifiedSession(session, { login: (...args) => logins.push(args) }, { setItem: (...args) => saved.push(args) });
  assert.deepEqual(saved, [['token', 'session-token']]);
  assert.deepEqual(logins, [[{ id: 7 }, 'session-token', 7]]);
  assert.throws(() => getVerifiedSession({ status: 'success', data: { token: null, user: { id: 7 } } }));
  assert.equal(getVerifiedSession({ code: 200, data: { token: 'new-token', id: 7 } }).token, 'new-token');
});

test('los enlaces vencidos e inválidos permiten reenviar', () => {
  assert.deepEqual(verificationError({ response: { data: { errorCode: 'VERIFICATION_TOKEN_EXPIRED' } } }), { canResend: true, detail: 'El enlace de verificación ha vencido.' });
  assert.deepEqual(verificationError({ response: { status: 400, data: {} } }), { canResend: true, detail: 'El enlace de verificación es inválido o ha vencido.' });
  assert.equal(verificationError({}).canResend, false);
});

test('el reenvío usa el endpoint y correo normalizado y detecta errores', async () => {
  const calls = [];
  const api = { post: async (...args) => { calls.push(args); return { data: { salida: [{ status: 'success', message: 'Enviado' }] } }; } };
  assert.equal(await resendVerification(api, '/api/users/resend-verification-email', ' Test@Example.com '), 'Enviado');
  assert.deepEqual(calls, [['/api/users/resend-verification-email', { email: 'test@example.com' }]]);
  await assert.rejects(resendVerification({ post: async () => ({ data: { salida: [{ status: 'error' }] } }) }, '/api/users/resend-verification-email', 'test@example.com'));
});
