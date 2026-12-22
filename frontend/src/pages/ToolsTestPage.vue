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
          <q-checkbox
            v-model="animateIndividually"
            dense
            label="Skillpunkte einzeln animieren"
          />

          <div class="text-caption text-grey-7">
            20 XP erscheinen als 20 × „+1 XP“ (Brunnen) statt als eine Zahl.
          </div>
        </div>

        <!-- Gemeinsame Vignette für alle Animationstests, Default aus. -->
        <div class="tools-test__anim-toggle">
          <q-toggle
            v-model="vignetteEnabled"
            dense
            :label="texts.vignetteToggle"
          />

          <div class="text-caption text-grey-7">
            {{ texts.vignetteToggleHint }}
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
              >{{ line }}</div>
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
              >{{ line }}</div>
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
              >{{ line }}</div>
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
              >{{ line }}</div>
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
              >{{ line }}</div>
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
              >{{ line }}</div>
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
              >{{ line }}</div>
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
            >{{ line }}</div>
          </q-tooltip>
        </q-btn>
      </div>

      <!-- Design-Test für Animationen: je Typ eine Zeile mit Versions-Buttons.
           V1 ist immer die aktuell ausgelieferte Animation; weitere Versionen
           kommen als zusätzliche Codes (z. B. LU2) in `variants` dazu. -->
      <wrapper-inline-header :label="texts.animationDesigns"/>

      <!-- Testbühne: Design-Versionen (V2+) laufen nur hier, nie global. -->
      <div
        ref="stageRef"
        class="tools-test__stage"
      >
        <floating-reward-layer
          :design="stageDesign"
          within
        />

        <!-- Gemeinsame Bühnen-Vignette (nur mit Toggle an + laufender Szene). -->
        <vignette-layer
          :active="sharedVignetteActive && sceneInStage"
          design="v1"
          :fade-out="1000"
          within
          @close="closeVignette"
        />

        <!-- Level-Up-Referenz: In vielen Spielen ist ein Level-Up „aufsteigendes
             Licht" – eine Aura, die sich auflädt (z. B. Dragonball), oder
             Licht, das blitzschnell nach oben schießt. VG2–VG6 sind die
             Referenzen; VG7–VG9 kombinieren dieselben Layer neu:
             langsam/fließend (VG9), ladend (VG7), blitzartig (VG8). -->
        <template v-if="vignetteDesign !== 'v10' && vignetteDesign !== 'v13'">
          <streak-overlay
            v-for="(layer, index) in stageStreakLayers"
            :key="`${vignetteDesign}-${index}`"
            :active="streaksActive"
            v-bind="layer"
            within
          />
        </template>

        <span class="tools-test__stage-label">{{ texts.stageLabel }}</span>

        <span
          v-if="stageLegend"
          class="tools-test__stage-legend"
        >{{ stageLegend }}</span>

        <!-- Markierung: Dieser Rahmen ist der Theatermodus (V2–V9). -->
        <span
          class="tools-test__stage-dot"
          aria-hidden="true"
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
                {'tools-test__design-btn--primary': isPrimaryDesign(group.key, variant)}
              ]"
              dense
              no-caps
              outline
              size="11px"
              @click="triggerDesignVariant(group.key, variant, $event)"
            >
              <span>{{ variant.code }}</span>

              <span
                v-if="triggersTheater(group.key, variant)"
                class="tools-test__theater-dot"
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
                >{{ line }}</div>
              </q-tooltip>
            </q-btn>
          </div>
        </div>
      </div>

      <!-- Gemeinsame Vollbild-Vignette (nur mit Toggle an + laufender Szene). -->
      <vignette-layer
        :active="sharedVignetteActive && !sceneInStage"
        design="v1"
        :fade-out="1000"
        @close="closeVignette"
      />

      <!-- VG3-2: dieselben Strahlen wie VG3, aber global statt in der Bühne. -->
      <streak-overlay
        v-if="vignetteDesign === 'v10'"
        :active="streaksActive"
        :count-min="100"
        :count-max="200"
        :duration-min="0.7"
        :duration-max="7"
        :fade-out="1500"
        clear-end
        ray
      />

      <!-- VG2-2: VG2-Streifen global (ohne Bühne), gleiche Vignette. -->
      <streak-overlay
        v-if="vignetteDesign === 'v13'"
        :active="streaksActive"
        :count-min="30"
        :count-max="50"
        :duration-min="0.7"
        :duration-max="4.2"
        :fade-out="900"
        clear-end
      />

      <!-- Healing & Damage laufen wie VG1 global über der ganzen Seite. -->
      <heal-overlay
        :key="healVariant"
        :active="healActive"
        :variant="healVariant"
      />

      <damage-overlay
        :active="damageActive"
        :variant="damageVariant"
      />

      <xp-burst-overlay
        :key="burstRun"
        :active="burstActive"
        :color="burstColor"
        :x="burstPoint.x"
        :y="burstPoint.y"
        :flash="burstFlash"
        :particles="burstParticles"
      />

      <shine-overlay
        :key="shineRun"
        :active="shineActive"
        :drift="shineDrift"
      />

      <light-coins-overlay
        :key="lightCoinsRun"
        :active="lightCoinsActive"
        :single="lightCoinsSingle"
        :rain="lightCoinsRain"
      />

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
import XpBurstOverlay from '@/components/overlay/XpBurstOverlay.vue'
import ShineOverlay from '@/components/overlay/ShineOverlay.vue'
import LightCoinsOverlay from '@/components/overlay/LightCoinsOverlay.vue'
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

const {stats} = useCharacterStats()
const {
  spawn: spawnReward,
  spawnSkillReward,
  spawnLevelUp,
  clearDesign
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
// entscheidet, ob eine Szene auf schwarzem Hintergrund läuft. sceneInStage
// wählt die passende Fläche (Bühne oder globales Vollbild) – jeder Button nutzt
// dieselbe Vignette, keiner bringt mehr eine eigene mit.
const vignetteEnabled = ref(false)
const vignetteRunning = ref(false)
const sceneInStage = ref(false)
const sharedVignetteActive = computed(() => (
  vignetteEnabled.value && vignetteRunning.value
))
let sceneTimer = null
let sceneEndsAt = 0

/**
 * Merkt eine laufende Test-Szene für die gemeinsame Vignette (Dauer + Fläche).
 * Die Vignette selbst zeigt/versteckt ausschließlich der Toggle oben.
 *
 * @param {number} duration Szenendauer in ms
 * @param {boolean} stage true = Bühne, false = globales Vollbild
 */
function beginTestScene(duration = 0, stage = false) {
  const now = performance.now()
  const remaining = Math.max(0, sceneEndsAt - now)
  const total = Math.max(Number(duration) || 0, remaining)

  clearTimeout(sceneTimer)

  sceneInStage.value = stage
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

// XP4/XP5: Sterne (und optional Vignette-Flash) hinter der XP-Zahl.
const burstActive = ref(false)
const burstColor = ref('#21daeb')
const burstPoint = ref({x: 0, y: 0})
const burstFlash = ref(false)
const burstParticles = ref(false)
const burstRun = ref(0)
let burstTimer = null

// Shine-Design-Test: Lichtschein-Flash (SH1/SH2), 4,2 s gesamt (laden/Flash/Fade).
const shineActive = ref(false)
const shineDrift = ref(false)
const shineRun = ref(0)
let shineTimer = null

function startShineTest(drift = false) {
  clearTimeout(shineTimer)
  shineDrift.value = drift
  shineRun.value += 1
  shineActive.value = true
  beginTestScene(4200, false)

  shineTimer = setTimeout(() => {
    shineActive.value = false
  }, 4200)
}

// Light-Coins-Test (LC1/LC2): fallende, drehende Lichtmünzen im Vollbild, ca. 6 s.
const lightCoinsActive = ref(false)
const lightCoinsSingle = ref(false)
const lightCoinsRain = ref(false)
const lightCoinsRun = ref(0)
let lightCoinsTimer = null

function startLightCoinsTest(single = false, rain = false) {
  clearTimeout(lightCoinsTimer)
  lightCoinsSingle.value = single
  lightCoinsRain.value = rain
  lightCoinsRun.value += 1
  lightCoinsActive.value = true
  beginTestScene(6000, false)

  lightCoinsTimer = setTimeout(() => {
    lightCoinsActive.value = false
  }, 6000)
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
  clearTimeout(streakOnTimer)
  clearTimeout(streakOffTimer)
  clearTimeout(levelUpTimer)

  healVariant.value = variant
  streaksActive.value = false
  damageActive.value = false
  vignetteDesign.value = 'v1'
  healActive.value = true
  beginTestScene(duration, false)

  // Ausblenden mit 1 s Fade, danach ist alles weg.
  healTimer = setTimeout(() => {
    healActive.value = false
  }, duration)
}

function startDamageTest(variant, duration = 2200) {
  clearTimeout(damageTimer)
  clearTimeout(healTimer)
  clearTimeout(vignetteTimer)
  clearTimeout(streakOnTimer)
  clearTimeout(streakOffTimer)
  clearTimeout(levelUpTimer)

  healActive.value = false
  damageVariant.value = variant
  streaksActive.value = false
  vignetteDesign.value = 'v1'
  damageActive.value = true
  beginTestScene(duration, false)

  damageTimer = setTimeout(() => {
    damageActive.value = false
  }, duration)
}

// Menge/Tempo der Strahlen je Vignette-Design (VG2 = Streifen, VG3 = Strahlen).
const streakOptions = computed(() => {
  switch (vignetteDesign.value) {
    case 'v3':
      return {countMin: 100, countMax: 200, durationMin: 0.7, durationMax: 7, ray: true, ramp: false}
    case 'v4':
    case 'v5':
      return {countMin: 700, countMax: 1000, durationMin: 0.3, durationMax: 1.3, ray: true, ramp: true}
    default:
      return {countMin: 30, countMax: 50, durationMin: 0.7, durationMax: 4.2, ray: false, ramp: false}
  }
})

// VG2–VG6 sind die Referenzen; VG7–VG9 bauen aus denselben Streifen-Layern
// neue Level-Up-Szenen: ladende Aura, Blitz-Aufstieg, langsamer Himmelsfluss.
const stageStreakLayers = computed(() => {
  const design = vignetteDesign.value

  if (design === 'v5' || design === 'v6') {
    return [
      {countMin: 700, countMax: 1000, durationMin: 0.3, durationMax: 1.3, bandMin: 30, bandMax: 70, totalMs: 5000, fadeOut: 2000, ray: true, ramp: true},
      {countMin: 30, countMax: 50, durationMin: 0.7, durationMax: 4.2, bandMin: 30, bandMax: 70, fadeOut: 2000, clearEnd: true},
      {countMin: 100, countMax: 200, durationMin: 0.7, durationMax: 7, bandMin: 30, bandMax: 70, fadeOut: 2000, clearEnd: true, ray: true}
    ]
  }

  // VG7 „Aura": langsam aufladender Kern, darüber schnellere Funken.
  if (design === 'v7') {
    return [
      {countMin: 40, countMax: 70, durationMin: 2.5, durationMax: 5, bandMin: 30, bandMax: 70, ray: true, clearEnd: true, fadeOut: 1200},
      {countMin: 120, countMax: 180, durationMin: 0.8, durationMax: 2, bandMin: 40, bandMax: 60, ray: true, clearEnd: true, fadeOut: 1200},
      {countMin: 30, countMax: 50, durationMin: 0.2, durationMax: 0.5, bandMin: 45, bandMax: 55, ray: true, fadeOut: 1200}
    ]
  }

  // VG8 „Blitz": sehr dichte, extrem schnelle Strahlen.
  if (design === 'v8') {
    return [
      {countMin: 400, countMax: 700, durationMin: 0.15, durationMax: 0.45, bandMin: 30, bandMax: 70, ray: true, clearEnd: true, fadeOut: 900},
      {countMin: 60, countMax: 90, durationMin: 0.8, durationMax: 1.8, bandMin: 35, bandMax: 65, ray: true, clearEnd: true, fadeOut: 900}
    ]
  }

  // VG9 „Himmelsfluss": hohe, langsame Säulen plus ruhige Funken.
  if (design === 'v9') {
    return [
      {countMin: 40, countMax: 70, durationMin: 3, durationMax: 6, bandMin: 35, bandMax: 65, ray: true, clearEnd: true, fadeOut: 2000},
      {countMin: 60, countMax: 100, durationMin: 1.2, durationMax: 2.5, bandMin: 40, bandMax: 60, ray: true, clearEnd: true, fadeOut: 2000},
      {countMin: 20, countMax: 35, durationMin: 0.4, durationMax: 0.9, bandMin: 30, bandMax: 70, ray: true, clearEnd: true, fadeOut: 2000}
    ]
  }

  return [{
    countMin: streakOptions.value.countMin,
    countMax: streakOptions.value.countMax,
    durationMin: streakOptions.value.durationMin,
    durationMax: streakOptions.value.durationMax,
    ray: streakOptions.value.ray,
    ramp: streakOptions.value.ramp,
    clearEnd: design === 'v2' || design === 'v3',
    // Ausblenden statt hartem Abschalten (VG2 kurz, VG3/VG4 länger).
    fadeOut: design === 'v2' ? 900 : 1500
  }]
})

// VG2–VG9: Streifen-Layer für die Bühne (gemeinsame Vignette regelt der Toggle oben).

// Kurzlegende über der Bühne: sagt, was die aktuelle Szene zeigen soll.
const stageLegend = computed(() => {
  const design = vignetteDesign.value

  if (design === 'v5') return '1 Sparkle · 2 Stripes · 3 Swim'
  if (design === 'v7') return label('Aura · lädt auf', 'Aura · charging')
  if (design === 'v8') return label('Blitz · sofort', 'Lightning · instant')
  if (design === 'v9') return label('Fluss · langsam', 'Flow · slow')

  return ''
})

// Die Bühne rendert immer die gerade getestete Design-Version – so erscheint
// auch bei VG3–VG9 das Level-Up (identisch zur VG1-Animation) im Bühnenrahmen.
const stageDesign = computed(() => (
  ['v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'v9'].includes(vignetteDesign.value)
    ? vignetteDesign.value
    : 'v2'
))

// Testbühne für Design-Versionen (V2+): Koordinaten relativ zur Bühne.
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

function startVignetteTest(design = 'v1', point = null) {
  const from = Math.floor(Math.random() * 14) + 1
  const to = from + Math.floor(Math.random() * 2) + 1

  clearTimeout(vignetteTimer)
  clearTimeout(streakOnTimer)
  clearTimeout(streakOffTimer)
  clearTimeout(levelUpTimer)
  clearTimeout(healTimer)
  clearTimeout(damageTimer)

  healActive.value = false
  damageActive.value = false

  vignetteDesign.value = design
  streaksActive.value = false

  const stageScene = !(design === 'v1' || design === 'v10' || design === 'v13')

  const showLevelUp = () => {
    spawnLevelUp({
      from,
      to,
      color: levelUpColor.value,
      // VG3-2 nutzt das globale V1-Reward-Layer (Vollbild), nicht die Bühne.
      design: (design === 'v10' || design === 'v13') ? 'v1' : design,
      x: point?.x,
      y: point?.y
    })
  }

  if (design === 'v5' || design === 'v6') {
    // VG5 (großes Level-Up) und VG6 (normales Level-Up): gleicher Ablauf.
    // Ab Sekunde 3 faden Strahlen aus; die gemeinsame Vignette endet mit der Szene.
    beginTestScene(3000, stageScene)

    streakOnTimer = setTimeout(() => {
      streaksActive.value = true
    }, 500)

    levelUpTimer = setTimeout(showLevelUp, 3000)

    streakOffTimer = setTimeout(() => {
      streaksActive.value = false
    }, 3000)

    vignetteTimer = setTimeout(() => {
      clearDesign(design)
    }, 5000)

    return
  }

  if (design === 'v7' || design === 'v8' || design === 'v9') {
    // VG7–VG9: dieselbe Level-Up-Mechanik (Vignette + aufsteigendes Licht),
    // nur anders getaktet. VG7 = Aura lädt auf, VG8 = Blitz, VG9 = Fluss.
    const timing = {
      v7: {on: 300, level: 3200, off: 4500, hold: 6000},
      v8: {on: 200, level: 1800, off: 3000, hold: 4200},
      v9: {on: 400, level: 4200, off: 6000, hold: 8000}
    }[design]

    beginTestScene(timing.hold, stageScene)

    streakOnTimer = setTimeout(() => {
      streaksActive.value = true
    }, timing.on)

    levelUpTimer = setTimeout(showLevelUp, timing.level)

    streakOffTimer = setTimeout(() => {
      streaksActive.value = false
    }, timing.off)

    vignetteTimer = setTimeout(() => {
      streaksActive.value = false
    }, timing.hold)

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

    beginTestScene(holdMs, stageScene)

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

  beginTestScene(VIGNETTE_HOLD_MS, false)
  showLevelUp()
}

function closeVignette() {
  clearTimeout(vignetteTimer)
  clearTimeout(streakOnTimer)
  clearTimeout(streakOffTimer)
  clearTimeout(levelUpTimer)
  clearTimeout(healTimer)
  clearTimeout(damageTimer)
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
  burstActive.value = false
  shineActive.value = false
  lightCoinsActive.value = false
}

/**
 * Animations-Design-Test: eine Zeile pro Belohnungstyp, jede Zeile startet
 * dieselbe Animation wie der große Button (V1 = aktueller Stand). Neue
 * Design-Versionen bekommen einfach einen weiteren Code (z. B. `LU2`).
 */
const animationDesignGroups = computed(() => [
  {key: 'xp', title: label('XP', 'XP'), variants: [{code: 'XP1', design: 'v1'}, {code: 'XP2', design: 'v2'}, {code: 'XP3', design: 'v3'}, {code: 'XP4', design: 'v4'}, {code: 'XP5', design: 'v5'}, {code: 'XP6', design: 'v6'}]},
  {key: 'mastery', title: label('Mastery', 'Mastery'), variants: [{code: 'MP1', design: 'v1'}, {code: 'MP2', design: 'v2'}, {code: 'MP3', design: 'v3'}]},
  {key: 'skill-level', title: label('Skill-Level', 'Skill level'), variants: [{code: 'SL1', design: 'v1'}, {code: 'SL2', design: 'v2'}]},
  {key: 'profile-level', title: label('Level-Up', 'Level up'), variants: [{code: 'LU1', design: 'v1'}, {code: 'LU2', design: 'v2'}]},
  {key: 'skill-mastered', title: label('Gemeistert', 'Mastered'), variants: [{code: 'GM1', design: 'v1'}, {code: 'GM2', design: 'v2'}]},
  {key: 'vignette', title: label('Vignette', 'Vignette'), variants: [
    {code: 'VG1', design: 'v1'},
    {code: 'VG2', design: 'v2'},
    {code: 'VG2-2', design: 'v13'},
    {code: 'VG3', design: 'v3'},
    {code: 'VG3-2', design: 'v10'},
    {code: 'VG4', design: 'v4'},
    {code: 'VG5', design: 'v5'},
    {code: 'VG6', design: 'v6'},
    {code: 'VG7', design: 'v7'},
    {code: 'VG8', design: 'v8'},
    {code: 'VG9', design: 'v9'}
  ]},
  {key: 'heal', title: label('Heal', 'Heal'), variants: [
    {code: 'HE1', design: 'v1'},
    {code: 'HE2', design: 'v2'},
    {code: 'HE2-2', design: 'v5'},
    {code: 'HE3', design: 'v3'},
    {code: 'HE3-2', design: 'v9'},
    {code: 'HE4', design: 'v4'},
    {code: 'HE4-2', design: 'v10'},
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
    {code: 'DM3', design: 'v3'},
    {code: 'DM3-2', design: 'v8'},
    {code: 'DM3-3', design: 'v9'},
    {code: 'DM3-4', design: 'v14'},
    {code: 'DM4', design: 'v4'},
    {code: 'DM5', design: 'v5'},
    {code: 'DM6', design: 'v7'},
    {code: 'DM6-2', design: 'v15'}
  ]},
  {key: 'shine', title: label('Shine', 'Shine'), variants: [{code: 'SH1', design: 'v1'}, {code: 'SH2', design: 'v2'}]},
  {key: 'light-coins', title: label('Light Coins', 'Light Coins'), variants: [{code: 'LC1', design: 'v1'}, {code: 'LC2', design: 'v2'}, {code: 'LC3', design: 'v3'}]}
])

/**
 * „Theatermodus“: V2+ laufen in der Testbühne (der Punkt im Rahmen unten
 * rechts), V1 läuft global über den Layer im MainLayout. Heal und Damage
 * laufen wie VG1 global im Vollbild. XP3/MP3 laufen direkt am Button und
 * tragen deshalb keinen Punkt.
 *
 * @param {string} key Typ aus `animationDesignGroups`
 * @param {{code: string, design: string}} variant Gewählte Version
 * @returns {boolean} true = Bühne, false = global
 */
function triggersTheater(key, variant) {
  if (
    (key === 'xp' || key === 'mastery') &&
    ['v3', 'v4', 'v5', 'v6'].includes(variant?.design)
  ) {
    return false
  }

  // VG3-2/VG2-2 laufen bewusst global im Vollbild (wie VG1), nicht in der Bühne.
  if (key === 'vignette' && (variant?.design === 'v10' || variant?.design === 'v13')) {
    return false
  }

  // Heal und Damage laufen ebenfalls global, nicht in der Bühne.
  if (key === 'heal' || key === 'damage') {
    return false
  }

  // Shine und Light Coins laufen immer global im Vollbild.
  if (key === 'shine' || key === 'light-coins') {
    return false
  }

  return (variant?.design ?? 'v1') !== 'v1'
}

/**
 * DM3-4 ist der einzige Button mit Primary-Text; alle anderen Design-Buttons
 * bleiben dunkelgrau.
 *
 * @param {string} key
 * @param {{code: string, design: string}} variant
 * @returns {boolean}
 */
function isPrimaryDesign(key, variant) {
  return key === 'damage' && variant?.design === 'v14'
}

/**
 * Kurzliste der Bestandteile für die Tooltips: erst der Modus (global,
 * Bühne, am Button), darunter die Bausteine der Animation.
 *
 * @param {string} key
 * @param {{code: string, design: string}} variant
 * @returns {string[]}
 */
function variantMode(key, variant) {
  if (
    (key === 'xp' || key === 'mastery') &&
    ['v3', 'v4', 'v5', 'v6'].includes(variant?.design)
  ) {
    return label('Am Button', 'At button')
  }

  // DM1-4 zeigt dieselbe Glut global im Vollbild.
  if (key === 'damage' && variant?.design === 'v12') {
    return label('Vollbild (global)', 'Full view (global)')
  }

  if (key === 'heal' || key === 'damage') {
    return label('Vollbild (global)', 'Full view (global)')
  }

  if (triggersTheater(key, variant)) {
    return label('Theater (Bühne)', 'Theater (stage)')
  }

  return label('Vollbild (global)', 'Full view (global)')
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
  const lines = [variantMode(key, variant)]

  if (['xp', 'mastery', 'skill-level', 'profile-level', 'skill-mastered'].includes(key)) {
    const extra = []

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
      v7: [label('Aura (aufladen)', 'Aura (charging)'), label('Funken (schnell)', 'Fast sparkles')],
      v8: [label('Blitz-Strahlen', 'Lightning rays'), label('Grundlicht', 'Base light')],
      v9: [label('Fluss-Säulen', 'Flow columns'), label('ruhige Funken', 'Calm sparkles')],
      v10: [label('Strahlen', 'Rays')],
      v13: [label('Streifen', 'Stripes')]
    }

    return [...lines, ...(map[design] ?? [])]
  }

  if (key === 'heal') {
    const map = {
      v1: [label('Fäden', 'Threads'), 'Glow', label('Sporen', 'Motes')],
      v2: [label('Bänder', 'Bands'), label('Wasser-Grün', 'Water green'), label('Sporen', 'Motes')],
      v5: [label('Bänder wachsen', 'Bands grow'), label('Glow je Band', 'Glow per band'), label('Summen-Glow', 'Sum glow')],
      v3: [label('Fäden', 'Threads'), label('Atem-Kern', 'Breathing core'), label('Sporen', 'Motes')],
      v9: [label('Fäden (Kern satt)', 'Threads (saturated core)'), label('Radialmaske', 'Radial mask'), label('Atem-Kern', 'Breathing core')],
      v4: [label('Fäden flexen', 'Threads flex'), 'Glow'],
      v10: [label('halbe Höhe', 'Half height'), label('Bezier-Kurven pendeln', 'Bezier curves shift')],
      v6: [label('Sonnenaufgang', 'Sunrise'), label('Lichtschäfte', 'Light shafts'), label('Horizont-Glow', 'Horizon glow'), label('Sporen', 'Motes')],
      v7: [label('Quelle', 'Wellspring'), label('Ringe (wachsend)', 'Rings (growing)'), label('Kern', 'Core'), label('Sporen', 'Motes')],
      v8: [label('Herzlicht', 'Heart light'), label('Doppelpuls', 'Double pulse'), label('Beat-Ringe', 'Beat rings')]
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
    if (design === 'v3') {
      return [
        ...lines,
        label('Coin-Regen', 'Coin rain'),
        label('Oben startend, mittig dichter', 'Starts top, denser in center'),
        label('Langsam beginnend, mehr werdend', 'Slow start, increasing'),
        label('3,4 s Aufbau · gesamt ca. 6 s', '3.4 s build-up · approx. 6 s'),
        label('Vollbild, halbtransparent', 'Full page, translucent')
      ]
    }

    if (design === 'v2') {
      return [
        ...lines,
        label('Ein großer Licht-Coin', 'One large light coin'),
        label('Mitte, langsam fallend', 'Center, slow fall'),
        label('Drehung + Glanz-Blitz', 'Spin + glint flash'),
        label('Licht-/Schattenseite', 'Bright/shadow side'),
        label('Vollbild, halbtransparent', 'Full page, translucent'),
        label('ca. 6 s', 'approx. 6 s')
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
    if (design === 'v2') {
      return [
        ...lines,
        label('Lichtschein', 'Light flash'),
        label('Streifen (Bezier, geblurrt)', 'Stripes (bezier, blurred)'),
        label('Streifen wandern nach rechts', 'Stripes drift right'),
        label('Verschiedene Tempi', 'Different speeds'),
        label('Oval, Rand weich', 'Oval, soft edge'),
        label(
          '1,2 s laden · 0,4 s Flash · 2,6 s Fade',
          '1.2 s charge · 0.4 s flash · 2.6 s fade'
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

  return lines
}

/**
 * Tooltip für die großen Simulations-Buttons oben (immer global bzw. am Button).
 *
 * @param {string} key
 * @param {boolean} [atButton]
 * @returns {string[]}
 */
function simulationDetails(key, atButton = false) {
  const mode = atButton
    ? label('Am Button', 'At button')
    : label('Vollbild (global)', 'Full view (global)')

  return [mode, ...rewardLines(key)]
}

/**
 * Tooltip für den großen Vignette-Test-Button (VG1, global).
 *
 * @returns {string[]}
 */
function vignetteTestDetails() {
  return [
    label('Vollbild (global)', 'Full view (global)'),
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
 * @param {MouseEvent|null} event Klick-Event (für XP3/MP3 am Button)
 */
function triggerDesignVariant(key, variant, event = null) {
  const design = variant?.design ?? 'v1'

  // Shine (SH1/SH2): Lichtschein-Flash im ovalen Bereich; SH2 mit Rechts-Drift.
  if (key === 'shine') {
    startShineTest(design === 'v2')

    return
  }

  // Light Coins (LC1–LC3): fallende Lichtmünzen (LC2 = einer mittig,
  // LC3 = immer dichter werdender Regen), global.
  if (key === 'light-coins') {
    startLightCoinsTest(design === 'v2', design === 'v3')

    return
  }

  // XP3-XP6/MP3: dieselbe Animation wie V1, aber direkt am Button
  // (Referenz wie die Checkbox im RLG-Quests-Modul). XP4-XP6 legen
  // zusätzlich Sterne, Vignette-Flash bzw. Partikel dahinter.
  if (
    (key === 'xp' || key === 'mastery') &&
    ['v3', 'v4', 'v5', 'v6'].includes(design)
  ) {
    const point = buttonCenterPoint(event)

    simulateReward(key, null, 'v1', point)

    if (key === 'xp' && ['v4', 'v5', 'v6'].includes(design)) {
      startXpBurst(point, xpColor.value, {
        flash: design === 'v5' || design === 'v6',
        particles: design === 'v6',
        duration: design === 'v6' ? 4400 : 2600
      })
    }

    return
  }

  // Damage: DM1 → DM1-4 = Rand-Glut in vier Stufen (immer stärker),
  // DM1-3/DM1-4 flashen einmal, DM1-4 global;
  // DM2 = Flash, DM3 = Kratzer, DM3-2/DM3-3 = mehr/größere Klauen,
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
      v15: 'edge-scratch-many'
    }
    const damageDurations = {
      edge: 2400,
      'edge-deep': 2800,
      'edge-deep-once': 2400,
      'edge-deep-once-max': 2600,
      flash: 1600,
      scratches: 2200,
      'scratches-more': 2400,
      'scratches-max': 2600,
      'scratches-all': 3000,
      crack: 1800,
      shock: 2000,
      'edge-scratch': 2600,
      'edge-scratch-many': 2800
    }
    const variant = damageVariants[design] ?? 'edge'

    startDamageTest(variant, damageDurations[variant])

    return
  }

  // Heal: HE1 = Neon-Grün (SVG), HE2 = Wasser-Grün (Skew-Bänder),
  // HE3 = Atemlicht (mint, aufsteigende Fäden, atmender Kern, 6 s),
  // HE3-2 = HE3 mit gesättigtem Kern und dunklem Grün nach außen,
  // HE4-2 = HE4-Kopie in halber Bühnenhöhe, Kurven pendeln live,
  // HE5 = Sonnenaufgang, HE6 = Quelle (Ringe), HE7 = Herzlicht.
  if (key === 'heal') {
    const healVariants = {
      v1: 'neon',
      v2: 'aqua',
      v3: 'breathe',
      v4: 'neon-flex',
      v5: 'aqua-grow',
      v6: 'dawn',
      v7: 'well',
      v8: 'pulse',
      v9: 'breathe-fade',
      v10: 'neon-shift'
    }
    const variant = healVariants[design] ?? 'neon'
    const sceneVariants = ['breathe', 'breathe-fade', 'neon-shift', 'dawn', 'well', 'pulse']
    const duration = variant === 'pulse' ? 5000 : (sceneVariants.includes(variant) ? 6000 : 4000)

    startHealTest(variant, duration)

    return
  }

  // V1, VG3-2 und VG2-2 laufen im Vollbild; V2+ sonst auf der Bühne.
  const point = (design === 'v1' || design === 'v10' || design === 'v13') ? null : stagePoint()

  if (key === 'vignette') {
    startVignetteTest(design, point)

    return
  }

  // Belohnungs-Designs: V2 läuft in der Bühne, V1 global – gemeinsame Vignette folgt.
  simulateReward(key, null, design, point, {stage: triggersTheater(key, variant)})
}

onBeforeUnmount(() => {
  clearTimeout(vignetteTimer)
  clearTimeout(streakOnTimer)
  clearTimeout(streakOffTimer)
  clearTimeout(levelUpTimer)
  clearTimeout(healTimer)
  clearTimeout(damageTimer)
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
  simulateReward(type, event, 'v1', buttonCenterPoint(event))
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
 * keine Statistik, keine Punkte — nur die Zahl auf dem Bildschirm.
 *
 * @param {'xp'|'mastery'|'skill-level'|'profile-level'|'skill-mastered'} type
 * @param {MouseEvent|null} event Klick-Event für die Position (optional)
 * @param {string} design Design-Version (`v1` = Standard, `v2` = Test)
 * @param {{x: number, y: number}|null} [point]
 * @param {{stage?: boolean}} [options] stage = Szene läuft in der Testbühne
 */
function simulateReward (type, event, design = 'v1', point = null, {stage = false} = {}) {
  beginTestScene(rewardSceneDuration(type), stage)

  const rect = event?.currentTarget?.getBoundingClientRect()
  const x = Number.isFinite(point?.x) ? point.x : undefined
  const y = Number.isFinite(point?.y) ? point.y : undefined

  if (type === 'skill-level') {
    spawnReward({
      type,
      amount: Math.floor(Math.random() * 5) + 1, // Stufe 1–5
      x: x ?? (rect ? rect.left + rect.width / 2 : undefined),
      y: y ?? (rect ? rect.top : undefined),
      color: skillLevelColor.value,
      design
    })

    return
  }

  if (type === 'profile-level') {
    // Echter Ablauf: alte Stufe steht kurz, dann springt die Zahl weiter.
    const from = Math.floor(Math.random() * 14) + 1

    spawnLevelUp({
      from,
      to: from + Math.floor(Math.random() * 2) + 1,
      color: levelUpColor.value,
      design,
      x,
      y
    })

    return
  }

  if (type === 'skill-mastered') {
    spawnReward({type, color: masteredColor.value, design, x, y})

    return
  }

  const amount = type === 'xp'
    ? Math.floor(Math.random() * 111) + 10 // 10–120 XP (alle Größenstufen)
    : Math.floor(Math.random() * 40) + 1 // 1–40 Mastery

  // Genau wie im Skilltree: gleiche Position, gleiche Option, gleicher Effekt.
  spawnSkillReward({
    type,
    amount,
    individually: skillTreeSettingsStore.trackingAnimateIndividually === true,
    color: type === 'xp' ? xpColor.value : masteryColor.value,
    design,
    x,
    y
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
  spawnXp: label('XP simulieren', 'Simulate XP'),
  spawnMastery: label('Mastery simulieren', 'Simulate mastery'),
  atButton: label('Am Button', 'At button'),
  spawnSkillLevel: label('Skill-Level simulieren', 'Simulate skill level'),
  spawnProfileLevel: label('Level-Up simulieren', 'Simulate level up'),
  spawnMastered: label('Gemeistert simulieren', 'Simulate mastered'),
  vignetteTest: label('Vignette-Test + Level-Up', 'Vignette test + level up'),
  animationDesigns: label('Animationsdesigns', 'Animation designs'),
  stageLabel: label('Testbühne (Design V2–V9)', 'Test stage (design V2–V9)'),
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

/* DM3-4: einziger Button in Primary-Farbe, alle anderen dunkelgrau. */
.tools-test__design-btn--primary {
  color: var(--q-primary);
}

/* Punkt rechts am Label: Diese Version läuft in der Testbühne (nicht global). */
.tools-test__theater-dot {
  display: inline-block;

  width: 4px;
  height: 4px;
  margin-left: 5px;

  vertical-align: middle;

  border-radius: 50%;

  background: var(--q-primary);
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
  white-space: nowrap;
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
