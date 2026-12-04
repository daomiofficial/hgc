<template>
  <q-page>
    <wrapper-card>
      <wrapper-header :title="texts.title"/>

      <wrapper-text-block class="text-body2">
        {{ texts.intro }}
      </wrapper-text-block>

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

        <div class="tools-test__anim-item">
          <q-btn
            unelevated
            no-caps
            class="tools-test__anim-btn tools-test__anim-btn--xp"
            icon="mdi-star-four-points"
            :label="texts.spawnXp"
            :style="{backgroundColor: xpColor}"
            @click="simulateReward('xp', $event)"
          />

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
            :label="texts.spawnMastery"
            :style="{backgroundColor: masteryColor}"
            @click="simulateReward('mastery', $event)"
          />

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
            :label="texts.spawnSkillLevel"
            :style="{backgroundColor: skillLevelColor}"
            @click="simulateReward('skill-level', $event)"
          />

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
            :label="texts.spawnProfileLevel"
            :style="{backgroundColor: levelUpColor}"
            @click="simulateReward('profile-level', $event)"
          />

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
            :label="texts.spawnMastered"
            :style="{backgroundColor: masteredColor}"
            @click="simulateReward('skill-mastered', $event)"
          />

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
          :label="texts.vignetteTest"
          @click="startVignetteTest"
        />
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

        <vignette-layer
          :active="vignetteActive && vignetteDesign !== 'v1'"
          :design="vignetteDesign"
          :fade-out="vignetteDesign === 'v5' ? 2000 : 1000"
          within
          @close="closeVignette"
        />

        <!-- VG5/VG6: alle drei Animationsstile gleichzeitig, übereinander. -->
        <template v-if="vignetteDesign === 'v5' || vignetteDesign === 'v6'">
          <streak-overlay
            :active="streaksActive"
            :count-min="700"
            :count-max="1000"
            :duration-min="0.3"
            :duration-max="1.3"
            :band-min="30"
            :band-max="70"
            :total-ms="5000"
            :fade-out="2000"
            ray
            ramp
            within
          />

          <streak-overlay
            :active="streaksActive"
            :count-min="30"
            :count-max="50"
            :duration-min="0.7"
            :duration-max="4.2"
            :band-min="30"
            :band-max="70"
            :fade-out="2000"
            clear-end
            within
          />

          <streak-overlay
            :active="streaksActive"
            :count-min="100"
            :count-max="200"
            :duration-min="0.7"
            :duration-max="7"
            :band-min="30"
            :band-max="70"
            :fade-out="2000"
            clear-end
            ray
            within
          />
        </template>

        <streak-overlay
          v-else
          :active="streaksActive"
          :count-min="streakOptions.countMin"
          :count-max="streakOptions.countMax"
          :duration-min="streakOptions.durationMin"
          :duration-max="streakOptions.durationMax"
          :ray="streakOptions.ray"
          :ramp="streakOptions.ramp"
          :clear-end="vignetteDesign === 'v2' || vignetteDesign === 'v3'"
          within
        />

        <span class="tools-test__stage-label">{{ texts.stageLabel }}</span>

        <span
          v-if="vignetteDesign === 'v5'"
          class="tools-test__stage-legend"
        >1 Sparkle · 2 Stripes · 3 Swim</span>

        <heal-overlay
          :active="healActive"
          :variant="healVariant"
          within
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
              class="toolbar-btn tools-test__design-btn"
              dense
              no-caps
              outline
              size="11px"
              :label="variant.code"
              @click="triggerDesignVariant(group.key, variant)"
            />
          </div>
        </div>
      </div>

      <!-- Black-Layer (z-index 1000) + Level-Up darüber; Klick schließt. -->
      <vignette-layer
        :active="vignetteActive && vignetteDesign === 'v1'"
        :design="vignetteDesign"
        :fade-out="vignetteDesign === 'v5' ? 2000 : 1000"
        @close="closeVignette"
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
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import WrapperInlineHeader from '@/components/wrapper/WrapperInlineHeader.vue'

import {useFloatingRewards} from '@/composables/useFloatingRewards'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {
  MASTERY_MAX,
  normalizeMasteryMax
} from '@/utils/skilltree/skillProgress'

// region VARIABLES

const isGerman = computed(() => getGlobalLanguage() === 'de')

/** Kurzhelfer für zweisprachige Laufzeit-Texte. */
function t (german, english) {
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

// Farb-Demo (nur diese Seite, nicht persistiert): Startwerte kommen aus
// der Registry, ein Reload setzt sie automatisch zurück.
const xpColor = ref(rewardStyles.xp.color)
const masteryColor = ref(rewardStyles.mastery.color)
const skillLevelColor = ref(rewardStyles['skill-level'].color)
const levelUpColor = ref(rewardStyles['profile-level'].color)
const masteredColor = ref(rewardStyles['skill-mastered'].color)

// Szenischer Test: schwarzer Vollbild-Layer + Level-Up darüber.
// 5 s gesamt: 1 s vor Schluss auf false, damit der Layer 1 s ausfadet.
const VIGNETTE_HOLD_MS = 4500
const vignetteActive = ref(false)
const vignetteDesign = ref('v1')
let vignetteTimer = null

// VG2-Sequenz: Streifen bei 0,5 s, Level-Up bei 3 s, Vignette danach aus.
const streaksActive = ref(false)
let streakOnTimer = null
let streakOffTimer = null
let levelUpTimer = null

// Heal-Design-Test: Vignette als Bühne, Heal-Overlay einmalig 4 s + 1 s Fade.
const healActive = ref(false)
const healVariant = ref('neon')
let healTimer = null

function startHealTest(variant, duration = 4000) {
  clearTimeout(healTimer)
  clearTimeout(vignetteTimer)

  healVariant.value = variant
  streaksActive.value = false
  vignetteDesign.value = 'v2'
  vignetteActive.value = true
  healActive.value = true

  // Ausblenden mit 1 s Fade, danach ist alles weg.
  healTimer = setTimeout(() => {
    healActive.value = false
    vignetteActive.value = false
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

// Die Bühne rendert immer die gerade getestete Design-Version – so erscheint
// auch bei VG3–VG5 das Level-Up (identisch zur VG1-Animation) im Bühnenrahmen.
const stageDesign = computed(() => (
  ['v2', 'v3', 'v4', 'v5', 'v6'].includes(vignetteDesign.value)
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

  vignetteDesign.value = design
  vignetteActive.value = true
  streaksActive.value = false

  const showLevelUp = () => {
    spawnLevelUp({
      from,
      to,
      color: levelUpColor.value,
      design,
      x: point?.x,
      y: point?.y
    })
  }

  if (design === 'v5' || design === 'v6') {
    // VG5 (großes Level-Up) und VG6 (normales Level-Up): gleicher Ablauf.
    // Ab Sekunde 3 faden Vignette + Strahlen 2 s aus, bei Sekunde 5 ist alles weg.
    streakOnTimer = setTimeout(() => {
      streaksActive.value = true
    }, 500)

    levelUpTimer = setTimeout(showLevelUp, 3000)

    streakOffTimer = setTimeout(() => {
      streaksActive.value = false
      vignetteActive.value = false
    }, 3000)

    vignetteTimer = setTimeout(() => {
      clearDesign(design)
    }, 5000)

    return
  }

  if (design === 'v2' || design === 'v3' || design === 'v4') {
    // VG2/VG3/VG4: Strahlen nach 0,5 s, Level-Up nach 3 s.
    // VG3: 7 s Strahlen; VG4: 10 s Aufbau (3,125/6,25/12,5/25/50 %),
    // Vignette hält 10,5 s.
    const isRamp = design === 'v4'
    const streakMs = design === 'v2' ? 4000 : (isRamp ? 10000 : 7000)
    const holdMs = design === 'v2' ? VIGNETTE_HOLD_MS : (isRamp ? 10500 : 7500)

    streakOnTimer = setTimeout(() => {
      streaksActive.value = true
    }, 500)

    streakOffTimer = setTimeout(() => {
      streaksActive.value = false
    }, 500 + streakMs)

    levelUpTimer = setTimeout(showLevelUp, 3000)

    vignetteTimer = setTimeout(() => {
      vignetteActive.value = false
      streaksActive.value = false
    }, holdMs)

    return
  }

  showLevelUp()

  vignetteTimer = setTimeout(() => {
    vignetteActive.value = false
  }, VIGNETTE_HOLD_MS)
}

function closeVignette() {
  clearTimeout(vignetteTimer)
  clearTimeout(streakOnTimer)
  clearTimeout(streakOffTimer)
  clearTimeout(levelUpTimer)
  clearTimeout(healTimer)
  vignetteActive.value = false
  streaksActive.value = false
  healActive.value = false
}

/**
 * Animations-Design-Test: eine Zeile pro Belohnungstyp, jede Zeile startet
 * dieselbe Animation wie der große Button (V1 = aktueller Stand). Neue
 * Design-Versionen bekommen einfach einen weiteren Code (z. B. `LU2`).
 */
const animationDesignGroups = computed(() => [
  {key: 'xp', title: t('XP', 'XP'), variants: [{code: 'XP1', design: 'v1'}, {code: 'XP2', design: 'v2'}]},
  {key: 'mastery', title: t('Mastery', 'Mastery'), variants: [{code: 'MP1', design: 'v1'}, {code: 'MP2', design: 'v2'}]},
  {key: 'skill-level', title: t('Skill-Stufe', 'Skill level'), variants: [{code: 'SL1', design: 'v1'}, {code: 'SL2', design: 'v2'}]},
  {key: 'profile-level', title: t('Level-Up', 'Level up'), variants: [{code: 'LU1', design: 'v1'}, {code: 'LU2', design: 'v2'}]},
  {key: 'skill-mastered', title: t('Gemeistert', 'Mastered'), variants: [{code: 'GM1', design: 'v1'}, {code: 'GM2', design: 'v2'}]},
  {key: 'vignette', title: t('Vignette', 'Vignette'), variants: [
    {code: 'VG1', design: 'v1'},
    {code: 'VG2', design: 'v2'},
    {code: 'VG3', design: 'v3'},
    {code: 'VG4', design: 'v4'},
    {code: 'VG5', design: 'v5'},
    {code: 'VG6', design: 'v6'}
  ]},
  {key: 'heal', title: t('Heal', 'Heal'), variants: [
    {code: 'HE1', design: 'v1'},
    {code: 'HE2', design: 'v2'},
    {code: 'HE2-2', design: 'v5'},
    {code: 'HE3', design: 'v3'},
    {code: 'HE4', design: 'v4'}
  ]}
])

/**
 * Startet die Animation eines Design-Tests. `design: 'v1'` ist der
 * ausgelieferte Standard; `v2` usw. laufen durch dieselbe Pipeline, tragen
 * aber eigene CSS-Klassen (`floating-reward--design-v2`) — Änderungen an V2
 * berühren V1 also nicht.
 *
 * @param {string} key Typ aus `animationDesignGroups`
 * @param {{code: string, design: string}} variant Gewählte Version
 */
function triggerDesignVariant(key, variant) {
  const design = variant?.design ?? 'v1'

  // Heal: HE1 = Neon-Grün (SVG), HE2 = Wasser-Grün (Skew-Bänder),
  // HE3 = Atemlicht (mint, aufsteigende Fäden, atmender Kern, 6 s).
  if (key === 'heal') {
    const healVariants = {
      v1: 'neon',
      v2: 'aqua',
      v3: 'breathe',
      v4: 'neon-flex',
      v5: 'aqua-grow'
    }
    const variant = healVariants[design] ?? 'neon'

    startHealTest(variant, variant === 'breathe' ? 6000 : 4000)

    return
  }

  // V1 läuft global wie im echten Betrieb; V2+ nur auf der Testbühne.
  const point = design === 'v1' ? null : stagePoint()

  if (key === 'vignette') {
    startVignetteTest(design, point)

    return
  }

  simulateReward(key, null, design, point)
}

onBeforeUnmount(() => {
  clearTimeout(vignetteTimer)
  clearTimeout(streakOnTimer)
  clearTimeout(streakOffTimer)
  clearTimeout(levelUpTimer)
  clearTimeout(healTimer)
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
  {label: 'Skill-Stufe', value: '#ffb01c'},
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
  if (state === 'ok') return t('OK', 'OK')
  if (state === 'warn') return t('Hinweis', 'Notice')
  if (state === 'error') return t('Fehler', 'Error')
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
    title: t('Speicher erreichbar', 'Storage reachable'),
    description: t(
      'Liest den Config-Stand über den storageService.',
      'Reads the config state through the storage service.'
    ),
    run: async () => {
      const data = await storageService.load(STORAGE_KEYS.config)

      if (data === null) {
        return {
          state: 'warn',
          message: t('Noch kein Stand gespeichert.', 'Nothing stored yet.')
        }
      }

      return {
        state: 'ok',
        message: t('Konfiguration lesbar.', 'Configuration readable.')
      }
    }
  },
  {
    id: 'keys',
    icon: 'mdi-key-chain-variant',
    title: t('Alle Speicher-Bereiche', 'All storage keys'),
    description: t(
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
          message: t(
            'Kein Bereich belegt — kann der Speicher nicht schreiben?',
            'No area present — can storage not write?'
          )
        }
      }

      return {
        state: 'ok',
        message: `${used}/${keys.length} ${t('Bereiche belegt', 'areas present')}`,
        details: missing.length > 0
          ? `${t('Noch nicht angelegt', 'Not created yet')}: ${missing.join(', ')}`
          : undefined
      }
    }
  },
  {
    id: 'xp',
    icon: 'mdi-sigma',
    title: t('Charakter-XP stimmig', 'Character XP consistent'),
    description: t(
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
          message: t(
            `Summe ${sum} ≠ Gesamt ${s.xp}`,
            `Sum ${sum} ≠ total ${s.xp}`
          )
        }
      }

      return {
        state: 'ok',
        message: t(
          `Summe passt: ${s.xp} XP`,
          `Sum matches: ${s.xp} XP`
        )
      }
    }
  },
  {
    id: 'skillBounds',
    icon: 'mdi-sitemap-outline',
    title: t('Skill-Werte in Grenzen', 'Skill values in range'),
    description: t(
      `Mastery 0–${MASTERY_MAX} und XP ≥ 0 in allen gespeicherten Skilltrees.`,
      `Mastery 0–${MASTERY_MAX} and XP ≥ 0 across all saved skill trees.`
    ),
    run: async () => {
      const trees = skillTreeStore.savedTrees?.trees ?? {}
      const catalog = buildSkillTreeCatalog({
        customSkillTrees: skillTreeSettingsStore.customSkillTrees ?? {},
        skillTreeTitles: skillTreeSettingsStore.skillTreeTitles ?? {},
        skillTreeOrder: skillTreeSettingsStore.skillTreeOrder ?? []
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
        message: `${checked} ${t('Knoten geprüft', 'nodes checked')}`,
        details: problems.length > 0 ? problems.join(', ') : undefined
      }
    }
  },
  {
    id: 'fullscreen',
    icon: 'mdi-fullscreen',
    title: t('Vollbild', 'Fullscreen'),
    description: t(
      'Kann die App das Dokument in den Vollbildmodus nehmen?',
      'Can the app take the document fullscreen?'
    ),
    run: async () => ({
      state: typeof document.documentElement.requestFullscreen === 'function'
        ? 'ok'
        : 'warn',
      message: typeof document.documentElement.requestFullscreen === 'function'
        ? t('Verfügbar.', 'Available.')
        : t('Von diesem Browser nicht unterstützt.', 'Not supported by this browser.')
    })
  },
  {
    id: 'files',
    icon: 'mdi-folder-open-outline',
    title: t('Lokale Dateien', 'Local files'),
    description: t(
      'Zugriff auf lokale Video- und Musikordner (File System Access).',
      'Access to local video and music folders (File System Access).'
    ),
    run: async () => ({
      state: fileSystemService.isSupported() ? 'ok' : 'warn',
      message: fileSystemService.isSupported()
        ? t('Verfügbar.', 'Available.')
        : t('Nicht verfügbar – lokale Ordner sind hier nicht nutzbar.', 'Not available – local folders cannot be used here.')
    })
  },
  {
    id: 'notifications',
    icon: 'mdi-bell-outline',
    title: t('Benachrichtigungen', 'Notifications'),
    description: t(
      'Berechtigung und Service Worker für Timer-Hinweise.',
      'Permission and service worker for timer alerts.'
    ),
    run: async () => {
      if (!('Notification' in window)) {
        return {
          state: 'warn',
          message: t('Nicht unterstützt.', 'Not supported.')
        }
      }

      const permission = Notification.permission
      const hasWorker = 'serviceWorker' in navigator

      if (permission === 'denied') {
        return {
          state: 'warn',
          message: t('Berechtigung abgelehnt.', 'Permission denied.')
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
    title: t('Cloud-Sync', 'Cloud sync'),
    description: t(
      'Angemeldet? Wann wurde zuletzt synchronisiert?',
      'Signed in? When was the last sync?'
    ),
    run: async () => {
      const email = await getSessionEmail()

      if (!email) {
        return {
          state: 'warn',
          message: t('Nicht angemeldet.', 'Not signed in.')
        }
      }

      const info = await storageService.getSyncInfo(STORAGE_KEYS.workoutStatistics)

      return {
        state: 'ok',
        message: info?.lastSyncedAt
          ? t(
              `Angemeldet · zuletzt ${new Date(info.lastSyncedAt).toLocaleString()}`,
              `Signed in · last ${new Date(info.lastSyncedAt).toLocaleString()}`
            )
          : t('Angemeldet · noch nie synchronisiert.', 'Signed in · never synced.')
      }
    }
  },
  {
    id: 'size',
    icon: 'mdi-weight',
    title: t('Speichergröße', 'Storage size'),
    description: t(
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
      message: error?.message ?? t('Unbekannter Fehler', 'Unknown error')
    }
  }
}

/**
 * Rein visuelle Belohnungs-Animation. Bucht bewusst NICHTS: kein Store,
 * keine Statistik, keine Punkte — nur die Zahl auf dem Bildschirm.
 *
 * @param {'xp'|'mastery'|'skill-level'|'profile-level'|'skill-mastered'} type
 * @param {MouseEvent|null} event Klick-Event für die Position (optional)
 * @param {string} design Design-Version (`v1` = Standard, `v2` = Test)
 */
function simulateReward (type, event, design = 'v1', point = null) {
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
  title: t('Tools-Test', 'Tool Tests'),
  intro: t(
    'Prüft die Mechanik dieser Installation: Speicher, Punkte-Logik, ' +
    'Browser-Funktionen und Sync. Alle Tests sind read-only — es werden ' +
    'keine Daten verändert.',
    'Checks this installation: storage, scoring logic, browser features ' +
    'and sync. All tests are read-only — no data is changed.'
  ),
  run: t('Test starten', 'Run test'),
  animationLabel: t('Animationen testen', 'Test animations'),
  animationIntro: t(
    'Rein visuell: Die Buttons buchen keine XP, keine Mastery und keine ' +
    'Punkte — sie zeigen nur, wie die Belohnung später aussehen soll. ' +
    'Mehrfach klicken startet mehrere Animationen gleichzeitig.',
    'Purely visual: these buttons book no XP, no mastery and no points — ' +
    'they only show how the reward should look later. Clicking repeatedly ' +
    'runs several animations at once.'
  ),
  spawnXp: t('XP simulieren', 'Simulate XP'),
  spawnMastery: t('Mastery simulieren', 'Simulate mastery'),
  spawnSkillLevel: t('Skill-Stufe simulieren', 'Simulate skill level'),
  spawnProfileLevel: t('Level-Up simulieren', 'Simulate level up'),
  spawnMastered: t('Gemeistert simulieren', 'Simulate mastered'),
  vignetteTest: t('Vignette-Test + Level-Up', 'Vignette test + level up'),
  animationDesigns: t('Animationsdesigns', 'Animation designs'),
  stageLabel: t('Testbühne (Design V2)', 'Test stage (design V2)'),
  colorXp: t('XP-Farbe wählen', 'Pick XP color'),
  colorMastery: t('Mastery-Farbe wählen', 'Pick mastery color'),
  colorSkillLevel: t('Skill-Stufen-Farbe wählen', 'Pick skill level color'),
  colorLevelUp: t('Level-Up-Farbe wählen', 'Pick level-up color'),
  colorMastered: t('Gemeistert-Farbe wählen', 'Pick mastered color'),
  suggestedColors: t('Vorgeschlagene Farben', 'Suggested colors'),
  lastUsed: t('Zuletzt benutzt:', 'Last used:')
}))

// endregion
</script>

<style scoped lang="scss">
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
