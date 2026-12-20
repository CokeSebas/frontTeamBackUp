<template>
  <div class="admin-action">
    <button type="button" class="action-button button-success" :disabled="busy"
      :aria-expanded="open" @click="open = !open; message = ''">
      {{ $t('regulation.create') }}
    </button>
    <form v-if="open" @submit.prevent="submit">
      <label>
        {{ $t('regulation.name') }}
        <input v-model="name" class="form-control" required :disabled="busy">
      </label>
      <label>
        {{ $t('regulation.short') }}
        <input v-model="abbreviation" class="form-control" :disabled="busy">
      </label>
      <button class="action-button button-success" type="submit" :disabled="busy || !name.trim()">
        {{ busy ? $t('loading') : $t('regulation.create') }}
      </button>
      <p role="status">{{ message }}</p>
    </form>
  </div>
</template>

<script setup>
/* global defineEmits */
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatsService } from '@/services/modules';
import { getApiErrorMessage } from '@/services/apiError.js';

const emit = defineEmits(['created']);
const { t } = useI18n();
const open = ref(false);
const name = ref('');
const abbreviation = ref('');
const busy = ref(false);
const message = ref('');

async function submit() {
  if (busy.value || !name.value.trim()) return;
  busy.value = true;
  message.value = '';
  try {
    const { data } = await formatsService.createSubformat({
      subFormatName: name.value.trim(),
      abrevSubFormat: abbreviation.value.trim() || null,
    });
    emit('created', data);
    message.value = t('regulation.success', { name: data.subFormatName, id: data.id });
    name.value = abbreviation.value = '';
  } catch (error) {
    message.value = error.response?.status === 409
      ? t('regulation.duplicate')
      : getApiErrorMessage(error, t('regulation.error'));
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped src="@/assets/styles/admin-action.css"></style>
