<template>
  <!--
    Autoplay-Steuerung der Lern-Tour.

    Der Button öffnet ein kleines q-menu: Autoplay an/aus und die Zeit pro
    Skill. Standard ist aus (nur Option), die Werte liegen in den
    Skilltree-Settings und überleben Reload/Sync.
  -->
  <q-btn
    class="toolbar-btn"
    flat
    dense
    round
    :disable="disable"
    :icon="auto ? 'mdi-timer-play' : 'mdi-timer-outline'"
    :color="auto ? 'primary' : undefined"
    :aria-label="auto
      ? `Autoplay aktiv (${seconds} s pro Skill) – Einstellungen`
      : 'Autoplay aus – Einstellungen'"
    :aria-pressed="auto"
  >
    <q-tooltip>
      {{ auto
        ? `Autoplay: ${seconds} s pro Skill`
        : 'Autoplay aus (Einstellungen)' }}
    </q-tooltip>

    <q-menu
      :anchor="anchor"
      :self="self"
      class="learning-tour-auto-menu"
    >
      <div class="learning-tour-auto-menu__body">
        <div class="learning-tour-auto-menu__head">
          <q-toggle
            :model-value="auto"
            dense
            label="Autoplay"
            @update:model-value="setAuto"
          />

          <span class="learning-tour-auto-menu__state">
            {{ auto ? 'an' : 'aus' }}
          </span>
        </div>

        <div class="learning-tour-auto-menu__hint">
          {{ auto
            ? `Weiter zum nächsten Skill nach ${seconds} s.`
            : 'Tour läuft nur über Zurück/Weiter.' }}
        </div>

        <q-input
          v-model="secondsDraft"
          type="number"
          dense
          outlined
          label="Zeit pro Skill"
          suffix="s"
          :min="2"
          :max="60"
          inputmode="numeric"
          class="learning-tour-auto-menu__input"
          @change="commitSeconds"
          @blur="commitSeconds"
          @keyup.enter="commitSeconds"
        />

        <div class="learning-tour-auto-menu__presets">
          <q-btn
            v-for="preset in presets"
            :key="`tour-speed-${preset}`"
            class="toolbar-btn learning-tour-auto-menu__preset"
            :class="{
              'learning-tour-auto-menu__preset--active': seconds === preset
            }"
            :label="`${preset}s`"
            dense
            no-caps
            flat
            @click="setSeconds(preset)"
          />
        </div>
      </div>
    </q-menu>
  </q-btn>
</template>

<script setup>
import {computed, ref, watch} from 'vue'

import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'

defineProps({
  // Ausrichtung des Menüs (Toolbar unten = nach oben, Leiste = nach oben).
  anchor: {
    type: String,
    default: 'top left'
  },
  self: {
    type: String,
    default: 'bottom left'
  },
  disable: {
    type: Boolean,
    default: false
  }
})

const settings = useSkillTreeSettingsStore()

const presets = [3, 5, 7, 10, 15, 30]

const auto = computed({
  get: () => Boolean(settings.learningTourAuto),
  set: value => {
    settings.learningTourAuto = Boolean(value)
  }
})

const seconds = computed(
  () => Math.max(2, Math.round((settings.learningTourAutoMs || 7000) / 1000))
)

const secondsDraft = ref(seconds.value)

watch(seconds, value => {
  secondsDraft.value = value
})

function setAuto(value) {
  auto.value = value
}

/**
 * Übernimmt die Eingabe (2–60 s) und schreibt sie in die Settings.
 */
function commitSeconds() {
  const parsed = Number(secondsDraft.value)

  if (!Number.isFinite(parsed)) {
    secondsDraft.value = seconds.value
    return
  }

  setSeconds(parsed)
}

function setSeconds(value) {
  const next = Math.min(60, Math.max(2, Math.round(Number(value) || 0)))

  secondsDraft.value = next
  settings.learningTourAutoMs = next * 1000
}
</script>

<style scoped lang="scss">
.learning-tour-auto-menu__body {
  display: flex;
  flex-direction: column;
  gap: 8px;

  width: min(240px, 76vw);
  padding: 10px 12px 12px;
}

.learning-tour-auto-menu__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.learning-tour-auto-menu__state {
  font-size: 11px;
  opacity: 0.7;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.learning-tour-auto-menu__hint {
  font-size: 11px;
  line-height: 1.35;
  opacity: 0.7;
}

.learning-tour-auto-menu__input {
  :deep(input) {
    text-align: center;
  }
}

.learning-tour-auto-menu__presets {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.learning-tour-auto-menu__preset {
  min-width: 0;
  padding: 2px 8px;

  border-radius: 6px;

  background: color-mix(in srgb, currentColor 7%, transparent);

  font-size: 11px;
  font-weight: 600;
}

.learning-tour-auto-menu__preset--active {
  background: color-mix(in srgb, var(--q-primary) 22%, transparent);
  color: var(--q-primary);
}
</style>
