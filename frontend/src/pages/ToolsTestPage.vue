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

        <q-btn
          unelevated
          no-caps
          class="tools-test__anim-btn tools-test__anim-btn--xp"
          icon="mdi-star-four-points"
          :label="texts.spawnXp"
          @click="simulateReward('xp', $event)"
        />

        <q-btn
          unelevated
          no-caps
          class="tools-test__anim-btn tools-test__anim-btn--mastery"
          icon="mdi-dumbbell"
          :label="texts.spawnMastery"
          @click="simulateReward('mastery', $event)"
        />

        <q-btn
          unelevated
          no-caps
          class="tools-test__anim-btn tools-test__anim-btn--skill"
          icon="mdi-arrow-up-bold-circle-outline"
          :label="texts.spawnSkillLevel"
          @click="simulateReward('skill-level', $event)"
        />

        <q-btn
          unelevated
          no-caps
          class="tools-test__anim-btn tools-test__anim-btn--level"
          icon="mdi-trophy-outline"
          :label="texts.spawnProfileLevel"
          @click="simulateReward('profile-level', $event)"
        />

        <q-btn
          unelevated
          no-caps
          class="tools-test__anim-btn tools-test__anim-btn--mastered"
          icon="mdi-crown-outline"
          :label="texts.spawnMastered"
          @click="simulateReward('skill-mastered', $event)"
        />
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
import {computed, onMounted, reactive} from 'vue'

import {getGlobalLanguage} from '@/utils/browserUtils'
import {useCharacterStats} from '@/composables/useCharacterStats'

import {storageService} from '@/services/storage/storageService'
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
  spawnLevelUp
} = useFloatingRewards()
const skillTreeStore = useSkillTreeStore()
const skillTreeSettingsStore = useSkillTreeSettingsStore()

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
      state: typeof window.showDirectoryPicker === 'function' ? 'ok' : 'warn',
      message: typeof window.showDirectoryPicker === 'function'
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
 * @param {'xp'|'mastery'} type
 * @param {MouseEvent} event Klick-Event für die Position
 */
function simulateReward (type, event) {
  const rect = event?.currentTarget?.getBoundingClientRect()

  if (type === 'skill-level') {
    spawnReward({
      type,
      amount: Math.floor(Math.random() * 5) + 1, // Stufe 1–5
      x: rect ? rect.left + rect.width / 2 : undefined,
      y: rect ? rect.top : undefined
    })

    return
  }

  if (type === 'profile-level') {
    // Echter Ablauf: alte Stufe steht kurz, dann springt die Zahl weiter.
    const from = Math.floor(Math.random() * 14) + 1

    spawnLevelUp({from, to: from + Math.floor(Math.random() * 2) + 1})

    return
  }

  if (type === 'skill-mastered') {
    spawnReward({type})

    return
  }

  const amount = type === 'xp'
    ? Math.floor(Math.random() * 111) + 10 // 10–120 XP (alle Größenstufen)
    : Math.floor(Math.random() * 40) + 1 // 1–40 Mastery

  // Genau wie im Skilltree: gleiche Position, gleiche Option, gleicher Effekt.
  spawnSkillReward({
    type,
    amount,
    individually: skillTreeSettingsStore.trackingAnimateIndividually === true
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
  spawnMastered: t('Gemeistert simulieren', 'Simulate mastered')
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

.tools-test__anim-btn--xp {
  background: #c9a0ff;
}

.tools-test__anim-btn--mastery {
  background: #ffca4a;
}

.tools-test__anim-btn--skill {
  background: #4dd0e1;
}

.tools-test__anim-btn--level {
  background: #ff7ad9;
}

.tools-test__anim-btn--mastered {
  background: #ffd54f;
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
