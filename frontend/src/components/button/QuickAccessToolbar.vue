<!--
  QUICK-ACCESS-TOOLBAR

  Eine Zeile Schnellzugriff (Homepage + Lifestyle-Menü). Einträge kommen aus
  `data/quickAccessTools.js`, sichtbar sind nur die in `hgc-config`
  aktivierten (`quickAccessItems`, Default Musik + Videos). Label an/aus und
  die Auswahl pflegt der User im Zahnrad-Menü (nur wenn `showSettings`).
-->
<template>
  <div
    class="quick-access-toolbar"
    :class="{
      'quick-access-toolbar--home': !plainButtons,
      'quick-access-toolbar--padded': padded
    }"
    role="toolbar"
    :aria-label="ariaLabel || undefined"
  >
    <template v-if="plainButtons">
      <q-btn
        v-for="item in visibleItems"
        :key="item.key"
        flat
        dense
        no-caps
        class="toolbar-btn"
        :class="showLabels ? 'lifestyle-menu-btn' : 'lifestyle-menu-icon-btn'"
        color="primary"
        :icon="item.icon"
        :label="showLabels ? item.label : ''"
        :to="item.to"
        v-close-popup
      >
        <q-tooltip v-if="item.tooltip || !showLabels">
          {{ item.tooltip || item.label }}
        </q-tooltip>
      </q-btn>
    </template>

    <template v-else>
      <BtnWrapper
        v-for="item in visibleItems"
        :key="item.key"
        class="quick-access-toolbar__btn"
        :class="{'quick-access-toolbar__btn--labeled': showLabels}"
        design="default"
        color="primary"
        :icon="item.icon"
        :label="showLabels ? item.label : ''"
        :size="32"
        :radius="3"
        square
        :to="item.to"
      >
        <q-tooltip v-if="item.tooltip || !showLabels">
          {{ item.tooltip || item.label }}
        </q-tooltip>
      </BtnWrapper>
    </template>

    <q-space v-if="showSettings"/>

    <q-btn
      v-if="showSettings"
      flat
      dense
      size="sm"
      color="grey"
      icon="mdi-cog-outline"
      class="toolbar-btn lifestyle-menu-settings-btn"
      :aria-label="$t('navigation.devTools.aria')"
    >
      <q-tooltip>{{ $t('navigation.devTools.aria') }}</q-tooltip>

      <q-menu
        anchor="bottom right"
        self="top right"
        content-class="quick-access-settings-menu"
      >
        <q-item
          tag="label"
          clickable
          dense
        >
          <q-item-section>
            <q-item-label>{{ $t('home.quickAccess.labels') }}</q-item-label>
            <q-item-label caption>
              {{ labelsSetting
                ? $t('home.quickAccess.labelsOn')
                : $t('home.quickAccess.labelsOff') }}
            </q-item-label>
          </q-item-section>

          <q-item-section side>
            <q-toggle
              :model-value="labelsSetting"
              dense
              @update:model-value="setLabels"
              @click.stop
            />
          </q-item-section>
        </q-item>

        <q-separator/>

        <q-item
          v-for="tool in allItems"
          :key="tool.key"
          tag="label"
          clickable
          dense
        >
          <q-item-section avatar>
            <q-icon :name="tool.icon" size="16px"/>
          </q-item-section>

          <q-item-section>
            <q-item-label>{{ tool.label }}</q-item-label>
          </q-item-section>

          <q-item-section side>
            <q-toggle
              :model-value="itemEnabled(tool.key)"
              dense
              @update:model-value="value => setItemEnabled(tool.key, value)"
              @click.stop
            />
          </q-item-section>
        </q-item>

        <template v-if="$slots.settings">
          <q-separator/>
          <slot name="settings"/>
        </template>
      </q-menu>
    </q-btn>
  </div>
</template>

<script setup>
import {computed} from 'vue'
import {useI18n} from 'vue-i18n'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import {
  QUICK_ACCESS_TOOLS,
  normalizeQuickAccessItems
} from '@/data/quickAccessTools'
import {useStoreConfig} from '@/stores/storeConfig'

defineProps({
  ariaLabel: {
    type: String,
    default: ''
  },
  // Zahnrad mit Auswahl-/Label-Einstellungen (nur Lifestyle-Menü).
  showSettings: {
    type: Boolean,
    default: false
  },
  // Plain-Quasar-Buttons im bisherigen Lifestyle-Footer-Design
  // (statt BtnWrapper-Home-Buttons).
  plainButtons: {
    type: Boolean,
    default: false
  },
  // 8-px-Padding + 8-px-Gap (nur Lifestyle-Menü im Header).
  padded: {
    type: Boolean,
    default: false
  }
})

const {t} = useI18n()
const storeConfig = useStoreConfig()

const allItems = computed(() => QUICK_ACCESS_TOOLS.map(tool => ({
  key: tool.key,
  to: tool.to,
  icon: tool.icon,
  label: t(tool.labelKey),
  tooltip: tool.tooltipKey ? t(tool.tooltipKey) : ''
})))

const settings = computed(() =>
  normalizeQuickAccessItems(storeConfig.settings.quickAccessItems)
)

const labelsSetting = computed({
  get: () => storeConfig.settings.quickAccessLabels !== false,
  set: value => {
    storeConfig.settings.quickAccessLabels = value === true
    storeConfig.saveStore()
  }
})

const showLabels = computed(() => labelsSetting.value)

const visibleItems = computed(() =>
  allItems.value.filter(item => settings.value[item.key] === true)
)

function itemEnabled(key) {
  return settings.value[key] === true
}

function setLabels(value) {
  labelsSetting.value = value === true
}

function setItemEnabled(key, value) {
  storeConfig.settings.quickAccessItems = {
    ...settings.value,
    [key]: value === true
  }
  storeConfig.saveStore()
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

/* Lifestyle-Optik nur mit Label: 4/8-px-Padding, 6-px-Abstand zwischen
   Icon und Label, Quasar-Dense-Schriftgröße (14 px). Icon-Only bleibt
   randlos quadratisch (BtnWrapper-Inline-Style, Icon exakt zentriert). */
.quick-access-toolbar__btn--labeled {
  padding: 0 8px 0 4px !important;
}

.quick-access-toolbar__btn--labeled :deep(.btn-wrapper__content) {
  gap: 6px;
}

.quick-access-toolbar__btn--labeled :deep(.btn-wrapper__label) {
  font-size: 14px;
}

/* Lifestyle-Menü: 8-px-Padding und 8-px-Gap. */
.quick-access-toolbar--padded {
  gap: 8px !important;
  padding: 8px;
}
</style>

<style>
/* Kompaktes Einstellungs-Menü (teleportiert → unscoped). */
.quick-access-settings-menu .q-item {
  min-height: 30px;
  padding: 2px 8px;
}

.quick-access-settings-menu .q-item__section--avatar {
  min-width: 24px;
  padding-right: 6px;
}

.quick-access-settings-menu .q-item__label {
  font-size: 12px;
  line-height: 1.25;
}

.quick-access-settings-menu .q-item__label--caption {
  margin-top: 0;
  font-size: 10px;
  line-height: 1.2;
}

.quick-access-settings-menu .q-toggle {
  padding: 2px;
}

.quick-access-settings-menu .q-separator {
  margin: 2px 0;
}

/* Icon-only im Menü: kein einseitiges Label-Padding rechts. */
.lifestyle-menu-icon-btn {
  min-width: 32px;
  min-height: 32px;
  padding: 0 !important;
}
</style>
