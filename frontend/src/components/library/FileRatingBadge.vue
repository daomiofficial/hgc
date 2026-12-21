<!--
  FILE-RATING-BADGE

  Zeigt ein abweichendes natives Datei-Rating nur an, wenn die Datei einen
  Wert hat und dieser vom HGC-Rating abweicht. Zwei Varianten:
  - row: kompakte graue Sterne + Label „Datei“/„File“ (unter dem HGC-Badge
    in der Bibliothekszeile, Tooltip „Datei: X/5“)
  - menu: graue Sterne + Hinweis „Abweichende Bewertung aus lokaler Datei:
    X/5“ direkt unter den 5 Bewertungssternen im 3-Punkte-Menü
-->
<template>
  <div
    v-if="visible"
    class="file-rating text-grey-6"
    :class="`file-rating--${variant}`"
    :title="tooltip"
    :aria-label="tooltip"
  >
    <span
      class="file-rating__stars"
      aria-hidden="true"
    >
      <q-icon
        v-for="star in stars"
        :key="star"
        name="mdi-star"
        size="13px"
      />
    </span>

    <span
      v-if="variant === 'row'"
      class="file-rating__label"
    >
      {{ $t('fileRating.file') }}
    </span>

    <span
      v-else
      class="file-rating__text"
    >
      {{ $t('fileRating.menuNotice', {rating: stars}) }}
    </span>
  </div>
</template>

<script setup>
import {computed} from 'vue'
import {useI18n} from 'vue-i18n'

const {t} = useI18n()

const props = defineProps({
  fileRating: {
    type: Number,
    default: 0
  },
  rating: {
    type: Number,
    default: 0
  },
  variant: {
    type: String,
    default: 'row',
    validator: value => ['row', 'menu'].includes(value)
  }
})

const stars = computed(() => {
  const value = Math.round(Number(props.fileRating))
  return Number.isFinite(value) ? Math.min(5, Math.max(0, value)) : 0
})

const visible = computed(() => {
  const fileValue = Number(props.fileRating)
  const hygValue = Number(props.rating) || 0
  return Number.isFinite(fileValue) && fileValue > 0 && fileValue !== hygValue
})

const tooltip = computed(() => t('fileRating.tooltip', {rating: stars.value}))
</script>

<style scoped>
.file-rating {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-width: 0;
  font-weight: 500;
  line-height: 1.15;
  white-space: nowrap;
}

.file-rating--row {
  font-size: 0.72rem;
}

.file-rating--menu {
  flex-direction: column;
  align-items: flex-end;
  gap: 1px;
  padding: 0;
  font-size: 11px;
  text-align: right;
  white-space: normal;
}

.file-rating__stars {
  display: inline-flex;
  align-items: center;
  gap: 0;
}

.file-rating__label {
  font-size: 0.72rem;
}

.file-rating__text {
  font-size: 11px;
  line-height: 1.25;
}
</style>
