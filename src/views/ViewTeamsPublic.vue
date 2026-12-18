<!-- src/views/ViewTeamsPublic.vue -->
<template>
  <main
    class="teams-page pc-theme-team-list"
    :class="{ 'teams-page--dark': mode === 'dark' }"
  >
    <div class="container py-4 py-lg-5">
      <header class="teams-header text-center">
        <h1 class="teams-header__title">
          {{ $t('teamsSeccion.title') }}
        </h1>

        <router-link
          class="btn btn-success teams-header__action"
          to="/vgc/create-team"
        >
          {{ $t('buttons.createTeam') }}
        </router-link>
      </header>

      <section
        class="filters-card"
        :aria-label="$t('teamsSeccion.title')"
      >
        <div class="filters-grid">
          <div class="filter-field">
            <label
              class="visually-hidden"
              for="team-search"
            >
              {{ $t('teamsSeccion.searchTeam') }}
            </label>

            <div class="search-control">
              <input
                id="team-search"
                v-model.trim="searchName"
                type="search"
                class="form-control"
                maxlength="100"
                :placeholder="$t('teamsSeccion.searchTeam')"
                autocomplete="off"
              >

              <button
                v-if="searchName"
                type="button"
                class="search-control__clear"
                aria-label="Limpiar búsqueda"
                @click="searchName = ''"
              >
                ×
              </button>
            </div>
          </div>

          <div class="filter-field">
            <label
              class="visually-hidden"
              for="subformat-filter"
            >
              {{ $t('teamsSeccion.subFormat') }}
            </label>

            <select
              id="subformat-filter"
              v-model="searchSubFormat"
              class="form-select"
            >
              <option value="">
                {{ $t('teamsSeccion.subFormat') }}
              </option>

              <option
                v-for="format in subFormats"
                :key="format.id ?? format.subFormatName"
                :value="format.id"
              >
                {{ format.subFormatName }}
              </option>
            </select>
          </div>
        </div>

        <p
          v-if="!isLoading && !loadError"
          class="filters-card__summary"
          aria-live="polite"
        >
          {{ total }}
          {{ total === 1 ? 'equipo encontrado' : 'equipos encontrados' }}
        </p>
      </section>

      <section
        v-if="isLoading"
        class="state-card"
        aria-live="polite"
        aria-busy="true"
      >
        <img
          v-if="gifLoading"
          :src="gifLoading"
          class="state-card__loader-image"
          alt="Cargando equipos"
        >
        <span
          v-else
          class="spinner-border text-success"
          role="status"
          aria-hidden="true"
        />

      </section>

      <section
        v-else-if="loadError"
        class="state-card state-card--error"
        role="alert"
      >
        <h2 class="state-card__title">
          No fue posible cargar los equipos
        </h2>
        <p class="state-card__text">
          {{ loadError }}
        </p>
        <button
          type="button"
          class="btn btn-outline-success"
          @click="loadData"
        >
          Reintentar
        </button>
      </section>

      <template v-else>
        <section
          v-if="currentItems.length"
          class="teams-grid"
          aria-live="polite"
        >
          <article
            v-for="team in currentItems"
            :key="team.id"
            class="team-card"
          >
            <div class="team-card__content">
              <div class="team-card__heading">
                <h2 class="team-card__title">
                  {{ team.team_name || 'Equipo sin nombre' }}
                </h2>

                <span
                  v-if="team.subFormatName"
                  class="team-card__format"
                >
                  {{ team.subFormatName }}
                </span>
              </div>

              <div
                class="pokemon-list"
                :aria-label="`Pokémon del equipo ${team.team_name || ''}`"
              >
                <div
                  v-for="{ position, pokemonUrl, itemUrl } in getTeamPokemonSlots(team)"
                  :key="`${team.id}-${position}-${pokemonUrl}`"
                  class="pokemon-slot"
                  :title="getPokemonName(pokemonUrl)"
                >
                  <img
                    :src="pokemonUrl"
                    :alt="getPokemonName(pokemonUrl)"
                    class="pokemon-slot__image"
                    loading="lazy"
                    decoding="async"
                    @error="handleImageError"
                  >
                  <EquippedItemIcon :url="itemUrl" />
                </div>
              </div>

              <router-link
                class="btn btn-outline-success team-card__link"
                :to="`/vgc/team/${team.id}`"
                :aria-label="`${$t('buttons.seeTeam')}: ${team.team_name || ''}`"
              >
                {{ $t('buttons.seeTeam') }}
              </router-link>
            </div>
          </article>
        </section>

        <section
          v-else
          class="state-card"
          aria-live="polite"
        >
          <h2 class="state-card__title">
            No se encontraron equipos
          </h2>
          <p class="state-card__text">
            Prueba con otro nombre, Pokémon o subformato.
          </p>
          <button
            v-if="searchName || searchSubFormat"
            type="button"
            class="btn btn-outline-success"
            @click="clearFilters"
          >
            Limpiar filtros
          </button>
        </section>

        <Paginator
          v-if="total > itemsPerPage"
          :server-page="page"
          :server-total-pages="totalPages"
          @current-page-changed="handlePageChanged"
        />
      </template>
    </div>
  </main>
</template>

<script>
//import axios from 'axios';
import api from '@/services/api';
import { useServerPage } from '@/services/useServerPage';
import Paginator from '@/components/AppPaginator.vue';
import EquippedItemIcon from '@/components/EquippedItemIcon.vue';
import { getTeamPokemonSlots } from '@/utils/teamPokemonSlots.mjs';
import { createEvent } from '@/services/eventService';
import { trackAppEvent } from "@/services/appEventService";

export default {
  name: 'ViewTeamsPublic',

  setup() {
    return useServerPage();
  },

  components: {
    Paginator,
    EquippedItemIcon
  },

  inject: {
    apiUrl: {
      from: 'apiUrl',
      default: ''
    },
    gifLoading: {
      from: 'gifLoading',
      default: ''
    },
    mode: {
      from: 'mode',
      default: 'light'
    }
  },

  data() {
    return {
      listTeams: [],
      subFormats: [],
      currentItems: [],
      searchName: '',
      searchSubFormat: '',
      isLoading: false,
      loadError: '',
      itemsPerPage: 10,
      total: 0,
      totalPages: 0,
      requestId: 0,
      searchTimer: null,
      lastSearchRequested: ''
    };
  },

  watch: {
    routeChange() {
      clearTimeout(this.searchTimer);
      this.searchTimer = null;
      this.loadTeams();
    },
    searchName() {
      const hadPendingSearch = this.searchTimer !== null;
      clearTimeout(this.searchTimer);
      this.searchTimer = null;
      const wasOnAnotherPage = this.page !== 1;
      this.page = 1;
      if (this.searchName.length > 0 && this.searchName.length < 4) {
        if (this.lastSearchRequested || wasOnAnotherPage || hadPendingSearch) this.loadTeams();
        return;
      }
      this.requestId += 1;
      this.isLoading = true;
      this.searchTimer = setTimeout(() => {
        this.searchTimer = null;
        this.loadTeams();
      }, 300);
    },
    searchSubFormat() {
      clearTimeout(this.searchTimer);
      this.searchTimer = null;
      this.page = 1;
      this.loadTeams();
    }
  },

  beforeUnmount() {
    clearTimeout(this.searchTimer);
    this.requestId += 1;
  },

  mounted() {
    this.loadData();
    this.trackPageVisit();
    void this.trackAppEventSafely({ userAgent: navigator.userAgent, date: new Date().toISOString(), type: 'list_teams_public', description: 'listado de equipos publicos' });
  },

  methods: {
    buildApiUrl(path = '') {
      const baseUrl = String(this.apiUrl || '').replace(/\/+$/, '');
      const cleanPath = String(path).replace(/^\/+/, '');

      return `${baseUrl}/${cleanPath}`;
    },

    normalizeText(value) {
      return String(value ?? '')
        .trim()
        .toLocaleLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    },

    extractArray(payload, preferredKey = '') {
      if (Array.isArray(payload)) {
        return payload;
      }

      if (
        preferredKey
        && payload
        && Array.isArray(payload[preferredKey])
      ) {
        return payload[preferredKey];
      }

      if (payload?.data && Array.isArray(payload.data)) {
        return payload.data;
      }

      return [];
    },

    async loadData() {
      await Promise.all([this.loadTeams(), this.loadSubFormats()]);
    },

    async loadSubFormats() {
      try {
        const response = await api.get(this.buildApiUrl('subformats'));
        this.subFormats = this.extractArray(response.data, 'data')
          .filter((format) => format?.id != null && format?.subFormatName);
      } catch (error) {
        console.error('Error al cargar los subformatos:', error);
        this.subFormats = [];
      }
    },

    async loadTeams() {
      const requestId = ++this.requestId;
      this.isLoading = true;
      this.loadError = '';
      try {
        const params = { page: this.page, limit: this.itemsPerPage };
        this.lastSearchRequested = this.searchName.length >= 4 ? this.searchName : '';
        if (this.lastSearchRequested) params.search = this.lastSearchRequested;
        if (this.searchSubFormat !== '') params.subFormatId = this.searchSubFormat;
        const response = await api.get(this.buildApiUrl('teams/'), { params });
        if (requestId !== this.requestId) return;
        this.currentItems = this.extractArray(response.data, 'data');
        this.total = response.data.pagination.total;
        this.totalPages = response.data.pagination.totalPages;
        if (this.totalPages > 0 && this.page > this.totalPages) {
          this.page = this.totalPages;
          return this.loadTeams();
        }
      } catch (error) {
        if (requestId !== this.requestId) return;
        console.error('Error al cargar los equipos:', error);
        this.currentItems = [];
        this.loadError = this.getErrorMessage(error, 'Ocurri? un error al obtener el listado.');
      } finally {
        if (requestId === this.requestId) this.isLoading = false;
      }
    },

    async trackPageVisit() {
      try {
        await createEvent({
          userAgent: navigator.userAgent,
          date: new Date().toISOString(),
          type: 'list_teams_public',
          description: 'listado de equipos publicos'
        });
      } catch (error) {
        console.warn('No fue posible registrar la visita:', error);
      }
    },

    async trackAppEventSafely(eventData) {
      try {
        await trackAppEvent(this.apiUrl, eventData);
      } catch (error) {
        console.warn('No se pudo registrar el evento de la aplicación:', error);
      }
    },

    getErrorMessage(error, fallbackMessage) {
      return error?.response?.data?.message
        || error?.response?.data?.error
        || error?.message
        || fallbackMessage;
    },

    getTeamPokemonSlots,

    getPokemonName(url) {
      if (!url) {
        return 'Pokémon';
      }

      try {
        const cleanUrl = String(url).split(/[?#]/)[0];
        const fileName = cleanUrl.split('/').pop() || '';
        const decodedName = decodeURIComponent(fileName)
          .replace(/\.[a-z0-9]+$/i, '')
          .replace(/[-_]+/g, ' ')
          .trim();

        if (!decodedName) {
          return 'Pokémon';
        }

        return decodedName.replace(/\b\w/g, (letter) => letter.toUpperCase());
      } catch (error) {
        return 'Pokémon';
      }
    },

    handleImageError(event) {
      event.currentTarget.closest('.pokemon-slot')
        ?.classList.add('pokemon-slot--error');
      event.currentTarget.remove();
    },

    handlePageChanged(page) {
      this.page = page;
      this.loadTeams();
    },

    clearFilters() {
      this.searchName = '';
      this.searchSubFormat = '';
    }
  }
};
</script>

<style scoped src="@/assets/styles/team-list.css"></style>

<style scoped>
.teams-page {
  --accent: #198754;

  min-height: 100%;
  background:
    radial-gradient(
      circle at top center,
      rgba(25, 135, 84, 0.08),
      transparent 28rem
    ),
    var(--page-bg);
  color: var(--text-primary);
}

.teams-page.teams-page--dark {
  --accent: #198754;
  --shadow: 0 18px 42px rgba(0, 0, 0, 0.28);
}

.teams-header {
  max-width: 48rem;
  margin: 0 auto 2rem;
}

.teams-header__title {
  margin-bottom: 1.25rem;
  color: var(--text-primary);
  font-size: clamp(1.8rem, 4vw, 2.65rem);
  font-weight: 800;
  line-height: 1.15;
}

.teams-header__action {
  min-height: 2.75rem;
  padding-inline: 1.4rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.75rem;
  font-weight: 700;
}

.form-control,
.form-select {
  min-height: 3rem;
  border-color: var(--border-color);
  background-color: var(--surface-muted);
  color: var(--text-primary);
  border-radius: 0.75rem;
}

.form-control:focus,
.form-select:focus {
  border-color: var(--accent);
  background-color: var(--surface);
  color: var(--text-primary);
  box-shadow: 0 0 0 0.22rem var(--accent-soft);
}

.search-control .form-control {
  padding-right: 3rem;
}

.filters-card__summary {
  margin: 0.8rem 0 0;
  color: var(--text-secondary);
  font-size: 0.9rem;
  text-align: left;
}

.team-card:hover {
  border-color: rgba(25, 135, 84, 0.45);
  transform: translateY(-3px);
}

.team-card__content {
  height: 100%;
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
}

.team-card__heading {
  min-width: 0;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.team-card__title {
  min-width: 0;
  margin: 0;
  overflow-wrap: anywhere;
  color: var(--text-primary);
  font-size: 1.1rem;
  font-weight: 800;
  text-align: left;
}

.team-card__format {
  flex: 0 0 auto;
  max-width: 50%;
  padding: 0.3rem 0.55rem;
  overflow: hidden;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 0.74rem;
  font-weight: 800;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pokemon-list {
  min-height: 4.3rem;
  margin-bottom: 1.25rem;
  padding: 0.7rem;
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 0.45rem;
  border-radius: 0.85rem;
  background: var(--surface-muted);
}

.pokemon-slot {
  position: relative;
  aspect-ratio: 1;
  min-width: 0;
  display: grid;
  place-items: center;
  border: 1px solid var(--border-color);
  border-radius: 0.7rem;
  background: var(--surface);
}

.pokemon-slot--error::after {
  content: "?";
  color: var(--text-secondary);
  font-weight: 800;
}

.pokemon-slot__image {
  width: 100%;
  max-width: 3.2rem;
  height: auto;
  aspect-ratio: 1;
  object-fit: contain;
}

.team-card__link {
  align-self: flex-start;
  margin-top: auto;
  border-radius: 0.65rem;
  font-weight: 700;
}

.state-card {
  max-width: 42rem;
  min-height: 15rem;
  margin: 0 auto 1.5rem;
  padding: 2rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 1rem;
  text-align: center;
}

.state-card__loader-image {
  /*max-width: 4.5rem;
  max-height: 4.5rem;*/
  object-fit: contain;
}

.state-card__title {
  margin-bottom: 0.5rem;
  color: var(--text-primary);
  font-size: 1.25rem;
  font-weight: 800;
}

.state-card__text {
  margin: 0.65rem 0 1rem;
  color: var(--text-secondary);
}

@media (max-width: 767.98px) {
  .filters-grid,
  .teams-grid {
    grid-template-columns: 1fr;
  }

  .filters-card {
    padding: 0.85rem;
  }

  .team-card__heading {
    flex-direction: column;
  }

  .team-card__format {
    max-width: 100%;
  }

  .pokemon-list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .pokemon-slot__image {
    max-width: 3.6rem;
  }
}

@media (max-width: 399.98px) {
  .container {
    padding-inline: 0.75rem;
  }

  .team-card__content {
    padding: 1rem;
  }

  .state-card {
    padding: 1.5rem 1rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .team-card {
    transition: none;
  }
}
</style>
