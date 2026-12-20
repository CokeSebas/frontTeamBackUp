import test from 'node:test';
import assert from 'node:assert/strict';
import { openTeamHash, readOpenTeam } from '../src/utils/openTeam.mjs';
import { exportSavedTeam } from '../src/utils/showdownExport.mjs';

const card = {
  species: 'Metagross', item: 'Metagrossite', ability: 'Clear Body',
  nature: 'Jolly', moves: ['Meteor Mash','Psychic Fangs','Bullet Punch','Protect']
};

test('the link itself excludes private fields, not just the rendered cards', () => {
  const hash = openTeamHash([{ ...card, level: 50, evs: '21 hp / 20 atk / 25 spe',
    ivs: '0 spa', id: 125, notes: 'private', userId: 765, pokeImg: 'private-url' }]);
  const payload = JSON.parse(Buffer.from(hash.slice(4), 'base64url').toString());
  assert.deepEqual(payload, [card]);
  assert.deepEqual(readOpenTeam(hash), [card]);
  assert.equal(exportSavedTeam(readOpenTeam(hash)), `Metagross @ Metagrossite
Ability: Clear Body
Jolly Nature
- Meteor Mash
- Psychic Fangs
- Bullet Punch
- Protect`);
});

test('six ordered cards, Unicode, and no extra fields from modified links', () => {
  const cards = Array.from({ length: 6 }, (_, i) => ({ ...card, species: 'Flabébé-' + i }));
  assert.deepEqual(readOpenTeam(openTeamHash(cards)), cards);
  const changed = '#v1-' + Buffer.from(JSON.stringify([{ ...card, evs: '3 hp' }])).toString('base64url');
  assert.deepEqual(readOpenTeam(changed), [card]);
});

test('rejects malformed, oversized and multiline data', () => {
  for (const hash of ['#v1-e30', '', '#v1-@@', '#v1-' + 'x'.repeat(25000)]) {
    assert.deepEqual(readOpenTeam(hash), []);
  }
  for (const team of [[null], Array(7).fill(card), [{ ...card, item: 'X\nEVs: 32 hp' }]]) {
    assert.equal(openTeamHash(team), '');
  }
});

test('short links send only the source ID and retrieve by code', async () => {
  const { createTeamsService } = await import('../src/services/modules/teamsService.mjs');
  const service = createTeamsService({
    post: (...args) => args,
    get: (...args) => args,
  });
  assert.deepEqual(service.share(5), ['shared-teams/5', {}]);
  assert.deepEqual(service.openShared('abcdefghijklmnop'), ['shared-teams/abcdefghijklmnop']);
});
