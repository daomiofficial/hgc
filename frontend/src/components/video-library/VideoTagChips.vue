<template>
  <div
    v-if="normalizedTags.length > 0"
    class="video-tag-chips"
  >
    <q-chip
      v-for="tag in visibleTags"
      :key="tag"
      dense
      square
      class="video-tag-chip"
    >
      {{ tag }}
    </q-chip>

    <q-chip
      v-if="hiddenCount > 0"
      dense
      square
      class="video-tag-chip video-tag-chip--more"
    >
      +{{ hiddenCount }}

      <q-tooltip>
        {{ hiddenTags.join(' · ') }}
      </q-tooltip>
    </q-chip>
  </div>
</template>

<script setup>
// region IMPORTS
import {computed} from 'vue'
// endregion

// region VARIABLES
const props = defineProps({
  tags: {
    type: Array,
    default: () => []
  },
  max: {
    type: Number,
    default: 3
  }
})

const normalizedTags = computed(() => {
  const seen = new Set()

  return (props.tags ?? [])
    .map(tag => String(tag ?? '').trim())
    .filter(tag => {
      if (!tag) {
        return false
      }

      const key = tag.toLowerCase()

      if (seen.has(key)) {
        return false
      }

      seen.add(key)
      return true
    })
})

const visibleTags = computed(() =>
  normalizedTags.value.slice(0, Math.max(0, props.max))
)

const hiddenTags = computed(() =>
  normalizedTags.value.slice(Math.max(0, props.max))
)

const hiddenCount = computed(() =>
  hiddenTags.value.length
)

// endregion
</script>

<style scoped lang="scss">
.video-tag-chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}

.video-tag-chip {
  height: 20px;
  margin: 0;
  padding: 0 6px;
  border-radius: 4px;
  background: rgba(128, 128, 128, 0.2);
  color: inherit;
  font-size: 10px;
  line-height: 20px;

  :deep(.q-chip__content) {
    white-space: nowrap;
  }
}

.video-tag-chip--more {
  font-weight: 600;
}
</style>
