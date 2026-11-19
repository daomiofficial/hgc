<template>
  <q-page
    class="skills-page"
    :style-fn="pageStyle"
  >
    <div class="skills-page__grid">
      <!-- LINKS: Navigation + Inhalt -->
      <section class="skills-page__left">
        <div class="skills-page__topbar">
          <q-btn
            class="toolbar-btn skills-page__back"
            icon="mdi-arrow-left"
            flat
            round
            dense
            aria-label="Zurück"
            @click="goBack"
          >
            <q-tooltip>Zurück</q-tooltip>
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
              label="Skills"
            />
            <q-tab
              name="description"
              label="Description"
            />
          </q-tabs>
        </div>

        <div class="skills-page__body">
          <SkillList
            v-if="tab === 'skills'"
            :items="listItems"
            :suggestions="suggestions"
            :query="query"
            :selected-key="selectedKey"
            @update:query="query = $event"
            @select="selectSkill"
            @suggest="applySuggestion"
          />

          <template v-else>
            <template v-if="selectedSkill">
              <SkillDetailBadges
                :rarity="selectedSkill.rarity ?? 'common'"
                :state="selectedSkill.state ?? 'available'"
                :mastery="Number(selectedSkill.mastery) || 0"
                :focus-tier="Number(selectedSkill.focusTier) || 0"
              />

              <h2 class="skills-page__title">
                {{ selectedSkill.title }}
              </h2>

              <RichTextView
                v-if="selectedSkill.description"
                class="skills-page__text"
                :model-value="selectedSkill.description"
                collapsible
              />

              <div
                v-if="selectedSkill.personalNote"
                class="skills-page__note"
              >
                <div class="skills-page__note-label">
                  Persönliche Notiz
                </div>

                <RichTextView
                  :model-value="selectedSkill.personalNote"
                  collapsible
                />
              </div>
            </template>

            <div
              v-else
              class="skills-page__empty"
            >
              Kein Skill gefunden.
            </div>
          </template>
        </div>
      </section>

      <!-- RECHTS: großes Skill-Cover im Node-Design -->
      <section class="skills-page__right">
        <WrapperCard
          class="skills-page__panel"
          width="full"
          :margin="false"
          appearance="plain"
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
                  :hover-preview-suppressed="true"
                  :show-handles="false"
                />
              </div>

              <div
                v-else
                class="skills-page__empty"
              >
                Kein Skill gefunden.
              </div>
            </div>
          </div>
        </WrapperCard>
      </section>
    </div>
  </q-page>
</template>

<script setup>
import {computed, onMounted, onUnmounted, ref} from 'vue'
import {useRoute, useRouter} from 'vue-router'

import SkillNode from '@/components/skilltree/SkillNode.vue'
import SkillList from '@/components/skilltree/SkillList.vue'
import SkillDetailBadges from '@/components/skilltree/SkillDetailBadges.vue'
import RichTextView from '@/components/general/RichTextView.vue'
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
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

const tab = ref('skills')
const query = ref('')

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
  skillTreeOrder: settings.skillTreeOrder ?? []
}))

// Aktiver Tree als Standard; `?tree=` erlaubt einen gezielten Einstieg.
const treeId = computed(() => {
  const requested = String(route.query.tree ?? '')

  if (requested && catalog.value[requested]) {
    return requested
  }

  return settings.activeSkillTreeId ||
    Object.keys(catalog.value)[0] ||
    ''
})

const treeTitle = computed(
  () => catalog.value[treeId.value]?.title ?? 'Skilltree'
)

const treeNodes = computed(() => {
  const saved = skillTreeStore.getSkillTree(treeId.value)

  if (Array.isArray(saved?.nodes) && saved.nodes.length) {
    return saved.nodes
  }

  return seedSkillTrees[treeId.value]?.skills ?? []
})

// Gespeicherte Knoten tragen ihre Skills unter `data`, Seeds flach.
const skillList = computed(() => treeNodes.value
  .filter(node => (node?.type ?? 'skill') === 'skill')
  .map(node => node?.data ?? node)
)

const selectedSkill = computed(() => {
  const requested = String(route.query.skill ?? '')

  return skillList.value.find(skill => skill.id === requested) ||
    skillList.value[0] ||
    null
})

// Liste der Skills dieses Trees (nach Titel gruppiert, wie in der Bibliothek).
const skillItems = computed(() => {
  const grouped = new Map()

  for (const skill of skillList.value) {
    const title = String(skill.title ?? '').trim()

    if (!title || !skill.id) {
      continue
    }

    const key = title.toLowerCase()

    if (!grouped.has(key)) {
      grouped.set(key, {
        key,
        title,
        icon: skill.icon || '•',
        rarity: skill.rarity ?? 'common',
        treeTitles: [treeTitle.value],
        occurrences: [{
          treeId: treeId.value,
          treeTitle: treeTitle.value,
          nodeId: skill.id
        }]
      })
    }
  }

  return [...grouped.values()].sort(
    (first, second) => first.title.localeCompare(second.title, 'de')
  )
})

const normalizedQuery = computed(
  () => query.value.trim().toLowerCase()
)

const matches = computed(() => normalizedQuery.value
  ? skillItems.value.filter(
    skill => skill.title.toLowerCase().includes(normalizedQuery.value)
  )
  : skillItems.value
)

const suggestions = computed(() => {
  if (!normalizedQuery.value) {
    return []
  }

  if (
    skillItems.value.some(
      skill => skill.title.toLowerCase() === normalizedQuery.value
    )
  ) {
    return []
  }

  return matches.value.slice(0, 6)
})

const listItems = computed(() => matches.value.slice(0, 100))

const selectedKey = computed(
  () => String(selectedSkill.value?.title ?? '').toLowerCase()
)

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

function selectSkill(item) {
  const occurrence = item?.occurrences?.[0]

  if (!occurrence) {
    return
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
    skillTreeStore.loadStore()
  ])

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

  margin-bottom: 8px;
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

  // Die Skill-Liste füllt den Platz und scrollt selbst.
  :deep(.skill-list) {
    flex: 1 1 auto;
    min-height: 0;
  }

  :deep(.skill-list__items) {
    flex: 1 1 auto;
    max-height: none;
  }
}

.skills-page__title {
  margin: 2px 0 0;

  font-size: 20px;
  font-weight: 600;
  line-height: 1.25;
}

.skills-page__text {
  font-size: 13px;
  line-height: 1.5;
}

.skills-page__note {
  padding: 8px 10px;

  border: 1px solid rgba(127, 127, 127, 0.22);
  border-radius: 8px;

  background: rgba(127, 127, 127, 0.05);

  font-size: 13px;
  line-height: 1.5;
}

.skills-page__note-label {
  margin-bottom: 4px;

  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;

  opacity: 0.6;
}

.skills-page__right {
  flex: 1 1 50%;
  min-width: 0;

  display: flex;

  padding: 16px;
}

// Kanonischer Default-Wrapper (randlos, plain) als Karte wie auf der
// Music-Page: dezenter Primär-Tint, volle Höhe/Breite der rechten Hälfte.
.skills-page__panel {
  flex: 1 1 auto;
  min-width: 0;

  :deep(.wrapper-card__card) {
    height: 100%;

    border-radius: 18px;

    background: color-mix(in srgb, var(--q-primary) 6%, transparent);
  }
}

.skills-page__panel-inner {
  height: 100%;

  display: flex;
  align-items: center;
  justify-content: center;

  padding: 16px;
}

// Quadratisches Cover: füllt die Karte weitgehend.
.skills-page__cover {
  width: min(88%, 62vh);
  aspect-ratio: 1;

  display: flex;
  align-items: center;
  justify-content: center;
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
