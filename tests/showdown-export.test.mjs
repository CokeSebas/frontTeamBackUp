import test from 'node:test';
import assert from 'node:assert/strict';
import { exportSavedTeam } from '../src/utils/showdownExport.mjs';

const metagross = {
  species: 'Metagross', item: 'Metagrossite', ability: 'Clear Body',
  evs: '21 HP / 20 Atk / 25 Spe', nature: 'Jolly', level: 50,
  moves: ['Meteor Mash', 'Psychic Fangs', 'Bullet Punch', 'Protect']
};

test('exports stored spreads and forms in team order without recalculation', () => {
  const team = [metagross, {
    species: 'Floette-Eternal', item: 'Floettite', ability: 'Flower Veil',
    evs: 'EVs: 17 HP/2 Def/15 SpA/32 Spe', nature: 'Modest Nature',
    moves: ['Moonblast', 'Dazzling Gleam', 'Light of Ruin', 'Protect']
  }];
  assert.equal(exportSavedTeam(team), `Metagross @ Metagrossite
Ability: Clear Body
EVs: 21 hp / 20 atk / 25 spe
Jolly Nature
- Meteor Mash
- Psychic Fangs
- Bullet Punch
- Protect

Floette-Eternal @ Floettite
Ability: Flower Veil
EVs: 17 hp / 2 def / 15 spa / 32 spe
Modest Nature
- Moonblast
- Dazzling Gleam
- Light of Ruin
- Protect`);
  assert.equal(metagross.evs, '21 HP / 20 Atk / 25 Spe');
});

test('omits absent fields and prevents partial exports', () => {
  assert.equal(exportSavedTeam([{ species: 'Pelipper', moves: ['- Protect', null] }]), 'Pelipper\n- Protect');
  for (const invalid of [null, [], [metagross, null], [{ species: ' ' }]]) {
    assert.equal(exportSavedTeam(invalid), '');
  }
});
