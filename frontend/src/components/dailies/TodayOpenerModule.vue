<!--
  `today-opener` – dünne Schnellstart-Karte: ein klarer Button, der ein
  RLG-Modul als Dialog öffnet, eine App-Seite öffnet oder zu einem
  Dailies-Modul scrollt.

  Konfiguration in `data[0] = {title, label, target: {kind, value}}`.
  Ziele werden gegen Whitelists validiert (`todayTargets.js`); ungültige/
  fehlende Ziele bleiben inert und zeigen einen Hinweis. Pflege über das
  Zahnrad-Menü, gespeichert über `instance.save()`.
-->
<template>
  <q-card class="rlg-module today-card today-opener">
    <q-card-section class="today-card__head row items-center no-wrap">
      <q-icon
        name="mdi-rocket-launch-outline"
        size="18px"
        class="today-card__head-icon"
      />

      <div class="today-card__title">
        {{ moduleData?.title || $t('Dailies.todayOpener.title') }}
      </div>

      <q-space/>

      <BtnWrapper
        icon="mdi-cog-outline"
        :size="32"
        :aria-label="$t('global.label.settings')"
        @click="settingsOpen = !settingsOpen"
      >
        <q-tooltip :delay="500">{{ $t('global.label.settings') }}</q-tooltip>

        <QMenuWrapper
          v-model="settingsOpen"
          no-parent-event
          anchor="bottom right"
          self="top right"
        >
          <div class="today-card__menu today-opener__menu q-pa-sm">
            <div class="today-card__menu-title">
              {{ $t('Dailies.todayOpener.settingsTitle') }}
            </div>

            <QSelectWrapper
              :model-value="config.target.kind"
              :options="kindOptions"
              emit-value
              map-options
              :label="$t('Dailies.todayOpener.fields.kind')"
              class="full-width q-mb-sm"
              @update:model-value="setKind"
            />

            <QSelectWrapper
              :model-value="config.target.value"
              :options="targetOptions"
              emit-value
              map-options
              :disable="!targetOptions.length"
              :label="$t(`Dailies.todayOpener.targetLabels.${config.target.kind}`)"
              class="full-width q-mb-sm"
              @update:model-value="setTargetValue"
            />

            <div
              v-if="!targetOptions.length"
              class="today-card__menu-hint q-mb-sm"
            >
              {{ targetEmptyHint }}
            </div>

            <q-input
              dense
              outlined
              hide-bottom-space
              class="q-mb-sm"
              :model-value="moduleData?.title ?? ''"
              :label="$t('Dailies.todayOpener.fields.title')"
              :placeholder="$t('Dailies.todayOpener.title')"
              @update:model-value="setTitle"
              @blur="persist"
              @keyup.enter="persist"
            />

            <q-input
              dense
              outlined
              hide-bottom-space
              :model-value="moduleData?.label ?? ''"
              :label="$t('Dailies.todayOpener.fields.label')"
              :placeholder="defaultActionLabel"
              @update:model-value="setLabel"
              @blur="persist"
              @keyup.enter="persist"
            />
          </div>
        </QMenuWrapper>
      </BtnWrapper>
    </q-card-section>

    <q-card-section class="q-pt-none today-card__body">
      <BtnWrapper
        class="today-opener__action"
        :icon="actionIcon"
        icon-size="20"
        :label="actionLabel"
        color="primary"
        :size="38"
        :disable="!resolvedTarget"
        :aria-label="actionLabel"
        @click="activate"
      />

      <div
        v-if="!resolvedTarget"
        class="today-opener__hint"
        role="status"
        aria-live="polite"
      >
        <q-icon name="mdi-alert-circle-outline" size="14px"/>
        <span>{{ $t('Dailies.todayOpener.invalidTarget') }}</span>
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup>
import {computed, ref} from 'vue'
import {useI18n} from 'vue-i18n'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import QSelectWrapper from '@/components/general/QSelectWrapper.vue'

import {useModuleInstance} from '@/composables/useModuleInstance'
import {useTodayJump} from '@/composables/useTodayJump'
import {useRLGModuleDialogStore} from '@/stores/RLG/module-dialog-store'

import {APP_ROUTES, resolveAppRouteLabel} from '@/data/appRoutes'
import {RLG_MODULE_TYPE_OPTIONS} from '@/data/RLG/rlgModuleTypes'
import {
  normalizeTodayOpenerData,
  resolveTodayOpenerConfig
} from '@/data/dailies/dailiesPageLayout'
import {
  TODAY_OPENER_TARGET_KINDS,
  resolveTodayOpenerTarget
} from '@/data/dailies/todayTargets'

const props = defineProps({
  id: {
    type: [String, Number],
    required: true
  }
})

const {t, te} = useI18n()
const {jumpTo} = useTodayJump()

const instance = useModuleInstance(props.id)
const moduleDialog = useRLGModuleDialogStore()

const settingsOpen = ref(false)

const moduleData = computed(() => instance.data.value ?? {})
const config = computed(() => resolveTodayOpenerConfig(moduleData.value))
const pageModules = computed(() => instance.pageStore?.modules ?? [])

const kindOptions = computed(() =>
  TODAY_OPENER_TARGET_KINDS.map(kind => ({
    value: kind,
    label: t(`Dailies.todayOpener.kinds.${kind}`)
  }))
)

const routeOptions = computed(() =>
  (APP_ROUTES ?? []).map(route => ({
    value: route.path,
    label: route.label || resolveAppRouteLabel(route.path)
  }))
)

function moduleDisplayTitle(module) {
  const ownTitle = String(module?.data?.[0]?.title || '').trim()

  if (ownTitle) {
    return ownTitle
  }

  const type = String(module?.type || '')
  const key = `Dailies.page.moduleTypes.${type}`

  if (type && te(key)) {
    return t(key)
  }

  return type || String(module?.id || '')
}

const dailyModuleOptions = computed(() =>
  pageModules.value
    .filter(module => (
      module &&
      module.id !== undefined &&
      module.id !== null &&
      String(module.id) !== String(props.id)
    ))
    .map(module => ({
      value: String(module.id),
      label: moduleDisplayTitle(module)
    }))
)

const targetOptions = computed(() => {
  switch (config.value.target.kind) {
    case 'rlg-module':
      return RLG_MODULE_TYPE_OPTIONS.map(option => ({
        value: option.value,
        label: moduleTypeLabel(option.value)
      }))
    case 'route':
      return routeOptions.value
    case 'daily-module':
      return dailyModuleOptions.value
    default:
      return []
  }
})

const targetEmptyHint = computed(() =>
  config.value.target.kind === 'daily-module'
    ? t('Dailies.todayOpener.noDailyModules')
    : t('Dailies.todayOpener.noTargets')
)

const resolvedTarget = computed(() => {
  const target = resolveTodayOpenerTarget(config.value.target)

  if (!target) {
    return null
  }

  if (target.kind === 'daily-module') {
    const exists = pageModules.value.some(
      module => String(module?.id ?? '') === target.value
    )

    // Verschwundenes Dailies-Modul: nicht ins Leere scrollen.
    if (!exists) {
      return null
    }
  }

  return target
})

function moduleTypeLabel(value) {
  const key = `Dailies.todayOpener.rlgModules.${value}`

  if (te(key)) {
    return t(key)
  }

  return RLG_MODULE_TYPE_OPTIONS.find(option => option.value === value)?.label
    ?? value
}

function resolveDefaultLabel(target) {
  if (!target) {
    return t('Dailies.todayOpener.openDefault')
  }

  if (target.kind === 'rlg-module') {
    if (target.value === 'sleep') {
      return t('Dailies.todayOpener.sleepAction')
    }

    return t('Dailies.todayOpener.openModuleNamed', {
      name: moduleTypeLabel(target.value)
    })
  }

  if (target.kind === 'route') {
    return t('Dailies.todayOpener.openPageNamed', {
      name: resolveAppRouteLabel(target.value)
    })
  }

  const module = pageModules.value.find(
    entry => String(entry?.id ?? '') === target.value
  )

  return module
    ? t('Dailies.todayOpener.openModuleNamed', {
      name: moduleDisplayTitle(module)
    })
    : t('Dailies.todayOpener.openDailyModule')
}

const defaultActionLabel = computed(() => resolveDefaultLabel(
  resolveTodayOpenerTarget(config.value.target)
))

const actionLabel = computed(
  () => config.value.label || resolveDefaultLabel(resolvedTarget.value)
)

const actionIcon = computed(() => {
  const target = resolvedTarget.value

  if (!target) {
    return 'mdi-open-in-app'
  }

  if (target.kind === 'rlg-module') {
    return target.icon || 'mdi-view-dashboard-outline'
  }

  if (target.kind === 'daily-module') {
    return 'mdi-target'
  }

  return 'mdi-open-in-app'
})

function currentData() {
  const data = instance.data.value

  return data && typeof data === 'object' ? data : null
}

function firstValueForKind(kind) {
  if (kind === 'rlg-module') {
    return 'sleep'
  }

  if (kind === 'route') {
    const paths = routeOptions.value.map(option => option.value)

    return paths.includes('/dailies') ? '/dailies' : (paths[0] ?? '')
  }

  if (kind === 'daily-module') {
    return dailyModuleOptions.value[0]?.value ?? ''
  }

  return ''
}

function setKind(kind) {
  const data = currentData()

  if (!data) {
    return
  }

  const nextKind = TODAY_OPENER_TARGET_KINDS.includes(kind)
    ? kind
    : 'rlg-module'

  data.target = {
    kind: nextKind,
    value: firstValueForKind(nextKind)
  }

  normalizeTodayOpenerData(data)
  instance.save()
}

function setTargetValue(value) {
  const data = currentData()

  if (!data) {
    return
  }

  data.target = {
    kind: config.value.target.kind,
    value: typeof value === 'string' ? value : ''
  }

  normalizeTodayOpenerData(data)
  instance.save()
}

function setTitle(value) {
  const data = currentData()

  if (data) {
    data.title = String(value ?? '')
  }
}

function setLabel(value) {
  const data = currentData()

  if (data) {
    data.label = String(value ?? '')
  }
}

function persist() {
  const data = currentData()

  if (!data) {
    return
  }

  normalizeTodayOpenerData(data)
  instance.save()
}

function activate() {
  const target = resolvedTarget.value

  if (!target) {
    return false
  }

  if (target.kind === 'rlg-module') {
    moduleDialog.openModule({
      moduleType: target.value,
      title: moduleTypeLabel(target.value)
    })

    return true
  }

  return jumpTo(target.target)
}
</script>

<style scoped lang="scss">
.today-card {
  overflow: hidden;
}

.today-card__head {
  gap: 8px;
  padding: 8px 12px;
  min-height: 44px;
}

.today-card__head-icon {
  flex: none;
  opacity: 0.75;
  color: var(--q-primary);
}

.today-card__title {
  min-width: 0;
  overflow: hidden;
  font-size: 13px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.today-card__body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 0 12px 12px;
}

.today-card__menu {
  min-width: 220px;
}

.today-card__menu-title {
  margin-bottom: 4px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.65;
}

.today-card__menu-hint {
  font-size: 11px;
  line-height: 1.35;
  opacity: 0.7;
}

.today-opener__menu {
  width: 260px;
  max-width: calc(100vw - 32px);
}

.today-opener__action {
  width: 100%;
}

.today-opener__action :deep(.btn-wrapper__label) {
  font-size: 13px;
}

.today-opener__hint {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 11px;
  line-height: 1.35;
  opacity: 0.7;
}

@media (max-width: 600px) {
  .today-card__head {
    padding: 8px 12px;
  }

  .today-card__body {
    padding: 0 12px 12px;
  }
}
</style>
