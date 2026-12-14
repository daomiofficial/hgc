<template>
  <q-btn
    v-if="supported"
    :color="color"
    :text-color="textColor"
    unelevated
    no-caps
    class="full-width connect-folder"
    @click="$emit('connect')"
  >
    <div class="connect-folder__inner">
      <div class="connect-folder__label">{{ label }}</div>

      <!-- Pseudo-Button: Klickfläche ist die ganze Section. -->
      <span class="connect-folder__cta">{{ cta }}</span>

      <slot />
    </div>
  </q-btn>

  <q-banner
    v-else
    dense
    class="bg-grey-8 text-white rounded-borders"
  >
    {{ unsupportedLabel }}
  </q-banner>
</template>

<script setup>
defineProps({
  // Text der Section, z. B. „Noch kein Musikordner verbunden.“
  label: {
    type: String,
    required: true
  },

  // Beschriftung des Pseudo-Buttons.
  cta: {
    type: String,
    default: 'Ordner verbinden'
  },

  // File System Access verfügbar? Sonst erscheint der Hinweis-Banner.
  supported: {
    type: Boolean,
    default: true
  },

  unsupportedLabel: {
    type: String,
    default: 'Dieser Browser unterstützt keinen lokalen Ordnerzugriff.'
  },

  // Theme-Farbe der Fläche (Quasar-Color).
  color: {
    type: String,
    default: 'warning'
  },

  textColor: {
    type: String,
    default: 'black'
  }
})

defineEmits(['connect'])
</script>

<style scoped lang="scss">
/*
 * Ganze Fläche ist der Button (Quasar-Defaults für Hover-Overlay und Ripple
 * bleiben aktiv); der CTA darunter ist reine Optik.
 */
.connect-folder {
  border-radius: 8px;
  padding: 10px 14px;
}

.connect-folder :deep(.q-btn__content) {
  width: 100%;
}

.connect-folder__inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.connect-folder__label {
  font-size: 13px;
  font-weight: 500;
  line-height: 1.3;
  text-align: center;
}

.connect-folder__cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px 12px;
  border: 1px solid currentColor;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  pointer-events: none;
}
</style>
