<!--
  `/dailies` (Heute-Cockpit) – eigene Modul-Seite über den gemeinsamen
  `ModuleSelector`. Layout liegt in `hgc-dailies-page` (`dailiesPageStore`),
  unabhängig von den RLG-Seiten. Im Bearbeitungsmodus lassen sich Module
  per Drag sortieren, hinzufügen und entfernen. Aliase: `/daily`, `/heute`,
  `/today`, `/täglich`, `/taeglich`.
-->
<template>
  <q-page>
    <div ref="pageRoot" class="dailies-page">
      <q-banner
        v-if="dataProtected"
        class="dailies-page__warning"
        rounded
      >
        {{ $t('Dailies.page.dataProtected') }}
      </q-banner>

      <div class="dailies-page__head">
        <div class="dailies-page__title">
          {{ $t('Dailies.page.title') }}
        </div>

        <q-space/>

        <BtnWrapper
          :icon="editing ? 'mdi-check' : 'mdi-pencil-outline'"
          :size="34"
          :color="editing ? 'primary' : undefined"
          :aria-label="editing
            ? $t('Dailies.page.editDone')
            : $t('Dailies.page.edit')"
          @click="toggleEditing"
        >
          <q-tooltip :delay="500">
            {{ editing ? $t('Dailies.page.editDone') : $t('Dailies.page.edit') }}
          </q-tooltip>
        </BtnWrapper>
      </div>

      <!-- Bearbeitungsmodus: bestehende Module + Heute-Module getrennt -->
      <div v-if="editing" class="dailies-page__builder">
        <div class="dailies-page__add-section">
          <div class="dailies-page__add-label">
            {{ $t('Dailies.page.addExisting') }}
          </div>

          <div class="dailies-page__add-row">
            <BtnWrapper
              v-for="option in existingModuleOptions"
              :key="option.value"
              :icon="option.icon"
              color="primary"
              :size="34"
              :disable="isSleepDisabled(option.value)"
              :aria-label="$t(`Dailies.page.add.${option.value}`)"
              @click="addModule(option.value)"
            >
              <q-tooltip :delay="500">
                {{ isSleepDisabled(option.value)
                  ? $t('Dailies.page.add.sleepSingleton')
                  : $t(`Dailies.page.add.${option.value}`) }}
              </q-tooltip>
            </BtnWrapper>
          </div>
        </div>

        <q-separator/>

        <div class="dailies-page__add-section">
          <div class="dailies-page__add-label">
            {{ $t('Dailies.page.addToday') }}
          </div>

          <div class="dailies-page__add-row dailies-page__add-row--today">
            <BtnWrapper
              v-for="option in todayModuleOptions"
              :key="option.value"
              :icon="option.icon"
              color="primary"
              :size="34"
              :aria-label="$t(`Dailies.page.add.${option.value}`)"
              @click="addModule(option.value)"
            >
              <q-tooltip :delay="500">
                {{ $t(`Dailies.page.add.${option.value}`) }}
              </q-tooltip>
            </BtnWrapper>
          </div>
        </div>

        <q-separator/>

        <div class="dailies-page__builder-list">
          <VueDraggable
            v-model="layout"
            handle=".draggablehandle"
            @end="persistLayout"
          >
            <q-card
              v-for="element in layout"
              :key="element.id"
              flat
              bordered
              class="rlg-module dailies-page__builder-row row items-center no-wrap"
            >
              <q-icon
                class="draggablehandle cursor-pointer q-mr-sm"
                name="mdi-drag-horizontal-variant"
                size="xs"
              />

              <q-icon
                :name="moduleIcon(element.type)"
                size="16px"
                class="q-mr-sm dailies-page__builder-row-icon"
              />

              <div class="dailies-page__builder-row-title">
                {{ moduleTitle(element) }}
              </div>

              <q-space/>

              <BtnWrapper
                icon="mdi-delete-outline"
                color="negative"
                :size="28"
                :aria-label="$t('global.label.delete')"
                @click="confirmRemove(element.id)"
              >
                <q-tooltip :delay="500">{{ $t('global.label.delete') }}</q-tooltip>
              </BtnWrapper>
            </q-card>
          </VueDraggable>

          <q-card
            v-if="!layout.length"
            flat
            bordered
            class="rlg-module dailies-page__empty"
          >
            {{ $t('Dailies.page.emptyEdit') }}
          </q-card>
        </div>
      </div>

      <!-- Anzeige (bleibt im Bearbeitungsmodus gemountet, damit z. B. ein Timer weiterläuft) -->
      <div v-show="!editing" class="dailies-page__modules">
        <template v-if="modules.length">
          <ModuleSelector
            v-for="(module, index) in modules"
            :key="module.id"
            :type="module.type"
            :id="module.id"
            :data="module.data ?? []"
            :index="String(index)"
            :data-module-id="module.id"
          />
        </template>

        <q-card v-else class="rlg-module dailies-page__empty">
          {{ $t('Dailies.page.empty') }}
        </q-card>
      </div>
    </div>

    <ConfirmDialog
      v-model:visible="confirmRemoveOpen"
      :title="$t('Dailies.page.removeTitle')"
      :ok-label="$t('global.label.delete')"
      :close-label="$t('global.label.cancel')"
      @onCloseEvent="cancelRemove"
      @onOkEvent="removeConfirmed"
    >
      <q-card-section>
        {{ $t('Dailies.page.removeMessage') }}
      </q-card-section>
    </ConfirmDialog>
  </q-page>
</template>

<script setup>
import {computed, nextTick, onMounted, ref, watch} from 'vue'
import {getCssVar} from 'quasar'
import {useI18n} from 'vue-i18n'
import {useRoute} from 'vue-router'
import {VueDraggable} from 'vue-draggable-plus'

import ModuleSelector from '@/components/RLG/ModuleSelector.vue'
import BtnWrapper from '@/components/button/BtnWrapper.vue'
import ConfirmDialog from '@/components/dialog/ConfirmDialog.vue'

import {provideModulePageStore} from '@/composables/useModuleInstance'
import {useDailiesPageStore} from '@/stores/dailiesPageStore'
import {RLG_MODULE_TYPE_OPTIONS} from '@/data/RLG/rlgModuleTypes'
import {
  DAILIES_MODULE_ICONS,
  TODAY_MODULE_ICONS,
  TODAY_MODULE_TYPES,
  createModuleEntry
} from '@/data/dailies/dailiesPageLayout'

defineOptions({name: 'DailiesPage'})

const {t, te} = useI18n()
const route = useRoute()

const pageStore = useDailiesPageStore()
provideModulePageStore(pageStore)

const pageRoot = ref(null)
const editing = ref(false)
const confirmRemoveOpen = ref(false)
const moduleToRemove = ref(null)

const modules = computed(() => pageStore.modules)
const dataProtected = computed(() => pageStore.dataProtection.locked)

const layout = computed({
  get: () => pageStore.modules,
  set: value => pageStore.setModules(value)
})

const existingModuleOptions = RLG_MODULE_TYPE_OPTIONS
const todayModuleOptions = TODAY_MODULE_TYPES.map(value => ({
  value,
  icon: TODAY_MODULE_ICONS[value]
}))

const hasSleepModule = computed(() =>
  pageStore.modules.some(module => module.type === 'sleep')
)

onMounted(async () => {
  await pageStore.ready
  await nextTick()
  scrollToQueryModule()
})

watch(
  () => route.query.module,
  () => {
    scrollToQueryModule()
  }
)

/**
 * Sprungziel aus den Heute-Bars (`/dailies?module=<id>`): scrollt das
 * passende Modul in den Blick und blendet den Bearbeitungsmodus aus.
 * Unbekannte IDs werden ignoriert (Fallback bleibt die Seite oben).
 */
async function scrollToQueryModule() {
  const moduleId = String(route.query.module ?? '').trim()

  if (!moduleId) {
    return
  }

  if (editing.value) {
    pageStore.saveStore()
    editing.value = false
  }

  await nextTick()

  const targets = pageRoot.value?.querySelectorAll?.('[data-module-id]') ?? []
  const target = Array.from(targets).find(
    element => element.dataset.moduleId === moduleId
  )

  target?.scrollIntoView?.({behavior: 'smooth', block: 'center'})
}

function toggleEditing() {
  if (editing.value) {
    pageStore.saveStore()
  }

  editing.value = !editing.value
}

function typeLabel(type) {
  const key = `Dailies.page.moduleTypes.${type}`

  if (key && te(key)) {
    return t(key)
  }

  return RLG_MODULE_TYPE_OPTIONS.find(option => option.value === type)?.label
    ?? type
}

function moduleTitle(module) {
  return module?.data?.[0]?.title || typeLabel(module?.type)
}

function moduleIcon(type) {
  return DAILIES_MODULE_ICONS[type] || 'mdi-view-dashboard-outline'
}

function isSleepDisabled(type) {
  return type === 'sleep' && hasSleepModule.value
}

function addModule(type) {
  if (isSleepDisabled(type)) {
    return
  }

  const entry = createModuleEntry(type, {
    id: crypto.randomUUID(),
    // Heute-Karten nutzen ihre vollständigen i18n-Titel, solange kein
    // eigener Titel gesetzt ist; bestehende Module zeigen ihren Typ-Titel.
    title: TODAY_MODULE_TYPES.includes(type) ? '' : typeLabel(type),
    barColor: getCssVar('primary')
  })

  pageStore.addModule(entry)
  pageStore.saveStore()
}

function persistLayout() {
  pageStore.saveStore()
}

function confirmRemove(id) {
  moduleToRemove.value = id
  confirmRemoveOpen.value = true
}

function cancelRemove() {
  confirmRemoveOpen.value = false
  moduleToRemove.value = null
}

function removeConfirmed() {
  const id = moduleToRemove.value

  if (id !== null && id !== undefined) {
    pageStore.removeModule(id)
    pageStore.saveStore()
  }

  cancelRemove()
}
</script>

<style scoped lang="scss">
.dailies-page {
  width: 100%;
  max-width: var(--content-max-width);
  margin: 0 auto 16px;
}

.dailies-page__head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px;
}

.dailies-page__title {
  font-size: 18px;
  font-weight: 500;
  line-height: 1.2;
}

.dailies-page__modules {
  padding: 0 16px 16px;
}

.dailies-page__empty {
  padding: 16px;

  font-size: 13px;
  text-align: center;

  opacity: 0.7;
}

.dailies-page__warning {
  margin: 0 16px 8px;
  padding: 8px 12px;
  border: 1px solid color-mix(in srgb, var(--q-warning) 40%, transparent);
  background: color-mix(in srgb, var(--q-warning) 10%, transparent);
  font-size: 12px;
}

.dailies-page__add-section {
  padding: 12px;
}

.dailies-page__add-label {
  margin-bottom: 8px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.65;
}

.dailies-page__add-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.dailies-page__builder-list {
  padding: 12px;
}

.dailies-page__builder-row {
  gap: 4px;
  padding: 6px 8px;
}

.dailies-page__builder-row + .dailies-page__builder-row {
  margin-top: 8px;
}

.dailies-page__builder-row-icon {
  flex: none;
  opacity: 0.7;
}

.dailies-page__builder-row-title {
  min-width: 0;
  overflow: hidden;
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 600px) {
  .dailies-page__head {
    padding: 12px 12px 8px;
  }

  .dailies-page__modules {
    padding: 0 12px 12px;
  }

  .dailies-page__add-section,
  .dailies-page__builder-list {
    padding: 12px;
  }
}
</style>
