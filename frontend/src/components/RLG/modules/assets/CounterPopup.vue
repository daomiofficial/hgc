<template>
  <q-popup-proxy :offset="[33,2]">
    <q-card>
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
  </q-popup-proxy>
</template>

<script setup>
import { getCssVar } from 'quasar'
import { ref, watch } from 'vue'

// region PROPS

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

const borderColor = ref(getCssVar('primary'))
const localValue = ref(props.value)
const iconSize = 'md'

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
