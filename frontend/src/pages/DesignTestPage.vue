<template>
  <q-page :class="listDesignClass">
    <!--
      DESIGN-TEST (Demo)
      Spielwiese für die Default-Bausteine: WrapperCard + WrapperHeader,
      Design-Select im Kopf, SortableList (vue-draggable-plus) und die
      beiden Bestätigungsdialoge. Nichts hier wird gespeichert.
    -->
    <wrapper-card
      :appearance="wrapperAppearance"
      :soft="isModernDesign"
      :style="pageFontStyle"
    >
      <wrapper-header :title="texts.title">
        <template #actions>
          <q-select
            v-model="designMode"
            :options="designModeOptions"
            :label="texts.designLabel"
            :class="[
              'design-test__design',
              {'design-test__design--paper': isPaperDesign},
              {'design-test__design--modern': isModernDesign}
            ]"
            :popup-content-class="isPaperDesign ? 'design-test__paper-menu' : undefined"
            dense
            outlined
            :dark="designSelectDark"
            emit-value
            map-options
            options-dense
          />

          <q-btn
            class="toolbar-btn design-test__settings"
            flat
            round
            dense
            color="primary"
            icon="mdi-cog-outline"
            :aria-label="texts.settingsLabel"
          >
            <q-tooltip>{{ texts.settingsLabel }}</q-tooltip>

            <q-menu
              :class="isPaperDesign ? 'design-test__paper-menu' : undefined"
              anchor="bottom right"
              self="top right"
            >
              <q-list class="design-test__menu">
                <div class="design-test__menu-title text-caption">
                  {{ texts.fontMenuLabel }}
                </div>

                <div class="design-test__menu-select">
                  <q-select
                    v-model="fontMode"
                    :options="fontOptions"
                    :label="texts.fontLabel"
                    :class="[
                      'design-test__design',
                      {'design-test__design--paper': isPaperDesign}
                    ]"
                    :popup-content-class="isPaperDesign
                      ? 'design-test__paper-menu'
                      : undefined"
                    dense
                    outlined
                    :dark="designSelectDark"
                    emit-value
                    map-options
                    options-dense
                  />
                </div>

                <template v-if="isModernDesign">
                  <q-separator/>

                  <div class="design-test__menu-title text-caption">
                    {{ texts.listMenuLabel }}
                  </div>

                  <div class="design-test__menu-select">
                    <q-select
                      v-model="listDesign"
                      :options="listDesignOptions"
                      :label="texts.listDesignLabel"
                      :class="[
                        'design-test__design',
                        {'design-test__design--paper': isPaperDesign}
                      ]"
                      :popup-content-class="isPaperDesign
                        ? 'design-test__paper-menu'
                        : undefined"
                      dense
                      outlined
                      :dark="designSelectDark"
                      emit-value
                      map-options
                      options-dense
                    />
                  </div>
                </template>
              </q-list>
            </q-menu>
          </q-btn>
        </template>
      </wrapper-header>

      <wrapper-text-block class="text-body2">
        {{ texts.intro }}
      </wrapper-text-block>

      <!-- BEISPIEL-LISTE (SortableList / VueDraggable) -->
      <wrapper-inline-header :label="texts.listLabel"/>

      <wrapper-text-block class="text-body2">
        {{ texts.listIntro }}
      </wrapper-text-block>

      <div class="design-test__block">
        <sortable-list
          v-model="demoItems"
          v-model:unlocked="listUnlocked"
          :header-label="texts.listHeader"
          item-caption="caption"
          max-height="260px"
          :editable="false"
          :deletable="false"
          separators
        />
      </div>

      <!-- FORMULARE & KLEINE ELEMENTE -->
      <wrapper-inline-header :label="texts.formLabel"/>

      <wrapper-text-block class="text-body2">
        {{ texts.formIntro }}
      </wrapper-text-block>

      <div class="design-test__form">
        <q-input
          v-model="formText"
          outlined
          dense
          class="design-test__field"
          :label="texts.inputLabel"
          :hint="texts.inputHint"
          :error="formError"
          :error-message="formError ? texts.inputError : ''"
        >
          <template #prepend>
            <q-icon name="mdi-text-box-outline"/>
          </template>
        </q-input>

        <div class="design-test__row">
          <q-toggle
            v-model="formError"
            :label="texts.errorToggle"
          />

          <q-toggle
            v-model="notifications"
            :label="texts.notificationToggle"
          />
        </div>

        <div class="design-test__row">
          <q-radio
            v-model="radioValue"
            val="a"
            :label="texts.radioA"
          />

          <q-radio
            v-model="radioValue"
            val="b"
            :label="texts.radioB"
          />

          <q-radio
            v-model="radioValue"
            val="c"
            :label="texts.radioC"
          />
        </div>

        <div class="design-test__row">
          <q-checkbox
            v-model="checkboxA"
            :label="texts.checkboxA"
          />

          <q-checkbox
            v-model="checkboxB"
            :label="texts.checkboxB"
            disable
          />
        </div>

        <div class="design-test__slider">
          <div class="design-test__slider-head">
            <span>{{ texts.sliderLabel }}</span>
            <span class="design-test__num">{{ sliderValue }}</span>
          </div>

          <q-slider
            v-model="sliderValue"
            :min="0"
            :max="100"
            :step="5"
            color="primary"
          />
        </div>

        <div class="design-test__row design-test__chips">
          <q-badge
            color="primary"
            :label="texts.badgePrimary"
          />

          <q-badge
            color="primary"
            outline
            :label="texts.badgeOutline"
          />

          <q-badge
            color="positive"
            rounded
            :label="texts.badgePositive"
          />

          <q-chip
            v-model="chipVisible"
            removable
            dense
            icon="mdi-tag-outline"
            :label="texts.chipLabel"
          />

          <q-chip
            dense
            clickable
            icon="mdi-filter-outline"
            :label="texts.chipFilter"
          />
        </div>

        <div class="design-test__accordions">
          <q-expansion-item
            :label="texts.accordionOne"
            :caption="texts.accordionOneCaption"
            header-class="text-subtitle2"
          >
            <wrapper-text-block class="text-body2">
              {{ texts.accordionOneText }}
            </wrapper-text-block>
          </q-expansion-item>

          <q-expansion-item
            :label="texts.accordionTwo"
            :caption="texts.accordionTwoCaption"
            header-class="text-subtitle2"
          >
            <div class="design-test__accordion-body">
              <q-checkbox
                v-model="checkboxA"
                :label="texts.checkboxA"
              />

              <q-toggle
                v-model="notifications"
                :label="texts.notificationToggle"
              />
            </div>
          </q-expansion-item>
        </div>

        <div class="design-test__date-nav">
          <date-navigation
            v-model="demoDate"
            mode="day"
            :available-periods="['day', 'week', 'month', 'year']"
            show-today
          />
        </div>
      </div>

      <!-- DIALOGE -->
      <wrapper-inline-header :label="texts.dialogLabel"/>

      <wrapper-text-block class="text-body2">
        {{ texts.dialogIntro }}
      </wrapper-text-block>

      <div class="design-test__actions">
        <q-btn
          class="toolbar-btn"
          :flat="isModernDesign"
          :unelevated="!isModernDesign"
          :outline="isModernDesign"
          no-caps
          color="primary"
          icon="mdi-check-circle-outline"
          :label="texts.confirmButton"
          @click="confirmOpen = true"
        />

        <q-btn
          class="toolbar-btn"
          :flat="isModernDesign"
          :unelevated="!isModernDesign"
          :outline="isModernDesign"
          no-caps
          color="primary"
          icon="mdi-trash-can-outline"
          :label="texts.deleteButton"
          @click="deleteOpen = true"
        />
      </div>

      <!-- QUEST-DIFFICULTY ICONS -->
      <wrapper-inline-header :label="texts.difficultyIconsLabel"/>

      <wrapper-text-block class="text-body2">
        {{ texts.difficultyIconsIntro }}
      </wrapper-text-block>

      <div
        v-for="group in difficultyIconGroups"
        :key="group.title"
        class="design-test__icon-group"
      >
        <div class="design-test__icon-group-title">
          {{ group.title }}
        </div>

        <div class="design-test__icon-grid">
          <div
            v-for="item in group.items"
            :key="`${group.title}-${item.icon}-${item.label}`"
            class="design-test__icon-item"
          >
            <q-icon :name="item.icon" size="22px"/>
            <span>{{ item.label }}</span>
          </div>
        </div>
      </div>
    </wrapper-card>

    <confirm-dialog
      v-model:visible="confirmOpen"
      :class="isModernDesign ? 'design-test__dialog-modern' : undefined"
      :title="texts.confirmTitle"
      :ok-label="texts.confirmOk"
      :parchment="isPaperDesign"
      @on-ok-event="handleConfirm"
      @on-close-event="confirmOpen = false"
    >
      <q-card-section>
        {{ texts.confirmMessage }}
      </q-card-section>
    </confirm-dialog>

    <confirm-delete-dialog
      v-model="deleteOpen"
      :class="isModernDesign ? 'design-test__dialog-modern' : undefined"
      :title="texts.deleteTitle"
      :message="texts.deleteMessage"
      :parchment="isPaperDesign"
      @confirm="handleDelete"
    />
  </q-page>
</template>

<script setup>
import {computed, onMounted, ref} from 'vue'

import {getGlobalLanguage} from '@/utils/browserUtils'
import {showNotification} from '@/utils/notificationHelper'

import {useStoreConfig} from '@/stores/storeConfig'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import WrapperInlineHeader from '@/components/wrapper/WrapperInlineHeader.vue'
import SortableList from '@/components/general/SortableList.vue'
import DateNavigation from '@/components/general/DateNavigation.vue'
import ConfirmDialog from '@/components/dialog/ConfirmDialog.vue'
import ConfirmDeleteDialog from '@/components/general/ConfirmDeleteDialog.vue'

// region VARIABLES

const isGerman = computed(() => getGlobalLanguage() === 'de')

const storeConfig = useStoreConfig()

const DESIGN_MODE_VALUES = ['default', 'modern', 'card']

/*
 * Demo-Designs (nur auf dieser Seite):
 * - default   = bisheriges Verhalten (`auto`, harte Rahmen, keine Tönung)
 * - modern    = Optik der Music-Panels: randlos + sanfte Primär-Tönung + 18 px
 * - card      = Papier-/Karten-Optik (`parchment`) wie die WorldPeaceMap
 *
 * Die Wahl liegt gerätespezifisch in `hgc-config` (kein Sync) und bleibt
 * damit über Reloads erhalten.
 */
const designMode = computed({
  get: () => storeConfig.settings.designTestMode,
  set: value => {
    if (DESIGN_MODE_VALUES.includes(value)) {
      storeConfig.settings.designTestMode = value
    }
  }
})

const FONT_OPTION_VALUES = ['auto', 'serif', 'sans', 'humanist', 'mono']

/*
 * Schrift-Optionen nur für diese Testseite und nur im Karten-Design:
 * der Stack landet als CSS-Variable auf dem Wrapper und wird von der
 * Parchment-Karte (`--hgc-parchment-font`) verwendet. `auto` ist der
 * Design-Default (Karte: Georgia, Default/Modern: Roboto); explizite
 * Stacks überschreiben ihn.
 */
const FONT_STACKS = {
  roboto: 'Roboto, -apple-system, "Segoe UI", sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  sans: '"Segoe UI", system-ui, -apple-system, sans-serif',
  humanist: '"Trebuchet MS", "Segoe UI", sans-serif',
  mono: 'Consolas, "Courier New", monospace'
}

const fontOptions = computed(() => [
  {
    label: isGerman.value
      ? 'Default (Karte: Georgia)'
      : 'Default (card: Georgia)',
    value: 'auto'
  },
  {label: 'Serif (Georgia)', value: 'serif'},
  {label: 'Sans (Segoe UI)', value: 'sans'},
  {label: 'Humanist (Trebuchet)', value: 'humanist'},
  {label: 'Mono (Consolas)', value: 'mono'}
])

const fontMode = computed({
  get: () => storeConfig.settings.designTestFont,
  set: value => {
    if (FONT_OPTION_VALUES.includes(value)) {
      storeConfig.settings.designTestFont = value
    }
  }
})

const LIST_DESIGN_VALUES = ['a', 'b', 'c', 'd', 'e']

const listDesign = computed({
  get: () => storeConfig.settings.designTestList,
  set: value => {
    if (LIST_DESIGN_VALUES.includes(value)) {
      storeConfig.settings.designTestList = value
    }
  }
})

const listDesignOptions = computed(() => (
  isGerman.value
    ? [
        {label: 'Design A – Standard', value: 'a'},
        {label: 'Design B – Licht von oben', value: 'b'},
        {label: 'Design C – Licht von rechts', value: 'c'},
        {label: 'Design D – Licht von unten', value: 'd'},
        {label: 'Design E – Licht von links', value: 'e'}
      ]
    : [
        {label: 'Design A – standard', value: 'a'},
        {label: 'Design B – light from top', value: 'b'},
        {label: 'Design C – light from right', value: 'c'},
        {label: 'Design D – light from bottom', value: 'd'},
        {label: 'Design E – light from left', value: 'e'}
      ]
))

// Nur im Modern-Modus aktiv – sonst zeigt die Liste ihr Standard-Design.
const listDesignClass = computed(() => (
  designMode.value === 'modern'
    ? `design-test--list-${listDesign.value}`
    : ''
))

const fontStack = computed(() => {
  if (fontMode.value === 'auto') {
    return designMode.value === 'card'
      ? FONT_STACKS.serif
      : FONT_STACKS.roboto
  }

  return FONT_STACKS[fontMode.value] ?? FONT_STACKS.roboto
})

const pageFontStyle = computed(() => ({
  '--hgc-parchment-font': fontStack.value
}))

const isModernDesign = computed(() => designMode.value === 'modern')
const isPaperDesign = computed(() => designMode.value === 'card')

const wrapperAppearance = computed(() => {
  if (designMode.value === 'modern') {
    return 'plain'
  }

  if (designMode.value === 'card') {
    return 'parchment'
  }

  return 'auto'
})

/*
 * Feld-Optik des Selects: auf der Pappe immer hell (dunkle Schrift),
 * sonst den App-Dark-Mode erben (`null` = Quasar-Default).
 */
const designSelectDark = computed(() => (
  designMode.value === 'card' ? false : null
))

const listUnlocked = ref(false)

// Formular-Demo: reine Zustände, nichts wird gespeichert.
const formText = ref('')
const formError = ref(false)
const notifications = ref(true)
const radioValue = ref('b')
const checkboxA = ref(true)
const checkboxB = ref(false)
const sliderValue = ref(40)
const chipVisible = ref(true)
const demoDate = ref(new Date())

const confirmOpen = ref(false)
const deleteOpen = ref(false)

// Demo-Objekte: reine Anschauung, keine Persistenz.
const demoCaptions = [
  'Erster Eintrag der Beispielliste',
  'Frei verschiebbar, sobald entsperrt',
  'Nutzt die gemeinsame SortableList',
  'Reihenfolge wird nicht gespeichert',
  'Zeigt den Scroll-Fade unten',
  'Passt sich der Modern-Optik an',
  'Design A: graue Trenner',
  'Design B: rahmenlos mit Abstand',
  'Drag-Handle erscheint beim Entsperren',
  'Letzter Eintrag der Beispielliste'
]

const demoItems = ref(
  demoCaptions.map((caption, index) => ({
    id: `design-demo-${index + 1}`,
    title: `Demo-Eintrag ${index + 1}`,
    caption
  }))
)

// endregion

// region TEXTS

const germanTexts = {
  title: 'Design Test',
  intro:
    'Demo-Seite zum Prüfen der Default-Bausteine. Der Select rechts im Kopf ' +
    'schaltet das Demo-Design: „Default" ist die aktuelle Ansicht (harte ' +
    'Rahmen, keine Tönung), „Modern" die weiche Music-Panel-Optik, „Karte" ' +
    'die Papier-Optik der WorldPeaceMap (beige, bräunliche Kante, leicht ' +
    'vergilbt).',
  designLabel: 'Design',
  settingsLabel: 'Design-Einstellungen',
  fontMenuLabel: 'Schrift',
  fontLabel: 'Schriftart',
  listMenuLabel: 'Listen-Design',
  listDesignLabel: 'Variante',
  listLabel: 'Beispielliste',
  listIntro:
    'Dieselbe SortableList wie in den Tools (vue-draggable-plus). Über den ' +
    'Lock-Button wird die Reihenfolge entsperrt und per Drag geändert. ' +
    'Die Design-Wahl bleibt lokal auf diesem Gerät gespeichert.',
  listHeader: 'Demo-Einträge',
  formLabel: 'Formulare & Elemente',
  formIntro:
    'Input, Radios, Toggles, Checkboxen, Slider, Badges/Chips, Akkordeon und ' +
    'die Datums-Navigation in einem Block – zum Prüfen der Zustände.',
  inputLabel: 'Textfeld',
  inputHint: 'Hinweis unter dem Feld',
  inputError: 'Dieses Feld braucht noch einen Wert.',
  errorToggle: 'Fehlerzustand',
  notificationToggle: 'Benachrichtigungen',
  radioA: 'Variante A',
  radioB: 'Variante B',
  radioC: 'Variante C',
  checkboxA: 'Aktiv',
  checkboxB: 'Deaktiviert',
  sliderLabel: 'Intensität',
  badgePrimary: 'Primary',
  badgeOutline: 'Outline',
  badgePositive: 'Erledigt',
  chipLabel: 'Tag',
  chipFilter: 'Filter',
  accordionOne: 'Akkordeon-Eintrag',
  accordionOneCaption: 'Kurze Beschreibung',
  accordionOneText:
    'Inhalt eines aufgeklappten Eintrags. Der Kopf bleibt ruhig, der ' +
    'Inhalt bekommt Luft und dieselbe Typografie wie die übrigen Blöcke.',
  accordionTwo: 'Eintrag mit Steuerelementen',
  accordionTwoCaption: 'Checkbox + Toggle',
  dialogLabel: 'Dialoge',
  dialogIntro:
    'Zwei Demo-Buttons: einer öffnet den allgemeinen Bestätigungsdialog, ' +
    'der andere die Löschbestätigung mit „Nicht mehr fragen".',
  confirmButton: 'Bestätigung öffnen',
  confirmTitle: 'Bestätigung',
  confirmMessage:
    'Dies ist ein Demo-Objekt. Die Bestätigung löst hier nur eine Meldung aus.',
  confirmOk: 'Bestätigen',
  deleteButton: 'Löschen öffnen',
  deleteTitle: 'Demo-Objekt löschen',
  deleteMessage: 'Soll dieses Demo-Objekt wirklich gelöscht werden?',
  difficultyIconsLabel: 'Quest-Difficulty Icons',
  difficultyIconsIntro:
    'Testweise MDI-Icons für Schwierigkeitsstufen – einmal als Empfehlung, ' +
    'einmal als RPG-Schild-System.',
  difficultyIconsCurated1: 'Kuratiert 1 – Kreis & Krone',
  difficultyIconsCurated2: 'Kuratiert 2 – Feuer & Krone',
  difficultyIconsCurated3: 'Kuratiert 3 – Feuer & Schädel-Scan',
  difficultyIconsStandard: 'Empfehlung',
  difficultyIconsAlternative: 'Alternative: RPG-Schild-System',
  difficultyIconsMore: 'Weitere Varianten'
}

const englishTexts = {
  title: 'Design Test',
  intro:
    'Demo page for checking the default building blocks. The select on the ' +
    'right of the header switches the demo design: "Default" is the current ' +
    'view (hard borders, no tint), "Modern" the soft music-panel look, ' +
    '"Card" the paper look of the WorldPeaceMap (beige, brown edge, ' +
    'slightly aged).',
  designLabel: 'Design',
  settingsLabel: 'Design settings',
  fontMenuLabel: 'Font',
  fontLabel: 'Font family',
  listMenuLabel: 'List design',
  listDesignLabel: 'Variant',
  listLabel: 'Example list',
  listIntro:
    'The same SortableList used in the tools (vue-draggable-plus). The lock ' +
    'button unlocks the order for dragging. The design choice is stored ' +
    'locally on this device.',
  listHeader: 'Demo items',
  formLabel: 'Forms & elements',
  formIntro:
    'Input, radios, toggles, checkboxes, slider, badges/chips, accordion and ' +
    'the date navigation in one block – for checking the states.',
  inputLabel: 'Text field',
  inputHint: 'Hint below the field',
  inputError: 'This field still needs a value.',
  errorToggle: 'Error state',
  notificationToggle: 'Notifications',
  radioA: 'Variant A',
  radioB: 'Variant B',
  radioC: 'Variant C',
  checkboxA: 'Enabled',
  checkboxB: 'Disabled',
  sliderLabel: 'Intensity',
  badgePrimary: 'Primary',
  badgeOutline: 'Outline',
  badgePositive: 'Done',
  chipLabel: 'Tag',
  chipFilter: 'Filter',
  accordionOne: 'Accordion item',
  accordionOneCaption: 'Short description',
  accordionOneText:
    'Content of an expanded item. The header stays quiet, the content gets ' +
    'air and the same typography as the other blocks.',
  accordionTwo: 'Item with controls',
  accordionTwoCaption: 'Checkbox + toggle',
  dialogLabel: 'Dialogs',
  dialogIntro:
    'Two demo buttons: one opens the general confirm dialog, the other the ' +
    'delete confirmation with "Do not ask again".',
  confirmButton: 'Open confirm',
  confirmTitle: 'Confirmation',
  confirmMessage:
    'This is a demo object. Confirming only shows a notification here.',
  confirmOk: 'Confirm',
  deleteButton: 'Open delete',
  deleteTitle: 'Delete demo object',
  deleteMessage: 'Do you really want to delete this demo object?',
  difficultyIconsLabel: 'Quest difficulty icons',
  difficultyIconsIntro:
    'MDI icon candidates for difficulty levels – one recommendation and one ' +
    'RPG shield system.',
  difficultyIconsCurated1: 'Curated 1 – circle & crown',
  difficultyIconsCurated2: 'Curated 2 – fire & crown',
  difficultyIconsCurated3: 'Curated 3 – fire & skull scan',
  difficultyIconsStandard: 'Recommendation',
  difficultyIconsAlternative: 'Alternative: RPG shield system',
  difficultyIconsMore: 'More variants'
}

const texts = computed(() => (isGerman.value ? germanTexts : englishTexts))

function curatedDifficultyItems(trivialIcon, legendaryIcon) {
  return [
    {icon: trivialIcon, label: isGerman.value ? 'Trivial' : 'Trivial'},
    {icon: 'mdi-shield-outline', label: isGerman.value ? 'Leicht' : 'Easy'},
    {icon: 'mdi-shield-half-full', label: isGerman.value ? 'Mittel' : 'Normal'},
    {icon: 'mdi-shield', label: isGerman.value ? 'Schwer' : 'Hard'},
    {icon: 'mdi-sword', label: isGerman.value ? 'Experte' : 'Expert'},
    {icon: 'mdi-sword-cross', label: isGerman.value ? 'Meister' : 'Master'},
    {icon: legendaryIcon, label: isGerman.value ? 'Legendär' : 'Legendary'}
  ]
}

const difficultyIconGroups = computed(() => [
  {
    title: texts.value.difficultyIconsCurated1,
    items: curatedDifficultyItems('mdi-circle-outline', 'mdi-crown')
  },
  {
    title: texts.value.difficultyIconsCurated2,
    items: curatedDifficultyItems('mdi-fire', 'mdi-crown')
  },
  {
    title: texts.value.difficultyIconsCurated3,
    items: curatedDifficultyItems('mdi-fire', 'mdi-skull-scan-outline')
  },
  {
    title: texts.value.difficultyIconsStandard,
    items: [
      {icon: 'mdi-circle-outline', label: isGerman.value ? 'Trivial' : 'Trivial'},
      {icon: 'mdi-star-outline', label: isGerman.value ? 'Leicht' : 'Easy'},
      {icon: 'mdi-signal-cellular-2', label: isGerman.value ? 'Mittel' : 'Normal'},
      {icon: 'mdi-fire', label: isGerman.value ? 'Schwer' : 'Hard'},
      {icon: 'mdi-sword-cross', label: isGerman.value ? 'Experte' : 'Expert'},
      {icon: 'mdi-crown', label: isGerman.value ? 'Meister' : 'Master'},
      {icon: 'mdi-skull', label: isGerman.value ? 'Legendär' : 'Legendary'}
    ]
  },
  {
    title: texts.value.difficultyIconsAlternative,
    items: [
      {icon: 'mdi-shield-outline', label: isGerman.value ? 'Leicht' : 'Easy'},
      {icon: 'mdi-shield-half-full', label: isGerman.value ? 'Mittel' : 'Normal'},
      {icon: 'mdi-shield', label: isGerman.value ? 'Schwer' : 'Hard'},
      {icon: 'mdi-sword', label: isGerman.value ? 'Experte' : 'Expert'},
      {icon: 'mdi-sword-cross', label: isGerman.value ? 'Meister' : 'Master'},
      {icon: 'mdi-shield-crown', label: isGerman.value ? 'Legendär' : 'Legendary'}
    ]
  },
  {
    title: texts.value.difficultyIconsMore,
    items: [
      {
        icon: 'mdi-skull-crossbones',
        label: isGerman.value ? 'Legendär – Totenkopf' : 'Legendary – skull'
      },
      {
        icon: 'mdi-shield-crown-outline',
        label: isGerman.value ? 'Legendär – Krone Outline' : 'Legendary – crown outline'
      },
      {
        icon: 'mdi-shield-sword',
        label: isGerman.value ? 'Meister – Schwert-Schild' : 'Master – sword shield'
      },
      {
        icon: 'mdi-shield-sword-outline',
        label: isGerman.value ? 'Meister – Schwert-Schild Outline' : 'Master – sword shield outline'
      },
      {
        icon: 'mdi-skull',
        label: isGerman.value ? 'Legendär – Schädel' : 'Legendary – skull'
      },
      {
        icon: 'mdi-skull-outline',
        label: isGerman.value ? 'Legendär – Schädel Outline' : 'Legendary – skull outline'
      },
      {
        icon: 'mdi-skull-scan',
        label: isGerman.value ? 'Legendär – Schädel Scan' : 'Legendary – skull scan'
      },
      {
        icon: 'mdi-skull-scan-outline',
        label: isGerman.value ? 'Legendär – Schädel Scan Outline' : 'Legendary – skull scan outline'
      }
    ]
  }
])

const designModeOptions = computed(() => [
  {label: 'Default', value: 'default'},
  {label: 'Modern', value: 'modern'},
  {label: isGerman.value ? 'Karte' : 'Card', value: 'card'}
])

// endregion

// region LIFECYCLE HOOKS

onMounted(async () => {
  // Config wird zentral geladen (`ready` verhindert einen zweiten Ladevorgang);
  // danach steht der gespeicherte Design-Modus bereit.
  await storeConfig.ready
})

// endregion

// region FUNCTIONS

function handleConfirm() {
  confirmOpen.value = false
  showNotification('positive', 'Demo bestätigt — nichts wurde gespeichert.', 2500)
}

function handleDelete(dontAsk = false) {
  showNotification(
    'positive',
    dontAsk
      ? 'Demo gelöscht — „Nicht mehr fragen" gesetzt.'
      : 'Demo gelöscht — nichts wurde gespeichert.',
    2500
  )
}

// endregion
</script>

<style scoped>
.design-test__design {
  min-width: 140px;
}

.design-test__settings {
  margin-left: 4px;
}

.design-test__menu {
  min-width: 230px;
  padding: 4px 0 8px;
}

.design-test__menu-select {
  padding: 4px 12px 8px;
}

.design-test__menu-select .design-test__design {
  width: 100%;
  min-width: 0;
}

.design-test__menu-title {
  padding: 8px 16px 4px;

  text-transform: uppercase;
  letter-spacing: 0.6px;
  opacity: 0.65;
}

/*
 * Papier-Select (nur Modus „Karte"): heller Papp-Hintergrund, braune Kante,
 * braune Schrift. Das Dropdown liegt teleportiert in `body` und wird über
 * `popup-content-class` + `:global()` gestylt.
 */
.design-test__design--paper {
  color: #3d2a16;
}

.design-test__design--paper :deep(.q-field__control) {
  background: rgba(250, 232, 190, 0.65);
  border-radius: 2px;

  box-shadow: inset 0 1px 2px rgba(90, 55, 20, 0.12);
}

/*
 * Dünne 1-px-Kante (Quasars ::before). Der 2-px-Fokusrahmen (::after)
 * bleibt transparent, damit die Kante in jedem Zustand dünn ist; Fokus
 * wird nur über die kräftigere Farbe gezeigt. `!important`, weil Quasars
 * Hover-/Fokus-Regeln spezifischer sind.
 */
.design-test__design--paper :deep(.q-field__control::before) {
  border-color: rgba(118, 85, 45, 0.55) !important;
}

.design-test__design--paper.q-field--focused :deep(.q-field__control::before) {
  border-color: #76552d !important;
}

.design-test__design--paper :deep(.q-field__control::after) {
  border-color: transparent !important;
}

/*
 * Modern: ganz sanfte Primary-Kanten wie der Listenrahmen (18 %), Fokus
 * nur leicht kräftiger. `!important`, weil Quasars Hover-/Fokus-Regeln
 * spezifischer sind.
 */
.design-test__design--modern :deep(.q-field__control::before) {
  border-color: color-mix(in srgb, var(--q-primary) 18%, transparent) !important;
}

.design-test__design--modern :deep(.q-field__control::after) {
  border-color: color-mix(in srgb, var(--q-primary) 30%, transparent) !important;
}

.design-test__design--paper :deep(.q-field__label) {
  color: rgba(61, 42, 22, 0.75);
}

:global(.q-menu.design-test__paper-menu) {
  color: #3d2a16;

  background:
    radial-gradient(
      ellipse at 20% 15%,
      rgba(255, 255, 255, 0.25),
      transparent 45%
    ),
    radial-gradient(
      ellipse at center,
      #f4dfaa 0%,
      #e8c987 70%,
      #d5b36c 100%
    );

  border: 1px solid #76552d;
  border-radius: 2px;

  box-shadow:
    2px 3px 8px rgba(40, 25, 10, 0.4),
    inset 0 0 10px rgba(90, 55, 20, 0.18);

  font-family: Georgia, 'Times New Roman', serif;
}

:global(.design-test__paper-menu .q-item) {
  color: #3d2a16;
}

:global(.design-test__paper-menu .q-item--active) {
  color: #3d2a16;
  background: rgba(118, 85, 45, 0.14);
}

:global(.design-test__paper-menu .q-item--active .q-icon) {
  color: #76552d;
}

:global(.design-test__paper-menu .q-item:hover),
:global(.design-test__paper-menu .q-manual-focusable--focused) {
  background: rgba(118, 85, 45, 0.08);
}

:global(.design-test__paper-menu .q-separator) {
  background: rgba(90, 55, 20, 0.35);
}

/*
 * Titel im Pappe-Menü wie ein kleiner Buchkopf: Serif, Braun, Sperrung
 * und eine gestrichelte Unterlinie statt der App-Caption.
 */
:global(.q-menu.design-test__paper-menu .design-test__menu-title) {
  padding: 12px 16px 6px;
  margin-bottom: 4px;

  color: #76552d;

  font-family: Georgia, 'Times New Roman', serif;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 1.2px;
  text-transform: uppercase;
  opacity: 1;

  border-bottom: 1px dashed rgba(90, 55, 20, 0.35);
}

.design-test__block {
  padding: 0 16px 8px;
}

.design-test__form {
  display: flex;
  flex-direction: column;
  gap: 12px;

  padding: 0 16px 12px;
}

.design-test__form .design-test__field {
  max-width: 420px;
}

.design-test__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 20px;
}

.design-test__slider {
  display: flex;
  flex-direction: column;
  gap: 4px;

  max-width: 420px;
}

.design-test__slider-head {
  display: flex;
  justify-content: space-between;

  font-size: 0.8rem;
  opacity: 0.7;
}

.design-test__num {
  font-variant-numeric: tabular-nums;
}

.design-test__chips {
  gap: 8px;
}

.design-test__accordions {
  max-width: 520px;
}

.design-test__accordion-body {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;

  padding: 0 16px 12px;
}

.design-test__date-nav {
  position: relative;

  height: 48px;
}

/*
 * Dialoge im Modern-Design: Text eine Spur weicher, Antialiasing an.
 * Die Dialoge liegen teleportiert in `body`, deshalb `:global()`.
 */
:global(.design-test__dialog-modern .dialog-shell),
:global(.design-test__dialog-modern .confirm-delete-dialog) {
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

:global(.design-test__dialog-modern .q-card-section) {
  color: color-mix(in srgb, currentColor 88%, transparent);
}

:global(body.body--dark .design-test__dialog-modern .q-card-section) {
  text-shadow: 0 1px 1px rgba(0, 0, 0, 0.22);
}

/*
 * Listen-Design A (nur Modern): Standard-Aufbau mit Rahmen und Zeilen-
 * Trennern, aber statt Grau in zartem Primary (18 %) – sanfter und
 * dezenter als der Komponenten-Default.
 */
.design-test--list-a :deep(.sortable-list__items) {
  /* Etwas Luft zum 6-px-Balken, damit er nicht auf der Zeile klebt. */
  padding-right: 6px;

  border-color: color-mix(in srgb, var(--q-primary) 18%, transparent);
}

/*
 * Zeilen-Trenner in A: statt durchgehender Linie ein 1-px-Verlauf, der
 * nach rechts hin ausläuft.
 */
.design-test--list-a
  :deep(.sortable-list__items--separated .sortable-list__row
  + .sortable-list__row) {
  border-top-color: transparent;

  background-image: linear-gradient(
    to right,
    color-mix(in srgb, var(--q-primary) 18%, transparent),
    transparent
  );
  background-repeat: no-repeat;
  background-position: top left;
  background-size: 100% 1px;
}

.design-test--list-a :deep(.sortable-list__item) {
  border-radius: 8px;

  transition: background-color 0.15s ease;
}

.design-test--list-a :deep(.sortable-list__item:hover) {
  background-color: color-mix(in srgb, var(--q-primary) 7%, transparent);
}

/*
 * Listen-Designs B–E (nur Modern): rahmenlos, ohne Zeilen-Trenner, mit
 * kleinem Abstand. Derselbe Licht-Gradient, nur aus vier Richtungen –
 * die Richtung steckt in `--design-test-light`.
 */
.design-test--list-b {
  --design-test-light: 180deg; /* Licht von oben */
}

.design-test--list-c {
  --design-test-light: to left; /* Licht von rechts */
}

.design-test--list-d {
  --design-test-light: to top; /* Licht von unten */
}

.design-test--list-e {
  --design-test-light: to right; /* Licht von links */
}

.design-test--list-b :deep(.sortable-list__items),
.design-test--list-c :deep(.sortable-list__items),
.design-test--list-d :deep(.sortable-list__items),
.design-test--list-e :deep(.sortable-list__items) {
  gap: 6px;
  padding: 0;

  border: 0;
  box-shadow: none;
}

.design-test--list-b :deep(.sortable-list__items--separated),
.design-test--list-c :deep(.sortable-list__items--separated),
.design-test--list-d :deep(.sortable-list__items--separated),
.design-test--list-e :deep(.sortable-list__items--separated) {
  gap: 6px;
}

.design-test--list-b
  :deep(.sortable-list__items--separated .sortable-list__row
  + .sortable-list__row),
.design-test--list-c
  :deep(.sortable-list__items--separated .sortable-list__row
  + .sortable-list__row),
.design-test--list-d
  :deep(.sortable-list__items--separated .sortable-list__row
  + .sortable-list__row),
.design-test--list-e
  :deep(.sortable-list__items--separated .sortable-list__row
  + .sortable-list__row) {
  border-top: 0;
}

.design-test--list-b :deep(.sortable-list__item),
.design-test--list-c :deep(.sortable-list__item),
.design-test--list-d :deep(.sortable-list__item),
.design-test--list-e :deep(.sortable-list__item) {
  border-radius: 10px;

  background-image: linear-gradient(
    var(--design-test-light, 180deg),
    color-mix(in srgb, currentColor 8%, transparent),
    transparent 65%
  );

  transition: background-color 0.15s ease;
}

.design-test--list-b :deep(.sortable-list__item:hover),
.design-test--list-c :deep(.sortable-list__item:hover),
.design-test--list-d :deep(.sortable-list__item:hover),
.design-test--list-e :deep(.sortable-list__item:hover) {
  background-color: color-mix(in srgb, var(--q-primary) 7%, transparent);
}

/* Drag-Zustände (Vue Draggable / SortableJS). */
.design-test--list-b :deep(.sortable-list__row.sortable-chosen),
.design-test--list-c :deep(.sortable-list__row.sortable-chosen),
.design-test--list-d :deep(.sortable-list__row.sortable-chosen),
.design-test--list-e :deep(.sortable-list__row.sortable-chosen) {
  border-radius: 10px;

  background-color: color-mix(in srgb, var(--q-primary) 8%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--q-primary) 25%, transparent);
}

.design-test--list-b :deep(.sortable-list__row.sortable-ghost),
.design-test--list-c :deep(.sortable-list__row.sortable-ghost),
.design-test--list-d :deep(.sortable-list__row.sortable-ghost),
.design-test--list-e :deep(.sortable-list__row.sortable-ghost) {
  border-radius: 10px;

  opacity: 0.45;
  outline: 1px dashed color-mix(in srgb, var(--q-primary) 30%, transparent);
  outline-offset: -1px;
}

.design-test--list-b :deep(.sortable-list__row.sortable-drag),
.design-test--list-c :deep(.sortable-list__row.sortable-drag),
.design-test--list-d :deep(.sortable-list__row.sortable-drag),
.design-test--list-e :deep(.sortable-list__row.sortable-drag) {
  border-radius: 10px;

  background-color: color-mix(in srgb, var(--q-primary) 10%, transparent);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.18);

  transform: scale(1.005);
}

@media (prefers-reduced-motion: reduce) {
  .design-test--list-b :deep(.sortable-list__row.sortable-drag),
  .design-test--list-c :deep(.sortable-list__row.sortable-drag),
  .design-test--list-d :deep(.sortable-list__row.sortable-drag),
  .design-test--list-e :deep(.sortable-list__row.sortable-drag) {
    transform: none;
  }
}

.design-test__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 0 16px 20px;
}

.design-test__icon-group {
  padding: 0 16px 16px;
}

.design-test__icon-group-title {
  margin-bottom: 6px;

  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;

  opacity: 0.65;
}

.design-test__icon-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 10px;
}

.design-test__icon-item {
  display: inline-flex;
  align-items: center;
  gap: 7px;

  padding: 5px 9px;

  border: 1px solid color-mix(in srgb, currentColor 16%, transparent);
  border-radius: 6px;

  line-height: 1.2;
}

.design-test__icon-item :deep(.q-icon) {
  color: var(--q-primary);
}
</style>
