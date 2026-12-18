<template>
  <main
    class="match-record-page pc-theme-match"
    :class="{ 'theme-dark': isDark }"
  >
    <div class="view-container">
      <section class="form-card">
        <div
          v-if="loading"
          class="state-panel"
          aria-live="polite"
          aria-busy="true"
        >
          <img
            v-if="gifLoading"
            :src="gifLoading"
            class="loading-image"
            alt="Cargando Pokémon"
          >
          <span
            v-else
            class="loading-spinner"
            aria-hidden="true"
          />
        </div>

        <div
          v-else-if="loadingError"
          class="state-panel error-state"
          role="alert"
        >
          <h2>{{ $t('responseApisSeccion.oops') }}</h2>
          <p>{{ loadingError }}</p>
          <button
            type="button"
            class="button button-primary"
            @click="initializeView"
          >
            Reintentar
          </button>
        </div>

        <form
          v-else
          novalidate
          @submit.prevent="saveAll"
        >
          <header class="page-header">
            <div class="header-kicker">
              <span class="header-kicker-dot" aria-hidden="true" />
              {{ $t('matchRecordSection.subTittle1') }}
            </div>

            <h1>{{ $t('matchRecordSection.title') }}</h1>

            <p class="page-description">
              {{ $t('matchRecordSection.subTittle2') }}
            </p>

            <div class="header-stats" aria-label="Resumen del registro">
              <span class="stat-chip">
                <strong>{{ form.matches.length }}</strong>
                {{
                  form.matches.length === 1
                    ? 'ronda'
                    : 'rondas'
                }}
              </span>

              <span class="stat-chip">
                <strong>{{ completedMatches }}</strong>
                {{ $t('matchRecordSection.complete') }}
              </span>
            </div>
          </header>

          <section class="tournament-panel">
            <div class="field-group tournament-field">
              <label for="tournament-name">
                {{ $t('matchRecordSection.nameTournament') }}
              </label>
              <input
                id="tournament-name"
                v-model="form.tournamentName"
                :readonly="runOpened"
                :disabled="busy"
                class="form-control"
                type="text"
                autocomplete="organization"
                placeholder="Ej: Liga semanal, Regional..."
                @input="validationError = ''"
              >
              <small class="field-help">
                {{ t('matchRecordSection.runNameHelp') }}
              </small>
            </div>
            <button
              v-if="!runOpened"
              type="button"
              class="button button-primary"
              :disabled="busy || !form.tournamentName.trim()"
              @click="openRun()"
            >
              {{ t(opening ? 'matchRecordSection.openingRun' : 'matchRecordSection.openRun') }}
            </button>
          </section>

          <p
            v-if="validationError"
            ref="errorMessage"
            tabindex="-1"
            class="validation-message"
            role="alert"
            aria-live="assertive"
          >
            {{ validationError }}
          </p>

          <p v-if="statusMessage" role="status">{{ statusMessage }}</p>

          <fieldset class="run-editor" :disabled="busy" :aria-busy="busy">
            <div class="matches-list">
              <article
                v-for="match in [team, ...form.matches]"
                :key="match.clientId"
                class="match-card"
              >
                <header v-if="match !== team" class="match-header">
                  <div class="match-heading">
                    <span class="round-badge">
                      {{ $t('matchRecordSection.round') }}
                      {{ match.round }}
                    </span>

                    <h2>
                      {{
                        match.opponentName
                          ? `vs ${match.opponentName}`
                          : '...'
                      }}
                    </h2>
                  </div>

                  <button
                    v-if="!match.saved"
                    type="button"
                    class="button button-remove"
                    :aria-label="t('matchRecordSection.discardRound', { round: match.round })"
                    :title="t('matchRecordSection.discardRound', { round: match.round })"
                    @click="removeMatch(match)"
                  >
                    <span aria-hidden="true">✕</span>
                  </button>
                </header>

                <div v-if="match !== team" class="match-fields" :class="{ 'match-fields--draft': !match.saved }">
                  <div v-if="!match.saved" class="field-group">
                    <label :for="`round-${match.clientId}`">{{ t('matchRecordSection.round') }}</label>
                    <input
                      :id="`round-${match.clientId}`"
                      v-model.number="match.round"
                      class="form-control"
                      type="number"
                      min="1"
                      step="1"
                    >
                  </div>
                  <div class="field-group">
                    <label :for="`opponent-${match.clientId}`">
                      {{ $t('matchRecordSection.oponente') }}
                    </label>
                    <input
                      :id="`opponent-${match.clientId}`"
                      v-model.trim="match.opponentName"
                      class="form-control"
                      type="text"
                      autocomplete="off"
                      placeholder="Oponente"
                      maxlength="120"
                      @input="validationError = ''"
                    >
                  </div>

                  <div class="field-group">
                    <label :for="`result-${match.clientId}`">
                      {{ $t('matchRecordSection.result') }}
                    </label>
                    <select
                      :id="`result-${match.clientId}`"
                      v-model="match.result"
                      class="form-control"
                      :class="
                        match.result
                          ? `result-${match.result}`
                          : ''
                      "
                      @change="validationError = ''"
                    >
                      <option value="" disabled>
                        {{ $t('matchRecordSection.result') }}
                      </option>
                      <option value="win">
                        {{ $t('matchRecordSection.victory') }}
                      </option>
                      <option value="loss">
                        {{ $t('matchRecordSection.defeat') }}
                      </option>
                      <option value="tie">
                        {{ $t('matchRecordSection.draw') }}
                      </option>
                    </select>
                  </div>
                </div>

                <fieldset class="pokemon-section">
                  <legend>
                    <span>{{ t(match === team ? 'matchRecordSection.ownTeam' : 'matchRecordSection.opponentTeam') }}</span>
                    <span class="pokemon-progress">
                      {{ getSelectedPokemonCount(match) }}
                      / {{ POKEMON_SLOTS }}
                    </span>
                  </legend>

                  <div class="pokemon-grid">
                    <div
                      v-for="(_, pokemonIndex) in match.pokemons"
                      :key="`${match.clientId}-${pokemonIndex}`"
                      class="field-group pokemon-field"
                    >
                      <label
                        :for="getPokemonInputId(match, pokemonIndex)"
                      >
                        Pokémon {{ pokemonIndex + 1 }}
                      </label>

                      <div class="autocomplete">
                        <input
                          :id="getPokemonInputId(match, pokemonIndex)"
                          v-model="match.pokemons[pokemonIndex].name"
                          class="form-control"
                          type="text"
                          autocomplete="off"
                          placeholder="Pokémon"
                          role="combobox"
                          aria-autocomplete="list"
                          :aria-expanded="
                            isAutocompleteOpen(match, pokemonIndex)
                          "
                          :aria-controls="
                            getSuggestionListId(match, pokemonIndex)
                          "
                          @input="
                            onPokemonInput(match, pokemonIndex)
                          "
                          @focus="
                            openAutocomplete(match, pokemonIndex)
                          "
                          @keydown="
                            onPokemonKeyDown(
                              $event,
                              match,
                              pokemonIndex
                            )
                          "
                        >

                        <ul
                          v-if="
                            getSuggestions(match, pokemonIndex).length &&
                            isAutocompleteOpen(match, pokemonIndex)
                          "
                          :id="getSuggestionListId(match, pokemonIndex)"
                          class="suggestions"
                          role="listbox"
                        >
                          <li
                            v-for="(pokemon, suggestionIndex) in
                              getSuggestions(match, pokemonIndex)"
                            :key="pokemon.id"
                            class="suggestion-item"
                            :class="{
                              active:
                                suggestionIndex === activeSuggestionIndex
                            }"
                            role="option"
                            :aria-selected="
                              suggestionIndex === activeSuggestionIndex
                            "
                            @mousedown.prevent="
                              selectPokemon(
                                match,
                                pokemonIndex,
                                pokemon
                              )
                            "
                          >
                            <img
                              v-if="pokemon.imageUrl"
                              :src="pokemon.imageUrl"
                              class="pokemon-thumb"
                              :alt="`Imagen de ${pokemon.name}`"
                              width="32"
                              height="32"
                              loading="lazy"
                            >
                            <span>{{ pokemon.name }}</span>
                          </li>
                        </ul>
                      </div>
                      <img
                        v-if="match.pokemons[pokemonIndex].image"
                        :src="match.pokemons[pokemonIndex].image"
                        class="pokemon-thumb"
                        alt=""
                        width="32"
                        height="32"
                      >
                    </div>
                  </div>
                </fieldset>
                <button
                  v-if="match === team"
                  type="button"
                  class="button button-save"
                  :disabled="!teamDirty"
                  @click="saveRun({ saveTeam: true })"
                >
                  {{ t('matchRecordSection.saveTeam') }}
                </button>
                <button
                  v-else
                  type="button"
                  class="button button-save"
                  :disabled="!isDirty(match)"
                  @click="saveRun({ rounds: [match] })"
                >
                  {{ t('matchRecordSection.saveRound', { round: match.round }) }}
                </button>
              </article>
            </div>

            <div class="secondary-actions">
              <button
                type="button"
                class="button button-primary"
                @click="addMatch"
              >
                <span class="button-icon" aria-hidden="true">+</span>
                {{ $t('matchRecordSection.addOpponent') }}
              </button>
            </div>

            <footer class="save-actions">
              <button
                type="submit"
                class="button button-save"
                :disabled="!dirtyMatches.length || busy"
                :aria-busy="saving"
              >
                <span
                  v-if="saving"
                  class="button-spinner"
                  aria-hidden="true"
                />
                {{
                  saving
                    ? t('matchRecordSection.savingRun')
                    : t('matchRecordSection.saveRounds')
                }}
              </button>
            </footer>
          </fieldset>
        </form>
      </section>
    </div>
  </main>
</template>

<script setup>
import {
  computed,
  inject,
  onBeforeUnmount,
  onMounted,
  ref,
  unref,
  watch
} from 'vue';
import api from '@/services/api';
import Swal from 'sweetalert2';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/authStore';

const POKEMON_SLOTS = 6;
const MAX_SUGGESTIONS = 8;
const VALID_RESULTS = new Set(['win', 'loss', 'tie']);

let clientIdSequence = 0;

const mode = inject('mode', ref('light'));
const apiUrl = inject('apiUrl', '');
const gifLoading = inject('gifLoading', '');

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const { t } = useI18n();

const loading = ref(true);
const saving = ref(false);
const opening = ref(false);
const busy = computed(() => saving.value || opening.value);
const runOpened = ref(false);
const statusMessage = ref('');
const loadingError = ref('');
const validationError = ref('');
const errorMessage = ref(null);
watch(errorMessage, (element) => element?.focus(), { flush: 'post' });

const pokemonList = ref([]);
const activeSuggestionIndex = ref(-1);
const activeAutocompleteId = ref(null);

const isDark = computed(() => unref(mode) === 'dark');

const createClientId = () => {
  clientIdSequence += 1;
  return `match-${Date.now()}-${clientIdSequence}`;
};

const createEmptyPokemon = () => ({ name: '', id: null, image: '' });

const createPokemonGroup = (pokemons = []) => {
  const ordered = [...pokemons].sort((first, second) => first.slot - second.slot);
  return {
    clientId: createClientId(),
    pokemons: Array.from({ length: POKEMON_SLOTS }, (_, index) => {
      const pokemon = ordered[index];
      return pokemon
        ? { name: pokemon.name, id: pokemon.id == null ? null : Number(pokemon.id), image: pokemon.image || '' }
        : createEmptyPokemon();
    })
  };
};

const createMatch = (round, match = {}) => ({
  ...createPokemonGroup(match.pokemons),
  round,
  opponentName: match.opponentName || '',
  result: VALID_RESULTS.has(match.result) ? match.result : '',
  saved: null
});

const team = ref(createPokemonGroup());
const savedTeam = ref('[]');
const form = ref({ tournamentName: '', matches: [] });
const suggestions = ref({});

const teamIds = computed(() =>
  team.value.pokemons.filter((pokemon) => pokemon.id != null).map((pokemon) => pokemon.id)
);
const teamFingerprint = () => JSON.stringify(teamIds.value);
const hasUnselectedTeamPokemon = () =>
  team.value.pokemons.some((pokemon) => pokemon.id == null && pokemon.name.trim());
const teamDirty = computed(() =>
  teamFingerprint() !== savedTeam.value || hasUnselectedTeamPokemon()
);

const serializeMatch = (match) => ({
  round: match.round,
  opponentName: match.opponentName.trim(),
  result: match.result,
  pokemons: match.pokemons.map(({ id, name }) => ({ id, name: name.trim() }))
});
const isDirty = (match) => match.saved !== JSON.stringify(serializeMatch(match));
const dirtyMatches = computed(() => form.value.matches.filter(isDirty));
const saveAll = () => saveRun({ rounds: dirtyMatches.value });

const getSelectedPokemonCount = (match) =>
  match.pokemons.filter(
    (pokemon) =>
      pokemon.id != null &&
      pokemon.name.trim()
  ).length;

const completedMatches = computed(() =>
  form.value.matches.filter(
    (match) =>
      match.opponentName.trim() &&
      VALID_RESULTS.has(match.result) &&
      getSelectedPokemonCount(match) === POKEMON_SLOTS
  ).length
);

const buildApiUrl = (path) => {
  const baseUrl = String(unref(apiUrl) || '').replace(/\/+$/, '');
  const cleanPath = String(path || '').replace(/^\/+/, '');

  return `${baseUrl}/${cleanPath}`;
};

const getPokemonInputId = (match, pokemonIndex) =>
  `pokemon-${match.clientId}-${pokemonIndex}`;

const getSuggestionListId = (match, pokemonIndex) =>
  `pokemon-suggestions-${match.clientId}-${pokemonIndex}`;

const getAutocompleteId = (match, pokemonIndex) =>
  `${match.clientId}-${pokemonIndex}`;

const isAutocompleteOpen = (match, pokemonIndex) =>
  activeAutocompleteId.value ===
  getAutocompleteId(match, pokemonIndex);

const getSuggestions = (match, pokemonIndex) =>
  suggestions.value[getAutocompleteId(match, pokemonIndex)] || [];

const restorePendingForm = () => {
  try {
    const pending = JSON.parse(localStorage.getItem('pendingMatchForm'));
    if (!pending) return;

    form.value.tournamentName = pending.tournamentName || '';
    form.value.matches = (pending.matches || []).map((match, index) =>
      createMatch(match.round ?? index + 1, match)
    );
    if (pending.team) {
      team.value.pokemons = pending.team;
    }
  } catch (error) {
    console.error('Error restoring pending run:', error);
  }
};

const normalizeSearchText = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[♀]/g, ' f')
    .replace(/[♂]/g, ' m')
    .toLocaleLowerCase()
    .trim();

const normalizePokemonList = (data) => {
  const source = Array.isArray(data)
    ? data
    : Array.isArray(data?.data)
      ? data.data
      : [];

  return source
    .filter(
      (pokemon) =>
        pokemon &&
        pokemon.id != null &&
        typeof pokemon.name === 'string'
    )
    .map((pokemon) => ({
      ...pokemon,
      name: pokemon.name.trim(),
      searchName: normalizeSearchText(pokemon.name)
    }))
    .filter((pokemon) => pokemon.name);
};

const loadPokemons = async () => {
  const response = await api.get(
    buildApiUrl('pokemon-seeder')
  );

  const normalizedList = normalizePokemonList(response?.data);

  if (!normalizedList.length) {
    throw new Error('EMPTY_POKEMON_LIST');
  }

  pokemonList.value = normalizedList;
};

const initializeView = async () => {
  loading.value = true;
  loadingError.value = '';

  try {
    await loadPokemons();
    if (typeof route.query.run === 'string') {
      form.value.tournamentName = route.query.run;
      await openRun();
    } else {
      restorePendingForm();
    }
  } catch (error) {
    console.error('Error al cargar los Pokémon:', error);
    loadingError.value =
      t('responseApisSeccion.loadingDataError');
  } finally {
    loading.value = false;
  }
};

const addMatch = () => {
  const nextRound = 1 + Math.max(0, ...form.value.matches.map(({ round }) =>
    Number.isInteger(round) ? round : 0
  ));
  form.value.matches.push(createMatch(nextRound));
  validationError.value = '';
  closeSuggestions();
};

const removeMatch = (match) => {
  if (match.saved) return;

  form.value.matches = form.value.matches.filter((entry) => entry !== match);
  validationError.value = '';
  closeSuggestions();
};

const openAutocomplete = (match, pokemonIndex) => {
  activeAutocompleteId.value =
    getAutocompleteId(match, pokemonIndex);
  activeSuggestionIndex.value = -1;

  onPokemonInput(match, pokemonIndex, false);
};

const onPokemonInput = (
  match,
  pokemonIndex,
  clearSelectedId = true
) => {
  const pokemonSlot = match.pokemons[pokemonIndex];
  const autocompleteId = getAutocompleteId(match, pokemonIndex);

  if (clearSelectedId) {
    pokemonSlot.id = null;
    pokemonSlot.image = '';
  }

  validationError.value = '';
  activeSuggestionIndex.value = -1;

  const query = normalizeSearchText(pokemonSlot.name);

  if (query.length < 2) {
    suggestions.value[autocompleteId] = [];
    return;
  }

  suggestions.value[autocompleteId] =
    pokemonList.value
      .filter((pokemon) => pokemon.searchName.includes(query))
      .sort((firstPokemon, secondPokemon) => {
        const firstStartsWith =
          firstPokemon.searchName.startsWith(query);
        const secondStartsWith =
          secondPokemon.searchName.startsWith(query);

        if (firstStartsWith !== secondStartsWith) {
          return firstStartsWith ? -1 : 1;
        }

        return firstPokemon.name.localeCompare(
          secondPokemon.name
        );
      })
      .slice(0, MAX_SUGGESTIONS);
};

const selectPokemon = (
  match,
  pokemonIndex,
  pokemon
) => {
  match.pokemons[pokemonIndex] = {
    name: pokemon.name,
    id: Number(pokemon.id),
    image: pokemon.imageUrl || pokemon.image || ''
  };

  delete suggestions.value[getAutocompleteId(match, pokemonIndex)];
  validationError.value = '';
  closeSuggestions();
};

const onPokemonKeyDown = (
  event,
  match,
  pokemonIndex
) => {
  if (event.key === 'Escape') {
    event.preventDefault();
    closeSuggestions();
    return;
  }

  if (event.key === 'Tab') {
    closeSuggestions();
    return;
  }

  const suggestionList =
    getSuggestions(match, pokemonIndex);

  if (event.key === 'Enter') {
    event.preventDefault();

    if (
      activeSuggestionIndex.value >= 0 &&
      suggestionList[activeSuggestionIndex.value]
    ) {
      selectPokemon(
        match,
        pokemonIndex,
        suggestionList[activeSuggestionIndex.value]
      );
    }

    return;
  }

  if (!suggestionList.length) {
    return;
  }

  if (event.key === 'ArrowDown') {
    event.preventDefault();
    activeSuggestionIndex.value =
      (activeSuggestionIndex.value + 1) %
      suggestionList.length;
  }

  if (event.key === 'ArrowUp') {
    event.preventDefault();
    activeSuggestionIndex.value =
      (
        activeSuggestionIndex.value -
        1 +
        suggestionList.length
      ) % suggestionList.length;
  }
};

const closeSuggestions = () => {
  activeSuggestionIndex.value = -1;
  activeAutocompleteId.value = null;
};

const handleClickOutside = (event) => {
  if (
    event.target instanceof Element &&
    !event.target.closest('.autocomplete')
  ) {
    closeSuggestions();
  }
};

const getAuthData = () => {
  const session = authStore.getSessionIdentity();
  if (!session) throw new Error('INVALID_USER_TOKEN');

  const config = session.token ? { headers: { Authorization: 'Bearer ' + session.token } } : {};
  return { userId: session.userId, config };
};

const redirectToLogin = (query) => router.push({
  path: '/login',
  query: { redirect: router.resolve({ name: 'ViewAddMatchRecord', query }).fullPath }
});

const openRun = async () => {
  const name = form.value.tournamentName;
  if (busy.value || runOpened.value || !name.trim()) return;

  validationError.value = '';
  statusMessage.value = '';
  opening.value = true;
  try {
    if (teamDirty.value || dirtyMatches.value.length) {
      const { isConfirmed } = await Swal.fire({
        text: t('matchRecordSection.replaceDraft'),
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: t('matchRecordSection.openRun')
      });
      if (!isConfirmed) return;
    }

    if (!authStore.getSessionIdentity()) {
      await redirectToLogin({ run: name });
      return;
    }

    const { userId, config } = getAuthData();
    const { data } = await api.post(buildApiUrl('matches/run-detail'), { userId, name }, config);

    team.value = createPokemonGroup(data.team);
    savedTeam.value = teamFingerprint();
    form.value = {
      tournamentName: data.tournamentName,
      matches: data.matches.map((entry) => {
        const match = createMatch(entry.round, entry);
        match.saved = JSON.stringify(serializeMatch(match));
        return match;
      })
    };
    runOpened.value = true;
    suggestions.value = {};
    closeSuggestions();
  } catch (error) {
    validationError.value = error.response?.data?.message || t('matchRecordSection.openRunError');
  } finally {
    opening.value = false;
  }
};

const validateRounds = (rounds) => {
  for (const match of rounds) {
    const { round, opponentName, result, pokemons } = match;
    if (!Number.isInteger(round) || round < 1 ||
        form.value.matches.some((other) => other !== match && other.round === round)) {
      return t('matchRecordSection.invalidRound');
    }
    if (!opponentName.trim() || !VALID_RESULTS.has(result) ||
        pokemons.some(({ id, name }) => !Number.isInteger(id) || !name.trim())) {
      return t('matchRecordSection.incompleteRound', { round });
    }
  }
  return '';
};

const saveRun = async ({ saveTeam = false, rounds = [] }) => {
  if (busy.value || (!saveTeam && !rounds.length)) return;

  const tournamentName = form.value.tournamentName;
  statusMessage.value = '';
  validationError.value = !tournamentName.trim()
    ? t('matchRecordSection.missingRunName')
    : saveTeam && hasUnselectedTeamPokemon()
      ? t('matchRecordSection.invalidTeam')
      : validateRounds(rounds);
  if (validationError.value) return;

  saving.value = true;
  try {
    if (!authStore.getSessionIdentity()) {
      try {
        localStorage.setItem('pendingMatchForm', JSON.stringify({
          tournamentName,
          team: team.value.pokemons,
          matches: form.value.matches.map(serializeMatch)
        }));
      } catch (error) {
        console.error('Error saving pending run:', error);
      }
      await redirectToLogin();
      return;
    }

    const { userId, config } = getAuthData();
    const payload = { userId, tournamentName };
    if (saveTeam) payload.teamPokemonIds = teamIds.value;
    if (rounds.length) payload.matches = rounds.map(serializeMatch);

    const { data } = await api.patch(buildApiUrl('matches/run'), payload, config);
    if (data?.saved !== true) throw new Error('RUN_NOT_SAVED');

    runOpened.value = true;
    if (saveTeam) savedTeam.value = teamFingerprint();
    rounds.forEach((match, index) => {
      match.saved = JSON.stringify(payload.matches[index]);
    });
    statusMessage.value = t('matchRecordSection.saveRecordSuccess');
    try {
      localStorage.removeItem('pendingMatchForm');
    } catch (error) {
      console.error('Error clearing pending run:', error);
    }
  } catch (error) {
    validationError.value = error.response?.data?.message || t('matchRecordSection.saveRunError');
  } finally {
    saving.value = false;
  }
};

onMounted(() => {
  document.addEventListener('click', handleClickOutside);
  initializeView();
});

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside);
});
</script>

<style scoped src="@/assets/styles/match-record-common.css"></style>
<style scoped>
.run-editor {
  min-width: 0;
  padding: 0;
  margin: 0;
  border: 0;
}

.match-record-page {
  --page-bg: #faf8ff;
  --card-bg: rgba(255, 255, 255, 0.94);
  --match-bg: #fdfcff;
  --input-bg: #ffffff;
  --input-text: #292333;
  --suggestion-bg: #ffffff;
  --suggestion-hover: rgba(115, 87, 213, 0.08);
  --danger-bg: #9f3042;

  min-height: 100%;
  background:
    radial-gradient(
      circle at 10% 0%,
      rgba(115, 87, 213, 0.10),
      transparent 28rem
    ),
    radial-gradient(
      circle at 92% 18%,
      rgba(139, 114, 230, 0.08),
      transparent 24rem
    ),
    linear-gradient(180deg, #faf8ff 0%, #fff 56%, #fbf9ff 100%);
  color: var(--page-text);
}

.match-record-page.theme-dark {
  --page-bg: #14111c;
  --card-bg: rgba(35, 30, 46, 0.96);
  --match-bg: #211d2a;
  --input-bg: #2c2637;
  --input-text: #f7f3ff;
  --suggestion-bg: #2c2637;
  --suggestion-hover: rgba(146, 120, 231, 0.14);
  --danger-bg: #ad3b4d;

  background:
    radial-gradient(
      circle at 8% 0%,
      rgba(123, 95, 215, 0.14),
      transparent 30rem
    ),
    radial-gradient(
      circle at 94% 20%,
      rgba(146, 120, 231, 0.09),
      transparent 26rem
    ),
    linear-gradient(180deg, #14111c 0%, #191521 55%, #100d16 100%);
}

.match-record-page,
.match-record-page * {
  box-sizing: border-box;
}

.view-container {
  width: min(100%, 1180px);
  margin: 0 auto;
  padding: clamp(1rem, 3vw, 2.25rem);
}

.form-card {
  overflow: hidden;
  border: 1px solid var(--card-border);
  border-radius: 24px;
  background: var(--card-bg);
  box-shadow: var(--card-shadow);
  backdrop-filter: blur(12px);
}

.form-card > form {
  padding: 0 clamp(1rem, 3vw, 2rem) clamp(1.25rem, 3vw, 2rem);
}

.page-header {
  position: relative;
  margin: 0 clamp(-2rem, -3vw, -1rem) 1.75rem;
  padding: clamp(1.0rem, 3vw, 1.65rem);
  overflow: hidden;
  background:
    linear-gradient(
      135deg,
      var(--accent-dark) 0%,
      var(--accent) 58%,
      var(--accent-light) 100%
    );
  color: #ffffff;
  text-align: center;
  isolation: isolate;
}

.header-kicker {
  position: relative;
  z-index: 1;
  display: inline-flex;
  gap: 0.45rem;
  align-items: center;
  margin-bottom: 0.7rem;
  padding: 0.4rem 0.7rem;
  border: 1px solid rgba(255, 255, 255, 0.26);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.page-header h1 {
  position: relative;
  z-index: 1;
  margin: 0;
  font-size: clamp(1.75rem, 4.5vw, 2.7rem);
  line-height: 1.12;
  text-wrap: balance;
}

.page-description {
  position: relative;
  z-index: 1;
  max-width: 680px;
  margin: 0.75rem auto 0;
  color: rgba(255, 255, 255, 0.88);
  line-height: 1.6;
  text-wrap: balance;
}

.header-stats {
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
  justify-content: center;
  margin-top: 1.15rem;
}

.stat-chip {
  display: inline-flex;
  gap: 0.35rem;
  align-items: center;
  padding: 0.45rem 0.75rem;
  border: 1px solid rgba(255, 255, 255, 0.24);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  font-size: 0.88rem;
}

.tournament-panel {
  max-width: 760px;
  margin: 0 auto 1.5rem;
  padding: clamp(1rem, 2.5vw, 1.35rem);
  border: 1px solid var(--accent-border);
  border-radius: 16px;
  background:
    linear-gradient(135deg, var(--accent-soft), transparent 70%);
}

.tournament-panel > .button,
.match-card > .button {
  margin-top: 0.75rem;
}

.field-group {
  min-width: 0;
}

.field-group label {
  display: block;
  margin-bottom: 0.45rem;
  font-weight: 800;
  line-height: 1.3;
}

.field-help {
  display: block;
  margin-top: 0.45rem;
  color: var(--muted-text);
  line-height: 1.45;
}

.form-control {
  display: block;
  width: 100%;
  min-width: 0;
  min-height: 46px;
  padding: 0.72rem 0.88rem;
  border: 1px solid var(--input-border);
  border-radius: 11px;
  outline: none;
  background: var(--input-bg);
  color: var(--input-text);
  font: inherit;
  line-height: 1.3;
  transition:
    border-color 160ms ease,
    box-shadow 160ms ease,
    background-color 160ms ease,
    transform 160ms ease;
}

.form-control::placeholder {
  color: var(--muted-text);
  opacity: 0.78;
}

.form-control:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 0.23rem var(--focus-ring);
}

select.form-control {
  cursor: pointer;
}

select.form-control.result-win {
  border-color: #22a06b;
  box-shadow: inset 4px 0 0 #22a06b;
}

select.form-control.result-loss {
  border-color: var(--accent);
  box-shadow: inset 4px 0 0 var(--accent);
}

select.form-control.result-tie {
  border-color: #d69514;
  box-shadow: inset 4px 0 0 #d69514;
}

.validation-message {
  max-width: 760px;
  margin: -0.5rem auto 1.25rem;
  padding: 0.85rem 1rem;
  border: 1px solid var(--accent-border);
  border-radius: 12px;
  background: var(--accent-soft);
  color: var(--accent-dark);
  font-weight: 800;
  text-align: center;
}

.theme-dark .validation-message {
  color: var(--accent-light);
}

.matches-list {
  display: grid;
  gap: 1.35rem;
}

.match-card {
  position: relative;
  min-width: 0;
  padding: clamp(1rem, 2.6vw, 1.5rem);
  overflow: visible;
  border: 1px solid var(--card-border);
  border-radius: 18px;
  background: var(--match-bg);
  box-shadow: 0 12px 28px rgba(77, 49, 150, 0.06);
}

.match-card::before {
  position: absolute;
  top: 1rem;
  bottom: 1rem;
  left: 0;
  width: 4px;
  border-radius: 0 999px 999px 0;
  background: linear-gradient(
    180deg,
    var(--accent),
    var(--accent-strong)
  );
  content: '';
  box-shadow: 0 0 16px var(--accent-glow);
}

.match-header {
  display: flex;
  gap: 1rem;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 1.15rem;
  padding-left: 0.25rem;
}

.match-heading {
  min-width: 0;
}

.round-badge {
  display: inline-flex;
  align-items: center;
  margin-bottom: 0.45rem;
  padding: 0.32rem 0.6rem;
  border: 1px solid var(--accent-border);
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent-strong);
  font-size: 0.76rem;
  font-weight: 900;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.theme-dark .round-badge {
  color: var(--accent-light);
}

.match-heading h2 {
  margin: 0;
  overflow: hidden;
  font-size: clamp(1.08rem, 3vw, 1.35rem);
  line-height: 1.3;
  text-overflow: ellipsis;
  overflow-wrap: anywhere;
}

.match-fields {
  display: grid;
  grid-template-columns:
    minmax(0, 1.4fr)
    minmax(190px, 0.6fr);
  gap: 1rem;
  margin-bottom: 1.35rem;
}

.match-fields--draft {
  grid-template-columns: minmax(80px, 0.4fr) minmax(0, 1.4fr) minmax(150px, 0.6fr);
}

.pokemon-section {
  min-width: 0;
  margin: 0;
  padding: 1rem;
  border: 1px solid var(--card-border);
  border-radius: 14px;
  background: var(--card-bg);
  background: color-mix(in srgb, var(--card-bg) 70%, transparent);
}

.pokemon-section legend {
  display: flex;
  width: auto;
  gap: 0.75rem;
  align-items: center;
  margin: 0;
  padding: 0 0.45rem;
  color: var(--page-text);
  font-size: 1rem;
  font-weight: 900;
}

.pokemon-progress {
  padding: 0.22rem 0.5rem;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent-strong);
  font-size: 0.75rem;
}

.theme-dark .pokemon-progress {
  color: var(--accent-light);
}

.pokemon-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
}

.autocomplete {
  position: relative;
}

.suggestions {
  position: absolute;
  z-index: 80;
  top: calc(100% + 0.35rem);
  right: 0;
  left: 0;
  max-height: 280px;
  margin: 0;
  padding: 0.35rem;
  overflow-y: auto;
  border: 1px solid var(--input-border);
  border-radius: 11px;
  background: var(--suggestion-bg);
  box-shadow: 0 18px 36px rgba(48, 35, 70, 0.18);
  list-style: none;
}

.suggestion-item {
  display: flex;
  min-height: 44px;
  gap: 0.65rem;
  align-items: center;
  padding: 0.55rem 0.65rem;
  border-radius: 8px;
  cursor: pointer;
  overflow-wrap: anywhere;
}

.suggestion-item:hover,
.suggestion-item.active {
  background: var(--suggestion-hover);
  color: var(--accent-strong);
}

.theme-dark .suggestion-item:hover,
.theme-dark .suggestion-item.active {
  color: var(--accent-light);
}

.pokemon-thumb {
  width: 32px;
  height: 32px;
  flex: 0 0 32px;
  object-fit: contain;
}

.secondary-actions,
.save-actions {
  display: flex;
  gap: 0.75rem;
  margin-top: 1.35rem;
}

.secondary-actions {
  justify-content: flex-start;
}

.save-actions {
  justify-content: flex-end;
  padding-top: 1.35rem;
  border-top: 1px solid var(--card-border);
}

.button {
  display: inline-flex;
  min-height: 44px;
  gap: 0.5rem;
  align-items: center;
  justify-content: center;
  padding: 0.68rem 1.05rem;
  border: 0;
  border-radius: 11px;
  color: #ffffff;
  font: inherit;
  font-weight: 800;
  line-height: 1.2;
  cursor: pointer;
  transition:
    transform 140ms ease,
    filter 140ms ease,
    box-shadow 140ms ease;
}

.button:hover:not(:disabled) {
  filter: brightness(1.04);
  transform: translateY(-2px);
}

.button:focus-visible {
  outline: 3px solid var(--focus-ring);
  outline-offset: 3px;
}

.button:disabled {
  cursor: not-allowed;
  opacity: 0.62;
}

.button-primary,
.button-save {
  background:
    linear-gradient(
      135deg,
      var(--accent-strong),
      var(--accent),
      var(--accent-light)
    );
  box-shadow: 0 10px 22px var(--accent-glow);
}

.button-save {
  min-width: 180px;
}

.button-remove {
  min-width: 40px;
  min-height: 40px;
  padding: 0.45rem 0.72rem;
  background: var(--danger-bg);
  box-shadow: 0 8px 18px rgba(159, 48, 66, 0.18);
}

.button-icon {
  display: inline-grid;
  width: 1.4rem;
  height: 1.4rem;
  place-items: center;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.18);
  font-size: 1.05rem;
}

.button-spinner,
.loading-spinner {
  display: inline-block;
  border: 3px solid currentColor;
  border-top-color: transparent;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.button-spinner {
  width: 18px;
  height: 18px;
}

.state-panel {
  display: grid;
  min-height: 420px;
  place-items: center;
  align-content: center;
  gap: 1rem;
  padding: 2rem;
  text-align: center;
}

.loading-image {
  display: block;
  /*max-width: min(100%, 240px);*/
  height: auto;
  object-fit: contain;
}

.loading-spinner {
  width: 66px;
  height: 66px;
  color: var(--accent);
  filter: drop-shadow(0 0 10px var(--accent-glow));
}

.error-state {
  color: var(--page-text);
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 767.98px) {
  .match-fields {
    grid-template-columns: 1fr;
  }

  .pokemon-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 479.98px) {
  .view-container {
    padding: 0.65rem;
  }

  .form-card {
    border-radius: 16px;
  }

  .form-card > form {
    padding-right: 0.8rem;
    padding-left: 0.8rem;
  }

  .page-header {
    margin-right: -0.8rem;
    margin-left: -0.8rem;
  }

  .match-card {
    border-radius: 14px;
  }

  .pokemon-section {
    padding: 0.8rem;
  }

  .pokemon-grid {
    grid-template-columns: 1fr;
  }

  .secondary-actions,
  .save-actions {
    align-items: stretch;
  }

  .secondary-actions .button,
  .save-actions .button {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .button {
    transition: none;
  }

  .button:hover:not(:disabled) {
    transform: none;
  }

  .button-spinner,
  .loading-spinner {
    animation-duration: 1.4s;
  }
}
</style>
