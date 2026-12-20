<template>
  <div class="admin-action">
    <button type="button" class="action-button button-success" :aria-expanded="open"
      :disabled="busy" @click="toggle">
      {{ $t('sheetSync.title') }}
    </button>
    <form v-if="open" @submit.prevent="submit">
      <label>
        {{ $t('sheetSync.url') }}
        <input v-model.trim="url" class="form-control" type="url" required
          pattern="https://docs\.google\.com/spreadsheets/.+" :disabled="busy">
      </label>
      <label>
        {{ $t('teamsSeccion.subFormat') }}
        <select v-model="subFormatId" class="form-control" required :disabled="busy">
          <option disabled value="">{{ $t('teamsSeccion.selectSubFormat') }}</option>
          <option v-for="item in availableFormats" :key="item.id" :value="Number(item.id)">
            {{ item.subFormatName || item.abrevSubFormat || item.name }} ({{ item.id }})
          </option>
        </select>
      </label>
      <button class="action-button button-success" type="submit" :disabled="busy || !subFormatId">
        {{ busy ? $t('loading') : $t('sheetSync.title') }}
      </button>
      <p v-if="message" role="status">{{ message }}</p>
    </form>
  </div>
</template>

<script setup>
/* global defineProps */
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import Swal from 'sweetalert2';
import { formatsService, sheetService } from '@/services/modules';
import { listData } from '@/services/apiResponse.mjs';
import { getApiErrorMessage } from '@/services/apiError.js';

const { t } = useI18n();
const open = ref(false);
const busy = ref(false);
const formats = ref([]);
const props = defineProps({ createdFormats: { type: Array, default: () => [] } });
const availableFormats = computed(() => [
  ...props.createdFormats.filter(item => !formats.value.some(existing => existing.id === item.id)),
  ...formats.value,
]);
const subFormatId = ref('');
const url = ref('');
const message = ref('');

async function toggle() {
  open.value = !open.value;
  message.value = '';
  if (!open.value || formats.value.length) return;
  busy.value = true;
  try {
    formats.value = listData(await formatsService.subformats());
    if (!formats.value.length) message.value = t('responseApisSeccion.loadingDataError');
  } catch (error) {
    message.value = getApiErrorMessage(error, t('responseApisSeccion.loadingDataError'));
  } finally {
    busy.value = false;
  }
}

async function submit() {
  if (busy.value || !subFormatId.value) return;
  busy.value = true;
  message.value = '';
  try {
    const { isConfirmed } = await Swal.fire({
      title: t('sheetSync.title'),
      text: t('sheetSync.confirm'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('sheetSync.title'),
      cancelButtonText: t('buttons.cancel'),
    });
    if (!isConfirmed) return;
    const { data } = await sheetService.sync(url.value, subFormatId.value);
    message.value = t('sheetSync.result', { total: data.totalTeamsCsv, added: data.totalNewTeams });
  } catch (error) {
    message.value = getApiErrorMessage(error, t('sheetSync.error'));
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped src="@/assets/styles/admin-action.css"></style>
