<template>
  <q-dialog
    v-model="dialogOpen"
    :maximized="$q.screen.lt.sm"
  >
    <q-card class="custom-food-library">
      <q-card-section class="row items-center">
        <div>
          <div class="text-h6">{{ $t('nutrition.customFoodLibrary.title') }}</div>
          <div class="text-caption custom-food-library__hint">
            {{ $t('nutrition.customFoodLibrary.hint') }}
          </div>
        </div>

        <q-space/>

        <q-btn
          unelevated
          no-caps
          color="primary"
          icon="mdi-plus"
          :label="$t('nutrition.recipeLibrary.new')"
          @click="openEditor(null)"
        />

        <q-btn
          flat
          round
          dense
          icon="close"
          class="toolbar-btn q-ml-sm"
          v-close-popup
        />
      </q-card-section>

      <q-separator/>

      <q-card-section class="q-gutter-y-sm">
        <div class="row q-col-gutter-sm items-center">
          <div class="col">
            <q-input
              v-model="search"
              outlined
              dense
              hide-bottom-space
              clearable
              :label="$t('nutrition.customFoodLibrary.search')"
            >
              <template #prepend>
                <q-icon name="mdi-magnify" size="18px"/>
              </template>
            </q-input>
          </div>

          <div class="col-auto">
            <q-toggle
              v-model="showArchived"
              dense
              :label="$t('nutrition.customFoodLibrary.archivedToggle')"
            />
          </div>
        </div>

        <q-list
          v-if="foods.length > 0"
          separator
          class="custom-food-library__list"
        >
          <q-item
            v-for="food in foods"
            :key="food.id"
          >
            <q-item-section>
              <q-item-label class="row items-center no-wrap">
                <span class="ellipsis">{{ food.nameDe }}</span>

                <q-badge
                  v-if="food.archived"
                  color="grey-7"
                  :label="$t('nutrition.customFoodLibrary.archivedBadge')"
                  class="q-ml-sm"
                />
              </q-item-label>

              <q-item-label caption class="custom-food-library__meta">
                {{ macroSummary(food) }}
                <template v-if="food.note">
                  · {{ food.note }}
                </template>
              </q-item-label>
            </q-item-section>

            <q-item-section side>
              <div class="row items-center no-wrap">
                <q-btn
                  flat
                  round
                  dense
                  icon="mdi-pencil-outline"
                  class="toolbar-btn"
                  @click="openEditor(food)"
                >
                  <q-tooltip>{{ $t('nutrition.customFoodLibrary.edit') }}</q-tooltip>
                </q-btn>

                <q-btn
                  flat
                  round
                  dense
                  :icon="food.archived ? 'mdi-archive-arrow-up-outline' : 'mdi-archive-outline'"
                  class="toolbar-btn"
                  @click="toggleArchived(food)"
                >
                  <q-tooltip>
                    {{ food.archived ? $t('nutrition.customFood.restore') : $t('nutrition.customFood.archive') }}
                  </q-tooltip>
                </q-btn>
              </div>
            </q-item-section>
          </q-item>
        </q-list>

        <div
          v-else
          class="custom-food-library__empty"
        >
          {{ search.trim()
            ? $t('nutrition.customFoodLibrary.noResults')
            : $t('nutrition.customFoodLibrary.empty') }}
        </div>
      </q-card-section>

      <NutritionCustomFoodDialog
        v-model="editorOpen"
        :food="editingFood"
        @saved="onSaved"
      />
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, ref} from 'vue'
import {useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'

import {NUTRIENT_CODES, useStoreNutrition} from '@/stores/nutrition/storeNutrition'
import {normalizeCustomFoodName} from '@/services/nutrition/nutritionCustomFoods'

import NutritionCustomFoodDialog from './NutritionCustomFoodDialog.vue'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue'])

const $q = useQuasar()
const {t} = useI18n()
const store = useStoreNutrition()

const search = ref('')
const showArchived = ref(false)
const editorOpen = ref(false)
const editingFood = ref(null)

const dialogOpen = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value)
})

const foods = computed(() => {
  const query = normalizeCustomFoodName(search.value).toLowerCase()

  return store.getCustomFoods({includeArchived: showArchived.value})
    .filter(food => (
      query.length === 0 ||
      food.nameDe.toLowerCase().includes(query) ||
      food.nameEn.toLowerCase().includes(query)
    ))
})

function openEditor(food) {
  editingFood.value = food
  editorOpen.value = true
}

function onSaved(food) {
  if (food?.id) {
    editingFood.value = store.getCustomFood(food.id)
  }
}

function toggleArchived(food) {
  if (!food.archived) {
    $q.dialog({
      title: t('nutrition.customFoodLibrary.archiveTitle'),
      message: t('nutrition.customFoodLibrary.archiveMessage'),
      cancel: true,
      persistent: true
    }).onOk(() => {
      store.setCustomFoodArchived(food.id, true)
    })

    return
  }

  store.setCustomFoodArchived(food.id, false)
}

function macroSummary(food) {
  const values = [
    ['kcal', food.n?.[NUTRIENT_CODES.calories]],
    ['KH', food.n?.[NUTRIENT_CODES.carbs]],
    ['P', food.n?.[NUTRIENT_CODES.protein]],
    ['F', food.n?.[NUTRIENT_CODES.fat]]
  ]

  return values
    .filter(([, value]) => Number.isFinite(value))
    .map(([label, value]) => `${label} ${formatNumber(value)}`)
    .join(' · ') || t('nutrition.customFoodLibrary.noMacros')
}

function formatNumber(value) {
  return new Intl.NumberFormat('de-DE', {
    maximumFractionDigits: 1
  }).format(Number(value) || 0)
}
</script>

<style scoped lang="scss">
.custom-food-library {
  width: 720px;
  max-width: calc(100vw - 24px);
}

.custom-food-library__hint {
  opacity: 0.55;
}

.custom-food-library__list {
  max-height: min(60vh, 560px);
  overflow-y: auto;
}

.custom-food-library__meta {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.custom-food-library__empty {
  padding: 16px 4px;
  opacity: 0.55;
}
</style>
