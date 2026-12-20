import test from 'node:test';
import assert from 'node:assert/strict';
import { createFormatsService } from '../src/services/modules/formatsService.mjs';

test('posts the regulation without an id and displays names for missing abbreviations', async () => {
  const payload = { subFormatName: 'Reg A', abrevSubFormat: null };
  const service = createFormatsService({
    post: (path, body) => assert.deepEqual([path, body], ['subformats', payload]),
    get: async () => ({ data: [payload, { subFormatName: 'Reg B', abrevSubFormat: 'B' }] }),
  });
  await service.createSubformat(payload);
  const { data } = await service.subformats();
  assert.deepEqual(data.map(item => item.abrevSubFormat), ['Reg A', 'B']);
  assert.equal(payload.abrevSubFormat, null);
});
