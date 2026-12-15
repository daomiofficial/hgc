<!--
  QUICK-ACCESS-TOOLBAR

  Eine Zeile schnell erreichbarer Router-Buttons im Design der beiden
  Bibliotheks-Buttons im Lifestyle-Tools-Menü (Primary, flat/dense/no-caps,
  `toolbar-btn`, Icon + Label). Bei Platzmangel scrollt die Zeile horizontal,
  statt umzubrechen.

  Items: `{key, label, icon, to, tooltip?, disabled?}` – Texte kommen vom
  Aufrufer (i18n), das Component hält keine festen Beschriftungen.
  `iconOnly` blendet die Labels aus (Button wird rund); der Tooltip bleibt
  bzw. fällt auf `label` zurück.
-->
<template>
  <div
    class="quick-access-toolbar"
    role="toolbar"
    :aria-label="ariaLabel || undefined"
  >
    <BtnWrapper
      v-for="item in items"
      :key="item.key"
      class="quick-access-toolbar__btn"
      design="default"
      color="primary"
      :icon="item.icon"
      :label="iconOnly ? '' : (item.label || '')"
      :size="32"
      :radius="3"
      :to="item.to"
      :disable="Boolean(item.disabled)"
      :aria-label="iconOnly
        ? (item.tooltip || item.label || item.key)
        : undefined"
    >
      <q-tooltip v-if="hasTooltip(item)">
        {{ item.tooltip || item.label }}
      </q-tooltip>
    </BtnWrapper>
  </div>
</template>

<script setup>
import BtnWrapper from '@/components/button/BtnWrapper.vue'

const props = defineProps({
  // `{key, label, icon, to, tooltip?, disabled?}`
  items: {
    type: Array,
    default: () => []
  },

  // Nur Icon (rund, Tooltip bleibt); Labels kommen weiter aus `items`.
  iconOnly: {
    type: Boolean,
    default: false
  },

  // Optionale Gruppenbeschriftung für Screenreader (role="toolbar").
  ariaLabel: {
    type: String,
    default: ''
  }
})

function hasTooltip(item) {
  return Boolean(item?.tooltip) || (props.iconOnly && Boolean(item?.label))
}
</script>

<style scoped>
.quick-access-toolbar {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 8px;

  min-width: 0;
  overflow-x: auto;
  overflow-y: hidden;

  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}

.quick-access-toolbar::-webkit-scrollbar {
  display: none;
}

.quick-access-toolbar > * {
  flex: 0 0 auto;
}

/* Lifestyle-Optik: 4/8-px-Padding, 6-px-Abstand zwischen Icon und Label,
   Label in der Quasar-Dense-Größe (14 px). Icon-Only (rund) bleibt unberührt. */
.quick-access-toolbar__btn:not(.btn-wrapper--round) {
  padding: 0 8px 0 4px !important;
}

.quick-access-toolbar__btn :deep(.btn-wrapper__content) {
  gap: 6px;
}

.quick-access-toolbar__btn :deep(.btn-wrapper__label) {
  font-size: 14px;
}
</style>
