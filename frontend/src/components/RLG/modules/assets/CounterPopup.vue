<template>
  <q-popup-proxy
    ref="popupRef"
    :offset="isStepper ? [0, 6] : [33, 2]"
  >
    <q-card v-if="!isStepper">
      <div :style="'border: 1px solid ' + borderColor">
        <div class="row">
          <q-btn
            flat dense
            class="col"
            color="primary"
            icon="add"
            :size="iconSize"
            @click="localValue++"
          />

          <q-btn
            flat dense
            class="col"
            color="primary"
            icon="remove"
            :size="iconSize"
            @click="localValue--"
          />
        </div>

        <q-separator vertical/>


        <div
          v-for="step in props.steps"
          :key="step"
          class="row"
        >
          <q-btn
            flat dense
            class="col"
            color="primary"
            :label="'+' + step"
            :size="iconSize"
            @click="localValue += step"
          />

          <q-btn
            flat dense
            class="col"
            color="primary"
            :label="'-' + step"
            :size="iconSize"
            @click="localValue -= step"
          />
        </div>
      </div>
    </q-card>

    <!-- Version 2: Stepper-Reihe wie im Reps-Dialog (−5 − + +5). -->
    <q-card
      v-else
      class="counter-popup__card"
    >
      <div class="counter-popup__stepper">
        <q-btn
          v-for="step in leftSteps"
          :key="`left-${step}`"
          flat
          dense
          round
          class="counter-popup__btn counter-popup__step"
          :label="`-${step}`"
          :aria-label="$t('RLG.counter.minusStep', {step})"
          @click="localValue -= step"
        />

        <q-btn
          flat
          dense
          round
          class="counter-popup__btn"
          icon="remove"
          :aria-label="$t('RLG.counter.minusOne')"
          @click="localValue--"
        />

        <q-btn
          flat
          dense
          round
          class="counter-popup__btn"
          icon="add"
          :aria-label="$t('RLG.counter.plusOne')"
          @click="localValue++"
        />

        <q-btn
          v-for="step in rightSteps"
          :key="`right-${step}`"
          flat
          dense
          round
          class="counter-popup__btn counter-popup__step"
          :label="`+${step}`"
          :aria-label="$t('RLG.counter.plusStep', {step})"
          @click="localValue += step"
        />
      </div>
    </q-card>
  </q-popup-proxy>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { getCssVar } from 'quasar'
import { useStoreConfig } from '@/stores/storeConfig'
import { useI18n } from 'vue-i18n'

// region PROPS

const {t} = useI18n()

const props = defineProps({
  // Haupt-Wert, der von der Komponente verändert wird
  value: {
    required: true,
    type: Number,
    default: 0
  },
  // Schritte (Buttons) die für die Veränderung eingeblendet werden sollen
  steps: {
    type: Array,
    default: () => [5] // +-1 ist immer aktiviert, +-5 ist default gesetzt
  },
  // Untere Grenze des Wertes (null = keine Grenze)
  min: {
    type: Number,
    default: null
  }
})

// endregion

// region EMIT

const emit = defineEmits(['update:value'])

// endregion

// region VARIABLES

const storeConfig = useStoreConfig()

// Version 1 (klassisch, Default) oder Version 2 (Stepper-Reihe).
const isStepper = computed(
  () => Number(storeConfig.settings.counterPopupVersion) === 2
)

// Schritte nach außen: links absteigend, rechts aufsteigend.
const leftSteps = computed(
  () => [...props.steps].map(Number).filter(Boolean).sort((a, b) => b - a)
)
const rightSteps = computed(
  () => [...props.steps].map(Number).filter(Boolean).sort((a, b) => a - b)
)

const borderColor = ref(getCssVar('primary'))
const localValue = ref(props.value)
const iconSize = 'md'

// Eltern (z. B. Quest-Zeile) dürfen den Picker auch von außen öffnen —
// etwa per Klick auf die ganze Zeile, nicht nur auf das Zahlenfeld.
const popupRef = ref(null)

defineExpose({
  show: evt => popupRef.value?.show(evt),
  hide: evt => popupRef.value?.hide(evt),
  toggle: evt => popupRef.value?.toggle(evt)
})

// endregion

// region LIFECYCLE HOOKS

/**
 * Watch props and get value
 */
watch(() => props.value, () => {
  localValue.value = props.value
})
/**
 * Watch localValue and update to parent
 */
watch(() => localValue.value, () => {
  // Untere Grenze beachten, damit der Zähler nicht ins Negative läuft
  if (props.min !== null && localValue.value < props.min) {
    localValue.value = props.min
    return
  }

  emit('update:value', localValue.value)
})

// endregion
</script>

<style scoped>
.counter-popup__stepper {
  display: flex;
  align-items: center;
  gap: 4px;

  padding: 4px 6px;
}

.counter-popup__btn {
  width: 28px;
  min-width: 28px;
  height: 28px;
  min-height: 28px;
  padding: 0;

  color: inherit;
  background: color-mix(in srgb, currentColor 12%, transparent);
}

.counter-popup__step {
  font-size: 10px;
  font-weight: 700;
}
</style>
