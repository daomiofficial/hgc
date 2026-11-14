<template>
  <q-page>
    <wrapper-card>
      <wrapper-header title="Questlines">
        <template #info>
          <p class="q-mb-sm">
            Session-Questlines verbinden Inhalte mit einem Auslöser: Die
            Questline startet z. B. beim Öffnen der App oder wenn du zu ihr
            zurückkehrst.
          </p>

          <p class="q-mb-none">
            Demo: Die Inhalte lassen sich bereits pflegen, die automatische
            Ausführung der Trigger folgt später. Alles wird lokal im Browser
            gespeichert.
          </p>
        </template>
      </wrapper-header>

      <q-card-section>
        <!-- KOPFZEILE -->
        <div class="row items-center no-wrap q-mb-md">
          <div>
            <div class="text-subtitle1 text-weight-medium">
              Deine Questlines
            </div>
            <div class="text-caption text-grey-6">
              {{ questlines.length }}
              {{ questlines.length === 1 ? 'Questline' : 'Questlines' }}
            </div>
          </div>

          <q-space/>

          <q-btn
            class="toolbar-btn q-mr-xs"
            flat
            round
            dense
            icon="mdi-volume-high"
            aria-label="Questline-Sounds"
            @click="showSoundSettings = true"
          >
            <q-tooltip>Questline-Sounds</q-tooltip>
          </q-btn>

          <q-btn
            round
            color="primary"
            icon="add"
            aria-label="Neue Questline anlegen"
            @click="openCreateDialog"
          >
            <q-tooltip>Neue Questline anlegen</q-tooltip>
          </q-btn>
        </div>

        <!-- LEERZUSTAND -->
        <div
          v-if="questlines.length === 0"
          class="questlines-empty text-caption"
        >
          Noch keine Questline angelegt – mit „+“ die erste erstellen.
        </div>

        <!-- LISTE -->
        <q-list
          v-else
          separator
          class="questlines-list"
        >
          <template
            v-for="questline in questlines"
            :key="questline.id"
          >
            <q-item class="questline-row">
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
                    ? 'Inhalte ausblenden'
                    : 'Inhalte anzeigen'"
                  @click="toggleExpanded(questline.id)"
                >
                  <q-tooltip>
                    {{ isExpanded(questline.id)
                      ? 'Inhalte ausblenden'
                      : 'Inhalte anzeigen' }}
                  </q-tooltip>
                </q-btn>
              </q-item-section>

              <q-item-section>
                <q-item-label class="row items-center no-wrap">
                  <span class="questline-row__title">{{ questline.title }}</span>

                  <q-badge
                    v-if="questline.active"
                    color="positive"
                    label="Aktiv"
                    class="q-ml-sm"
                  />
                </q-item-label>

                <q-item-label caption class="row items-center no-wrap">
                  <q-icon
                    :name="triggerOf(questline).icon"
                    size="14px"
                    class="q-mr-xs"
                  />
                  <span class="ellipsis">{{ triggerOf(questline).label }}</span>
                  <span class="q-ml-sm">
                    · {{ blockCountLabel(questline) }}
                  </span>
                </q-item-label>
              </q-item-section>

              <q-item-section side>
                <div class="row items-center no-wrap">
                  <q-btn
                    class="toolbar-btn questline-row__start"
                    flat
                    dense
                    no-caps
                    :icon="questline.active
                      ? 'mdi-stop-circle-outline'
                      : 'mdi-play-circle-outline'"
                    :color="questline.active ? 'positive' : 'primary'"
                    :label="questline.active ? 'Stop' : 'Start'"
                    :aria-label="questline.active
                      ? 'Questline deaktivieren'
                      : 'Questline aktivieren und starten'"
                    @click="toggleQuestlineActive(questline)"
                  >
                    <q-tooltip>
                      {{ questline.active
                        ? 'Deaktivieren – stoppt auch die laufende Anzeige'
                        : 'Aktivieren und jetzt starten' }}
                    </q-tooltip>
                  </q-btn>

                  <q-btn
                    class="toolbar-btn"
                    flat
                    round
                    dense
                    icon="edit"
                    aria-label="Questline bearbeiten"
                    @click="openEditDialog(questline)"
                  >
                    <q-tooltip>Bearbeiten</q-tooltip>
                  </q-btn>

                  <q-btn
                    class="toolbar-btn"
                    flat
                    round
                    dense
                    icon="delete"
                    color="negative"
                    aria-label="Questline löschen"
                    @click="openDeleteDialog(questline)"
                  >
                    <q-tooltip>Löschen</q-tooltip>
                  </q-btn>
                </div>
              </q-item-section>
            </q-item>

            <!-- INHALTE (read-only Vorschau) -->
            <q-slide-transition>
              <div
                v-show="isExpanded(questline.id)"
                class="questline-preview"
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
                  Diese Questline hat noch keine Inhalte.
                </div>
              </div>
            </q-slide-transition>
          </template>
        </q-list>
      </q-card-section>
    </wrapper-card>

    <!-- QUESTLINE BEARBEITEN / ANLEGEN -->
    <QuestlineEditDialog
      v-model="showEditor"
      :questline="editingQuestline"
      @save="saveQuestline"
    />

    <!-- QUESTLINE LÖSCHEN -->
    <q-dialog v-model="showDelete">
      <q-card class="questline-delete-dialog">
        <q-card-section class="text-h6">
          Questline löschen
        </q-card-section>

        <q-card-section>
          Soll „{{ questlineToDelete?.title }}“ wirklich gelöscht werden?
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            class="toolbar-btn"
            flat
            no-caps
            label="Abbrechen"
            v-close-popup
          />

          <q-btn
            color="negative"
            no-caps
            label="Löschen"
            @click="deleteQuestlineConfirmed"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- GLOBALE QUESTLINE-SOUNDS (gerätespezifisch) -->
    <q-dialog
      v-model="showSoundSettings"
      @hide="closeSoundSettings"
    >
      <q-card class="questline-sound-dialog">
        <q-card-section class="row items-center">
          <div class="text-h6">
            Questline-Sounds
          </div>

          <q-space/>

          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            icon="close"
            aria-label="Sound-Einstellungen schließen"
            v-close-popup
          />
        </q-card-section>

        <q-separator/>

        <q-card-section class="q-gutter-y-md">
          <div class="text-caption text-grey-6">
            Gerätespezifisch und standardmäßig aus. Dateien liegen unter
            <code>public/sounds/</code>.
          </div>

          <div class="questline-sound-row">
            <q-select
              v-model="storeConfig.settings.questlineNextSound"
              class="col"
              :options="QUESTLINE_SOUND_OPTIONS"
              option-label="label"
              option-value="value"
              emit-value
              map-options
              outlined
              dense
              label="Weiter-Sound"
              options-dense
            >
              <template #prepend>
                <q-icon name="mdi-gesture-tap-button" size="18px"/>
              </template>

              <template #option="scope">
                <q-item v-bind="scope.itemProps">
                  <q-item-section avatar>
                    <q-icon :name="scope.opt.icon" size="18px"/>
                  </q-item-section>

                  <q-item-section>
                    <q-item-label>{{ scope.opt.label }}</q-item-label>
                    <q-item-label caption>{{ scope.opt.description }}</q-item-label>
                  </q-item-section>
                </q-item>
              </template>
            </q-select>

            <q-btn
              class="toolbar-btn"
              flat
              round
              dense
              icon="mdi-play"
              aria-label="Weiter-Sound anspielen"
              :disable="!storeConfig.settings.questlineNextSound"
              @click="previewNextSound"
            >
              <q-tooltip>Anspielen</q-tooltip>
            </q-btn>
          </div>

          <div>
            <div class="text-caption q-mb-xs">
              Lautstärke: {{ soundVolume }} %
            </div>

            <q-slider
              v-model="soundVolume"
              :min="0"
              :max="100"
              :step="5"
            />
          </div>

          <div class="text-caption text-grey-6">
            Der Intro-Sound wird pro Questline im Edit-Dialog gewählt
            (einmal oder als Loop).
          </div>
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            unelevated
            no-caps
            color="primary"
            label="Fertig"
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

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import RichTextView from '@/components/general/RichTextView.vue'
import QuestlineEditDialog from '@/components/questlines/QuestlineEditDialog.vue'

import {resolveQuestlineTrigger} from '@/data/questlines/questlineTriggers'
import {
  DEFAULT_QUESTLINE_SOUND_VOLUME,
  QUESTLINE_SOUND_OPTIONS,
  normalizeQuestlineSoundUrl
} from '@/data/questlines/questlineSounds'
import {
  playIntroSound,
  previewSound,
  stopPreviewSound
} from '@/composables/useQuestlineAudio'
import {useStoreConfig} from '@/stores/storeConfig'
import {useStoreQuestlines} from '@/stores/questlines/storeQuestlines'
import {useStoreQuestlineRunner} from '@/stores/questlines/storeQuestlineRunner'
// endregion

// region VARIABLES
const $q = useQuasar()

const store = useStoreQuestlines()
const {questlines} = storeToRefs(store)

const runner = useStoreQuestlineRunner()
const storeConfig = useStoreConfig()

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

const showEditor = ref(false)
const editingQuestline = ref(null)

const showDelete = ref(false)
const questlineToDelete = ref(null)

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
  const count = questline.blocks.length

  return `${count} ${count === 1 ? 'Inhalt' : 'Inhalte'}`
}

function isExpanded(id) {
  return Boolean(expandedQuestlines[id])
}

function toggleExpanded(id) {
  expandedQuestlines[id] = !expandedQuestlines[id]
}

function previewNextSound() {
  previewSound(
    storeConfig.settings.questlineNextSound,
    storeConfig.settings.questlineSoundVolume
  )
}

function closeSoundSettings() {
  stopPreviewSound()
}

function openCreateDialog() {
  editingQuestline.value = null
  showEditor.value = true
}

function openEditDialog(questline) {
  editingQuestline.value = questline
  showEditor.value = true
}

function saveQuestline(payload) {
  if (payload.id) {
    store.updateQuestline(payload)
  } else {
    store.addQuestline(payload)
  }

  $q.notify({
    message: payload.id ? 'Questline gespeichert' : 'Questline angelegt',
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
      const introSound = normalizeQuestlineSoundUrl(questline.introSound)

      if (introSound) {
        playIntroSound(introSound, {
          loop: questline.introSoundLoop === true,
          volume: storeConfig.settings.questlineSoundVolume
        })
      }
    }
  } else {
    runner.stopQuestline(questline.id)
  }

  $q.notify({
    message: activate
      ? `„${questline.title}“ ist aktiv`
      : `„${questline.title}“ ist inaktiv`,
    color: activate ? 'positive' : 'grey-7',
    icon: activate ? 'mdi-play-circle-outline' : 'mdi-stop-circle-outline',
    position: 'top'
  })
}

function openDeleteDialog(questline) {
  questlineToDelete.value = questline
  showDelete.value = true
}

function deleteQuestlineConfirmed() {
  if (questlineToDelete.value) {
    runner.stopQuestline(questlineToDelete.value.id)
    store.deleteQuestline(questlineToDelete.value.id)
    delete expandedQuestlines[questlineToDelete.value.id]
  }

  questlineToDelete.value = null
  showDelete.value = false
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

.questline-row__title {
  min-width: 0;
  overflow-wrap: anywhere;
}

.questline-row__start {
  flex: 0 0 auto;
}

.questline-preview {
  margin: 0 16px 12px 56px;
  padding: 10px 12px;
  border-left: 2px solid rgba(128, 128, 128, 0.35);
}

.questline-preview__block + .questline-preview__block {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed rgba(128, 128, 128, 0.25);
}

.questline-delete-dialog {
  width: 100%;
  max-width: 460px;
}

.questline-sound-dialog {
  width: 100%;
  max-width: 460px;
}

.questline-sound-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.questline-sound-row .col {
  min-width: 0;
}
</style>
