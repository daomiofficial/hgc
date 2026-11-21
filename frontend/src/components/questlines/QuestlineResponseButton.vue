<template>
  <q-btn
    class="questline-response-btn toolbar-btn"
    outline
    no-caps
    align="left"
    color="primary"
    :dense="dense"
    :disable="disable"
    @click.stop="$emit('select')"
  >
    <q-icon
      :name="meta.icon || 'mdi-arrow-right'"
      size="18px"
      class="questline-response-btn__icon"
    />

    <span class="questline-response-btn__body">
      <span class="questline-response-btn__title">{{ title }}</span>

      <span
        v-if="hasMeta"
        class="questline-response-btn__meta"
      >
        <span
          v-if="meta.reference"
          class="questline-response-btn__reference"
        >{{ meta.reference }}</span>

        <template v-if="meta.detail">
          <span
            v-if="meta.reference"
            class="questline-response-btn__sep"
          >·</span>
          <span class="questline-response-btn__reference">{{ meta.detail }}</span>
        </template>

        <template v-if="meta.mode">
          <span
            v-if="meta.reference || meta.detail"
            class="questline-response-btn__sep"
          >·</span>
          <span class="questline-response-btn__mode">{{ meta.mode }}</span>
        </template>
      </span>
    </span>

    <q-tooltip v-if="tooltip">{{ tooltip }}</q-tooltip>
  </q-btn>
</template>

<script setup>
import {computed} from 'vue'

const props = defineProps({
  title: {
    type: String,
    default: ''
  },
  meta: {
    type: Object,
    default: () => ({})
  },
  disable: {
    type: Boolean,
    default: false
  },
  dense: {
    type: Boolean,
    default: false
  },
  tooltip: {
    type: String,
    default: ''
  }
})

defineEmits(['select'])

const hasMeta = computed(() => Boolean(
  props.meta?.reference || props.meta?.detail || props.meta?.mode
))
</script>

<style scoped>
.questline-response-btn {
  width: 100%;
  text-align: left;
}

.questline-response-btn :deep(.q-btn__content) {
  flex-wrap: nowrap;
  justify-content: flex-start;
  align-items: center;

  width: 100%;

  text-align: left;
}

.questline-response-btn__icon {
  flex: 0 0 auto;

  margin-right: 10px;
}

.questline-response-btn__body {
  display: flex;
  flex-direction: column;
  align-items: flex-start;

  min-width: 0;

  line-height: 1.2;
}

.questline-response-btn__title {
  font-size: 13px;
  font-weight: 500;

  overflow-wrap: anywhere;
}

.questline-response-btn__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;

  margin-top: 2px;

  font-size: 10px;
  line-height: 1.2;
}

.questline-response-btn__reference {
  opacity: 0.6;
}

.questline-response-btn__sep {
  opacity: 0.35;
}

.questline-response-btn__mode {
  padding: 1px 5px;

  border: 1px solid color-mix(
    in srgb,
    currentColor 32%,
    transparent
  );
  border-radius: 999px;

  background: color-mix(
    in srgb,
    currentColor 8%,
    transparent
  );

  font-size: 9px;
  line-height: 1.3;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  opacity: 0.9;
}
</style>
