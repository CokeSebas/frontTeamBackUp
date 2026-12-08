<template>
  <main
    class="pokemon-detail-page pc-theme-pokemon-detail"
    :class="{ 'pokemon-detail-page--dark': isDark }"
  >
    <div class="detail-shell">
      <header class="detail-header">
        <span class="detail-header__eyebrow">
          {{ pokemon?.subFormatName || 'Mi Pokémon' }}
        </span>

        <h1 class="detail-header__title">
          {{ $t('pokemonsSeccion.detailMyPokemon') }}
        </h1>

        <p class="detail-header__subtitle">
          {{
            pokemon
              ? `Revisa y administra la configuración de ${pokemonDisplayName}.`
              : 'Consulta y edita la información de tu Pokémon.'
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
          <template v-if="!isEditing">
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
          </template>

          <div
            v-else
            class="edit-section"
          >
            <div class="form-group">
              <label for="pokemon-paste">
                {{ $t('pokemonsSeccion.dataPokemon') }}
              </label>

              <textarea
                id="pokemon-paste"
                v-model.trim="pokemon.pasteSd"
                class="paste-textarea"
                rows="14"
                spellcheck="false"
                placeholder="Pokémon @ Item
Ability: Ability
SPs: 10 HP / 10 Atk / 10 Def / 10 SpA / 10 SpD / 10 Spe
Timid Nature
- Mov1
- Mov2
- Mov3
- Mov4"
              ></textarea>
            </div>
          </div>
        </article>

        <aside class="content-card detail-card">
          <template v-if="isEditing">
            <div class="form-group">
              <label for="spread-use">
                {{ $t('pokemonsSeccion.useSpread') }}
              </label>

              <textarea
                id="spread-use"
                v-model.trim="pokemon.spreadUse"
                rows="4"
              ></textarea>
            </div>

            <div class="form-group">
              <label for="team-mates">
                {{ $t('pokemonsSeccion.teamMates') }}
              </label>

              <textarea
                id="team-mates"
                v-model.trim="pokemon.teamMates"
                rows="4"
              ></textarea>
            </div>

            <div class="form-group">
              <label for="main-calculations">
                {{ $t('pokemonsSeccion.calculations') }}
              </label>

              <textarea
                id="main-calculations"
                v-model.trim="pokemon.calculosPrincipales"
                rows="5"
              ></textarea>
            </div>

            <label
              class="checkbox-row"
              for="is-public"
            >
              <input
                id="is-public"
                v-model="pokemon.isPublic"
                type="checkbox"
              >
              <span>{{ $t('pokemonsSeccion.isPublic') }}</span>
            </label>
          </template>

          <template v-else>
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
          </template>

          <div class="form-actions">
            <button
              v-if="!isEditing"
              type="button"
              class="detail-button detail-button--outline"
              @click="startEditing"
            >
              {{ $t('buttons.editPokemon') }}
            </button>

            <template v-else>
              <button
                type="button"
                class="detail-button detail-button--primary"
                :disabled="isSaving || !canSave"
                :aria-busy="isSaving"
                @click="saveChanges"
              >
                <span
                  v-if="isSaving"
                  class="button-spinner"
                  aria-hidden="true"
                ></span>

                {{
                  isSaving
                    ? 'Guardando...'
                    : $t('buttons.saveChanges')
                }}
              </button>

              <button
                type="button"
                class="detail-button detail-button--secondary"
                :disabled="isSaving"
                @click="cancelEdit"
              >
                {{ $t('buttons.cancel') }}
              </button>
            </template>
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
import Swal from 'sweetalert2';
import { unref } from 'vue';
import { useHead } from '@vueuse/head';

import { createEvent } from '@/services/eventService';
import { trackAppEvent } from "@/services/appEventService";	

export default {
  name: 'MyPokemonDetail',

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
      originalPokemon: null,
      isLoading: true,
      isSaving: false,
      isEditing: false,
      copySuccess: '',
      errorMessage: '',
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
    },

    canSave() {
      return Boolean(
        String(this.pokemon?.pasteSd || '').trim()
      );
    }
  },

  watch: {
    id(newId, oldId) {
      if (newId !== oldId) {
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

    getAuthToken() {
      return localStorage.getItem('token') || '';
    },

    getAuthHeaders() {
      const token = this.getAuthToken();

      return token
        ? { Authorization: `Bearer ${token}` }
        : {};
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
            : data.subFormatId,
        isPublic:
          data.isPublic === true ||
          data.isPublic === 1 ||
          data.isPublic === '1' ||
          data.isPublic === 'true'
      };
    },

    getErrorMessage(error) {
      if (error?.response?.status === 401) {
        return 'Tu sesión expiró. Inicia sesión nuevamente.';
      }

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
      const token = this.getAuthToken();

      if (!pokemonId) {
        this.pokemon = null;
        this.isLoading = false;
        this.errorMessage =
          'El identificador del Pokémon no es válido.';
        return;
      }

      if (!token) {
        this.pokemon = null;
        this.isLoading = false;
        this.errorMessage =
          'Tu sesión no es válida. Inicia sesión nuevamente.';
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
            `pokemon/poke-user/${encodeURIComponent(pokemonId)}`
          ),
          {
            headers: {
              Authorization: `Bearer ${token}`
            },
            signal: controller.signal
          }
        );

        if (this.requestController !== controller) {
          return;
        }

        const responseData = response?.data;
        const rawPokemon =
          responseData?.status === 'success'
            ? responseData?.data?.[0] ||
              responseData?.data ||
              null
            : Array.isArray(responseData)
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
        this.originalPokemon = null;
        this.isEditing = false;
        this.updatePageHead();

        if (trackEvent) {
          void this.registerViewEvent();
        }

        void this.trackAppEventSafely({
          userAgent: navigator.userAgent,
          date: new Date().toISOString(),
          type: 'pokemon_detail_user',
          description:
            `userName: ${localStorage.getItem('userName') || ''} ` +
            `detalle del pokemon ${this.pokemonDisplayName}, ` +
            `pokeId: ${this.id}`,
          teamName: null,
          language: null
        });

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
          type: 'pokemon_detail_user',
          description:
            `userName: ${localStorage.getItem('userName') || ''} ` +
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

    async trackAppEventSafely(eventData) {
      try {
        await trackAppEvent(this.apiUrl, eventData);
      } catch (error) {
        console.warn('No se pudo registrar el evento de la aplicación:', error);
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
    },

    startEditing() {
      if (!this.pokemon) {
        return;
      }

      this.originalPokemon =
        JSON.parse(JSON.stringify(this.pokemon));

      this.isEditing = true;
    },

    cancelEdit() {
      if (this.originalPokemon) {
        this.pokemon = this.normalizePokemon(
          JSON.parse(
            JSON.stringify(this.originalPokemon)
          )
        );
      }

      this.originalPokemon = null;
      this.isEditing = false;
    },

    async saveChanges() {
      if (!this.canSave || this.isSaving) {
        return;
      }

      const token = this.getAuthToken();

      if (!token) {
        await Swal.fire(
          this.$t('responseApisSeccion.error'),
          'Tu sesión expiró. Inicia sesión nuevamente.',
          'error'
        );
        return;
      }

      this.isSaving = true;

      const payload = {
        pasteSd: this.pokemon.pasteSd.trim(),
        spreadUse:
          this.pokemon.spreadUse?.trim() || '',
        teamMates:
          this.pokemon.teamMates?.trim() || '',
        calculosPrincipales:
          this.pokemon.calculosPrincipales?.trim() || '',
        isPublic: Boolean(this.pokemon.isPublic)
      };

      try {
        const response = await api.post(
          this.buildApiUrl(
            `pokemon/edit/${encodeURIComponent(this.id)}`
          ),
          payload,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        if (response?.data?.status !== 'success') {
          throw new Error('UPDATE_FAILED');
        }

        await this.getPokeDetail(false);

        await Swal.fire(
          this.$t('responseApisSeccion.exito'),
          this.$t(
            'responseApisSeccion.updatePokemonSuccess'
          ),
          'success'
        );
      } catch (error) {
        console.error(
          'Error al actualizar el Pokémon:',
          error
        );

        await Swal.fire(
          this.$t('responseApisSeccion.error'),
          error?.response?.data?.message ||
            this.$t(
              'responseApisSeccion.errorUpdatePokemon'
            ),
          'error'
        );
      } finally {
        this.isSaving = false;
      }
    }
  },

  mounted() {
    void this.getPokeDetail();
  },

  beforeUnmount() {
    this.requestController?.abort();
    window.clearTimeout(this.copyMessageTimer);
  }
};
</script>

<style scoped src="@/assets/styles/pokemon-detail.css"></style>
