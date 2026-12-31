<template>
  <q-dialog
    v-model="dialogOpen"
    :maximized="$q.screen.lt.sm"
  >
    <q-card class="recipe-dialog">
      <q-card-section class="row items-center">
        <div>
          <div class="text-h6">
            {{ isEditing ? $t('nutrition.recipe.editTitle') : $t('nutrition.recipe.newTitle') }}
          </div>

          <div class="text-caption recipe-dialog__hint">
            {{ $t('nutrition.recipe.hint') }}
          </div>
        </div>

        <q-space/>

        <q-btn
          flat
          round
          dense
          icon="close"
          class="toolbar-btn"
          v-close-popup
        />
      </q-card-section>

      <q-separator/>

      <q-card-section class="q-gutter-y-md recipe-dialog__body">
        <q-input
          v-model="title"
          outlined
          dense
          hide-bottom-space
          :label="$t('nutrition.recipe.titleLabel')"
          :placeholder="$t('nutrition.recipe.titlePlaceholder')"
          maxlength="120"
        />

        <div>
          <div class="row items-baseline q-mb-sm">
            <div class="text-subtitle2">
              {{ $t('nutrition.recipe.ingredients') }}
            </div>

            <q-space/>

            <div class="text-caption recipe-dialog__hint">
              {{ ingredients.length }}
              {{ ingredients.length === 1
                ? $t('nutrition.page.ingredientSingular')
                : $t('nutrition.page.ingredientPlural') }} ·
              {{ formatNumber(recipeTotalGrams) }} g
            </div>
          </div>

          <q-list
            v-if="ingredientRows.length > 0"
            separator
            class="recipe-ingredient-list"
          >
            <q-item
              v-for="row in ingredientRows"
              :key="`${row.ingredient.foodId}-${row.index}`"
            >
              <q-item-section>
                <q-item-label>
                  {{ row.food?.nameDe ?? row.ingredient.foodId }}
                </q-item-label>

                <q-item-label caption class="recipe-ingredient__values">
                  <span :style="{ color: NUTRIENT_COLORS.calories }">
                    {{ formatIngredientNutrient(row, 'calories') }} kcal
                  </span> ·
                  <span :style="{ color: NUTRIENT_COLORS.carbs }">
                    KH {{ formatIngredientNutrient(row, 'carbs') }} g
                  </span> ·
                  <span :style="{ color: NUTRIENT_COLORS.protein }">
                    P {{ formatIngredientNutrient(row, 'protein') }} g
                  </span> ·
                  <span :style="{ color: NUTRIENT_COLORS.fat }">
                    F {{ formatIngredientNutrient(row, 'fat') }} g
                  </span>
                </q-item-label>
              </q-item-section>

              <q-item-section side>
                <div class="row items-center no-wrap">
                  <q-input
                    v-model.number="row.ingredient.grams"
                    type="number"
                    min="0"
                    step="10"
                    outlined
                    dense
                    hide-bottom-space
                    suffix="g"
                    class="recipe-ingredient__grams"
                  />

                  <q-btn
                    flat
                    round
                    dense
                    icon="mdi-delete-outline"
                    color="negative"
                    class="toolbar-btn q-ml-xs"
                    @click="removeIngredient(row.index)"
                  >
                    <q-tooltip>{{ $t('nutrition.page.removeIngredient') }}</q-tooltip>
                  </q-btn>
                </div>
              </q-item-section>
            </q-item>
          </q-list>

          <div
            v-else
            class="text-caption recipe-dialog__empty"
          >
            {{ $t('nutrition.recipe.noIngredients') }}
          </div>
        </div>

        <q-separator/>

        <div>
          <div class="text-subtitle2 q-mb-sm">
            {{ $t('nutrition.recipe.addIngredient') }}
          </div>

          <NutritionFoodPicker
            :label="$t('nutrition.foodPicker.searchLabel')"
            :grams-label="$t('nutrition.page.amountEdible')"
            :add-label="$t('nutrition.recipe.addIngredient')"
            @add="addIngredient"
          />
        </div>
      </q-card-section>

      <q-separator/>

      <q-card-actions align="right">
        <q-btn
          flat
          no-caps
          :label="$t('global.label.cancel')"
          class="toolbar-btn"
          v-close-popup
        />

        <q-btn
          unelevated
          no-caps
          color="primary"
          :label="$t('global.label.save')"
          :disable="!canSave"
          @click="save"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, ref, watch} from 'vue'
import {useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'

import {NUTRIENT_CODES, useStoreNutrition} from '@/stores/nutrition/storeNutrition'
import {NUTRIENT_SERIES} from '@/stores/nutrition/nutritionDefinitions'
import {isNumericNutrient} from '@/services/nutrition/nutritionCatalogService'
import {
  normalizeRecipeIngredients,
  normalizeRecipeTitle
} from '@/services/nutrition/nutritionRecipeModel'

import NutritionFoodPicker from './NutritionFoodPicker.vue'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  recipe: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['update:modelValue', 'saved'])

const $q = useQuasar()
const {t, locale} = useI18n()
const store = useStoreNutrition()

const NUTRIENT_COLORS = Object.freeze(
  Object.fromEntries(
    NUTRIENT_SERIES.map(series => [series.key, series.color])
  )
)

const title = ref('')
const ingredients = ref([])

const dialogOpen = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value)
})

const isEditing = computed(() => Boolean(props.recipe?.id))

const recipeTotalGrams = computed(() => (
  ingredients.value.reduce(
    (sum, ingredient) => sum + toNumber(ingredient.grams),
    0
  )
))

const ingredientRows = computed(() => {
  // Revision lesen: Shard-/Custom-Änderungen aktualisieren die Zeilen.
  const revision = store.foodCatalogRevision

  return ingredients.value.map((ingredient, index) => ({
    ingredient,
    index,
    food: store.getLoadedFood(ingredient.foodId),
    catalogRevision: revision
  }))
})

const canSave = computed(() => (
  normalizeRecipeTitle(title.value).length > 0 &&
  normalizeRecipeIngredients(ingredients.value).length > 0
))

watch(
  () => [props.modelValue, props.recipe],
  ([open]) => {
    if (open) {
      initialize()
    }
  },
  {immediate: true}
)

watch(
  ingredients,
  () => {
    cacheIngredients()
  },
  {deep: true}
)

function initialize() {
  title.value = props.recipe?.title ?? ''
  ingredients.value = (props.recipe?.ingredients ?? []).map(ingredient => ({
    foodId: ingredient.foodId,
    grams: toNumber(ingredient.grams)
  }))
  cacheIngredients()
}

async function cacheIngredients() {
  const ids = [...new Set(
    ingredients.value
      .map(ingredient => ingredient.foodId)
      .filter(foodId => foodId && !store.getLoadedFood(foodId))
  )]

  if (ids.length === 0) {
    return
  }

  // Shards gebündelt anfragen statt sequenziell pro Zutat.
  await store.ensureFoods(ids)
}

function addIngredient(payload) {
  const foodId = payload?.foodId
  const grams = toNumber(payload?.grams)

  if (!foodId || grams <= 0) {
    return
  }

  const existing = ingredients.value.find(ingredient => ingredient.foodId === foodId)

  if (existing) {
    existing.grams = toNumber(existing.grams) + grams
  } else {
    ingredients.value.push({foodId, grams})
  }
}

function removeIngredient(index) {
  ingredients.value.splice(index, 1)
}

function save() {
  const normalizedTitle = normalizeRecipeTitle(title.value)
  const validIngredients = normalizeRecipeIngredients(ingredients.value)

  if (normalizedTitle.length === 0) {
    $q.notify({
      message: t('nutrition.recipe.titleRequired'),
      color: 'negative',
      position: 'top'
    })
    return
  }

  if (validIngredients.length === 0) {
    $q.notify({
      message: t('nutrition.recipe.ingredientRequired'),
      color: 'negative',
      position: 'top'
    })
    return
  }

  const saved = isEditing.value
    ? store.updateRecipe(props.recipe.id, normalizedTitle, validIngredients)
    : store.addRecipe(normalizedTitle, validIngredients)

  if (!saved) {
    $q.notify({
      message: t('nutrition.recipe.saveFailed'),
      color: 'negative',
      position: 'top'
    })
    return
  }

  emit('saved', saved)
  dialogOpen.value = false
}

function formatIngredientNutrient(row, key) {
  const food = row.food
  const value = food?.n?.[NUTRIENT_CODES[key]]

  if (!isNumericNutrient(value)) {
    return '–'
  }

  return formatNumber(value * toNumber(row.ingredient.grams) / 100)
}

function formatNumber(value) {
  return new Intl.NumberFormat(locale.value === 'de' ? 'de-DE' : 'en-US', {
    maximumFractionDigits: 1
  }).format(toNumber(value))
}

function toNumber(value, fallback = 0) {
  const parsed = Number(value)

  return Number.isFinite(parsed)
    ? Math.max(0, parsed)
    : fallback
}
</script>

<style scoped lang="scss">
.recipe-dialog {
  width: 720px;
  max-width: 95vw;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
}

.recipe-dialog__hint {
  opacity: 0.55;
}

.recipe-dialog__body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
}

.recipe-dialog__empty {
  padding: 10px 0;
  opacity: 0.55;
}

.recipe-ingredient-list {
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.02);

  .body--dark & {
    background: rgba(255, 255, 255, 0.03);
  }
}

.recipe-ingredient__grams {
  width: 96px;
}

.recipe-ingredient__values {
  display: block;
  font-variant-numeric: tabular-nums;
}
</style>
