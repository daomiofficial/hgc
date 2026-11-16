<template>
  <div>
    <div v-if="label" class="text-caption q-mb-xs challenge-duration-label">
      {{ label }}
    </div>

    <div class="row q-col-gutter-sm">
      <div class="col-6">
        <q-input
          v-model.number="minutes"
          type="number"
          inputmode="numeric"
          min="0"
          step="1"
          outlined
          dense
          :suffix="$t('ChallengesPage.units.minutesShort')"
          :placeholder="minutesPlaceholder"
        />
      </div>

      <div class="col-6">
        <q-input
          v-model.number="seconds"
          type="number"
          inputmode="numeric"
          min="0"
          max="59"
          step="1"
          outlined
          dense
          :suffix="$t('ChallengesPage.units.secondsShort')"
          :placeholder="secondsPlaceholder"
        />
      </div>
    </div>

    <div v-if="hint" class="challenge-duration-hint">
      {{ hint }}
    </div>
  </div>
</template>

<script setup>
import {computed} from 'vue'

const props = defineProps({
  modelValue: {
    type: Number,
    default: 0
  },
  label: {
    type: String,
    default: ''
  },
  hint: {
    type: String,
    default: ''
  },
  minutesPlaceholder: {
    type: String,
    default: '00'
  },
  secondsPlaceholder: {
    type: String,
    default: '00'
  }
})

const emit = defineEmits(['update:modelValue'])

const minutes = computed({
  get: () => {
    if (props.modelValue === null || props.modelValue === undefined) {
      return null
    }

    return Math.floor((Number(props.modelValue) || 0) / 60)
  },
  set: value => {
    const nextMinutes = Math.max(0, Math.floor(Number(value) || 0))
    const currentSeconds = (Number(props.modelValue) || 0) % 60

    emit('update:modelValue', nextMinutes * 60 + currentSeconds)
  }
})

const seconds = computed({
  get: () => {
    if (props.modelValue === null || props.modelValue === undefined) {
      return null
    }

    return (Number(props.modelValue) || 0) % 60
  },
  set: value => {
    const nextSeconds = Math.max(
      0,
      Math.min(59, Math.floor(Number(value) || 0))
    )
    const currentMinutes = Math.floor((Number(props.modelValue) || 0) / 60)

    emit('update:modelValue', currentMinutes * 60 + nextSeconds)
  }
})
</script>

<style scoped>
.challenge-duration-label {
  opacity: 0.78;
}

.challenge-duration-hint {
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.35;
  opacity: 0.7;
}
</style>
