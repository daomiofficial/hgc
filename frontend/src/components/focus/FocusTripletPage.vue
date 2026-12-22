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
      <div class="focus-page__header">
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

        <q-btn
          class="toolbar-btn focus-page__settings-btn"
          flat
          round
          dense
          icon="mdi-cog"
          :aria-label="$t('focusTriplet.settings')"
          @click="openTemplateDialog"
        >
          <q-tooltip>{{ $t('focusTriplet.settings') }}</q-tooltip>
        </q-btn>
      </div>

      <!-- Primärer Einstieg oben mittig: Heute (Tages-Cockpit). -->
      <div class="focus-page__hero">
        <!-- Bewusst ohne `toolbar-btn`: Der Hero braucht Rand und Glow. -->
        <q-btn
          class="focus-page__hero-btn"
          unelevated
          no-caps
          icon="mdi-calendar-today-outline"
          :label="$t('focusTriplet.entries.today')"
          to="/dailies"
        />
      </div>

      <!-- Schnellzugriff: Quests und Groceries. -->
      <div class="focus-page__quick">
        <BtnWrapper
          class="focus-page__quick-btn"
          design="default"
          icon="mdi-format-list-checks"
          :label="$t('focusTriplet.entries.quests')"
          :size="32"
          to="/quests"
        />

        <BtnWrapper
          class="focus-page__quick-btn"
          design="default"
          icon="mdi-cart-outline"
          :label="$t('focusTriplet.entries.groceries')"
          :size="32"
          to="/groceries"
        />
      </div>

      <q-separator/>

      <!--
        Inhalt: die editierbare Vorlage des aktiven Reiters
        (Standardtexte in data/focus/focusTripletTemplates.js).
      -->
      <div
        class="focus-page__content"
        :class="{'focus-page__content--under-tree': treeId}"
      >
        {{ templateText }}
      </div>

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

      <slot v-else/>
    </wrapper-card>

    <!-- Vorlagen-Dialog: Text des aktiven Reiters bearbeiten. -->
    <q-dialog v-model="templateDialogOpen">
      <q-card class="focus-template-dialog">
        <q-card-section>
          <div class="text-subtitle1">
            {{ $t('focusTriplet.settings') }} · {{ $t(activeTab.labelKey) }}
          </div>
        </q-card-section>

        <q-card-section>
          <q-input
            v-model="templateDraft"
            type="textarea"
            outlined
            dense
            autogrow
            :placeholder="$t('focusTriplet.templatePlaceholder')"
          />
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            no-caps
            color="grey"
            :label="$t('focusTriplet.templateReset')"
            @click="resetTemplateDraft"
          />

          <q-btn
            flat
            no-caps
            color="primary"
            :label="$t('focusTriplet.templateSave')"
            @click="saveTemplateDraft"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import {computed, onMounted, ref} from 'vue'
import {useRoute, useRouter} from 'vue-router'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import BtnWrapper from '@/components/button/BtnWrapper.vue'
import SkillTreeMiniView from '@/components/skilltree/SkillTreeMiniView.vue'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useStoreFocusTriplet} from '@/stores/focus/storeFocusTriplet'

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
const focusTripletStore = useStoreFocusTriplet()

/*
 * Route -> Reiter-Key der Vorlage ('/open-awareness' = awareness). Der
 * aktive Tab liefert zudem das Label für den Dialog.
 */
const TEMPLATE_KEYS_BY_PATH = {
  '/open-awareness': 'awareness',
  '/focus': 'focus',
  '/release': 'release'
}

const activeTabKey = computed(
  () => TEMPLATE_KEYS_BY_PATH[route.path] ?? 'awareness'
)

const activeTab = computed(
  () => tabs.find(tab => tab.to === route.path) ?? tabs[0]
)

const templateText = computed(
  () => focusTripletStore.getTemplateText(activeTabKey.value)
)

const templateDialogOpen = ref(false)
const templateDraft = ref('')

function openTemplateDialog() {
  templateDraft.value = templateText.value
  templateDialogOpen.value = true
}

async function saveTemplateDraft() {
  await focusTripletStore.setTemplate(activeTabKey.value, templateDraft.value)

  templateDialogOpen.value = false
}

async function resetTemplateDraft() {
  await focusTripletStore.resetTemplate(activeTabKey.value)
  templateDraft.value = focusTripletStore.getTemplateText(activeTabKey.value)
}

const catalog = computed(() => buildSkillTreeCatalog({
  customSkillTrees: skillTreeSettingsStore.customSkillTrees ?? {},
  skillTreeTitles: skillTreeSettingsStore.skillTreeTitles ?? {},
  skillTreeOrder: skillTreeSettingsStore.skillTreeOrder ?? [],
  removedSeedTrees: skillTreeSettingsStore.removedSeedTrees ?? [],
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
  await focusTripletStore.loadStore()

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
 * über `align="justify"` auf. Rechts sitzt der Vorlagen-Zahnrad-Button.
 */
.focus-page__header {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
}

.focus-page__tabs {
  flex: 1 1 auto;
  min-width: 0;

  padding: 0;
}

.focus-page__settings-btn {
  flex: 0 0 auto;

  margin-right: 6px;
}

/* Schnellzugriff-Zeile direkt unter dem Hero (Quests + Groceries). */
.focus-page__quick {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;

  padding: 0 16px 6px;
}

.focus-page__quick-btn {
  font-size: 11px;
  letter-spacing: 0.04em;
}

.focus-page__quick-btn :deep(.btn-wrapper__label) {
  font-size: 11px;
  letter-spacing: 0.04em;
}

/*
 * Fokus-Hero: „Heute“ als wichtigster Einstieg, breit und mittig unter
 * den Reitern. Bewusst größer als ein Toolbar-Button, aber in Primärfarbe.
 */
.focus-page__hero {
  display: flex;
  justify-content: center;

  padding: 10px 16px 6px;
}

.focus-page__hero-btn {
  width: min(440px, 100%);
  min-height: 66px;

  border-radius: 16px;
  border: 1px solid color-mix(in srgb, var(--q-primary) 45%, transparent);

  font-size: 17px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--q-primary);

  background: color-mix(in srgb, var(--q-primary) 16%, transparent);
  box-shadow:
    0 0 18px color-mix(in srgb, var(--q-primary) 22%, transparent),
    inset 0 1px 2px rgba(255, 255, 255, 0.35);

  transition: background 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
}

.focus-page__hero-btn:hover,
.focus-page__hero-btn:focus-visible {
  border-color: color-mix(in srgb, var(--q-primary) 70%, transparent);

  background: color-mix(in srgb, var(--q-primary) 26%, transparent);
  box-shadow:
    0 0 24px color-mix(in srgb, var(--q-primary) 34%, transparent),
    inset 0 1px 2px rgba(255, 255, 255, 0.4);
}

.focus-page__hero-btn :deep(.q-icon) {
  margin-right: 10px;

  font-size: 28px;
}

/* Reihenfolge im Karten-Flex: Quests, Skilltree, Text darunter. */
.focus-page__tree {
  order: 1;
}

.focus-page__content {
  order: 2;
}

/* Vorlagen-Dialog: textarea + Aktionen. */
.focus-template-dialog {
  width: 560px;
  max-width: 92vw;
}

.focus-template-dialog :deep(textarea) {
  min-height: 120px;

  font-family: inherit;
  line-height: 1.5;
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

/* Inhalt: editierbare Vorlage des aktiven Reiters. */
.focus-page__content {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;

  padding: 12px 16px;

  font-size: 13px;
  line-height: 1.6;

  white-space: pre-line;
  color: color-mix(in srgb, currentColor 78%, transparent);
}

/* Mit Tree (Fokus-Seite): Text nur bei Bedarf, der Tree füllt den Rest. */
.focus-page__content--under-tree {
  flex: 0 1 auto;

  max-height: 38%;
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
