import test from 'node:test';
import assert from 'node:assert/strict';
import { analyticsConfig, analyticsPage } from '../src/services/analyticsPage.mjs';

const origin = 'https://pokecircuit.com';
for (const path of ['/reset-password', '/verify-account', '/auth/callback', '/login']) {
  test(`Analytics omite parámetros y fragmentos en ${path}`, () => {
    const url = new URL(path + '?token=secret&redirect=%2Fprivate%3Fcode%3Dabc#access_token=xyz', origin);
    const referrer = 'https://example.org/private?token=secret';
    const expected = { page_path: path, page_location: origin + path, page_referrer: 'https://example.org' };
    assert.deepEqual(analyticsPage(url, referrer), expected);
    assert.deepEqual(analyticsConfig(url, referrer), { ...expected, send_page_view: false });
    assert.equal(url.searchParams.get('token'), 'secret');
  });
}

test('conserva la ruta pública sin inferir un referente', () => {
  assert.deepEqual(analyticsPage(new URL('/vgc/team/42', origin), ''), {
    page_path: '/vgc/team/42', page_location: origin + '/vgc/team/42', page_referrer: '',
  });
});
