<!--
  Wiederverwendbarer Select für einen Questlog (`/quests`, `/groceries`,
  Questboard, Modul-Einstellungen). Schreibt das über `settingKey` gewählte
  `rlg.settings`-Feld (im Sync = geräteübergreifend) und zeigt alle Questlogs
  der drei RLG-Seiten mit Titel + kleiner grauer ID.
-->
<template>
  <QSelectWrapper
    v-model="selectedQuestLogId"
    :options="questLogs"
    option-label="title"
    option-value="value"
    emit-value
    map-options
    :label="labelText"
    :disable="!questLogs.length"
    class="quest-log-select"
  >
    <template #label>
      <span class="quest-log-select__label">{{ labelText }}</span>
    </template>

    <template #selected>
      <div class="row items-center no-wrap">
        <span class="ellipsis">{{ selectedLog?.title || '' }}</span>
        <span class="quest-log-select__id q-ml-xs">{{ selectedLog?.id || '' }}</span>
      </div>
    </template>

    <template #option="scope">
      <q-item v-bind="scope.itemProps">
        <q-item-section>
          <q-item-label class="ellipsis">{{ scope.opt.title }}</q-item-label>
          <q-item-label caption class="quest-log-select__id">
            {{ scope.opt.id }}
          </q-item-label>
        </q-item-section>
      </q-item>
    </template>
  </QSelectWrapper>
</template>

<script setup>
import {computed} from 'vue'
import {useI18n} from 'vue-i18n'

import QSelectWrapper from '@/components/general/QSelectWrapper.vue'
import {
  useQuestLogs,
  MAIN_QUEST_LOG_SETTING
} from '@/composables/useQuestLogs'

const props = defineProps({
  // Settings-Feld in `rlg.settings` (z. B. `mainGroceriesLogId`).
  settingKey: {
    type: String,
    default: MAIN_QUEST_LOG_SETTING
  },

  // Überschreibbar; Default = zweisprachiger Haupt-Questlog-Text.
  label: {
    type: String,
    default: ''
  }
})

const {t} = useI18n()
const {questLogs, mainQuestLog, selectedQuestLogId} = useQuestLogs(
  props.settingKey
)

const labelText = computed(
  () => props.label || t('RLGPage.quests.mainQuestLog')
)

const selectedLog = computed(() => mainQuestLog.value)
</script>

<style scoped lang="scss">
.quest-log-select {
  width: 100%;

  :deep(.q-field__label) {
    font-size: 11px;
  }
}

.quest-log-select__label {
  opacity: 0.75;
}

// „mini": ID klein, grau, monospace – nur Orientierung, nie Haupttext.
.quest-log-select__id {
  overflow: hidden;

  font-family: monospace;
  font-size: 10px;
  opacity: 0.55;

  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
