<template>
  <q-input
    outlined
    :dense="dense"
    :label="label"
    :placeholder="defaultColor"
    v-model="localModelValue"
  >
    <!-- left icons -->
    <template v-slot:prepend>
      <!-- color showcase -->
      <div style="width: 20px; height: 20px;" :style="'background-color:' + localModelValue"/>
    </template>

    <!-- right icons -->
    <template v-slot:append>
      <!-- color picker -->
      <q-icon name="colorize" class="cursor-pointer">
        <q-popup-proxy transition-show="scale" transition-hide="scale" style="min-width: 250px">
          <q-color
            format-model="hexa"
            no-header-tabs flat
            v-model="colorPickerValue"
            @change="localModelValue = colorPickerValue"
          />
        </q-popup-proxy>
      </q-icon>

      <!-- reset to starting value -->
      <q-btn
        icon="mdi-reload"
        flat dense round
        @click="$emit('resetColor')"
      />
    </template>
  </q-input>
</template>

<script setup>
import { ref, watch } from 'vue'

// region PROPS

const props = defineProps({
  dense: {
    type: Boolean,
    default:
      true
  },
  label: {
    type: String,
    default:
      ''
  },
  defaultColor: {
    type: String,
    default: ''
  },
  // the color as hex(a) value
  modelValue: {
    type: String,
    default:
      ''
  }
})

// endregion

// region EMIT

const emit = defineEmits(['update:modelValue', 'resetColor'])

// endregion

// region VARIABLES

// local
const localModelValue = ref(props.modelValue)
const colorPickerValue = ref(props.modelValue)

// endregion

// region LIFECYCLE HOOKS
watch(() => props.modelValue, () => {
  localModelValue.value = props.modelValue
})

watch(() => colorPickerValue.value, () => {
  localModelValue.value = colorPickerValue.value
})

watch(() => localModelValue.value, () => {
  emit('update:modelValue', localModelValue.value)
})

// endregion
</script>
