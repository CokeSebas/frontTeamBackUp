import pokedex from './resources/Showdown/pokedex.js';
import natures from './resources/Showdown/natures.js';

/**
 * NATURALEZAS
 * Reconoce nombres en español e inglés.
 * Se utiliza la clave inglesa de Pokémon Showdown.
 */
const NATURE_EFFECTS = {
  Adamant: ['atk', 'spa'],
  Bold: ['def', 'atk'],
  Brave: ['atk', 'spe'],
  Calm: ['spd', 'atk'],
  Careful: ['spd', 'spa'],
  Gentle: ['spd', 'def'],
  Hasty: ['spe', 'def'],
  Impish: ['def', 'spa'],
  Jolly: ['spe', 'spa'],
  Lax: ['def', 'spd'],
  Lonely: ['atk', 'def'],
  Mild: ['spa', 'def'],
  Modest: ['spa', 'atk'],
  Naive: ['spe', 'spd'],
  Naughty: ['atk', 'spd'],
  Quiet: ['spa', 'spe'],
  Rash: ['spa', 'spd'],
  Relaxed: ['def', 'spe'],
  Sassy: ['spd', 'spe'],
  Timid: ['spe', 'atk']
};

const STAT_LABELS = {
  atk: 'Atk',
  def: 'Def',
  spa: 'SpA',
  spd: 'SpD',
  spe: 'Spe'
};

const NATURE_ES_TO_EN = {
  fuerte: 'Hardy',
  hurana: 'Lonely',
  audaz: 'Brave',
  firme: 'Adamant',
  picara: 'Naughty',
  osada: 'Bold',
  docil: 'Docile',
  placida: 'Relaxed',
  agitada: 'Impish',
  floja: 'Lax',
  miedosa: 'Timid',
  activa: 'Hasty',
  seria: 'Serious',
  alegre: 'Jolly',
  ingenua: 'Naive',
  modesta: 'Modest',
  afable: 'Mild',
  mansa: 'Quiet',
  timida: 'Bashful',
  alocada: 'Rash',
  serena: 'Calm',
  amable: 'Gentle',
  grosera: 'Sassy',
  cauta: 'Careful',
  rara: 'Quirky'
};

const NEUTRAL_NATURES = new Set([
  'Bashful',
  'Docile',
  'Hardy',
  'Quirky',
  'Serious'
]);

function normalizeNatureName(value) {
  return String(value ?? '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function resolveNatureName(value) {
  const normalized = normalizeNatureName(value);

  if (!normalized) return null;

  const english = [
    ...Object.keys(NATURE_EFFECTS),
    ...NEUTRAL_NATURES
  ].find(name => normalizeNatureName(name) === normalized);

  return english || NATURE_ES_TO_EN[normalized] || null;
}

export function getNatureEffect(natureName) {
  const key = resolveNatureName(natureName);

  if (!key) return '';

  if (NEUTRAL_NATURES.has(key)) {
    return 'Neutral';
  }

  const [up, down] = NATURE_EFFECTS[key];

  return `+${STAT_LABELS[up]} / -${STAT_LABELS[down]}`;
}

const keys = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
const labels = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'];

function statValue(key, base, iv, points, level, nature) {
  const scaled = (2 * base[key] + iv + points * 2) * level / 100;
  return key === 'hp'
    ? Math.floor(scaled + level + 10)
    : Math.floor((Math.floor(scaled) + 5) * nature[key]);
}

export function calculateStats(species, ivs, evs, level, nature) {
  return Object.fromEntries(keys.map(key => [
    key, statValue(key, pokedex[species], ivs[key], evs[key], level, natures[nature])
  ]));
}

// El OCR entrega estadísticas finales. No asumir que se gastaron los 66 puntos.
export function inferStatPoints({ species, stats, nature, level = 50 }, ivs = {}) {
  const base = pokedex[species];
  const modifiers = natures[resolveNatureName(nature)];
  if (!base || !modifiers || !Number.isInteger(level) || level < 1 || level > 100) {
    return { status: 'invalid' };
  }

  const candidates = {};
  const evs = {};
  let total = 0;
  for (const key of keys) {
    const iv = ivs[key] ?? 31;
    if (!Number.isInteger(stats?.[key]) || !Number.isInteger(iv) || iv < 0 || iv > 31) {
      return { status: 'invalid', key };
    }
    const matches = [];
    for (let points = 0; points <= 32; points++) {
      if (statValue(key, base, iv, points, level, modifiers) === stats[key]) {
        matches.push(points);
      }
    }
    if (!matches.length) return { status: 'incompatible', key };
    candidates[key] = matches;
    evs[key] = matches[0];
    total += evs[key];
  }
  if (total > 66) return { status: 'incompatible' };

  // Una alternativa es viable si cabe junto con los mínimos de las demás.
  for (const key of keys) {
    candidates[key] = candidates[key].filter(value => total - evs[key] + value <= 66);
  }
  if (keys.some(key => candidates[key].length > 1)) {
    return { status: 'ambiguous', candidates };
  }
  const spread = keys.map((key, i) => evs[key] ? evs[key] + ' ' + labels[i] : '')
    .filter(Boolean).join(' / ');
  return { status: 'ok', evs, line: spread ? 'EVs: ' + spread : '' };
}
