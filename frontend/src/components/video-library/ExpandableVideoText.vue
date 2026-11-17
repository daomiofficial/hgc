<template>
  <div
    ref="root"
    class="expandable-video-text"
  >
    <div
      ref="titleEl"
      class="expandable-video-text__title"
      :class="[titleClass, { 'expandable-video-text__expanded': expanded }]"
    >
      {{ title }}
    </div>

    <div
      v-if="description"
      ref="descriptionEl"
      class="expandable-video-text__description"
      :class="{ 'expandable-video-text__expanded': expanded }"
    >
      {{ description }}
    </div>

    <!-- Native button: reiner Text-Toggle ohne Quasar-Padding/Ripple. -->
    <button
      v-if="canExpand"
      type="button"
      class="expandable-video-text__toggle toolbar-btn"
      :aria-expanded="expanded"
      @pointerdown.stop
      @click.stop="$emit('toggle')"
    >
      {{ expanded ? 'weniger' : 'mehr' }}

      <q-icon
        :name="expanded ? 'mdi-chevron-up' : 'mdi-chevron-down'"
        size="12px"
      />
    </button>
  </div>
</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'

const props = defineProps({
  title: {
    type: String,
    default: ''
  },
  description: {
    type: String,
    default: ''
  },
  expanded: {
    type: Boolean,
    default: false
  },
  // Clamp-Klasse des Parents (z. B. .video-title).
  titleClass: {
    type: [String, Array, Object],
    default: ''
  }
})

defineEmits(['toggle'])

const root = ref(null)
const titleEl = ref(null)
const descriptionEl = ref(null)
const overflowing = ref(false)

let observer = null

const canExpand = computed(() => props.expanded || overflowing.value)

function measure() {
  if (props.expanded) {
    return
  }

  const title = titleEl.value
  const description = descriptionEl.value

  overflowing.value = Boolean(
    (title && title.scrollHeight > title.clientHeight + 1) ||
    (description && description.scrollHeight > description.clientHeight + 1)
  )
}

onMounted(() => {
  measure()

  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(measure)
    observer.observe(root.value)
  }
})

onBeforeUnmount(() => {
  observer?.disconnect()
})

watch(
  () => [props.title, props.description, props.titleClass],
  () => nextTick(measure)
)

watch(
  () => props.expanded,
  expanded => {
    if (!expanded) {
      nextTick(measure)
    }
  }
)
</script>

<style scoped lang="scss">
.expandable-video-text {
  display: flex;
  flex-direction: column;

  width: 100%;
  min-width: 0;
}

.expandable-video-text__description {
  overflow: hidden;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;

  font-size: 11px;
  opacity: 0.7;
}

// Hebt den Clamp von Titel/Description beim Aufklappen auf.
.expandable-video-text__expanded {
  display: block !important;
  overflow: visible !important;
  -webkit-line-clamp: unset !important;
  line-clamp: unset !important;
}

.expandable-video-text__toggle {
  align-self: flex-end;

  display: inline-flex;
  align-items: center;
  gap: 2px;

  margin-top: 2px;
  padding: 0;

  border: 0;
  background: none;

  color: inherit;
  font: inherit;
  font-size: 10px;

  opacity: 0.7;
  cursor: pointer;
}

.expandable-video-text__toggle:hover {
  opacity: 1;
}

// Android/Handy: Description + Toggle eine Stufe kompakter.
@media (max-width: 599px) {
  .expandable-video-text__description {
    font-size: 10.5px;
    line-height: 1.25;
  }

  .expandable-video-text__toggle {
    font-size: 9.5px;
  }
}
</style>
