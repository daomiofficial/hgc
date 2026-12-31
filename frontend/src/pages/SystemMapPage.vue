<template>
  <q-page>
    <wrapper-card>
      <wrapper-header :title="texts.title"/>

      <!-- Einstieg in die Selbsttests: oben, damit sie nicht am Seitenende liegen. -->
      <div class="system-map__tools-test">
        <q-btn
          unelevated
          no-caps
          color="primary"
          icon="mdi-test-tube"
          :label="texts.toolsTest"
          :to="'/tools-test'"
        />

        <q-btn
          unelevated
          no-caps
          color="primary"
          icon="mdi-family-tree"
          :label="texts.algorithms"
          :to="'/algorithms'"
        />

        <q-btn
          unelevated
          no-caps
          color="primary"
          icon="mdi-palette-swatch-outline"
          :label="texts.designTest"
          :to="'/design-test'"
        />
      </div>

      <wrapper-text-block class="text-body2 system-map__intro">
        {{ texts.intro }}
      </wrapper-text-block>

      <!-- Merksatz: die zwei Währungen in einem Satz -->
      <div class="system-map__define">
        <div class="system-map__define-row">
          <span class="system-map__define-key system-map__define-key--xp">XP</span>
          <span>= {{ texts.definition.xp }}</span>
        </div>

        <div class="system-map__define-row">
          <span class="system-map__define-key system-map__define-key--mastery">Mastery</span>
          <span>= {{ texts.definition.mastery }}</span>
        </div>
      </div>

      <!-- 1. SKILLPUNKTE -->
      <wrapper-inline-header :label="texts.skills.label"/>

      <div class="system-map__grid">
        <div
          v-for="item in texts.skills.items"
          :key="item.title"
          class="system-map__card"
        >
          <div class="system-map__card-head">
            <q-icon
              :name="item.icon"
              size="18px"
              class="system-map__icon"
            />
            <span class="text-subtitle2">{{ item.title }}</span>
          </div>

          <ul class="system-map__list">
            <li v-for="line in item.lines" :key="line">{{ line }}</li>
          </ul>
        </div>
      </div>

      <!-- Fluss: vom Check zum Balken -->
      <div class="system-map__flow">
        <template
          v-for="(step, index) in texts.flow"
          :key="step"
        >
          <div class="system-map__step">{{ step }}</div>

          <q-icon
            v-if="index < texts.flow.length - 1"
            name="mdi-arrow-down"
            size="18px"
            class="system-map__arrow"
          />
        </template>
      </div>

      <!-- 2. CHARAKTER-XP -->
      <wrapper-inline-header :label="texts.characterXp.label"/>

      <wrapper-text-block class="text-body2">
        {{ texts.characterXp.intro }}
      </wrapper-text-block>

      <div class="system-map__chips">
        <span
          v-for="part in texts.characterXp.parts"
          :key="part"
          class="system-map__chip"
        >
          {{ part }}
        </span>
      </div>

      <div class="system-map__formula">
        {{ texts.characterXp.formula }}
      </div>

      <!-- Deine Werte: Aufschlüsselung mit den echten Zahlen -->
      <wrapper-inline-header :label="texts.characterXp.mineLabel"/>

      <div class="system-map__breakdown">
        <div class="system-map__breakdown-head">
          <span>{{ texts.characterXp.table.source }}</span>
          <span class="system-map__num">{{ texts.characterXp.table.count }}</span>
          <span class="system-map__num">{{ texts.characterXp.table.points }}</span>
        </div>

        <div
          v-for="row in breakdown"
          :key="row.id"
          class="system-map__breakdown-row"
        >
          <span class="system-map__source">{{ row.label }}</span>
          <span class="system-map__num">{{ row.count.toLocaleString() }}</span>
          <span class="system-map__num">{{ row.points.toLocaleString() }}</span>
        </div>

        <div class="system-map__breakdown-total">
          <span>{{ texts.characterXp.table.total }}</span>
          <span/>
          <span class="system-map__num">{{ stats.xp.toLocaleString() }}</span>
        </div>
      </div>

      <div class="system-map__level">
        <span class="system-map__level-badge">
          {{ texts.characterXp.level }} {{ stats.level }}
        </span>

        <div class="system-map__level-bar">
          <div
            class="system-map__level-fill"
            :style="{width: `${Math.round(stats.levelProgress * 100)}%`}"
          />
        </div>

        <span class="system-map__level-xp">
          {{ stats.levelXp.toLocaleString() }} / {{ stats.xpPerLevel.toLocaleString() }}
        </span>
      </div>

      <div class="system-map__hint">
        {{ texts.characterXp.hint }}
      </div>

      <!-- 3. CHARAKTERWERTE -->
      <wrapper-inline-header :label="texts.points.label"/>

      <wrapper-text-block class="text-body2">
        {{ texts.points.text }}
      </wrapper-text-block>

      <!-- 4. WAS KEINE PUNKTE GIBT -->
      <wrapper-inline-header :label="texts.none.label"/>

      <ul class="system-map__list system-map__list--standalone">
        <li v-for="line in texts.none.items" :key="line">{{ line }}</li>
      </ul>

      <!-- 5. WO ES SICHTBAR WIRD -->
      <wrapper-inline-header :label="texts.where.label"/>

      <div class="system-map__links">
        <q-btn
          v-for="link in links"
          :key="link.to"
          flat
          no-caps
          align="left"
          :icon="link.icon"
          :label="link.label"
          :to="link.to"
        />
      </div>

    </wrapper-card>
  </q-page>
</template>

<script setup>
import {computed, onMounted} from 'vue'

import {getGlobalLanguage} from '@/utils/browserUtils'
import {useCharacterStats} from '@/composables/useCharacterStats'

import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useStoreQuestStatistics} from '@/stores/RLG/storeQuestStatistics'
import {useStoreNutrition} from '@/stores/nutrition/storeNutrition'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {MASTERY_MAX} from '@/utils/skilltree/skillProgress'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import WrapperInlineHeader from '@/components/wrapper/WrapperInlineHeader.vue'

// region VARIABLES

const isGerman = computed(() => getGlobalLanguage() === 'de')

// Dieselben Quellen wie das Charakter-Profil (nichts wird zusätzlich berechnet).
const {stats} = useCharacterStats()

const workoutStatisticsStore = useStoreWorkoutStatistics()
const questStatisticsStore = useStoreQuestStatistics()
const nutritionStore = useStoreNutrition()
const skillTreeStore = useSkillTreeStore()
const skillTreeSettingsStore = useSkillTreeSettingsStore()

/**
 * Aufschlüsselung der Charakter-XP: Menge × Faktor = Punkte.
 * Reihenfolge = Formel-Reihenfolge in useCharacterStats.
 */
const breakdown = computed(() => isGerman.value ? [
  {id: 'quests', label: 'Quests', count: stats.value.quests, points: stats.value.quests * 25},
  {id: 'reps', label: 'Reps', count: stats.value.reps, points: stats.value.reps},
  {id: 'sessions', label: 'Trainings-Sessions', count: stats.value.trainingSessions, points: stats.value.trainingSessions * 10},
  {id: 'days', label: 'Aktive Tage', count: stats.value.activeDays, points: stats.value.activeDays * 20},
  {id: 'mastered', label: 'Gemeisterte Skills', count: stats.value.masteredSkills, points: stats.value.masteredSkills * 150},
  {id: 'nutrition', label: 'Nutrition-Tage', count: stats.value.nutritionDays, points: stats.value.nutritionDays * 10},
  {id: 'nutritionCalories', label: 'Ernährung (Kalorien-XP)', count: stats.value.nutritionCaloriesXp, points: stats.value.nutritionCaloriesXp}
] : [
  {id: 'quests', label: 'Quests', count: stats.value.quests, points: stats.value.quests * 25},
  {id: 'reps', label: 'Reps', count: stats.value.reps, points: stats.value.reps},
  {id: 'sessions', label: 'Training sessions', count: stats.value.trainingSessions, points: stats.value.trainingSessions * 10},
  {id: 'days', label: 'Active days', count: stats.value.activeDays, points: stats.value.activeDays * 20},
  {id: 'mastered', label: 'Mastered skills', count: stats.value.masteredSkills, points: stats.value.masteredSkills * 150},
  {id: 'nutrition', label: 'Nutrition days', count: stats.value.nutritionDays, points: stats.value.nutritionDays * 10},
  {id: 'nutritionCalories', label: 'Nutrition (calorie XP)', count: stats.value.nutritionCaloriesXp, points: stats.value.nutritionCaloriesXp}
])

// endregion

// region LIFECYCLE HOOKS

onMounted(async () => {
  // Ohne diese Loads wären die Zahlen 0, wenn der Nutzer die Seiten
  // (Statistics, Profil, Skilltree) in dieser Sitzung noch nicht geöffnet hat.
  await Promise.all([
    workoutStatisticsStore.loadStore(),
    questStatisticsStore.loadStore(),
    nutritionStore.loadStore(),
    skillTreeStore.loadStore(),
    skillTreeSettingsStore.loadStore()
  ])
})

// endregion

const links = computed(() => [
  {
    to: '/skill-tree',
    icon: 'mdi-sitemap-outline',
    label: isGerman.value ? 'Skilltree' : 'Skill tree'
  },
  {
    to: '/profile',
    icon: 'mdi-account-circle-outline',
    label: isGerman.value ? 'Charakter-Profil' : 'Character profile'
  },
  {
    to: '/statistics',
    icon: 'mdi-chart-areaspline',
    label: isGerman.value ? 'Statistics' : 'Statistics'
  }
])

/*
 * Nutzer-Ansicht der System-Map: bewusst nur die Frage "woher kommen meine
 * Punkte, wohin fließen sie?". Die vollständige Entwickler-Ansicht (Stores,
 * Feldnamen, Lücken) steht in AI-SYSTEM-MAP.md.
 */
const texts = computed(() => isGerman.value ? germanTexts : englishTexts)

const germanTexts = {
  title: 'Systemkarte',
  intro:
    'Zwei Währungen, zwei Wege: Skillpunkte entstehen direkt an einem Skill, ' +
    'Charakter-XP entsteht aus deiner gesamten Aktivität. Hier siehst du, ' +
    'woher die Zahlen kommen und wohin sie fließen.',
  definition: {
    xp: 'Wissen / geistige Erfahrung',
    mastery: 'Umsetzung / physische Erfahrung'
  },
  skills: {
    label: 'Skillpunkte',
    items: [
      {
        icon: 'mdi-book-open-variant',
        title: 'XP — Wissen',
        lines: [
          'Quelle: Wissens-Videos (Builder-Nutzung „Wissen" oder Track im Skilltree).',
          '+1 XP je angefangene Videominute.',
          'Nur für Skills mit Status verfügbar, aktiv oder gemeistert.',
          'Wird am Skill gespeichert und als XP-Balken im Skill-Detail gezeigt.'
        ]
      },
      {
        icon: 'mdi-dumbbell',
        title: 'Mastery — Praxis',
        lines: [
          'Quelle: Workout-Videos (+1 je angefangene Minute) sowie Sätze und Reps (+1 je Rep).',
          'Nur für aktive oder gemeisterte Skills.',
          `Wird am Skill gespeichert (Default 0–${MASTERY_MAX}, Level 0–5 in ${MASTERY_MAX / 5}er-Schritten); einzelne Trees haben eigene Caps (z. B. Dance 0–1000 in 200er-Schritten).`,
          'Ab dem Tree-Cap gilt der Skill als gemeistert.'
        ]
      }
    ]
  },
  flow: [
    'Check im Builder oder Track im Skilltree',
    'Eintrag in der Statistik (Reps, Dauer, Zeitpunkt)',
    'Skill-Knoten: XP und Mastery werden gebucht',
    'Skilltree zeigt Balken und Status'
  ],
  characterXp: {
    label: 'Charakter-XP',
    intro:
      'Wird bei jedem Blick aus deinen Tools berechnet — aus allen Tools ' +
      'zusammen (Nutrition-XP als Snapshot am Tagebuch-Eintrag).',
    parts: [
      'Quest × 25',
      'Rep × 1',
      'Session × 10',
      'Aktiver Tag × 20',
      'Gemeisterter Skill × 150',
      'Nutrition-Tag × 10',
      'Ernährung: 1 XP je 10 kcal'
    ],
    formula: 'Level = Charakter-XP ÷ 750 (abgerundet) + 1',
    mineLabel: 'Deine Charakter-XP',
    table: {
      source: 'Quelle',
      count: 'Anzahl',
      points: 'Punkte',
      total: 'Gesamt'
    },
    level: 'Level',
    hint: 'Die Werte kommen live aus deinen Tools — hier wird nichts gespeichert.'
  },
  points: {
    label: 'Charakterwerte',
    text:
      '1 Punkt je Mastery-Level (0–5) — nur für aktive oder gemeisterte Skills ' +
      'und nur, wenn die Anzeige auf „Level" steht. Die Zuordnung zu Stärke, ' +
      'Geschicklichkeit usw. kommt vom Skill oder vom Standard seines Skilltrees; ' +
      '„keine Punkte" schließt einen Skill bewusst aus. Es gibt keine feste ' +
      'Slot-Grenze: die Zahl der Felder wächst mit den Charakterwerten mit.'
  },
  none: {
    label: 'Was keine Punkte gibt',
    items: [
      'Gesperrte Skills — sie bekommen weder XP noch Mastery.',
      '„Track video" in der Video Library: zählt nur in der Statistik, ohne Skill-Bezug.',
      'Nutrition-Einträge: geben Charakter-XP nach Kalorien (1 XP je 10 kcal), aber keine Skillpunkte.',
      'Sätze und Reps, die du nach dem Check änderst: sie werden neu gebucht, nicht doppelt gezählt.'
    ]
  },
  where: {
    label: 'Wo du es siehst'
  },
  toolsTest: 'Tools testen',
  algorithms: 'Algorithmen',
  designTest: 'Design Test'
}

const englishTexts = {
  title: 'System Map',
  intro:
    'Two currencies, two paths: skill points are earned directly on a skill, ' +
    'character XP comes from your overall activity. Here you can see where ' +
    'the numbers come from and where they go.',
  definition: {
    xp: 'knowledge / mental experience',
    mastery: 'practice / physical experience'
  },
  skills: {
    label: 'Skill points',
    items: [
      {
        icon: 'mdi-book-open-variant',
        title: 'XP — knowledge',
        lines: [
          'Source: knowledge videos (builder usage "knowledge" or tracking in the skill tree).',
          '+1 XP per started video minute.',
          'Only for skills with status available, active or mastered.',
          'Stored on the skill and shown as the XP bar in the skill detail.'
        ]
      },
      {
        icon: 'mdi-dumbbell',
        title: 'Mastery — practice',
        lines: [
          'Source: workout videos (+1 per started minute) and sets/reps (+1 per rep).',
          'Only for active or mastered skills.',
          `Stored on the skill (default 0–${MASTERY_MAX}, levels 0–5 in steps of ${MASTERY_MAX / 5}); individual trees have their own caps (e.g. Dance 0–1000 in steps of 200).`,
          'At the tree cap the skill counts as mastered.'
        ]
      }
    ]
  },
  flow: [
    'Check in the builder or track in the skill tree',
    'Entry in the statistics (reps, duration, time)',
    'Skill node: XP and mastery are booked',
    'Skill tree shows bar and status'
  ],
  characterXp: {
    label: 'Character XP',
    intro:
      'Calculated on every view from your tools across all tools ' +
      '(nutrition XP is snapshotted on the diary entry).',
    parts: [
      'Quest × 25',
      'Rep × 1',
      'Session × 10',
      'Active day × 20',
      'Mastered skill × 150',
      'Nutrition day × 10',
      'Nutrition: 1 XP per 10 kcal'
    ],
    formula: 'Level = character XP ÷ 750 (rounded down) + 1',
    mineLabel: 'Your character XP',
    table: {
      source: 'Source',
      count: 'Count',
      points: 'Points',
      total: 'Total'
    },
    level: 'Level',
    hint: 'Values come live from your tools — nothing is stored here.'
  },
  points: {
    label: 'Character stats',
    text:
      '1 point per mastery level (0–5) — only for active or mastered skills, ' +
      'and only when the display is set to "levels". The mapping to strength, ' +
      'dexterity etc. comes from the skill or its tree default; "no points" ' +
      'excludes a skill on purpose. At most 6 values per display field.'
  },
  none: {
    label: 'What earns no points',
    items: [
      'Locked skills — they receive neither XP nor mastery.',
      '"Track video" in the video library: counts only in statistics, without a skill reference.',
      'Nutrition entries: grant character XP by calories (1 XP per 10 kcal), not skill points.',
      'Changing sets or reps after a check re-books them instead of counting twice.'
    ]
  },
  where: {
    label: 'Where to see it'
  },
  toolsTest: 'Test tools',
  algorithms: 'Algorithms',
  designTest: 'Design Test'
}

// endregion
</script>

<style scoped lang="scss">
.system-map__intro {
  margin-bottom: 4px;
}

/*
 * Merksatz-Box: die zwei Währungen auf einen Blick. Farben wie in der
 * Reward-Animation (XP violett, Mastery gold), im Light Mode dunkler,
 * damit der Kontrast reicht.
 */
.system-map__define {
  display: grid;
  gap: 6px;

  margin: 8px 16px 12px;
  padding: 10px 14px;

  border-left: 3px solid var(--q-primary);
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.04);

  font-size: 0.95rem;
}

body.body--dark .system-map__define {
  background: rgba(255, 255, 255, 0.06);
}

.system-map__define-row {
  display: flex;
  gap: 8px;
  align-items: baseline;
}

.system-map__define-key {
  min-width: 74px;
  font-weight: 700;
}

.system-map__define-key--xp {
  color: #0e7f8c;
}

.system-map__define-key--mastery {
  color: #a83300;
}

body.body--dark .system-map__define-key--xp {
  color: #21daeb;
}

body.body--dark .system-map__define-key--mastery {
  color: #ed4102;
}

.system-map__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 12px;
  padding: 0 16px;
}

.system-map__card {
  border: 1px solid rgba(0, 0, 0, 0.12);
  border-radius: 12px;
  padding: 12px 14px;
}

body.body--dark .system-map__card {
  border-color: rgba(255, 255, 255, 0.16);
}

.system-map__card-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.system-map__icon {
  color: var(--q-primary);
}

.system-map__list {
  margin: 0;
  padding-left: 18px;

  li {
    margin-bottom: 4px;
  }
}

.system-map__list--standalone {
  padding: 0 16px 0 34px;
  margin: 0;
}

.system-map__flow {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 16px;
}

.system-map__step {
  width: 100%;
  max-width: 420px;
  padding: 8px 12px;
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.05);
  text-align: center;
}

body.body--dark .system-map__step {
  background: rgba(255, 255, 255, 0.07);
}

.system-map__arrow {
  opacity: 0.5;
}

.system-map__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 16px;
  justify-content: center;
}

.system-map__chip {
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(0, 0, 0, 0.14);
  font-size: 0.85rem;
}

body.body--dark .system-map__chip {
  border-color: rgba(255, 255, 255, 0.2);
}

.system-map__formula {
  margin: 4px 16px 8px;
  padding: 10px 14px;
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.05);
  font-family: monospace;
  font-size: 0.85rem;
  text-align: center;
}

body.body--dark .system-map__formula {
  background: rgba(255, 255, 255, 0.07);
}

/* Aufschlüsselung "Deine Charakter-XP" */
.system-map__breakdown {
  margin: 8px 16px 12px;
  border: 1px solid rgba(0, 0, 0, 0.12);
  border-radius: 12px;
  overflow: hidden;
}

body.body--dark .system-map__breakdown {
  border-color: rgba(255, 255, 255, 0.16);
}

.system-map__breakdown-head,
.system-map__breakdown-row,
.system-map__breakdown-total {
  display: grid;
  grid-template-columns: 1fr auto auto;
  gap: 12px;
  align-items: center;
  padding: 6px 14px;
}

.system-map__breakdown-head {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  opacity: 0.6;
  border-bottom: 1px solid rgba(0, 0, 0, 0.08);
}

body.body--dark .system-map__breakdown-head {
  border-bottom-color: rgba(255, 255, 255, 0.1);
}

.system-map__breakdown-row:nth-child(odd) {
  background: rgba(0, 0, 0, 0.03);
}

body.body--dark .system-map__breakdown-row:nth-child(odd) {
  background: rgba(255, 255, 255, 0.04);
}

.system-map__breakdown-total {
  font-weight: 600;
  border-top: 1px solid rgba(0, 0, 0, 0.12);
}

body.body--dark .system-map__breakdown-total {
  border-top-color: rgba(255, 255, 255, 0.16);
}

.system-map__num {
  min-width: 64px;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.system-map__level {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 16px 8px;
  font-size: 0.85rem;
}

.system-map__level-badge {
  font-weight: 600;
  white-space: nowrap;
}

.system-map__level-bar {
  flex: 1 1 auto;
  height: 8px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

body.body--dark .system-map__level-bar {
  background: rgba(255, 255, 255, 0.14);
}

.system-map__level-fill {
  height: 100%;
  background: var(--q-primary);
  border-radius: 999px;
  transition: width 0.3s ease;
}

.system-map__level-xp {
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.system-map__hint {
  padding: 0 16px 8px;
  font-size: 0.75rem;
  opacity: 0.6;
}

.system-map__links {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 0 16px 16px;
}

.system-map__tools-test {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  padding: 0 0 14px;
}
</style>
