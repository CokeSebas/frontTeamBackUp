<template>
  <span class="field-tooltip" @mouseleave="dismissed = false">
    <button
      type="button"
      class="field-tooltip__button"
      :aria-label="label"
      :aria-describedby="id"
      @focus="dismissed = false"
      @click="showTip"
      @keydown.esc.stop="dismissed = true"
    >?</button>
    <span :id="id" role="tooltip" class="field-tooltip__content" :class="{ dismissed }">{{ text }}</span>
  </span>
</template>

<script>
export default {
  props: {
    id: { type: String, required: true },
    label: { type: String, required: true },
    text: { type: String, required: true }
  },
  data: () => ({ dismissed: false }),
  methods: {
    showTip(event) {
      this.dismissed = false;
      event.currentTarget.focus();
    }
  }
};
</script>

<style scoped>
.field-tooltip {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.field-tooltip__button {
  display: inline-flex;
  align-items: center;
  justify-content: center;

  width: 19px;
  height: 19px;
  padding: 0;

  border: 1px solid var(--accent-strong, #6c757d);
  border-radius: 50%;
  background: transparent;
  color: var(--accent-strong, #6c757d);

  font-size: 12px;
  font-weight: 700;
  line-height: 1;

  cursor: help;
}

.field-tooltip__button:hover,
.field-tooltip__button:focus-visible {
  border-color: var(--accent, #0d6efd);
  color: var(--accent, #0d6efd);
  outline: none;
}

.field-tooltip__content {
  position: absolute;
  right: 0;
  bottom: calc(100% + 9px);
  z-index: 1000;

  width: max-content;
  max-width: 260px;
  padding: 8px 11px;

  border-radius: 6px;
  background: #212529;
  color: #ffffff;

  font-size: 12px;
  font-weight: 400;
  line-height: 1.4;
  text-align: left;
  white-space: normal;

  opacity: 0;
  visibility: hidden;
  pointer-events: none;

  transform: translateY(4px);
  transition:
    opacity 0.15s ease,
    transform 0.15s ease,
    visibility 0.15s ease;
}

.field-tooltip__content::after {
  content: '';
  position: absolute;
  top: 100%;
  right: 4px;

  border-width: 5px;
  border-style: solid;
  border-color: #212529 transparent transparent transparent;
}

.field-tooltip:hover .field-tooltip__content,
.field-tooltip:focus-within .field-tooltip__content {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}


.field-tooltip .field-tooltip__content.dismissed { visibility: hidden; opacity: 0; }
@media (max-width: 575.98px) {
    .field-tooltip {
      position: static;
    }

    .field-tooltip__content {
      left: 0;
      right: auto;
      bottom: calc(100% + 8px);
      width: min(280px, 100%);
      max-width: 100%;
      transform: translateY(4px);
    }

    .field-tooltip:hover .field-tooltip__content,
    .field-tooltip:focus-within .field-tooltip__content {
      transform: translateY(0);
    }

    .field-tooltip__content::after {
      display: none;
    }
}
</style>
