<template>
  <!--
    GEMEINSAME HÜLLE DER FOKUS-TRIPELETTE

    Eine Karte mit einer randlosen Tab-Zeile: drei `q-route-tab`, die auf die
    jeweils andere Seite navigieren. Der aktive Tab ist breiter (3/5), die
    beiden anderen teilen sich den Rest (je 1/5) – ohne Übergang. Kein eigener
    Seitenkopf – die Tabs stehen direkt oben in der Karte.
  -->
  <q-page
    :style-fn="pageStyle"
    class="focus-page"
  >
    <wrapper-card class="focus-page__wrapper">
      <q-tabs
        dense
        align="justify"
        color="primary"
        class="focus-page__tabs"
      >
        <q-route-tab
          v-for="tab in tabs"
          :key="tab.to"
          :to="tab.to"
          :label="$t(tab.labelKey)"
          no-caps
          class="focus-page__tab"
          :style="{flexGrow: isActiveTab(tab) ? 3 : 1}"
        />
      </q-tabs>

      <q-separator/>

      <div
        v-if="treeId"
        class="focus-page__tree"
      >
        <div class="focus-page__tree-bar">
          <q-icon
            name="mdi-sitemap-outline"
            size="18px"
            class="focus-page__tree-icon"
          />

          <span class="focus-page__tree-title">
            {{ treeTitle }}
          </span>

          <q-btn
            class="toolbar-btn focus-page__tree-jump"
            flat
            dense
            no-caps
            icon="mdi-arrow-top-right"
            :label="$t('focusTriplet.treeJump')"
            @click="jumpToTree"
          />
        </div>

        <div class="focus-page__tree-flow">
          <SkillTreeMiniView :tree-id="treeId"/>
        </div>
      </div>

      <slot v-else>
        <q-card-section class="focus-page__placeholder">
          {{ $t('focusTriplet.placeholder') }}
        </q-card-section>
      </slot>
    </wrapper-card>
  </q-page>
</template>

<script setup>
import {computed, onMounted} from 'vue'
import {useRoute, useRouter} from 'vue-router'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import SkillTreeMiniView from '@/components/skilltree/SkillTreeMiniView.vue'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'

const props = defineProps({
  /*
   * Optionale Tree-ID: Ist sie gesetzt, zeigt die Karte diesen Skilltree
   * als Read-only-Ansicht (wie die Fokus-Ansicht) plus Sprung-Button.
   * Ohne ID bleibt der bisherige Platzhalter-Slot.
   */
  treeId: {
    type: String,
    default: ''
  }
})

/*
 * Reihenfolge = Header-Navigation: Awareness · Focus · Release, damit Focus
 * auf allen drei Seiten mittig steht. Eine Quelle für alle drei Seiten; die
 * aktive Markierung kommt von der Route selbst (q-route-tab).
 */
const tabs = [
  { to: '/open-awareness', labelKey: 'focusTriplet.tabs.awareness' },
  { to: '/focus', labelKey: 'focusTriplet.tabs.focus' },
  { to: '/release', labelKey: 'focusTriplet.tabs.release' }
]

const route = useRoute()
const router = useRouter()
const skillTreeSettingsStore = useSkillTreeSettingsStore()
const skillTreeStore = useSkillTreeStore()

const catalog = computed(() => buildSkillTreeCatalog({
  customSkillTrees: skillTreeSettingsStore.customSkillTrees ?? {},
  skillTreeTitles: skillTreeSettingsStore.skillTreeTitles ?? {},
  skillTreeOrder: skillTreeSettingsStore.skillTreeOrder ?? []
}))

const treeTitle = computed(
  () => catalog.value[props.treeId]?.title ?? props.treeId
)

function isActiveTab(tab) {
  return route.path === tab.to
}

/**
 * Öffnet den angezeigten Tree im großen Skilltree. Die aktive Tree-ID wird
 * vorher gespeichert, weil die Zielseite ihren Stand beim Mount lädt.
 */
async function jumpToTree() {
  if (!props.treeId) {
    return
  }

  skillTreeSettingsStore.activeSkillTreeId = props.treeId
  await skillTreeSettingsStore.saveStore()

  router.push('/skill-tree')
}

onMounted(async () => {
  if (!props.treeId) {
    return
  }

  await Promise.all([
    skillTreeSettingsStore.loadStore(),
    skillTreeStore.loadStore()
  ])
})

/**
 * Volle Kartenhöhe wie die Storyline: Viewport minus Header/Footer-Offset.
 *
 * @param {number} offset
 * @param {number} height
 * @returns {{height: string, minHeight: string}}
 */
function pageStyle(offset, height) {
  const available = Math.max(0, height - offset)

  return {
    height: `${available}px`,
    minHeight: `${available}px`
  }
}
</script>

<style scoped>
.focus-page {
  overflow: hidden;
}

.focus-page__wrapper {
  height: 100%;
  align-items: stretch;
}

.focus-page__wrapper :deep(.wrapper-card__card) {
  display: flex;
  flex-direction: column;
  height: 100%;
}

/*
 * Quasar setzt auf `.q-tabs` ein horizontales Padding von 16 px. Für die
 * randlose Fünftel-Zeile heben wir das auf; die Tabs selbst teilen sich
 * über `align="justify"` auf.
 */
.focus-page__tabs {
  padding: 0;
}

/* Alle drei Tabs primary, nicht nur der aktive. */
.focus-page__tabs :deep(.q-tab__label) {
  color: var(--q-primary);
}

/*
 * Aktiver Tab: 3/5 der Breite, inaktive je 1/5. Kein Übergang – die Seite
 * baut sich direkt im richtigen Layout auf.
 */
.focus-page__tab {
  flex-basis: 0;
  flex-shrink: 1;
  min-width: 0;
}

.focus-page__placeholder {
  flex: 1 1 auto;
  min-height: 180px;
  color: color-mix(in srgb, currentColor 55%, transparent);
}

/* Skilltree-Ansicht (Fokus-Seite): füllt den Kartenrest unter den Tabs. */
.focus-page__tree {
  display: flex;
  flex-direction: column;

  flex: 1 1 auto;
  min-height: 0;
}

.focus-page__tree-bar {
  display: flex;
  align-items: center;
  gap: 8px;

  flex: 0 0 auto;

  padding: 6px 8px 6px 16px;

  border-bottom: 1px solid color-mix(in srgb, currentColor 10%, transparent);
}

.focus-page__tree-icon {
  opacity: 0.6;
}

.focus-page__tree-title {
  flex: 1 1 auto;
  min-width: 0;

  overflow: hidden;

  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.02em;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.focus-page__tree-flow {
  position: relative;

  flex: 1 1 auto;
  min-height: 0;
}
</style>
