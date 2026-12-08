<template>
  <main
    class="pokemon-detail-page pc-theme-pokemon-detail"
    :class="{ 'pokemon-detail-page--dark': isDark }"
  >
    <div class="detail-shell">
      <header class="detail-header">
        <span class="detail-header__eyebrow">
          {{ pokemon?.subFormatName || 'Pokémon' }}
        </span>

        <h1 class="detail-header__title">
          {{ $t('pokemonsSeccion.detail') }}
        </h1>

        <p class="detail-header__subtitle">
          {{
            pokemon
              ? `Información competitiva de ${pokemonDisplayName}.`
              : 'Consulta los datos competitivos del Pokémon.'
          }}
        </p>
      </header>

      <section
        v-if="isLoading"
        class="state-card"
        aria-live="polite"
        aria-busy="true"
      >
        <img
          v-if="gifLoading"
          :src="gifLoading"
          class="state-loader-image"
          alt="Cargando Pokémon"
        >

        <span
          v-else
          class="state-spinner"
          aria-hidden="true"
        ></span>

      </section>

      <section
        v-else-if="errorMessage"
        class="state-card state-card--error"
        role="alert"
      >
        <h2 class="state-card__title">
          {{ $t('responseApisSeccion.oops') }}
        </h2>

        <p class="state-card__text">
          {{ errorMessage }}
        </p>

        <button
          type="button"
          class="detail-button detail-button--outline"
          @click="getPokeDetail(false)"
        >
          Reintentar
        </button>
      </section>

      <section
        v-else-if="pokemon"
        class="detail-grid"
      >
        <article class="content-card pokemon-card">
          <div class="pokemon-hero">
            <div class="pokemon-image-stage">
              <img
                v-if="pokemon.urlImage && !imageError"
                :src="pokemon.urlImage"
                :alt="`Imagen de ${pokemonDisplayName}`"
                class="pokemon-image"
                width="180"
                height="180"
                decoding="async"
                @error="imageError = true"
              >

              <div
                v-else
                class="pokemon-image-placeholder"
                role="img"
                :aria-label="`${pokemonDisplayName} sin imagen disponible`"
              >
                Sin imagen
              </div>
            </div>

            <div class="pokemon-info">
              <div class="pokemon-info__heading">
                <h2>{{ pokemonDisplayName }}</h2>

                <span
                  v-if="pokemon.item"
                  class="pokemon-item-badge"
                  :title="pokemon.item"
                >
                  @ {{ pokemon.item }}
                </span>
              </div>

              <dl class="pokemon-stats">
                <div
                  v-if="pokemon.ability"
                  class="stat-row"
                >
                  <dt>{{ $t('pokemonsSeccion.ability') }}</dt>
                  <dd>{{ pokemon.ability }}</dd>
                </div>

                <div
                  v-if="shouldShowTeraType && pokemon.teraType"
                  class="stat-row"
                >
                  <dt>{{ $t('pokemonsSeccion.teraType') }}</dt>
                  <dd>{{ pokemon.teraType }}</dd>
                </div>

                <div
                  v-if="pokemon.evs"
                  class="stat-row"
                >
                  <dt>SPs</dt>
                  <dd>{{ pokemon.evs }}</dd>
                </div>

                <div
                  v-if="pokemon.nature"
                  class="stat-row"
                >
                  <dt>Nature</dt>
                  <dd>{{ pokemon.nature }}</dd>
                </div>

                <div
                  v-if="pokemon.ivs"
                  class="stat-row"
                >
                  <dt>IVs</dt>
                  <dd>{{ pokemon.ivs }}</dd>
                </div>
              </dl>
            </div>
          </div>

          <div
            v-if="pokemonMoves.length"
            class="moves-section"
          >
            <h3 class="section-title">
              Moves
            </h3>

            <ul class="moves-list">
              <li
                v-for="(move, index) in pokemonMoves"
                :key="`${move}-${index}`"
              >
                {{ move }}
              </li>
            </ul>
          </div>
        </article>

        <aside class="content-card detail-card">
          <div class="action-row">
            <button
              type="button"
              class="detail-button detail-button--primary"
              :disabled="!pokemon.pasteSd"
              @click="copyText"
            >
              {{ $t('buttons.copyPaste') }}
            </button>

            <span
              v-if="copySuccess"
              class="copy-message"
              role="status"
              aria-live="polite"
            >
              {{ copySuccess }}
            </span>
          </div>

          <dl class="extra-info">
            <div
              v-if="pokemon.subFormatName"
              class="info-row"
            >
              <dt>{{ $t('teamsSeccion.subFormat') }}</dt>
              <dd>{{ pokemon.subFormatName }}</dd>
            </div>

            <div
              v-if="pokemon.spreadUse"
              class="info-row"
            >
              <dt>{{ $t('pokemonsSeccion.useSpread') }}</dt>
              <dd>{{ pokemon.spreadUse }}</dd>
            </div>

            <div
              v-if="pokemon.teamMates"
              class="info-row"
            >
              <dt>{{ $t('pokemonsSeccion.teamMates') }}</dt>
              <dd>{{ pokemon.teamMates }}</dd>
            </div>

            <div
              v-if="pokemon.calculosPrincipales"
              class="info-row"
            >
              <dt>{{ $t('pokemonsSeccion.calculations') }}</dt>
              <dd>{{ pokemon.calculosPrincipales }}</dd>
            </div>
          </dl>

          <div class="share-section">
            <h3>{{ $t('share') }}</h3>

            <ShareButtons
              :share-url="currentUrl"
              :share-text="shareText"
            />
          </div>
        </aside>
      </section>

      <section
        v-else
        class="state-card"
      >
        <p class="state-card__text">
          {{ $t('responseApisSeccion.loadingDataError') }}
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

import { createEvent } from '@/services/eventService';
import { trackAppEvent } from "@/services/appEventService";	
import ShareButtons from '../components/ShareButtons.vue';

export default {
  name: 'PokemonDetail',

  components: {
    ShareButtons
  },

  inject: {
    apiUrl: {
      default: ''
    },
    gifLoading: {
      default: null
    },
    mode: {
      default: 'light'
    },
    setPokemonBreadcrumb: {
      from: 'setPokemonBreadcrumb',
      default: () => {}
    }
  },

  props: {
    id: {
      type: [Number, String],
      required: true
    }
  },

  data() {
    return {
      pokemon: null,
      isLoading: true,
      errorMessage: '',
      copySuccess: '',
      currentUrl: '',
      copyMessageTimer: null,
      requestController: null,
      imageError: false
    };
  },

  computed: {
    isDark() {
      return String(unref(this.mode) || '')
        .trim()
        .toLocaleLowerCase() === 'dark';
    },

    pokemonDisplayName() {
      return this.pokemon?.namePoke ||
        this.pokemon?.name ||
        'Pokémon';
    },

    shareText() {
      return `Pokémon ${this.pokemonDisplayName}`;
    },

    pokemonMoves() {
      if (Array.isArray(this.pokemon?.moves)) {
        return this.pokemon.moves
          .map((move) => String(move || '').trim())
          .filter(Boolean);
      }

      if (typeof this.pokemon?.moves === 'string') {
        return this.pokemon.moves
          .split(/\r?\n|,/)
          .map((move) =>
            move.replace(/^\s*-\s*/, '').trim()
          )
          .filter(Boolean);
      }

      return [];
    },

    shouldShowTeraType() {
      const subFormatId = Number(
        this.pokemon?.subFormatId
      );

      return Number.isFinite(subFormatId) &&
        subFormatId < 6;
    }
  },

  watch: {
    id(newId, oldId) {
      if (newId !== oldId) {
        this.currentUrl = window.location.href;
        void this.getPokeDetail();
      }
    }
  },

  methods: {
    buildApiUrl(path) {
      const baseUrl = String(unref(this.apiUrl) || '')
        .trim()
        .replace(/\/+$/, '');

      const cleanPath = String(path || '')
        .trim()
        .replace(/^\/+/, '');

      return baseUrl
        ? `${baseUrl}/${cleanPath}`
        : `/${cleanPath}`;
    },

    normalizePokemon(data) {
      if (!data || typeof data !== 'object') {
        return null;
      }

      return {
        ...data,
        subFormatId:
          data.subFormatId != null
            ? Number(data.subFormatId)
            : data.subFormatId
      };
    },

    getErrorMessage(error) {
      return error?.response?.data?.message ||
        error?.response?.data?.error ||
        this.$t('responseApisSeccion.loadingDataError') ||
        'No se pudo cargar el Pokémon.';
    },

    isCanceledRequest(error) {
      return error?.name === 'CanceledError' ||
        error?.code === 'ERR_CANCELED';
    },

    async getPokeDetail(trackEvent = true) {
      const pokemonId = String(this.id ?? '').trim();

      if (!pokemonId) {
        this.pokemon = null;
        this.isLoading = false;
        this.errorMessage = 'El identificador del Pokémon no es válido.';
        return;
      }

      this.requestController?.abort();

      const controller = new AbortController();
      this.requestController = controller;

      this.isLoading = true;
      this.errorMessage = '';
      this.imageError = false;

      try {
        const response = await api.get(
          this.buildApiUrl(
            `pokemon/${encodeURIComponent(pokemonId)}`
          ),
          {
            signal: controller.signal
          }
        );

        if (this.requestController !== controller) {
          return;
        }

        const responseData = response?.data;
        const rawPokemon = Array.isArray(responseData)
          ? responseData[0]
          : responseData?.data?.[0] ||
            responseData?.data ||
            null;

        const normalizedPokemon =
          this.normalizePokemon(rawPokemon);

        if (!normalizedPokemon) {
          throw new Error('INVALID_POKEMON_RESPONSE');
        }

        this.pokemon = normalizedPokemon;
        this.setPokemonBreadcrumb(pokemonId, this.pokemon.namePoke || this.pokemon.name);
        this.updatePageHead();

        if (trackEvent) {
          void this.registerViewEvent();

          void this.trackAppEventSafely({
            userAgent: navigator.userAgent,
            date: new Date().toISOString(),
            type: 'pokemon_detail',
            description:
              `detalle del pokemon ${this.pokemonDisplayName}, ` +
              `pokeId: ${this.id}`
          });

        }
      } catch (error) {
        if (this.isCanceledRequest(error)) {
          return;
        }

        console.error(
          'Error al cargar el Pokémon:',
          error
        );

        this.pokemon = null;
        this.errorMessage = this.getErrorMessage(error);
      } finally {
        if (this.requestController === controller) {
          this.isLoading = false;
          this.requestController = null;
        }
      }
    },

    updatePageHead() {
      const name = this.pokemonDisplayName;
      const description = `Detalles sobre ${name}`;

      useHead({
        title: `Pokémon ${name}`,
        meta: [
          {
            name: 'description',
            content: description
          },
          {
            name: 'keywords',
            content: `${name}, Pokémon, SpreadUse, VGC`
          },
          {
            property: 'og:title',
            content: `Pokémon ${name}`
          },
          {
            property: 'og:description',
            content: description
          },
          {
            property: 'og:image',
            content: this.pokemon?.urlImage || ''
          },
          {
            property: 'og:url',
            content: this.currentUrl
          },
          {
            property: 'og:type',
            content: 'website'
          }
        ]
      });
    },

    async registerViewEvent() {
      try {
        await createEvent({
          userAgent: navigator.userAgent,
          date: new Date().toISOString(),
          type: 'pokemon_detail',
          description:
            `detalle del pokemon ${this.pokemonDisplayName}, ` +
            `pokeId: ${this.id}`
        });
      } catch (error) {
        console.warn(
          'No se pudo registrar el evento de visualización:',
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

    async copyText() {
      const text = String(
        this.pokemon?.pasteSd || ''
      ).trim();

      if (!text) {
        return;
      }

      try {
        if (
          navigator.clipboard &&
          window.isSecureContext
        ) {
          await navigator.clipboard.writeText(text);
        } else {
          this.copyTextFallback(text);
        }

        this.showCopyMessage(
          this.$t('responseApisSeccion.copySuccess')
        );
      } catch (error) {
        console.error(
          this.$t('responseApisSeccion.copyError'),
          error
        );

        this.showCopyMessage(
          this.$t('responseApisSeccion.copyError')
        );
      }
    },

    copyTextFallback(text) {
      const textarea =
        document.createElement('textarea');

      try {
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';
        textarea.style.opacity = '0';

        document.body.appendChild(textarea);
        textarea.select();

        const copied =
          document.execCommand('copy');

        if (!copied) {
          throw new Error('COPY_FAILED');
        }
      } finally {
        textarea.remove();
      }
    },

    showCopyMessage(message) {
      this.copySuccess = message;
      window.clearTimeout(this.copyMessageTimer);

      this.copyMessageTimer =
        window.setTimeout(() => {
          this.copySuccess = '';
        }, 3000);
    }
  },

  mounted() {
    this.currentUrl = window.location.href;
    void this.getPokeDetail();
  },

  beforeUnmount() {
    this.requestController?.abort();
    window.clearTimeout(this.copyMessageTimer);
  }
};
</script>

<style scoped src="@/assets/styles/pokemon-detail.css"></style>
