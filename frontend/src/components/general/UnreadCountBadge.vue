<template>
  <q-badge
    v-if="count > 0"
    class="unread-count-badge"
    color="primary"
    text-color="white"
    rounded
    aria-hidden="true"
  >
    {{ label }}
  </q-badge>
</template>

<script setup>
import {computed} from 'vue'

const props = defineProps({
  count: {
    type: Number,
    default: 0
  },
  max: {
    type: Number,
    default: 9
  }
})

const label = computed(() => {
  const value = Number(props.count) || 0

  return value > props.max
    ? `${props.max}+`
    : String(value)
})
</script>

<style scoped>
.unread-count-badge {
  position: absolute;
  top: -3px;
  right: -3px;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  font-size: 0.58rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  text-align: center;
  pointer-events: none;
  box-shadow: 0 0 0 2px var(--q-dark);
}

body.body--light .unread-count-badge {
  box-shadow: 0 0 0 2px #fff;
}
</style>
