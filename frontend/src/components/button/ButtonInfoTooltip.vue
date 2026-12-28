<template>
  <span @click="showTooltip = !showTooltip">
    <b v-if="text" class="text-primary">{{ text }}</b>

    <q-icon
      name="mdi-help-circle"
      :class="{'vertical-top': Boolean(text)}"
      color="primary"
      size="10px"
    />

    <QTooltipWrapper
      :model-value="showTooltip"
      :delay="300"
      @update:model-value="value => showTooltip = value"
    >
      <slot />
    </QTooltipWrapper>
  </span>
</template>

<script setup>
import { ref } from 'vue'

import QTooltipWrapper from '@/components/general/QTooltipWrapper.vue'

defineProps({
  text: {
    type: String,
    default: ''
  }
})

const showTooltip = ref(false)
</script>
