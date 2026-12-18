/**
 * Sprite and item fields shared by public and private team list responses.
 * @typedef {Object} TeamPokemonFields
 * @property {string|null} [poke1]
 * @property {string|null} [poke2]
 * @property {string|null} [poke3]
 * @property {string|null} [poke4]
 * @property {string|null} [poke5]
 * @property {string|null} [poke6]
 * @property {string|null} [item1]
 * @property {string|null} [item2]
 * @property {string|null} [item3]
 * @property {string|null} [item4]
 * @property {string|null} [item5]
 * @property {string|null} [item6]
 */

/** @param {TeamPokemonFields|null|undefined} team */
export function getTeamPokemonSlots(team) {
  return [1, 2, 3, 4, 5, 6]
    .map((position) => ({
      position,
      pokemonUrl: team?.[`poke${position}`],
      itemUrl: team?.[`item${position}`] || null
    }))
    .filter(({ pokemonUrl }) => typeof pokemonUrl === 'string' && pokemonUrl.trim());
}
