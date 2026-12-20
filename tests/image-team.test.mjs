import test from 'node:test';
import assert from 'node:assert/strict';
import { imageShowdown, recognizedSpecies, prepareImageTeam } from '../src/utils/imageTeam.mjs';

const kleavor = {
  fromImage: true, name: 'Kleavor', ability: 'Cortante', item: 'Banda Aguante',
  level: 50, nature: 'Alegre',
  ivs: { hp: 147, atk: 187, def: 115, spatk: 58, spdef: 90, speed: 150 },
  moves: ['Hachazo Pétreo', 'Tijera X', 'Viento Afín', 'Protección']
};

test('traduce el equipo sin modificar estadísticas de impresión', () => {
  const input = structuredClone(kleavor);
  assert.deepEqual(imageShowdown([input]), {
    text: `Kleavor @ Focus Sash
Ability: Sharpness
EVs: 2 HP / 32 Atk / 32 Spe
Jolly Nature
- Stone Axe
- X-Scissor
- Tailwind
- Protect`, missing: [], review: []
  });
  assert.deepEqual(input, kleavor);
});

test('un mote impide exportar el equipo parcial hasta corregirlo', () => {
  const slot = { ...kleavor, name: recognizedSpecies('Cuchillo') };
  assert.equal(slot.name, '');
  assert.deepEqual(imageShowdown([kleavor, slot]), { text: '', missing: [2], review: [] });
  slot.name = 'kleavor';
  assert.match(imageShowdown([slot, { name: '' }]).text, /EVs: 2 HP/);
});

test('no inventa puntos ante errores, ambigüedad o datos faltantes', () => {
  for (const changes of [{ hp: 0 }, { atk: 180, spatk: 63 }, { def: 999 }]) {
    const result = imageShowdown([{ ...kleavor, ivs: { ...kleavor.ivs, ...changes } }]);
    assert.deepEqual(result.review, [1]);
    assert.doesNotMatch(result.text, /EVs:/);
    assert.match(result.text, /Stone Axe/);
  }
});

test('English screenshots override Spanish print language, including inferred natures', () => {
  const primarina = {
    name: 'Primarina', ability: 'Liquid Voice', item: 'Life Orb', nature: 'Modesta',
    moves: ['Hyper Voice', 'Moonblast', 'Haze', 'Protect'],
    ivs: { hp: 157, atk: 84, def: 94, spatk: 195, spdef: 136, speed: 112 }
  };
  const { language, pokemon } = prepareImageTeam([primarina], 'EsLa');
  assert.equal(language, 'En');
  assert.deepEqual(pokemon[0], { ...primarina, nature: 'Modest', fromImage: true });
  const result = imageShowdown(pokemon);
  assert.deepEqual(result.review, []);
  assert.match(result.text, /EVs: 2 HP \/ 32 SpA \/ 32 Spe\nModest Nature/);
});

test('Spanish fields stay in Spanish even with English PDF output', () => {
  const { language, pokemon } = prepareImageTeam([kleavor], 'En');
  assert.match(language, /^Es/);
  assert.deepEqual(pokemon[0], kleavor);
  assert.match(imageShowdown(pokemon).text, /Sharpness/);
});

test('unknown OCR text remains editable but is not exported as English', () => {
  const { pokemon } = prepareImageTeam([{ ...kleavor, ability: 'No reconocida' }]);
  assert.equal(pokemon[0].ability, 'No reconocida');
  const result = imageShowdown(pokemon);
  assert.deepEqual(result.review, [1]);
  assert.doesNotMatch(result.text, /No reconocida/);
});

test('reports both missing species and review slots until corrected', () => {
  const team = [kleavor, { ...kleavor, name: '' }, { ...kleavor, nature: '' }];
  const result = imageShowdown(team);
  assert.deepEqual(result.missing, [2]);
  assert.deepEqual(result.review, [3]);
  team[1].name = kleavor.name;
  team[2].nature = kleavor.nature;
  assert.deepEqual(imageShowdown(team).missing, []);
  assert.deepEqual(imageShowdown(team).review, []);
});
