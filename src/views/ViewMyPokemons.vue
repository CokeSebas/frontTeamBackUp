<template>
  <main
    class="pokemons-page pc-theme-pokemon-list"
    :class="{ 'pokemons-page--dark': isDark }"
  >
    <div class="container py-4 py-lg-5">
      <header class="pokemons-header text-center">
        <h1 class="pokemons-header__title">
          {{ $t('pokemonsSeccion.myTitle') }}
        </h1>

        <p class="pokemons-header__subtitle">
          {{ $t('pokemonsSeccion.subtitle') }}
        </p>

        <div class="pokemons-header__actions">
          <router-link
            class="btn btn-outline-success pokemons-header__action"
            to="/vgc/create-pokemon"
          >
            {{ $t('buttons.createPokemon') }}
          </router-link>

          <button
            type="button"
            class="btn btn-success pokemons-header__action"
            :disabled="!canCreateTeam || isCopyingTeam"
            :aria-busy="isCopyingTeam"
            @click="createTeam"
          >
            <span
              v-if="isCopyingTeam"
              class="spinner-border spinner-border-sm"
              aria-hidden="true"
            ></span>

            {{
              isCopyingTeam
                ? 'Copiando equipo...'
                : $t('buttons.obtainFormatSd')
            }}
          </button>
        </div>
      </header>

      <section
        v-if="sessionError"
        class="state-card state-card--error"
        role="alert"
      >
        <h2 class="state-card__title">
          Sesión no válida
        </h2>

        <p class="state-card__text">
          {{ sessionError }}
        </p>

        <button
          type="button"
          class="btn btn-outline-success"
          @click="goToLogin"
        >
          Iniciar sesión
        </button>
      </section>

      <template v-else>
        <section
          class="filters-card"
          aria-label="Filtros de Pokémon"
        >
          <div class="filters-grid">
            <div class="filter-field">
              <label
                class="visually-hidden"
                for="pokemon-search"
              >
                Buscar Pokémon
              </label>

              <div class="search-control">
                <input
                  id="pokemon-search"
                  v-model.trim="searchQuery"
                  type="search"
                  class="form-control"
                  autocomplete="off"
                  :placeholder="$t('pokemonsSeccion.searchPokemon')"
                >

                <button
                  v-if="searchQuery"
                  type="button"
                  class="search-control__clear"
                  aria-label="Limpiar búsqueda"
                  @click="searchQuery = ''"
                >
                  ×
                </button>
              </div>
            </div>

            <div class="filter-field">
              <label
                class="visually-hidden"
                for="pokemon-subformat"
              >
                {{ $t('teamsSeccion.subFormat') }}
              </label>

              <div class="subformat-control">
                <select
                  id="pokemon-subformat"
                  v-model="searchSubFormat"
                  class="form-select"
                  :disabled="isLoadingSubFormats"
                >
                  <option value="">
                    {{ $t('teamsSeccion.subFormat') }}
                  </option>

                  <option
                    v-for="subFormat in subFormats"
                    :key="subFormat.id"
                    :value="subFormat.name"
                  >
                    {{ subFormat.name }}
                  </option>
                </select>

                <button
                  v-if="subFormatsError"
                  type="button"
                  class="btn btn-outline-success"
                  :disabled="isLoadingSubFormats"
                  @click="loadSubFormats"
                >
                  Reintentar
                </button>
              </div>
            </div>
          </div>

          <div class="filters-card__footer">
            <p
              v-if="!isLoading && !loadError"
              class="filters-card__summary"
              aria-live="polite"
            >
              {{ filteredPokemons.length }}
              {{
                filteredPokemons.length === 1
                  ? 'Pokémon encontrado'
                  : 'Pokémon encontrados'
              }}
            </p>

            <button
              v-if="hasActiveFilters"
              type="button"
              class="filters-card__clear"
              @click="clearFilters"
            >
              Limpiar filtros
            </button>
          </div>

          <p
            v-if="subFormatsError"
            class="filters-card__error"
            role="alert"
          >
            {{ subFormatsError }}
          </p>
        </section>

        <section
          v-if="!isLoading && !loadError"
          class="selection-card"
          aria-live="polite"
        >
          <div>
            <p class="selection-card__title">
              Equipo seleccionado
            </p>
            <p class="selection-card__description">
              Selecciona exactamente seis Pokémon para copiar el formato.
            </p>
          </div>

          <div class="selection-card__actions">
            <span class="selection-card__count">
              {{ selectedPokemonIds.length }}/6
            </span>

            <button
              v-if="selectedPokemonIds.length"
              type="button"
              class="selection-card__clear"
              @click="clearSelection"
            >
              Limpiar selección
            </button>
          </div>
        </section>

        <section
          v-if="isLoading"
          class="state-card"
          aria-label="Cargando Pokémon"
          aria-live="polite"
          aria-busy="true"
        >
          <img
            v-if="gifLoading"
            :src="gifLoading"
            class="state-card__loader-image"
            alt="Cargando Pokémon"
          >

          <span
            v-else
            class="spinner-border text-success"
            role="status"
            aria-hidden="true"
          ></span>
        </section>

        <section
          v-else-if="loadError"
          class="state-card state-card--error"
          role="alert"
        >
          <h2 class="state-card__title">
            {{ $t('responseApisSeccion.oops') }}
          </h2>

          <p class="state-card__text">
            {{ loadError }}
          </p>

          <button
            type="button"
            class="btn btn-outline-success"
            @click="loadPokemons"
          >
            Reintentar
          </button>
        </section>

        <template v-else>
          <section
            v-if="currentItems.length"
            class="pokemons-grid"
            aria-label="Listado de Pokémon"
            aria-live="polite"
          >
            <article
              v-for="pokemon in currentItems"
              :key="pokemon.id"
              class="pokemon-card"
              :class="{ 'pokemon-card--selected': isPokemonSelected(pokemon) }"
            >
              <div class="pokemon-card__content">
                <div class="pokemon-card__heading">
                  <h2 class="pokemon-card__title">
                    {{ pokemon.name }}
                  </h2>

                  <span
                    v-if="pokemon.subFormatName"
                    class="pokemon-card__format"
                    :title="pokemon.subFormatName"
                  >
                    {{ pokemon.subFormatName }}
                  </span>
                </div>

                <div class="pokemon-card__main">
                  <div class="pokemon-card__image-wrapper">
                    <img
                      v-if="pokemon.imgPokemon && !pokemon.imageError"
                      :src="pokemon.imgPokemon"
                      class="pokemon-card__image"
                      :alt="pokemon.name"
                      loading="lazy"
                      decoding="async"
                      @error="setPokemonImageError(pokemon)"
                    >

                    <div
                      v-else
                      class="pokemon-card__image-placeholder"
                      role="img"
                      :aria-label="`${pokemon.name} sin imagen disponible`"
                    >
                      Sin imagen
                    </div>
                  </div>

                  <dl class="pokemon-card__data">
                    <div v-if="shouldShowTeraType(pokemon)">
                      <dt>{{ $t('pokemonsSeccion.teraType') }}</dt>
                      <dd>{{ pokemon.teraType || '-' }}</dd>
                    </div>

                    <div>
                      <dt>{{ $t('pokemonsSeccion.item') }}</dt>
                      <dd>{{ pokemon.item || '-' }}</dd>
                    </div>

                    <div>
                      <dt>{{ $t('pokemonsSeccion.evsSpread') }}</dt>
                      <dd>{{ pokemon.evs || '-' }}</dd>
                    </div>
                  </dl>
                </div>

                <div class="pokemon-card__footer">
                  <label
                    class="pokemon-selector"
                    :class="{
                      'pokemon-selector--selected': isPokemonSelected(pokemon),
                      'pokemon-selector--disabled':
                        isMaxSelected && !isPokemonSelected(pokemon)
                    }"
                    :for="`pokemon-select-${pokemon.id}`"
                  >
                    <input
                      :id="`pokemon-select-${pokemon.id}`"
                      class="pokemon-selector__input"
                      type="checkbox"
                      :checked="isPokemonSelected(pokemon)"
                      :disabled="
                        isMaxSelected &&
                        !isPokemonSelected(pokemon)
                      "
                      @change="toggleSelection(pokemon)"
                    >

                    <span aria-hidden="true">
                      {{ isPokemonSelected(pokemon) ? '✓' : '+' }}
                    </span>

                    {{
                      isPokemonSelected(pokemon)
                        ? 'Seleccionado'
                        : 'Seleccionar'
                    }}
                  </label>

                  <router-link
                    class="btn btn-outline-success pokemon-card__link"
                    :to="`/vgc/my-pokemon-detail/${encodeURIComponent(pokemon.id)}`"
                    :aria-label="`${$t('buttons.seePokemon')}: ${pokemon.name}`"
                  >
                    {{ $t('buttons.seePokemon') }}
                  </router-link>
                </div>
              </div>
            </article>
          </section>

          <section
            v-else
            class="state-card"
            aria-live="polite"
          >
            <h2 class="state-card__title">
              {{ $t('pokemonsSeccion.notFound') }}
            </h2>

            <p class="state-card__text">
              Cambia los filtros o crea un nuevo Pokémon.
            </p>

            <button
              v-if="hasActiveFilters"
              type="button"
              class="btn btn-outline-success"
              @click="clearFilters"
            >
              Limpiar filtros
            </button>
          </section>

          <div
            v-if="filteredPokemons.length > itemsPerPage"
            class="pagination-wrapper"
          >
            <Paginator
              :key="paginationKey"
              :items="filteredPokemons"
              :items-per-page="itemsPerPage"
              @page-changed="handlePageChanged"
            />
          </div>
        </template>
      </template>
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
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
//import axios from 'axios';
import api from '@/services/api';
import Swal from 'sweetalert2';
import { jwtDecode } from 'jwt-decode';

import Paginator from '@/components/AppPaginator.vue';
import { createEvent } from '@/services/eventService';
import { trackAppEvent } from "@/services/appEventService";	

const apiUrl = inject('apiUrl', '');
const gifLoading = inject('gifLoading', null);
const mode = inject('mode', 'light');

const router = useRouter();
const route = useRoute();
const { t } = useI18n();

const itemsPerPage = 9;

const pokemons = ref([]);
const subFormats = ref([]);
const currentItems = ref([]);
const selectedPokemonIds = ref([]);

const searchQuery = ref('');
const searchSubFormat = ref('');

const isLoading = ref(true);
const isLoadingSubFormats = ref(false);
const isCopyingTeam = ref(false);

const loadError = ref('');
const subFormatsError = ref('');
const sessionError = ref('');

let pokemonsController = null;
let subFormatsController = null;

const isDark = computed(() => unref(mode) === 'dark');

const isMaxSelected = computed(
  () => selectedPokemonIds.value.length >= 6
);

const canCreateTeam = computed(
  () => selectedPokemonIds.value.length === 6
);

const hasActiveFilters = computed(
  () =>
    Boolean(searchQuery.value.trim()) ||
    Boolean(searchSubFormat.value)
);

const normalizeSearchValue = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase();

const filteredPokemons = computed(() => {
  const query = normalizeSearchValue(searchQuery.value);
  const selectedSubFormat = normalizeSearchValue(
    searchSubFormat.value
  );

  return pokemons.value.filter((pokemon) => {
    const matchesName = normalizeSearchValue(
      pokemon.name
    ).includes(query);

    const matchesSubFormat = selectedSubFormat
      ? normalizeSearchValue(pokemon.subFormatName) ===
        selectedSubFormat
      : true;

    return matchesName && matchesSubFormat;
  });
});

const paginationKey = computed(
  () =>
    `${normalizeSearchValue(searchQuery.value)}|` +
    `${normalizeSearchValue(searchSubFormat.value)}|` +
    `${filteredPokemons.value.length}`
);

const buildApiUrl = (path) => {
  const baseUrl = String(unref(apiUrl) || '')
    .trim()
    .replace(/\/+$/, '');

  const cleanPath = String(path || '')
    .trim()
    .replace(/^\/+/, '');

  return baseUrl
    ? `${baseUrl}/${cleanPath}`
    : `/${cleanPath}`;
};

const normalizeArrayResponse = (data) => {
  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.data)) {
    return data.data;
  }

  if (Array.isArray(data?.salida?.[0]?.data)) {
    return data.salida[0].data;
  }

  return [];
};

const normalizeNumber = (value) => {
  const numericValue = Number(value);

  return Number.isFinite(numericValue)
    ? numericValue
    : null;
};

const normalizePokemons = (data) => {
  const normalized = normalizeArrayResponse(data)
    .filter(
      (pokemon) =>
        pokemon &&
        typeof pokemon === 'object' &&
        (
          pokemon.id != null ||
          pokemon.pokemonId != null ||
          pokemon.pokemon_id != null
        )
    )
    .map((pokemon, index) => ({
      id:
        pokemon.id ??
        pokemon.pokemonId ??
        pokemon.pokemon_id,
      name:
        String(
          pokemon.name ??
          pokemon.nickPoke ??
          pokemon.nick_poke ??
          `Pokémon ${index + 1}`
        ).trim() || `Pokémon ${index + 1}`,
      imgPokemon: String(
        pokemon.imgPokemon ??
        pokemon.img_pokemon ??
        pokemon.imageUrl ??
        ''
      ).trim(),
      subFormatName: String(
        pokemon.subFormatName ??
        pokemon.sub_format_name ??
        pokemon.abrevSubFormat ??
        ''
      ).trim(),
      subFormatId: normalizeNumber(
        pokemon.subFormatId ??
        pokemon.sub_format_id
      ),
      teraType: String(
        pokemon.teraType ??
        pokemon.tera_type ??
        ''
      ).trim(),
      item: String(pokemon.item ?? '').trim(),
      evs: String(
        pokemon.evs ??
        pokemon.evsSpread ??
        pokemon.evs_spread ??
        ''
      ).trim(),
      pasteSd: String(
        pokemon.pasteSd ??
        pokemon.paste_sd ??
        ''
      ).trim(),
      imageError: false
    }));

  return Array.from(
    new Map(
      normalized.map((pokemon) => [
        String(pokemon.id),
        pokemon
      ])
    ).values()
  );
};

const normalizeSubFormats = (data) => {
  const normalized = normalizeArrayResponse(data)
    .filter(
      (subFormat) =>
        subFormat &&
        typeof subFormat === 'object' &&
        subFormat.id != null
    )
    .map((subFormat) => ({
      id: subFormat.id,
      name: String(
        subFormat.subFormatName ??
        subFormat.abrevSubFormat ??
        subFormat.name ??
        ''
      ).trim()
    }))
    .filter((subFormat) => subFormat.name);

  return Array.from(
    new Map(
      normalized.map((subFormat) => [
        normalizeSearchValue(subFormat.name),
        subFormat
      ])
    ).values()
  ).sort((first, second) =>
    first.name.localeCompare(second.name, undefined, {
      sensitivity: 'base'
    })
  );
};

const isCanceledRequest = (error) =>
  error?.name === 'CanceledError' ||
  error?.code === 'ERR_CANCELED';

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  fallback;

const getSessionData = () => {
  const token = localStorage.getItem('token');

  if (!token) {
    return null;
  }

  try {
    const decodedToken = jwtDecode(token);
    const userId =
      decodedToken?.userId ??
      decodedToken?.id ??
      null;

    return userId == null
      ? null
      : { token, userId };
  } catch (error) {
    console.error('Token inválido:', error);
    return null;
  }
};

const goToLogin = () => {
  router.push({
    path: '/login',
    query: {
      redirect: route.fullPath
    }
  });
};

const registerListEvent = async () => {
  try {
    await createEvent({
      userAgent: navigator.userAgent,
      date: new Date().toISOString(),
      type: 'list_pokemons_user',
      description:
        `userName: ${localStorage.getItem('userName') || ''} ` +
        'listado de pokemons'
    });
  } catch (error) {
    console.warn(
      'No se pudo registrar el evento del listado:',
      error
    );
  }
};

const trackAppEventSafely = async (eventData) => {
  try {
    await trackAppEvent(apiUrl, eventData);
  } catch (error) {
    console.warn('No se pudo registrar el evento de la aplicación:', error);
  }
};

const loadPokemons = async () => {
  const session = getSessionData();

  if (!session) {
    pokemonsController?.abort();
    isLoading.value = false;
    sessionError.value =
      'Tu sesión no es válida. Inicia sesión nuevamente.';
    pokemons.value = [];
    selectedPokemonIds.value = [];
    return;
  }

  pokemonsController?.abort();

  const controller = new AbortController();
  pokemonsController = controller;

  sessionError.value = '';
  isLoading.value = true;
  loadError.value = '';

  try {
    const response = await api.get(
      buildApiUrl(`pokemon/pokes-user/${session.userId}`),
      {
        headers: {
          Authorization: `Bearer ${session.token}`
        },
        signal: controller.signal
      }
    );

    if (pokemonsController !== controller) {
      return;
    }

    pokemons.value = normalizePokemons(response?.data);
    selectedPokemonIds.value = [];

    void registerListEvent();

    void trackAppEventSafely({
      userAgent: navigator.userAgent,
      date: new Date().toISOString(),
      type: 'list_pokemons_user',
      description:
        `userName: ${localStorage.getItem('userName') || ''} ` +
        'listado de pokemons'
    });
    
  } catch (error) {
    if (isCanceledRequest(error)) {
      return;
    }

    console.error('Error al cargar Pokémon:', error);

    if (error?.response?.status === 401) {
      sessionError.value =
        'Tu sesión expiró. Inicia sesión nuevamente.';
      pokemons.value = [];
      selectedPokemonIds.value = [];
      return;
    }

    pokemons.value = [];
    selectedPokemonIds.value = [];
    loadError.value = getErrorMessage(
      error,
      t('responseApisSeccion.loadingDataError') ||
        'No se pudieron cargar los Pokémon.'
    );
  } finally {
    if (pokemonsController === controller) {
      isLoading.value = false;
      pokemonsController = null;
    }
  }
};

const loadSubFormats = async () => {
  subFormatsController?.abort();

  const controller = new AbortController();
  subFormatsController = controller;

  isLoadingSubFormats.value = true;
  subFormatsError.value = '';

  try {
    const response = await api.get(
      buildApiUrl('subformats'),
      {
        signal: controller.signal
      }
    );

    if (subFormatsController !== controller) {
      return;
    }

    subFormats.value = normalizeSubFormats(response?.data);
  } catch (error) {
    if (isCanceledRequest(error)) {
      return;
    }

    console.error('Error al cargar subformatos:', error);

    subFormats.value = [];
    subFormatsError.value = getErrorMessage(
      error,
      'No se pudieron cargar los subformatos.'
    );
  } finally {
    if (subFormatsController === controller) {
      isLoadingSubFormats.value = false;
      subFormatsController = null;
    }
  }
};

const isPokemonSelected = (pokemon) =>
  selectedPokemonIds.value.includes(pokemon.id);

const toggleSelection = async (pokemon) => {
  if (isPokemonSelected(pokemon)) {
    selectedPokemonIds.value =
      selectedPokemonIds.value.filter(
        (pokemonId) => pokemonId !== pokemon.id
      );
    return;
  }

  if (isMaxSelected.value) {
    return;
  }

  selectedPokemonIds.value = [
    ...selectedPokemonIds.value,
    pokemon.id
  ];

  if (selectedPokemonIds.value.length === 6) {
    await Swal.fire({
      title: t('pokemonsSeccion.tittleSwal'),
      text: t('pokemonsSeccion.subTittleSwal'),
      icon: 'info',
      confirmButtonText: t('buttons.accept')
    });

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }
};

const copyToClipboard = async (text) => {
  if (
    navigator.clipboard &&
    window.isSecureContext
  ) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const temporaryTextarea =
    document.createElement('textarea');

  try {
    temporaryTextarea.value = text;
    temporaryTextarea.setAttribute('readonly', '');
    temporaryTextarea.style.position = 'fixed';
    temporaryTextarea.style.left = '-9999px';
    temporaryTextarea.style.opacity = '0';

    document.body.appendChild(temporaryTextarea);
    temporaryTextarea.select();

    const copied = document.execCommand('copy');

    if (!copied) {
      throw new Error('CLIPBOARD_COPY_FAILED');
    }
  } finally {
    temporaryTextarea.remove();
  }
};

const createTeam = async () => {
  if (!canCreateTeam.value || isCopyingTeam.value) {
    return;
  }

  const pokemonById = new Map(
    pokemons.value.map((pokemon) => [
      pokemon.id,
      pokemon
    ])
  );

  const selectedPokemons = selectedPokemonIds.value
    .map((pokemonId) => pokemonById.get(pokemonId))
    .filter(Boolean);

  if (selectedPokemons.length !== 6) {
    await Swal.fire({
      title: t('pokemonsSeccion.modalTittle'),
      text: 'Selecciona exactamente seis Pokémon.',
      icon: 'warning',
      confirmButtonText: t('buttons.accept')
    });
    return;
  }

  const pokemonsWithoutPaste = selectedPokemons
    .filter((pokemon) => !pokemon.pasteSd)
    .map((pokemon) => pokemon.name);

  if (pokemonsWithoutPaste.length) {
    await Swal.fire({
      title: t('pokemonsSeccion.modalTittle'),
      text:
        'No se pudo generar el equipo porque falta información en: ' +
        pokemonsWithoutPaste.join(', '),
      icon: 'error',
      confirmButtonText: t('buttons.accept')
    });
    return;
  }

  const pasteSdTeam = selectedPokemons
    .map((pokemon) => pokemon.pasteSd)
    .join('\n\n');

  isCopyingTeam.value = true;

  try {
    await copyToClipboard(pasteSdTeam);

    await Swal.fire({
      title: t('pokemonsSeccion.modalTittle'),
      text: t('pokemonsSeccion.pasteForSd'),
      icon: 'success',
      confirmButtonText: t('buttons.accept')
    });
  } catch (error) {
    console.error('Error al copiar el equipo:', error);

    await Swal.fire({
      title: t('pokemonsSeccion.modalTittle'),
      text: 'No se pudo copiar el equipo al portapapeles.',
      icon: 'error',
      confirmButtonText: t('buttons.accept')
    });
  } finally {
    isCopyingTeam.value = false;
  }
};

const clearFilters = () => {
  searchQuery.value = '';
  searchSubFormat.value = '';
};

const clearSelection = () => {
  selectedPokemonIds.value = [];
};

const setPokemonImageError = (pokemon) => {
  pokemon.imageError = true;
};

const shouldShowTeraType = (pokemon) =>
  pokemon.subFormatId !== null &&
  pokemon.subFormatId < 6;

const handlePageChanged = (paginatedItems) => {
  currentItems.value = Array.isArray(paginatedItems)
    ? paginatedItems
    : [];
};

watch(
  filteredPokemons,
  (newFilteredPokemons) => {
    currentItems.value = newFilteredPokemons.slice(
      0,
      itemsPerPage
    );
  },
  {
    immediate: true
  }
);

onMounted(() => {
  void loadPokemons();
  void loadSubFormats();
});

onBeforeUnmount(() => {
  pokemonsController?.abort();
  subFormatsController?.abort();
});
</script>

<style scoped src="@/assets/styles/pokemon-list.css"></style>
