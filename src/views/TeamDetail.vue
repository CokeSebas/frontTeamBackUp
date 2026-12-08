<!-- Componente optimizado con estilo verde eléctrico de ViewTeamsPublic -->

<template>
  <main
    class="team-detail-page pc-theme-team-detail"
    :class="{ 'team-detail-page--dark': isDark }"
    aria-labelledby="team-detail-title"
  >
    <div class="container py-4 py-lg-5">
      <header class="detail-header">
        <span class="detail-header__eyebrow">
          {{ $t('teamsSeccion.detail') }}
        </span>

        <h1 id="team-detail-title" class="detail-header__title">
          {{ team?.team_name || $t('teamsSeccion.detail') }}
        </h1>

        <div v-if="team" class="detail-header__meta">
          <span v-if="team.subFormatName" class="meta-chip">
            {{ team.subFormatName }}
          </span>

          <span class="meta-chip">
            {{ pokemonList.length }} Pokémon
          </span>
        </div>
      </header>

      <section
        v-if="isLoading"
        class="state-card"
        aria-live="polite"
        aria-busy="true"
      >
        <img
          v-if="loadingImage"
          :src="loadingImage"
          class="state-card__loader-image"
          alt="Cargando detalle del equipo"
        >
        <span
          v-else
          class="loading-spinner"
          aria-hidden="true"
        ></span>
      </section>

      <section
        v-else-if="error"
        class="state-card state-card--error"
        role="alert"
      >
        <h2 class="state-card__title">
          No fue posible cargar el equipo
        </h2>

        <p class="state-card__text">
          {{ error }}
        </p>

        <button
          type="button"
          class="action-button action-button--primary"
          @click="getTeamDetail"
        >
          Reintentar
        </button>
      </section>

      <section
        v-else-if="team"
        class="detail-layout"
      >
        <div class="pokemon-column">
          <div
            v-if="pokemonList.length"
            class="pokemon-grid"
            aria-label="Pokémon del equipo"
          >
            <article
              v-for="(pokemon, index) in pokemonList"
              :key="`${pokemon.species || 'pokemon'}-${index}`"
              class="pokemon-card"
            >
              <div class="pokemon-card__image-wrap">
                <img
                  v-if="pokemon.pokeImg && !pokemon.imageError"
                  :src="pokemon.pokeImg"
                  :alt="pokemon.species ? `Imagen de ${pokemon.species}` : 'Imagen de Pokémon'"
                  class="pokemon-card__image"
                  width="112"
                  height="112"
                  loading="lazy"
                  decoding="async"
                  @error="handlePokemonImageError(pokemon)"
                >

                <span
                  v-else
                  class="pokemon-card__placeholder"
                  aria-hidden="true"
                >
                  {{ getPokemonInitial(pokemon) }}
                </span>
              </div>

              <div class="pokemon-card__body">
                <h2 class="pokemon-card__name">
                  {{ pokemon.species || 'Pokémon' }}
                  <span v-if="pokemon.item"> @ {{ pokemon.item }}</span>
                </h2>

                <dl class="pokemon-stats">
                  <div v-if="pokemon.ability">
                    <dt>{{ $t('teamsSeccion.ability') }}</dt>
                    <dd>{{ pokemon.ability }}</dd>
                  </div>

                  <div>
                    <dt>{{ $t('teamsSeccion.level') }}</dt>
                    <dd>{{ pokemon.level ?? 100 }}</dd>
                  </div>

                  <div v-if="showTeraType && pokemon.teraType">
                    <dt>{{ $t('teamsSeccion.teraType') }}</dt>
                    <dd>{{ pokemon.teraType }}</dd>
                  </div>

                  <div v-if="pokemon.evs">
                    <dt>SPs</dt>
                    <dd>{{ pokemon.evs }}</dd>
                  </div>

                  <div v-if="pokemon.nature">
                    <dt>Nature</dt>
                    <dd>{{ pokemon.nature }}</dd>
                  </div>

                  <div v-if="pokemon.ivs">
                    <dt>IVs</dt>
                    <dd>{{ pokemon.ivs }}</dd>
                  </div>
                </dl>

                <ul
                  v-if="Array.isArray(pokemon.moves) && pokemon.moves.length"
                  class="moves-list"
                  aria-label="Movimientos"
                >
                  <li
                    v-for="(move, moveIndex) in pokemon.moves"
                    :key="`${move}-${moveIndex}`"
                  >
                    {{ move }}
                  </li>
                </ul>
              </div>
            </article>
          </div>

          <div v-else class="empty-card">
            <h2>Equipo sin Pokémon</h2>
            <p>Este equipo no tiene Pokémon registrados.</p>
          </div>
        </div>

        <aside class="team-panel">
          <div class="panel-card">
            <div class="panel-card__heading">
              <h2>Información del equipo</h2>

              <span v-if="team.subFormatName" class="format-badge">
                {{ team.subFormatName }}
              </span>
            </div>

            <dl class="team-info-list">
              <div v-if="team.team_name" class="info-row">
                <dt>{{ $t('teamsSeccion.name') }}</dt>
                <dd>{{ team.team_name }}</dd>
              </div>

              <div v-if="team.url_paste" class="info-row">
                <dt>{{ $t('teamsSeccion.urlPaste') }}</dt>
                <dd>
                  <a
                    :href="team.url_paste"
                    class="breakable-link"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {{ team.url_paste }}
                  </a>

                  <button
                    type="button"
                    class="action-button action-button--soft copy-button"
                    @click="copyText"
                  >
                    {{ $t('buttons.copyPaste') }}
                  </button>

                  <span
                    v-if="copyFeedback"
                    :class="['copy-feedback', copyFeedbackType]"
                    aria-live="polite"
                  >
                    {{ copyFeedback }}
                  </span>
                </dd>
              </div>

              <div v-if="team.codeRental" class="info-row">
                <dt>{{ $t('teamsSeccion.codeRental') }}</dt>
                <dd>{{ team.codeRental }}</dd>
              </div>

              <div v-if="team.subFormatName" class="info-row">
                <dt>{{ $t('teamsSeccion.subFormat') }}</dt>
                <dd>{{ team.subFormatName }}</dd>
              </div>

              <div v-if="team.desc_uso" class="info-row">
                <dt>{{ $t('teamsSeccion.description') }}</dt>
                <dd class="pre-line">
                  <a
                    v-if="isLink(team.desc_uso)"
                    :href="team.desc_uso"
                    class="breakable-link"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {{ team.desc_uso }}
                  </a>
                  <template v-else>
                    {{ team.desc_uso }}
                  </template>
                </dd>
              </div>

              <div v-if="team.tournament_using" class="info-row">
                <dt>{{ $t('teamsSeccion.tournament') }}</dt>
                <dd>{{ team.tournament_using }}</dd>
              </div>

              <div v-if="team.mus_fav" class="info-row">
                <dt>{{ $t('teamsSeccion.musFav') }}</dt>
                <dd class="pre-line">{{ team.mus_fav }}</dd>
              </div>

              <div v-if="team.counters" class="info-row">
                <dt>{{ $t('teamsSeccion.teamsCounter') }}</dt>
                <dd class="pre-line">{{ team.counters }}</dd>
              </div>

              <div v-if="team.damage_calcs" class="info-row">
                <dt>{{ $t('teamsSeccion.damageCalcs') }}</dt>
                <dd class="pre-line">{{ team.damage_calcs }}</dd>
              </div>
            </dl>

            <div class="panel-actions">
              <button
                type="button"
                class="action-button action-button--primary"
                @click="goToTeamsheet"
              >
                {{ $t('buttons.goToTeamsheet') }}
              </button>
            </div>

            <div class="share-section">
              <h2 class="share-title">
                {{ $t('share') }}
              </h2>

              <ShareButtons
                :share-url="currentUrl"
                :share-text="shareText"
              />
            </div>
          </div>
        </aside>
      </section>

      <section v-else class="state-card">
        <h2 class="state-card__title">
          Equipo no encontrado
        </h2>
        <p class="state-card__text">
          No existe información disponible para este equipo.
        </p>
      </section>
    </div>
  </main>
</template>

<script>
//import axios from 'axios';
import api from '@/services/api';
import { unref } from 'vue';
import { useHead } from '@vueuse/head';
import ShareButtons from '../components/ShareButtons.vue';
import { createEvent } from '@/services/eventService';
import { trackAppEvent } from "@/services/appEventService";	

export default {
  name: 'TeamDetail',

  components: {
    ShareButtons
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
    },
    setTeamBreadcrumb: {
      from: 'setTeamBreadcrumb',
      default: () => {}
    }
  },

  props: {
    id: {
      type: [String, Number],
      required: true
    }
  },

  data() {
    return {
      team: null,
      isLoading: false,
      error: '',
      copyFeedback: '',
      copyFeedbackType: 'success',
      copyFeedbackTimer: null,
      currentUrl: '',
      subFormat: Number.NaN,
      requestController: null,
      globalThemeDark: false,
      themeObserver: null
    };
  },

  computed: {
    isDark() {
      const injectedMode = this.normalizeThemeValue(this.mode);

      return injectedMode === 'dark' || this.globalThemeDark;
    },

    loadingImage() {
      return String(unref(this.gifLoading) || '').trim();
    },

    pokemonList() {
      return Array.isArray(this.team?.pokemons)
        ? this.team.pokemons
        : [];
    },

    showTeraType() {
      const value = Number(this.subFormat);
      return Number.isNaN(value) || value < 6;
    },

    shareText() {
      return this.team?.team_name
        ? `Revisa el equipo ${this.team.team_name}`
        : 'Revisa este equipo';
    }
  },

  watch: {
    id(newId, previousId) {
      if (String(newId) !== String(previousId)) {
        this.getTeamDetail();
      }
    }
  },

  methods: {
    normalizeThemeValue(value) {
      const resolvedValue = unref(value);

      if (resolvedValue && typeof resolvedValue === 'object') {
        return this.normalizeThemeValue(
          resolvedValue.value ??
          resolvedValue.mode ??
          resolvedValue.theme
        );
      }

      if (resolvedValue === true) {
        return 'dark';
      }

      return String(resolvedValue ?? '')
        .trim()
        .toLowerCase();
    },

    detectGlobalDarkTheme() {
      if (typeof document === 'undefined') {
        return false;
      }

      const html = document.documentElement;
      const body = document.body;
      const darkClasses = [
        'dark',
        'dark-mode',
        'theme-dark',
        'is-dark'
      ];

      const hasDarkClass = (element) =>
        darkClasses.some((className) =>
          element?.classList?.contains(className)
        );

      const htmlTheme = String(
        html?.getAttribute('data-bs-theme') ??
        html?.getAttribute('data-theme') ??
        ''
      ).toLowerCase();

      const bodyTheme = String(
        body?.getAttribute('data-bs-theme') ??
        body?.getAttribute('data-theme') ??
        ''
      ).toLowerCase();

      return (
        htmlTheme === 'dark' ||
        bodyTheme === 'dark' ||
        hasDarkClass(html) ||
        hasDarkClass(body)
      );
    },

    syncGlobalTheme() {
      this.globalThemeDark = this.detectGlobalDarkTheme();
    },

    observeGlobalTheme() {
      if (
        typeof MutationObserver === 'undefined' ||
        typeof document === 'undefined'
      ) {
        return;
      }

      this.themeObserver?.disconnect();
      this.themeObserver = new MutationObserver(() => {
        this.syncGlobalTheme();
      });

      const options = {
        attributes: true,
        attributeFilter: ['class', 'data-theme', 'data-bs-theme']
      };

      this.themeObserver.observe(document.documentElement, options);

      if (document.body) {
        this.themeObserver.observe(document.body, options);
      }
    },

    buildApiUrl(path) {
      const base = String(unref(this.apiUrl) || '')
        .replace(/\/+$/, '');
      const normalizedPath = String(path || '')
        .replace(/^\/+/, '');

      return `${base}/${normalizedPath}`;
    },

    isCanceledRequest(error) {
      return (
        error?.name === 'CanceledError' ||
        error?.code === 'ERR_CANCELED'
      );
    },

    normalizeTeam(payload) {
      if (!payload || typeof payload !== 'object') {
        return null;
      }

      const pokemons = Array.isArray(payload.pokemons)
        ? payload.pokemons.map((pokemon) => ({
            ...pokemon,
            imageError: false
          }))
        : [];

      return {
        ...payload,
        pokemons
      };
    },

    async getTeamDetail() {
      const teamId = String(this.id ?? '').trim();

      if (!teamId) {
        this.team = null;
        this.error = 'El identificador del equipo no es válido.';
        this.isLoading = false;
        return;
      }

      this.requestController?.abort();

      const controller = new AbortController();
      this.requestController = controller;
      this.isLoading = true;
      this.error = '';

      try {
        const response = await api.get(
          this.buildApiUrl(
            `teams/${encodeURIComponent(teamId)}`
          ),
          {
            signal: controller.signal
          }
        );

        const responseData = response?.data;
        const payload =
          responseData?.data ??
          responseData?.salida?.[0]?.data ??
          null;

        if (
          !payload ||
          (
            responseData?.status &&
            responseData.status !== 'success'
          )
        ) {
          throw new Error('Invalid team response');
        }

        const normalizedTeam = this.normalizeTeam(
          Array.isArray(payload) ? payload[0] : payload
        );

        if (!normalizedTeam) {
          throw new Error('Invalid team payload');
        }

        if (controller.signal.aborted || this.requestController !== controller) {
          return;
        }

        this.team = normalizedTeam;
        this.setTeamBreadcrumb(teamId, this.team.team_name);
        this.subFormat = Number(this.team.subFormatId);

        this.updateHead();
        void this.trackView();

        void this.trackAppEventSafely({
          userAgent: navigator.userAgent,
          date: new Date().toISOString(),
          type: 'team_detail',
          description:
            `detalle del team ${this.team?.team_name || ''}, teamId: ${this.id}`
        });


      } catch (error) {
        if (this.isCanceledRequest(error)) {
          return;
        }

        console.error('Error al cargar el equipo:', error);

        this.team = null;
        this.error =
          error?.response?.data?.message ||
          this.$t('responseApisSeccion.loadingDataError') ||
          'No fue posible cargar el equipo.';
      } finally {
        if (this.requestController === controller) {
          this.isLoading = false;
          this.requestController = null;
        }
      }
    },

    updateHead() {
      const teamName = this.team?.team_name || 'Equipo';
      const description = `Detalles sobre ${teamName}`;

      useHead({
        title: `Equipo ${teamName}`,
        meta: [
          {
            name: 'description',
            content: description
          },
          {
            name: 'keywords',
            content: `${teamName}, Team, Tournament, VGC`
          },
          {
            property: 'og:title',
            content: `Team ${teamName}`
          },
          {
            property: 'og:description',
            content: description
          },
          {
            property: 'og:type',
            content: 'website'
          },
          {
            property: 'og:url',
            content: this.currentUrl
          }
        ]
      });
    },

    async trackView() {
      try {
        await createEvent({
          userAgent: navigator.userAgent,
          date: new Date().toISOString(),
          type: 'team_detail',
          description:
            `detalle del team ${this.team?.team_name || ''}, teamId: ${this.id}`
        });
      } catch (error) {
        console.warn(
          'No fue posible registrar la visualización:',
          error
        );
      }
    },

    async trackAppEventSafely(eventData) {
      try {
        await trackAppEvent(this.apiUrl, eventData);
      } catch (error) {
        console.warn('No se pudo registrar el evento de la aplicación:', error);
      }
    },

    handlePokemonImageError(pokemon) {
      if (pokemon && typeof pokemon === 'object') {
        pokemon.imageError = true;
      }
    },

    getPokemonInitial(pokemon) {
      const name = String(pokemon?.species || '?').trim();
      return name.charAt(0).toLocaleUpperCase() || '?';
    },

    async copyText() {
      const text = String(this.team?.url_paste || '').trim();

      if (!text) {
        return;
      }

      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          this.copyWithFallback(text);
        }

        this.setCopyFeedback(
          this.$t('responseApisSeccion.copySuccess'),
          'success'
        );
      } catch (error) {
        console.error('Error al copiar el texto:', error);

        this.setCopyFeedback(
          this.$t('responseApisSeccion.copyError'),
          'error'
        );
      }
    },

    copyWithFallback(text) {
      const textarea = document.createElement('textarea');

      try {
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';

        document.body.appendChild(textarea);
        textarea.select();

        if (!document.execCommand('copy')) {
          throw new Error('Fallback copy failed');
        }
      } finally {
        textarea.remove();
      }
    },

    setCopyFeedback(message, type) {
      window.clearTimeout(this.copyFeedbackTimer);

      this.copyFeedback = message;
      this.copyFeedbackType = type;

      this.copyFeedbackTimer = window.setTimeout(() => {
        this.copyFeedback = '';
      }, 2500);
    },

    goToTeamsheet() {
      this.$router.push({
        name: 'ViewTeamSheetPublic',
        params: {
          id_team: this.id,
          type: 'public'
        }
      });
    },

    isLink(text) {
      return (
        typeof text === 'string' &&
        /^(https?:\/\/[^\s]+)$/i.test(text.trim())
      );
    }
  },

  mounted() {
    this.syncGlobalTheme();
    this.observeGlobalTheme();
    this.currentUrl = window.location.href;
    this.getTeamDetail();
  },

  beforeUnmount() {
    this.themeObserver?.disconnect();
    this.requestController?.abort();
    window.clearTimeout(this.copyFeedbackTimer);
  }
};
</script>

<style scoped src="@/assets/styles/team-detail.css"></style>
