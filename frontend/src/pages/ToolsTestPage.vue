<template>
  <q-page>
    <wrapper-card>
      <wrapper-header :title="texts.title"/>

      <wrapper-text-block class="text-body2">
        {{ texts.intro }}
      </wrapper-text-block>

      <!-- ROUTEN-TEST: alle App-Pfade als Baum, Klick navigiert direkt. -->
      <wrapper-inline-header :label="texts.routeTreeLabel"/>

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

      <!-- ANIMATIONS-TEST: rein visuell, bucht nichts -->
      <wrapper-inline-header :label="texts.animationLabel"/>

      <wrapper-text-block class="text-body2">
        {{ texts.animationIntro }}
      </wrapper-text-block>

      <div class="tools-test__anim">
        <!-- Dieselbe Profil-Option wie im Skilltree – nur zum Testen hier. -->
        <div class="tools-test__anim-toggle">
          <q-toggle
            v-model="animateIndividually"
            dense
            label="Skillpunkte einzeln animieren"
          />

          <div class="text-caption text-grey-7">
            20 XP zählen auf der Hauptzahl auf (mit Wachsen/Bubbling bei Meilensteinen) - ohne Einzelzahlen.
          </div>
        </div>

        <div class="tools-test__anim-item">
          <q-btn
            unelevated
            no-caps
            class="tools-test__anim-btn tools-test__anim-btn--xp"
            icon="mdi-star-four-points"
            :style="{backgroundColor: xpColor}"
            @click="simulateReward('xp', $event)"
          >
            <span>{{ texts.spawnXp }}</span>

            <q-tooltip
              :offset="[0, 6]"
              class="tools-test__tip"
            >
              <div
                v-for="line in simulationDetails('xp')"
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

          <!-- Referenz wie RLG-Quests: Animation startet am Button-Mittelpunkt. -->
          <q-btn
            class="toolbar-btn tools-test__anim-anchor"
            outline
            dense
            no-caps
            size="11px"
            icon="mdi-cursor-default-click-outline"
            :style="{color: xpColor}"
            @click="simulateAtButton('xp', $event)"
          >
            <span>{{ texts.atButton }}</span>

            <q-tooltip
              :offset="[0, 6]"
              class="tools-test__tip"
            >
              <div
                v-for="line in simulationDetails('xp', true)"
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

          <color-swatch-picker
            v-model="xpColor"
            :label="texts.colorXp"
            :presets="COLOR_PRESETS"
            :presets-label="texts.suggestedColors"
            :recent-label="texts.lastUsed"
          />
        </div>

        <div class="tools-test__anim-item">
          <q-btn
            unelevated
            no-caps
            class="tools-test__anim-btn tools-test__anim-btn--mastery"
            icon="mdi-dumbbell"
            :style="{backgroundColor: masteryColor}"
            @click="simulateReward('mastery', $event)"
          >
            <span>{{ texts.spawnMastery }}</span>

            <q-tooltip
              :offset="[0, 6]"
              class="tools-test__tip"
            >
              <div
                v-for="line in simulationDetails('mastery')"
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

          <!-- Referenz wie RLG-Quests: Animation startet am Button-Mittelpunkt. -->
          <q-btn
            class="toolbar-btn tools-test__anim-anchor"
            outline
            dense
            no-caps
            size="11px"
            icon="mdi-cursor-default-click-outline"
            :style="{color: masteryColor}"
            @click="simulateAtButton('mastery', $event)"
          >
            <span>{{ texts.atButton }}</span>

            <q-tooltip
              :offset="[0, 6]"
              class="tools-test__tip"
            >
              <div
                v-for="line in simulationDetails('mastery', true)"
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

          <color-swatch-picker
            v-model="masteryColor"
            :label="texts.colorMastery"
            :presets="COLOR_PRESETS"
            :presets-label="texts.suggestedColors"
            :recent-label="texts.lastUsed"
          />
        </div>

        <div class="tools-test__anim-item">
          <q-btn
            unelevated
            no-caps
            class="tools-test__anim-btn tools-test__anim-btn--skill"
            icon="mdi-arrow-up-bold-circle-outline"
            :style="{backgroundColor: skillLevelColor}"
            @click="simulateReward('skill-level', $event)"
          >
            <span>{{ texts.spawnSkillLevel }}</span>

            <q-tooltip
              :offset="[0, 6]"
              class="tools-test__tip"
            >
              <div
                v-for="line in simulationDetails('skill-level')"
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

          <color-swatch-picker
            v-model="skillLevelColor"
            :label="texts.colorSkillLevel"
            :presets="COLOR_PRESETS"
            :presets-label="texts.suggestedColors"
            :recent-label="texts.lastUsed"
          />
        </div>

        <div class="tools-test__anim-item">
          <q-btn
            unelevated
            no-caps
            class="tools-test__anim-btn tools-test__anim-btn--level"
            icon="mdi-trophy-outline"
            :style="{backgroundColor: levelUpColor}"
            @click="simulateReward('profile-level', $event)"
          >
            <span>{{ texts.spawnProfileLevel }}</span>

            <q-tooltip
              :offset="[0, 6]"
              class="tools-test__tip"
            >
              <div
                v-for="line in simulationDetails('profile-level')"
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

          <color-swatch-picker
            v-model="levelUpColor"
            :label="texts.colorLevelUp"
            :presets="COLOR_PRESETS"
            :presets-label="texts.suggestedColors"
            :recent-label="texts.lastUsed"
          />
        </div>

        <div class="tools-test__anim-item">
          <q-btn
            unelevated
            no-caps
            class="tools-test__anim-btn tools-test__anim-btn--mastered"
            icon="mdi-crown-outline"
            :style="{backgroundColor: masteredColor}"
            @click="simulateReward('skill-mastered', $event)"
          >
            <span>{{ texts.spawnMastered }}</span>

            <q-tooltip
              :offset="[0, 6]"
              class="tools-test__tip"
            >
              <div
                v-for="line in simulationDetails('skill-mastered')"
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

          <color-swatch-picker
            v-model="masteredColor"
            :label="texts.colorMastered"
            :presets="COLOR_PRESETS"
            :presets-label="texts.suggestedColors"
            :recent-label="texts.lastUsed"
          />
        </div>

        <q-btn
          unelevated
          no-caps
          class="toolbar-btn tools-test__vignette-btn"
          color="grey-10"
          text-color="white"
          icon="mdi-weather-night"
          @click="startVignetteTest()"
        >
          <span>{{ texts.vignetteTest }}</span>

          <q-tooltip
            :offset="[0, 6]"
            class="tools-test__tip"
          >
            <div
              v-for="line in vignetteTestDetails()"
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

      <!-- Design-Test für Animationen: je Typ eine Zeile mit Versions-Buttons.
           V1 ist immer die aktuell ausgelieferte Animation; weitere Versionen
           kommen als zusätzliche Codes (z. B. LU2) in `variants` dazu. -->
      <wrapper-inline-header :label="texts.animationDesigns"/>

      <!-- Testbühne: Ort und Ebenen steuern die Checkboxen über der Design-Liste. -->
      <div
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
          <div class="tools-test__design-title">{{ group.title }}</div>

          <div class="tools-test__design-variants">
            <q-btn
              v-for="variant in group.variants"
              :key="variant.code"
              :class="[
                'toolbar-btn',
                'tools-test__design-btn',
                {
                  'tools-test__design-btn--secondary': isSecondaryDesign(group.key, variant),
                  'tools-test__design-btn--active': isDesignButtonActive(group.key, variant)
                }
              ]"
              :aria-pressed="isDesignButtonActive(group.key, variant)"
              dense
              no-caps
              outline
              size="11px"
              @click="triggerDesignVariant(group.key, variant, $event)"
            >
              <span>{{ variant.code }}</span>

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

      <!-- Reward-Layer liegt global im MainLayout. -->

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
    </wrapper-card>
  </q-page>
</template>

<script setup>
import {computed, onBeforeUnmount, onMounted, reactive, ref} from 'vue'
import {useRouter} from 'vue-router'

import {getGlobalLanguage} from '@/utils/browserUtils'
import {useCharacterStats} from '@/composables/useCharacterStats'
import {rewardStyles} from '@/data/rewardStyles'

import {storageService} from '@/services/storage/storageService'
import {fileSystemService} from '@/services/files/fileSystemService'
import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {getSessionEmail} from '@/services/sync/syncService'

import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {setTrackingDisplay} from '@/services/skilltree/trackingRewardSettings'
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useStoreQuestStatistics} from '@/stores/RLG/storeQuestStatistics'
import {useStoreNutrition} from '@/stores/nutrition/storeNutrition'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import ColorSwatchPicker from '@/components/general/ColorSwatchPicker.vue'
import FloatingRewardLayer from '@/components/rewards/FloatingRewardLayer.vue'
import VignetteLayer from '@/components/overlay/VignetteLayer.vue'
import StreakOverlay from '@/components/overlay/StreakOverlay.vue'
import HealOverlay from '@/components/overlay/HealOverlay.vue'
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
const router = useRouter()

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

// Level-Up-Szene (VG1): 4,5 s, Vignette steuert der gemeinsame Toggle.
const VIGNETTE_HOLD_MS = 4500
const vignetteDesign = ref('v1')
let vignetteTimer = null

// Gemeinsame Vignette für ALLE Animationstests: Der Toggle oben (Default aus)
// entscheidet, ob eine Szene auf schwarzem Hintergrund läuft. Ort/Ebene
// steuern die beiden Platzierungs-Checkboxen über der Design-Liste.
const vignetteEnabled = ref(false)
const vignetteRunning = ref(false)
const animationInTheater = ref(false)
const animationOverHeader = ref(false)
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

// VG2-Sequenz: Streifen bei 0,5 s, Level-Up bei 3 s, Vignette danach aus.
const streaksActive = ref(false)
let streakOnTimer = null
let streakOffTimer = null
let levelUpTimer = null

// Heal-Design-Test: Vignette als dunkle Bühne, Heal-Overlay einmalig
// 4–6 s + 1 s Fade (Szenen laufen länger als die reinen Linien).
const healActive = ref(false)
const healVariant = ref('neon')
let healTimer = null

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
  return `${key}:${variant?.code ?? ''}`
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

// Light-Coins-Test (LC1, LC1-L/L2/L3/L4): fallende, drehende Lichtmünzen im Vollbild.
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
  clearTimeout(damageTimer)
  clearTimeout(fireTimer)
  clearTimeout(teleportTimer)
  clearTimeout(streakOnTimer)
  clearTimeout(streakOffTimer)
  clearTimeout(levelUpTimer)

  clearActiveDesignGroup('damage')
  clearActiveDesignGroup('fire')
  clearActiveDesignGroup('vignette')
  clearActiveDesignGroup('teleport')

  healVariant.value = variant
  streaksActive.value = false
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
 * Teleport-Design-Test (TP1–TP3): Wirbel-Portal in der Mitte, einmalige
 * Szene; der Button bleibt bis inklusive Ausblenden (700 ms) aktiv.
 *
 * @param {'swirl'|'vortex'|'rift'} [kind]
 * @param {number} [duration]
 */
function startTeleportTest(kind = 'swirl', duration = 4500) {
  clearTimeout(teleportTimer)
  clearTimeout(healTimer)
  clearTimeout(damageTimer)
  clearTimeout(fireTimer)
  clearTimeout(vignetteTimer)
  clearTimeout(streakOnTimer)
  clearTimeout(streakOffTimer)
  clearTimeout(levelUpTimer)

  clearActiveDesignGroup('heal')
  clearActiveDesignGroup('damage')
  clearActiveDesignGroup('fire')
  clearActiveDesignGroup('vignette')

  healActive.value = false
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
  clearTimeout(fireTimer)
  clearTimeout(teleportTimer)
  clearTimeout(vignetteTimer)
  clearTimeout(streakOnTimer)
  clearTimeout(streakOffTimer)
  clearTimeout(levelUpTimer)

  clearActiveDesignGroup('heal')
  clearActiveDesignGroup('fire')
  clearActiveDesignGroup('vignette')
  clearActiveDesignGroup('teleport')

  healActive.value = false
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
  clearTimeout(damageTimer)
  clearTimeout(teleportTimer)
  clearTimeout(vignetteTimer)
  clearTimeout(streakOnTimer)
  clearTimeout(streakOffTimer)
  clearTimeout(levelUpTimer)

  clearActiveDesignGroup('heal')
  clearActiveDesignGroup('damage')
  clearActiveDesignGroup('vignette')
  clearActiveDesignGroup('teleport')

  healActive.value = false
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

// Menge/Tempo der Strahlen je Vignette-Design (VG2 = Streifen, VG3 = Strahlen).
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

// VG2–VG6 sind die Referenzen aus denselben Streifen-Layern.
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
    // Ausblenden statt hartem Abschalten (VG2/VG2-2 kurz, sonst länger).
    fadeOut: design === 'v2' || design === 'v13' ? 900 : 1500
  }]
})

// VG2–VG6: Streifen-Layer für die Bühne (gemeinsame Vignette regelt der Toggle oben).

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
  clearTimeout(damageTimer)
  clearTimeout(fireTimer)
  clearTimeout(teleportTimer)

  healActive.value = false
  damageActive.value = false
  fireActive.value = false
  teleportActive.value = false

  clearActiveDesignGroup('heal')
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
      // VG3-2/VG2-2 nutzen das V1-Design; die Ebene regelt die Platzierung.
      design: (design === 'v10' || design === 'v13') ? 'v1' : design,
      x: point?.x,
      y: point?.y,
      surface: 'tools-test',
      tag: 'vignette'
    })
  }

  if (design === 'v5' || design === 'v6') {
    // VG5 (großes Level-Up) und VG6 (normales Level-Up): gleicher Ablauf.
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
    // VG2/VG3/VG4: Strahlen nach 0,5 s, Level-Up nach 3 s.
    // VG3: 7 s Strahlen; VG4: 10 s Aufbau (3,125/6,25/12,5/25/50 %),
    // Vignette hält 10,5 s. VG2-2 (v13) nutzt exakt die VG2-Zeiten.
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

function closeVignette() {
  clearTimeout(vignetteTimer)
  clearTimeout(streakOnTimer)
  clearTimeout(streakOffTimer)
  clearTimeout(levelUpTimer)
  clearTimeout(healTimer)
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

/**
 * Animations-Design-Test: eine Zeile pro Belohnungstyp, jede Zeile startet
 * dieselbe Animation wie der große Button (V1 = aktueller Stand). Neue
 * Design-Versionen bekommen einfach einen weiteren Code (z. B. `LU1-2`).
 */
const animationDesignGroups = computed(() => [
  {key: 'xp', title: label('XP', 'XP'), variants: [{code: 'XP1', design: 'v1'}, {code: 'XP1-2', design: 'v3'}, {code: 'XP4', design: 'v4'}, {code: 'XP5', design: 'v5'}, {code: 'XP6', design: 'v6'}]},
  {key: 'mastery', title: label('Mastery', 'Mastery'), variants: [{code: 'MP1', design: 'v1'}, {code: 'MP1-2', design: 'v3'}]},
  {key: 'skill-level', title: label('Skill-Level', 'Skill level'), variants: [{code: 'SL1', design: 'v1'}]},
  {key: 'profile-level', title: label('Level-Up', 'Level up'), variants: [{code: 'LU1', design: 'v1'}, {code: 'LU1-2', design: 'v17'}, {code: 'LU1-3', design: 'v2'}, {code: 'LU1-2-2', design: 'v18'}, {code: 'LU1-2-3', design: 'v19'}, {code: 'LU1-2-4', design: 'v20'}]},
  {key: 'skill-mastered', title: label('Gemeistert', 'Mastered'), variants: [{code: 'GM1', design: 'v1'}, {code: 'GM2', design: 'v2'}]},
  {key: 'vignette', title: label('Vignette', 'Vignette'), variants: [
    {code: 'VG1', design: 'v1'},
    {code: 'VG2', design: 'v2'},
    {code: 'VG2-2', design: 'v13'},
    {code: 'VG3', design: 'v3'},
    {code: 'VG3-2', design: 'v10'},
    {code: 'VG4', design: 'v4'},
    {code: 'VG5', design: 'v5'},
    {code: 'VG6', design: 'v6'}
  ]},
  {key: 'heal', title: label('Heal', 'Heal'), variants: [
    {code: 'HE1', design: 'v1'},
    {code: 'HE2', design: 'v11'},
    {code: 'HE1+2', design: 'v12'},
    {code: 'HE2-2', design: 'v2'},
    {code: 'HE2-3', design: 'v5'},
    {code: 'HE2-4', design: 'v13'},
    {code: 'HE2-5', design: 'v14'},
    {code: 'HE3', design: 'v3'},
    {code: 'HE3-2', design: 'v9'},
    {code: 'HE4', design: 'v4'},
    {code: 'HE5', design: 'v6'},
    {code: 'HE6', design: 'v7'},
    {code: 'HE7', design: 'v8'}
  ]},
  {key: 'damage', title: label('Damage', 'Damage'), variants: [
    {code: 'DM1', design: 'v1'},
    {code: 'DM1-2', design: 'v6'},
    {code: 'DM1-3', design: 'v11'},
    {code: 'DM1-4', design: 'v12'},
    {code: 'DM2', design: 'v2'},
    {code: 'DM2-2', design: 'v16'},
    {code: 'DM3', design: 'v3'},
    {code: 'DM3-2', design: 'v8'},
    {code: 'DM3-3', design: 'v9'},
    {code: 'DM3-4', design: 'v14'},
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
    {code: 'FI3-2-L', design: 'v11'},
    {code: 'FI3-5', design: 'v9'},
    {code: 'FI3-6', design: 'v10'}
  ]},
  {key: 'shine', title: label('Shine', 'Shine'), variants: [{code: 'SH1', design: 'v1'}, {code: 'SH2', design: 'v2'}, {code: 'SH3', design: 'v3'}, {code: 'SH3-2', design: 'v4'}]},
  {key: 'light-coins', title: label('Light Coins', 'Light Coins'), variants: [{code: 'LC1', design: 'v1'}, {code: 'LC1-L', design: 'v4'}, {code: 'LC1-L2', design: 'v5'}, {code: 'LC1-L3', design: 'v6'}, {code: 'LC1-L4', design: 'v7'}, {code: 'LC1-L5', design: 'v8'}, {code: 'LC1-L6', design: 'v9'}]},
  {key: 'teleport', title: label('Teleport', 'Teleport'), variants: [{code: 'TP1', design: 'v1'}, {code: 'TP2', design: 'v2'}, {code: 'TP3', design: 'v3'}]}
])

/**
 * Secondary-Markierung für besondere Design-Buttons: `DM3-4`, `FI1+2`
 * (Fire-Overlay-Mix), `VG2` und `HE5`. Alle anderen bleiben dunkelgrau;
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

  if (key === 'heal') {
    const map = {
      v1: [label('Neon-Grün', 'Neon green'), label('fallende Sporen', 'falling motes'), label('weicher Glow', 'soft glow')],
      v12: [label('Neon-Grün + Wasser-Grün', 'Neon green + water green'), label('fallende Sporen kombiniert', 'combined falling motes'), label('nur Partikel', 'particles only')],
      v2: [label('Bänder', 'Bands'), label('Wasser-Grün', 'Water green'), label('Sporen', 'Motes')],
      v13: [label('Lichtstrahlen (oben verankert)', 'Light rays (top anchored)'), label('werden länger', 'grow longer'), label('langsam fast vertikal', 'slowly near vertical'), label('Wasser-Grün + Sporen', 'Water green + motes')],
      v14: [label('Lichtstrahlen (lang)', 'Light rays (long)'), label('wie HE2-4, ~1,9× langsamer', 'like HE2-4, ~1.9× slower'), label('werden länger', 'grow longer'), label('Wasser-Grün + Sporen', 'Water green + motes')],
      v5: [label('Bänder wachsen', 'Bands grow'), label('Glow je Band', 'Glow per band'), label('Summen-Glow', 'Sum glow')],
      v11: [label('Wasser-Grün', 'Water green'), label('fallende Sporen', 'falling motes'), label('ohne Bänder', 'no bands')],
      v3: [label('Fäden', 'Threads'), label('Atem-Kern', 'Breathing core'), label('Sporen', 'Motes')],
      v9: [label('Fäden (Kern satt)', 'Threads (saturated core)'), label('Radialmaske', 'Radial mask'), label('Atem-Kern', 'Breathing core')],
      v4: [label('Fäden flexen', 'Threads flex'), 'Glow'],
      v6: [label('Sonnenaufgang', 'Sunrise'), label('Lichtschäfte', 'Light shafts'), label('Horizont-Glow', 'Horizon glow'), label('Sporen', 'Motes')],
      v7: [label('Quelle', 'Wellspring'), label('Ringe (wachsend)', 'Rings (growing)'), label('Kern', 'Core'), label('Sporen', 'Motes')],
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
      v14: [
        label('3–5 Cluster', '3–5 clusters'),
        label('1–3 Striche je Cluster', '1–3 strokes per cluster'),
        label('10–70 vw / mobil 5–150 vw', '10–70vw / mobile 5–150vw')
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
 * Tooltip für die großen Simulations-Buttons oben.
 *
 * @param {string} key
 * @param {boolean} [atButton]
 * @returns {string[]}
 */
function simulationDetails(key, atButton = false) {
  const lines = []

  if (atButton) {
    lines.push(label('Am Button', 'At button'))
  }

  lines.push(...placementLines(), ...rewardLines(key))

  return lines
}

/**
 * Tooltip für den großen Vignette-Test-Button.
 *
 * @returns {string[]}
 */
function vignetteTestDetails() {
  return [
    ...placementLines(),
    label('Level-Up', 'Level up'),
    label('Vignette: Toggle oben', 'Vignette: toggle above')
  ]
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
    // FI3-2-L (v11) ist die Loop-Kopie von FI3-2-2 und läuft im Test 28 s;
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

  // Damage: DM1 → DM1-4 = Rand-Glut in vier Stufen (immer stärker),
  // DM1-3/DM1-4 flashen einmal, DM1-4 global;
  // DM2 = Flash, DM2-2 = Flash + ein großer 3-Klauen-Hieb (synchron zum
  // zweiten Flash), DM3 = Kratzer, DM3-2/DM3-3 = mehr/größere Klauen,
  // DM3-4 = alle drei Kratzer-Stufen zusammen,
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
      v15: 'edge-scratch-many',
      v16: 'flash-scratch'
    }
    const damageDurations = {
      edge: 2400,
      'edge-deep': 2800,
      'edge-deep-once': 2400,
      'edge-deep-once-max': 2600,
      flash: 1600,
      'flash-scratch': 1600,
      scratches: 2200,
      'scratches-more': 2400,
      'scratches-max': 2600,
      'scratches-all': 3000,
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
  // HE3 = Atemlicht (mint, aufsteigende Fäden, atmender Kern, 6 s),
  // HE3-2 = HE3 mit gesättigtem Kern und dunklem Grün nach außen,
  // HE3-2 = HE3 mit gesättigtem Kern und dunklem Grün nach außen,
  // HE5 = Sonnenaufgang, HE6 = Quelle (Ringe), HE7 = Herzlicht.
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
      v11: 'aqua-motes',
      v6: 'dawn',
      v7: 'well',
      v8: 'pulse',
      v9: 'breathe-fade'
    }
    const healKind = healVariants[design] ?? 'neon'
    const sceneVariants = ['breathe', 'breathe-fade', 'dawn', 'well', 'pulse']
    const duration = healKind === 'aqua-rays'
      ? 8000
      : (healKind === 'aqua-rays-long'
          ? 15200
          : (healKind === 'pulse' ? 5000 : (sceneVariants.includes(healKind) ? 6000 : 4000)))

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
    // VG1, sonst 3 s), Vignette-Fade (1 s) und Streifen-Fade.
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
  clearTimeout(vignetteTimer)
  clearTimeout(streakOnTimer)
  clearTimeout(streakOffTimer)
  clearTimeout(levelUpTimer)
  clearTimeout(healTimer)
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
 * Rein visuelle Belohnung direkt am geklickten Button (XP/Mastery).
 *
 * @param {'xp'|'mastery'} type
 * @param {MouseEvent|null} event
 */
function simulateAtButton(type, event) {
  simulateReward(type, event, 'v1', placementPoint(event))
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

onMounted(async () => {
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
  animationInTheater: label('Animation in Theater-Sektion', 'Animation in theater section'),
  animationOverHeader: label('Animation über Header', 'Animation over header'),
  spawnXp: label('XP simulieren', 'Simulate XP'),
  spawnMastery: label('Mastery simulieren', 'Simulate mastery'),
  atButton: label('Am Button', 'At button'),
  spawnSkillLevel: label('Skill-Level simulieren', 'Simulate skill level'),
  spawnProfileLevel: label('Level-Up simulieren', 'Simulate level up'),
  spawnMastered: label('Gemeistert simulieren', 'Simulate mastered'),
  vignetteTest: label('Vignette-Test + Level-Up', 'Vignette test + level up'),
  animationDesigns: label('Animationsdesigns', 'Animation designs'),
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
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.tools-test__design-title {
  flex: 0 0 auto;

  min-width: 96px;

  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;

  opacity: 0.7;
}

.tools-test__design-variants {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;

  margin-top: 0;
}

.tools-test__design-btn {
  min-width: 44px;

  color: #666;
}

/* Besondere Design-Buttons (DM3-4, FI1+2, VG2, HE5) in Secondary-Farbe, alle anderen dunkelgrau. */
.tools-test__design-btn--secondary {
  color: var(--q-secondary);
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
