<template>
  <BtnWrapper
    class="filter-icon-btn library-rating-filter-btn"
    :color="isActive ? 'primary' : 'grey-7'"
    :icon="isActive ? 'mdi-star' : 'mdi-star-outline'"
    :size="$q.screen.lt.sm ? 32 : 36"
    icon-size="20px"
    square
    radius="6"
    :aria-label="label"
    aria-haspopup="menu"
    :aria-expanded="menuOpen"
    @click.stop="handleButtonClick"
  >
    <span
      v-if="isActive"
      class="library-rating-filter__badge"
      aria-hidden="true"
    >{{ badge }}</span>

    <q-tooltip>{{ label }}</q-tooltip>

    <QMenuWrapper
      v-model="menuOpen"
      no-parent-event
      :show-header="false"
      anchor="bottom left"
      self="top left"
    >
      <q-list
        dense
        class="library-rating-filter__menu"
      >
        <q-item
          clickable
          v-close-popup
          @click="select(0)"
        >
          <q-item-section avatar>
            <q-icon name="mdi-star-off-outline" />
          </q-item-section>

          <q-item-section>
            {{ $t('libraryFilter.ratingAll') }}
          </q-item-section>

          <q-item-section
            v-if="normalizedValue === 0"
            side
          >
            <q-icon name="check" size="18px" />
          </q-item-section>
        </q-item>

        <q-item
          clickable
          v-close-popup
          @click="select('unrated')"
        >
          <q-item-section avatar>
            <q-icon name="mdi-star-outline" />
          </q-item-section>

          <q-item-section>
            {{ $t('libraryFilter.ratingUnrated') }}
          </q-item-section>

          <q-item-section
            v-if="normalizedValue === 'unrated'"
            side
          >
            <q-icon name="check" size="18px" />
          </q-item-section>
        </q-item>

        <q-separator />

        <q-item
          v-for="value in [5, 4, 3, 2, 1]"
          :key="value"
          clickable
          v-close-popup
          @click="select(value)"
        >
          <q-item-section avatar>
            <q-icon name="mdi-star" />
          </q-item-section>

          <q-item-section>
            {{ $t('libraryFilter.ratingAtLeast', {rating: value}) }}
          </q-item-section>

          <q-item-section
            v-if="normalizedValue === value"
            side
          >
            <q-icon name="check" size="18px" />
          </q-item-section>
        </q-item>
      </q-list>
    </QMenuWrapper>
  </BtnWrapper>
</template>

<script setup>
import {computed, ref} from 'vue'
import {useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import {
  normalizeRatingFilter,
  RATING_FILTER_UNRATED
} from '@/utils/ratingFilter'

const props = defineProps({
  modelValue: {
    type: [Number, String],
    default: 0
  }
})

const emit = defineEmits(['update:modelValue'])

const $q = useQuasar()
const {t} = useI18n()

const menuOpen = ref(false)

const normalizedValue = computed(() => normalizeRatingFilter(props.modelValue))
const isActive = computed(() => normalizedValue.value !== 0)

const badge = computed(() =>
  normalizedValue.value === RATING_FILTER_UNRATED
    ? '0'
    : String(normalizedValue.value)
)

const label = computed(() => {
  const value = normalizedValue.value

  if (value === 0) {
    return t('libraryFilter.ratingFilter')
  }

  if (value === RATING_FILTER_UNRATED) {
    return t('libraryFilter.ratingUnratedActive')
  }

  return t('libraryFilter.ratingAtLeast', {rating: value})
})

function select(value) {
  menuOpen.value = false
  emit('update:modelValue', normalizeRatingFilter(value))
}

function handleButtonClick() {
  if (isActive.value) {
    select(0)
    return
  }

  menuOpen.value = true
}
</script>

<style scoped>
.library-rating-filter-btn {
  position: relative;
}

.library-rating-filter__badge {
  position: absolute;
  top: 1px;
  left: 3px;

  min-width: 10px;
  padding: 0 2px;
  border-radius: 5px;

  background: var(--q-secondary);
  color: var(--q-primary);
  font-size: 9px;
  font-weight: 700;
  line-height: 11px;
  text-align: center;
  pointer-events: none;
}
</style>

<style>
.library-rating-filter__menu {
  min-width: 190px;
}
</style>
