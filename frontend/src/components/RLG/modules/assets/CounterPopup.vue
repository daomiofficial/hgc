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

        <div class="row">
          <q-btn
            flat dense
            class="col"
            color="primary"
            label="+5"
            :size="iconSize"
            @click="localValue+=5"
          />

          <q-btn
            flat dense
            class="col"
            color="primary"
            label="-5"
            :size="iconSize"
            @click="localValue-=5"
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
  value: {
    required: true,
    type: Number,
    default: 0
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
  emit('update:value', localValue.value)
})

// endregion
</script>
