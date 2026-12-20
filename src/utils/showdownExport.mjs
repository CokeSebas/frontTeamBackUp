const clean = value => typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';

export function showdownBlock({ species, item, ability, level, evs, nature, moves }) {
  const name = clean(species);
  if (!name) return '';
  const held = clean(item);
  const trait = clean(ability).replace(/^Ability:\s*/i, '');
  const temperament = clean(nature).replace(/\s+Nature$/i, '');
  const spread = clean(evs).replace(/^(EVs|SPs):\s*/i, '');
  const attacks = Array.isArray(moves)
    ? moves.map(move => clean(move).replace(/^-\s*/, '')).filter(Boolean)
    : [];
  return [
    held ? name + ' @ ' + held : name,
    trait && 'Ability: ' + trait,
    level && 'Level: ' + level,
    spread && 'EVs: ' + spread,
    temperament && temperament + ' Nature',
    ...attacks.map(move => '- ' + move)
  ].filter(Boolean).join('\n');
}

export function exportSavedTeam(team) {
  if (!Array.isArray(team)) return '';
  const blocks = team.map(pokemon => showdownBlock({
    ...pokemon,
    level: undefined,
    evs: clean(pokemon?.evs).toLowerCase().replace(/\s*\/\s*/g, ' / ')
  }));
  // Never silently copy a partial team when a record is missing its species.
  return blocks.every(Boolean) ? blocks.join('\n\n') : '';
}
