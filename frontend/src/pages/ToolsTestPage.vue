<template>
  <q-page>
    <wrapper-card>
      <wrapper-header
        :title="texts.title"
        enable-back-button
      >
        <template #back>
          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            color="primary"
            icon="mdi-arrow-left"
            to="/buffs"
            :aria-label="label('Zurück zu Buffs', 'Back to Buffs')"
          >
            <q-tooltip>{{ label('Zurück zu Buffs', 'Back to Buffs') }}</q-tooltip>
          </q-btn>
        </template>
      </wrapper-header>

      <wrapper-text-block class="text-body2">
        {{ texts.intro }}
      </wrapper-text-block>

      <!-- ROUTEN-TEST: alle App-Pfade als Baum, Klick navigiert direkt. -->
      <q-expansion-item
        v-model="routeTreeExpanded"
        class="tools-test__section"
        header-class="tools-test__section-header"
        icon="mdi-file-tree"
        :label="texts.routeTreeLabel"
      >
        <wrapper-text-block class="text-body2">
          {{ texts.routeTreeIntro }}
        </wrapper-text-block>

        <div class="tools-test__route-tree">
          <FileTreeWrapper
            v-model="selectedRoutePath"
            v-model:expanded="expandedRouteNodes"
            :nodes="routeTreeNodes"
            @update:model-value="goToRoutePath"
          />
        </div>
      </q-expansion-item>

      <!-- ANIMATIONS-TEST: rein visuell, bucht nichts -->
      <q-expansion-item
        v-model="animationExpanded"
        class="tools-test__section"
        header-class="tools-test__section-header"
        icon="mdi-play-circle-outline"
        :label="texts.animationLabel"
      >
      <!-- Design-Test für Animationen: je Typ eine Zeile mit Versions-Buttons.
           V1 ist immer die aktuell ausgelieferte Animation; weitere Versionen
           kommen als zusätzliche Codes (z. B. LU2) in `variants` dazu. -->
      <wrapper-inline-header :label="texts.animationDesigns"/>

      <!-- Testbühne: Ort und Ebenen steuern die Checkboxen über der Design-Liste. -->
      <div
        v-show="animationInTheater"
        ref="stageRef"
        class="tools-test__stage"
      >
        <floating-reward-layer
          surface="tools-test"
          :within="animationInTheater"
          :over-header="animationOverHeader"
        />

        <!-- Gemeinsame Vignette (nur mit Toggle an + laufender Szene). -->
        <vignette-layer
          :active="sharedVignetteActive"
          design="v1"
          :fade-out="1000"
          :within="animationInTheater"
          :over-header="animationOverHeader"
          @close="closeVignette"
        />

        <streak-overlay
          v-for="(layer, index) in stageStreakLayers"
          :key="`${vignetteDesign}-${index}`"
          :active="streaksActive"
          v-bind="layer"
          :within="animationInTheater"
          :over-header="animationOverHeader"
        />

        <span class="tools-test__stage-label">{{ texts.stageLabel }}</span>

        <span
          v-if="stageLegend"
          class="tools-test__stage-legend"
        >{{ stageLegend }}</span>

        <!-- Markierung: Dieser Rahmen ist die Theater-Sektion. -->
        <span
          class="tools-test__stage-dot"
          aria-hidden="true"
        />

        <heal-overlay
          :key="healVariant"
          :active="healActive"
          :variant="healVariant"
          :within="animationInTheater"
          :over-header="animationOverHeader"
        />

        <water-drop-overlay
          :key="waterDropVariant"
          :active="waterDropActive"
          :variant="waterDropVariant"
          :within="animationInTheater"
          :over-header="animationOverHeader"
        />

        <damage-overlay
          :active="damageActive"
          :variant="damageVariant"
          :within="animationInTheater"
          :over-header="animationOverHeader"
        />

        <fire-overlay
          :key="fireVariant"
          :active="fireActive"
          :variant="fireVariant"
          :within="animationInTheater"
          :over-header="animationOverHeader"
        />

        <xp-burst-overlay
          :key="burstRun"
          :active="burstActive"
          :color="burstColor"
          :x="burstPoint.x"
          :y="burstPoint.y"
          :flash="burstFlash"
          :particles="burstParticles"
          :within="animationInTheater"
          :over-header="animationOverHeader"
        />

        <shine-overlay
          :key="shineRun"
          :active="shineActive"
          :drift="shineDrift"
          :fullscreen="shineFullscreen"
          :flash="shineFlash"
          :within="animationInTheater"
          :over-header="animationOverHeader"
        />

        <light-coins-overlay
          :key="lightCoinsRun"
          :active="lightCoinsActive"
          :loop="lightCoinsLoop"
          :lite="lightCoinsLite"
          :size-scale="lightCoinsSizeScale"
          :spin-scale="lightCoinsSpinScale"
          :fall-scale="lightCoinsFallScale"
          :within="animationInTheater"
          :over-header="animationOverHeader"
        />

        <teleport-overlay
          :key="teleportVariant"
          :active="teleportActive"
          :variant="teleportVariant"
          :fade-out="TELEPORT_FADE_MS"
          :within="animationInTheater"
          :over-header="animationOverHeader"
        />
      </div>

      <div class="tools-test__placement">
        <q-toggle
          v-model="animateIndividually"
          dense
          label="Skillpunkte einzeln animieren"
        />

        <q-checkbox
          v-model="animationInTheater"
          dense
          :label="texts.animationInTheater"
        />

        <q-checkbox
          v-model="animationOverHeader"
          dense
          :disable="animationInTheater"
          :label="texts.animationOverHeader"
        />

        <q-checkbox
          v-model="vignetteEnabled"
          dense
          :label="texts.vignetteToggle"
        />
      </div>

      <div class="tools-test__designs">
        <div
          v-for="group in animationDesignGroups"
          :key="group.key"
          class="tools-test__design-group"
        >
          <div class="tools-test__design-title-wrap">
            <div class="tools-test__design-title">{{ group.title }}</div>

            <ColorSwatchPicker
              v-if="hasDesignColor(group.key)"
              :model-value="designColorValues[group.key]"
              :label="designColorLabel(group.key)"
              :presets="COLOR_PRESETS"
              :presets-label="texts.suggestedColors"
              :recent-label="texts.lastUsed"
              class="tools-test__design-color"
              @update:model-value="value => setDesignColor(group.key, value)"
            />
          </div>

          <div class="tools-test__design-variants">
            <q-btn
              v-for="variant in group.variants"
              :key="variant.code"
              :data-animation-code="variant.code"
              :class="[
                'toolbar-btn',
                'tools-test__design-btn',
                {
                  'tools-test__design-btn--secondary': isSecondaryDesign(group.key, variant),
                  'tools-test__design-btn--active': isDesignButtonActive(group.key, variant),
                  'tools-test__design-btn--buff-used': isBuffAnimationCode(variant.code),
                  'tools-test__design-btn--highlight': highlightedDesignCode === variant.code
                }
              ]"
              :aria-pressed="isDesignButtonActive(group.key, variant)"
              dense
              no-caps
              outline
              size="11px"
              @click="triggerDesignVariant(group.key, variant, $event)"
            >
              <q-icon
                v-if="isLoopDesign(group.key, variant.design)"
                name="mdi-repeat"
                size="11px"
                class="tools-test__design-btn-loop"
                aria-hidden="true"
              />
              <q-icon
                v-if="isMouseAnchoredDesign(group.key, variant)"
                name="mdi-cursor-default-click-outline"
                size="11px"
                class="tools-test__design-btn-mouse"
                aria-hidden="true"
              />
              <span>{{ variant.code }}</span>
              <span
                v-if="isBuffAnimationCode(variant.code)"
                class="tools-test__design-btn-buff-dot"
                aria-hidden="true"
              />

              <q-tooltip
                :offset="[0, 6]"
                class="tools-test__tip"
              >
                <div
                  v-for="line in variantDetails(group.key, variant)"
                  :key="line"
                  class="tools-test__tip-line"
                  :class="{
                    'tools-test__tip-line--at-button': isAtButtonTipLine(line),
                    'tools-test__tip-line--loop': isLoopTipLine(line)
                  }"
                >
                  <q-icon
                    :name="tipIcon(line)"
                    size="11px"
                  />
                  <span>{{ line }}</span>
                </div>
              </q-tooltip>
            </q-btn>
          </div>
        </div>
      </div>

      <div class="tools-test__buff-concepts">
        <div class="tools-test__buff-concepts-title">{{ texts.buffConceptsTitle }}</div>
        <div class="tools-test__buff-concepts-intro">{{ texts.buffConceptsRules }}</div>

        <div class="tools-test__buff-concepts-list">
          <div
            v-for="concept in buffConcepts"
            :key="concept.id"
            class="tools-test__buff-concept"
            :style="{'--concept-accent': concept.accent}"
          >
            <div class="tools-test__buff-concept-table">
              <div class="tools-test__buff-concept-row tools-test__buff-concept-row--head">
                <div class="tools-test__buff-concept-label">{{ texts.buffConceptStageTab }}</div>
                <div class="tools-test__buff-concept-label">{{ texts.buffConceptAnimationTab }}</div>
                <div class="tools-test__buff-concept-label">{{ texts.buffConceptTriggerTab }}</div>
                <div class="tools-test__buff-concept-label">{{ texts.buffConceptBuffLengthTab }}</div>
                <div class="tools-test__buff-concept-label">{{ texts.buffConceptBuffEffectTab }}</div>
              </div>

              <template v-if="concept.stages?.length">
                <div
                  v-for="(stage, index) in concept.stages"
                  :key="stage.stage"
                  class="tools-test__buff-concept-row"
                >
                  <div
                    class="tools-test__buff-concept-value tools-test__buff-concept-value--stage"
                    :class="`tools-test__buff-concept-value--stage-${index + 1}`"
                  >
                    {{ stage.stage }}
                  </div>
                  <div class="tools-test__buff-concept-value tools-test__buff-concept-value--animation">
                    <q-icon
                      :name="concept.icon"
                      size="12px"
                      class="tools-test__buff-concept-animation-icon"
                    />
                    <span>{{ concept.name }}</span>
                  </div>
                  <div class="tools-test__buff-concept-value">{{ stage.trigger }}</div>
                  <div class="tools-test__buff-concept-value tools-test__buff-concept-value--length">
                    {{ stage.length }}
                  </div>
                  <div class="tools-test__buff-concept-value">{{ concept.effect }}</div>
                </div>
              </template>

              <div
                v-else
                class="tools-test__buff-concept-empty"
              >
                {{ texts.buffConceptNoConcrete }}
              </div>
            </div>

            <div
              v-if="concept.specialRule?.length"
              class="tools-test__buff-concept-special"
            >
              <div class="tools-test__buff-concept-label">{{ texts.buffConceptSpecialRule }}</div>
              <div
                v-for="rule in concept.specialRule"
                :key="rule"
                class="tools-test__buff-concept-value"
              >
                {{ rule }}
              </div>
            </div>

            <div class="tools-test__buff-concept-notes">
              <div class="tools-test__buff-concept-cell">
                <div class="tools-test__buff-concept-label">{{ texts.buffConceptTriggerRaw }}</div>

                <div
                  v-for="line in concept.trigger"
                  :key="line"
                  class="tools-test__buff-concept-line"
                >
                  {{ line }}
                </div>
              </div>

              <div class="tools-test__buff-concept-cell">
                <div class="tools-test__buff-concept-label">{{ texts.buffConceptBuffNotes }}</div>

                <div
                  v-for="line in concept.buff"
                  :key="line"
                  class="tools-test__buff-concept-line"
                >
                  {{ line }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Reward-Layer liegt global im MainLayout. -->
      </q-expansion-item>

      <q-expansion-item
        v-model="iconsExpanded"
        class="tools-test__section"
        header-class="tools-test__section-header"
        icon="mdi-shape-outline"
        :label="texts.iconTestLabel"
      >
        <wrapper-text-block class="text-body2">
          {{ texts.iconTestIntro }}
        </wrapper-text-block>

        <div class="tools-test__icon-test">
          <div
            v-for="group in iconTestGroups"
            :key="group.key"
            class="tools-test__icon-test-row"
          >
            <div class="tools-test__icon-test-label">{{ group.title }}</div>

            <div class="tools-test__icon-test-icons">
              <span
                v-for="icon in group.icons"
                :key="icon"
                class="tools-test__icon-test-item"
                :class="{'tools-test__icon-test-item--used': isActivelyUsedIcon(icon)}"
                tabindex="0"
                :aria-label="icon"
                @mouseenter="openIconTip(icon)"
                @mouseleave="scheduleCloseIconTip"
                @focus="openIconTip(icon)"
                @blur="scheduleCloseIconTip"
                @click="toggleIconTip(icon)"
              >
                <q-icon
                  v-if="isMdiIcon(icon)"
                  :name="icon"
                  size="20px"
                />
                <span
                  v-else
                  class="tools-test__icon-test-emoji"
                >{{ icon }}</span>

                <QTooltipWrapper
                  :model-value="activeIconTip === icon"
                  :delay="300"
                  :hide-delay="150"
                  persistent
                  :max-width="'340px'"
                  @update:model-value="value => handleIconTipModel(icon, value)"
                >
                  <div
                    class="tools-test__icon-tip"
                    @mouseenter="cancelIconTipClose"
                    @mouseleave="scheduleCloseIconTip"
                  >
                    <div class="tools-test__icon-tip-head">
                      <span class="tools-test__icon-tip-symbol">{{ icon }}</span>
                      <template v-if="isActivelyUsedIcon(icon)">
                        <span class="tools-test__icon-tip-active">· {{ label('aktiv', 'active') }}</span>
                      </template>
                    </div>
                    <div class="tools-test__icon-tip-name">{{ iconName(icon) }}</div>
                    <template v-if="iconUsage(icon).length">
                      <div class="tools-test__icon-tip-usage-title">{{ label('Verwendet in', 'Used in') }}</div>
                      <div
                        v-for="usage in iconUsage(icon)"
                        :key="usage"
                        class="tools-test__icon-tip-usage"
                      >{{ usage }}</div>
                    </template>
                  </div>
                </QTooltipWrapper>
              </span>
            </div>
          </div>
        </div>
      </q-expansion-item>

      <q-expansion-item
        v-model="testsExpanded"
        class="tools-test__section"
        header-class="tools-test__section-header"
        icon="mdi-check-circle-outline"
        :label="texts.systemTestsLabel"
      >
      <div class="tools-test__grid">
        <div
          v-for="test in tests"
          :key="test.id"
          class="tools-test__card"
        >
          <div class="tools-test__head">
            <q-icon
              :name="test.icon"
              size="18px"
              class="tools-test__icon"
            />

            <span class="text-subtitle2">{{ test.title }}</span>

            <q-space/>

            <q-badge
              v-if="['ok', 'warn', 'error'].includes(resultOf(test.id).state)"
              :color="badgeColor(resultOf(test.id).state)"
              :label="badgeLabel(resultOf(test.id).state)"
            />
          </div>

          <div class="tools-test__desc">
            {{ test.description }}
          </div>

          <div
            v-if="resultOf(test.id).message"
            class="tools-test__result"
            :class="`tools-test__result--${resultOf(test.id).state}`"
          >
            {{ resultOf(test.id).message }}

            <div
              v-if="resultOf(test.id).details"
              class="tools-test__details"
            >
              {{ resultOf(test.id).details }}
            </div>
          </div>

          <q-btn
            flat
            no-caps
            dense
            color="primary"
            class="tools-test__run"
            icon="mdi-play"
            :label="texts.run"
            :loading="resultOf(test.id).state === 'running'"
            :disable="resultOf(test.id).state === 'running'"
            @click="runTest(test)"
          />
        </div>
      </div>
      </q-expansion-item>
    </wrapper-card>
  </q-page>
</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch} from 'vue'
import {useRoute, useRouter} from 'vue-router'

import {getGlobalLanguage} from '@/utils/browserUtils'
import {useCharacterStats} from '@/composables/useCharacterStats'
import {rewardStyles} from '@/data/rewardStyles'
import {BUFF_CATALOG} from '@/data/buffs/buffCatalog'

import {storageService} from '@/services/storage/storageService'
import {fileSystemService} from '@/services/files/fileSystemService'
import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {getSessionEmail} from '@/services/sync/syncService'

import {useStoreConfig} from '@/stores/storeConfig'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {setTrackingDisplay} from '@/services/skilltree/trackingRewardSettings'
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useStoreQuestStatistics} from '@/stores/RLG/storeQuestStatistics'
import {useStoreNutrition} from '@/stores/nutrition/storeNutrition'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import ColorSwatchPicker from '@/components/general/ColorSwatchPicker.vue'
import QTooltipWrapper from '@/components/general/QTooltipWrapper.vue'
import FloatingRewardLayer from '@/components/rewards/FloatingRewardLayer.vue'
import VignetteLayer from '@/components/overlay/VignetteLayer.vue'
import StreakOverlay from '@/components/overlay/StreakOverlay.vue'
import HealOverlay from '@/components/overlay/HealOverlay.vue'
import WaterDropOverlay from '@/components/overlay/WaterDropOverlay.vue'
import DamageOverlay from '@/components/overlay/DamageOverlay.vue'
import FireOverlay from '@/components/overlay/FireOverlay.vue'
import XpBurstOverlay from '@/components/overlay/XpBurstOverlay.vue'
import ShineOverlay from '@/components/overlay/ShineOverlay.vue'
import LightCoinsOverlay from '@/components/overlay/LightCoinsOverlay.vue'
import TeleportOverlay from '@/components/overlay/TeleportOverlay.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import WrapperInlineHeader from '@/components/wrapper/WrapperInlineHeader.vue'
import FileTreeWrapper from '@/components/files/FileTreeWrapper.vue'
import {APP_ROUTES, resolveAppRouteLabel} from '@/data/appRoutes'

import {useFloatingRewards} from '@/composables/useFloatingRewards'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {
  MASTERY_MAX,
  normalizeMasteryMax
} from '@/utils/skilltree/skillProgress'

// region VARIABLES

const isGerman = computed(() => getGlobalLanguage() === 'de')

/** Kurzhelfer für zweisprachige Laufzeit-Texte. */
function label (german, english) {
  return isGerman.value ? german : english
}

/**
 * Mini-Icon links neben jeder Tooltip-Zeile, passend zur Animation
 * (Glow, Funken, Streifen, Wellen, Kratzer ...). Keyword-Regeln decken
 * Deutsch und Englisch ab; Unbekanntes bekommt ein neutrales Info-Icon.
 */
const TIP_ICON_RULES = [
  [/ohne bänder|no bands|ohne glanz|no glint/, 'mdi-minus-circle-outline'],
  [/am button|at button|design-button|design button/, 'mdi-cursor-default-click-outline'],
  [/füllt das bild|fills screen|groß \(/, 'mdi-fullscreen'],
  [/theater|bühne/, 'mdi-theater'],
  [/vollbild|full view|full screen|full page|fullscreen/, 'mdi-fullscreen'],
  [/seite \(unter header\)|page \(below header\)/, 'mdi-web'],
  [/toggle oben|toggle above/, 'mdi-contrast'],
  [/wirbel|swirl|vortex|tornado|spirale|spiral/, 'mdi-weather-tornado'],
  [/speichen|spokes/, 'mdi-radar'],
  [/bubble|blase/, 'mdi-circle-double'],
  [/^level/, 'mdi-arrow-up-bold'],
  [/gemeistert|mastered/, 'mdi-trophy-outline'],
  [/xp number|zahl \+xp|\+xp/, 'mdi-star-four-points'],
  [/mastery/, 'mdi-dumbbell'],
  [/stern|stars/, 'mdi-star-four-points'],
  [/expandieren|expand/, 'mdi-arrow-expand-all'],
  [/vignette-flash/, 'mdi-flash'],
  [/nur linien|lines only/, 'mdi-vector-line'],
  [/flex/, 'mdi-waveform'],
  [/fäden|threads/, 'mdi-vector-line'],
  [/partikel|particles|sporen|motes/, 'mdi-grain'],
  [/beat-?ringe|beat rings|herzlicht|heart light|doppelpuls|double pulse/, 'mdi-heart-pulse'],
  [/atem|breathing/, 'mdi-lungs'],
  [/quelle|wellspring/, 'mdi-water'],
  [/kern|core/, 'mdi-circle-double'],
  [/radialmaske|radial mask/, 'mdi-circle-half-full'],
  [/ringe|rings|\bring\b/, 'mdi-circle-outline'],
  [/sonnenaufgang|sunrise/, 'mdi-weather-sunset-up'],
  [/lichtstrahlen|light rays|strahlen|rays|lichtschäfte|light shafts/, 'mdi-white-balance-sunny'],
  [/bänder|bands/, 'mdi-view-column'],
  [/streifen|stripes/, 'mdi-view-column'],
  [/glow-welle|welle|waves/, 'mdi-waves'],
  [/rand-glut|edge glow/, 'mdi-brightness-6'],
  [/glow/, 'mdi-brightness-6'],
  [/glut|embers|feuerzauber|fire aura/, 'mdi-fire'],
  [/glanz|glint/, 'mdi-shimmer'],
  [/flash|lichtschein|blitz/, 'mdi-flash'],
  [/funken|sparks|sparkle|schimmer|shimmer/, 'mdi-shimmer'],
  [/neon-grün|wasser-grün|neon green|water green/, 'mdi-palette'],
  [/rot|orange|farbe|palette|mix|violett|violet|magenta|blau|blue/, 'mdi-palette'],
  [/mittig|centered/, 'mdi-align-horizontal-center'],
  [/überlappend|overlapping|links\/rechts|left\/right|verteilt|spread|abstand|spacing|gap/, 'mdi-arrow-left-right'],
  [/schwimmen|swim|schwanken|sway/, 'mdi-waves'],
  [/wandern|schweben|drift|schweife|trails|nach rechts/, 'mdi-arrow-up'],
  [/aufsteigend|rising|aufstieg|steigen|aufwärts/, 'mdi-arrow-up'],
  [/fallen|fallend|falling|sinkend/, 'mdi-arrow-down'],
  [/vertikal|vertical|drehung|spin|rotation/, 'mdi-rotate-right'],
  [/zufällig|randomisiert|randomized|verschiedene|different/, 'mdi-shuffle-variant'],
  [/klauen|claws|kratzer|scratches|scratch|striche|strokes/, 'mdi-slash-forward'],
  [/cluster/, 'mdi-view-grid-outline'],
  [/riss|crack/, 'mdi-image-broken-variant'],
  [/schockwellen|shockwaves|\bpuls|pulse/, 'mdi-pulse'],
  [/impact-punkt|impact point/, 'mdi-target'],
  [/synchron|synced/, 'mdi-sync'],
  [/halbtransparent|translucent|schattenseite|shadow side/, 'mdi-circle-half-full'],
  [/loop|endlos|dauerhaft|continuous/, 'mdi-repeat'],
  [/\d+(?:[.,]\d+)?\s*s\b|ca\. \d+ s/, 'mdi-timer-outline'],
  [/fade|fadet/, 'mdi-gradient-horizontal'],
  [/tempo|speed|schnell|fast|fps|geschwindigkeit/, 'mdi-speedometer'],
  [/kleinere|smaller|klein|small|größer|larger|maximal|maximum|riesig|huge|massive|dicke|thicker|breit|wide|hoch|tall|schmäler|narrowing|länger|longer|lang\b|1:1|vw|vh|mobil|mittelgroß|mittelgross|medium/, 'mdi-aspect-ratio'],
  [/geblurrt|blurred|blur|backdrop|filter/, 'mdi-blur'],
  [/leicht|licht: 12/, 'mdi-feather'],
  [/coins|münzen/, 'mdi-circle-multiple'],
  [/oval/, 'mdi-circle-outline'],
  [/kopie|copy|same as|dieselben|\bwie\b|\blike\b|gemischt|combined/, 'mdi-content-copy']
]

/**
 * Sucht das passende Mini-Icon zu einer Tooltip-Zeile.
 *
 * @param {string} line
 * @returns {string}
 */
function tipIcon (line) {
  const text = String(line || '').toLowerCase()

  for (const [pattern, icon] of TIP_ICON_RULES) {
    if (pattern.test(text)) {
      return icon
    }
  }

  return 'mdi-information-outline'
}

const {stats} = useCharacterStats()
const {
  spawn: spawnReward,
  spawnSkillReward,
  spawnLevelUp,
  clearSurface,
  clearTag
} = useFloatingRewards()
const skillTreeStore = useSkillTreeStore()
const skillTreeSettingsStore = useSkillTreeSettingsStore()

// Routen-Baum: alle App-Pfade dynamisch aus `APP_ROUTES` (abgeleitet aus
// `router/routes.js`), als Segment-Baum gruppiert. Klick navigiert direkt.
const route = useRoute()
const router = useRouter()

// Auf der Buffs-Seite verwendete Animationscodes (kleiner Punkt am Button +
// Direktlink über `/tools-test?anim=<code>`).
const buffAnimationCodes = new Set(
  BUFF_CATALOG.map(buff => buff.animationCode).filter(Boolean)
)

// Alte Vignette-Codes (VG1–VG6) bleiben als Deep-Link-Aliase gültig und
// zeigen auf die umbenannte Level-Up-Szene (LS1–LS6).
const legacyAnimationCodeAliases = {
  VG1: 'LS1',
  VG2: 'LS2',
  'VG2-2': 'LS2-2',
  VG3: 'LS3',
  'VG3-2': 'LS3-2',
  VG4: 'LS4',
  VG5: 'LS5',
  VG6: 'LS6'
}

const highlightedDesignCode = ref('')
const routeTreeExpanded = ref(false)
const animationExpanded = ref(false)
const iconsExpanded = ref(false)
const testsExpanded = ref(false)
let highlightTimer = null

function isBuffAnimationCode(code) {
  return buffAnimationCodes.has(code)
}

// Bekannte aktive Icon-Verwendungen (Component – kurze Verwendung).
// Dient der „aktiv“-Markierung und der Verwendungsliste im Icon-Tooltip.
const ICON_USAGE = {
  'mdi-filter-variant': ['SkillTree.vue – Hervorhebung / Filter-Menü'],
  'mdi-widgets-outline': ['BuffsPage.vue – Header-Icon', 'LifestyleToolsMenu.vue – Buffs-Link'],
  'mdi-fire': ['buffCatalog.js – Feuer-Buff'],
  'mdi-heart-pulse': ['buffCatalog.js – Heilung-Buff'],
  'mdi-flash': ['buffCatalog.js – Schaden-Buff'],
  'mdi-circle-multiple-outline': ['buffCatalog.js – Glück-Buff'],
  'mdi-checkbox-marked-outline': ['VideoPlayer.vue – Track aktiv', 'WorkoutBuilderPage.vue – Eintrag erledigt'],
  'mdi-checkbox-blank-outline': ['VideoPlayer.vue – Track aus', 'WorkoutBuilderPage.vue – Eintrag offen'],
  'mdi-checkbox-multiple-marked-outline': ['WorkoutBuilderPage.vue – Alle abhaken aktiv'],
  'mdi-checkbox-multiple-blank-outline': ['WorkoutBuilderPage.vue – Alle abhaken'],
  'mdi-play-circle-outline': ['WorkoutBuilderPage.vue – Trainingsart Follow/Menü'],
  'mdi-repeat': ['WorkoutBuilderPage.vue – Trainingsart Sets'],
  'mdi-counter': ['WorkoutBuilderPage.vue – Trainingsart Reps'],
  'mdi-book-open-variant': ['WorkoutBuilderPage.vue – Trainingsart Wissen'],
  'mdi-tune': ['WorkoutBuilderPage.vue – Playlist-Einstellungen'],
  'mdi-sort-variant-lock': ['WorkoutBuilderPage.vue – Drag gesperrt'],
  'mdi-sort-variant-lock-open': ['WorkoutBuilderPage.vue – Drag aktiv'],
  'mdi-drag-horizontal-variant': ['WorkoutBuilderPage.vue – Drag-Handle'],
  'mdi-cursor-default-click-outline': ['ToolsTestPage.vue – Start am Mauspunkt'],
  'mdi-chevron-down': ['WorkoutBuilderPage.vue – Templates/Trainingsart aufklappen'],
  'mdi-chevron-right': ['WorkoutBuilderPage.vue – einklappen'],
  'mdi-help-circle-outline': ['ButtonInfoDialog.vue – Info-Button'],
  'mdi-help-circle': ['ButtonInfoTooltip.vue – Info-Tooltip'],
  'mdi-shape-outline': ['ToolsTestPage.vue – Icon-Test Section'],
  'mdi-check-circle-outline': ['ToolsTestPage.vue – Systemtests Section'],
  'mdi-text-box-outline': ['ChangelogCommitList.vue – Erklärung aufklappen'],
  'mdi-history': ['ChangelogPage.vue – Archiv'],
  'mdi-weather-night': ['ToolsTestPage.vue – Ausgeruht/Mondschein'],
  'mdi-cog-outline': ['BuffsPage.vue – Header-Einstellungen'],
  'mdi-open-in-new': ['BuffsPage.vue – Animationstests öffnen'],
  'mdi-delete-outline': ['WorkoutBuilderPage.vue – Track verwerfen'],
  'mdi-stop-circle-outline': ['SkillTree.vue – Lern-Tour beenden', 'WorkoutBuilderPage.vue – Track stoppen'],
  'mdi-weather-sunny': ['rewardStyles.js – Sonne / Sunrise'],
  'mdi-lightbulb-on-outline': ['WorkoutBuilderPage.vue – Tipp im Trainingsart-Tooltip'],
  'mdi-chevron-double-down': ['SkillExpandMenu.vue – Eine Ebene ausklappen'],
  'mdi-arrow-expand-vertical': ['SkillExpandMenu.vue – Ganzen Zweig ausklappen'],
  'mdi-file-tree-outline': ['SkillExpandMenu.vue – Ganzen Tree ausklappen']
}

const EMOJI_ICON_NAMES = {
  '🔍': 'Lupe / Suche',
  '🎯': 'Ziel / Fokus',
  '⭐': 'Stern / Favorit',
  '🧩': 'Puzzle / Modul',
  '📐': 'Lineal / Layout',
  '🖼️': 'Bild / Ansicht',
  '✏️': 'Stift / Bearbeiten',
  '👁️': 'Auge / Ansicht',
  '🔒': 'Schloss / gesperrt',
  '🔓': 'Offenes Schloss',
  '✅': 'Haken / erledigt',
  '☑️': 'Checkbox / aktiv',
  '🧠': 'Gehirn / Wissen',
  '💪': 'Muskel / Training',
  '🏃': 'Läufer / Bewegung',
  '📊': 'Diagramm / Statistik',
  '🏆': 'Pokal / Erfolg',
  '🌙': 'Mond / Schlaf'
}

// Icons, die aktuell in Buffs, Reward-Styles oder bekannten Toolbars aktiv
// verwendet werden – in der Icon-Test-Sektion in Primary hervorgehoben.
const activelyUsedIcons = new Set([
  ...BUFF_CATALOG.map(buff => buff.icon),
  ...Object.values(rewardStyles).map(style => style.icon),
  ...Object.keys(ICON_USAGE)
].filter(Boolean))

function isActivelyUsedIcon(icon) {
  return activelyUsedIcons.has(icon)
}

const activeIconTip = ref('')
let iconTipCloseTimer = null

function openIconTip(icon) {
  if (iconTipCloseTimer !== null) {
    clearTimeout(iconTipCloseTimer)
    iconTipCloseTimer = null
  }

  activeIconTip.value = icon
}

function cancelIconTipClose() {
  if (iconTipCloseTimer !== null) {
    clearTimeout(iconTipCloseTimer)
    iconTipCloseTimer = null
  }
}

function scheduleCloseIconTip() {
  cancelIconTipClose()
  iconTipCloseTimer = setTimeout(() => {
    activeIconTip.value = ''
    iconTipCloseTimer = null
  }, 260)
}

function toggleIconTip(icon) {
  if (activeIconTip.value === icon) {
    scheduleCloseIconTip()
    return
  }

  openIconTip(icon)
}

function handleIconTipModel(icon, value) {
  if (value) {
    openIconTip(icon)
    return
  }

  if (activeIconTip.value === icon) {
    scheduleCloseIconTip()
  }
}

function isMdiIcon(icon) {
  return /^mdi-/.test(String(icon))
}

function iconName(icon) {
  if (EMOJI_ICON_NAMES[icon]) {
    return EMOJI_ICON_NAMES[icon]
  }

  return String(icon)
    .replace(/^mdi-/, '')
    .replace(/-/g, ' ')
}

function iconUsage(icon) {
  const explicit = ICON_USAGE[icon]

  if (explicit?.length) {
    return explicit
  }

  if (isActivelyUsedIcon(icon)) {
    return [label(
      'aktiv in Buffs/Reward-Animationen',
      'active in buffs/reward animations'
    )]
  }

  return []
}

/**
 * Design-Varianten, die am Maus-/Button-Punkt starten (XP1-2/XP4–XP6/MP1-2).
 * Erhalten im Design-Button ein kleines Maus-Icon links vom Code.
 */
function isMouseAnchoredDesign(key, variant) {
  return (
    (key === 'xp' || key === 'mastery') &&
    ['v3', 'v4', 'v5', 'v6'].includes(variant?.design)
  )
}

function buildRouteTree(routes) {
  const routePaths = new Set(routes.map(entry => entry.path))
  const roots = []
  const nodesByPath = new Map()

  for (const entry of routes) {
    const segments = String(entry.path || '').split('/').filter(Boolean)
    let siblings = roots
    let currentPath = ''

    for (const segment of segments) {
      currentPath = `${currentPath}/${segment}`

      let node = nodesByPath.get(currentPath)

      if (!node) {
        const isRoute = routePaths.has(currentPath)
        node = {
          id: currentPath,
          label: isRoute ? resolveAppRouteLabel(currentPath) : segment,
          path: isRoute ? currentPath : '',
          children: []
        }
        nodesByPath.set(currentPath, node)
        siblings.push(node)
      }

      siblings = node.children
    }
  }

  const sortNodes = list => {
    list.sort((a, b) => a.label.localeCompare(b.label))
    list.forEach(node => sortNodes(node.children))
  }
  sortNodes(roots)

  return roots
}

function collectBranchIds(nodes, result = []) {
  for (const node of nodes) {
    if (node.children?.length) {
      result.push(node.id)
      collectBranchIds(node.children, result)
    }
  }

  return result
}

const routeTreeNodes = computed(() => buildRouteTree(APP_ROUTES))
const expandedRouteNodes = ref(collectBranchIds(routeTreeNodes.value))
const selectedRoutePath = ref(router.currentRoute.value.path)

function goToRoutePath(path) {
  if (!path) {
    return
  }

  const target = routeTreeNodes.value
    .flatMap(function flatten(node) {
      return [node, ...(node.children || []).flatMap(flatten)]
    })
    .find(node => node.id === path)

  if (!target?.path || target.path === router.currentRoute.value.path) {
    return
  }

  router.push(target.path)
}

// Farb-Demo (nur diese Seite, nicht persistiert): Startwerte kommen aus
// der Registry, ein Reload setzt sie automatisch zurück.
const xpColor = ref(rewardStyles.xp.color)
const masteryColor = ref(rewardStyles.mastery.color)
const skillLevelColor = ref(rewardStyles['skill-level'].color)
const levelUpColor = ref(rewardStyles['profile-level'].color)
const masteredColor = ref(rewardStyles['skill-mastered'].color)

const DESIGN_COLOR_KEYS = new Set([
  'xp',
  'mastery',
  'skill-level',
  'profile-level',
  'skill-mastered'
])

const designColorValues = computed(() => ({
  xp: xpColor.value,
  mastery: masteryColor.value,
  'skill-level': skillLevelColor.value,
  'profile-level': levelUpColor.value,
  'skill-mastered': masteredColor.value
}))

function hasDesignColor(key) {
  return DESIGN_COLOR_KEYS.has(key)
}

function setDesignColor(key, value) {
  if (key === 'xp') {
    xpColor.value = value
  } else if (key === 'mastery') {
    masteryColor.value = value
  } else if (key === 'skill-level') {
    skillLevelColor.value = value
  } else if (key === 'profile-level') {
    levelUpColor.value = value
  } else if (key === 'skill-mastered') {
    masteredColor.value = value
  }
}

function designColorLabel(key) {
  const map = {
    xp: texts.value.colorXp,
    mastery: texts.value.colorMastery,
    'skill-level': texts.value.colorSkillLevel,
    'profile-level': texts.value.colorLevelUp,
    'skill-mastered': texts.value.colorMastered
  }

  return map[key] || ''
}

// Level-Up-Szene (LS1): 4,5 s, Vignette steuert der gemeinsame Toggle.
const VIGNETTE_HOLD_MS = 4500
const vignetteDesign = ref('v1')
let vignetteTimer = null

// Gemeinsame Vignette für ALLE Animationstests: Der Toggle oben (Default aus)
// entscheidet, ob eine Szene auf schwarzem Hintergrund läuft. Ort/Ebene
// steuern die beiden Platzierungs-Checkboxen über der Design-Liste.
const storeConfig = useStoreConfig()
const vignetteEnabled = computed({
  get: () => storeConfig.settings.vignetteEnabled === true,
  set: value => {
    storeConfig.settings.vignetteEnabled = value === true
  }
})
const vignetteRunning = ref(false)
const animationInTheater = ref(false)
const animationOverHeader = computed({
  get: () => storeConfig.settings.animationOverHeader === true,
  set: value => {
    storeConfig.settings.animationOverHeader = value === true
  }
})
const sharedVignetteActive = computed(() => (
  vignetteEnabled.value && vignetteRunning.value
))
let sceneTimer = null
let sceneEndsAt = 0

/**
 * Merkt eine laufende Test-Szene für die gemeinsame Vignette (Dauer).
 * Die Vignette selbst zeigt/versteckt ausschließlich der Toggle oben.
 *
 * @param {number} duration Szenendauer in ms
 */
function beginTestScene(duration = 0) {
  const now = performance.now()
  const remaining = Math.max(0, sceneEndsAt - now)
  const total = Math.max(Number(duration) || 0, remaining)

  clearTimeout(sceneTimer)

  vignetteRunning.value = true
  sceneEndsAt = now + total

  sceneTimer = setTimeout(() => {
    vignetteRunning.value = false
    sceneTimer = null
    sceneEndsAt = 0
  }, total)
}

// LS2-Sequenz: Streifen bei 0,5 s, Level-Up bei 3 s, Vignette danach aus.
const streaksActive = ref(false)
let streakOnTimer = null
let streakOffTimer = null
let levelUpTimer = null

// Heal-Design-Test: Vignette als dunkle Bühne, Heal-Overlay einmalig
// 4–6 s + 1 s Fade (Szenen laufen länger als die reinen Linien).
const healActive = ref(false)
const healVariant = ref('neon')
let healTimer = null

// Wassertropfen-Design-Test: nur Wellenringe (WD1–WD3), einmalige Szene.
const waterDropActive = ref(false)
const waterDropVariant = ref('drop')
let waterDropTimer = null

// Damage-Design-Test: kurze, harte Schadens-Szene auf derselben Bühne.
const damageActive = ref(false)
const damageVariant = ref('edge')
let damageTimer = null

// Fire/Buff-Design-Test: langsam aufsteigende Feuer-Funken (FI1–FI3).
const fireActive = ref(false)
const fireVariant = ref('embers')
let fireTimer = null

// Teleport-Design-Test: Wirbel-Portale TP1–TP3 (Szene + 0,7 s Ausblenden).
const TELEPORT_FADE_MS = 700
const teleportActive = ref(false)
const teleportVariant = ref('swirl')
let teleportTimer = null

// Aktive Design-Test-Buttons: Glow + Klick-Toggle (an/aus) je Button.
// Einzel-Animationen teilen sich einen Zustand; Belohnungen können parallel laufen.
const activeDesignButtons = reactive(new Map())
const MULTI_ACTIVE_DESIGN_GROUPS = new Set([
  'xp',
  'mastery',
  'skill-level',
  'profile-level',
  'skill-mastered'
])

function designButtonKey (key, variant) {
  return `${key}:${variant?.code ?? ''}:${variant?.design ?? ''}`
}

function isDesignButtonActive (key, variant) {
  return activeDesignButtons.has(designButtonKey(key, variant))
}

function removeActiveDesignKey (key, runStop = false) {
  const entry = activeDesignButtons.get(key)

  if (!entry) {
    return
  }

  activeDesignButtons.delete(key)

  if (entry.timer) {
    clearTimeout(entry.timer)
  }

  if (runStop) {
    entry.stop?.()
  }
}

function clearActiveDesignGroup (groupKey, runStop = false) {
  for (const key of [...activeDesignButtons.keys()]) {
    if (key.startsWith(`${groupKey}:`)) {
      removeActiveDesignKey(key, runStop)
    }
  }
}

function clearAllActiveDesigns (runStop = false) {
  for (const key of [...activeDesignButtons.keys()]) {
    removeActiveDesignKey(key, runStop)
  }
}

function registerActiveDesign (key, variant, {
  duration = 0,
  stop = null
} = {}) {
  const buttonKey = designButtonKey(key, variant)

  removeActiveDesignKey(buttonKey, false)

  const timer = setTimeout(() => {
    const entry = activeDesignButtons.get(buttonKey)

    if (entry?.timer === timer) {
      activeDesignButtons.delete(buttonKey)
    }
  }, Math.max(0, Number(duration) || 0))

  activeDesignButtons.set(buttonKey, {timer, stop})
}

// XP4/XP5: Sterne (und optional Vignette-Flash) hinter der XP-Zahl.
const burstActive = ref(false)
const burstColor = ref('#21daeb')
const burstPoint = ref({x: 0, y: 0})
const burstFlash = ref(false)
const burstParticles = ref(false)
const burstRun = ref(0)
let burstTimer = null

// Shine-Design-Test: Lichtschein (SH1/SH2), 4,2 s gesamt (laden/Flash/Fade);
// SH3 nur Linien im Vollbild (6,4 s), SH3-2 wie SH3 mit hellem Flash.
const shineActive = ref(false)
const shineDrift = ref(false)
const shineFullscreen = ref(false)
const shineFlash = ref(true)
const shineRun = ref(0)
let shineTimer = null

function startShineTest(drift = false, fullscreen = false, flash = true) {
  clearTimeout(shineTimer)
  const duration = fullscreen ? 6400 : 4200

  shineDrift.value = drift
  shineFullscreen.value = fullscreen
  shineFlash.value = flash
  shineRun.value += 1
  shineActive.value = true
  beginTestScene(duration)

  shineTimer = setTimeout(() => {
    shineActive.value = false
  }, duration)
}

// Light-Coins-Test (LC1, LC1-2…LC1-4): fallende, drehende Lichtmünzen im Vollbild.
const lightCoinsActive = ref(false)
const lightCoinsLoop = ref(false)
const lightCoinsLite = ref(false)
const lightCoinsSizeScale = ref(1)
const lightCoinsSpinScale = ref(1)
const lightCoinsFallScale = ref(1)
const lightCoinsRun = ref(0)
let lightCoinsTimer = null

function startLightCoinsTest(loop = false, lite = false, {
  sizeScale = 1,
  spinScale = 1,
  fallScale = 1,
  duration = null
} = {}) {
  clearTimeout(lightCoinsTimer)
  const runDuration = duration ?? (loop ? 20000 : 6000)

  lightCoinsLoop.value = loop
  lightCoinsLite.value = lite
  lightCoinsSizeScale.value = sizeScale
  lightCoinsSpinScale.value = spinScale
  lightCoinsFallScale.value = fallScale
  lightCoinsRun.value += 1
  lightCoinsActive.value = true
  beginTestScene(runDuration)

  lightCoinsTimer = setTimeout(() => {
    lightCoinsActive.value = false
  }, runDuration)
}

function startXpBurst(point, color, {
  flash = false,
  particles = false,
  duration = 2600
} = {}) {
  clearTimeout(burstTimer)

  burstPoint.value = point ?? {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2
  }
  burstColor.value = color
  burstFlash.value = flash
  burstParticles.value = particles
  burstRun.value += 1
  burstActive.value = true

  burstTimer = setTimeout(() => {
    burstActive.value = false
  }, duration)
}

function startHealTest(variant, duration = 4000) {
  clearTimeout(healTimer)
  clearTimeout(waterDropTimer)
  clearTimeout(damageTimer)
  clearTimeout(fireTimer)
  clearTimeout(teleportTimer)
  clearTimeout(streakOnTimer)
  clearTimeout(streakOffTimer)
  clearTimeout(levelUpTimer)

  clearActiveDesignGroup('water-drop')
  clearActiveDesignGroup('damage')
  clearActiveDesignGroup('fire')
  clearActiveDesignGroup('vignette')
  clearActiveDesignGroup('teleport')

  healVariant.value = variant
  streaksActive.value = false
  waterDropActive.value = false
  damageActive.value = false
  fireActive.value = false
  teleportActive.value = false
  vignetteDesign.value = 'v1'
  healActive.value = true
  beginTestScene(duration)

  // Ausblenden mit 1 s Fade, danach ist alles weg.
  healTimer = setTimeout(() => {
    healActive.value = false
  }, duration)
}

/**
 * Wassertropfen-Design-Test (WD1–WD3): nur Ringe, die aus der Mitte
 * nach außen laufen; einmalige Szene plus Fade.
 *
 * @param {'drop'|'double'|'rain'} [variant]
 * @param {number} [duration]
 */
function startWaterDropTest(variant = 'drop', duration = 7000) {
  clearTimeout(waterDropTimer)
  clearTimeout(healTimer)
  clearTimeout(damageTimer)
  clearTimeout(fireTimer)
  clearTimeout(teleportTimer)
  clearTimeout(streakOnTimer)
  clearTimeout(streakOffTimer)
  clearTimeout(levelUpTimer)

  clearActiveDesignGroup('heal')
  clearActiveDesignGroup('damage')
  clearActiveDesignGroup('fire')
  clearActiveDesignGroup('vignette')
  clearActiveDesignGroup('teleport')

  healActive.value = false
  damageActive.value = false
  fireActive.value = false
  teleportActive.value = false
  streaksActive.value = false
  vignetteDesign.value = 'v1'
  waterDropVariant.value = variant
  waterDropActive.value = true
  beginTestScene(duration)

  waterDropTimer = setTimeout(() => {
    waterDropActive.value = false
  }, duration)
}

/**
 * Teleport-Design-Test (TP1–TP3): Wirbel-Portal in der Mitte, einmalige
 * Szene; der Button bleibt bis inklusive Ausblenden (700 ms) aktiv.
 *
 * @param {'swirl'|'vortex'|'rift'} [kind]
 * @param {number} [duration]
 */
function startTeleportTest(kind = 'swirl', duration = 4500) {
  clearTimeout(teleportTimer)
  clearTimeout(healTimer)
  clearTimeout(waterDropTimer)
  clearTimeout(damageTimer)
  clearTimeout(fireTimer)
  clearTimeout(vignetteTimer)
  clearTimeout(streakOnTimer)
  clearTimeout(streakOffTimer)
  clearTimeout(levelUpTimer)

  clearActiveDesignGroup('heal')
  clearActiveDesignGroup('water-drop')
  clearActiveDesignGroup('damage')
  clearActiveDesignGroup('fire')
  clearActiveDesignGroup('vignette')

  healActive.value = false
  waterDropActive.value = false
  damageActive.value = false
  fireActive.value = false
  streaksActive.value = false
  vignetteDesign.value = 'v1'
  teleportVariant.value = kind
  teleportActive.value = true
  beginTestScene(duration)

  teleportTimer = setTimeout(() => {
    teleportActive.value = false
  }, duration)
}

function startDamageTest(variant, duration = 2200) {
  clearTimeout(damageTimer)
  clearTimeout(healTimer)
  clearTimeout(waterDropTimer)
  clearTimeout(fireTimer)
  clearTimeout(teleportTimer)
  clearTimeout(vignetteTimer)
  clearTimeout(streakOnTimer)
  clearTimeout(streakOffTimer)
  clearTimeout(levelUpTimer)

  clearActiveDesignGroup('heal')
  clearActiveDesignGroup('water-drop')
  clearActiveDesignGroup('fire')
  clearActiveDesignGroup('vignette')
  clearActiveDesignGroup('teleport')

  healActive.value = false
  waterDropActive.value = false
  fireActive.value = false
  teleportActive.value = false
  damageVariant.value = variant
  streaksActive.value = false
  vignetteDesign.value = 'v1'
  damageActive.value = true
  beginTestScene(duration)

  damageTimer = setTimeout(() => {
    damageActive.value = false
  }, duration)
}

function startFireTest(variant, duration = 6000) {
  clearTimeout(fireTimer)
  clearTimeout(healTimer)
  clearTimeout(waterDropTimer)
  clearTimeout(damageTimer)
  clearTimeout(teleportTimer)
  clearTimeout(vignetteTimer)
  clearTimeout(streakOnTimer)
  clearTimeout(streakOffTimer)
  clearTimeout(levelUpTimer)

  clearActiveDesignGroup('heal')
  clearActiveDesignGroup('water-drop')
  clearActiveDesignGroup('damage')
  clearActiveDesignGroup('vignette')
  clearActiveDesignGroup('teleport')

  healActive.value = false
  waterDropActive.value = false
  damageActive.value = false
  teleportActive.value = false
  fireVariant.value = variant
  streaksActive.value = false
  vignetteDesign.value = 'v1'
  fireActive.value = true
  beginTestScene(duration)

  fireTimer = setTimeout(() => {
    fireActive.value = false
  }, duration)
}

// Menge/Tempo der Strahlen je Level-Up-Szene (LS2 = Streifen, LS3 = Strahlen).
const streakOptions = computed(() => {
  switch (vignetteDesign.value) {
    case 'v3':
    case 'v10':
      return {countMin: 100, countMax: 200, durationMin: 0.7, durationMax: 7, ray: true, ramp: false}
    case 'v4':
    case 'v5':
      return {countMin: 700, countMax: 1000, durationMin: 0.3, durationMax: 1.3, ray: true, ramp: true}
    default:
      return {countMin: 30, countMax: 50, durationMin: 0.7, durationMax: 4.2, ray: false, ramp: false}
  }
})

// LS2–LS6 sind die Referenzen aus denselben Streifen-Layern.
const stageStreakLayers = computed(() => {
  const design = vignetteDesign.value

  if (design === 'v5' || design === 'v6') {
    return [
      {countMin: 700, countMax: 1000, durationMin: 0.3, durationMax: 1.3, bandMin: 30, bandMax: 70, totalMs: 5000, fadeOut: 2000, ray: true, ramp: true},
      {countMin: 30, countMax: 50, durationMin: 0.7, durationMax: 4.2, bandMin: 30, bandMax: 70, fadeOut: 2000, clearEnd: true},
      {countMin: 100, countMax: 200, durationMin: 0.7, durationMax: 7, bandMin: 30, bandMax: 70, fadeOut: 2000, clearEnd: true, ray: true}
    ]
  }

  return [{
    countMin: streakOptions.value.countMin,
    countMax: streakOptions.value.countMax,
    durationMin: streakOptions.value.durationMin,
    durationMax: streakOptions.value.durationMax,
    ray: streakOptions.value.ray,
    ramp: streakOptions.value.ramp,
    clearEnd: ['v2', 'v3', 'v10', 'v13'].includes(design),
    // Ausblenden statt hartem Abschalten (LS2/LS2-2 kurz, sonst länger).
    fadeOut: design === 'v2' || design === 'v13' ? 900 : 1500
  }]
})

// LS2–LS6: Streifen-Layer für die Bühne (gemeinsame Vignette regelt der Toggle oben).

// Kurzlegende über der Bühne: sagt, was die aktuelle Szene zeigen soll.
const stageLegend = computed(() => {
  const design = vignetteDesign.value

  if (design === 'v5') return '1 Sparkle · 2 Stripes · 3 Swim'

  return ''
})

// Testbühne: Koordinaten relativ zur Bühne für Szenen im Theater-Modus.
const stageRef = ref(null)

function stagePoint() {
  const element = stageRef.value

  if (!element) {
    return {x: 0, y: 0}
  }

  const rect = element.getBoundingClientRect()

  return {
    x: Math.round(rect.width / 2),
    y: Math.round(rect.height * 0.45)
  }
}

function placementLabel() {
  if (animationInTheater.value) {
    return label('Theater (Bühne)', 'Theater (stage)')
  }

  if (animationOverHeader.value) {
    return label('Vollbild (über Header)', 'Full view (over header)')
  }

  // Standard „Seite (unter Header)" ist bei allen gleich und entfällt im Tooltip.
  return null
}

/**
 * Platzierungszeilen für Tooltips (leer, solange die Standard-Platzierung gilt).
 *
 * @returns {string[]}
 */
function placementLines() {
  const line = placementLabel()

  return line ? [line] : []
}

/**
 * Kennzeichnet Tooltip-Zeilen, die den Button-Start markieren (fett, oben).
 *
 * @param {string} line
 * @returns {boolean}
 */
function isAtButtonTipLine(line) {
  return (
    line === label('Am Button', 'At button') ||
    line === label(
      'Startet am Design-Button (in Bühne: mittig)',
      'Starts at design button (stage: center)'
    )
  )
}

/**
 * Kennzeichnet die obere „Loop"-Markierung (kursiv).
 *
 * @param {string} line
 * @returns {boolean}
 */
function isLoopTipLine(line) {
  return line === 'Loop'
}

/**
 * Loop-Varianten der Design-Tests (für die obere Loop-Markierung).
 *
 * @param {string} key
 * @param {string} design
 * @returns {boolean}
 */
function isLoopDesign(key, design) {
  if (key === 'fire') {
    return design === 'v11'
  }

  return key === 'light-coins' && ['v4', 'v5', 'v6', 'v7', 'v8', 'v9'].includes(design)
}

/**
 * Start-Punkt für Belohnungen passend zur gewählten Platzierung:
 * Bühne = relativ zur Bühne, Vollbild = Button-Mittelpunkt oder Standard.
 *
 * @param {MouseEvent|null} event
 * @returns {{x: number, y: number}|null}
 */
function placementPoint(event = null) {
  if (animationInTheater.value) {
    return stagePoint()
  }

  return event ? buttonCenterPoint(event) : null
}

function startVignetteTest(design = 'v1') {
  const from = Math.floor(Math.random() * 14) + 1
  const to = from + Math.floor(Math.random() * 2) + 1

  clearTimeout(vignetteTimer)
  clearTimeout(streakOnTimer)
  clearTimeout(streakOffTimer)
  clearTimeout(levelUpTimer)
  clearTimeout(healTimer)
  clearTimeout(waterDropTimer)
  clearTimeout(damageTimer)
  clearTimeout(fireTimer)
  clearTimeout(teleportTimer)

  healActive.value = false
  waterDropActive.value = false
  damageActive.value = false
  fireActive.value = false
  teleportActive.value = false

  clearActiveDesignGroup('heal')
  clearActiveDesignGroup('water-drop')
  clearActiveDesignGroup('damage')
  clearActiveDesignGroup('fire')
  clearActiveDesignGroup('vignette')
  clearActiveDesignGroup('teleport')

  vignetteDesign.value = design
  streaksActive.value = false

  const showLevelUp = () => {
    const point = placementPoint()

    spawnLevelUp({
      from,
      to,
      color: levelUpColor.value,
      // LS3-2/LS2-2 nutzen das V1-Design; die Ebene regelt die Platzierung.
      design: (design === 'v10' || design === 'v13') ? 'v1' : design,
      x: point?.x,
      y: point?.y,
      surface: 'tools-test',
      tag: 'vignette'
    })
  }

  if (design === 'v5' || design === 'v6') {
    // LS5 (großes Level-Up) und LS6 (normales Level-Up): gleicher Ablauf.
    // Ab Sekunde 3 faden Strahlen aus; die gemeinsame Vignette endet mit der Szene.
    beginTestScene(3000)

    streakOnTimer = setTimeout(() => {
      streaksActive.value = true
    }, 500)

    levelUpTimer = setTimeout(showLevelUp, 3000)

    streakOffTimer = setTimeout(() => {
      streaksActive.value = false
    }, 3000)

    vignetteTimer = setTimeout(() => {
      clearTag('tools-test', 'vignette')
    }, 5000)

    return
  }

  if (['v2', 'v3', 'v4', 'v10', 'v13'].includes(design)) {
    // LS2/LS3/LS4: Strahlen nach 0,5 s, Level-Up nach 3 s.
    // LS3: 7 s Strahlen; LS4: 10 s Aufbau (3,125/6,25/12,5/25/50 %),
    // Vignette hält 10,5 s. LS2-2 (v13) nutzt exakt die LS2-Zeiten.
    const isRamp = design === 'v4'
    const isVg2 = design === 'v2' || design === 'v13'
    const streakMs = isVg2 ? 4000 : (isRamp ? 10000 : 7000)
    const holdMs = isVg2 ? VIGNETTE_HOLD_MS : (isRamp ? 10500 : 7500)

    beginTestScene(holdMs)

    streakOnTimer = setTimeout(() => {
      streaksActive.value = true
    }, 500)

    streakOffTimer = setTimeout(() => {
      streaksActive.value = false
    }, 500 + streakMs)

    levelUpTimer = setTimeout(showLevelUp, 3000)

    vignetteTimer = setTimeout(() => {
      streaksActive.value = false
    }, holdMs)

    return
  }

  beginTestScene(VIGNETTE_HOLD_MS)
  showLevelUp()
}

// Notfall-Ausstieg: Solange die gemeinsame Vignette sichtbar ist, beendet
// ein Klick/Tap irgendwo (auch auf einer hängenden Loop-Schicht) oder Esc
// die laufende Szene. Der Layer selbst feuert zusätzlich `close`.
function interruptVignetteByPointer() {
  if (sharedVignetteActive.value) {
    closeVignette()
  }
}

function interruptVignetteByKey(event) {
  if (event.key === 'Escape' && sharedVignetteActive.value) {
    event.preventDefault()
    closeVignette()
  }
}

watch(sharedVignetteActive, active => {
  if (typeof window === 'undefined') {
    return
  }

  if (active) {
    window.addEventListener('pointerdown', interruptVignetteByPointer, true)
    window.addEventListener('keydown', interruptVignetteByKey, true)
    return
  }

  window.removeEventListener('pointerdown', interruptVignetteByPointer, true)
  window.removeEventListener('keydown', interruptVignetteByKey, true)
})

function closeVignette() {
  clearTimeout(vignetteTimer)
  clearTimeout(streakOnTimer)
  clearTimeout(streakOffTimer)
  clearTimeout(levelUpTimer)
  clearTimeout(healTimer)
  clearTimeout(waterDropTimer)
  clearTimeout(damageTimer)
  clearTimeout(fireTimer)
  clearTimeout(teleportTimer)
  clearTimeout(burstTimer)
  clearTimeout(shineTimer)
  clearTimeout(lightCoinsTimer)
  clearTimeout(sceneTimer)
  sceneTimer = null
  sceneEndsAt = 0
  vignetteRunning.value = false
  streaksActive.value = false
  healActive.value = false
  waterDropActive.value = false
  damageActive.value = false
  fireActive.value = false
  teleportActive.value = false
  burstActive.value = false
  shineActive.value = false
  lightCoinsActive.value = false
  clearSurface('tools-test')
  clearAllActiveDesigns(false)
}

/**
 * Stoppt nur die Vignette-Szene (Toggle-Button der Design-Leiste).
 */
function stopVignetteDesign() {
  clearTimeout(vignetteTimer)
  clearTimeout(streakOnTimer)
  clearTimeout(streakOffTimer)
  clearTimeout(levelUpTimer)
  clearTimeout(sceneTimer)
  sceneTimer = null
  sceneEndsAt = 0
  vignetteRunning.value = false
  streaksActive.value = false
  clearTag('tools-test', 'vignette')
}

function vignetteDurationFor(design) {
  if (design === 'v5' || design === 'v6') {
    return 5000
  }

  if (design === 'v4') {
    return 10500
  }

  if (design === 'v3' || design === 'v10') {
    return 7500
  }

  return VIGNETTE_HOLD_MS
}

// Buff-Stufen je Animationsgruppe (Stufe 1→3) aus dem Katalog: Diese
// Buttons stehen in der Design-Zeile immer zuerst, danach der Rest.
const buffAnimationCodeTiers = new Map()
for (const buff of BUFF_CATALOG) {
  if (!buff?.animationCode || !buff?.animation?.kind) {
    continue
  }

  const groupKey = buff.animation.kind
  const entries = buffAnimationCodeTiers.get(groupKey) ?? []
  entries.push({code: buff.animationCode, tier: Number(buff.tier) || 0})
  buffAnimationCodeTiers.set(groupKey, entries)
}
for (const entries of buffAnimationCodeTiers.values()) {
  entries.sort((a, b) => a.tier - b.tier)
}

function orderVariantsWithBuffStagesFirst(groupKey, variants) {
  const buffEntries = buffAnimationCodeTiers.get(groupKey)

  if (!buffEntries?.length) {
    return variants
  }

  const tierByCode = new Map(buffEntries.map(entry => [entry.code, entry.tier]))

  return variants
    .map((variant, index) => ({variant, index}))
    .sort((a, b) => {
      const tierA = tierByCode.has(a.variant.code) ? tierByCode.get(a.variant.code) : null
      const tierB = tierByCode.has(b.variant.code) ? tierByCode.get(b.variant.code) : null

      if (tierA !== null && tierB !== null) {
        return tierA - tierB
      }

      if (tierA !== null) {
        return -1
      }

      if (tierB !== null) {
        return 1
      }

      return a.index - b.index
    })
    .map(entry => entry.variant)
}

/**
 * Animations-Design-Test: eine Zeile pro Belohnungstyp, jede Zeile startet
 * dieselbe Animation wie der große Button (V1 = aktueller Stand). Neue
 * Design-Versionen bekommen einfach einen weiteren Code (z. B. `LU1-2`).
 * Buff-Stufen 1–3 stehen pro Zeile immer zuerst.
 */
const animationDesignGroups = computed(() => [
  {key: 'xp', title: label('XP', 'XP'), variants: [{code: 'XP1', design: 'v1'}, {code: 'XP1-2', design: 'v3'}, {code: 'XP4', design: 'v4'}, {code: 'XP5', design: 'v5'}, {code: 'XP6', design: 'v6'}]},
  {key: 'mastery', title: label('Mastery', 'Mastery'), variants: [{code: 'MP1', design: 'v1'}, {code: 'MP1-2', design: 'v3'}]},
  {key: 'skill-level', title: label('Skill-Level', 'Skill level'), variants: [{code: 'SL1', design: 'v1'}]},
  {key: 'profile-level', title: label('Level-Up', 'Level up'), variants: [{code: 'LU1', design: 'v1'}, {code: 'LU1-2', design: 'v17'}, {code: 'LU1-3', design: 'v2'}, {code: 'LU1-2-2', design: 'v18'}, {code: 'LU1-2-3', design: 'v19'}, {code: 'LU1-2-4', design: 'v20'}]},
  {key: 'vignette', title: label('Level-Up-Szene', 'Level up scene'), variants: [
    {code: 'LS1', design: 'v1'},
    {code: 'LS2', design: 'v2'},
    {code: 'LS2-2', design: 'v13'},
    {code: 'LS3', design: 'v3'},
    {code: 'LS3-2', design: 'v10'},
    {code: 'LS4', design: 'v4'},
    {code: 'LS5', design: 'v5'},
    {code: 'LS6', design: 'v6'}
  ]},
  {key: 'skill-mastered', title: label('Gemeistert', 'Mastered'), variants: [{code: 'GM1', design: 'v1'}, {code: 'GM2', design: 'v2'}]},
  {key: 'heal', title: label('Heal', 'Heal'), variants: [
    {code: 'HE1', design: 'v1'},
    {code: 'HE2', design: 'v11'},
    {code: 'HE1+2', design: 'v12'},
    {code: 'HE2-2', design: 'v2'},
    {code: 'HE2-3', design: 'v5'},
    {code: 'HE2-4', design: 'v13'},
    {code: 'HE2-5', design: 'v14'},
    {code: 'HE2-6', design: 'v17'},
    {code: 'HE3', design: 'v3'},
    {code: 'HE3-2', design: 'v9'},
    {code: 'HE4', design: 'v4'},
    {code: 'HE5', design: 'v6'},
    {code: 'HE6', design: 'v7'},
    {code: 'HE6-2', design: 'v15'},
    {code: 'HE7', design: 'v8'}
  ]},
  {key: 'water-drop', title: label('Wassertropfen', 'Water drops'), variants: [
    {code: 'WD1', design: 'v1'},
    {code: 'WD2', design: 'v2'},
    {code: 'WD3', design: 'v3'}
  ]},
  {key: 'damage', title: label('Damage', 'Damage'), variants: [
    {code: 'DM-R1', design: 'v1'},
    {code: 'DM-R2', design: 'v6'},
    {code: 'DM-R3', design: 'v11'},
    {code: 'DM-R4', design: 'v12'},
    {code: 'DM-R2-F1', design: 'v19'},
    {code: 'DM-F2', design: 'v2'},
    {code: 'DM-F3', design: 'v16'},
    {code: 'DM3', design: 'v3'},
    {code: 'DM3-2', design: 'v8'},
    {code: 'DM3-3', design: 'v9'},
    {code: 'DM3-3-2', design: 'v17'},
    {code: 'DM3-3-3', design: 'v18'},
    {code: 'DM3-3-4', design: 'v20'},
    {code: 'DM3-3-5', design: 'v21'},
    {code: 'DM3-4', design: 'v14'},
    {code: 'DM3-4-2', design: 'v22'},
    {code: 'DM4', design: 'v4'},
    {code: 'DM5', design: 'v5'},
    {code: 'DM6', design: 'v7'},
    {code: 'DM6-2', design: 'v15'}
  ]},
  {key: 'fire', title: label('Fire / Buff', 'Fire / Buff'), variants: [
    {code: 'FI1', design: 'v1'},
    {code: 'FI2', design: 'v2'},
    {code: 'FI1+2', design: 'v4'},
    {code: 'FI3', design: 'v3'},
    {code: 'FI3-2', design: 'v5'},
    {code: 'FI3-3', design: 'v6'},
    {code: 'FI3-4', design: 'v7'},
    {code: 'FI3-2-2', design: 'v8'},
    {code: 'FI3-2', design: 'v11'},
    {code: 'FI3-5', design: 'v9'},
    {code: 'FI3-6', design: 'v10'}
  ]},
  {key: 'shine', title: label('Shine', 'Shine'), variants: [{code: 'SH1', design: 'v1'}, {code: 'SH2', design: 'v2'}, {code: 'SH3', design: 'v3'}, {code: 'SH3-2', design: 'v4'}]},
  {key: 'light-coins', title: label('Light Coins', 'Light Coins'), variants: [{code: 'LC1', design: 'v4'}, {code: 'LC1-2', design: 'v5'}, {code: 'LC1-3', design: 'v6'}, {code: 'LC1-4', design: 'v7'}, {code: 'LC1-5', design: 'v8'}, {code: 'LC1-6', design: 'v9'}]},
  {key: 'teleport', title: label('Teleport', 'Teleport'), variants: [{code: 'TP1', design: 'v1'}, {code: 'TP2', design: 'v2'}, {code: 'TP3', design: 'v3'}]}
].map(group => ({
  ...group,
  variants: orderVariantsWithBuffStagesFirst(group.key, group.variants)
})))

// Buff-Konzepte nach Gefühl (nicht nach Aktion): sieben Einträge zum
// Nachschlagen unter den Animationsdesign-Buttons. Auslöser/Stufen sind
// Vorschläge für die spätere Buff-Engine, noch nicht im Katalog aktiv.
const buffConcepts = computed(() => [
  {
    id: 'fire',
    effect: label('Feuer', 'Fire'),
    name: label('In Flammen', 'Ablaze'),
    icon: 'mdi-fire',
    accent: '#ff7a00',
    stages: [
      {stage: label('Stufe 1', 'Stage 1'), trigger: label('1 Min / 10 Reps (≤ 3 Min)', '1 min / 10 reps (≤ 3 min)'), length: label('15 Min', '15 min')},
      {stage: label('Stufe 2', 'Stage 2'), trigger: label('10 Min / 50 Reps', '10 min / 50 reps'), length: label('30 Min', '30 min')},
      {stage: label('Stufe 3', 'Stage 3'), trigger: label('30 Min / 100 Reps', '30 min / 100 reps'), length: label('60 Min', '60 min')}
    ],
    specialRule: [
      label('Nur die letzten 60 Min zählen – ältere Bewegung fällt raus', 'Only the last 60 min count – older movement drops out'),
      label('Pause > 10 Min → setzt Fortschritt zurück', 'Break > 10 min → resets progress')
    ],
    trigger: [
      label('Anstrengen', 'Effort'),
      label('Bewegung: Workout, Radfahren, zügiger Spaziergang', 'Movement: workout, cycling, brisk walk')
    ],
    buff: [
      label('Workout verlängert/refresht den Buff', 'Workout extends/refreshes the buff'),
      label('Multipliziert Workout-XP & -Mastery; Wissen bleibt unberührt', 'Multiplies workout XP & Mastery; knowledge is unaffected')
    ]
  },
  {
    id: 'heal',
    effect: label('Heilung', 'Heal'),
    name: label('Regeneration', 'Regeneration'),
    icon: 'mdi-heart-pulse',
    accent: '#4ade80',
    stages: [
      {stage: label('Stufe 1', 'Stage 1'), trigger: label('5 % Tageskalorien (≈ 200 kcal)', '5 % daily calories (≈ 200 kcal)'), length: label('45 Min', '45 min')},
      {stage: label('Stufe 2', 'Stage 2'), trigger: label('15 % Tageskalorien', '15 % daily calories'), length: label('90 Min', '90 min')},
      {stage: label('Stufe 3', 'Stage 3'), trigger: label('30 % Tageskalorien (≈ 600–700 kcal)', '30 % daily calories (≈ 600–700 kcal)'), length: label('3 h', '3 h')}
    ],
    specialRule: [
      label('Workout ≥ 10 Min gibt aktiver Heilung +1 Stufe (max. 1×/Tag, Deckel Stufe 3)', 'Workout ≥ 10 min gives active heal +1 stage (max. 1×/day, cap stage 3)'),
      label('Nächste Mahlzeit refresh/verlängert; Makro-Balance erstmal raus', 'Next meal refreshes/extends; no macro balance for now')
    ],
    trigger: [
      label('Versorgen: Ernährungstracker, Mahlzeiten nicht bewerten', 'Care: nutrition tracker, never judge meals'),
      label('Essen, Wasser trinken, Schlaf, Pause, frische Luft', 'Food, drinking water, sleep, a break, fresh air')
    ],
    buff: [
      label('HUD-Tooltip: „1 × 200 kcal“ / „1 × 10 min Workout (gestapelt)“', 'HUD tooltip: “1 × 200 kcal” / “1 × 10 min workout (stacked)”')
    ]
  },
  {
    id: 'damage',
    effect: label('Schaden (Debuff)', 'Damage (debuff)'),
    name: label('Erschöpfung', 'Exhaustion'),
    icon: 'mdi-flash',
    accent: '#e64a19',
    stages: [
      {stage: label('Stufe 1', 'Stage 1'), trigger: label('Schlaf < 6 h / Sitzen 2 h / keine richtige Mahlzeit > 5 h', 'Sleep < 6 h / sitting 2 h / no proper meal > 5 h'), length: label('30 Min', '30 min')},
      {stage: label('Stufe 2', 'Stage 2'), trigger: label('Schlaf < 4 h / Sitzen 4 h / keine richtige Mahlzeit > 8 h', 'Sleep < 4 h / sitting 4 h / no proper meal > 8 h'), length: label('60 Min', '60 min')},
      {stage: label('Stufe 3', 'Stage 3'), trigger: label('Schlaf < 2 h / Sitzen 8 h', 'Sleep < 2 h / sitting 8 h'), length: label('2 h', '2 h')}
    ],
    specialRule: [
      label('Höchste Quelle zählt (nicht addiert)', 'Highest source counts (not added)'),
      label('Heilung senkt Erschöpfung um 1 Stufe', 'Healing lowers exhaustion by 1 stage'),
      label('Mahlzeit = ≥ 20 % des Tages-Kalorienziels, Einträge in 60 Min zusammengerechnet', 'Proper meal = ≥ 20 % of daily calorie target, entries within 60 min combined'),
      label('Hunger allein max. Stufe 2; zählt nur bei heutigem Ernährungstracking', 'Hunger alone max. stage 2; only counts with nutrition tracking today'),
      label('Snack < 20 % pausiert Timer nur 30 Min', 'Snack < 20 % pauses timer only 30 min'),
      label('Erneuter Trigger verlängert; guter Schlaf entfernt', 'New trigger extends; good sleep removes')
    ],
    trigger: [
      label('Vernachlässigung', 'Neglect'),
      label('Zu wenig Schlaf, stundenlang sitzen, lange ohne Pause am Bildschirm', 'Too little sleep, hours of sitting, long screen time without a break'),
      label('Lange nichts gegessen', 'Long without food'),
      label('Sanft; bestraft weder ausgelassene Workouts noch Essen', 'Gentle; never punishes skipped workouts or food')
    ],
    buff: [
      label('HUD-Tooltip zeigt Trigger-Historie, z. B. „Sitzen 2 h“ / „Schlaf < 4 h“', 'HUD tooltip shows trigger history, e.g. “Sitting 2 h” / “Sleep < 4 h”')
    ]
  },
  {
    id: 'focus',
    effect: label('Fokus', 'Focus'),
    name: label('Klarer Kopf', 'Clear Mind'),
    icon: 'mdi-circle-double',
    accent: '#38bdf8',
    stages: [
      {stage: label('Stufe 1', 'Stage 1'), trigger: label('1 Min konzentriert', '1 min focused'), length: label('noch offen', 'open')},
      {stage: label('Stufe 2', 'Stage 2'), trigger: label('10 Min konzentriert', '10 min focused'), length: label('noch offen', 'open')},
      {stage: label('Stufe 3', 'Stage 3'), trigger: label('30 Min konzentriert', '30 min focused'), length: label('noch offen', 'open')}
    ],
    trigger: [
      label('Konzentriert lernen oder arbeiten', 'Focused learning or working'),
      label('Blaue, ruhige Ringe', 'Calm blue rings')
    ],
    buff: [
      label('Dauer und konkreter Effekt noch offen', 'Duration and concrete effect still open')
    ]
  },
  {
    id: 'rested',
    effect: label('Ausgeruht', 'Rested'),
    name: label('Erholungsbonus', 'Recovery Bonus'),
    icon: 'mdi-weather-night',
    accent: '#a78bfa',
    stages: null,
    trigger: [
      label('Gut geschlafen (Schlafziel erreicht)', 'Slept well (sleep goal reached)'),
      label('Mondschein wie der WoW-Erholungsbonus', 'Moonlight like the WoW rested bonus')
    ],
    buff: [
      label('Der nächste Buff zählt stärker', 'The next buff counts stronger')
    ]
  },
  {
    id: 'group',
    effect: label('Gruppenbuff', 'Group buff'),
    name: label('Gemeinschaft', 'Togetherness'),
    icon: 'mdi-account-group-outline',
    accent: '#fbbf24',
    stages: null,
    trigger: [
      label('Sport oder Zeit mit Freunden', 'Sports or time with friends')
    ],
    buff: [
      label('Goldene Aura', 'Golden aura')
    ]
  },
  {
    id: 'luck',
    effect: label('Glück', 'Luck'),
    name: label('Glückssträhne', 'Lucky Streak'),
    icon: 'mdi-circle-multiple-outline',
    accent: '#ffd166',
    stages: [
      {stage: label('Stufe 1', 'Stage 1'), trigger: label('3 Tage Streak', '3-day streak'), length: label('bis Strähne endet', 'until streak ends')},
      {stage: label('Stufe 2', 'Stage 2'), trigger: label('7 Tage Streak', '7-day streak'), length: label('bis Strähne endet', 'until streak ends')},
      {stage: label('Stufe 3', 'Stage 3'), trigger: label('30 Tage Streak', '30-day streak'), length: label('bis Strähne endet', 'until streak ends')}
    ],
    trigger: [
      label('Dranbleiben: Streaks, Level-up, ein lang aufgeschobenes To-do erledigt', 'Consistency: streaks, level-up, finishing a long-postponed to-do')
    ],
    buff: [
      label('Belohnung für Dranbleiben; kein Verbrauch', 'Reward for consistency; no consumption')
    ]
  }
])

// Icon-Kandidaten für die Icon-Test-Sektion (alle gegen die MDI-7-Glyphen
// geprüft); pro Animationsdesign-Typ eine Zeile zum Vergleichen für Buffs.
const ICON_TEST_ICONS = {
  xp: [
    'mdi-star-four-points', 'mdi-star-four-points-outline', 'mdi-star-shooting',
    'mdi-star-shooting-outline', 'mdi-star', 'mdi-star-outline', 'mdi-creation',
    'mdi-auto-fix', 'mdi-flare', 'mdi-lightning-bolt', 'mdi-lightning-bolt-outline',
    'mdi-chart-line', 'mdi-trending-up', 'mdi-arrow-up-bold', 'mdi-hexagon-multiple',
    'mdi-hexagon-multiple-outline', 'mdi-circle-multiple', 'mdi-circle-multiple-outline',
    'mdi-shimmer', 'mdi-led-on', 'mdi-cube-outline', 'mdi-firework'
  ],
  mastery: [
    'mdi-dumbbell', 'mdi-weight-lifter', 'mdi-arm-flex', 'mdi-arm-flex-outline',
    'mdi-medal', 'mdi-medal-outline', 'mdi-trophy', 'mdi-trophy-outline', 'mdi-crown',
    'mdi-crown-outline', 'mdi-sword', 'mdi-shield-star', 'mdi-shield-star-outline',
    'mdi-lightning-bolt', 'mdi-fire', 'mdi-brain', 'mdi-head-snowflake', 'mdi-weight',
    'mdi-weight-kilogram', 'mdi-gauge'
  ],
  'skill-level': [
    'mdi-arrow-up-bold-circle', 'mdi-arrow-up-bold-circle-outline', 'mdi-arrow-up-bold',
    'mdi-chevron-double-up', 'mdi-chevron-triple-up', 'mdi-stairs-up', 'mdi-ladder',
    'mdi-signal', 'mdi-rocket-launch', 'mdi-rocket-launch-outline', 'mdi-trending-up',
    'mdi-cube', 'mdi-hexagon', 'mdi-star-circle', 'mdi-star-circle-outline',
    'mdi-arrow-up-circle', 'mdi-arrow-up-circle-outline', 'mdi-arrow-up-bold-hexagon-outline',
    'mdi-arrow-up-bold-outline', 'mdi-chevron-up', 'mdi-sort-ascending'
  ],
  'profile-level': [
    'mdi-trophy', 'mdi-trophy-outline', 'mdi-trophy-variant', 'mdi-trophy-variant-outline',
    'mdi-trophy-award', 'mdi-crown', 'mdi-crown-outline', 'mdi-account-star',
    'mdi-account-star-outline', 'mdi-account-arrow-up', 'mdi-account-arrow-up-outline',
    'mdi-arrow-up-bold', 'mdi-chevron-double-up', 'mdi-chevron-triple-up',
    'mdi-chart-timeline-variant', 'mdi-chart-timeline-variant-shimmer', 'mdi-creation',
    'mdi-medal', 'mdi-medal-outline', 'mdi-chevron-up-box', 'mdi-chevron-up-box-outline',
    'mdi-pentagon', 'mdi-hexagon', 'mdi-star-four-points'
  ],
  'skill-mastered': [
    'mdi-crown', 'mdi-crown-outline', 'mdi-crown-circle', 'mdi-crown-circle-outline',
    'mdi-medal', 'mdi-medal-outline', 'mdi-trophy', 'mdi-trophy-outline', 'mdi-star',
    'mdi-star-outline', 'mdi-star-four-points', 'mdi-seal', 'mdi-seal-variant',
    'mdi-shield-star', 'mdi-shield-star-outline', 'mdi-diamond-stone', 'mdi-diamond',
    'mdi-diamond-outline', 'mdi-certificate', 'mdi-certificate-outline', 'mdi-check-decagram',
    'mdi-check-decagram-outline', 'mdi-hexagon-multiple'
  ],
  vignette: [
    'mdi-weather-night', 'mdi-weather-night-partly-cloudy', 'mdi-weather-sunset',
    'mdi-weather-sunset-down', 'mdi-weather-sunset-up', 'mdi-weather-sunny',
    'mdi-weather-cloudy', 'mdi-moon-waning-crescent', 'mdi-moon-full', 'mdi-circle-half-full',
    'mdi-contrast', 'mdi-contrast-box', 'mdi-contrast-circle', 'mdi-theater',
    'mdi-drama-masks', 'mdi-creation', 'mdi-flash', 'mdi-flash-outline', 'mdi-spotlight',
    'mdi-spotlight-beam', 'mdi-lightbulb-on', 'mdi-lightbulb-on-outline', 'mdi-brightness-6'
  ],
  'water-drop': [
    'mdi-water', 'mdi-water-outline', 'mdi-waves', 'mdi-wave', 'mdi-water-pump',
    'mdi-water-well', 'mdi-water-opacity', 'mdi-waveform', 'mdi-pool',
    'mdi-droplet', 'mdi-droplet-outline', 'mdi-water-percent', 'mdi-ripple'
  ],
  heal: [
    'mdi-heart-pulse', 'mdi-heart-plus', 'mdi-heart-plus-outline', 'mdi-heart',
    'mdi-heart-outline', 'mdi-medical-bag', 'mdi-hand-heart', 'mdi-hand-heart-outline',
    'mdi-plus-circle', 'mdi-plus-circle-outline', 'mdi-bottle-tonic', 'mdi-bottle-tonic-plus',
    'mdi-pill', 'mdi-iv-bag', 'mdi-spa', 'mdi-spa-outline', 'mdi-water', 'mdi-water-outline',
    'mdi-leaf', 'mdi-weather-sunny', 'mdi-hospital-box', 'mdi-hospital-box-outline'
  ],
  damage: [
    'mdi-flash', 'mdi-flash-outline', 'mdi-flash-alert', 'mdi-flash-alert-outline',
    'mdi-lightning-bolt', 'mdi-lightning-bolt-outline', 'mdi-sword', 'mdi-sword-cross',
    'mdi-knife-military', 'mdi-axe', 'mdi-hammer', 'mdi-fire-alert', 'mdi-alert',
    'mdi-alert-outline', 'mdi-skull', 'mdi-skull-outline', 'mdi-skull-crossbones',
    'mdi-skull-crossbones-outline', 'mdi-bomb', 'mdi-image-broken-variant'
  ],
  fire: [
    'mdi-fire', 'mdi-fire-circle', 'mdi-fire-alert', 'mdi-firework', 'mdi-campfire',
    'mdi-candle', 'mdi-weather-sunny', 'mdi-weather-sunset', 'mdi-spa', 'mdi-flare',
    'mdi-fireplace', 'mdi-torch', 'mdi-flash', 'mdi-lightning-bolt', 'mdi-weather-lightning'
  ],
  shine: [
    'mdi-white-balance-sunny', 'mdi-weather-sunny', 'mdi-weather-sunset',
    'mdi-weather-sunset-up', 'mdi-brightness-5', 'mdi-brightness-7', 'mdi-brightness-auto',
    'mdi-lightbulb-on', 'mdi-lightbulb-on-outline', 'mdi-flare', 'mdi-star-four-points',
    'mdi-star-four-points-outline', 'mdi-creation', 'mdi-shimmer', 'mdi-circle-opacity',
    'mdi-opacity', 'mdi-flash', 'mdi-flash-outline', 'mdi-spotlight', 'mdi-spotlight-beam',
    'mdi-lamp', 'mdi-lightning-bolt', 'mdi-sun-wireless', 'mdi-sun-wireless-outline'
  ],
  'light-coins': [
    'mdi-circle-multiple', 'mdi-circle-multiple-outline', 'mdi-circle-slice-8',
    'mdi-circle-slice-6', 'mdi-circle-slice-4', 'mdi-circle-slice-2', 'mdi-circle-slice-1',
    'mdi-circle-double', 'mdi-currency-usd', 'mdi-cash', 'mdi-cash-multiple', 'mdi-cash-100',
    'mdi-gold', 'mdi-diamond-stone', 'mdi-diamond', 'mdi-diamond-outline', 'mdi-star-circle',
    'mdi-star-circle-outline', 'mdi-shimmer', 'mdi-circle-outline'
  ],
  teleport: [
    'mdi-weather-hurricane', 'mdi-rotate-3d-variant', 'mdi-weather-tornado', 'mdi-cached', 'mdi-sync',
    'mdi-sync-circle', 'mdi-rotate-right', 'mdi-rotate-left', 'mdi-earth', 'mdi-pinwheel',
    'mdi-pinwheel-outline', 'mdi-orbit', 'mdi-atom', 'mdi-atom-variant', 'mdi-flash',
    'mdi-flash-outline', 'mdi-lightning-bolt', 'mdi-star-four-points', 'mdi-creation',
    'mdi-vector-circle', 'mdi-rotate-360', 'mdi-gate', 'mdi-door-open', 'mdi-weather-windy',
    'mdi-weather-windy-variant'
  ]
}

const EXTRA_ICON_TEST_GROUPS = computed(() => [
  {
    key: 'toolbar-filter',
    title: label('Toolbar · Filter / Sortierung / Hervorhebung', 'Toolbar · filter / sort / highlight'),
    icons: [
      'mdi-filter-variant', 'mdi-filter-outline', 'mdi-filter-menu', 'mdi-filter-remove-outline',
      'mdi-sort-ascending', 'mdi-sort-descending', 'mdi-sort-alphabetical-ascending',
      'mdi-sort-alphabetical-descending', 'mdi-sort-numeric-ascending', 'mdi-tune',
      'mdi-tune-variant', 'mdi-magnify', 'mdi-close-circle-outline', 'mdi-eye-outline',
      'mdi-eye-off-outline', 'mdi-palette-outline', '🔍', '🎯', '⭐'
    ]
  },
  {
    key: 'toolbar-layout',
    title: label('Toolbar · Layout & Ansicht', 'Toolbar · layout & view'),
    icons: [
      'mdi-view-grid-outline', 'mdi-view-list-outline', 'mdi-view-dashboard-outline',
      'mdi-dock-left', 'mdi-dock-right', 'mdi-panel-left', 'mdi-panel-right',
      'mdi-arrow-expand-horizontal', 'mdi-arrow-collapse-horizontal', 'mdi-fullscreen',
      'mdi-fullscreen-exit', 'mdi-drag-horizontal-variant', 'mdi-chevron-down',
      'mdi-chevron-right', 'mdi-open-in-new', 'mdi-dock-bottom', '🧩', '📐', '🖼️'
    ]
  },
  {
    key: 'toolbar-state',
    title: label('Toolbar · Edit / View / Lock / Select', 'Toolbar · edit / view / lock / select'),
    icons: [
      'mdi-pencil-outline', 'mdi-eye-outline', 'mdi-eye-off-outline', 'mdi-lock-outline',
      'mdi-lock-open-variant-outline', 'mdi-sort-variant-lock', 'mdi-sort-variant-lock-open',
      'mdi-checkbox-marked-outline', 'mdi-checkbox-blank-outline',
      'mdi-checkbox-multiple-marked-outline', 'mdi-checkbox-multiple-blank-outline',
      'mdi-checkbox-intermediate', 'mdi-select-all', 'mdi-select-multiple',
      'mdi-cursor-default-click-outline', 'mdi-play-circle-outline', 'mdi-stop-circle-outline',
      'mdi-delete-outline', 'mdi-plus', 'mdi-minus', 'mdi-content-save-outline',
      'mdi-cog-outline', 'mdi-dots-vertical', 'mdi-repeat', 'mdi-counter',
      '✏️', '👁️', '🔒', '🔓', '✅', '☑️'
    ]
  },
  {
    key: 'toolbar-domains',
    title: label('Bereiche · Buffs / Skilltree / Training / Statistik', 'Areas · buffs / skilltree / training / stats'),
    icons: [
      'mdi-widgets-outline', 'mdi-fire', 'mdi-heart-pulse', 'mdi-flash',
      'mdi-circle-multiple-outline', 'mdi-brain', 'mdi-dumbbell', 'mdi-weight-lifter',
      'mdi-run', 'mdi-bike', 'mdi-chart-line', 'mdi-chart-bar', 'mdi-chart-pie',
      'mdi-trophy-outline', 'mdi-star-four-points-outline', 'mdi-account-star-outline',
      'mdi-moon-waning-crescent', 'mdi-calendar-week-outline', 'mdi-clipboard-list-outline',
      'mdi-shape-outline', 'mdi-check-circle-outline', 'mdi-help-circle-outline',
      'mdi-help-circle', 'mdi-text-box-outline', 'mdi-history', 'mdi-weather-night',
      '🧠', '💪', '🏃', '📊', '🏆', '🔥', '💚', '⚡', '🌙', '📅'
    ]
  },

  {
    key: 'skilltree-expand-one-level',
    title: label('Skilltree · Eine Ebene ausklappen', 'Skilltree · Expand one level'),
    icons: [
      'mdi-chevron-down', 'mdi-chevron-double-down', 'mdi-chevron-triple-down',
      'mdi-chevron-down-circle-outline', 'mdi-chevron-down-box-outline', 'mdi-menu-down',
      'mdi-menu-down-outline', 'mdi-arrow-down-bold', 'mdi-arrow-down-bold-outline',
      'mdi-arrow-down-bold-circle-outline', 'mdi-arrow-down-thin', 'mdi-arrow-down-box',
      'mdi-arrow-down-drop-circle-outline', 'mdi-arrow-expand-down', 'mdi-format-indent-increase',
      'mdi-subdirectory-arrow-right', 'mdi-stairs-down', 'mdi-plus-box-outline',
      'mdi-plus-circle-outline', 'mdi-tray-arrow-down'
    ]
  },
  {
    key: 'skilltree-expand-branch-keep-folded',
    title: label(
      'Skilltree · Ganzer Zweig (außer manuell zugeklappte)',
      'Skilltree · Whole branch (except manually folded)'
    ),
    icons: [
      'mdi-source-branch', 'mdi-source-branch-plus', 'mdi-source-branch-check',
      'mdi-source-branch-refresh', 'mdi-file-tree', 'mdi-file-tree-outline',
      'mdi-family-tree', 'mdi-tree', 'mdi-tree-outline', 'mdi-sitemap', 'mdi-sitemap-outline',
      'mdi-graph-outline', 'mdi-chart-tree', 'mdi-relation-one-to-many',
      'mdi-relation-many-to-many', 'mdi-folder-open', 'mdi-folder-open-outline',
      'mdi-filter-variant', 'mdi-filter-check-outline', 'mdi-filter-remove-outline',
      'mdi-chevron-double-down', 'mdi-unfold-more-vertical', 'mdi-layers-outline',
      'mdi-layers-triple-outline'
    ]
  },
  {
    key: 'skilltree-expand-branch',
    title: label('Skilltree · Ganzen Zweig ausklappen', 'Skilltree · Expand whole branch'),
    icons: [
      'mdi-arrow-expand-vertical', 'mdi-arrow-expand-all', 'mdi-expand-all',
      'mdi-expand-all-outline', 'mdi-unfold-more-vertical', 'mdi-unfold-more-horizontal',
      'mdi-source-branch-plus', 'mdi-source-branch', 'mdi-file-tree', 'mdi-file-tree-outline',
      'mdi-family-tree', 'mdi-sitemap', 'mdi-sitemap-outline', 'mdi-tree', 'mdi-tree-outline',
      'mdi-chart-tree', 'mdi-graph-outline', 'mdi-folder-open-outline',
      'mdi-layers-triple-outline', 'mdi-set-all', 'mdi-arrow-split-vertical'
    ]
  },
  {
    key: 'skilltree-expand-tree',
    title: label('Skilltree · Ganzen Tree ausklappen', 'Skilltree · Expand whole tree'),
    icons: [
      'mdi-file-tree', 'mdi-file-tree-outline', 'mdi-family-tree', 'mdi-sitemap',
      'mdi-sitemap-outline', 'mdi-tree', 'mdi-tree-outline', 'mdi-forest', 'mdi-forest-outline',
      'mdi-pine-tree', 'mdi-pine-tree-variant', 'mdi-expand-all', 'mdi-expand-all-outline',
      'mdi-arrow-expand-all', 'mdi-unfold-more-vertical', 'mdi-unfold-more-horizontal',
      'mdi-source-branch', 'mdi-graph-outline', 'mdi-chart-tree', 'mdi-relation-many-to-many',
      'mdi-layers-triple-outline', 'mdi-folder-multiple-outline'
    ]
  }
])

const iconTestGroups = computed(() => [
  ...animationDesignGroups.value.map(group => ({
    key: group.key,
    title: group.title,
    icons: ICON_TEST_ICONS[group.key] ?? []
  })),
  ...EXTRA_ICON_TEST_GROUPS.value
])

/**
 * Secondary-Markierung für besondere Design-Buttons: `DM3-4`, `FI1+2`
 * (Fire-Overlay-Mix), `LS2` und `HE5`. Alle anderen bleiben dunkelgrau;
 * Primary bleibt den aktiven Animationen vorbehalten.
 *
 * @param {string} key
 * @param {{code: string, design: string}} variant
 * @returns {boolean}
 */
function isSecondaryDesign(key, variant) {
  return (
    (key === 'damage' && variant?.design === 'v14') ||
    (key === 'fire' && variant?.design === 'v4') ||
    (key === 'vignette' && variant?.design === 'v2') ||
    (key === 'heal' && variant?.design === 'v6')
  )
}

/**
 * Bausteine der Belohnungsanimationen (XP, Mastery, Stufe, Level, Gemeistert).
 *
 * @param {string} key
 * @returns {string[]}
 */
function rewardLines(key) {
  if (key === 'xp') {
    return [label('Zahl +XP', '+XP number'), 'Glow', label('Funken', 'Sparkles')]
  }

  if (key === 'mastery') {
    return [label('Zahl +Mastery', '+Mastery number'), 'Glow', label('Funken', 'Sparkles')]
  }

  if (key === 'skill-level') {
    return [
      label('Level', 'Level'),
      'Glow',
      label('Ringe (wachsend)', 'Rings (growing)'),
      label('Funken', 'Sparkles')
    ]
  }

  if (key === 'profile-level') {
    return [
      label('Level rollt', 'Level rolls'),
      'Flash',
      'Glow',
      label('Ringe (wachsend)', 'Rings (growing)')
    ]
  }

  if (key === 'skill-mastered') {
    return [
      label('Gemeistert', 'Mastered'),
      'Glow',
      label('Ringe (wachsend)', 'Rings (growing)'),
      label('Funken', 'Sparkles')
    ]
  }

  return []
}

/**
 * Tooltip-Inhalt je Design-Button.
 *
 * @param {string} key
 * @param {{code: string, design: string}} variant
 * @returns {string[]}
 */
function variantDetails(key, variant) {
  const design = variant?.design ?? 'v1'
  const lines = []

  if (isBuffAnimationCode(variant?.code)) {
    lines.push(label('Auf Buffs-Seite verwendet', 'Used on Buffs page'))
  }

  if ((key === 'xp' || key === 'mastery') && design === 'v3') {
    lines.push(label(
      'Startet am Design-Button (in Bühne: mittig)',
      'Starts at design button (stage: center)'
    ))
  }

  if (isLoopDesign(key, design)) {
    lines.push(label('Loop', 'Loop'))
  }

  lines.push(...placementLines())

  if (['xp', 'mastery', 'skill-level', 'profile-level', 'skill-mastered'].includes(key)) {
    const extra = []

    if (key === 'profile-level') {
      if (design === 'v17') {
        extra.push(label(
          'Mittelgroß (zwischen LU1 und LU1-3)',
          'Medium size (between LU1 and LU1-3)'
        ))
      }

      if (design === 'v2') {
        extra.push(label('Groß (füllt das Bild)', 'Large (fills screen)'))
      }

      if (design === 'v18') {
        extra.push(label(
          'Bubble nur beim Zahlenwechsel',
          'Bubble only on number change'
        ))
      }

      if (design === 'v19') {
        extra.push(label(
          'Ganze Level-Zeile bubbled',
          'Whole Level line bubbles'
        ))
      }

      if (design === 'v20') {
        extra.push(label(
          'Label fadet langsam ein, mehr Anticipation',
          'Label fades in slowly, more anticipation'
        ))
      }
    }

    if (key === 'xp' && ['v4', 'v5', 'v6'].includes(design)) {
      extra.push(label('Sterne expandieren', 'Stars expand'), 'Glow')

      if (design === 'v5' || design === 'v6') {
        extra.push(label(
          'Vignette-Flash 0,3 / 0,1 / 1,7 s',
          'Vignette flash 0.3 / 0.1 / 1.7 s'
        ))
      }

      if (design === 'v6') {
        extra.push(label('Partikel steigen (schwanken)', 'Rising particles (sway)'))
      }
    }

    return [...lines, ...rewardLines(key), ...extra]
  }

  if (key === 'vignette') {
    const map = {
      v1: [label('Level-Up', 'Level up')],
      v2: [label('Streifen', 'Stripes')],
      v3: [label('Strahlen', 'Rays')],
      v4: [label('Strahlen + Aufbau', 'Rays + build-up')],
      v5: [label('Strahlen', 'Rays'), label('Streifen', 'Stripes'), label('Schwimmen', 'Swim')],
      v6: [label('Strahlen', 'Rays'), label('Streifen', 'Stripes'), label('Schwimmen', 'Swim')],
      v10: [label('Strahlen', 'Rays')],
      v13: [label('Streifen', 'Stripes')]
    }

    return [...lines, ...(map[design] ?? [])]
  }

  if (key === 'water-drop') {
    const map = {
      v1: [
        label('Einzelwurf', 'Single drop'),
        label('ruhige, konzentrische Ringe', 'calm concentric rings'),
        label('heller Kamm + dunkler Trog', 'bright crest + dark trough'),
        label('exakt runde Ringe', 'perfectly round rings')
      ],
      v2: [
        label('Doppelschlag', 'Double impact'),
        label('zwei versetzte Ringfamilien', 'two staggered ring families'),
        label('Abpraller mit Echo', 'bounce with echo'),
        label('überlappende Wellen', 'overlapping waves')
      ],
      v3: [
        label('Tropfenregen', 'Drop rain'),
        label('Hauptwelle + kleine Einschläge', 'main wave + small impacts'),
        label('mehrere Ringgruppen verteilt', 'several ring groups spread out'),
        label('zeitversetzt, schnell ausklingend', 'staggered, fading fast')
      ]
    }

    return [...lines, ...(map[design] ?? [])]
  }

  if (key === 'heal') {
    const map = {
      v1: [label('Neon-Grün', 'Neon green'), label('fallende Sporen', 'falling motes'), label('weicher Glow', 'soft glow')],
      v12: [label('Neon-Grün + Wasser-Grün', 'Neon green + water green'), label('fallende Sporen kombiniert', 'combined falling motes'), label('nur Partikel', 'particles only')],
      v2: [label('Bänder', 'Bands'), label('Wasser-Grün', 'Water green'), label('Sporen', 'Motes'), label('ease-in-out (sanft)', 'ease-in-out (soft)')],
      v13: [label('Lichtstrahlen (oben verankert)', 'Light rays (top anchored)'), label('werden länger', 'grow longer'), label('langsam fast vertikal', 'slowly near vertical'), label('Wasser-Grün + Sporen', 'Water green + motes')],
      v14: [label('Lichtstrahlen (lang)', 'Light rays (long)'), label('wie HE2-4, ~1,9× langsamer', 'like HE2-4, ~1.9× slower'), label('werden länger', 'grow longer'), label('Wasser-Grün + Sporen', 'Water green + motes')],
      v17: [label('Kopie von HE2-5', 'Copy of HE2-5'), label('Glow pro Lichtstrahl wie HE2-3', 'glow per ray like HE2-3'), label('Glow wächst mit dem Strahl', 'glow grows with the ray'), label('~1,9× langsamer + Sporen', '~1.9× slower + motes'), label('ease-in-out (sanft)', 'ease-in-out (soft)')],
      v5: [label('Bänder wachsen', 'Bands grow'), label('Glow je Band', 'Glow per band'), label('Summen-Glow', 'Sum glow')],
      v11: [label('Wasser-Grün', 'Water green'), label('fallende Sporen', 'falling motes'), label('ohne Bänder', 'no bands')],
      v3: [label('Fäden', 'Threads'), label('Atem-Kern', 'Breathing core'), label('Sporen', 'Motes')],
      v9: [label('Fäden (Kern satt)', 'Threads (saturated core)'), label('Radialmaske', 'Radial mask'), label('Atem-Kern', 'Breathing core')],
      v4: [label('Fäden flexen', 'Threads flex'), 'Glow'],
      v6: [label('Sonnenaufgang', 'Sunrise'), label('Lichtschäfte', 'Light shafts'), label('Horizont-Glow', 'Horizon glow'), label('Sporen', 'Motes')],
      v7: [label('Quelle', 'Wellspring'), label('Ringe (wachsend)', 'Rings (growing)'), label('Kern', 'Core'), label('Sporen', 'Motes')],
      v15: [label('Quellblüte', 'Bloom'), label('versetzte, weiche Ringe', 'staggered soft rings'), label('wandernder Glanz', 'wandering shimmer'), label('Sporen Mint → Gold', 'mint → gold motes')],
      v8: [label('Herzlicht', 'Heart light'), label('Doppelpuls', 'Double pulse'), label('Beat-Ringe', 'Beat rings')]
    }

    return [
      ...lines,
      ...(map[design] ?? [])
    ]
  }

  if (key === 'fire') {
    const map = {
      v1: [
        label('Glut', 'Embers'),
        label('kleine rot-orange Funken', 'small red-orange sparks'),
        label('langsam aufsteigend', 'slow ascent'),
        label('sanftes Schweben', 'gentle drift')
      ],
      v2: [
        label('Funken', 'Sparks'),
        label('gelb-goldene Sparkles', 'yellow-gold sparkles'),
        label('flackernder Aufstieg', 'flickering rise'),
        label('feine Schweife', 'fine trails')
      ],
      v4: [
        label('Glut + Funken', 'Embers + sparks'),
        label('FI1 und FI2 gemischt', 'FI1 and FI2 combined'),
        label('langsam + flackernd', 'slow + flickering'),
        label('aufsteigend', 'rising')
      ],
      v3: [
        label('Feuerzauber', 'Fire aura'),
        label('dichte, helle Funken', 'dense bright sparks'),
        label('warmer Boden-Glow', 'warm bottom glow'),
        label('aufsteigend', 'rising')
      ],
      v5: [
        label('Feuerzauber + Wellen', 'Fire aura + waves'),
        label('Glow-Wellen wandern von unten nach oben', 'glow waves travel bottom to top'),
        label('links/rechts verteilt, teils überlappend', 'spread left/right, sometimes overlapping'),
        label('Rot- und Orangetöne im Wechsel', 'alternating red and orange tones')
      ],
      v6: [
        label('Feuerzauber + gleichmäßige Wellen', 'Fire aura + even waves'),
        label('perfekt mittig, sehr breite + dickere Glows', 'perfectly centered, very wide + thicker glows'),
        label('größerer Abstand mit Gap', 'larger spacing with gap'),
        label('konstante Aufstiegsgeschwindigkeit, längerer Lauf', 'constant rise, longer run')
      ],
      v7: [
        label('Feuerzauber + schnelle Wellen', 'Fire aura + fast waves'),
        label('wie FI3-3, aber wesentlich schneller', 'same as FI3-3, but much faster'),
        label('perfekt mittig, dickere Glows', 'perfectly centered, thicker glows'),
        label('4 s Laufzeit', '4 s run')
      ],
      v8: [
        label('Feuerzauber + viele Wellen', 'Fire aura + many waves'),
        label('Glow-Wellen wandern von unten nach oben', 'glow waves travel bottom to top'),
        label('16–24 Wellen, links/rechts verteilt', '16–24 waves, spread left/right'),
        label('Rot-/Orange-Mix, teils überlappend', 'red/orange mix, sometimes overlapping')
      ],
      v11: [
        label('Kopie von FI3-2-2', 'Copy of FI3-2-2'),
        label('dieselben 16–24 Glow-Wellen', 'same 16–24 glow waves'),
        label('dauerhafter Strom, langer Lauf (28 s Test)', 'continuous stream, long run (28 s test)')
      ],
      v9: [
        label('Feuerzauber + riesige Wellen', 'Fire aura + huge waves'),
        label('wie FI3-4, noch größer + höher', 'same as FI3-4, even larger + taller'),
        label('210 % breit, 56 vh hoch', '210% wide, 56 vh tall'),
        label('nur 2 Wellen, viel mehr Abstand', 'only 2 waves, much more spacing')
      ],
      v10: [
        label('Feuerzauber + massive Wellen', 'Fire aura + massive waves'),
        label('340 % breit, 80 vh hoch', '340% wide, 80 vh tall'),
        label('sehr langer, weicher Gradient-Fade', 'very long, soft gradient fade'),
        label('2 Wellen, großer Abstand', '2 waves, large spacing')
      ]
    }

    return [
      ...lines,
      ...(map[design] ?? [])
    ]
  }

  if (key === 'damage') {
    const map = {
      v1: [label('Rand-Glut', 'Edge glow')],
      v6: [label('Rand-Glut (tief)', 'Edge glow (deep)')],
      v19: [
        label('DM-R2 + leichter Doppel-Flash (F1)', 'DM-R2 + light double flash (F1)'),
        label('Rand-Glut + leichter Doppel-Flash', 'Edge glow + light double flash'),
        label('schwächer als DM-F3', 'softer than DM-F3')
      ],
      v11: [label('Rand-Glut (tief, einmal)', 'Edge glow (deep, once)')],
      v12: [label('Rand-Glut (max, einmal)', 'Edge glow (max, once)')],
      v2: [label('Flash (doppelt)', 'Flash (double)')],
      v16: [
        label('Flash (doppelt)', 'Flash (double)'),
        label('1 großer 3-Klauen-Hieb', '1 large 3-claw scratch'),
        label('synchron zum 2. Flash', 'synced to 2nd flash')
      ],
      v3: [label('Kratzer', 'Scratches')],
      v8: [label('Klauen ×2', 'Claws ×2'), label('größer', 'larger')],
      v9: [label('Klauen ×3', 'Claws ×3'), label('maximal', 'maximum')],
      v17: [
        label('Kopie von DM3-3', 'Copy of DM3-3'),
        label('Rand-Glut steigt pro Kratzer', 'Edge glow escalates per scratch'),
        label('kurz halten, dann langsam ausfaden', 'brief hold, then slow fade')
      ],
      v18: [
        label('Kopie von DM3-3-2', 'Copy of DM3-3-2'),
        label('3 Phasen: wenige → mehr → dichte Kratzer', '3 phases: few → more → dense scratches'),
        label('zusätzlich wachsender Flash', 'plus escalating flash'),
        label('beginnt hell, wird kräftiger + tiefer rot', 'starts light, gets stronger + deeper red')
      ],
      v20: [
        label('Kopie von DM3-3-3 + DM3-4-Cluster', 'Copy of DM3-3-3 + DM3-4 clusters'),
        label('3 Klauen pro Cluster leicht versetzt', '3 claws per cluster slightly staggered'),
        label('Mitte länger, äußere Klauen ähnlich lang', 'middle claw longer, outer claws similar length')
      ],
      v21: [
        label('Kopie von DM3-3-4', 'Copy of DM3-3-4'),
        label('1–3 Klauen pro Cluster, je Phase variiert', '1–3 claws per cluster, varied by phase'),
        label('Mitte länger, Paare ähnlich lang', 'middle longer, pairs similar length')
      ],
      v14: [
        label('3–5 Cluster', '3–5 clusters'),
        label('1–3 Striche je Cluster', '1–3 strokes per cluster'),
        label('10–70 vw / mobil 5–150 vw', '10–70vw / mobile 5–150vw')
      ],
      v22: [
        label('Kopie von DM3-4', 'Copy of DM3-4'),
        label('6–9 Cluster, länger verteilt', '6–9 clusters, spread over time'),
        label('Klauen halten länger, dann weich faden', 'claws hold longer, then fade softly'),
        label('längere Animationsdauer', 'longer animation duration')
      ],
      v4: [label('Riss', 'Crack'), label('Impact-Punkt', 'Impact point')],
      v5: [label('Schockwellen', 'Shockwaves')],
      v7: [label('Rand-Glut', 'Edge glow'), label('Kratzer', 'Scratches')],
      v15: [label('Rand-Glut', 'Edge glow'), label('Kratzer ×5', 'Scratches ×5')]
    }

    return [
      ...lines,
      ...(map[design] ?? [])
    ]
  }

  if (key === 'light-coins') {
    if (['v4', 'v5', 'v6', 'v7', 'v8', 'v9'].includes(design)) {
      const lite = design === 'v5'
      const small = ['v6', 'v7', 'v8', 'v9'].includes(design)
      const fastSpin = ['v7', 'v8', 'v9'].includes(design)

      return [
        ...lines,
        label('Randomisierte Coins', 'Randomized coins'),
        ...(lite
          ? [
              label('Leicht: 12–18 Coins', 'Lite: 12–18 coins'),
              label('Ohne Glanz-DOM/Filter/Backdrop', 'No glint DOM/filter/backdrop'),
              label('20 FPS Paint', '20 FPS paint')
            ]
          : [label('32–48 Coins', '32–48 coins')]),
        ...(small
          ? [
              ['v8', 'v9'].includes(design)
                ? label('Noch kleinere Coins', 'Even smaller coins')
                : label('Kleinere Coins', 'Smaller coins'),
              label('Längerer Lauf (28 s)', 'Longer run (28 s)')
            ]
          : []),
        ...(fastSpin
          ? [
              design === 'v9'
                ? label('Noch schnellere Drehung (randomisiert)', 'Even faster spin (randomized)')
                : label('Schnellere Drehung', 'Faster spin')
            ]
          : [])
      ]
    }

    return [
      ...lines,
      label('Goldene Licht-Coins', 'Golden light coins'),
      label('Langsam fallen + eigene Drehung', 'Slow fall + own spin'),
      label('Glanz-Blitz bei frontaler Drehung', 'Glint flash at face-on'),
      label('Licht-/Schattenseite beim Schmälerwerden', 'Bright/shadow side while narrowing'),
      label('1:1–1:3, Vollbild, halbtransparent', '1:1–1:3, full page, translucent'),
      label('ca. 6 s', 'approx. 6 s')
    ]
  }

  if (key === 'shine') {
    if (design === 'v2' || design === 'v3' || design === 'v4') {
      const fullscreen = design === 'v3' || design === 'v4'
      const hasFlash = design !== 'v3'

      return [
        ...lines,
        ...(fullscreen
          ? [label('Vollbild (ohne Rand-Fade)', 'Full screen (no edge fade)')]
          : []),
        ...(hasFlash
          ? [label('Lichtschein', 'Light flash')]
          : [label('Nur Linien (kein Flash)', 'Lines only (no flash)')]),
        label('Streifen (Bezier, geblurrt)', 'Stripes (bezier, blurred)'),
        label('Streifen wandern nach rechts', 'Stripes drift right'),
        label('Verschiedene Tempi', 'Different speeds'),
        ...(fullscreen
          ? [label('Länger · langsamer Fade-out', 'Longer · slower fade-out')]
          : [label('Oval, Rand weich', 'Oval, soft edge')]),
        label(
          fullscreen
            ? (hasFlash
              ? '6,4 s · 4,8 s langsamer Fade-out'
              : '6,4 s · nur Linien, langsamer Fade-out')
            : '1,2 s laden · 0,4 s Flash · 2,6 s Fade',
          fullscreen
            ? (hasFlash
              ? '6.4 s · 4.8 s slow fade-out'
              : '6.4 s · lines only, slow fade-out')
            : '1.2 s charge · 0.4 s flash · 2.6 s fade'
        )
      ]
    }

    return [
      ...lines,
      label('Lichtschein', 'Light flash'),
      label('Streifen (Bezier, geblurrt)', 'Stripes (bezier, blurred)'),
      label('Oval, Rand weich', 'Oval, soft edge'),
      label(
        '1,2 s laden · 0,4 s Flash · 2,6 s Fade',
        '1.2 s charge · 0.4 s flash · 2.6 s fade'
      )
    ]
  }

  if (key === 'teleport') {
    const map = {
      v1: [
        label('Wirbelwind', 'Swirl'),
        label('3 Spiralarme + Gegen-Echo', '3 spiral arms + counter echo'),
        label('Sog-Funken', 'Sucked-in motes'),
        label('Wasser-Grün + Violett', 'Aqua + violet')
      ],
      v2: [
        label('Doppelwirbel', 'Double vortex'),
        label('Gegenläufige Spiralen', 'Counter-rotating spirals'),
        label('Hyper-Ring + Speichen', 'Hyper ring + spokes'),
        label('Magenta + Blau', 'Magenta + blue')
      ],
      v3: [
        label('Dimensionsriss', 'Dimensional rift'),
        label('Ereignis-Ring + Pulse', 'Event ring + pulses'),
        label('Sternenstaub + Glut', 'Stardust + embers'),
        label('Violett + Gold', 'Violet + gold')
      ]
    }

    return [...lines, ...(map[design] ?? [])]
  }

  return lines
}

/**
 * Startet die Animation eines Design-Tests. `design: 'v1'` ist der
 * ausgelieferte Standard; `v2` usw. laufen durch dieselbe Pipeline, tragen
 * aber eigene CSS-Klassen (`floating-reward--design-v2`) — Änderungen an V2
 * berühren V1 also nicht.
 *
 * @param {string} key Typ aus `animationDesignGroups`
 * @param {{code: string, design: string}} variant Gewählte Version
 * @param {MouseEvent|null} event Klick-Event (für XP1-2/MP1-2 am Button)
 */
function triggerDesignVariant(key, variant, event = null) {
  const design = variant?.design ?? 'v1'
  const activeKey = designButtonKey(key, variant)

  // Aktiver Button: erneuter Klick stoppt die laufende Animation.
  if (isDesignButtonActive(key, variant)) {
    removeActiveDesignKey(activeKey, true)
    return
  }

  // Einzel-Animationen: andere Variante derselben Gruppe ersetzen.
  if (!MULTI_ACTIVE_DESIGN_GROUPS.has(key)) {
    clearActiveDesignGroup(key, true)
  }

  const rewardTag = activeKey

  // Fire/Buff (FI1–FI3): langsam aufsteigende Feuer-Funken, global.
  if (key === 'fire') {
    const fireVariants = {
      v1: 'embers',
      v2: 'sparks',
      v3: 'blaze',
      v4: 'mix',
      v5: 'blaze-waves',
      v6: 'blaze-waves-even',
      v7: 'blaze-waves-fast',
      v8: 'blaze-waves-many',
      v9: 'blaze-waves-big',
      v10: 'blaze-waves-huge',
      v11: 'blaze-waves-many'
    }

    const fireKind = fireVariants[design] ?? 'embers'
    // FI3-2 (v11) ist die Loop-Kopie von FI3-2-2 und läuft im Test 28 s;
    // die übrigen Wellen-Designs laufen 14 s, die Basis-Funken 6 s.
    const duration = design === 'v11'
      ? 28000
      : ([
          'blaze-waves',
          'blaze-waves-many',
          'blaze-waves-even',
          'blaze-waves-fast',
          'blaze-waves-big',
          'blaze-waves-huge'
        ].includes(fireKind)
          ? 14000
          : 6000)

    startFireTest(fireKind, duration)
    registerActiveDesign(key, variant, {
      duration: duration + 900,
      stop: () => {
        clearTimeout(fireTimer)
        fireActive.value = false
      }
    })

    return
  }

  // Shine (SH1/SH2/SH3/SH3-2): Lichtschein im ovalen Bereich; SH2 mit Rechts-Drift,
  // SH3 nur Linien im Vollbild, SH3-2 wie SH3 mit Flash (6,4 s, langsamer Fade-out).
  if (key === 'shine') {
    const fullscreen = design === 'v3' || design === 'v4'
    const flash = design !== 'v3'
    const duration = fullscreen ? 6400 : 4200

    startShineTest(design === 'v2' || fullscreen, fullscreen, flash)
    registerActiveDesign(key, variant, {
      duration,
      stop: () => {
        clearTimeout(shineTimer)
        shineActive.value = false
      }
    })

    return
  }

  // Light Coins (LC1, LC1-L/L2/L3/L4/L5/L6): fallende Lichtmünzen (Loop-Varianten;
  // LC1-L3 kleinere Coins + längerer Lauf, LC1-L4 schnellere Drehung, LC1-L5 noch
  // kleiner, LC1-L6 zusätzlich noch schnellere randomisierte Drehung).
  if (key === 'light-coins') {
    const loop = ['v4', 'v5', 'v6', 'v7', 'v8', 'v9'].includes(design)
    const lite = design === 'v5'
    const small = ['v6', 'v7', 'v8', 'v9'].includes(design)
    const runDuration = small
      ? 28000
      : (loop ? 20000 : 6000)

    startLightCoinsTest(loop, lite, small
      ? {
          sizeScale: ['v8', 'v9'].includes(design) ? 0.28 : 0.6,
          spinScale: design === 'v9'
            ? 4.5
            : (['v7', 'v8'].includes(design) ? 2.4 : 1),
          fallScale: 1.5,
          duration: 28000
        }
      : {})
    registerActiveDesign(key, variant, {
      duration: runDuration + 1100,
      stop: () => {
        clearTimeout(lightCoinsTimer)
        lightCoinsActive.value = false
      }
    })

    return
  }

  // XP1-2/XP4-XP6/MP1-2: dieselbe Animation wie V1, aber direkt am Button
  // (Referenz wie die Checkbox im RLG-Quests-Modul). XP4-XP6 legen
  // zusätzlich Sterne, Vignette-Flash bzw. Partikel dahinter.
  if (
    (key === 'xp' || key === 'mastery') &&
    ['v3', 'v4', 'v5', 'v6'].includes(design)
  ) {
    const point = placementPoint(event)
    const burstDuration = key === 'xp' && ['v4', 'v5', 'v6'].includes(design)
      ? (design === 'v6' ? 4400 : 2600)
      : 0

    const rewardDuration = simulateReward(key, null, 'v1', point, rewardTag)

    if (burstDuration) {
      startXpBurst(point, xpColor.value, {
        flash: design === 'v5' || design === 'v6',
        particles: design === 'v6',
        duration: burstDuration
      })
    }

    registerActiveDesign(key, variant, {
      duration: Math.max(rewardDuration, burstDuration),
      stop: () => {
        clearTag('tools-test', rewardTag)

        if (burstDuration) {
          clearTimeout(burstTimer)
          burstActive.value = false
        }
      }
    })

    return
  }

  // Damage: DM-R1 → DM-R4 = Rand-Glut in vier Stufen (immer stärker),
  // DM-R3/DM-R4 flashen einmal, DM-R4 global;
  // DM-F2 = Flash, DM-F3 = Flash + ein großer 3-Klauen-Hieb (synchron zum
  // zweiten Flash), DM3 = Kratzer, DM3-2/DM3-3 = mehr/größere Klauen,
  // DM3-4 = alle drei Kratzer-Stufen zusammen, DM3-4-2 = mehr Cluster,
  // längerer Halt und längere Dauer,
  // DM4 = Riss, DM5 = Schockwelle, DM6 = Glut + Kratzer,
  // DM6-2 = dasselbe mit fünfmal so vielen Kratzern.
  if (key === 'damage') {
    const damageVariants = {
      v1: 'edge',
      v2: 'flash',
      v3: 'scratches',
      v4: 'crack',
      v5: 'shock',
      v6: 'edge-deep',
      v7: 'edge-scratch',
      v8: 'scratches-more',
      v9: 'scratches-max',
      v11: 'edge-deep-once',
      v12: 'edge-deep-once-max',
      v14: 'scratches-all',
      v22: 'scratches-all-long',
      v15: 'edge-scratch-many',
      v16: 'flash-scratch',
      v17: 'scratches-charged',
      v18: 'scratches-charged-flash',
      v19: 'edge-deep-flash',
      v20: 'scratches-charged-clusters',
      v21: 'scratches-charged-varied'
    }
    const damageDurations = {
      edge: 2400,
      'edge-deep': 2800,
      'edge-deep-flash': 2800,
      'edge-deep-once': 2400,
      'edge-deep-once-max': 2600,
      flash: 1600,
      'flash-scratch': 1600,
      scratches: 2200,
      'scratches-more': 2400,
      'scratches-max': 2600,
      'scratches-charged': 4700,
      'scratches-charged-flash': 6500,
      'scratches-charged-clusters': 6500,
      'scratches-charged-varied': 6500,
      'scratches-all': 3000,
      'scratches-all-long': 8500,
      crack: 1800,
      shock: 2000,
      'edge-scratch': 2600,
      'edge-scratch-many': 2800
    }
    const damageKind = damageVariants[design] ?? 'edge'
    const duration = damageDurations[damageKind]

    startDamageTest(damageKind, duration)
    registerActiveDesign(key, variant, {
      duration: duration + 600,
      stop: () => {
        clearTimeout(damageTimer)
        damageActive.value = false
      }
    })

    return
  }

  // Heal: HE1 = Neon-Grün (SVG), HE2 = Wasser-Grün (Skew-Bänder),
  // HE2-6 = HE2-5 + Glow pro Lichtstrahl,
  // HE3 = Atemlicht (mint, aufsteigende Fäden, atmender Kern, 6 s),
  // HE3-2 = HE3 mit gesättigtem Kern und dunklem Grün nach außen,
  // HE5 = Sonnenaufgang, HE6 = Quelle (Ringe), HE6-2 = Quellblüte,
  // HE7 = Herzlicht.
  if (key === 'heal') {
    const healVariants = {
      v1: 'neon',
      v12: 'neon-aqua',
      v2: 'aqua',
      v3: 'breathe',
      v4: 'neon-flex',
      v5: 'aqua-grow',
      v13: 'aqua-rays',
      v14: 'aqua-rays-long',
      v17: 'aqua-rays-long-glow',
      v11: 'aqua-motes',
      v6: 'dawn',
      v7: 'well',
      v15: 'well-bloom',
      v8: 'pulse',
      v9: 'breathe-fade'
    }
    const healKind = healVariants[design] ?? 'neon'
    const sceneVariants = [
      'breathe',
      'breathe-fade',
      'dawn',
      'well',
      'well-bloom',
      'pulse'
    ]
    const sceneDurations = {
      'well-bloom': 7000,
      pulse: 5000
    }
    const duration = healKind === 'aqua-rays'
      ? 8000
      : (['aqua-rays-long', 'aqua-rays-long-glow'].includes(healKind)
          ? 15200
          : (sceneVariants.includes(healKind)
              ? (sceneDurations[healKind] ?? 6000)
              : 4000))

    startHealTest(healKind, duration)
    registerActiveDesign(key, variant, {
      duration: duration + 1000,
      stop: () => {
        clearTimeout(healTimer)
        healActive.value = false
      }
    })

    return
  }

  // Wassertropfen (WD1–WD3): nur Ringe, die aus der Mitte nach außen laufen.
  if (key === 'water-drop') {
    const waterDropVariants = {v1: 'drop', v2: 'double', v3: 'rain'}
    const waterDropKind = waterDropVariants[design] ?? 'drop'
    const waterDropDurations = {drop: 7000, double: 8500, rain: 9000}
    const duration = waterDropDurations[waterDropKind] ?? 7000

    startWaterDropTest(waterDropKind, duration)
    registerActiveDesign(key, variant, {
      duration: duration + 1000,
      stop: () => {
        clearTimeout(waterDropTimer)
        waterDropActive.value = false
      }
    })

    return
  }

  // Teleport (TP1–TP3): Wirbel-Portale, Button aktiv bis inkl. Fade.
  if (key === 'teleport') {
    const teleportKinds = {v1: 'swirl', v2: 'vortex', v3: 'rift'}
    const teleportDurations = {swirl: 4500, vortex: 4200, rift: 5200}
    const teleportKind = teleportKinds[design] ?? 'swirl'
    const duration = teleportDurations[teleportKind] ?? 4500

    startTeleportTest(teleportKind, duration)
    registerActiveDesign(key, variant, {
      duration: duration + TELEPORT_FADE_MS,
      stop: () => {
        clearTimeout(teleportTimer)
        teleportActive.value = false
      }
    })

    return
  }

  if (key === 'vignette') {
    startVignetteTest(design)
    // Aktiv genau bis zum Ende der sichtbaren Szene: Level-Up (Start 0 s bei
    // LS1, sonst 3 s), Vignette-Fade (1 s) und Streifen-Fade.
    const levelUpStart = design === 'v1' ? 0 : 3000
    const levelUpEnd = levelUpStart + rewardSceneDuration('profile-level')
    const sceneHold = design === 'v5' || design === 'v6'
      ? 3000
      : vignetteDurationFor(design)
    const vignetteEnd = sceneHold + 1000
    const streakMsByDesign = {v2: 4000, v13: 4000, v3: 7000, v10: 7000, v4: 10000}
    const streakMs = streakMsByDesign[design]
    const streakEnd = design === 'v5' || design === 'v6'
      ? 3000 + 2000
      : (streakMs
          ? 500 + streakMs + (design === 'v2' || design === 'v13' ? 900 : 1500)
          : 0)
    const vignetteActiveMs = Math.max(levelUpEnd, vignetteEnd, streakEnd)

    registerActiveDesign(key, variant, {
      duration: vignetteActiveMs,
      stop: stopVignetteDesign
    })

    return
  }

  // Belohnungs-Designs: Ort/Ebene folgen ausschließlich den Checkboxen.
  const rewardDuration = simulateReward(key, null, design, null, rewardTag)
  registerActiveDesign(key, variant, {
    duration: rewardDuration,
    stop: () => clearTag('tools-test', rewardTag)
  })
}

onBeforeUnmount(() => {
  clearAllActiveDesigns(false)
  if (typeof window !== 'undefined') {
    window.removeEventListener('pointerdown', interruptVignetteByPointer, true)
    window.removeEventListener('keydown', interruptVignetteByKey, true)
  }
  clearTimeout(highlightTimer)
  highlightTimer = null
  clearTimeout(vignetteTimer)
  clearTimeout(streakOnTimer)
  clearTimeout(streakOffTimer)
  clearTimeout(levelUpTimer)
  clearTimeout(healTimer)
  clearTimeout(waterDropTimer)
  clearTimeout(damageTimer)
  clearTimeout(fireTimer)
  clearTimeout(teleportTimer)
  clearTimeout(burstTimer)
  clearTimeout(shineTimer)
  clearTimeout(lightCoinsTimer)
  clearTimeout(sceneTimer)
})

// Kuratierte Palette: Farben aus dem ganzen System, mit sprechendem Label
// als Tooltip. Gilt für alle Picker (XP, Mastery, Skill-Stufe, Level-Up,
// Gemeistert).
const COLOR_PRESETS = [
  {label: 'XP', value: '#c9a0ff'},
  {label: 'Mastery', value: '#ffca4a'},
  {label: 'Master Pink', value: '#ff7ad9'},
  {label: 'Master Red Orange', value: '#ed4102'},
  {label: 'Master Gold (Gemeistert & Level-Up)', value: '#ffb01c'},
  {label: 'Skill-Level', value: '#ffb01c'},
  {label: 'Gemeistert', value: '#ffb01c'},
  {label: 'Mastered-Node-Rahmen', value: '#f6c453'},
  {label: 'XP Master Blau', value: '#21daeb'},
  {label: 'Master Orange', value: '#ffab4a'}
]

// Gleiche Option wie im Profil: nur hier gespiegelt, damit man beide
// Animations-Varianten direkt testen kann.
const animateIndividually = computed({
  get: () => skillTreeSettingsStore.trackingAnimateIndividually === true,
  set: (value) => {
    void setTrackingDisplay({animateIndividually: value === true})
  }
})

const workoutStatisticsStore = useStoreWorkoutStatistics()
const questStatisticsStore = useStoreQuestStatistics()
const nutritionStore = useStoreNutrition()

/** Ergebnis je Test: idle | running | ok | warn | error */
const results = reactive({})

function resultOf (id) {
  return results[id] ?? {state: 'idle'}
}

function badgeColor (state) {
  if (state === 'ok') return 'positive'
  if (state === 'warn') return 'warning'
  if (state === 'error') return 'negative'
  return 'grey'
}

function badgeLabel (state) {
  if (state === 'ok') return label('OK', 'OK')
  if (state === 'warn') return label('Hinweis', 'Notice')
  if (state === 'error') return label('Fehler', 'Error')
  return ''
}

// endregion

// region TESTS

/*
 * Alle Tests sind read-only: sie lesen Stores/APIs, verändern nichts und
 * schreiben nichts. Damit taugen sie auch als Selbsttest auf fremden Geräten.
 */
const tests = computed(() => [
  {
    id: 'storage',
    icon: 'mdi-database-check-outline',
    title: label('Speicher erreichbar', 'Storage reachable'),
    description: label(
      'Liest den Config-Stand über den storageService.',
      'Reads the config state through the storage service.'
    ),
    run: async () => {
      const data = await storageService.load(STORAGE_KEYS.config)

      if (data === null) {
        return {
          state: 'warn',
          message: label('Noch kein Stand gespeichert.', 'Nothing stored yet.')
        }
      }

      return {
        state: 'ok',
        message: label('Konfiguration lesbar.', 'Configuration readable.')
      }
    }
  },
  {
    id: 'keys',
    icon: 'mdi-key-chain-variant',
    title: label('Alle Speicher-Bereiche', 'All storage keys'),
    description: label(
      'Prüft, welche Registry-Keys belegt sind. Fehlende Bereiche sind normal — sie entstehen beim ersten Speichern.',
      'Checks which registry keys hold data. Missing areas are normal — they appear on first save.'
    ),
    run: async () => {
      const keys = Object.values(STORAGE_KEYS)
      const missing = []

      for (const key of keys) {
        const data = await storageService.load(key)

        if (data === null) {
          missing.push(key)
        }
      }

      const used = keys.length - missing.length

      if (used === 0) {
        return {
          state: 'error',
          message: label(
            'Kein Bereich belegt — kann der Speicher nicht schreiben?',
            'No area present — can storage not write?'
          )
        }
      }

      return {
        state: 'ok',
        message: `${used}/${keys.length} ${label('Bereiche belegt', 'areas present')}`,
        details: missing.length > 0
          ? `${label('Noch nicht angelegt', 'Not created yet')}: ${missing.join(', ')}`
          : undefined
      }
    }
  },
  {
    id: 'xp',
    icon: 'mdi-sigma',
    title: label('Charakter-XP stimmig', 'Character XP consistent'),
    description: label(
      'Summe der Bestandteile gegen die berechnete Gesamt-XP.',
      'Sum of the parts against the computed total XP.'
    ),
    run: async () => {
      const s = stats.value
      const sum =
        s.quests * 25 +
        s.reps +
        s.trainingSessions * 10 +
        s.activeDays * 20 +
        s.masteredSkills * 150 +
        s.nutritionDays * 10

      if (sum !== s.xp) {
        return {
          state: 'error',
          message: label(
            `Summe ${sum} ≠ Gesamt ${s.xp}`,
            `Sum ${sum} ≠ total ${s.xp}`
          )
        }
      }

      return {
        state: 'ok',
        message: label(
          `Summe passt: ${s.xp} XP`,
          `Sum matches: ${s.xp} XP`
        )
      }
    }
  },
  {
    id: 'skillBounds',
    icon: 'mdi-sitemap-outline',
    title: label('Skill-Werte in Grenzen', 'Skill values in range'),
    description: label(
      `Mastery 0–${MASTERY_MAX} und XP ≥ 0 in allen gespeicherten Skilltrees.`,
      `Mastery 0–${MASTERY_MAX} and XP ≥ 0 across all saved skill trees.`
    ),
    run: async () => {
      const trees = skillTreeStore.savedTrees?.trees ?? {}
      const catalog = buildSkillTreeCatalog({
        customSkillTrees: skillTreeSettingsStore.customSkillTrees ?? {},
        skillTreeTitles: skillTreeSettingsStore.skillTreeTitles ?? {},
        skillTreeOrder: skillTreeSettingsStore.skillTreeOrder ?? [],
        removedSeedTrees: skillTreeSettingsStore.removedSeedTrees ?? [],
      })
      const problems = []
      let checked = 0

      for (const [treeId, tree] of Object.entries(trees)) {
        const masteryMax = normalizeMasteryMax(
          tree?.masteryMax ?? catalog[treeId]?.masteryMax ?? MASTERY_MAX
        )

        for (const node of tree?.nodes ?? []) {
          const data = node?.data

          if (!data) {
            continue
          }

          checked += 1

          const mastery = Number(data.mastery)
          const xp = Number(data.xp)

          if (
            (Number.isFinite(mastery) && (mastery < 0 || mastery > masteryMax)) ||
            (Number.isFinite(xp) && xp < 0)
          ) {
            problems.push(`${treeId}: ${data.title ?? node.id}`)
          }
        }
      }

      return {
        state: problems.length === 0 ? 'ok' : 'error',
        message: `${checked} ${label('Knoten geprüft', 'nodes checked')}`,
        details: problems.length > 0 ? problems.join(', ') : undefined
      }
    }
  },
  {
    id: 'fullscreen',
    icon: 'mdi-fullscreen',
    title: label('Vollbild', 'Fullscreen'),
    description: label(
      'Kann die App das Dokument in den Vollbildmodus nehmen?',
      'Can the app take the document fullscreen?'
    ),
    run: async () => ({
      state: typeof document.documentElement.requestFullscreen === 'function'
        ? 'ok'
        : 'warn',
      message: typeof document.documentElement.requestFullscreen === 'function'
        ? label('Verfügbar.', 'Available.')
        : label('Von diesem Browser nicht unterstützt.', 'Not supported by this browser.')
    })
  },
  {
    id: 'files',
    icon: 'mdi-folder-open-outline',
    title: label('Lokale Dateien', 'Local files'),
    description: label(
      'Zugriff auf lokale Video- und Musikordner (File System Access).',
      'Access to local video and music folders (File System Access).'
    ),
    run: async () => ({
      state: fileSystemService.isSupported() ? 'ok' : 'warn',
      message: fileSystemService.isSupported()
        ? label('Verfügbar.', 'Available.')
        : label('Nicht verfügbar – lokale Ordner sind hier nicht nutzbar.', 'Not available – local folders cannot be used here.')
    })
  },
  {
    id: 'notifications',
    icon: 'mdi-bell-outline',
    title: label('Benachrichtigungen', 'Notifications'),
    description: label(
      'Berechtigung und Service Worker für Timer-Hinweise.',
      'Permission and service worker for timer alerts.'
    ),
    run: async () => {
      if (!('Notification' in window)) {
        return {
          state: 'warn',
          message: label('Nicht unterstützt.', 'Not supported.')
        }
      }

      const permission = Notification.permission
      const hasWorker = 'serviceWorker' in navigator

      if (permission === 'denied') {
        return {
          state: 'warn',
          message: label('Berechtigung abgelehnt.', 'Permission denied.')
        }
      }

      return {
        state: permission === 'granted' ? 'ok' : 'warn',
        message: `${permission}${hasWorker ? ' · Service Worker' : ''}`
      }
    }
  },
  {
    id: 'sync',
    icon: 'mdi-cloud-sync-outline',
    title: label('Cloud-Sync', 'Cloud sync'),
    description: label(
      'Angemeldet? Wann wurde zuletzt synchronisiert?',
      'Signed in? When was the last sync?'
    ),
    run: async () => {
      const email = await getSessionEmail()

      if (!email) {
        return {
          state: 'warn',
          message: label('Nicht angemeldet.', 'Not signed in.')
        }
      }

      const info = await storageService.getSyncInfo(STORAGE_KEYS.workoutStatistics)

      return {
        state: 'ok',
        message: info?.lastSyncedAt
          ? label(
              `Angemeldet · zuletzt ${new Date(info.lastSyncedAt).toLocaleString()}`,
              `Signed in · last ${new Date(info.lastSyncedAt).toLocaleString()}`
            )
          : label('Angemeldet · noch nie synchronisiert.', 'Signed in · never synced.')
      }
    }
  },
  {
    id: 'size',
    icon: 'mdi-weight',
    title: label('Speichergröße', 'Storage size'),
    description: label(
      'Wie groß sind alle gespeicherten Bereiche zusammen?',
      'How large are all stored areas together?'
    ),
    run: async () => {
      let bytes = 0

      for (const key of Object.values(STORAGE_KEYS)) {
        const data = await storageService.load(key)

        if (data !== null) {
          bytes += JSON.stringify(data).length
        }
      }

      return {
        state: 'ok',
        message: `${(bytes / 1024 / 1024).toFixed(2)} MB`
      }
    }
  }
])

// endregion

// region FUNCTIONS

async function runTest (test) {
  results[test.id] = {state: 'running'}

  try {
    results[test.id] = await test.run()
  } catch (error) {
    results[test.id] = {
      state: 'error',
      message: error?.message ?? label('Unbekannter Fehler', 'Unknown error')
    }
  }
}

/**
 * Bildschirmpunkt in der Mitte des auslösenden Buttons – dieselbe Referenz
 * wie die Checkbox im RLG-Quests-Modul: Die Animation startet direkt am
 * Element, nicht unten mittig.
 *
 * @param {MouseEvent|null} event
 * @returns {{x: number, y: number}|null}
 */
function buttonCenterPoint(event) {
  const rect = event?.currentTarget?.getBoundingClientRect()

  if (!rect) {
    return null
  }

  return {
    x: Math.round(rect.left + rect.width / 2),
    y: Math.round(rect.top + rect.height / 2)
  }
}

/**
 * Dauer der gemeinsamen Vignette für eine Belohnungs-Animation (ms) – richtet
 * sich nach der Lebensdauer des Belohnungsstils.
 *
 * @param {string} type
 * @returns {number}
 */
function rewardSceneDuration(type) {
  return Number(rewardStyles[type]?.lifetime) || 6000
}

/**
 * Rein visuelle Belohnungs-Animation. Bucht bewusst NICHTS: kein Store,
 * keine Statistik, keine Punkte – nur die Zahl auf dem Bildschirm.
 *
 * @param {'xp'|'mastery'|'skill-level'|'profile-level'|'skill-mastered'} type
 * @param {MouseEvent|null} event Klick-Event für die Position (optional)
 * @param {string} design Design-Version (`v1` = Standard, `v2` = Test)
 * @param {{x: number, y: number}|null} [point]
 * @param {string|null} [tag] optionaler Tag zum gezielten Stoppen
 * @returns {number} sichtbare Animationsdauer in ms
 */
function simulateReward (type, event, design = 'v1', point = null, tag = null) {
  beginTestScene(rewardSceneDuration(type))

  const inStage = animationInTheater.value
  const resolvedPoint = inStage ? stagePoint() : point
  const rect = !inStage && !resolvedPoint
    ? event?.currentTarget?.getBoundingClientRect()
    : null
  const x = Number.isFinite(resolvedPoint?.x) ? resolvedPoint.x : undefined
  const y = Number.isFinite(resolvedPoint?.y) ? resolvedPoint.y : undefined

  if (type === 'skill-level') {
    spawnReward({
      type,
      amount: Math.floor(Math.random() * 5) + 1, // Stufe 1–5
      x: x ?? (rect ? rect.left + rect.width / 2 : undefined),
      y: y ?? (rect ? rect.top : undefined),
      color: skillLevelColor.value,
      design,
      surface: 'tools-test',
      tag
    })

    return rewardSceneDuration('skill-level')
  }

  if (type === 'profile-level') {
    // Echter Ablauf: alte Stufe steht kurz, dann springt die Zahl weiter.
    const from = Math.floor(Math.random() * 14) + 1

    return spawnLevelUp({
      from,
      to: from + Math.floor(Math.random() * 2) + 1,
      color: levelUpColor.value,
      design,
      x,
      y,
      surface: 'tools-test',
      tag
    })
  }

  if (type === 'skill-mastered') {
    spawnReward({
      type,
      color: masteredColor.value,
      design,
      x,
      y,
      surface: 'tools-test',
      tag
    })

    return rewardSceneDuration('skill-mastered')
  }

  const amount = type === 'xp'
    ? Math.floor(Math.random() * 111) + 10 // 10–120 XP (alle Größenstufen)
    : Math.floor(Math.random() * 40) + 1 // 1–40 Mastery

  // Genau wie im Skilltree: gleiche Position, gleiche Option, gleicher Effekt.
  return spawnSkillReward({
    type,
    amount,
    individually: skillTreeSettingsStore.trackingAnimateIndividually === true,
    color: type === 'xp' ? xpColor.value : masteryColor.value,
    design,
    x,
    y,
    surface: 'tools-test',
    tag
  })
}

// endregion

// region LIFECYCLE HOOKS

async function focusAnimationFromQuery() {
  const rawCode = String(route.query.anim || '').trim()
  const isLegacyAlias = Object.prototype.hasOwnProperty.call(
    legacyAnimationCodeAliases,
    rawCode
  )
  const code = isLegacyAlias ? legacyAnimationCodeAliases[rawCode] : rawCode

  if (!code || (!isBuffAnimationCode(code) && !isLegacyAlias)) {
    return
  }

  const group = animationDesignGroups.value.find(item =>
    item.variants.some(variant => variant.code === code)
  )
  const variant = group?.variants.find(item => item.code === code)

  if (!group || !variant) {
    return
  }

  // Beim Deep-Link nur die Animation-Sektion öffnen; die anderen bleiben zu.
  routeTreeExpanded.value = false
  iconsExpanded.value = false
  testsExpanded.value = false
  animationExpanded.value = true

  await nextTick()

  // Router-`scrollBehavior` setzt nach dem Navigations-Paint auf (0,0)
  // zurück, und die Expansion animiert ihre Höhe; deshalb erst nach zwei
  // Frames + kurzem Settle scrollen.
  await new Promise(resolve => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTimeout(resolve, 380)
      })
    })
  })

  const selector = `[data-animation-code="${code.replace(/"/g, '\\"')}"]`
  const button = document.querySelector(selector)

  button?.scrollIntoView?.({behavior: 'smooth', block: 'center'})

  highlightedDesignCode.value = code

  if (highlightTimer !== null) {
    clearTimeout(highlightTimer)
  }

  highlightTimer = setTimeout(() => {
    highlightedDesignCode.value = ''
    highlightTimer = null
  }, 3400)

  triggerDesignVariant(group.key, variant, null)
}

watch(
  () => route.query.anim,
  () => {
    focusAnimationFromQuery()
  }
)

onMounted(async () => {
  focusAnimationFromQuery()

  // Dieselben Stores wie die Systemkarte: ohne Load wären XP- und
  // Skill-Tests auf 0, wenn die Seite zuerst geöffnet wird.
  await Promise.all([
    workoutStatisticsStore.loadStore(),
    questStatisticsStore.loadStore(),
    nutritionStore.loadStore(),
    skillTreeStore.loadStore(),
    skillTreeSettingsStore.loadStore()
  ])
})

// endregion

// region TEXTS

const texts = computed(() => ({
  title: label('Tools-Test', 'Tool Tests'),
  intro: label(
    'Prüft die Mechanik dieser Installation: Speicher, Punkte-Logik, ' +
    'Browser-Funktionen und Sync. Alle Tests sind read-only — es werden ' +
    'keine Daten verändert.',
    'Checks this installation: storage, scoring logic, browser features ' +
    'and sync. All tests are read-only — no data is changed.'
  ),
  run: label('Test starten', 'Run test'),
  routeTreeLabel: label('Seiten testen (Routen-Baum)', 'Test pages (route tree)'),
  routeTreeIntro: label(
    'Alle registrierten App-Pfade, dynamisch aus dem Router abgeleitet. ' +
    'Klick auf eine Zeile öffnet die Seite direkt.',
    'All registered app paths, derived dynamically from the router. ' +
    'Click a row to open the page directly.'
  ),
  animationLabel: label('Animationen testen', 'Test animations'),
  iconTestLabel: label('Icons testen', 'Test icons'),
  iconTestIntro: label(
    'Alle Animationsdesign-Typen mit passenden MDI-Icon-Kandidaten pro Zeile – zum Vergleichen für die Buffs (Name per Hover/Fokus).',
    'All animation design types with matching MDI icon candidates per row – for comparing buff icons (name on hover/focus).'
  ),
  systemTestsLabel: label('Systemtests', 'System tests'),
  animationIntro: label(
    'Rein visuell: Die Buttons buchen keine XP, keine Mastery und keine ' +
    'Punkte — sie zeigen nur, wie die Belohnung später aussehen soll. ' +
    'Mehrfach klicken startet mehrere Animationen gleichzeitig.',
    'Purely visual: these buttons book no XP, no mastery and no points — ' +
    'they only show how the reward should look later. Clicking repeatedly ' +
    'runs several animations at once.'
  ),
  vignetteToggle: label('Vignette an/aus', 'Vignette on/off'),
  vignetteToggleHint: label(
    'Gilt für alle Animationen hier – Standard: aus.',
    'Applies to all animations here – default: off.'
  ),
  animationInTheater: label('Animationen im Theater-Modus', 'Animations in theater mode'),
  animationOverHeader: label('Animation über Header', 'Animation over header'),
  spawnXp: label('XP simulieren', 'Simulate XP'),
  spawnMastery: label('Mastery simulieren', 'Simulate mastery'),
  atButton: label('Am Button', 'At button'),
  spawnSkillLevel: label('Skill-Level simulieren', 'Simulate skill level'),
  spawnProfileLevel: label('Level-Up simulieren', 'Simulate level up'),
  spawnMastered: label('Gemeistert simulieren', 'Simulate mastered'),
  vignetteTest: label('Vignette-Test + Level-Up', 'Vignette test + level up'),
  animationDesigns: label('Animationsdesigns', 'Animation designs'),
  buffConceptsTitle: label('Buff-Konzepte (Ideen)', 'Buff concepts (ideas)'),
  buffConceptsRules: label(
    'Regel: Feuer = Anstrengen, Heilung = Versorgen, Glück = Dranbleiben, Schaden = Vernachlässigung (sanft; Heilung entfernt ihn). Kreislauf: Nach langem Sitzen erscheinen Kratzer; Pause/Spaziergang bringt grüne Funken und lässt das Rot verschwinden. Heilung bewertet Mahlzeiten nie.',
    'Rule: fire = effort, heal = care, luck = consistency, damage = neglect (gentle; healing removes it). Loop: long sitting causes scratches; a break/walk brings green sparks and clears the red. Healing never judges meals.'
  ),
  buffConceptStageTab: label('Stufe', 'Stage'),
  buffConceptAnimationTab: label('Animation', 'Animation'),
  buffConceptTriggerTab: label('Auslöser', 'Trigger'),
  buffConceptBuffLengthTab: label('Bufflänge', 'Buff length'),
  buffConceptBuffEffectTab: label('Buff-Effekt', 'Buff effect'),
  buffConceptTriggerRaw: label('Auslöser (grob/abstrakt)', 'Trigger (rough/abstract)'),
  buffConceptBuffNotes: label('Buff (Hinweis)', 'Buff (note)'),
  buffConceptSpecialRule: label('Sonderregel', 'Special rule'),
  buffConceptNoConcrete: label(
    'Noch kein konkretes Konzept vorhanden.',
    'No concrete concept yet.'
  ),
  stageLabel: label('Theater-Sektion (Testbühne)', 'Theater section (test stage)'),
  colorXp: label('XP-Farbe wählen', 'Pick XP color'),
  colorMastery: label('Mastery-Farbe wählen', 'Pick mastery color'),
  colorSkillLevel: label('Skill-Level-Farbe wählen', 'Pick skill level color'),
  colorLevelUp: label('Level-Up-Farbe wählen', 'Pick level-up color'),
  colorMastered: label('Gemeistert-Farbe wählen', 'Pick mastered color'),
  suggestedColors: label('Vorgeschlagene Farben', 'Suggested colors'),
  lastUsed: label('Zuletzt benutzt:', 'Last used:')
}))

// endregion
</script>

<style scoped lang="scss">
.tools-test__section {
  border-top: 1px solid color-mix(in srgb, currentColor 10%, transparent);
}

.tools-test__section-header {
  font-size: 13px;
  font-weight: 600;
}

.tools-test__route-tree {
  max-width: 420px;
  padding: 0 16px 16px;
}

.tools-test__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 12px;
  padding: 0 16px 16px;
}

.tools-test__icon-test {
  display: flex;
  flex-direction: column;
  gap: 10px;

  padding: 0 16px 16px;
}

.tools-test__icon-test-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.tools-test__icon-test-label {
  display: flex;
  flex: 0 0 120px;
  align-items: center;

  min-width: 120px;
  min-height: 24px;

  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;

  opacity: 0.7;
}

.tools-test__icon-test-icons {
  display: flex;
  flex: 1 1 auto;
  flex-wrap: wrap;
  gap: 6px;

  min-width: 0;
}

.tools-test__icon-test-item {
  display: inline-flex;
  align-items: center;
  justify-content: center;

  width: 30px;
  height: 30px;

  border: 1px solid color-mix(in srgb, currentColor 12%, transparent);
  border-radius: 8px;

  background: color-mix(in srgb, currentColor 3%, transparent);
  color: inherit;
  cursor: default;

  transition:
    color 140ms ease,
    border-color 140ms ease,
    background-color 140ms ease;
}

.tools-test__icon-test-item:hover,
.tools-test__icon-test-item:focus-visible {
  border-color: color-mix(in srgb, var(--q-primary) 45%, transparent);
  background: color-mix(in srgb, var(--q-primary) 8%, transparent);
  color: var(--q-primary);
  outline: none;
}

.tools-test__icon-test-item--used {
  border-color: color-mix(in srgb, var(--q-primary) 55%, transparent);
  background: color-mix(in srgb, var(--q-primary) 10%, transparent);
  color: var(--q-primary);
}

.tools-test__icon-test-emoji {
  font-size: 20px;
  line-height: 1;
}

.tools-test__icon-tip {
  display: flex;
  flex-direction: column;
  gap: 2px;

  user-select: text;
  cursor: text;
}

.tools-test__icon-tip-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px;

  font-size: 12px;
  font-weight: 700;
}

.tools-test__icon-tip-active {
  color: var(--q-primary);

  font-size: 10px;
  font-weight: 600;
}

.tools-test__icon-tip-name {
  opacity: 0.65;

  font-size: 10px;
  line-height: 1.3;
}

.tools-test__icon-tip-usage-title {
  margin-top: 4px;

  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  opacity: 0.55;
}

.tools-test__icon-tip-usage {
  font-size: 10px;
  line-height: 1.35;
}

.tools-test__anim {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: center;
  padding: 4px 16px 16px;
}

// Checkbox über den Buttons: gleiche Option wie im Profil.
.tools-test__anim-toggle {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  width: 100%;
  margin-bottom: 4px;
}

.tools-test__anim-btn {
  min-width: 190px;
  color: #1b1b1b;
}

// Button + Farb-Swatch bleiben zusammen in einer Zeile.
.tools-test__anim-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

/* Referenz-Button „Am Button": kompakt und in der Farbe der großen Simulation. */
.tools-test__anim-anchor {
  min-width: 0;

  background: color-mix(in srgb, currentColor 12%, transparent);
}

.tools-test__anim-btn--xp {
  background: #21daeb;
}

.tools-test__anim-btn--mastery {
  background: #ed4102;
}

.tools-test__anim-btn--skill {
  background: #ffb01c;
}

.tools-test__anim-btn--level {
  background: #ffb01c;
}

.tools-test__anim-btn--mastered {
  background: #ffb01c;
}

/* Vignette-Test: eigene Zeile unter den fünf Simulationen. */
.tools-test__vignette-btn {
  flex: 0 0 100%;
  max-width: 420px;
  margin: 4px auto 0;
}

/* Animationsdesigns: je Gruppe eine Zeile – Label links, Buttons rechts. */
.tools-test__designs {
  display: flex;
  flex-direction: column;
  gap: 6px;

  padding: 4px 16px 16px;
}

/* Buff-Konzepte unter den Animationsdesign-Buttons: kompakte Kartenliste
   (Effekt, Name, Auslöser, Stufen, Beispiel) zum Nachschlagen. */
.tools-test__buff-concepts {
  padding: 0 16px 16px;
}

.tools-test__buff-concepts-title {
  margin-bottom: 2px;

  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.85;
}

.tools-test__buff-concepts-intro {
  margin-bottom: 8px;

  font-size: 11px;
  line-height: 1.45;
  opacity: 0.72;
}

.tools-test__buff-concepts-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.tools-test__buff-concept {
  display: flex;
  flex-direction: column;
  gap: 6px;

  padding: 10px 12px;

  border: 1px solid rgba(127, 127, 127, 0.22);
  border-left: 3px solid var(--concept-accent, #9e9e9e);
  border-radius: 8px;

  background: rgba(127, 127, 127, 0.07);

  font-size: 11px;
  line-height: 1.4;
}

/* Pseudo-Tabelle nur für die 3 Stufen-Zeilen: kleine graue Labels oben,
   darunter je Zeile Stufe | Auslöser | Buff mit gleichem Padding. */
.tools-test__buff-concept-table {
  display: flex;
  flex-direction: column;

  overflow-x: auto;

  border-top: 1px solid rgba(127, 127, 127, 0.18);
}

.tools-test__buff-concept-row {
  display: grid;
  grid-template-columns: 58px minmax(84px, 0.85fr) minmax(0, 1.7fr) 88px minmax(88px, 0.85fr);
  align-items: start;

  min-width: 640px;

  border-bottom: 1px solid rgba(127, 127, 127, 0.14);
}

.tools-test__buff-concept-row--head {
  border-bottom-color: rgba(127, 127, 127, 0.22);
}

.tools-test__buff-concept-row:last-child {
  border-bottom: 0;
}

.tools-test__buff-concept-row > * {
  min-width: 0;
  padding: 4px 6px;
}

.tools-test__buff-concept-row > :first-child {
  padding-left: 0;
}

.tools-test__buff-concept-row > :last-child {
  padding-right: 0;
}

.tools-test__buff-concept-row--head > * {
  padding-top: 6px;
}

.tools-test__buff-concept-value {
  font-size: 11px;
  line-height: 1.4;
}

.tools-test__buff-concept-value--animation {
  display: inline-flex;
  align-items: center;
  gap: 4px;

  font-weight: 600;
}

.tools-test__buff-concept-animation-icon {
  flex: none;

  color: var(--concept-accent, #9e9e9e);
}

.tools-test__buff-concept-value--length {
  white-space: nowrap;
}

.tools-test__buff-concept-value--stage {
  color: var(--concept-accent, #9e9e9e);

  white-space: nowrap;
}

/* Stufe 1 → 3 in aufsteigender Buff-Farbe: schwach → stark. */
.tools-test__buff-concept-value--stage-1 {
  opacity: 0.5;
  font-weight: 500;
}

.tools-test__buff-concept-value--stage-2 {
  opacity: 0.75;
  font-weight: 600;
}

.tools-test__buff-concept-value--stage-3 {
  opacity: 1;
  font-weight: 700;
}

.tools-test__buff-concept-special {
  display: flex;
  flex-direction: column;
  gap: 2px;

  padding-top: 5px;

  border-top: 1px solid rgba(127, 127, 127, 0.16);
}

/* Hintergrund-Notizen unter der Stufen-Tabelle (2 Spalten, nicht alles 3-spaltig). */
.tools-test__buff-concept-notes {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);

  padding-top: 6px;

  border-top: 1px solid rgba(127, 127, 127, 0.18);
}

.tools-test__buff-concept-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;

  min-width: 0;
  padding: 0 10px;

  border-left: 1px solid rgba(127, 127, 127, 0.16);
}

.tools-test__buff-concept-cell:first-child {
  padding-left: 0;

  border-left: 0;
}

.tools-test__buff-concept-cell:last-child {
  padding-right: 0;
}

/* Kleine graue Spalten-Labels über den Werten. */
.tools-test__buff-concept-label {
  margin-bottom: 1px;

  color: rgba(127, 127, 127, 0.95);

  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  opacity: 0.7;
}

.tools-test__buff-concept-line {
  position: relative;

  padding-left: 9px;

  font-size: 11px;
  line-height: 1.4;
}

.tools-test__buff-concept-line::before {
  position: absolute;
  top: 0.55em;
  left: 1px;

  width: 3px;
  height: 3px;

  border-radius: 50%;

  background: currentColor;
  opacity: 0.45;

  content: '';
}

.tools-test__buff-concept-empty {
  padding: 5px 0;

  font-size: 11px;
  font-style: italic;
  opacity: 0.55;
}

@media (max-width: 640px) {
  .tools-test__buff-concept-row {
    min-width: 620px;
  }

  .tools-test__buff-concept-row > * {
    padding: 4px;
  }

  .tools-test__buff-concept-notes {
    grid-template-columns: minmax(0, 1fr);
  }

  .tools-test__buff-concept-cell {
    padding: 4px 0;

    border-top: 1px solid rgba(127, 127, 127, 0.14);
    border-left: 0;
  }

  .tools-test__buff-concept-cell:first-child {
    padding-top: 0;

    border-top: 0;
  }
}

/* Platzierung der Animationen: Toggles/Checkboxen als dünne Liste untereinander. */
.tools-test__placement {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;

  padding: 2px 16px 6px;
}

.tools-test__placement :deep(.q-checkbox),
.tools-test__placement :deep(.q-toggle) {
  min-height: 0;
  padding: 0;

  font-size: 12px;
  line-height: 1.2;
}

/* Testbühne: 70 % der Bildschirmhöhe, Begrenzung für laufende Animationen. */
.tools-test__stage {
  position: relative;

  height: 70vh;
  min-height: 320px;
  margin: 0 16px 4px;
  overflow: hidden;

  border: 1px solid rgba(127, 127, 127, 0.3);
  border-radius: 12px;

  background: transparent;
}

.tools-test__stage-label {
  position: absolute;
  top: 8px;
  left: 10px;

  font-size: 9px;
  letter-spacing: 0.08em;
  text-transform: uppercase;

  opacity: 0.5;
}

.tools-test__stage-legend {
  position: absolute;
  top: 8px;
  right: 10px;

  font-size: 9px;
  letter-spacing: 0.06em;
  text-transform: uppercase;

  opacity: 0.5;
}

.tools-test__design-group {
  display: flex;
  flex-wrap: nowrap;
  align-items: flex-start;
  gap: 8px;
}

.tools-test__design-title-wrap {
  display: flex;
  flex: 0 0 120px;
  align-items: center;
  gap: 4px;

  min-width: 120px;
  min-height: 24px;
}

.tools-test__design-title {
  flex: 1 1 auto;

  min-width: 0;
  overflow: hidden;

  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  text-overflow: ellipsis;
  white-space: nowrap;

  opacity: 0.7;
}

.tools-test__design-color {
  flex: none;

  width: 16px !important;
  min-width: 16px !important;
  height: 16px !important;
  min-height: 16px !important;
  padding: 0 !important;

  border-width: 1px !important;
}

.tools-test__design-color :deep(.q-icon) {
  font-size: 10px !important;
}

.tools-test__design-variants {
  display: flex;
  flex: 1 1 auto;
  flex-wrap: wrap;
  gap: 6px;

  min-width: 0;
  margin-top: 0;
}

.tools-test__design-btn {
  min-width: 44px;

  color: #666;
}

/* Besondere Design-Buttons (DM3-4, FI1+2, LS2, HE5) in Secondary-Farbe, alle anderen dunkelgrau. */
.tools-test__design-btn--secondary {
  color: var(--q-secondary);
}

/* Loop- und Maus-verankerte Designs: kleines Icon links vom Code. */
.tools-test__design-btn-loop,
.tools-test__design-btn-mouse {
  margin-right: 3px;
  color: currentColor !important;
  opacity: 1 !important;
  filter: none;
}

.tools-test__design-btn-loop {
  margin-right: 4px;
}

/* Auf der Buffs-Seite verwendete Animationen: kleiner Punkt am Button-Code. */
.tools-test__design-btn-buff-dot {
  display: inline-block;

  width: 5px;
  height: 5px;
  margin-left: 4px;

  border-radius: 50%;

  background: var(--q-primary);
  vertical-align: middle;
}

/* Direktlink aus der Buffs-Seite: Button kurz hervorheben. */
.tools-test__design-btn--highlight {
  outline: 2px solid var(--q-primary);
  outline-offset: 2px;

  animation: tools-test-buff-highlight 1.1s ease-in-out 2;
}

@keyframes tools-test-buff-highlight {
  0%,
  100% {
    filter: brightness(1);
  }

  50% {
    filter: brightness(1.45);
  }
}

@media (prefers-reduced-motion: reduce) {
  .tools-test__design-btn--highlight {
    animation: none;
  }
}

/* Aktive Design-Animation: Button leuchtet, erneuter Klick stoppt sie.
   `!important` beim Glow, weil `.toolbar-btn` box-shadow/border global auf
   none setzt. */
.tools-test__design-btn--active {
  color: var(--q-primary) !important;

  border-color: var(--q-primary) !important;
  background: color-mix(in srgb, var(--q-primary) 20%, transparent) !important;

  box-shadow:
    0 0 12px color-mix(in srgb, var(--q-primary) 55%, transparent),
    inset 0 0 8px color-mix(in srgb, var(--q-primary) 25%, transparent) !important;
}



/* Punkt unten rechts in der Bühne: Markierung für den Theatermodus. */
.tools-test__stage-dot {
  position: absolute;
  right: 10px;
  bottom: 10px;
  z-index: 5;

  width: 5px;
  height: 5px;

  border-radius: 50%;

  background: var(--q-primary);

  pointer-events: none;
}

/* Tooltip der Animations-Buttons: eine Zeile pro Bestandteil. */
.tools-test__tip {
  font-size: 11px;
  line-height: 1.45;
}

.tools-test__tip-line {
  display: flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}

.tools-test__tip-line :deep(.q-icon) {
  flex: none;
  opacity: 0.8;
}

/* Button-Start-Markierung fett oben; Loop-Markierung direkt darunter kursiv. */
.tools-test__tip-line--at-button {
  font-weight: 800;
}

.tools-test__tip-line--loop {
  font-style: italic;
}

.tools-test__card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  border: 1px solid rgba(0, 0, 0, 0.12);
  border-radius: 12px;
  padding: 12px 14px;
}

body.body--dark .tools-test__card {
  border-color: rgba(255, 255, 255, 0.16);
}

.tools-test__head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.tools-test__icon {
  color: var(--q-primary);
}

.tools-test__desc {
  font-size: 0.85rem;
  opacity: 0.75;
}

.tools-test__result {
  font-size: 0.85rem;
  padding: 6px 10px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.04);
}

body.body--dark .tools-test__result {
  background: rgba(255, 255, 255, 0.06);
}

.tools-test__result--ok {
  color: var(--q-positive);
}

.tools-test__result--warn {
  color: var(--q-warning);
}

.tools-test__result--error {
  color: var(--q-negative);
}

.tools-test__details {
  margin-top: 4px;
  font-size: 0.75rem;
  opacity: 0.8;
  word-break: break-word;
}

.tools-test__run {
  align-self: flex-start;
  margin-top: auto;
}
</style>
