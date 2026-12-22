<template>
  <q-page
    class="skills-page"
    :style-fn="pageStyle"
  >
    <div class="skills-page__grid">
      <!-- LINKS: Navigation + Inhalt (gleiche weiche Karte wie rechts) -->
      <section class="skills-page__left">
        <WrapperCard
          class="skills-page__panel"
          width="full"
          :margin="false"
          appearance="plain"
          soft
        >
          <div class="skills-page__panel-inner skills-page__panel-inner--left">
            <div class="skills-page__topbar">
              <q-btn
                class="toolbar-btn skills-page__back"
                icon="mdi-arrow-left"
                flat
                round
                dense
                :aria-label="$t('global.label.back')"
                @click="goBack"
              >
                <q-tooltip>{{ $t('global.label.back') }}</q-tooltip>
              </q-btn>

              <q-tabs
                v-model="tab"
                dense
                no-caps
                align="left"
                active-color="primary"
                indicator-color="primary"
                class="skills-page__tabs"
              >
                <q-tab
                  name="skills"
                  :label="$t('skillsPage.tabs.skills')"
                />
                <q-tab
                  name="description"
                  :label="$t('skillsPage.tabs.description')"
                />
              </q-tabs>
            </div>

            <div class="skills-page__body">
              <!-- TAB: SKILLS -->
              <div
                v-if="tab === 'skills'"
                class="skills-page__skills-tab"
              >
                <q-select
                  v-model="treeFilter"
                  :options="treeFilterOptions"
                  emit-value
                  map-options
                  dense
                  outlined
                  options-dense
                  class="skills-page__tree-filter"
                  :label="$t('skillsPage.treeFilter')"
                />

                <SkillList
                  :items="listItems"
                  :suggestions="suggestions"
                  :query="query"
                  :selected-key="selectedKey"
                  :hint="listHint"
                  @update:query="query = $event"
                  @select="selectSkill"
                  @suggest="applySuggestion"
                />
              </div>

              <!-- TAB: DESCRIPTION -->
              <div
                v-else-if="selectedSkill"
                class="skills-page__description"
              >
                <SkillDetailBadges
                  :rarity="selectedSkill.rarity ?? 'common'"
                  :state="selectedSkill.state ?? 'available'"
                  :mastery="Number(selectedSkill.mastery) || 0"
                  :mastery-max="selectedMasteryMax"
                  :focus-tier="Number(selectedSkill.focusTier) || 0"
                />

                <div class="skills-page__field">
                  <div class="skills-page__field-label">
                    {{ $t('global.label.title') }}
                  </div>

                  <div class="skills-page__title-row">
                    <div class="skills-page__skill-title">
                      {{ selectedSkill.title }}
                    </div>

                    <q-btn
                      class="toolbar-btn skills-page__open-tree"
                      icon="mdi-arrow-top-right"
                      flat
                      dense
                      round
                      :aria-label="$t('skillsPage.openInTree')"
                      @click="openInSkillTree"
                    >
                      <q-tooltip>{{ $t('skillsPage.openInTree') }}</q-tooltip>
                    </q-btn>
                  </div>

                  <div class="skills-page__skill-tree">
                    {{ selectedTreeTitle }}
                  </div>

                  <div
                    v-if="trainingLabel"
                    class="skills-page__training"
                  >
                    {{ trainingLabel }}
                  </div>

                  <!-- Duplikate: gleicher Titel in mehreren Trees -->
                  <div
                    v-if="duplicateOccurrences.length > 1"
                    class="skills-page__duplicates"
                  >
                    <span class="skills-page__field-label">{{ $t('skillsPage.alsoIn') }}</span>

                    <q-btn
                      v-for="occurrence in duplicateOccurrences"
                      :key="occurrence.treeId"
                      flat
                      dense
                      no-caps
                      class="toolbar-btn skills-page__duplicate-chip"
                      :class="{
                        'skills-page__duplicate-chip--active':
                          occurrence.treeId === selectedOccurrence?.treeId
                      }"
                      :label="occurrence.treeTitle"
                      @click="switchOccurrence(occurrence)"
                    />
                  </div>
                </div>

                <SkillDetailText
                  :skill="selectedSkill"
                  show-empty
                />
              </div>

              <div
                v-else
                class="skills-page__empty"
              >
                {{ $t('skillsPage.noSkill') }}
              </div>
            </div>
          </div>
        </WrapperCard>
      </section>

      <!-- RECHTS: Cover + Fortschritt in EINER weichen Karte -->
      <section class="skills-page__right">
        <WrapperCard
          class="skills-page__panel"
          width="full"
          :margin="false"
          appearance="plain"
          soft
        >
          <div class="skills-page__panel-inner">
            <div
              ref="coverRef"
              class="skills-page__cover"
            >
              <div
                v-if="selectedSkill"
                class="skill-tree skills-page__cover-node"
                :style="coverNodeStyle"
              >
                <SkillNode
                  :key="coverKey"
                  :data="selectedSkill"
                  :design="design"
                  :design-id="design.id"
                  :mastery-shine="settings.masteryShine"
                  :mastery-display-mode="masteryDisplayMode"
                  :xp-display-mode="xpDisplayMode"
                  :progress-modes="settings.nodeProgressModes"
                  :badge-placement="settings.nodeBadgePlacement"
                  :level-naming-style="settings.levelNamingStyle"
                  :cover-layout="settings.coverLayout"
                  :transparent-mode="settings.transparentMode"
                  :hover-highlight="settings.hoverHighlight"
                  :descendant-count="0"
                  :can-isolate="false"
                  :detail-selected="false"
                  :show-handles="false"
                />
              </div>

              <div
                v-else
                class="skills-page__empty"
              >
                {{ $t('skillsPage.noSkill') }}
              </div>
            </div>

            <!-- Bars wie eine Timeline unter dem Cover (eine Fläche) -->
            <SkillProgressBars
              v-if="selectedSkill"
              class="skills-page__progress"
              :mastery="Number(selectedSkill.mastery) || 0"
              :mastery-max="selectedMasteryMax"
              :xp="Number(selectedSkill.xp) || 0"
              :xp-max="selectedXpMax"
              :mastery-display-mode="masteryDisplayMode"
              :xp-display-mode="xpDisplayMode"
              :level-naming-style="settings.levelNamingStyle"
            />
          </div>
        </WrapperCard>
      </section>
    </div>
  </q-page>
</template>

<script setup>
import {computed, onMounted, onUnmounted, provide, ref, watch} from 'vue'
import {useRoute, useRouter} from 'vue-router'

import SkillNode from '@/components/skilltree/SkillNode.vue'
import SkillList from '@/components/skilltree/SkillList.vue'
import SkillDetailBadges from '@/components/skilltree/SkillDetailBadges.vue'
import SkillDetailText from '@/components/skilltree/SkillDetailText.vue'
import SkillProgressBars from '@/components/skilltree/SkillProgressBars.vue'
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {getLocalDateKey} from '@/utils/dateUtils'
import {buildSkillTreeCatalog, seedSkillTrees, skillTreeDesigns} from '@/data/skilltree/catalog'
import {
  PROGRESS_MODES,
  resolveMasteryDisplayMode,
  XP_DISPLAY_MODES
} from '@/utils/skilltree/skillProgress'

// Gemeinsame Design-Variablen der Skill-Nodes (auch für diese Seite, weil
// die Node-Komponente außerhalb des Canvas gerendert wird).
import '@/css/skilltree-flow.css'
import '@/css/skilltree-node-designs.css'

const route = useRoute()
const router = useRouter()
const settings = useSkillTreeSettingsStore()
const skillTreeStore = useSkillTreeStore()
const workoutStatisticsStore = useStoreWorkoutStatistics()

// Dieselbe Höhenlogik wie die Skilltree-Seite: exakt der sichtbare Bereich.
function pageStyle(offset, height) {
  const available = Math.max(0, Math.floor(height - offset))

  return {
    height: `${available}px`,
    minHeight: `${available}px`
  }
}

// Natürliche Größe des Node-Designs (siehe `.skill-tree--fixed-node-size`).
const NODE_BASE_WIDTH = 160
const NODE_BASE_HEIGHT = 148

const ALL_TREES = '*'

const tab = ref('skills')
const query = ref('')
// Aktiver Tree als Default; `*` lädt alle Skills (Bibliotheks-Parität).
const treeFilter = ref(ALL_TREES)
// Auswahl unabhängig von der URL: Klick aktualisiert sofort die Ansicht,
// die URL wird nur gespiegelt (Deep-Link/Back-Forward lesen sie ein).
const selection = ref({treeId: '', nodeId: ''})

const coverRef = ref(null)
const coverScale = ref(1)
let coverObserver = null

function updateCoverScale() {
  const width = coverRef.value?.clientWidth ?? 0

  if (width > 0) {
    // Der Node nimmt ~86 % der Cover-Breite ein (quadratische Fläche).
    coverScale.value = (width * 0.86) / NODE_BASE_WIDTH
  }
}

const coverNodeStyle = computed(() => ({
  width: `${NODE_BASE_WIDTH}px`,
  height: `${NODE_BASE_HEIGHT}px`,
  transform: `scale(${coverScale.value})`
}))

const catalog = computed(() => buildSkillTreeCatalog({
  customSkillTrees: settings.customSkillTrees ?? {},
  skillTreeTitles: settings.skillTreeTitles ?? {},
  skillTreeOrder: settings.skillTreeOrder ?? [],
  removedSeedTrees: settings.removedSeedTrees ?? [],
}))

const treeFilterOptions = computed(() => [
  {label: 'Alle Skills', value: ALL_TREES},
  ...Object.entries(catalog.value).map(([id, tree]) => ({
    label: tree.title,
    value: id
  }))
])

/**
 * Alle Skills je Tree – gespeicherter Stand, sonst Seeds. Gespeicherte
 * Knoten tragen ihre Skill-Daten unter `data`, Seeds flach.
 * Die Objekte sind die echten Store-Referenzen: Änderungen im
 * Detail-Panel oder per Sync wirken hier direkt.
 */
const treeSkills = computed(() => {
  const map = new Map()

  for (const treeId of Object.keys(catalog.value)) {
    const saved = skillTreeStore.getSkillTree(treeId)
    const nodes = Array.isArray(saved?.nodes) && saved.nodes.length
      ? saved.nodes
      : (seedSkillTrees[treeId]?.skills ?? [])

    map.set(
      treeId,
      nodes
        .filter(node => (node?.type ?? 'skill') === 'skill')
        .map(node => node?.data ?? node)
        .filter(skill => skill?.id)
    )
  }

  return map
})

// Globaler Index (nach Titel gruppiert – gleiche Logik wie die Bibliothek).
const allSkills = computed(() => {
  const grouped = new Map()

  for (const [treeId, tree] of Object.entries(catalog.value)) {
    for (const skill of treeSkills.value.get(treeId) ?? []) {
      const title = String(skill.title ?? '').trim()

      if (!title) {
        continue
      }

      const key = title.toLowerCase()
      let entry = grouped.get(key)

      if (!entry) {
        entry = {
          key,
          title,
          icon: skill.icon || '•',
          rarity: skill.rarity ?? 'common',
          treeTitles: [],
          occurrences: []
        }
        grouped.set(key, entry)
      }

      if (!entry.treeTitles.includes(tree.title)) {
        entry.treeTitles.push(tree.title)
      }

      entry.occurrences.push({
        treeId,
        treeTitle: tree.title,
        nodeId: skill.id
      })
    }
  }

  return [...grouped.values()].sort(
    (first, second) => first.title.localeCompare(second.title, 'de')
  )
})

// Sichtbarer Ausschnitt: gewählter Tree oder alle.
const visibleSkills = computed(() => {
  if (treeFilter.value === ALL_TREES) {
    return allSkills.value
  }

  const treeTitle = catalog.value[treeFilter.value]?.title

  return allSkills.value
    .filter(entry => entry.occurrences.some(
      occurrence => occurrence.treeId === treeFilter.value
    ))
    .map(entry => ({
      ...entry,
      treeTitles: treeTitle ? [treeTitle] : entry.treeTitles,
      occurrences: entry.occurrences.filter(
        occurrence => occurrence.treeId === treeFilter.value
      )
    }))
})

const listHint = computed(() => treeFilter.value === ALL_TREES
  ? 'Alle Trees – Klick zeigt den Skill rechts an.'
  : 'Nur der gewählte Tree – Klick zeigt den Skill rechts an.'
)

const normalizedQuery = computed(() => query.value.trim().toLowerCase())

const matches = computed(() => normalizedQuery.value
  ? visibleSkills.value.filter(
    skill => skill.title.toLowerCase().includes(normalizedQuery.value)
  )
  : visibleSkills.value
)

const suggestions = computed(() => {
  if (!normalizedQuery.value) {
    return []
  }

  if (
    visibleSkills.value.some(
      skill => skill.title.toLowerCase() === normalizedQuery.value
    )
  ) {
    return []
  }

  return matches.value.slice(0, 6)
})

// ── Training (read-only, aus den Workout-Statistiken) ──
const todayTraining = computed(() => {
  const map = new Map()
  const entries =
    workoutStatisticsStore.statistics?.[getLocalDateKey()] ?? []

  for (const entry of entries) {
    const ref = entry?.skillRef

    if (entry?.type !== 'skill' || !ref?.treeId || !ref?.nodeId) {
      continue
    }

    map.set(`${ref.treeId}:${ref.nodeId}`, {
      reps: Math.max(0, Math.floor(Number(entry.count) || 0)),
      minutes: Math.max(
        0,
        Math.floor(
          (Number(entry.minutes) || 0) +
          (Number(entry.workoutMinutes) || 0)
        )
      )
    })
  }

  return map
})

function trainingLookup(treeId, nodeId) {
  return todayTraining.value.get(`${treeId}:${nodeId}`) ?? null
}

function formatTraining(training) {
  if (!training) {
    return ''
  }

  const parts = []

  if (training.reps > 0) {
    parts.push(`${training.reps} Reps`)
  }

  if (training.minutes > 0) {
    parts.push(`${training.minutes} min`)
  }

  return parts.length ? `${parts.join(' · ')} heute` : ''
}

const listItems = computed(() => matches.value.slice(0, 100).map(entry => {
  const occurrence = entry.occurrences[0]

  return {
    ...entry,
    trainingLabel: occurrence
      ? formatTraining(trainingLookup(occurrence.treeId, occurrence.nodeId))
      : ''
  }
}))

/**
 * Löst `{treeId, nodeId}` gegen die echten Skill-Daten auf. IDs werden
 * bewusst als Strings verglichen (URL liefert immer Strings). Ohne
 * `treeId` wird über alle Trees gesucht.
 */
function resolveOccurrence(treeId, nodeId) {
  const wanted = String(nodeId ?? '')

  if (!wanted) {
    return null
  }

  const treeIds = treeId
    ? [String(treeId)]
    : [...treeSkills.value.keys()]

  for (const id of treeIds) {
    const skill = (treeSkills.value.get(id) ?? []).find(
      entry => String(entry.id) === wanted
    )

    if (skill) {
      return {
        treeId: id,
        treeTitle: catalog.value[id]?.title ?? '',
        nodeId: skill.id
      }
    }
  }

  return null
}

/**
 * Auswahl: lokaler State (sofort sichtbar), sonst erster Skill im Filter.
 * Die URL ist nur Spiegel für Deep-Links/History.
 */
const selectedOccurrence = computed(() => {
  const resolved = resolveOccurrence(
    selection.value.treeId,
    selection.value.nodeId
  )

  if (resolved) {
    return resolved
  }

  return visibleSkills.value[0]?.occurrences[0] ?? null
})

const selectedSkill = computed(() => {
  const occurrence = selectedOccurrence.value

  if (!occurrence) {
    return null
  }

  return (treeSkills.value.get(occurrence.treeId) ?? []).find(
    skill => skill.id === occurrence.nodeId
  ) ?? null
})

const selectedTreeTitle = computed(
  () => selectedOccurrence.value?.treeTitle ?? ''
)

// Mastery-Cap des angezeigten Trees (Dance: 1000).
const selectedMasteryMax = computed(
  () => skillTreeStore.getMasteryMax(selectedOccurrence.value?.treeId)
)
provide('skillTreeMasteryMax', selectedMasteryMax)

// XP-Cap des angezeigten Trees (Default 3000).
const selectedXpMax = computed(
  () => skillTreeStore.getXpMax(selectedOccurrence.value?.treeId)
)
provide('skillTreeXpMax', selectedXpMax)

// Erzwingt einen frischen Node beim Skill-Wechsel (kein Rest-State).
const coverKey = computed(() => selectedOccurrence.value
  ? `${selectedOccurrence.value.treeId}:${selectedOccurrence.value.nodeId}`
  : 'empty'
)

const selectedKey = computed(
  () => String(selectedSkill.value?.title ?? '').toLowerCase()
)

// Training des ausgewählten Skills (heute) + letzter Trainingstag.
const selectedTraining = computed(() => {
  const occurrence = selectedOccurrence.value

  return occurrence
    ? trainingLookup(occurrence.treeId, occurrence.nodeId)
    : null
})

const lastTrainedDaysAgo = computed(() => {
  const occurrence = selectedOccurrence.value

  if (!occurrence) {
    return null
  }

  const wanted = `${occurrence.treeId}:${occurrence.nodeId}`
  const todayKey = getLocalDateKey()
  const previousKeys = Object.keys(workoutStatisticsStore.statistics ?? {})
    .filter(key => key < todayKey)
    .sort()
    .reverse()
    .slice(0, 365)

  for (const key of previousKeys) {
    const entries = workoutStatisticsStore.statistics[key] ?? []
    const hit = entries.some(entry =>
      entry?.type === 'skill' &&
      entry.skillRef &&
      `${entry.skillRef.treeId}:${entry.skillRef.nodeId}` === wanted
    )

    if (hit) {
      const days = Math.round(
        (new Date(`${todayKey}T00:00:00`) - new Date(`${key}T00:00:00`)) /
        86400000
      )

      return Number.isFinite(days) ? days : null
    }
  }

  return null
})

const trainingLabel = computed(() => {
  const today = formatTraining(selectedTraining.value)

  if (today) {
    return today
  }

  const days = lastTrainedDaysAgo.value

  if (days === null) {
    return 'Noch nicht trainiert'
  }

  if (days <= 0) {
    return 'Zuletzt heute'
  }

  if (days === 1) {
    return 'Zuletzt gestern'
  }

  return `Zuletzt vor ${days} Tagen`
})

// Duplikate: gleicher Titel in mehreren Trees (ein Eintrag pro Tree).
const duplicateOccurrences = computed(() => {
  const entry = allSkills.value.find(
    item => item.key === selectedKey.value
  )

  if (!entry) {
    return []
  }

  const seen = new Set()

  return entry.occurrences.filter(occurrence => {
    if (seen.has(occurrence.treeId)) {
      return false
    }

    seen.add(occurrence.treeId)

    return true
  })
})

function switchOccurrence(occurrence) {
  applySelection(occurrence)

  if (
    treeFilter.value !== ALL_TREES &&
    treeFilter.value !== occurrence.treeId
  ) {
    treeFilter.value = occurrence.treeId
  }
}

// Deep-Link in den Canvas: Tree öffnen, Node selektieren und zentrieren.
function openInSkillTree() {
  const occurrence = selectedOccurrence.value

  if (!occurrence) {
    return
  }

  router.push({
    path: '/skill-tree',
    query: {tree: occurrence.treeId, node: occurrence.nodeId}
  })
}

const design = computed(
  () => skillTreeDesigns[settings.design] || skillTreeDesigns.arcane
)

const masteryDisplayMode = computed(() => resolveMasteryDisplayMode(
  selectedSkill.value,
  settings.skillProgressDefaultDisplay
))

// Gleiche Auflösung wie im Detail-Panel: Skill-Override vor globalem Default.
const xpDisplayMode = computed(() => {
  const override = selectedSkill.value?.progressDisplay?.xp

  if (override === 'hidden') {
    return 'off'
  }

  if (PROGRESS_MODES.includes(override)) {
    return override
  }

  return XP_DISPLAY_MODES.includes(settings.skillXpDefaultDisplay)
    ? settings.skillXpDefaultDisplay
    : 'off'
})

function currentTreeFor(item) {
  const occurrences = item?.occurrences ?? []

  if (treeFilter.value === ALL_TREES) {
    return occurrences[0] ?? null
  }

  return occurrences.find(
    occurrence => occurrence.treeId === treeFilter.value
  ) ?? occurrences[0] ?? null
}

function selectSkill(item) {
  const occurrence = currentTreeFor(item)

  if (!occurrence) {
    return
  }

  applySelection(occurrence)

  // Direkt die Beschreibung zeigen.
  tab.value = 'description'

  // Aus „Alle Skills" heraus auf den Tree des gewählten Skills springen.
  if (treeFilter.value === ALL_TREES) {
    treeFilter.value = occurrence.treeId
  }
}

// Auswahl setzen + URL spiegeln (eine Quelle für Klick und URL).
function applySelection(occurrence) {
  selection.value = {
    treeId: occurrence.treeId,
    nodeId: occurrence.nodeId
  }

  router.replace({
    query: {
      tree: occurrence.treeId,
      skill: occurrence.nodeId
    }
  })
}

function applySuggestion(item) {
  query.value = item.title
  selectSkill(item)
}

// Tree-Wechsel: Auswahl im neuen Filter halten oder auf den ersten Skill.
watch(treeFilter, () => {
  const current = selectedOccurrence.value
  const staysVisible = current && (
    treeFilter.value === ALL_TREES ||
    String(current.treeId) === treeFilter.value
  )

  if (staysVisible) {
    applySelection(current)
    return
  }

  const first = visibleSkills.value[0]?.occurrences[0] ?? null

  if (first) {
    applySelection(first)
    return
  }

  selection.value = {treeId: '', nodeId: ''}
  router.replace({query: {}})
})

// Deep-Link / Zurück/Vor: URL in den lokalen Auswahl-State übernehmen.
watch(
  () => [route.query.tree, route.query.skill],
  ([tree, skill]) => {
    const resolved = resolveOccurrence(tree, skill)

    if (resolved) {
      selection.value = {
        treeId: resolved.treeId,
        nodeId: resolved.nodeId
      }
    }
  }
)

function goBack() {
  // Zurück zur vorherigen Seite (History); Direktaufruf fällt auf die
  // Skilltree-Verwaltung zurück.
  if (window.history.state?.back) {
    router.back()
    return
  }

  router.push('/skill-tree/manage')
}

onMounted(async () => {
  await Promise.all([
    settings.loadStore(),
    skillTreeStore.loadStore(),
    workoutStatisticsStore.loadStore()
  ])

  // Filter erst nach dem Laden setzen – der Katalog braucht die Settings.
  const fromQuery = String(route.query.tree ?? '')

  treeFilter.value = fromQuery && catalog.value[fromQuery]
    ? fromQuery
    : (catalog.value[settings.activeSkillTreeId]
      ? settings.activeSkillTreeId
      : ALL_TREES)

  // Auswahl aus dem Deep-Link (falls vorhanden) – sonst erster Skill.
  const fromQuerySkill = resolveOccurrence(
    route.query.tree,
    route.query.skill
  )

  selection.value = fromQuerySkill
    ? {treeId: fromQuerySkill.treeId, nodeId: fromQuerySkill.nodeId}
    : {treeId: '', nodeId: ''}

  coverObserver = new ResizeObserver(updateCoverScale)

  if (coverRef.value) {
    coverObserver.observe(coverRef.value)
  }

  updateCoverScale()
})

onUnmounted(() => {
  coverObserver?.disconnect()
  coverObserver = null
})
</script>

<style scoped lang="scss">
.skills-page {
  overflow: hidden;
}

.skills-page__grid {
  display: flex;

  height: 100%;
  min-height: 0;
}

.skills-page__left {
  flex: 1 1 50%;
  min-width: 0;

  display: flex;
  flex-direction: column;

  padding: 16px;
}

.skills-page__topbar {
  flex: 0 0 auto;

  display: flex;
  align-items: center;
  gap: 8px;
}

.skills-page__tabs {
  flex: 1 1 auto;
  min-width: 0;
}

.skills-page__body {
  flex: 1 1 auto;

  min-height: 0;
  overflow-y: auto;

  display: flex;
  flex-direction: column;
  gap: 10px;
}

.skills-page__skills-tab {
  flex: 1 1 auto;

  min-height: 0;

  display: flex;
  flex-direction: column;
  gap: 8px;
}

.skills-page__tree-filter {
  flex: 0 0 auto;
}

// Die Skill-Liste füllt den Platz und scrollt selbst.
.skills-page__skills-tab :deep(.skill-list) {
  flex: 1 1 auto;
  min-height: 0;
}

.skills-page__skills-tab :deep(.skill-list__items) {
  flex: 1 1 auto;
  max-height: none;
}

// ── Description-Tab (View-Modus wie im Detail-Panel) ──
.skills-page__description {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.skills-page__field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.skills-page__field-label {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;

  opacity: 0.55;
}

.skills-page__skill-title {
  font-size: 20px;
  font-weight: 600;
  line-height: 1.25;
}

.skills-page__title-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;

  .skills-page__skill-title {
    flex: 1 1 auto;
    min-width: 0;
  }
}

.skills-page__open-tree {
  flex: 0 0 auto;

  margin-top: -2px;
}

.skills-page__skill-tree {
  font-size: 12px;

  opacity: 0.55;
}

.skills-page__training {
  margin-top: 2px;

  font-size: 12px;

  color: var(--q-primary);

  opacity: 0.9;
}

.skills-page__duplicates {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;

  margin-top: 4px;
}

.skills-page__duplicate-chip {
  min-height: 22px;
  padding: 0 8px !important;

  border: 1px solid rgba(127, 127, 127, 0.3);
  border-radius: 999px;

  font-size: 11px;

  opacity: 0.75;

  &--active {
    border-color: var(--q-primary);

    color: var(--q-primary);

    opacity: 1;
  }
}

.skills-page__right {
  flex: 1 1 50%;
  min-width: 0;

  display: flex;

  padding: 16px;
}

// Weiche Karte (soft-Prop am Wrapper): Radius/Tint kommen zentral aus
// WrapperCard, damit sie identisch zu den Music-Panels sind.
.skills-page__panel {
  flex: 1 1 auto;
  min-width: 0;
}

.skills-page__panel-inner {
  height: 100%;

  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;

  padding: 16px;
}

// Linke Karte: Inhalt oben ausrichten, volle Breite, scrollbarer Body.
.skills-page__panel-inner--left {
  align-items: stretch;
  justify-content: flex-start;
  gap: 8px;

  min-height: 0;
}

// Quadratisches Cover, darüber die Fortschritts-Bars in derselben Fläche.
.skills-page__cover {
  flex: 0 0 auto;

  width: min(88%, 54vh);
  aspect-ratio: 1;

  display: flex;
  align-items: center;
  justify-content: center;
}

.skills-page__progress {
  flex: 0 0 auto;

  width: min(88%, 54vh);
}

// Der Node wird als Ganzes skaliert (feste Basisgröße, transform).
.skills-page__cover-node {
  display: flex;
  align-items: center;
  justify-content: center;

  transform-origin: center center;

  // Reine Präsentation: keine Bedienelemente am Cover.
  :deep(.skill-node) {
    box-sizing: border-box;

    width: 160px;
    height: 148px;

    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;

    padding: 10px 12px;
  }

  :deep(.skill-node__zoom),
  :deep(.skill-node__isolate),
  :deep(.skill-node__collapse),
  :deep(.skill-node__menu) {
    display: none;
  }
}

.skills-page__empty {
  font-size: 13px;
  opacity: 0.6;
}

@media (max-width: 900px) {
  .skills-page__grid {
    flex-direction: column;
  }

  .skills-page__left {
    flex: 0 0 auto;
    min-height: 0;

    // Platz für das Cover lassen; die Liste scrollt in der Karte.
    max-height: 55%;

    padding: 12px;
  }

  .skills-page__right {
    flex: 1 1 auto;

    padding: 12px;
  }

  .skills-page__cover {
    width: min(78%, 40vh);
  }
}
</style>
