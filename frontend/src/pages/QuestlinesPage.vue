<template>
  <q-page>
    <wrapper-card>
      <wrapper-header :title="$t('navigation.tools.questlines.title')">
        <template #actions>
          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            color="primary"
            icon="settings"
            :aria-label="$t('questlinesPage.settings')"
          >
            <q-tooltip>{{ $t('questlinesPage.settings') }}</q-tooltip>

            <q-menu
              anchor="bottom right"
              self="top right"
            >
              <q-list class="questline-settings-menu">
                <q-item-label header>
                  {{ $t('questlinesPage.dialog') }}
                </q-item-label>

                <q-item>
                  <q-item-section>
                    <q-checkbox
                      v-model="questlineDialogModal"
                      dense
                      :label="$t('questlinesPage.foreground')"
                    />
                  </q-item-section>
                </q-item>

                <q-item-label caption class="q-px-md q-pb-sm">
                  {{ $t('questlinesPage.foregroundHint') }}
                </q-item-label>

                <q-separator/>

                <q-item
                  clickable
                  v-close-popup
                  @click="resetActiveDefaults"
                >
                  <q-item-section avatar>
                    <q-icon name="mdi-restore" size="18px"/>
                  </q-item-section>

                  <q-item-section>
                    <q-item-label>{{ $t('questlinesPage.resetActiveDefaults') }}</q-item-label>
                    <q-item-label caption>
                      {{ $t('questlinesPage.resetActiveDefaultsCaption') }}
                    </q-item-label>
                  </q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </template>

        <template #info>
          <p class="q-mb-sm">
            {{ $t('questlinesPage.info1') }}
          </p>

          <p class="q-mb-none">
            {{ $t('questlinesPage.info2') }}
          </p>
        </template>

        <template #info-actions>
          <q-btn
            class="toolbar-btn q-ml-xs"
            flat
            round
            dense
            color="primary"
            icon="mdi-arrow-right"
            to="/storyline"
            :aria-label="$t('questlinesPage.toStoryline')"
          >
            <q-tooltip>{{ $t('questlinesPage.toStoryline') }}</q-tooltip>
          </q-btn>
        </template>
      </wrapper-header>

      <q-card-section>
        <!-- KOPFZEILE -->
        <div class="row items-center no-wrap q-mb-md">
          <div>
            <div class="text-subtitle1 text-weight-medium">
              {{ $t('questlinesPage.yourQuestlines') }}
            </div>
            <div class="text-caption text-grey-6">
              {{ questlines.length }}
              {{ questlines.length === 1
                ? $t('questlinesPage.countSingular')
                : $t('questlinesPage.countPlural') }}
            </div>
          </div>

          <q-space/>

          <q-btn
            class="toolbar-btn q-mr-xs"
            flat
            round
            dense
            icon="mdi-volume-high"
            :aria-label="$t('questlinesPage.sounds')"
            @click="showSoundSettings = true"
          >
            <q-tooltip>{{ $t('questlinesPage.sounds') }}</q-tooltip>
          </q-btn>

          <q-btn
            class="toolbar-btn"
            round
            color="primary"
            icon="add"
            :aria-label="$t('questlinesPage.newQuestline')"
            @click="openCreateDialog"
          >
            <q-tooltip>{{ $t('questlinesPage.newQuestline') }}</q-tooltip>
          </q-btn>
        </div>

        <!-- LEERZUSTAND -->
        <div
          v-if="questlines.length === 0"
          class="questlines-empty text-caption"
        >
          {{ $t('questlinesPage.empty') }}
        </div>

        <!-- LISTE NACH BEREICHEN -->
        <div
          v-else
          class="questline-sections"
        >
          <q-expansion-item
            v-for="section in questlineSections"
            :key="section.key"
            v-model="sectionOpen[section.key]"
            class="questline-section"
            header-class="questline-section__header"
          >
            <template #header="{expanded}">
              <q-item-section
                avatar
                class="q-expansion-item__icon-section"
              >
                <q-icon :name="section.icon"/>
              </q-item-section>

              <q-item-section>
                <q-item-label>
                  {{ sectionLabel(section) }}
                </q-item-label>

                <q-item-label caption>
                  {{ section.caption }}
                </q-item-label>
              </q-item-section>

              <q-item-section
                v-if="expanded"
                side
              >
                <div
                  class="row items-center"
                  @click.stop
                >
                  <SortableLockButton v-model="sectionDrag"/>
                </div>
              </q-item-section>
            </template>

            <q-separator class="questline-section__separator"/>

            <div class="questline-section__body">
              <SortableList
                :model-value="section.items"
                :unlocked="sectionDrag"
                :show-lock="false"
                drag-group="questlines"
                separators
                :edit-tooltip="$t('questlinesPage.edit')"
                :delete-tooltip="$t('global.label.delete')"
                @update:model-value="onSectionUpdate(section.key, $event)"
                @edit="openEditDialog"
                @delete="deleteQuestlineNow"
              >
                <template #item="{ item: questline }">
                  <q-item-section avatar>
                    <q-btn
                      class="toolbar-btn"
                      flat
                      round
                      dense
                      :icon="isExpanded(questline.id)
                        ? 'mdi-chevron-up'
                        : 'mdi-chevron-down'"
                      :aria-label="isExpanded(questline.id)
                        ? $t('questlinesPage.hideContent')
                        : $t('questlinesPage.showContent')"
                      @click="toggleExpanded(questline.id)"
                    >
                      <q-tooltip>
                        {{ isExpanded(questline.id)
                          ? $t('questlinesPage.hideContent')
                          : $t('questlinesPage.showContent') }}
                      </q-tooltip>
                    </q-btn>
                  </q-item-section>

                  <q-item-section>
                    <q-item-label class="row items-center no-wrap">
                      <span class="questline-row__title">{{ questlineTitle(questline) }}</span>

                      <q-badge
                        :color="questline.active ? 'positive' : 'grey-6'"
                        :label="questline.active ? $t('questlinesPage.active') : $t('questlinesPage.inactive')"
                        class="q-ml-sm"
                      />
                    </q-item-label>

                    <q-item-label
                      caption
                      class="questline-row__meta row items-center no-wrap"
                    >
                      <q-icon
                        :name="triggerOf(questline).icon"
                        size="14px"
                        class="q-mr-xs"
                      />
                      <span class="questline-row__trigger ellipsis">{{ triggerOf(questline).label }}</span>
                      <span v-if="triggerDetail(questline)" class="q-ml-sm">
                        · {{ triggerDetail(questline) }}
                      </span>
                      <span class="q-ml-sm">
                        · {{ blockCountLabel(questline) }}
                      </span>
                    </q-item-label>
                  </q-item-section>
                </template>

                <template #actions="{ item: questline }">
                  <q-btn
                    v-if="isSeedQuestline(questline)"
                    class="toolbar-btn"
                    flat
                    round
                    dense
                    icon="mdi-restore"
                    :aria-label="$t('questlinesPage.reloadSeed')"
                    @click.stop="resetQuestlineToSeed(questline)"
                  >
                    <q-tooltip>{{ $t('questlinesPage.reloadSeedTooltip') }}</q-tooltip>
                  </q-btn>

                  <q-btn
                    class="toolbar-btn questline-row__start"
                    flat
                    dense
                    no-caps
                    :icon="questline.active
                      ? 'mdi-stop-circle-outline'
                      : 'mdi-play-circle-outline'"
                    :color="questline.active ? 'positive' : 'negative'"
                    :label="questline.active ? $t('questlinesPage.stop') : $t('questlinesPage.start')"
                    :aria-label="questline.active
                      ? $t('questlinesPage.deactivateAria')
                      : $t('questlinesPage.activateAria')"
                    @click="toggleQuestlineActive(questline)"
                  >
                    <q-tooltip>
                      {{ questline.active
                        ? $t('questlinesPage.deactivateTooltip')
                        : $t('questlinesPage.activateTooltip') }}
                    </q-tooltip>
                  </q-btn>
                </template>

                <template #below="{ item: questline }">
                  <!-- INHALTE (read-only Vorschau) -->
                  <q-slide-transition>
                    <div
                      v-show="isExpanded(questline.id)"
                      class="questline-preview"
                      :class="{'questline-preview--drag': sectionDrag}"
                    >
                      <div
                        v-for="block in questline.blocks"
                        :key="block.id"
                        class="questline-preview__block"
                      >
                        <RichTextView :model-value="block.text"/>
                      </div>

                      <div
                        v-if="questline.blocks.length === 0"
                        class="text-caption text-grey-6"
                      >
                        {{ $t('questlinesPage.noContent') }}
                      </div>
                    </div>
                  </q-slide-transition>
                </template>

                <template #empty>
                  <div class="questline-section__empty text-caption text-grey-6">
                    {{ section.emptyLabel }}
                  </div>
                </template>
              </SortableList>
            </div>
          </q-expansion-item>
        </div>
      </q-card-section>
    </wrapper-card>

    <!-- QUESTLINE BEARBEITEN / ANLEGEN -->
    <QuestlineEditDialog
      v-model="showEditor"
      :questline="editingQuestline"
      @save="saveQuestline"
    />

    <!-- GLOBALE QUESTLINE-SOUNDS (gerätespezifisch) -->
    <q-dialog v-model="showSoundSettings">
      <q-card class="questline-sound-dialog">
        <q-card-section class="row items-center">
          <div class="text-h6">
            {{ $t('questlinesPage.sounds') }}
          </div>

          <q-space/>

          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            icon="close"
            :aria-label="$t('questlinesPage.soundClose')"
            v-close-popup
          />
        </q-card-section>

        <q-separator/>

        <q-card-section class="q-gutter-y-md">
          <div class="text-caption text-grey-6">
            {{ $t('questlinesPage.soundCaption1') }}
            <code>public/sounds/</code>.
          </div>

          <div>
            <div class="text-caption q-mb-xs">
              {{ $t('questlinesPage.soundVolume', {percent: soundVolume}) }}
            </div>

            <q-slider
              v-model="soundVolume"
              :min="0"
              :max="100"
              :step="5"
            />
          </div>

          <div class="text-caption text-grey-6">
            {{ $t('questlinesPage.soundCaption2') }}
          </div>
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            class="toolbar-btn"
            unelevated
            no-caps
            color="primary"
            :label="$t('questlinesPage.done')"
            v-close-popup
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
// region IMPORTS
import {computed, onMounted, reactive, ref} from 'vue'
import {storeToRefs} from 'pinia'
import {useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import RichTextView from '@/components/general/RichTextView.vue'
import SortableList from '@/components/general/SortableList.vue'
import SortableLockButton from '@/components/general/SortableLockButton.vue'
import QuestlineEditDialog from '@/components/questlines/QuestlineEditDialog.vue'

import {resolveQuestlineTrigger} from '@/data/questlines/questlineTriggers'
import {QUESTLINE_SEEDS} from '@/data/questlines/seedQuestlines'
import {isRichTextEmpty} from '@/utils/richText'
import {
  DEFAULT_QUESTLINE_SOUND_VOLUME,
  normalizeQuestlineSoundUrl
} from '@/data/questlines/questlineSounds'
import {playIntroSound} from '@/composables/useQuestlineAudio'
import {useQuestlineLabels} from '@/composables/useQuestlineLabels'
import {useStoreConfig} from '@/stores/storeConfig'
import {useStoreQuestlines} from '@/stores/questlines/storeQuestlines'
import {useStoreQuestlineRunner} from '@/stores/questlines/storeQuestlineRunner'
// endregion

// region VARIABLES
const $q = useQuasar()
const {t} = useI18n()

const store = useStoreQuestlines()
const {questlines} = storeToRefs(store)

const runner = useStoreQuestlineRunner()
const storeConfig = useStoreConfig()
const {questlineTitle} = useQuestlineLabels()

// Sound-Einstellungen (gerätespezifisch): Prozentwert für den Slider.
const showSoundSettings = ref(false)
const soundVolume = computed({
  get: () => Math.round(
    Number(
      storeConfig.settings.questlineSoundVolume
        ?? DEFAULT_QUESTLINE_SOUND_VOLUME
    ) * 100
  ),
  set: value => {
    const percent = Number(value)

    storeConfig.settings.questlineSoundVolume = Number.isFinite(percent)
      ? Math.min(1, Math.max(0, percent / 100))
      : DEFAULT_QUESTLINE_SOUND_VOLUME
  }
})

const questlineSections = computed(() => {
  const regular = []
  const seed = []
  const user = []

  for (const questline of questlines.value) {
    if (questline.trigger !== 'manual') {
      regular.push(questline)
    } else if (questline.manualGroup === 'seed') {
      seed.push(questline)
    } else {
      user.push(questline)
    }
  }

  return [
    {
      key: 'regular',
      title: t('questlinesPage.sections.regularTitle'),
      caption: t('questlinesPage.sections.regularCaption'),
      emptyLabel: t('questlinesPage.sections.regularEmpty'),
      icon: 'mdi-calendar-clock',
      items: regular
    },
    {
      key: 'seed',
      title: t('questlinesPage.sections.seedTitle'),
      caption: t('questlinesPage.sections.seedCaption'),
      emptyLabel: t('questlinesPage.sections.seedEmpty'),
      icon: 'mdi-package-variant-closed',
      items: seed
    },
    {
      key: 'user',
      title: t('questlinesPage.sections.userTitle'),
      caption: t('questlinesPage.sections.userCaption'),
      emptyLabel: t('questlinesPage.sections.userEmpty'),
      icon: 'mdi-account-edit-outline',
      items: user
    }
  ]
})

const sectionOpen = reactive({
  regular: false,
  seed: false,
  user: false
})

function sectionLabel(section) {
  return `${section.title} (${section.items.length})`
}

function reorderSection(key, items) {
  const orderedIds = []

  for (const section of questlineSections.value) {
    const sectionItems = section.key === key ? items : section.items

    orderedIds.push(...sectionItems.map(questline => questline.id))
  }

  store.reorderQuestlines(orderedIds)
}

function notifySectionTrigger(questline, result) {
  if (!result?.triggerChanged) {
    return
  }

  const trigger = resolveQuestlineTrigger(result.trigger)

  $q.notify({
    message: `„${questlineTitle(questline)}“: ${trigger.label}`,
    caption: t('questlinesPage.triggerAdjustedCaption'),
    color: 'primary',
    icon: trigger.icon,
    position: 'top'
  })
}

/**
 * Drag innerhalb einer Liste sortiert nur; ein Eintrag aus einer anderen
 * Liste wechselt zusätzlich den Bereich (und bei „Semi-automatisch" den Trigger).
 * Das Entfernen aus der Quellliste wird ignoriert, weil das Ziel den
 * globalen Stand bereits neu setzt.
 */
function onSectionUpdate(key, items) {
  const section = questlineSections.value.find(item => item.key === key)
  const currentIds = new Set((section?.items ?? []).map(item => item.id))
  const added = items.filter(item => !currentIds.has(item.id))

  if (added.length) {
    for (const questline of added) {
      const result = store.moveQuestlineToSection(questline.id, key)

      notifySectionTrigger(questline, result)
    }

    reorderSection(key, items)

    return
  }

  if (items.length !== currentIds.size) {
    return
  }

  reorderSection(key, items)
}

const showEditor = ref(false)
const editingQuestline = ref(null)

// Narrator-Darstellung: schwebend (Default) oder modal.
const questlineDialogModal = computed({
  get: () => storeConfig.settings.questlineDialogModal === true,
  set: value => {
    storeConfig.settings.questlineDialogModal = value === true
  }
})

// „Nicht mehr fragen“ wird jetzt vom eingebauten Dialog der SortableList
// pro Bereich verwaltet.

// Gemeinsamer Drag-Zustand: Ein Lock-Button entsperrt alle drei Bereiche.
const sectionDrag = ref(false)

// Aufgeklappte Vorschauen (IDs); absichtlich nicht persistiert.
const expandedQuestlines = reactive({})
// endregion

// region LIFECYCLE HOOKS
onMounted(async () => {
  await store.loadStore()
})
// endregion

// region FUNCTIONS
function triggerOf(questline) {
  return resolveQuestlineTrigger(questline.trigger)
}

function blockCountLabel(questline) {
  const count = (questline.blocks ?? []).filter(
    block => !isRichTextEmpty(block.text)
  ).length

  return count === 1
    ? t('questlinesPage.countContent', {count})
    : t('questlinesPage.countContents', {count})
}

function formatMinutes(minutes) {
  const value = Number(minutes)

  if (!Number.isFinite(value)) {
    return ''
  }

  return value % 60 === 0
    ? t('questlinesPage.hours', {value: value / 60})
    : t('questlinesPage.minutes', {value})
}

function triggerDetail(questline) {
  if (questline.trigger === 'interval') {
    return t('questlinesPage.every', {duration: formatMinutes(questline.intervalMinutes)})
  }

  if (questline.trigger === 'time-window') {
    const before = questline.timeWindowBeforeMinutes ?? 120
    const after = questline.timeWindowAfterMinutes
      ?? questline.timeWindowMinutes
      ?? 240

    return `${questline.timeOfDay} · −${formatMinutes(before)} / +${formatMinutes(after)}`
  }

  return ''
}

function isExpanded(id) {
  return Boolean(expandedQuestlines[id])
}

function toggleExpanded(id) {
  expandedQuestlines[id] = !expandedQuestlines[id]
}

function openCreateDialog() {
  editingQuestline.value = null
  showEditor.value = true
}

function openEditDialog(questline) {
  editingQuestline.value = questline
  showEditor.value = true
}

/**
 * Setzt nur das An/Aus aller Seed-Questlines auf den Standard zurück.
 * Fragt vorher nach; Inhalte bleiben unverändert.
 */
function resetActiveDefaults() {
  $q.dialog({
    title: t('questlinesPage.resetActiveDefaults'),
    message: t('questlinesPage.resetDialogMessage'),
    cancel: true,
    persistent: true
  }).onOk(() => {
    const changed = store.resetActiveToSeedDefaults()

    $q.notify({
      message: changed > 0
        ? (changed === 1
          ? t('questlinesPage.resetDone', {count: changed})
          : t('questlinesPage.resetDonePlural', {count: changed}))
        : t('questlinesPage.resetNothing'),
      color: 'primary',
      icon: 'mdi-restore',
      position: 'top'
    })
  })
}

function saveQuestline(payload) {
  if (payload.id) {
    store.updateQuestline(payload)
  } else {
    store.addQuestline(payload)
  }

  $q.notify({
    message: payload.id ? t('questlinesPage.saved') : t('questlinesPage.created'),
    color: 'primary',
    icon: 'mdi-check',
    position: 'top'
  })
}

/**
 * Start = aktivieren und sofort abspielen (praktisch zum Testen).
 * Stop = deaktivieren; eine bereits laufende Anzeige wird geschlossen.
 * Die Trigger-Logik (App-Öffnen/Rückkehr) greift danach automatisch.
 */
function toggleQuestlineActive(questline) {
  const activate = !questline.active

  store.setQuestlineActive(questline.id, activate)

  if (activate) {
    const started = runner.startQuestline(questline.id)

    // Direkt im Klick starten: der Browser erlaubt Audio dann sicher.
    // Der Narrator-Watcher erkennt den laufenden Sound und startet ihn
    // nicht erneut.
    if (started && runner.currentId === questline.id) {
      const backgroundMusic = normalizeQuestlineSoundUrl(
        questline.backgroundMusic
      )

      if (backgroundMusic) {
        playIntroSound(backgroundMusic, {
          loop: true,
          volume: storeConfig.settings.questlineSoundVolume
        })
      }
    }
  } else {
    runner.stopQuestline(questline.id)
  }

  $q.notify({
    message: activate
      ? t('questlinesPage.nowActive', {title: questlineTitle(questline)})
      : t('questlinesPage.nowInactive', {title: questlineTitle(questline)}),
    color: activate ? 'positive' : 'grey-7',
    icon: activate ? 'mdi-play-circle-outline' : 'mdi-stop-circle-outline',
    position: 'top'
  })
}

function deleteQuestlineNow(questline) {
  runner.stopQuestline(questline.id)
  store.deleteQuestline(questline.id)
  delete expandedQuestlines[questline.id]
}

const seedQuestlineIds = new Set(QUESTLINE_SEEDS.map(seed => seed.id))

function isSeedQuestline(questline) {
  return seedQuestlineIds.has(questline?.id)
}

function resetQuestlineToSeed(questline) {
  $q.dialog({
    title: t('questlinesPage.reloadSeed'),
    message: t('questlinesPage.reloadSeedDialog', {title: questlineTitle(questline)}),
    cancel: true,
    persistent: true
  }).onOk(() => {
    store.resetSeedContent(questline.id)
  })
}
// endregion
</script>

<style scoped>
.questlines-empty {
  padding: 24px;
  text-align: center;
  border: 1px dashed rgba(128, 128, 128, 0.45);
  border-radius: 8px;
}

.questline-sections {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.questline-section {
  overflow: hidden;

  border: 1px solid rgba(128, 128, 128, 0.28);
  border-radius: 8px;
}

.questline-section__separator {
  height: 1px;

  background: rgba(128, 128, 128, 0.28);
}

.questline-section__body {
  padding: 8px;
}

.questline-section__empty {
  padding: 12px 8px 4px;
}

.questline-row__title {
  min-width: 0;
  overflow-wrap: anywhere;
}

/* Zweite Zeile je Questline: gedämpft grau statt Default-Textfarbe. */
.questline-row__meta {
  color: color-mix(in srgb, currentColor 55%, transparent) !important;

  font-size: 11px;
}

/* Trigger-Name in der Metazeile: Secondary-Farbe. */
.questline-row__trigger {
  color: var(--q-secondary) !important;
  opacity: 1;
}

.questline-row__start {
  flex: 0 0 auto;
}

.questline-preview {
  margin: 0 16px 12px 56px;
  padding: 10px 12px;
  border-left: 2px solid rgba(128, 128, 128, 0.35);
}

.questline-preview--drag {
  margin-left: 100px;
}

.questline-preview__block + .questline-preview__block {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed rgba(128, 128, 128, 0.25);
}

.questline-sound-dialog {
  width: 100%;
  max-width: 460px;
}

.questline-settings-menu {
  min-width: 260px;
  max-width: 320px;
}

</style>
