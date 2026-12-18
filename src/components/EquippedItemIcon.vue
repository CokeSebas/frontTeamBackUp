<template>
  <img
    v-if="url"
    :key="url"
    :src="url"
    alt=""
    class="equipped-item-icon"
    loading="lazy"
    decoding="async"
    @error="$event.currentTarget.hidden = true"
  >
</template>

<script>
export default {
  name: 'EquippedItemIcon',
  props: {
    url: {
      type: String,
      default: null
    }
  }
};
</script>

<style scoped>
.equipped-item-icon {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 42%;
  max-width: 1.25rem;
  aspect-ratio: 1;
  object-fit: contain;
  pointer-events: none;
}
</style>
