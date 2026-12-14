<!--
  Gemeinsame Seite für einen Questlog (`/quests`, `/groceries`).

  Zeigt genau einen RLG-Questlog (über das Setting `settingKey` gewählt,
  Fallback: erster vorhandener). Kopf wie `/rlg`: zwei Chevrons (noch ohne
  Verknüpfung) und dazwischen das Zahnrad; dessen Menü enthält nur den
  `QuestLogSelect`.
-->
<template>
  <q-page>
    <div class="quest-log-page">
      <q-banner
        v-if="dataProtected"
        class="quest-log-page__warning"
        rounded
      >
        {{ $t('RLG.pages.dataProtected') }}
      </q-banner>

      <div class="quest-log-page__head">
        <!-- Konzept: Questlog links/rechts wechseln – noch ohne Verknüpfung. -->
        <div class="quest-log-page__nav-slot">
          <q-btn
            class="toolbar-btn quest-log-page__nav"
            round
            unelevated
            size="12px"
            icon="mdi-chevron-left"
            :aria-label="$t('RLGPage.quests.questLogPrevious')"
          >
            <q-tooltip :delay="500">{{ $t('RLGPage.quests.questLogPrevious') }}</q-tooltip>
          </q-btn>
        </div>

        <q-btn
          class="toolbar-btn quest-log-page__settings"
          round
          unelevated
          size="15px"
          icon="settings"
          :aria-label="$t('global.label.settings')"
        >
          <q-tooltip :delay="500">{{ $t('global.label.settings') }}</q-tooltip>

          <QMenuWrapper
            v-model="settingsOpen"
            anchor="bottom middle"
            self="top middle"
          >
            <div class="q-pa-sm" style="min-width: 320px">
              <QuestLogSelect
                :setting-key="settingKey"
                :label="selectLabel"
              />
            </div>
          </QMenuWrapper>
        </q-btn>

        <div class="quest-log-page__nav-slot">
          <q-btn
            class="toolbar-btn quest-log-page__nav"
            round
            unelevated
            size="12px"
            icon="mdi-chevron-right"
            :aria-label="$t('RLGPage.quests.questLogNext')"
          >
            <q-tooltip :delay="500">{{ $t('RLGPage.quests.questLogNext') }}</q-tooltip>
          </q-btn>
        </div>
      </div>

      <div class="quest-log-page__log">
        <QuestsModule
          v-if="mainQuestLog"
          :id="mainQuestLog.id"
        />

        <q-card v-else class="quest-log-page__empty">
          {{ emptyLabel }}
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import {computed, ref} from 'vue'

import QuestsModule from '@/components/RLG/modules/QuestsModule.vue'
import QuestLogSelect from '@/components/RLG/QuestLogSelect.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import {useQuestLogs} from '@/composables/useQuestLogs'
import {useRLGPagesStore} from '@/stores/RLG/page-store'

const props = defineProps({
  // Settings-Feld in `rlg.settings` (`mainQuestLogId`/`mainGroceriesLogId`).
  settingKey: {
    type: String,
    required: true
  },

  selectLabel: {
    type: String,
    default: ''
  },

  emptyLabel: {
    type: String,
    default: ''
  }
})

const {mainQuestLog} = useQuestLogs(props.settingKey)

const pagesStore = useRLGPagesStore()
const dataProtected = computed(() =>
  pagesStore.dataProtection.mainLocked ||
  pagesStore.dataProtection.auxLocked
)

const settingsOpen = ref(false)
</script>

<style scoped lang="scss">
.quest-log-page {
  width: 100%;
  max-width: var(--content-max-width);
  margin: 0 auto 16px;
}

// Kopf wie die RLG-Seite: fixe Slots, Settings bleibt mittig.
.quest-log-page__head {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  padding: 16px;
}

.quest-log-page__nav-slot {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;

  width: 30px;
  height: 30px;
}

// Seitennavigation: gleiche Fläche wie das Zahnrad, aber dezenter.
.quest-log-page__nav {
  opacity: 0.55;
  transition: opacity 0.2s ease;

  &:hover,
  &:focus-visible {
    opacity: 1;
  }
}

.quest-log-page__empty {
  padding: 16px;

  font-size: 13px;
  text-align: center;

  opacity: 0.7;
}

.quest-log-page__warning {
  margin: 0 16px 8px;
  padding: 8px 12px;
  border: 1px solid color-mix(in srgb, var(--q-warning) 40%, transparent);
  background: color-mix(in srgb, var(--q-warning) 10%, transparent);
  font-size: 12px;
}

// Gleicher 16-px-Rhythmus wie der Kopf (desktop + mobil).
.quest-log-page__log {
  padding: 0 16px 16px;
}
</style>
