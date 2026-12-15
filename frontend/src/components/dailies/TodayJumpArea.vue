<!--
  Gemeinsame klickbare Fläche für Heute-Module (role="button", Enter/Space,
  Tooltip „Öffnen“). Das Ziel wird über `todayTargets`/`useTodayJump`
  aufgelöst; ungültige/fehlende Ziele bleiben inert, ohne doppelte Handler
  in den einzelnen Modulen.
-->
<template>
  <div
    class="today-jump"
    :class="{
      'today-jump--active': Boolean(resolvedTarget),
      'today-jump--inert': !resolvedTarget
    }"
    :role="resolvedTarget ? 'button' : undefined"
    :tabindex="resolvedTarget ? 0 : undefined"
    :aria-label="resolvedTarget ? accessibleLabel : undefined"
    :aria-disabled="resolvedTarget ? undefined : 'true'"
    @click="activate"
    @keydown.enter.prevent="onKeyActivate"
    @keydown.space.prevent="onKeyActivate"
  >
    <slot/>

    <q-tooltip
      v-if="resolvedTarget && showTooltip"
      :delay="500"
    >
      {{ tooltipText }}
    </q-tooltip>
  </div>
</template>

<script setup>
import {computed} from 'vue'
import {useI18n} from 'vue-i18n'

import {useTodayJump} from '@/composables/useTodayJump'
import {resolveTodayTarget} from '@/data/dailies/todayTargets'

const props = defineProps({
  // Aufgelöstes Ziel oder Rohziel (Pfad/Objekt/http(s)-URL).
  target: {
    type: [Object, String],
    default: null
  },

  // Optionaler Tooltip; Default ist „Öffnen“.
  tooltip: {
    type: String,
    default: ''
  },

  // Optionales ARIA-Label; Default ist der Tooltip-Text.
  ariaLabel: {
    type: String,
    default: ''
  },

  showTooltip: {
    type: Boolean,
    default: true
  },

  disabled: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['jump'])

const {t} = useI18n()
const {jumpTo} = useTodayJump()

const resolvedTarget = computed(() =>
  props.disabled ? null : resolveTodayTarget(props.target)
)

const tooltipText = computed(
  () => props.tooltip || t('Dailies.jump.open')
)

const accessibleLabel = computed(
  () => props.ariaLabel || tooltipText.value
)

function activate() {
  if (!resolvedTarget.value) {
    return false
  }

  const jumped = jumpTo(resolvedTarget.value)

  if (jumped) {
    emit('jump', resolvedTarget.value)
  }

  return jumped
}

function onKeyActivate(event) {
  if (event?.repeat) {
    return
  }

  activate()
}
</script>

<style scoped lang="scss">
.today-jump {
  border-radius: 8px;
}

.today-jump--active {
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid var(--q-primary);
    outline-offset: 2px;
  }
}

.today-jump--inert {
  cursor: default;
}
</style>
