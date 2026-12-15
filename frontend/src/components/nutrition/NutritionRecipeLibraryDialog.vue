<template>
  <q-dialog
    v-model="dialogOpen"
    :maximized="$q.screen.lt.sm"
  >
    <q-card class="recipe-library">
      <q-card-section class="row items-center">
        <div>
          <div class="text-h6">
            {{ $t('nutrition.recipeLibrary.title') }}
          </div>

          <div class="text-caption recipe-library__hint">
            {{ $t('nutrition.recipeLibrary.hint') }}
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

      <q-card-section class="q-gutter-y-md recipe-library__body">
        <div class="row items-center no-wrap q-gutter-sm">
          <q-input
            v-model="search"
            outlined
            dense
            clearable
            hide-bottom-space
            :label="$t('nutrition.recipeLibrary.search')"
            class="col"
          />

          <q-btn
            unelevated
            no-caps
            color="primary"
            icon="mdi-plus"
            :label="$t('nutrition.recipeLibrary.new')"
            @click="openNewRecipe"
          />
        </div>

        <q-list
          v-if="filteredRecipes.length > 0"
          separator
          class="recipe-library__list"
        >
          <q-item
            v-for="recipe in filteredRecipes"
            :key="recipe.id"
          >
            <q-item-section>
              <q-item-label>
                {{ recipe.title }}
              </q-item-label>

              <q-item-label caption>
                {{ recipe.ingredients.length }}
                {{ recipe.ingredients.length === 1
                  ? $t('nutrition.page.ingredientSingular')
                  : $t('nutrition.page.ingredientPlural') }} ·
                {{ formatNumber(recipeTotalGrams(recipe)) }} g
              </q-item-label>
            </q-item-section>

            <q-item-section side>
              <div class="row items-center no-wrap">
                <q-btn
                  flat
                  round
                  dense
                  icon="mdi-pencil"
                  class="toolbar-btn"
                  @click="openEditRecipe(recipe)"
                >
                  <q-tooltip>{{ $t('nutrition.recipeLibrary.edit') }}</q-tooltip>
                </q-btn>

                <q-btn
                  flat
                  round
                  dense
                  icon="mdi-delete-outline"
                  color="negative"
                  class="toolbar-btn"
                  @click="confirmDelete(recipe)"
                >
                  <q-tooltip>{{ $t('nutrition.recipeLibrary.delete') }}</q-tooltip>
                </q-btn>
              </div>
            </q-item-section>
          </q-item>
        </q-list>

        <div
          v-else
          class="text-caption recipe-library__empty"
        >
          {{ search.trim()
            ? $t('nutrition.recipeLibrary.noResults')
            : $t('nutrition.recipeLibrary.empty') }}
        </div>
      </q-card-section>
    </q-card>
  </q-dialog>

  <NutritionRecipeDialog
    v-model="showRecipeDialog"
    :recipe="editingRecipe"
  />
</template>

<script setup>
import {computed, ref} from 'vue'
import {useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'

import {useStoreNutrition} from '@/stores/nutrition/storeNutrition'
import {recipeTotalGrams} from '@/services/nutrition/nutritionRecipeModel'
import {searchRecipes} from '@/services/nutrition/nutritionRecipes'

import NutritionRecipeDialog from './NutritionRecipeDialog.vue'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue'])

const $q = useQuasar()
const {t, locale} = useI18n()
const store = useStoreNutrition()

const search = ref('')
const showRecipeDialog = ref(false)
const editingRecipe = ref(null)

const dialogOpen = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value)
})

const filteredRecipes = computed(() => (
  searchRecipes(store.getRecipes(), search.value)
))

function openNewRecipe() {
  editingRecipe.value = null
  showRecipeDialog.value = true
}

function openEditRecipe(recipe) {
  editingRecipe.value = recipe
  showRecipeDialog.value = true
}

function confirmDelete(recipe) {
  $q.dialog({
    title: t('nutrition.recipeLibrary.deleteTitle'),
    message: t('nutrition.recipeLibrary.deleteMessage', {title: recipe.title}),
    cancel: {
      flat: true,
      label: t('global.label.cancel')
    },
    ok: {
      color: 'negative',
      label: t('global.label.delete'),
      unelevated: true
    },
    persistent: true
  }).onOk(() => {
    store.removeRecipe(recipe.id)
  })
}

function formatNumber(value) {
  const parsed = Number(value)

  return new Intl.NumberFormat(locale.value === 'de' ? 'de-DE' : 'en-US', {
    maximumFractionDigits: 1
  }).format(Number.isFinite(parsed) ? Math.max(0, parsed) : 0)
}
</script>

<style scoped lang="scss">
.recipe-library {
  width: 600px;
  max-width: 95vw;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
}

.recipe-library__body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
}

.recipe-library__hint {
  opacity: 0.55;
}

.recipe-library__list {
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.02);

  .body--dark & {
    background: rgba(255, 255, 255, 0.03);
  }
}

.recipe-library__empty {
  padding: 12px 0;
  opacity: 0.55;
}
</style>
