<template>
  <main class="open-team pc-theme-team-detail" :class="{ 'team-detail-page--dark': mode === 'dark' }">
    <section v-if="team.length" class="sheet">
      <header>
        <div>
          <small>POKECIRCUIT · {{ team.length }} Pokémon</small>
          <h1>{{ t('openTitle') }}</h1>
          <small v-if="snapshot">{{ t('views') }}: {{ snapshot.viewsCount }} &middot;
            {{ t('sharedOn') }} {{ new Date(snapshot.createdAt).toLocaleDateString() }}</small>
        </div>
        <div class="actions">
          <button @click="copy(true)">{{ t('copyLink') }}</button>
          <button class="primary" @click="copy(false)">{{ t('copyTeam') }}</button>
        </div>
        <p class="notice" role="status">{{ feedback || t('openNotice') }}</p>
      </header>
      <div class="toolbar">
        <div class="actions">
          <button v-for="(label, code) in languages" :key="code"
            :aria-pressed="language === code" @click="language = code">{{ label }}</button>
        </div>
        <div class="actions">
          <button :aria-pressed="!extended" @click="extended = false">{{ t('compact') }}</button>
          <button :aria-pressed="extended" @click="extended = true">{{ t('extended') }}</button>
        </div>
      </div>
      <div class="cards" :class="{ extended }">
        <article v-for="(p, i) in team" :key="p.species + i">
          <h2>{{ translate(p.species, 'pokes') }}</h2>
          <div class="sprite">
            <img :src="sprite(p.species)" alt="" referrerpolicy="no-referrer"
              @error="fallbackSprite($event, p.species)">
            <img v-if="p.item" class="item" alt="" referrerpolicy="no-referrer"
              :src="'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/' + slug(p.item.replaceAll(' ', '-')) + '.png'"
              @error="$event.target.hidden = true">
          </div>
          <div class="details">
            <strong v-if="p.item">@ {{ translate(p.item, 'items') }}</strong>
            <p v-if="p.ability">{{ $t('teamsSeccion.ability') }}: <b>{{ translate(p.ability, 'abilities') }}</b></p>
            <ul>
              <li v-for="(move, j) in p.moves" :key="j">{{ translate(move, 'moves') }}</li>
            </ul>
            <footer v-if="p.nature">{{ translate(p.nature, 'natures') }}
              <template v-for="(effect, index) in getNatureEffect(p.nature).split(' / ')" :key="index">
                <span v-if="index"> / </span>
                <span :class="{ boost: effect.startsWith('+'), drop: effect.startsWith('-') }">{{ effect }}</span>
              </template>
            </footer>
          </div>
        </article>
      </div>
    </section>
    <p v-else-if="loading" role="status">{{ $t('loading') }}</p>
    <p v-else role="alert">{{ t('badTeamLink') }}</p>
  </main>
</template>

<script setup>
import { computed, inject, ref, watch, onBeforeUnmount } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { teamsService } from '@/services/modules';
import { readOpenTeam } from '../utils/openTeam.mjs';
import { exportSavedTeam } from '../utils/showdownExport.mjs';
import { copyTeamText } from '../utils/copyTeamText.mjs';
import { getNatureEffect } from '../utils/teamStats.mjs';
import { teamTranslator } from '../utils/imprimirTeamSheet.js';
import speciesIds from '../utils/resources/Pokes/TranslatorPokes.js';

const mode = inject('mode', 'light');
const route = useRoute();
const { t: message } = useI18n();
const t = key => message('teamSheetSection.' + key);
const snapshot = ref(null);
const loading = ref(false);
const team = computed(() => route.params.code ? snapshot.value?.team ?? [] : readOpenTeam(route.hash));
watch(() => route.params.code, async (code, _, onCleanup) => {
  snapshot.value = null;
  loading.value = Boolean(code);
  if (!code) return;
  let active = true;
  onCleanup(() => { active = false; });
  try {
    const { data } = await teamsService.openShared(code);
    if (active) snapshot.value = data;
  } catch {
    if (active) snapshot.value = null;
  } finally {
    if (active) loading.value = false;
  }
}, { immediate: true });
const languages = { EsLa: 'Español (LATAM)', Es: 'Español', En: 'English', Fre: 'Français', Ger: 'Deutsch', Ita: 'Italiano' };
const language = ref('En');
const extended = ref(false);
const original = value => value;
const translate = ref(original);
watch(language, async (code, _, onCleanup) => {
  let active = true;
  onCleanup(() => { active = false; });
  try {
    const localize = code === 'En' ? original : await teamTranslator(code);
    if (active) translate.value = localize;
  } catch {
    if (active) language.value = 'En';
  }
});

const slug = value => value.toLowerCase().replace(/[^a-z0-9-]/g, '');
const sprite = name => 'https://play.pokemonshowdown.com/sprites/gen5/' + slug(name) + '.png';
function fallbackSprite(event, name) {
  const img = event.target;
  const number = Number(speciesIds[name]?.split?.('_')[0]);
  if (img.dataset.retry || !number) {
    img.hidden = true;
    return;
  }
  img.dataset.retry = '1';
  img.src = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/' + number + '.png';
}

const feedback = ref('');
let timer;
async function copy(link) {
  try {
    await copyTeamText(link ? window.location.href : exportSavedTeam(team.value));
    feedback.value = message('responseApisSeccion.copySuccess');
  } catch {
    feedback.value = message('responseApisSeccion.copyError');
  }
  clearTimeout(timer);
  timer = setTimeout(() => { feedback.value = ''; }, 2500);
}
onBeforeUnmount(() => clearTimeout(timer));
</script>

<style scoped>
.open-team { flex: 1; padding: clamp(12px, 2vw, 32px); background: var(--page-bg); color: var(--text-primary); }
.sheet { max-width: 1440px; margin: auto; }
header, article { background: var(--surface); border: 1px solid var(--border-color); border-radius: 14px; }
header, .toolbar, .actions { display: flex; flex-wrap: wrap; align-items: center; gap: .55rem; }
header, .toolbar { justify-content: space-between; gap: 1rem; }
header { padding: clamp(16px, 2vw, 26px); }
small { color: var(--text-secondary); font-size: .75rem; letter-spacing: .08em; }
h1 { margin: 4px 0 0; font-size: 1.55rem; font-weight: 750; }
.notice { width: 100%; margin: 0; padding: .8rem 1rem; border: 1px solid var(--accent-border); border-radius: 8px; background: var(--accent-soft); color: var(--text-primary); font-size: .9rem; }
.toolbar { margin: 1.4rem 0; }
button { padding: .6rem .8rem; border: 1px solid var(--accent-border); border-radius: 8px; background: var(--surface-muted); color: inherit; font-size: .84rem; font-weight: 600; }
button:hover, button[aria-pressed=true] { background: var(--accent-soft); border-color: var(--accent); color: var(--accent-strong); }
.primary { background: #198754; border-color: var(--accent); color: white; }
.cards { display: grid; gap: 14px; grid-template-columns: repeat(6, minmax(0, 1fr)); }
.cards.extended { grid-template-columns: repeat(3, minmax(0, 1fr)); font-size: 1.14rem; }
article { display: flex; flex-direction: column; overflow: hidden; overflow-wrap: anywhere; }
h2 { margin: 0; padding: .65rem; text-align: center; font-size: 1em; font-weight: 700; min-height: 4em; display: grid; place-items: center; }
.sprite { position: relative; display: grid; place-items: center; height: 138px; background: linear-gradient(145deg,#38574a,#d9ede1); }
.sprite img:not(.item) { width: 118px; height: 118px; object-fit: contain; image-rendering: pixelated; }
.item { position: absolute; bottom: 8px; left: 8px; width: 34px; height: 34px; padding: 3px; border-radius: 50%; background: var(--surface); }
.details { display: flex; flex: 1; flex-direction: column; padding: .85em; font-size: .86em; }
strong { color: var(--accent-strong); }
footer .boost { color: #bf2435; }
footer .drop { color: #145ec2; }
.team-detail-page--dark footer .boost { color: #ff8585; }
.team-detail-page--dark footer .drop { color: #79baff; }
.details p { margin: .4em 0; }
ul { padding-left: 1.15em; margin: .5em 0 1em; line-height: 1.65; }
li::marker { color: var(--accent); }
footer { margin-top: auto; padding-top: .75em; border-top: 1px solid var(--border-color); font-weight: 600; }
@media(max-width: 1100px) { .cards { grid-template-columns: repeat(3,minmax(0,1fr)); } .cards.extended { grid-template-columns: repeat(2,minmax(0,1fr)); } }
@media(max-width: 650px) { .cards { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 8px; } .cards.extended { grid-template-columns: 1fr; } button { padding: .5rem; } }
</style>
