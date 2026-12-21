<!--
  Read-only Bewertungsanzeige für die View-Metadatenliste: HGC-Sterne und
  (nur bei Abweichung) der graue Datei-Rating-Hinweis.
-->
<template>
  <div class="library-entry-rating">
    <div
      class="library-entry-rating__stars"
      role="img"
      :aria-label="ratingLabel"
    >
      <q-icon
        v-for="star in 5"
        :key="star"
        :name="star <= normalizedRating ? 'mdi-star' : 'mdi-star-outline'"
        size="16px"
        :class="star <= normalizedRating
          ? 'library-entry-rating__star--filled'
          : 'library-entry-rating__star--empty'"
      />
    </div>

    <span
      v-if="normalizedRating > 0"
      class="library-entry-rating__value"
    >
      {{ normalizedRating }}/5
    </span>

    <span
      v-else
      class="library-entry-rating__empty text-grey-6"
    >
      {{ $t('libraryEntryDialog.noRating') }}
    </span>

    <FileRatingBadge
      variant="row"
      :file-rating="fileRating || 0"
      :rating="normalizedRating"
    />
  </div>
</template>

<script setup>
import {computed} from 'vue'
import {useI18n} from 'vue-i18n'

import FileRatingBadge from '@/components/library/FileRatingBadge.vue'

const props = defineProps({
  rating: {
    type: [Number, String],
    default: 0
  },
  fileRating: {
    type: [Number, String],
    default: 0
  }
})

const {t} = useI18n()

const normalizedRating = computed(() => {
  const value = Math.round(Number(props.rating))

  return Number.isFinite(value) ? Math.min(5, Math.max(0, value)) : 0
})

const ratingLabel = computed(() => {
  return normalizedRating.value > 0
    ? `${normalizedRating.value}/5`
    : t('libraryEntryDialog.noRating')
})
</script>

<style scoped lang="scss">
.library-entry-rating {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 6px;
}

.library-entry-rating__stars {
  display: inline-flex;
  align-items: center;
  gap: 0;
}

.library-entry-rating__star--filled {
  color: var(--q-primary);
}

.library-entry-rating__star--empty {
  color: color-mix(in srgb, currentColor 42%, transparent);
}

.library-entry-rating__value {
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  opacity: 0.8;
}

.library-entry-rating__empty {
  font-size: 12px;
}
</style>
