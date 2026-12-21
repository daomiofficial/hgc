<!--
  - Copyright © 2023 - Nicolas Manuel Albrecht Müller (artist name: Daomi) - All rights reserved.
  -
  - Module: QuestRow.vue
  - Description: One quest row (checkbox, title, description, badges) including
  - its sub-quests. Recursive: every quest can hold its own draggable child list.
  -->

<template>
  <div
    class="quest-node"
    :style="{
      '--quest-header-half': `${headerHalf}px`,
      '--quest-branch-alpha': `${branchAlpha}%`
    }"
  >
    <q-item
      ref="headerEl"
      clickable
      dense
      :style="quest.checked ? 'opacity: 50%' : ''"
      @click="onClick($event)"
      @contextmenu="onContextMenu"
    >
      <div class="row full-width">
        <!-- Chevron (links der Checkbox) + Checkbox/Wert-Eingabe -->
        <div class="no-drag text-left row items-center">
          <div v-if="canExpand" class="quest-expand-slot">
            <q-btn
              flat round dense size="sm"
              class="toolbar-btn quest-expand-btn no-drag"
              :icon="expanded ? 'mdi-chevron-down' : 'mdi-chevron-right'"
              :aria-expanded="expanded"
              :aria-label="expanded
                ? $t('RLGPage.quests.collapseSubquests')
                : $t('RLGPage.quests.expandSubquests')"
              @pointerdown.stop
              @click.stop="toggleExpanded"
            >
              <q-tooltip :delay="500">
                {{ expanded
                  ? $t('RLGPage.quests.collapseSubquests')
                  : $t('RLGPage.quests.expandSubquests') }}
              </q-tooltip>
            </q-btn>
          </div>

          <div
            v-if="quest.valueInputActive"
            class="row items-center no-wrap"
          >
            <q-checkbox
              v-if="quest.valueXpMode !== 'perCheck'"
              :model-value="quest.checked"
              @click.stop="onCheckboxClick($event)"
            />

            <div
              class="inputFieldContainer quest-value-input"
              @click.stop
            >
              <q-input
                dense readonly borderless
                input-class="text-primary text-center"
                input-style="text-align: center"
                class="inputField"
                type="text"
                inputmode="numeric"
                v-model="quest.value"
                @change="modulePageStore.saveStore()"
              >
                <counter-popup
                  ref="valueCounter"
                  :value="quest.value"
                  :steps="[10, 100]"
                  :min="0"
                  @update:value="onQuestValueChange"
                />
              </q-input>
            </div>
          </div>

          <div v-else>
            <q-checkbox
              :model-value="quest.checked"
              @click.stop="onCheckboxClick($event)"
            />
          </div>
        </div>

        <!-- Dynamische Icon-Spalte: links Priority, rechts Difficulty.
             Ohne beide Icons wird kein Platz reserviert. -->
        <div
          v-if="showPriorityIcon || showDifficultyIcon"
          class="quest-meta-icons"
        >
          <div v-if="showPriorityIcon" class="quest-meta-icons__cell">
            <q-icon
              name="flag"
              size="24px"
              :class="showQuestColors ? priorityClass(quest.priority) : ''"
            >
              <q-tooltip :delay="500">
                <div>{{ $t('RLGPage.quests.classification.priorityLabel') }}:</div>
                <div>{{ $t('RLGPage.quests.classification.priority.' + quest.priority) }}</div>
              </q-tooltip>
            </q-icon>
          </div>

          <div v-if="showDifficultyIcon" class="quest-meta-icons__cell">
            <q-icon
              :name="difficultyIconName"
              :class="showQuestColors ? questDifficultyClass(quest) : ''"
              size="24px"
            >
              <q-tooltip :delay="500">
                <div>{{ $t('RLGPage.quests.classification.difficultyLabel') }}:</div>
                <div>{{ $t(`RLGPage.quests.classification.difficulty.${quest.difficulty}`) }}</div>
              </q-tooltip>
            </q-icon>
          </div>
        </div>

        <!-- Title, Description & Classification -->
        <q-item-section class="col quest-text">
          <div class="quest-title" :class="questTitleClass(quest)">
            {{ quest.name }}
          </div>

          <!-- Description: 1 Zeile; „mehr anzeigen“ nur, wenn der Text überläuft -->
          <div
            v-if="quest.description"
            ref="descriptionWrapEl"
            class="quest-description-wrap"
            :class="{ 'quest-description-wrap--expanded': descriptionExpanded }"
          >
            <div
              ref="descriptionEl"
              class="quest-description"
              :class="{ 'quest-description--expanded': descriptionExpanded }"
            >
              {{ quest.description }}
            </div>
            <!-- Nativer Button statt q-btn: Inline-Textlink ohne Button-Polsterung -->
            <button
              v-if="descriptionOverflow"
              type="button"
              class="quest-description-toggle no-drag"
              :aria-expanded="descriptionExpanded"
              @pointerdown.stop
              @click.stop="toggleDescriptionExpanded"
              @keydown.stop
            >
              {{ descriptionExpanded ? $t('questRow.showLess') : $t('questRow.showMore') }}
            </button>
          </div>

          <!-- Types -->
          <div v-if="questTypes(quest).length" class="quest-badges">
            <q-badge
              v-for="type in questTypes(quest)"
              :key="type"
              class="quest-badge"
              :class="`quest-badge--${type}`"
            >
              {{ $t('RLGPage.quests.classification.types.' + type) }}
            </q-badge>
          </div>
        </q-item-section>

        <q-space/>

        <!-- BUTTON: Delete Quest -->
        <div v-if="enableDrag" class="no-drag text-right q-my-auto">
          <q-btn
            flat
            round
            class="toolbar-btn"
            size="sm"
            icon="delete"
            @pointerdown.stop
            @click.stop="removeQuest"
          >
            <q-tooltip :delay="500">
              {{ $t('global.label.delete') }}
            </q-tooltip>
          </q-btn>
        </div>

        <!-- ACTIONS: 3-dot menu — mobile/tablet always visible, desktop on hover -->
        <div
          class="quest-row-actions no-drag q-my-auto"
          :class="{
            'quest-row-actions--mobile': isMobile,
            'quest-row-actions--unlocked': enableDrag,
            'quest-row-actions--open': menuOpen
          }"
        >
          <q-btn
            flat round dense
            class="toolbar-btn"
            icon="more_vert"
            @pointerdown.stop
            @click.stop
          >
            <q-menu
              anchor="bottom right"
              self="top right"
              @show="menuOpen = true"
              @hide="menuOpen = false"
            >
              <q-list dense style="min-width: 160px">
                <q-item clickable v-close-popup @click="$emit('edit', quest.id)">
                  <q-item-section avatar>
                    <q-icon name="edit" size="18px"/>
                  </q-item-section>
                  <q-item-section>{{ $t('label.edit') }}</q-item-section>
                </q-item>

                <q-item clickable v-close-popup @click="removeQuest">
                  <q-item-section avatar>
                    <q-icon name="delete" size="18px" color="negative"/>
                  </q-item-section>
                  <q-item-section class="text-negative">
                    {{ $t('global.label.delete') }}
                  </q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </div>

      </div>
    </q-item>

    <!-- Schwierigkeits-Abfrage beim Abhaken (Checkbox- und Werte-Quests) -->
    <q-menu
      v-model="difficultyMenuOpen"
      no-parent-event
      anchor="bottom left"
      self="top left"
    >
      <q-list dense style="min-width: 240px">
        <q-item-label header>
          {{ $t('RLGPage.quests.howHard') }}
        </q-item-label>

        <q-item
          v-for="level in difficultyChoices"
          :key="level.value"
          clickable
          @click="chooseDifficulty(level.value)"
        >
          <q-item-section side>
            <q-checkbox
              :model-value="false"
              dense
              tabindex="-1"
              @click.stop="chooseDifficulty(level.value)"
            />
          </q-item-section>

          <q-item-section :class="difficultyClass(level.value)">
            {{ level.label }}
          </q-item-section>

          <q-item-section side>
            <span class="quest-difficulty-xp">
              +{{ level.xp }} XP
            </span>
          </q-item-section>
        </q-item>

        <q-separator/>

        <q-item clickable @click="chooseDifficulty('')">
          <q-item-section>
            {{ $t('RLGPage.quests.classification.difficultyNone') }}
          </q-item-section>

          <q-item-section side>
            <span class="quest-difficulty-xp">0 XP</span>
          </q-item-section>
        </q-item>
      </q-list>
    </q-menu>

    <!-- Untergeordnete Quests: eigener Drop-Bereich, NUR wenn ausgeklappt.
         Eingeklappt gibt es keinen Drop-Target → Drag bleibt auf der Ebene. -->
    <div
      v-if="expanded && canExpand"
      class="quest-expansion"
      @pointerdown.stop
      @mousedown.stop
      @touchstart.stop
    >
      <VueDraggable
        v-model="quest.children"
        group="quests"
        :disabled="!enableDrag"
        filter=".no-drag"
        :prevent-on-filter="false"
        :empty-insert-threshold="childDropThreshold"
        :animation="150"
        force-fallback
        fallback-on-body
        ghost-class="quest-drag-ghost"
        class="quest-children"
        :class="{
          'quest-children--drag': enableDrag,
          'quest-children--foot-hover': footerHovered
        }"
        @click="onChildrenClick"
        @pointermove="updateFooterHover"
        @pointerleave="clearFooterHover"
        @end="onDragEnd"
      >
        <QuestRow
          v-for="(child, index) in quest.children"
          :key="child.id"
          :item="child"
          :branch-index="index"
          :branch-count="quest.children.length"
          :enable-drag="enableDrag"
          @edit="id => $emit('edit', id)"
          @remove="id => $emit('remove', id)"
          @add="payload => $emit('add', payload)"
        />
      </VueDraggable>
    </div>
  </div>
</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {VueDraggable} from 'vue-draggable-plus'
import {Platform, useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'

import {useModulePageStore} from '@/composables/useModuleInstance'
import {useRLGSettingsStore} from '@/stores/RLG/settings-store'
import {useStoreQuestStatistics} from '@/stores/RLG/storeQuestStatistics'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'

import CounterPopup from '@/components/RLG/modules/assets/CounterPopup.vue'
import {difficultyClass, priorityClass, questSeverityClass, questTypes} from '@/data/RLG/questClassification'
import {difficultyIcon} from '@/data/RLG/questDifficultyIcons'
import {questRewardXp} from '@/data/RLG/questDifficultyRewards'
import {useFloatingRewards} from '@/composables/useFloatingRewards'

// region PROPS

const props = defineProps({
  item: {
    type: Object,
    required: true
  },
  enableDrag: {
    type: Boolean,
    default: false
  },
  branchIndex: {
    type: Number,
    default: 0
  },
  branchCount: {
    type: Number,
    default: 1
  }
})

const emit = defineEmits(['edit', 'remove', 'add'])

// endregion

// region VARIABLES

const modulePageStore = useModulePageStore()
const rlgSettingsStore = useRLGSettingsStore()
const questStatisticsStore = useStoreQuestStatistics()
const skillTreeSettings = useSkillTreeSettingsStore()
const {spawn} = useFloatingRewards()
const $q = useQuasar()
const {t} = useI18n()

// Auf Touch-Geräten gibt es kein Hover → kein 3-Punkte-Menü
const isMobile = Platform.is.mobile

// Menü offen halten, auch wenn die Maus die Zeile verlässt
const menuOpen = ref(false)

// Beschreibung: standardmäßig 1 Zeile; „mehr anzeigen“ nur bei Überlauf.
const descriptionWrapEl = ref(null)
const descriptionEl = ref(null)
const descriptionExpanded = ref(false)
const descriptionOverflow = ref(false)
let descriptionObserver = null
let descriptionMeasureFrame = null

// Zahlen-Picker der Werte-Quest (liegt im Input, wird auch vom Zeilenklick
// geöffnet).
const valueCounter = ref(null)

// Schwierigkeits-Abfrage beim Abhaken ohne gepflegte Stufe.
const difficultyMenuOpen = ref(false)
let pendingCheckEvent = null

const difficultyChoices = computed(() => (
  ['trivial', 'easy', 'normal', 'hard', 'veryHard'].map(value => ({
    value,
    label: t(`RLGPage.quests.classification.difficulty.${value}`),
    xp: questRewardXp(
      value,
      Number(skillTreeSettings.trackingPointsPerMinute) || 0
    )
  }))
))

// Das Quest-Objekt gehört dem Page-Store. Haken, Werte und Drag werden
// bewusst direkt am Objekt geändert (wie bisher im Modul).
// Wichtig: computed statt fester Referenz — sonst zeigt die Zeile nach einem
// Ersetzen des Objekts (Edit-Dialog, Sync-Pull) weiter den alten Stand.
const quest = computed(() => props.item)

// Schwierigkeits-Icon passend zum globalen Icon-Set; leer bei „Keine“,
// „Unklar“ oder „Aus“.
const difficultyIconName = computed(() => difficultyIcon(
  rlgSettingsStore.settings.questDifficultyIconSet,
  quest.value.difficulty
))

const showPriorityIcon = computed(() => (
  Boolean(rlgSettingsStore.settings.showQuestPriorityIcons)
  && Boolean(quest.value.priority)
))

const showDifficultyIcon = computed(() => (
  Boolean(rlgSettingsStore.settings.showQuestDifficultyIcons)
  && Boolean(difficultyIconName.value)
))

const showQuestColors = computed(() => (
  Boolean(rlgSettingsStore.settings.showQuestDifficultyColors)
))

// Quests aus älteren Ständen haben noch kein children-Array
if (!Array.isArray(quest.value.children)) {
  quest.value.children = []
}

// Standardmäßig eingeklappt. Im Drag-Modus bekommt jede Quest einen
// Chevron (leerer Drop-Bereich zum Unterordnen); sonst nur, wenn sie
// bereits Kinder hat.
const expanded = ref(false)
// Nur der Fußstreifen (das klickbare "+") soll seinen Hover-Zustand bekommen,
// nicht die ganze Kindliste.
const footerHovered = ref(false)

// Höhe der Kopfzeile, damit die untere Hälfte als Drop-Zone für die
// Kindliste dienen kann (obere Hälfte bleibt "davor").
const headerEl = ref(null)
const headerHalf = ref(20)
let headerObserver = null

// Ast-Farbe folgt demselben 55→15-Verlauf wie die vertikale Schiene:
// Position des Kindes in der Liste bestimmt den Prozentwert.
const branchAlpha = computed(() => {
  const count = Math.max(1, Number(props.branchCount) || 1)
  const index = Math.max(0, Math.min(count - 1, Number(props.branchIndex) || 0))
  const ratio = (index + 0.5) / count

  return Math.round(55 - ratio * 40)
})

// Leere Kindlisten sollen auch über die Kopfzeilen-Unterhälfte erreichbar
// sein; Sortable begrenzt sonst die Trefferfläche auf wenige Pixel.
const childDropThreshold = computed(() => Math.max(8, headerHalf.value + 4))

const canExpand = computed(() =>
  props.enableDrag || (quest.value.children?.length ?? 0) > 0
)

watch(canExpand, (value) => {
  if (!value) {
    expanded.value = false
  }
})

function toggleExpanded() {
  if (!canExpand.value) {
    return
  }

  expanded.value = !expanded.value

  if (!expanded.value) {
    footerHovered.value = false
  }
}

function toggleDescriptionExpanded() {
  descriptionExpanded.value = !descriptionExpanded.value
}

// Messung im eingeklappten Zustand (ohne Expanded-Klassen) und mit gelöstem
// Line-Clamp, damit scrollHeight in jedem Browser die volle Texthöhe liefert.
// Die Klassen werden synchron wiederhergestellt → kein sichtbares Flackern.
function measureDescriptionOverflow() {
  const el = descriptionEl.value

  if (!el) {
    return
  }

  const wrapEl = descriptionWrapEl.value
  const wasExpanded = descriptionExpanded.value

  if (wasExpanded) {
    el.classList.remove('quest-description--expanded')
    wrapEl?.classList.remove('quest-description-wrap--expanded')
  }

  const singleLineHeight = el.clientHeight

  if (singleLineHeight <= 0) {
    if (wasExpanded) {
      el.classList.add('quest-description--expanded')
      wrapEl?.classList.add('quest-description-wrap--expanded')
    }

    return
  }

  el.classList.add('quest-description--measuring')
  const fullHeight = el.scrollHeight
  el.classList.remove('quest-description--measuring')

  if (wasExpanded) {
    el.classList.add('quest-description--expanded')
    wrapEl?.classList.add('quest-description-wrap--expanded')
  }

  const overflowing = fullHeight > singleLineHeight + 1

  descriptionOverflow.value = overflowing

  // Expand nur zurücksetzen, wenn der Text nicht mehr überläuft.
  if (!overflowing && descriptionExpanded.value) {
    descriptionExpanded.value = false
  }
}

function scheduleDescriptionMeasure() {
  if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
    return
  }

  if (descriptionMeasureFrame !== null) {
    return
  }

  descriptionMeasureFrame = window.requestAnimationFrame(() => {
    descriptionMeasureFrame = null
    measureDescriptionOverflow()
  })
}

watch(descriptionEl, el => {
  if (descriptionObserver) {
    descriptionObserver.disconnect()

    if (el) {
      descriptionObserver.observe(el)
    }
  }

  if (el) {
    scheduleDescriptionMeasure()
  }
}, {flush: 'post'})

watch(() => quest.value.description, description => {
  if (!description) {
    descriptionExpanded.value = false
    descriptionOverflow.value = false

    return
  }

  nextTick(scheduleDescriptionMeasure)
})

onMounted(() => {
  const el = headerEl.value?.$el

  if (el && typeof ResizeObserver !== 'undefined') {
    headerObserver = new ResizeObserver(entries => {
      const height = entries[0]?.target?.getBoundingClientRect().height ?? 0

      if (height > 0) {
        headerHalf.value = Math.round(height / 2)
      }
    })

    headerObserver.observe(el)
  }

  if (typeof ResizeObserver !== 'undefined') {
    descriptionObserver = new ResizeObserver(scheduleDescriptionMeasure)

    if (descriptionEl.value) {
      descriptionObserver.observe(descriptionEl.value)
    }
  }

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    document.fonts.ready.then(scheduleDescriptionMeasure)
  }

  scheduleDescriptionMeasure()
})

onBeforeUnmount(() => {
  headerObserver?.disconnect()
  descriptionObserver?.disconnect()

  if (descriptionMeasureFrame !== null && typeof window !== 'undefined') {
    window.cancelAnimationFrame(descriptionMeasureFrame)
    descriptionMeasureFrame = null
  }
})

// Neue Quest in dieser Kindliste anlegen: dieselbe Dialoglogik wie oben/unten
// an der Hauptliste, nur mit diesem Parent als Ziel.
function requestAdd(position) {
  emit('add', {
    parentId: quest.value.id,
    position
  })
}

// Der gestrichelte Fußstreifen ist Teil der Liste. Ein Klick auf die Fläche
// (nicht auf ein Kind) legt dort am Ende eine neue Quest an; der Streifen
// rutscht danach automatisch wieder unter das neue Kind.
function onChildrenClick(event) {
  if (!props.enableDrag) {
    return
  }

  const list = event.currentTarget

  if (!list || event.target !== list) {
    return
  }

  if (list.querySelector('.quest-drag-ghost')) {
    return
  }

  const rect = list.getBoundingClientRect()

  // Nur der 40-px-Streifen am Fuß ist die klickbare "+"-Fläche.
  if (event.clientY < rect.bottom - 40) {
    return
  }

  requestAdd('bottom')
}

// Hover nur auf dem Fußstreifen (das Pseudoelement gehört zur Liste, daher
// über die Position statt über ein eigenes Element).
function updateFooterHover(event) {
  const list = event.currentTarget

  if (!props.enableDrag || !list || event.target !== list) {
    footerHovered.value = false
    return
  }

  const rect = list.getBoundingClientRect()
  const next = event.clientY >= rect.bottom - 40

  if (footerHovered.value !== next) {
    footerHovered.value = next
  }
}

function clearFooterHover() {
  footerHovered.value = false
}

// endregion

// region FUNCTIONS

/**
 * Toggle the quest and track it in the statistics
 * @param isCheckbox if the checkbox was clicked, don't toggle (v-model does)
 */
/**
 * Klick auf Zeile/Checkbox:
 * - Werte-Quests: Zeilenklick öffnet nur den Counter-Popup.
 * - Checkbox-Quests: abhaken; ohne Schwierigkeit zuerst das Menü öffnen.
 * @param {MouseEvent|null} event Klickpunkt für die XP-Animation
 */
function onClick(event = null) {
  // Mehrfach-Check: Der Zeilenklick öffnet nur den Counter-Popup; kein
  // checked-Toggle und keine XP-Buchung. Der Picker bleibt im Zahlenfeld
  // verankert (Klick auf die Zahl funktioniert weiterhin direkt).
  if (quest.value.valueInputActive) {
    valueCounter.value?.show(event)

    return
  }

  if (quest.value.checked) {
    setQuestChecked(false)

    return
  }

  if (needsDifficultyPrompt()) {
    pendingCheckEvent = event
    difficultyMenuOpen.value = true

    return
  }

  setQuestChecked(true, event)
}

// Checkbox: bei „Einmalig“ normal abhaken; bei „1 × XP“ schließt nur die
// Checkbox ab, während der Zähler reine Statistik bleibt.
function onCheckboxClick(event) {
  if (!quest.value.valueInputActive) {
    onClick(event)

    return
  }

  if (quest.value.valueXpMode === 'perCheck') {
    return
  }

  if (quest.value.checked) {
    setQuestChecked(false)

    return
  }

  if (needsDifficultyPrompt()) {
    pendingCheckEvent = event
    difficultyMenuOpen.value = true

    return
  }

  setQuestChecked(true, event)
}

// Zählerstand speichern und Statistik synchronisieren. Bei „X × XP“ wird
// die XP aus dem aktuellen Count abgeleitet, nicht pro Klick gebucht.
function onQuestValueChange(value) {
  const previous = Math.max(0, Math.floor(Number(quest.value.value) || 0))
  const next = Math.max(0, Math.floor(Number(value) || 0))

  quest.value.value = next
  modulePageStore.saveStore()
  questStatisticsStore.syncQuestValue(quest.value, previous)

  if (quest.value.valueXpMode === 'perCheck' && next > previous) {
    const rate = Number(skillTreeSettings.trackingPointsPerMinute) || 0
    const xp = questRewardXp(quest.value.difficulty, rate) * (next - previous)

    if (xp > 0) {
      const rect = headerEl.value?.$el?.getBoundingClientRect()
      spawn({
        type: 'xp',
        amount: xp,
        source: 'Quest',
        x: rect ? rect.left + rect.width / 2 : undefined,
        y: rect ? rect.top + rect.height / 2 : undefined
      })
    }
  }
}

/**
 * Setzt den Haken und bucht die Statistik (inkl. XP-Animation).
 */
function setQuestChecked(value, event = null) {
  quest.value.checked = value

  if (value) {
    trackChecked(event)
  } else {
    untrackChecked()
  }

  modulePageStore.saveStore()
}

function trackChecked(event = null) {
  questStatisticsStore.trackQuest(quest.value)
  spawnQuestReward(event)
}

function untrackChecked() {
  questStatisticsStore.untrackQuest(quest.value.id)
}

/**
 * Menü-Auswahl: erst die Schwierigkeit setzen, dann abhaken — die XP-
 * Animation nutzt dadurch bereits die neue Stufe.
 */
function chooseDifficulty(level) {
  quest.value.difficulty = level
  quest.value.difficultyConfirmed = true
  difficultyMenuOpen.value = false
  setQuestChecked(true, pendingCheckEvent)
  pendingCheckEvent = null
}

// Titel-Farbe nur, wenn die Stufe bewusst gewählt wurde. Der Default bleibt
// neutral, bis der Nutzer ihn aktiv bestätigt.
function questDifficultyClass(entry) {
  if (entry?.difficultyConfirmed === false) {
    return ''
  }

  return difficultyClass(entry?.difficulty)
}

// Titel-Färbung folgt dem höheren Grad aus Priorität und Schwierigkeit und
// ist nur aktiv, wenn der globale Farb-Toggle an ist. Das Difficulty-Icon
// bleibt unabhängig davon in seiner eigenen Stufenfarbe.
function questTitleClass(entry) {
  if (!rlgSettingsStore.settings.showQuestDifficultyColors) {
    return ''
  }

  return questSeverityClass(entry)
}

// „Keine“ fragt nie; „Unklar“ immer; der Default nur mit der Einstellung.
function needsDifficultyPrompt() {
  const level = String(quest.value.difficulty || '')

  if (!level) {
    return false
  }

  if (level === 'unclear') {
    return true
  }

  return Boolean(rlgSettingsStore.settings.askDifficultyOnCheck)
    && quest.value.difficultyConfirmed === false
}

/**
 * XP-Animation direkt am Klickpunkt: Dauer aus der Schwierigkeit ×
 * Profil-Rate. Erscheint bei jedem erneuten Abhaken wieder.
 */
function spawnQuestReward(event) {
  const xp = questRewardXp(
    quest.value.difficulty,
    Number(skillTreeSettings.trackingPointsPerMinute) || 0
  )

  if (xp <= 0) {
    return
  }

  spawn({
    type: 'xp',
    amount: xp,
    source: 'Quest',
    x: event?.clientX,
    y: event?.clientY
  })
}

/**
 * Right click opens the edit dialog
 * @param event context menu event
 */
function onContextMenu(event) {
  event.preventDefault()
  emit('edit', quest.value.id)
}

/**
 * Ask the module to remove this quest incl. its sub-quests (with confirmation)
 */
function removeQuest() {
  // Alles erledigt? Dann ist die Absicht eindeutig: ohne Rückfrage löschen.
  if (isQuestTreeChecked(quest.value)) {
    emit('remove', quest.value.id)

    return
  }

  const children = quest.value.children?.length ?? 0

  $q.dialog({
    title: t('global.label.delete'),
    message: children > 0
      ? t('RLGPage.quests.deleteWithChildren', {name: quest.value.name, count: children})
      : t('RLGPage.quests.deleteConfirm', {name: quest.value.name}),
    persistent: true,
    cancel: {label: t('global.label.cancel'), flat: true},
    ok: {label: t('global.label.delete'), color: 'negative', flat: true}
  }).onOk(() => {
    emit('remove', quest.value.id)
  })
}

/**
 * Quest und alle Unterquests erledigt?
 * @param entry Quest-Datensatz
 */
function isQuestTreeChecked(entry) {
  if (!entry?.checked) {
    return false
  }

  return (entry.children ?? []).every(child => isQuestTreeChecked(child))
}

/**
 * Save after a drop and protect against a quest landing in its own child list
 */
function onDragEnd() {
  const index = quest.value.children.indexOf(quest.value)

  if (index !== -1) {
    quest.value.children.splice(index, 1)
  }

  modulePageStore.saveStore()
}

// endregion
</script>

<style lang="scss">
// region ROW

.quest-node {
  position: relative;
  display: flex;
  flex-direction: column;
}

// Quests: schmale Außenabstände statt Quasars 16-px-Item-Padding.
.quest-node > .q-item {
  padding-left: 2px;
  padding-right: 2px;
}

// 3-dot menu: desktop only while its row is hovered; on touch (mobile/
// tablet) it stays visible, because there is no hover.
.quest-row-actions {
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.12s ease;
}

.quest-row-actions--mobile {
  opacity: 0.5;
  pointer-events: auto;
}

// Entsperrter Questlog: Menü auch am PC dauerhaft sichtbar.
.quest-row-actions--unlocked {
  opacity: 1;
  pointer-events: auto;
}

// Auf Touch bleibt die 50-%-Transparenz auch im entsperrten Log.
.quest-row-actions--mobile.quest-row-actions--unlocked {
  opacity: 0.5;
}

.quest-row-actions--mobile .q-btn .q-icon {
  font-size: 1.3em;
}

.q-item:hover .quest-row-actions,
.quest-row-actions:focus-within,
.quest-row-actions--open {
  opacity: 1;
  pointer-events: auto;
}

// Chevron links der Checkbox: feste Spalte, damit alle Checkboxen fluchten.
.quest-expand-slot {
  flex: none;
  width: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
}

// Multi-Check: die Zahl sitzt in derselben 30-px-Spalte wie die Checkbox
// der übrigen Zeilen — zentriert statt am linken Außenrand.
.quest-value-input {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;

  width: 30px;
  min-width: 30px;

  .q-field {
    width: 100%;
  }

  .q-field__control {
    padding: 0;
  }

  input,
  .q-field__native {
    text-align: center !important;
  }

  .inputField {
    width: 100%;
    max-width: 100%;
  }
}

// Ausklapp-Bereich: entsteht nur bei ausgeklappter Quest. Die innere
// VueDraggable-Liste ist das Drop-Ziel (die ganze Liste, nicht nur der Fuß).
.quest-expansion {
  position: relative;
  z-index: 1;
  padding: 0;
}

// Der Streifen markiert das Fußende der Liste und ist im Drag-Modus die
// sichtbare Fläche für „hier kann noch etwas hin“. Er ist Teil der Liste
// (damit selbst Drop-Ziel) und weicht hereinziehenden Quests.
.quest-children {
  position: relative;
  min-height: 0;
  padding: 6px;
}

// Im Drag-Modus gehört die untere Hälfte der Kopfzeile zur Kindliste:
// obere Hälfte = davor einsortieren, untere Hälfte = als Kind aufnehmen.
// Das Pseudoelement verlängert die Trefferfläche der Liste nach oben.
body:has(.quest-drag-ghost) .quest-children--drag::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: calc(-1 * var(--quest-header-half, 20px));
  height: var(--quest-header-half, 20px);
  z-index: 1;
}

.quest-children--drag::after {
  content: '+';
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 40px;
  margin-top: 6px;
  border: 1px dashed color-mix(in srgb, var(--q-primary) 50%, transparent);
  border-radius: 4px;
  color: color-mix(in srgb, var(--q-primary) 60%, transparent);
  font-size: 1.1rem;
  line-height: 1;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease;
}

.quest-children--drag.quest-children--foot-hover {
  cursor: pointer;
}

.quest-children--drag.quest-children--foot-hover::after {
  background-color: color-mix(in srgb, var(--q-primary) 7%, transparent);
  border-color: color-mix(in srgb, var(--q-primary) 70%, transparent);
  color: color-mix(in srgb, var(--q-primary) 85%, transparent);
}

.quest-children--drag:empty::after {
  margin-top: 0;
}

// Während des Ziehens nimmt die hereinziehende Quest den Platz des Streifens
// ein: kein zusätzlicher 40-px-Block unter dem Kind. Nach dem Drop (Ghost-
// Klasse verschwindet) erscheint der Streifen wieder unter dem neuen Kind.
.quest-children--drag:has(> .quest-drag-ghost)::after {
  display: none;
}

// Die hereinziehende Quest übernimmt den gestrichelten Rahmen der Fläche;
// als Outline, damit dabei keine zusätzliche Höhe entsteht.
.quest-children--drag > .quest-drag-ghost {
  outline: 1px dashed color-mix(in srgb, var(--q-primary) 50%, transparent);
  outline-offset: -1px;
  border-radius: 4px;
}

// Abzweigung in Ansichts- und Drag-Modus: 3-px-Primärschiene am
// Expansion-Rand, pro Kind ein kurzer Ast. Die 8-px-Position schafft
// zugleich Luft zur Modul-Kante.
.quest-expansion::before {
  content: '';
  position: absolute;
  left: 8px;
  top: 2px;
  bottom: 2px;
  width: 3px;
  border-radius: 999px;
  background: linear-gradient(
    to bottom,
    color-mix(in srgb, var(--q-primary) 55%, transparent),
    color-mix(in srgb, var(--q-primary) 15%, transparent)
  );
  pointer-events: none;
}

// Einzug der Kindzeilen: 6 px Listen-Padding + 16 px Knoten-Padding;
// der Ast beginnt an der Schiene (8 px) und reicht bis zur Zeile.
.quest-children > .quest-node {
  padding-left: 16px;
}

.quest-children > .quest-node > .q-item {
  position: relative;
}

.quest-children > .quest-node > .q-item::before {
  content: '';
  position: absolute;
  left: -11px;
  top: 50%;
  width: 14px;
  height: 2px;
  border-radius: 0 2px 2px 0;
  background: color-mix(in srgb, var(--q-primary) var(--quest-branch-alpha, 45%), transparent);
  pointer-events: none;
}

// Kompakter Drag-Ghost: Sortable setzt die Klasse schon vor dem Messen/Klonen,
// dadurch wandert nur die Kopfzeile mit dem Cursor – keine ganze Unterliste.
.quest-drag-ghost {
  height: auto !important;
  opacity: 0.9;
}

.quest-drag-ghost .quest-expansion {
  display: none;
}

// endregion

// region TITLE & DESCRIPTION

.quest-text {
  min-width: 0;
}

.quest-title {
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
  font-family: var(--quest-font-family, inherit);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;

  line-height: 1.3;
}

// Beschreibung + optionaler Toggle teilen sich eine Zeile, damit im
// Normalzustand keine zusätzliche Zeile entsteht. Die Textfarbe entspricht
// dem bisherigen text-grey-7 und dient zugleich als Basis für die Mischfarbe.
.quest-description-wrap {
  --quest-description-color: #757575;
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
  margin-top: 1px;
  color: var(--quest-description-color);
}

.quest-description-wrap--expanded {
  display: block;
}

.quest-description {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  font-family: var(--quest-font-family, inherit);
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;

  line-height: 1.15;
  font-size: 0.75rem;
}

.quest-description--expanded {
  display: block;
  -webkit-line-clamp: unset;
  overflow: visible;
}

// Nur für die synchrone Overflow-Messung: volle Texthöhe messbar machen.
.quest-description--measuring {
  display: block !important;
  -webkit-line-clamp: unset !important;
  overflow: visible !important;
}

.quest-description-toggle {
  flex: none;
  appearance: none;
  padding: 0;
  margin: 0;
  border: 0;
  background: none;
  font: inherit;
  font-size: 0.75rem;
  line-height: 1.15;
  white-space: nowrap;
  cursor: pointer;
  color: color-mix(in srgb, var(--q-primary) 20%, var(--quest-description-color));
  border-radius: 2px;
}

.quest-description-toggle:hover {
  text-decoration: underline;
}

.quest-description-toggle:focus-visible {
  outline: 2px solid color-mix(in srgb, var(--q-primary) 70%, transparent);
  outline-offset: 1px;
}

.quest-description-wrap--expanded .quest-description-toggle {
  display: inline-block;
  margin-top: 1px;
}

// endregion

// region CLASSIFICATION

// Difficulty colours the title. Light & dark are split, because the vivid
// palette (yellow/green) is unreadable on a light background.
// Dark = the requested palette, light = same hue one step darker (AA contrast).
.quest-difficulty--trivial {
  color: #6b7280;
}

.quest-difficulty--easy {
  color: #447929;
}

.quest-difficulty--normal {
  color: #a16207;
}

.quest-difficulty--hard {
  color: #c2410c;
}

.quest-difficulty--very-hard {
  color: #dc2626;
}

body.body--dark .quest-difficulty--trivial {
  color: #9ca3af;
}

body.body--dark .quest-difficulty--easy {
  color: #73b856;
}

body.body--dark .quest-difficulty--normal {
  color: #facc15;
}

body.body--dark .quest-difficulty--hard {
  color: #f97316;
}

body.body--dark .quest-difficulty--very-hard {
  color: #ef4444;
}

// Priority flag in front of the title
.quest-meta-icons {
  flex: none;
  display: flex;
  align-self: stretch;

  width: auto;
  padding-right: 4px;
}

.quest-meta-icons__cell {
  flex: 0 0 24px;
  width: 24px;
  min-width: 24px;
  display: flex;
  justify-content: center;
  align-items: center;
}

// XP-Chip in der Schwierigkeits-Abfrage beim Abhaken
.quest-difficulty-xp {
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
  opacity: 0.75;
}

// Flag colours mirror the difficulty title colours:
// P1 = very hard, P2 = hard, P3 = normal, P4 = neutral
.quest-priority--p1 {
  color: #dc2626;
}

.quest-priority--p2 {
  color: #c2410c;
}

.quest-priority--p3 {
  color: #a16207;
}

.quest-priority--p4 {
  color: #6b7280;
}

body.body--dark .quest-priority--p1 {
  color: #ef4444;
}

body.body--dark .quest-priority--p2 {
  color: #f97316;
}

body.body--dark .quest-priority--p3 {
  color: #facc15;
}

body.body--dark .quest-priority--p4 {
  color: #9ca3af;
}

// Type badges on their own line below the title.
// Soft pills: tinted background + stronger text of the same hue, no shadow,
// no gradient, no icons. Same padding/font for every type.
.quest-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 3px;
}

.quest-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 400;
  line-height: 1.2;
  letter-spacing: 0.03em;
  -webkit-font-smoothing: antialiased;
}

// Light mode
.quest-badge.quest-badge--solo {
  background-color: #e3f2fd;
  color: #1565c0;
}

.quest-badge.quest-badge--group {
  background-color: #fef9c3;
  color: #854d0e;
}

.quest-badge.quest-badge--elite {
  background-color: #fee2e2;
  color: #b91c1c;
}

.quest-badge.quest-badge--chain {
  background-color: #f5f5f5;
  color: #424242;
}

.quest-badge.quest-badge--daily {
  background-color: #e8f5e9;
  color: #2e7d32;
}

.quest-badge.quest-badge--repeatable {
  background-color: #e0f7fa;
  color: #00838f;
}

// Dark mode: dark tinted backgrounds + medium-light text of the same hue
body.body--dark .quest-badge.quest-badge--solo {
  background-color: #0f2138;
  color: #3b82f6;
}

body.body--dark .quest-badge.quest-badge--group {
  background-color: #241f06;
  color: #ca8a04;
}

body.body--dark .quest-badge.quest-badge--elite {
  background-color: #341114;
  color: #ef4444;
}

body.body--dark .quest-badge.quest-badge--chain {
  background-color: rgba(255, 255, 255, 0.08);
  color: #e4e4e4;
}

body.body--dark .quest-badge.quest-badge--daily {
  background-color: #17251a;
  color: #66bb6a;
}

body.body--dark .quest-badge.quest-badge--repeatable {
  background-color: #0e2429;
  color: #26c6da;
}

// endregion
</style>
