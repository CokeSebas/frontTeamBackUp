// A share link is an immutable snapshot. Never serialize the original team or its ID.
function field(value) {
  if (value == null) return '';
  if (typeof value !== 'string' || value.length > 100 || /[\r\n]/.test(value)) {
    throw new Error('Invalid team field');
  }
  return value.trim();
}

function publicCards(team) {
  if (!Array.isArray(team) || !team.length || team.length > 6) throw new Error('Invalid team');
  return team.map(({ species, item, ability, nature, moves = [] }) => {
    if (!field(species) || !Array.isArray(moves) || moves.length > 4) throw new Error('Invalid card');
    return {
      species: field(species), item: field(item), ability: field(ability),
      nature: field(nature), moves: moves.map(field).filter(Boolean)
    };
  });
}

export function openTeamHash(team) {
  try {
    const bytes = new TextEncoder().encode(JSON.stringify(publicCards(team)));
    return '#v1-' + btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  } catch {
    return '';
  }
}

export function readOpenTeam(hash) {
  if (!hash || hash.length > 24000 || !/^#v1-[\w-]+$/.test(hash)) return [];
  try {
    const raw = atob(hash.slice(4).replaceAll('-', '+').replaceAll('_', '/'));
    const bytes = Uint8Array.from(raw, c => c.charCodeAt(0));
    return publicCards(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)));
  } catch {
    return [];
  }
}
