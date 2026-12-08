<template>
  <main
    class="results-page pc-theme-tournament-view"
    :class="{ 'theme-dark': isDark }"
  >
    <div class="results-container">
      <section
        v-if="loading"
        class="state-card loading-state"
        aria-label="Cargando resultados"
        aria-live="polite"
        aria-busy="true"
      >
        <img
          v-if="gifLoading"
          :src="gifLoading"
          class="loading-image"
          alt="Cargando resultados"
        >
        <span
          v-else
          class="loading-spinner"
          aria-hidden="true"
        />
      </section>

      <section
        v-else-if="loadError"
        class="state-card error-state"
        role="alert"
      >
        <h1>{{ $t('responseApisSeccion.oops') }}</h1>
        <p>{{ loadError }}</p>

        <button
          type="button"
          class="action-button button-primary"
          @click="fetchResults"
        >
          Reintentar
        </button>
      </section>

      <section
        v-else
        class="results-content"
      >
        <header class="results-header">
          <div>
            <p
              v-if="category"
              class="category-label"
            >
              {{ category }}
            </p>

            <h1>
              {{ $t('tournamentsSeccion.resultRound') }}
              {{ round ?? '-' }}
            </h1>
          </div>

          <div
            v-if="tournamentName || formattedDate"
            class="tournament-summary"
          >
            <strong v-if="tournamentName">
              {{ tournamentName }}
            </strong>

            <time
              v-if="formattedDate"
              :datetime="date"
            >
              {{ formattedDate }}
            </time>
          </div>
        </header>

        <section
          v-if="results.length"
          class="results-grid"
          aria-label="Resultados de la ronda"
        >
          <article
            v-for="(player, index) in results"
            :key="player.id || `${player.name}-${index}`"
            class="player-card"
            :class="`result-${player.result}`"
          >
            <header class="player-header">
              <span
                class="result-indicator"
                aria-hidden="true"
              />

              <h2>{{ player.name }}</h2>
            </header>

            <dl class="player-stats">
              <div>
                <dt>
                  {{ $t('tournamentsSeccion.resultVictorias') }}
                </dt>
                <dd>{{ player.wins }}</dd>
              </div>

              <div>
                <dt>
                  {{ $t('tournamentsSeccion.resultDerrotas') }}
                </dt>
                <dd>{{ player.losses }}</dd>
              </div>

              <div>
                <dt>
                  {{ $t('tournamentsSeccion.resultEmpates') }}
                </dt>
                <dd>{{ player.draws }}</dd>
              </div>
            </dl>
          </article>
        </section>

        <section
          v-else
          class="state-card empty-state"
        >
          <h2>No hay resultados disponibles</h2>
          <p>
            Todavía no existen resultados registrados para esta ronda.
          </p>
        </section>
      </section>
    </div>
  </main>
</template>

<script setup>
import {
  computed,
  inject,
  onBeforeUnmount,
  watch,
  ref,
  unref
} from 'vue';
//import axios from 'axios';
import api from '@/services/api';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';

const mode = inject('mode', 'light');
const apiUrl = inject('apiUrl', '');
const gifLoading = inject('gifLoading', null);

const route = useRoute();
const { locale, t } = useI18n();

const tournamentId = computed(() => {
  const numericId = Number(route.params.id_torneo);

  return Number.isFinite(numericId) && numericId > 0
    ? numericId
    : null;
});

const loading = ref(true);
const loadError = ref('');
const round = ref(null);
const category = ref('');
const date = ref('');
const tournamentName = ref('');
const results = ref([]);

let requestController = null;

const isDark = computed(() => unref(mode) === 'dark');

const formattedDate = computed(() => {
  if (!date.value) {
    return '';
  }

  const parsedDate = new Date(date.value);

  if (Number.isNaN(parsedDate.getTime())) {
    return '';
  }

  try {
    return new Intl.DateTimeFormat(
      locale.value || 'es-CL',
      {
        dateStyle: 'medium',
        timeStyle: 'short'
      }
    ).format(parsedDate);
  } catch {
    return parsedDate.toLocaleString('es-CL');
  }
});

const buildApiUrl = (path) => {
  const baseUrl = String(unref(apiUrl) || '')
    .replace(/\/+$/, '');
  const cleanPath = String(path || '')
    .replace(/^\/+/, '');

  return `${baseUrl}/${cleanPath}`;
};

const normalizeNumber = (value) => {
  const parsedValue = Number(value);

  return Number.isFinite(parsedValue) && parsedValue >= 0
    ? parsedValue
    : 0;
};

const getResultStatus = ({ wins, losses, draws }) => {
  if (wins > losses && wins >= draws) {
    return 'win';
  }

  if (losses > wins && losses >= draws) {
    return 'loss';
  }

  return 'draw';
};

const normalizeResults = (data) => {
  if (!Array.isArray(data)) {
    return [];
  }

  return data
    .filter((player) => player && typeof player === 'object')
    .map((player, index) => {
      const wins = normalizeNumber(player.wins);
      const losses = normalizeNumber(player.losses);
      const draws = normalizeNumber(player.draws);

      return {
        id:
          player.id ??
          player.playerId ??
          player.player_id ??
          null,
        name:
          String(
            player.playerName ??
            player.name ??
            `Jugador ${index + 1}`
          ).trim() || `Jugador ${index + 1}`,
        wins,
        losses,
        draws,
        result: getResultStatus({
          wins,
          losses,
          draws
        })
      };
    });
};

const extractTournamentName = (data) =>
  String(
    data?.tournamentName ??
    data?.tournament?.name ??
    data?.tournament?.nombre ??
    data?.round?.tournamentName ??
    data?.round?.nombreTorneo ??
    ''
  ).trim();

const isCanceledRequest = (error) =>
  error?.name === 'CanceledError' ||
  error?.code === 'ERR_CANCELED';

const fetchResults = async () => {
  if (tournamentId.value == null) {
    loading.value = false;
    loadError.value = 'No se encontró el torneo solicitado.';
    return;
  }

  loading.value = true;
  loadError.value = '';

  requestController?.abort();

  const controller = new AbortController();
  requestController = controller;

  try {
    const response = await api.get(
      buildApiUrl(
        `tournament-results/latest-round/results/${tournamentId.value}`
      ),
      {
        signal: controller.signal
      }
    );

    const data = response?.data;
    const roundData = data?.round;

    if (!roundData || typeof roundData !== 'object') {
      throw new Error('INVALID_RESULTS_RESPONSE');
    }

    round.value =
      roundData.roundNumber ??
      roundData.round_number ??
      null;

    category.value = String(
      roundData.category ?? ''
    ).trim();

    date.value = String(
      roundData.generatedAt ??
      roundData.generated_at ??
      ''
    ).trim();

    tournamentName.value = extractTournamentName(data);
    results.value = normalizeResults(data?.results);
  } catch (error) {
    if (isCanceledRequest(error)) {
      return;
    }

    console.error('Error cargando resultados:', error);

    round.value = null;
    category.value = '';
    date.value = '';
    tournamentName.value = '';
    results.value = [];

    loadError.value =
      error?.response?.data?.message ||
      t('responseApisSeccion.loadingDataError');
  } finally {
    if (requestController === controller) {
      loading.value = false;
      requestController = null;
    }
  }
};

watch(
  tournamentId,
  fetchResults,
  { immediate: true }
);

onBeforeUnmount(() => {
  requestController?.abort();
});
</script>

<style scoped src="@/assets/styles/tournament-results.css"></style>

<style scoped>
.results-page {
  --loss: #e5484d;
  --loss-soft: #fff0f0;
  --draw: #7b8794;
  --draw-soft: #f1f4f7;

  min-height: 100dvh;
  padding: 30px 16px 44px;
  color: var(--text-primary);
  background:
    radial-gradient(
      circle at top right,
      rgba(0, 166, 255, 0.15),
      transparent 32rem
    ),
    linear-gradient(180deg, #f9fbff 0%, var(--page-bg) 100%);
}

.results-page.theme-dark {
  --loss: #ff6b6b;
  --loss-soft: rgba(255, 107, 107, 0.12);
  --draw: #aab4c0;
  --draw-soft: rgba(170, 180, 192, 0.12);

  background:
    radial-gradient(
      circle at top right,
      rgba(0, 102, 255, 0.2),
      transparent 34rem
    ),
    linear-gradient(180deg, #0a1221 0%, var(--page-bg) 100%);
}

.results-page,
.results-page * {
  box-sizing: border-box;
}

.results-container {
  width: min(100%, 1440px);
  margin: 0 auto;
}

.results-content {
  min-width: 0;
}

.results-header > div {
  position: relative;
  z-index: 1;
  min-width: 0;
}

.results-header h1,
.category-label,
.tournament-summary {
  margin: 0;
}

.tournament-summary {
  display: grid;
  flex: 0 1 360px;
  gap: 6px;
  padding: 16px 18px;
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.13);
  backdrop-filter: blur(8px);
  text-align: right;
}

.tournament-summary strong,
.tournament-summary time {
  overflow-wrap: anywhere;
}

.tournament-summary time {
  font-size: 0.88rem;
  opacity: 0.88;
}

.results-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 18px;
}

.player-card {
  border: 1px solid var(--border-color);
  background: var(--surface);
  box-shadow: var(--shadow-card);
}

.player-card {
  position: relative;
  min-width: 0;
  padding: 20px;
  overflow: hidden;
  border-left-width: 5px;
  border-radius: 20px;
  transition:
    border-color 160ms ease,
    box-shadow 160ms ease,
    transform 160ms ease;
}

.player-card:hover {
  box-shadow: 0 14px 34px rgba(0, 102, 255, 0.13);
  transform: translateY(-3px);
}

.result-win {
  border-left-color: var(--electric-blue);
  background:
    linear-gradient(
      135deg,
      var(--electric-blue-soft),
      var(--surface) 58%
    );
}

.result-loss {
  border-left-color: var(--loss);
  background:
    linear-gradient(
      135deg,
      var(--loss-soft),
      var(--surface) 58%
    );
}

.result-draw {
  border-left-color: var(--draw);
  background:
    linear-gradient(
      135deg,
      var(--draw-soft),
      var(--surface) 58%
    );
}

.player-header {
  display: flex;
  min-width: 0;
  gap: 10px;
  align-items: center;
  margin-bottom: 16px;
}

.player-header h2 {
  min-width: 0;
  margin: 0;
  overflow-wrap: anywhere;
  font-size: 1.1rem;
  font-weight: 850;
  line-height: 1.35;
}

.result-indicator {
  width: 12px;
  height: 12px;
  flex: 0 0 12px;
  border: 3px solid var(--surface);
  border-radius: 50%;
  background: var(--draw);
  box-shadow: 0 0 0 2px var(--draw);
}

.result-win .result-indicator {
  background: var(--electric-blue);
  box-shadow: 0 0 0 2px var(--electric-blue);
}

.result-loss .result-indicator {
  background: var(--loss);
  box-shadow: 0 0 0 2px var(--loss);
}

.player-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
}

.player-stats > div {
  min-width: 0;
  padding: 13px 9px;
  border: 1px solid var(--border-color);
  border-radius: 14px;
  background: var(--surface-secondary);
  text-align: center;
}

.player-stats dt {
  color: var(--text-secondary);
  font-size: 0.76rem;
  font-weight: 750;
  overflow-wrap: anywhere;
}

.player-stats dd {
  margin: 5px 0 0;
  font-size: 1.3rem;
  font-weight: 900;
}

.result-win .player-stats dd {
  color: var(--electric-blue);
}

.result-loss .player-stats dd {
  color: var(--loss);
}

@media (max-width: 767.98px) {
  .results-page {
    padding: 18px 12px 32px;
  }

  .results-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 18px;
    margin-bottom: 18px;
    padding: 24px 20px;
    border-radius: 20px;
  }

  .tournament-summary {
    width: 100%;
    flex-basis: auto;
    text-align: left;
  }

  .results-grid {
    grid-template-columns: 1fr;
  }

  .player-card,
  .state-card {
    border-radius: 18px;
  }

  .player-stats {
    grid-template-columns: 1fr;
  }

  .state-card {
    min-height: 320px;
    padding: 24px 18px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .player-card,
  .action-button {
    transition: none;
  }

  .player-card:hover,
  .action-button:hover:not(:disabled) {
    transform: none;
  }

  .loading-spinner {
    animation-duration: 1.4s;
  }
}
</style>
