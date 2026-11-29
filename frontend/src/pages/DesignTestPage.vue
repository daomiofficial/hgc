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

      <!-- SYMBOL-BUTTON: A = echte Komponente, B = freie Kopie (umdesignbar) -->
      <wrapper-inline-header label="Icon-Button"/>

      <wrapper-text-block class="text-body2">
        A ist die echte Komponente (`GlowIconButton.vue`, in der Storyline
        im Einsatz). B ist eine eigenständige Kopie ohne Referenz – hier
        können Effekte (Zoom, Glow, Blur, Zeiten) frei weiterentwickelt
        werden, ohne die Storyline zu verändern.
      </wrapper-text-block>

      <div class="design-test__actions">
        <div class="design-test__button-sample">
          <span class="design-test__button-sample-label">
            A · Original (aktuell)
          </span>
          <glow-icon-button
            icon="mdi-notebook-outline"
            label="Journal öffnen"
            to="/journal"
          >
            <q-tooltip>Journal</q-tooltip>
          </glow-icon-button>
        </div>

        <div class="design-test__button-sample">
          <span class="design-test__button-sample-label">
            B · Kopie (frei umdesignbar)
          </span>
          <q-btn
            class="toolbar-btn design-test__journal-copy"
            flat
            round
            dense
            color="primary"
            icon="mdi-notebook-outline"
            aria-label="Journal öffnen (Design-Kopie)"
            to="/journal"
          >
            <q-tooltip>Journal (Design-Kopie)</q-tooltip>
          </q-btn>
        </div>

        <div class="design-test__button-sample">
          <span class="design-test__button-sample-label">
            C · Kopie (frei umdesignbar)
          </span>
          <q-btn
            class="toolbar-btn design-test__journal-copy-c"
            flat
            round
            dense
            color="primary"
            icon="mdi-notebook-outline"
            aria-label="Journal öffnen (Design-Kopie C)"
            to="/journal"
          >
            <q-tooltip>Journal (Design-Kopie C)</q-tooltip>
          </q-btn>
        </div>

        <div class="design-test__button-sample">
          <span class="design-test__button-sample-label">
            D · Kopie (breiter, heller Glow)
          </span>
          <q-btn
            class="toolbar-btn design-test__journal-copy-d"
            flat
            round
            dense
            color="primary"
            icon="mdi-notebook-outline"
            aria-label="Journal öffnen (Design-Kopie D)"
            to="/journal"
          >
            <q-tooltip>Journal (Design-Kopie D)</q-tooltip>
          </q-btn>
        </div>

        <div class="design-test__button-sample">
          <span class="design-test__button-sample-label">
            E · Kopie (Inset-Glow innen)
          </span>
          <q-btn
            class="toolbar-btn design-test__journal-copy-e"
            flat
            round
            dense
            color="primary"
            icon="mdi-notebook-outline"
            aria-label="Journal öffnen (Design-Kopie E)"
            to="/journal"
          >
            <q-tooltip>Journal (Design-Kopie E)</q-tooltip>
          </q-btn>
        </div>

        <div class="design-test__button-sample">
          <span class="design-test__button-sample-label">
            F · Kopie (Glow innen + außen)
          </span>
          <q-btn
            class="toolbar-btn design-test__journal-copy-f"
            flat
            round
            dense
            color="primary"
            icon="mdi-notebook-outline"
            aria-label="Journal öffnen (Design-Kopie F)"
            to="/journal"
          >
            <q-tooltip>Journal (Design-Kopie F)</q-tooltip>
          </q-btn>
        </div>

        <div class="design-test__button-sample">
          <span class="design-test__button-sample-label">
            G · Kopie (Glow-Loop 2 s + 2 s)
          </span>
          <q-btn
            class="design-test__journal-copy-g"
            flat
            round
            dense
            color="primary"
            icon="mdi-notebook-outline"
            aria-label="Journal öffnen (Design-Kopie G)"
            to="/journal"
          >
            <q-tooltip>Journal (Design-Kopie G)</q-tooltip>
          </q-btn>
        </div>

        <div class="design-test__button-sample">
          <span class="design-test__button-sample-label">
            H · Kopie (Glow innen + außen im Loop)
          </span>
          <q-btn
            class="design-test__journal-copy-h"
            flat
            round
            dense
            color="primary"
            icon="mdi-notebook-outline"
            aria-label="Journal öffnen (Design-Kopie H)"
            to="/journal"
          >
            <q-tooltip>Journal (Design-Kopie H)</q-tooltip>
          </q-btn>
        </div>

        <div class="design-test__button-sample">
          <span class="design-test__button-sample-label">
            I · Kopie (atmender Button 1,15 ⇄ 2,3)
          </span>
          <q-btn
            class="design-test__journal-copy-i"
            flat
            round
            dense
            color="primary"
            icon="mdi-notebook-outline"
            aria-label="Journal öffnen (Design-Kopie I)"
            to="/journal"
          >
            <q-tooltip>Journal (Design-Kopie I)</q-tooltip>
          </q-btn>
        </div>

        <div class="design-test__button-sample">
          <span class="design-test__button-sample-label">
            J · Kopie (atmender Button 1,15 ⇄ 1,65)
          </span>
          <q-btn
            class="design-test__journal-copy-j"
            flat
            round
            dense
            color="primary"
            icon="mdi-notebook-outline"
            aria-label="Journal öffnen (Design-Kopie J)"
            to="/journal"
          >
            <span
              class="design-test__journal-star"
              aria-hidden="true"
            >✦</span>
            <q-tooltip>Journal (Design-Kopie J)</q-tooltip>
          </q-btn>
        </div>

        <div class="design-test__button-sample">
          <span class="design-test__button-sample-label">
            K · Kopie (Inset-Glow kreist auf 10-px-Kreis, 7 s)
          </span>
          <q-btn
            class="design-test__journal-copy-k"
            flat
            round
            dense
            color="primary"
            icon="mdi-notebook-outline"
            aria-label="Journal öffnen (Design-Kopie K)"
            to="/journal"
          >
            <q-tooltip>Journal (Design-Kopie K)</q-tooltip>
          </q-btn>
        </div>

        <div class="design-test__button-sample">
          <span class="design-test__button-sample-label">
            L · Kopie (Kreis 5 px, 7 s)
          </span>
          <q-btn
            class="design-test__journal-copy-l"
            flat
            round
            dense
            color="primary"
            icon="mdi-notebook-outline"
            aria-label="Journal öffnen (Design-Kopie L)"
            to="/journal"
          >
            <q-tooltip>Journal (Design-Kopie L)</q-tooltip>
          </q-btn>
        </div>

        <div class="design-test__button-sample">
          <span class="design-test__button-sample-label">
            M · Kopie (Radius 3 px, 7 s)
          </span>
          <q-btn
            class="design-test__journal-copy-m"
            flat
            round
            dense
            color="primary"
            icon="mdi-notebook-outline"
            aria-label="Journal öffnen (Design-Kopie M)"
            to="/journal"
          >
            <q-tooltip>Journal (Design-Kopie M)</q-tooltip>
          </q-btn>
        </div>

        <div class="design-test__button-sample">
          <span class="design-test__button-sample-label">
            N · Kopie (innen + außen drehen, 7 s)
          </span>
          <q-btn
            class="design-test__journal-copy-n"
            flat
            round
            dense
            color="primary"
            icon="mdi-notebook-outline"
            aria-label="Journal öffnen (Design-Kopie N)"
            to="/journal"
          >
            <q-tooltip>Journal (Design-Kopie N)</q-tooltip>
          </q-btn>
        </div>
      </div>

      <!-- BELOHNUNGEN (zentrale Layer, deklarativ über RewardAnimation) -->
      <wrapper-inline-header label="Belohnungen"/>

      <wrapper-text-block class="text-body2">
        XP-, Mastery- und Level-Animation aus derselben Layer wie überall im
        Code – hier über die Komponente mit Default-Position Bildschirmmitte.
      </wrapper-text-block>

      <div class="design-test__actions">
        <q-btn
          class="toolbar-btn"
          flat
          no-caps
          color="primary"
          icon="mdi-star-four-points"
          label="+25 XP"
          @click="playRewardDemo('xp')"
        />

        <q-btn
          class="toolbar-btn"
          flat
          no-caps
          color="primary"
          icon="mdi-dumbbell"
          label="+8 Mastery"
          @click="playRewardDemo('mastery')"
        />

        <q-btn
          class="toolbar-btn"
          flat
          no-caps
          color="primary"
          icon="mdi-arrow-up-bold-circle-outline"
          label="Level 4 → 6"
          @click="playRewardDemo('level')"
        />
      </div>

      <reward-animation
        v-if="rewardKey"
        :key="rewardKey"
        :type="rewardType"
        :amount="rewardAmount"
        :level-from="rewardLevelFrom"
        :level-to="rewardLevelTo"
      />
    </wrapper-card>

    <wrapper-card class="q-mt-md">
      <wrapper-header title="Storyline-History (kinds)"/>

      <storyline-history-design-preview/>

      <div class="design-test__anim-actions">
        <q-btn
          class="toolbar-btn design-test__anim-btn"
          unelevated
          no-caps
          icon="mdi-star-four-points"
          :style="{backgroundColor: rewardColors.xp}"
          :label="isGerman ? 'XP-Animation testen' : 'Test XP animation'"
          @click="playHistoryReward('xp')"
        />

        <q-btn
          class="toolbar-btn design-test__anim-btn"
          unelevated
          no-caps
          icon="mdi-dumbbell"
          :style="{backgroundColor: rewardColors.mastery}"
          :label="isGerman ? 'Mastery-Animation testen' : 'Test mastery animation'"
          @click="playHistoryReward('mastery')"
        />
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
import GlowIconButton from '@/components/general/GlowIconButton.vue'
import ConfirmDeleteDialog from '@/components/general/ConfirmDeleteDialog.vue'
import RewardAnimation from '@/components/rewards/RewardAnimation.vue'
import StorylineHistoryDesignPreview from '@/components/design/StorylineHistoryDesignPreview.vue'
import {rewardStyles} from '@/data/rewardStyles'
import {useFloatingRewards} from '@/composables/useFloatingRewards'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'

// region VARIABLES

const isGerman = computed(() => getGlobalLanguage() === 'de')

// Belohnungs-Demo: dieselbe Layer wie überall, hier deklarativ über die
// `RewardAnimation`-Komponente (Standard-Position = Bildschirmmitte).
const rewardKey = ref(0)
const rewardType = ref('xp')
const rewardAmount = ref(1)
const rewardLevelFrom = ref(null)
const rewardLevelTo = ref(null)

function playRewardDemo(kind) {
  rewardLevelFrom.value = null
  rewardLevelTo.value = null

  if (kind === 'xp') {
    rewardType.value = 'xp'
    rewardAmount.value = 25
  } else if (kind === 'mastery') {
    rewardType.value = 'mastery'
    rewardAmount.value = 8
  } else {
    rewardType.value = 'profile-level'
    rewardLevelFrom.value = 4
    rewardLevelTo.value = 6
  }

  rewardKey.value += 1
}

const storeConfig = useStoreConfig()

// Gleiche Demo wie im Tools-Test: rein visuell, ohne Buchung.
const {spawnSkillReward} = useFloatingRewards()
const skillTreeSettingsStore = useSkillTreeSettingsStore()

// Button-Farbe = exakt die Farbe der Animation (Registry).
const rewardColors = {
  xp: rewardStyles.xp.color,
  mastery: rewardStyles.mastery.color
}

function playHistoryReward(type) {
  const amount = type === 'xp'
    ? Math.floor(Math.random() * 111) + 10 // 10–120 XP (alle Größenstufen)
    : Math.floor(Math.random() * 40) + 1 // 1–40 Mastery

  spawnSkillReward({
    type,
    amount,
    individually: skillTreeSettingsStore.trackingAnimateIndividually === true
  })
}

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
.design-test__anim-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;

  margin-top: 12px;
}

/* Buttons in exakt der Farbe der Animation (Text dunkel für Kontrast). */
.design-test__anim-btn {
  color: #1b1b1b;
}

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

/* Design-Test: A = echte Komponente, B = freie Kopie des Journal-Buttons. */
.design-test__button-sample {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.design-test__button-sample-label {
  font-size: 0.7rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.65;
}

/*
 * Kopie ohne Referenz auf `GlowIconButton` – bewusst eigenständig, damit
 * Zoom/Glow/Blur/Zeiten hier frei weiterentwickelt werden können.
 */
.design-test__journal-copy {
  padding: 0;

  transition:
    background-color 0.3s ease,
    box-shadow 0.3s ease,
    transform 0.3s ease;
}

.design-test__journal-copy:hover {
  background: color-mix(in srgb, var(--q-primary) 16%, transparent);
  box-shadow: 0 0 10px color-mix(
    in srgb,
    var(--q-primary) 45%,
    transparent
  ) !important;
  transform: scale(1.08);
}

/* Dritte Kopie: gleiches Design ohne Glow (kein box-shadow), eigener
 * Klassenname für freies Umdesign. */
.design-test__journal-copy-c {
  padding: 0;

  transition:
    background-color 0.3s ease,
    transform 0.3s ease;
}

.design-test__journal-copy-c:hover {
  background: color-mix(in srgb, var(--q-primary) 16%, transparent);
  transform: scale(1.08);
}

/*
 * Vierte Kopie: B als Basis, aber der Glow ist bewusst „glowy" – ein enger,
 * mit Weiß aufgehellter Kern plus zwei breite Halos in Primary.
 */
.design-test__journal-copy-d {
  padding: 0;

  transition:
    background-color 0.3s ease,
    box-shadow 0.3s ease,
    transform 0.3s ease,
    filter 0.3s ease;
}

.design-test__journal-copy-d:hover {
  background: color-mix(in srgb, var(--q-primary) 22%, transparent);
  box-shadow:
    0 0 10px color-mix(in srgb, var(--q-primary) 50%, white),
    0 0 26px color-mix(in srgb, var(--q-primary) 70%, transparent),
    0 0 52px color-mix(in srgb, var(--q-primary) 45%, transparent) !important;
  /* Bewusst stärker als A–C (1,08) – D wächst sichtbarer. */
  transform: scale(1.15);
  filter: brightness(1.15) saturate(1.1);
}

/*
 * Fünfte Kopie: D als Basis, aber der Glow liegt INNEN (inset) – die Fläche
 * des Buttons leuchtet von den Rändern nach innen, ohne äußeren Halo.
 */
.design-test__journal-copy-e {
  padding: 0;

  transition:
    background-color 0.3s ease,
    box-shadow 0.3s ease,
    transform 0.3s ease,
    filter 0.3s ease;
}

.design-test__journal-copy-e:hover {
  background: color-mix(in srgb, var(--q-primary) 22%, transparent);
  box-shadow:
    inset 0 0 8px color-mix(in srgb, var(--q-primary) 50%, white),
    inset 0 0 18px color-mix(in srgb, var(--q-primary) 40%, transparent),
    inset 0 0 30px color-mix(in srgb, var(--q-primary) 25%, transparent) !important;
  transform: scale(1.15);
  filter: brightness(1.15) saturate(1.1);
}

/*
 * Sechste Kopie: verbindet D (Außen-Glow) und E (Inset-Glow) – der Button
 * leuchtet von innen UND wirft einen breiten hellen Halo nach außen.
 */
.design-test__journal-copy-f {
  padding: 0;

  transition:
    background-color 0.3s ease,
    box-shadow 0.3s ease,
    transform 0.3s ease,
    filter 0.3s ease;
}

.design-test__journal-copy-f:hover {
  background: color-mix(in srgb, var(--q-primary) 22%, transparent);
  box-shadow:
    inset 0 0 8px color-mix(in srgb, var(--q-primary) 50%, white),
    inset 0 0 18px color-mix(in srgb, var(--q-primary) 40%, transparent),
    inset 0 0 30px color-mix(in srgb, var(--q-primary) 25%, transparent),
    0 0 10px color-mix(in srgb, var(--q-primary) 50%, white),
    0 0 26px color-mix(in srgb, var(--q-primary) 70%, transparent),
    0 0 52px color-mix(in srgb, var(--q-primary) 45%, transparent) !important;
  transform: scale(1.15);
  filter: brightness(1.15) saturate(1.1);
}

/*
 * Siebte Kopie: F als Basis, aber der Außen-Glow pulsiert als Endlos-Loop
 * (2 s ausdehnen, 2 s zurückziehen) – nur solange der Mauszeiger hoovert.
 * Bewusst OHNE `toolbar-btn`: dessen `box-shadow: none !important` würde
 * jede Shadow-Animation schlucken; das Rand-Verbot kommt hier direkt.
 */
.design-test__journal-copy-g {
  padding: 0;
  border: 0 !important;

  transition:
    background-color 0.3s ease,
    transform 0.3s ease;
}

.design-test__journal-copy-g:hover {
  background: color-mix(in srgb, var(--q-primary) 22%, transparent);
  transform: scale(1.15);
  animation: design-test-journal-glow-loop 4s ease-in-out infinite;
}

@keyframes design-test-journal-glow-loop {
  0%,
  100% {
    box-shadow:
      inset 0 0 8px color-mix(in srgb, var(--q-primary) 50%, white),
      inset 0 0 18px color-mix(in srgb, var(--q-primary) 40%, transparent),
      inset 0 0 30px color-mix(in srgb, var(--q-primary) 25%, transparent),
      0 0 4px color-mix(in srgb, var(--q-primary) 40%, white),
      0 0 10px color-mix(in srgb, var(--q-primary) 35%, transparent),
      0 0 16px color-mix(in srgb, var(--q-primary) 20%, transparent);
    filter: brightness(1.15) saturate(1.1);
  }

  50% {
    box-shadow:
      inset 0 0 8px color-mix(in srgb, var(--q-primary) 50%, white),
      inset 0 0 18px color-mix(in srgb, var(--q-primary) 40%, transparent),
      inset 0 0 30px color-mix(in srgb, var(--q-primary) 25%, transparent),
      0 0 12px color-mix(in srgb, var(--q-primary) 65%, white),
      0 0 34px color-mix(in srgb, var(--q-primary) 75%, transparent),
      0 0 64px color-mix(in srgb, var(--q-primary) 45%, transparent);
    filter: brightness(1.2) saturate(1.1);
  }
}

/*
 * Achte Kopie: wie G, aber der INNERE Glow (inset) pulsiert synchron mit
 * dem äußeren – beide starten klein, wachsen 2 s, ziehen sich 2 s zurück.
 */
.design-test__journal-copy-h {
  padding: 0;
  border: 0 !important;

  transition:
    background-color 0.3s ease,
    transform 0.3s ease;
}

.design-test__journal-copy-h:hover {
  background: color-mix(in srgb, var(--q-primary) 22%, transparent);
  transform: scale(1.15);
  animation: design-test-journal-glow-loop-both 4s ease-in-out infinite;
}

@keyframes design-test-journal-glow-loop-both {
  0%,
  100% {
    box-shadow:
      inset 0 0 3px color-mix(in srgb, var(--q-primary) 40%, white),
      inset 0 0 6px color-mix(in srgb, var(--q-primary) 30%, transparent),
      inset 0 0 10px color-mix(in srgb, var(--q-primary) 18%, transparent),
      0 0 4px color-mix(in srgb, var(--q-primary) 40%, white),
      0 0 10px color-mix(in srgb, var(--q-primary) 35%, transparent),
      0 0 16px color-mix(in srgb, var(--q-primary) 20%, transparent);
    filter: brightness(1.15) saturate(1.1);
  }

  50% {
    box-shadow:
      inset 0 0 8px color-mix(in srgb, var(--q-primary) 55%, white),
      inset 0 0 18px color-mix(in srgb, var(--q-primary) 45%, transparent),
      inset 0 0 30px color-mix(in srgb, var(--q-primary) 30%, transparent),
      0 0 12px color-mix(in srgb, var(--q-primary) 65%, white),
      0 0 34px color-mix(in srgb, var(--q-primary) 75%, transparent),
      0 0 64px color-mix(in srgb, var(--q-primary) 45%, transparent);
    filter: brightness(1.2) saturate(1.1);
  }
}

/*
 * Neunte Kopie: wie H, zusätzlich atmet der Button selbst – Start bei der
 * aktuellen Hover-Größe (1,15), Expansion auf das Doppelte (2,30) in 2 s,
 * Rückweg in 2 s, Endlos-Loop nur bei Hover.
 */
.design-test__journal-copy-i {
  padding: 0;
  border: 0 !important;

  transition: background-color 0.3s ease;
}

.design-test__journal-copy-i:hover {
  background: color-mix(in srgb, var(--q-primary) 22%, transparent);
  animation: design-test-journal-breath 4s ease-in-out infinite;
}

@keyframes design-test-journal-breath {
  0%,
  100% {
    transform: scale(1.15);
    box-shadow:
      inset 0 0 3px color-mix(in srgb, var(--q-primary) 40%, white),
      inset 0 0 6px color-mix(in srgb, var(--q-primary) 30%, transparent),
      inset 0 0 10px color-mix(in srgb, var(--q-primary) 18%, transparent),
      0 0 4px color-mix(in srgb, var(--q-primary) 40%, white),
      0 0 10px color-mix(in srgb, var(--q-primary) 35%, transparent),
      0 0 16px color-mix(in srgb, var(--q-primary) 20%, transparent);
    filter: brightness(1.15) saturate(1.1);
  }

  50% {
    transform: scale(2.3);
    box-shadow:
      inset 0 0 8px color-mix(in srgb, var(--q-primary) 55%, white),
      inset 0 0 18px color-mix(in srgb, var(--q-primary) 45%, transparent),
      inset 0 0 30px color-mix(in srgb, var(--q-primary) 30%, transparent),
      0 0 12px color-mix(in srgb, var(--q-primary) 65%, white),
      0 0 34px color-mix(in srgb, var(--q-primary) 75%, transparent),
      0 0 64px color-mix(in srgb, var(--q-primary) 45%, transparent);
    filter: brightness(1.2) saturate(1.1);
  }
}

/*
 * Zehnte Kopie: wie I, aber der Atem ist moderat – Start 1,15, Max 1,65
 * (nur +0,5 statt Dopplung), gleicher 4-s-Loop, nur bei Hover.
 */
.design-test__journal-copy-j {
  padding: 0;
  border: 0 !important;

  transition: background-color 0.3s ease;
  transform-origin: center center;
  will-change: transform;
}

.design-test__journal-copy-j:hover {
  background: color-mix(in srgb, var(--q-primary) 22%, transparent);
  /* Startgröße sofort – auch falls die Animation (noch) nicht greift. */
  transform: scale(1.15);
  animation: design-test-journal-breath-j 4s ease-in-out infinite;
}

@keyframes design-test-journal-breath-j {
  0%,
  100% {
    transform: scale(1.15);
    box-shadow:
      inset 0 0 3px color-mix(in srgb, var(--q-primary) 40%, white),
      inset 0 0 6px color-mix(in srgb, var(--q-primary) 30%, transparent),
      inset 0 0 10px color-mix(in srgb, var(--q-primary) 18%, transparent),
      0 0 4px color-mix(in srgb, var(--q-primary) 40%, white),
      0 0 10px color-mix(in srgb, var(--q-primary) 35%, transparent),
      0 0 16px color-mix(in srgb, var(--q-primary) 20%, transparent);
    filter: brightness(1.15) saturate(1.1);
  }

  50% {
    transform: scale(1.65);
    box-shadow:
      inset 0 0 8px color-mix(in srgb, var(--q-primary) 55%, white),
      inset 0 0 18px color-mix(in srgb, var(--q-primary) 45%, transparent),
      inset 0 0 30px color-mix(in srgb, var(--q-primary) 30%, transparent),
      0 0 12px color-mix(in srgb, var(--q-primary) 65%, white),
      0 0 34px color-mix(in srgb, var(--q-primary) 75%, transparent),
      0 0 64px color-mix(in srgb, var(--q-primary) 45%, transparent);
    filter: brightness(1.2) saturate(1.1);
  }
}

/* Kleines Sternchen im J-Button (skaliert beim Atmen mit). */
.design-test__journal-star {
  position: absolute;
  top: 2px;
  right: 2px;

  font-size: 9px;
  line-height: 1;

  color: var(--q-primary);

  pointer-events: none;
}

/*
 * Elfte Kopie: H als Basis, aber der INNERE Glow kreist auf einem echten
 * 10-px-Kreis (Radius 5 px) um die Button-Mitte – Draufsicht: der
 * Shadow-Punkt dreht um die Mittelpunktachse, eine Umdrehung pro 7 s.
 * 12 Stützpunkte halten die Bahn rund; bewusst borderless (kein Rand,
 * kein 1-px-Ring), nur enge Blur-Radien und der atmende Außen-Glow.
 */
.design-test__journal-copy-k {
  padding: 0;
  border: 0 !important;

  transition: background-color 0.3s ease;
}

.design-test__journal-copy-k:hover {
  background: color-mix(in srgb, var(--q-primary) 22%, transparent);
  animation: design-test-journal-orbit 7s linear infinite;
}

@keyframes design-test-journal-orbit {
  0% {
    box-shadow:
      inset 5px 0 2px color-mix(in srgb, var(--q-primary) 60%, white),
      0 0 4px color-mix(in srgb, var(--q-primary) 55%, white),
      0 0 8px color-mix(in srgb, var(--q-primary) 32%, transparent);
  }

  8.333% {
    box-shadow:
      inset 4.33px 2.5px 2.3px color-mix(in srgb, var(--q-primary) 61%, white),
      0 0 5px color-mix(in srgb, var(--q-primary) 57%, white),
      0 0 9px color-mix(in srgb, var(--q-primary) 34%, transparent);
  }

  16.667% {
    box-shadow:
      inset 2.5px 4.33px 2.6px color-mix(in srgb, var(--q-primary) 62%, white),
      0 0 6px color-mix(in srgb, var(--q-primary) 59%, white),
      0 0 11px color-mix(in srgb, var(--q-primary) 36%, transparent);
  }

  25% {
    box-shadow:
      inset 0 5px 3px color-mix(in srgb, var(--q-primary) 64%, white),
      0 0 7px color-mix(in srgb, var(--q-primary) 62%, white),
      0 0 13px color-mix(in srgb, var(--q-primary) 39%, transparent);
  }

  33.333% {
    box-shadow:
      inset -2.5px 4.33px 3.4px color-mix(in srgb, var(--q-primary) 66%, white),
      0 0 8px color-mix(in srgb, var(--q-primary) 65%, white),
      0 0 15px color-mix(in srgb, var(--q-primary) 42%, transparent);
  }

  41.667% {
    box-shadow:
      inset -4.33px 2.5px 3.7px color-mix(in srgb, var(--q-primary) 68%, white),
      0 0 9px color-mix(in srgb, var(--q-primary) 67%, white),
      0 0 17px color-mix(in srgb, var(--q-primary) 45%, transparent);
  }

  50% {
    box-shadow:
      inset -5px 0 4px color-mix(in srgb, var(--q-primary) 70%, white),
      0 0 10px color-mix(in srgb, var(--q-primary) 70%, white),
      0 0 20px color-mix(in srgb, var(--q-primary) 48%, transparent);
  }

  58.333% {
    box-shadow:
      inset -4.33px -2.5px 3.7px color-mix(in srgb, var(--q-primary) 68%, white),
      0 0 9px color-mix(in srgb, var(--q-primary) 67%, white),
      0 0 17px color-mix(in srgb, var(--q-primary) 45%, transparent);
  }

  66.667% {
    box-shadow:
      inset -2.5px -4.33px 3.4px color-mix(in srgb, var(--q-primary) 66%, white),
      0 0 8px color-mix(in srgb, var(--q-primary) 65%, white),
      0 0 15px color-mix(in srgb, var(--q-primary) 42%, transparent);
  }

  75% {
    box-shadow:
      inset 0 -5px 3px color-mix(in srgb, var(--q-primary) 64%, white),
      0 0 7px color-mix(in srgb, var(--q-primary) 62%, white),
      0 0 13px color-mix(in srgb, var(--q-primary) 39%, transparent);
  }

  83.333% {
    box-shadow:
      inset 2.5px -4.33px 2.6px color-mix(in srgb, var(--q-primary) 62%, white),
      0 0 6px color-mix(in srgb, var(--q-primary) 59%, white),
      0 0 11px color-mix(in srgb, var(--q-primary) 36%, transparent);
  }

  91.667% {
    box-shadow:
      inset 4.33px -2.5px 2.3px color-mix(in srgb, var(--q-primary) 61%, white),
      0 0 5px color-mix(in srgb, var(--q-primary) 57%, white),
      0 0 9px color-mix(in srgb, var(--q-primary) 34%, transparent);
  }

  100% {
    box-shadow:
      inset 5px 0 2px color-mix(in srgb, var(--q-primary) 60%, white),
      0 0 4px color-mix(in srgb, var(--q-primary) 55%, white),
      0 0 8px color-mix(in srgb, var(--q-primary) 32%, transparent);
  }
}

/*
 * Zwölfte Kopie: K mit kleinerem Drehkreis – Durchmesser 5 px (Radius 2,5),
 * sonst identisch (borderless, 7 s pro Umdrehung, 12 Stützpunkte).
 */
.design-test__journal-copy-l {
  padding: 0;
  border: 0 !important;

  transition: background-color 0.3s ease;
}

.design-test__journal-copy-l:hover {
  background: color-mix(in srgb, var(--q-primary) 22%, transparent);
  animation: design-test-journal-orbit-l 7s linear infinite;
}

@keyframes design-test-journal-orbit-l {
  0% {
    box-shadow:
      inset 2.5px 0 2px color-mix(in srgb, var(--q-primary) 60%, white),
      0 0 4px color-mix(in srgb, var(--q-primary) 55%, white),
      0 0 8px color-mix(in srgb, var(--q-primary) 32%, transparent);
  }

  8.333% {
    box-shadow:
      inset 2.17px 1.25px 2.3px color-mix(in srgb, var(--q-primary) 61%, white),
      0 0 5px color-mix(in srgb, var(--q-primary) 57%, white),
      0 0 9px color-mix(in srgb, var(--q-primary) 34%, transparent);
  }

  16.667% {
    box-shadow:
      inset 1.25px 2.17px 2.6px color-mix(in srgb, var(--q-primary) 62%, white),
      0 0 6px color-mix(in srgb, var(--q-primary) 59%, white),
      0 0 11px color-mix(in srgb, var(--q-primary) 36%, transparent);
  }

  25% {
    box-shadow:
      inset 0 2.5px 3px color-mix(in srgb, var(--q-primary) 64%, white),
      0 0 7px color-mix(in srgb, var(--q-primary) 62%, white),
      0 0 13px color-mix(in srgb, var(--q-primary) 39%, transparent);
  }

  33.333% {
    box-shadow:
      inset -1.25px 2.17px 3.4px color-mix(in srgb, var(--q-primary) 66%, white),
      0 0 8px color-mix(in srgb, var(--q-primary) 65%, white),
      0 0 15px color-mix(in srgb, var(--q-primary) 42%, transparent);
  }

  41.667% {
    box-shadow:
      inset -2.17px 1.25px 3.7px color-mix(in srgb, var(--q-primary) 68%, white),
      0 0 9px color-mix(in srgb, var(--q-primary) 67%, white),
      0 0 17px color-mix(in srgb, var(--q-primary) 45%, transparent);
  }

  50% {
    box-shadow:
      inset -2.5px 0 4px color-mix(in srgb, var(--q-primary) 70%, white),
      0 0 10px color-mix(in srgb, var(--q-primary) 70%, white),
      0 0 20px color-mix(in srgb, var(--q-primary) 48%, transparent);
  }

  58.333% {
    box-shadow:
      inset -2.17px -1.25px 3.7px color-mix(in srgb, var(--q-primary) 68%, white),
      0 0 9px color-mix(in srgb, var(--q-primary) 67%, white),
      0 0 17px color-mix(in srgb, var(--q-primary) 45%, transparent);
  }

  66.667% {
    box-shadow:
      inset -1.25px -2.17px 3.4px color-mix(in srgb, var(--q-primary) 66%, white),
      0 0 8px color-mix(in srgb, var(--q-primary) 65%, white),
      0 0 15px color-mix(in srgb, var(--q-primary) 42%, transparent);
  }

  75% {
    box-shadow:
      inset 0 -2.5px 3px color-mix(in srgb, var(--q-primary) 64%, white),
      0 0 7px color-mix(in srgb, var(--q-primary) 62%, white),
      0 0 13px color-mix(in srgb, var(--q-primary) 39%, transparent);
  }

  83.333% {
    box-shadow:
      inset 1.25px -2.17px 2.6px color-mix(in srgb, var(--q-primary) 62%, white),
      0 0 6px color-mix(in srgb, var(--q-primary) 59%, white),
      0 0 11px color-mix(in srgb, var(--q-primary) 36%, transparent);
  }

  91.667% {
    box-shadow:
      inset 2.17px -1.25px 2.3px color-mix(in srgb, var(--q-primary) 61%, white),
      0 0 5px color-mix(in srgb, var(--q-primary) 57%, white),
      0 0 9px color-mix(in srgb, var(--q-primary) 34%, transparent);
  }

  100% {
    box-shadow:
      inset 2.5px 0 2px color-mix(in srgb, var(--q-primary) 60%, white),
      0 0 4px color-mix(in srgb, var(--q-primary) 55%, white),
      0 0 8px color-mix(in srgb, var(--q-primary) 32%, transparent);
  }
}

/*
 * Dreizehnte Kopie: L mit Innenradius 3 px (Kreis 6 px Durchmesser), sonst
 * identisch (borderless, 7 s pro Umdrehung, 12 Stützpunkte).
 */
.design-test__journal-copy-m {
  padding: 0;
  border: 0 !important;

  transition: background-color 0.3s ease;
}

.design-test__journal-copy-m:hover {
  background: color-mix(in srgb, var(--q-primary) 22%, transparent);
  animation: design-test-journal-orbit-m 7s linear infinite;
}

@keyframes design-test-journal-orbit-m {
  0% {
    box-shadow:
      inset 3px 0 2px color-mix(in srgb, var(--q-primary) 60%, white),
      0 0 4px color-mix(in srgb, var(--q-primary) 55%, white),
      0 0 8px color-mix(in srgb, var(--q-primary) 32%, transparent);
  }

  8.333% {
    box-shadow:
      inset 2.6px 1.5px 2.3px color-mix(in srgb, var(--q-primary) 61%, white),
      0 0 5px color-mix(in srgb, var(--q-primary) 57%, white),
      0 0 9px color-mix(in srgb, var(--q-primary) 34%, transparent);
  }

  16.667% {
    box-shadow:
      inset 1.5px 2.6px 2.6px color-mix(in srgb, var(--q-primary) 62%, white),
      0 0 6px color-mix(in srgb, var(--q-primary) 59%, white),
      0 0 11px color-mix(in srgb, var(--q-primary) 36%, transparent);
  }

  25% {
    box-shadow:
      inset 0 3px 3px color-mix(in srgb, var(--q-primary) 64%, white),
      0 0 7px color-mix(in srgb, var(--q-primary) 62%, white),
      0 0 13px color-mix(in srgb, var(--q-primary) 39%, transparent);
  }

  33.333% {
    box-shadow:
      inset -1.5px 2.6px 3.4px color-mix(in srgb, var(--q-primary) 66%, white),
      0 0 8px color-mix(in srgb, var(--q-primary) 65%, white),
      0 0 15px color-mix(in srgb, var(--q-primary) 42%, transparent);
  }

  41.667% {
    box-shadow:
      inset -2.6px 1.5px 3.7px color-mix(in srgb, var(--q-primary) 68%, white),
      0 0 9px color-mix(in srgb, var(--q-primary) 67%, white),
      0 0 17px color-mix(in srgb, var(--q-primary) 45%, transparent);
  }

  50% {
    box-shadow:
      inset -3px 0 4px color-mix(in srgb, var(--q-primary) 70%, white),
      0 0 10px color-mix(in srgb, var(--q-primary) 70%, white),
      0 0 20px color-mix(in srgb, var(--q-primary) 48%, transparent);
  }

  58.333% {
    box-shadow:
      inset -2.6px -1.5px 3.7px color-mix(in srgb, var(--q-primary) 68%, white),
      0 0 9px color-mix(in srgb, var(--q-primary) 67%, white),
      0 0 17px color-mix(in srgb, var(--q-primary) 45%, transparent);
  }

  66.667% {
    box-shadow:
      inset -1.5px -2.6px 3.4px color-mix(in srgb, var(--q-primary) 66%, white),
      0 0 8px color-mix(in srgb, var(--q-primary) 65%, white),
      0 0 15px color-mix(in srgb, var(--q-primary) 42%, transparent);
  }

  75% {
    box-shadow:
      inset 0 -3px 3px color-mix(in srgb, var(--q-primary) 64%, white),
      0 0 7px color-mix(in srgb, var(--q-primary) 62%, white),
      0 0 13px color-mix(in srgb, var(--q-primary) 39%, transparent);
  }

  83.333% {
    box-shadow:
      inset 1.5px -2.6px 2.6px color-mix(in srgb, var(--q-primary) 62%, white),
      0 0 6px color-mix(in srgb, var(--q-primary) 59%, white),
      0 0 11px color-mix(in srgb, var(--q-primary) 36%, transparent);
  }

  91.667% {
    box-shadow:
      inset 2.6px -1.5px 2.3px color-mix(in srgb, var(--q-primary) 61%, white),
      0 0 5px color-mix(in srgb, var(--q-primary) 57%, white),
      0 0 9px color-mix(in srgb, var(--q-primary) 34%, transparent);
  }

  100% {
    box-shadow:
      inset 3px 0 2px color-mix(in srgb, var(--q-primary) 60%, white),
      0 0 4px color-mix(in srgb, var(--q-primary) 55%, white),
      0 0 8px color-mix(in srgb, var(--q-primary) 32%, transparent);
  }
}

/*
 * Vierzehnte Kopie: M als Basis. Beide Glows kreisen auf einer 2-px-Achse
 * (Radius 1), der Außen-Glow läuft 30° (einen Keyframe-Schritt) hinter dem
 * Innen-Glow her. Der Außen-Glow wächst im Peak großflächig (Kern 18,
 * Halo 72 px) und blendet dabei stark aus – weich und diffus statt hell.
 * Gleiche 7 s pro Umdrehung, borderless.
 */
.design-test__journal-copy-n {
  padding: 0;
  border: 0 !important;

  transition: background-color 0.3s ease;
}

.design-test__journal-copy-n:hover {
  background: color-mix(in srgb, var(--q-primary) 22%, transparent);

  /*
   * Nur der BREATHING/GROW-Teil ist temporär aus: Die Keyframes halten
   * Blur und Alpha konstant, die Offsets kreisen weiter – Innen und Außen
   * drehen also mit gleichbleibender Größe. Zum Wiedereinschalten des
   * Atems die Blur-/Alpha-Werte pro Keyframe variieren lassen.
   */
  animation: design-test-journal-orbit-n 7s linear infinite;
}

@keyframes design-test-journal-orbit-n {
  0% {
    box-shadow:
      inset 1px 0 3px color-mix(in srgb, var(--q-primary) 50%, white),
      0.87px -0.5px 12px color-mix(in srgb, var(--q-primary) 40%, white),
      0.87px -0.5px 48px color-mix(in srgb, var(--q-primary) 21%, transparent);
  }

  8.333% {
    box-shadow:
      inset 0.87px 0.5px 3px color-mix(in srgb, var(--q-primary) 50%, white),
      1px 0 12px color-mix(in srgb, var(--q-primary) 40%, white),
      1px 0 48px color-mix(in srgb, var(--q-primary) 21%, transparent);
  }

  16.667% {
    box-shadow:
      inset 0.5px 0.87px 3px color-mix(in srgb, var(--q-primary) 50%, white),
      0.87px 0.5px 12px color-mix(in srgb, var(--q-primary) 40%, white),
      0.87px 0.5px 48px color-mix(in srgb, var(--q-primary) 21%, transparent);
  }

  25% {
    box-shadow:
      inset 0 1px 3px color-mix(in srgb, var(--q-primary) 50%, white),
      0.5px 0.87px 12px color-mix(in srgb, var(--q-primary) 40%, white),
      0.5px 0.87px 48px color-mix(in srgb, var(--q-primary) 21%, transparent);
  }

  33.333% {
    box-shadow:
      inset -0.5px 0.87px 3px color-mix(in srgb, var(--q-primary) 50%, white),
      0 1px 12px color-mix(in srgb, var(--q-primary) 40%, white),
      0 1px 48px color-mix(in srgb, var(--q-primary) 21%, transparent);
  }

  41.667% {
    box-shadow:
      inset -0.87px 0.5px 3px color-mix(in srgb, var(--q-primary) 50%, white),
      -0.5px 0.87px 12px color-mix(in srgb, var(--q-primary) 40%, white),
      -0.5px 0.87px 48px color-mix(in srgb, var(--q-primary) 21%, transparent);
  }

  50% {
    box-shadow:
      inset -1px 0 3px color-mix(in srgb, var(--q-primary) 50%, white),
      -0.87px 0.5px 12px color-mix(in srgb, var(--q-primary) 40%, white),
      -0.87px 0.5px 48px color-mix(in srgb, var(--q-primary) 21%, transparent);
  }

  58.333% {
    box-shadow:
      inset -0.87px -0.5px 3px color-mix(in srgb, var(--q-primary) 50%, white),
      -1px 0 12px color-mix(in srgb, var(--q-primary) 40%, white),
      -1px 0 48px color-mix(in srgb, var(--q-primary) 21%, transparent);
  }

  66.667% {
    box-shadow:
      inset -0.5px -0.87px 3px color-mix(in srgb, var(--q-primary) 50%, white),
      -0.87px -0.5px 12px color-mix(in srgb, var(--q-primary) 40%, white),
      -0.87px -0.5px 48px color-mix(in srgb, var(--q-primary) 21%, transparent);
  }

  75% {
    box-shadow:
      inset 0 -1px 3px color-mix(in srgb, var(--q-primary) 50%, white),
      -0.5px -0.87px 12px color-mix(in srgb, var(--q-primary) 40%, white),
      -0.5px -0.87px 48px color-mix(in srgb, var(--q-primary) 21%, transparent);
  }

  83.333% {
    box-shadow:
      inset 0.5px -0.87px 3px color-mix(in srgb, var(--q-primary) 50%, white),
      0 -1px 12px color-mix(in srgb, var(--q-primary) 40%, white),
      0 -1px 48px color-mix(in srgb, var(--q-primary) 21%, transparent);
  }

  91.667% {
    box-shadow:
      inset 0.87px -0.5px 3px color-mix(in srgb, var(--q-primary) 50%, white),
      0.5px -0.87px 12px color-mix(in srgb, var(--q-primary) 40%, white),
      0.5px -0.87px 48px color-mix(in srgb, var(--q-primary) 21%, transparent);
  }

  100% {
    box-shadow:
      inset 1px 0 3px color-mix(in srgb, var(--q-primary) 50%, white),
      0.87px -0.5px 12px color-mix(in srgb, var(--q-primary) 40%, white),
      0.87px -0.5px 48px color-mix(in srgb, var(--q-primary) 21%, transparent);
  }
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
