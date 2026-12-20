import { showdownBlock } from './showdownExport.mjs';
import { inferStatPoints } from './teamStats.mjs';
import speciesIds from './resources/Pokes/TranslatorPokes.js';
import pokedex from './resources/Showdown/pokedex.js';
import PokesEn from './resources/Pokes/PokesEn.js';
import PokesEs from './resources/Pokes/PokesEs.js';
import PokesEsLa from './resources/Pokes/PokesEsLa.js';
import PokesFre from './resources/Pokes/PokesFre.js';
import PokesGer from './resources/Pokes/PokesGer.js';
import PokesIta from './resources/Pokes/PokesIta.js';
import MovesEn from './resources/Moves/MovesEn.js';
import MovesEs from './resources/Moves/MovesEs.js';
import MovesEsLa from './resources/Moves/MovesEsLa.js';
import MovesFre from './resources/Moves/MovesFre.js';
import MovesGer from './resources/Moves/MovesGer.js';
import MovesIta from './resources/Moves/MovesIta.js';
import ItemsEn from './resources/Items/ItemsEn.js';
import ItemsEs from './resources/Items/ItemsEs.js';
import ItemsEsLa from './resources/Items/ItemsEsLa.js';
import ItemsFre from './resources/Items/ItemsFre.js';
import ItemsGer from './resources/Items/ItemsGer.js';
import ItemsIta from './resources/Items/ItemsIta.js';
import AbilitiesEn from './resources/Abilities/AbilitiesEn.js';
import AbilitiesEs from './resources/Abilities/AbilitiesEs.js';
import AbilitiesEsLa from './resources/Abilities/AbilitiesEsLa.js';
import AbilitiesFre from './resources/Abilities/AbilitiesFre.js';
import AbilitiesGer from './resources/Abilities/AbilitiesGer.js';
import AbilitiesIta from './resources/Abilities/AbilitiesIta.js';
import NaturesEn from './resources/Natures/NaturesEn.js';
import NaturesEs from './resources/Natures/NaturesEs.js';
import NaturesEsLa from './resources/Natures/NaturesEsLa.js';
import NaturesFre from './resources/Natures/NaturesFre.js';
import NaturesGer from './resources/Natures/NaturesGer.js';
import NaturesIta from './resources/Natures/NaturesIta.js';

const normalize = value => String(value ?? '').trim().toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'");

function dictionary(english, ...languages) {
  const names = new Map();
  for (const language of [english, ...languages]) {
    for (const [id, value] of Object.entries(language)) {
      const key = normalize(value);
      if (key && english[id] && !names.has(key)) names.set(key, english[id]);
    }
  }
  return value => names.get(normalize(value)) || '';
}

const speciesById = Object.fromEntries(Object.entries(speciesIds).map(([name,id]) => [id,name]));
const lookupPokes = dictionary(speciesById, PokesEn, PokesEs, PokesEsLa, PokesFre, PokesGer, PokesIta);
const lookupMoves = dictionary(MovesEn, MovesEs, MovesEsLa, MovesFre, MovesGer, MovesIta);
// English OCR names not yet assigned an ID in the shared item catalog.
export const imageItemsEn = { ...ItemsEn, froslassite: 'Froslassite' };
const lookupItems = dictionary(imageItemsEn, ItemsEs, ItemsEsLa, ItemsFre, ItemsGer, ItemsIta);
const lookupAbilities = dictionary(AbilitiesEn, AbilitiesEs, AbilitiesEsLa, AbilitiesFre, AbilitiesGer, AbilitiesIta);
const lookupNatures = dictionary(NaturesEn, NaturesEs, NaturesEsLa, NaturesFre, NaturesGer, NaturesIta);
const canonical = new Map(Object.keys(pokedex).map(name => [normalize(name), name]));

export function recognizedSpecies(value) {
  return canonical.get(normalize(value)) || lookupPokes(value);
}

const catalogs = {
  En: { moves: MovesEn, items: imageItemsEn, abilities: AbilitiesEn, natures: NaturesEn, species: PokesEn },
  EsLa: { moves: MovesEsLa, items: ItemsEsLa, abilities: AbilitiesEsLa, natures: NaturesEsLa, species: PokesEsLa },
  Es: { moves: MovesEs, items: ItemsEs, abilities: AbilitiesEs, natures: NaturesEs, species: PokesEs },
  Fre: { moves: MovesFre, items: ItemsFre, abilities: AbilitiesFre, natures: NaturesFre, species: PokesFre },
  Ger: { moves: MovesGer, items: ItemsGer, abilities: AbilitiesGer, natures: NaturesGer, species: PokesGer },
  Ita: { moves: MovesIta, items: ItemsIta, abilities: AbilitiesIta, natures: NaturesIta, species: PokesIta }
};

const natureIds = new Map(Object.entries(NaturesEn).map(([id, name]) => [name, id]));

// Only score text actually printed on the cards. Nature comes from the stat arrows.
export function prepareImageTeam(team, fallback = 'EsLa') {
  const fields = {
    moves: team.flatMap(p => p.moves),
    items: team.map(p => p.item),
    abilities: team.map(p => p.ability)
  };
  let language = Object.hasOwn(catalogs, fallback) ? fallback : 'EsLa';
  let best = 0;
  for (const [code, catalog] of Object.entries(catalogs)) {
    let score = 0;
    for (const [field, values] of Object.entries(fields)) {
      const names = new Set(Object.values(catalog[field]).map(normalize).filter(Boolean));
      score += values.filter(value => names.has(normalize(value))).length;
    }
    if (score > best || (score === best && code === fallback)) {
      language = code;
      best = score;
    }
  }
  const pokemon = team.map(p => {
    const id = natureIds.get(lookupNatures(p.nature));
    return {
      ...p,
      fromImage: true,
      name: recognizedSpecies(p.name) ? p.name : '',
      nature: catalogs[language].natures[id] || p.nature
    };
  });
  return { language, pokemon };
}

export function localizedSpecies(name, language) {
  const id = speciesIds[recognizedSpecies(name)];
  return catalogs[language]?.species[id] || name;
}

export function imageShowdown(team) {
  const missing = [];
  const review = [];
  const blocks = [];
  team.forEach((p, index) => {
    if (!p.fromImage && !p.name.trim()) return;
    const species = recognizedSpecies(p.name);
    if (!species) {
      missing.push(index + 1);
      return;
    }
    const translate = (value, lookup) => {
      const translated = lookup(value);
      if (!translated) review.push(index + 1);
      return translated;
    };
    const nature = translate(p.nature, lookupNatures);
    const item = p.item && translate(p.item, lookupItems);
    const ability = translate(p.ability, lookupAbilities);
    const { hp, atk, def, spatk: spa, spdef: spd, speed: spe } = p.ivs;
    const points = inferStatPoints({ species, nature, level: p.level, stats: { hp, atk, def, spa, spd, spe } });
    if (points.status !== 'ok') review.push(index + 1);
    blocks.push(showdownBlock({
      species, item, ability, nature,
      level: p.level !== 50 ? p.level : undefined,
      evs: points.line,
      moves: p.moves.map(move => translate(move, lookupMoves))
    }));
  });
  return { text: missing.length ? '' : blocks.join('\n\n'), missing, review: [...new Set(review)] };
}

