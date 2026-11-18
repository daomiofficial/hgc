<template>
  <q-dialog
    v-model="dialogOpen"
    :maximized="$q.screen.lt.sm"
  >
    <q-card class="custom-food-dialog">
      <q-card-section class="row items-center">
        <div>
          <div class="text-h6">
            {{ isEditing ? 'Eigenes Lebensmittel bearbeiten' : 'Neues eigenes Lebensmittel' }}
          </div>

          <div class="text-caption custom-food-dialog__hint">
            Nährwerte pro 100 g. Leere Felder bedeuten „keine Angabe“.
            <template v-if="isEditing">
              Änderungen gelten auch für bereits eingetragene Tage.
            </template>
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

      <q-card-section class="q-gutter-y-md custom-food-dialog__body">
        <div class="row q-col-gutter-sm">
          <div class="col-12 col-sm-7">
            <q-input
              v-model="nameDe"
              outlined
              dense
              hide-bottom-space
              label="Name"
              placeholder="z. B. Hanfsamen"
              maxlength="120"
            />
          </div>

          <div class="col-12 col-sm-5">
            <q-input
              v-model="nameEn"
              outlined
              dense
              hide-bottom-space
              label="Englischer Name (optional)"
              maxlength="120"
            />
          </div>
        </div>

        <div>
          <div class="text-subtitle2 q-mb-sm">
            Makronährstoffe pro 100 g
          </div>

          <div class="row q-col-gutter-sm">
            <div
              v-for="macro in macroFields"
              :key="macro.key"
              class="col-6 col-sm-3"
            >
              <q-input
                v-model.number="macroValues[macro.key]"
                type="number"
                min="0"
                step="0.1"
                outlined
                dense
                hide-bottom-space
                :suffix="macro.suffix"
                :label="macro.label"
                :color="macro.color"
              />
            </div>
          </div>
        </div>

        <q-expansion-item
          v-model="showMicronutrients"
          icon="mdi-flask-outline"
          label="Mikronährstoffe (optional)"
          caption="Leere Felder werden als fehlende Angabe gespeichert."
          header-class="custom-food-dialog__micro-header"
        >
          <div class="row q-col-gutter-sm q-pt-sm">
            <div
              v-for="nutrient in MICRONUTRIENT_DEFINITIONS"
              :key="nutrient.code"
              class="col-6 col-sm-4 col-md-3"
            >
              <q-input
                v-model.number="microValues[nutrient.code]"
                type="number"
                min="0"
                step="0.01"
                outlined
                dense
                hide-bottom-space
                :suffix="nutrientUnits[nutrient.code]"
                :label="nutrient.label"
              />
            </div>
          </div>
        </q-expansion-item>

        <q-input
          v-model="note"
          outlined
          dense
          hide-bottom-space
          label="Quelle / Notiz (optional)"
          placeholder="z. B. Herstellerangabe oder USDA"
          maxlength="240"
        />
      </q-card-section>

      <q-separator/>

      <q-card-actions class="custom-food-dialog__actions">
        <q-btn
          v-if="isEditing"
          flat
          no-caps
          :color="food?.archived ? 'primary' : 'negative'"
          :label="food?.archived ? 'Wiederherstellen' : 'Archivieren'"
          class="toolbar-btn"
          @click="toggleArchived"
        />

        <q-space/>

        <q-btn
          flat
          no-caps
          label="Abbrechen"
          class="toolbar-btn"
          v-close-popup
        />

        <q-btn
          unelevated
          no-caps
          color="primary"
          label="Speichern"
          :disable="!canSave"
          @click="save"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, onMounted, reactive, ref, watch} from 'vue'
import {useQuasar} from 'quasar'

import {
  MICRONUTRIENT_DEFINITIONS,
  NUTRIENT_SERIES
} from '@/stores/nutrition/nutritionDefinitions'
import {NUTRIENT_CODES, useStoreNutrition} from '@/stores/nutrition/storeNutrition'
import {nutritionCatalogService} from '@/services/nutrition/nutritionCatalogService'
import {normalizeCustomFoodName} from '@/services/nutrition/nutritionCustomFoods'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  food: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['update:modelValue', 'saved'])

const $q = useQuasar()
const store = useStoreNutrition()

const nameDe = ref('')
const nameEn = ref('')
const note = ref('')
const showMicronutrients = ref(false)
const macroValues = reactive({})
const microValues = reactive({})
const nutrientUnits = reactive({})

const macroFields = Object.freeze(
  NUTRIENT_SERIES.map(series => ({
    key: series.key,
    label: series.label,
    suffix: series.suffix,
    color: series.color,
    code: NUTRIENT_CODES[series.key]
  }))
)

const dialogOpen = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value)
})

const isEditing = computed(() => Boolean(props.food?.id))
const canSave = computed(() => normalizeCustomFoodName(nameDe.value).length > 0)

onMounted(loadUnits)

watch(
  () => [props.modelValue, props.food],
  ([open]) => {
    if (open) {
      initialize()
      loadUnits()
    }
  },
  {immediate: true}
)

async function loadUnits() {
  try {
    const definitions = await nutritionCatalogService.loadNutrients()

    for (const definition of definitions ?? []) {
      nutrientUnits[definition.code] = definition.unit ?? ''
    }
  } catch {
    // Einheiten sind nur Anzeige; Speichern funktioniert auch ohne.
  }
}

function initialize() {
  const food = props.food

  nameDe.value = food?.nameDe ?? ''
  nameEn.value = food?.nameEn ?? ''
  note.value = food?.note ?? ''
  showMicronutrients.value = Boolean(
    food && MICRONUTRIENT_DEFINITIONS.some(({code}) => (
      Number.isFinite(food.n?.[code])
    ))
  )

  for (const macro of macroFields) {
    macroValues[macro.key] = numericOrNull(food?.n?.[macro.code])
  }

  for (const {code} of MICRONUTRIENT_DEFINITIONS) {
    microValues[code] = numericOrNull(food?.n?.[code])
  }
}

function save() {
  const n = {}

  for (const macro of macroFields) {
    setNutrient(n, macro.code, macroValues[macro.key])
  }

  for (const {code} of MICRONUTRIENT_DEFINITIONS) {
    setNutrient(n, code, microValues[code])
  }

  const payload = {
    nameDe: nameDe.value,
    nameEn: nameEn.value,
    note: note.value,
    n,
    archived: props.food?.archived ?? false
  }
  const saved = isEditing.value
    ? store.updateCustomFood(props.food.id, payload)
    : store.addCustomFood(payload)

  if (!saved) {
    $q.notify({
      message: 'Eigenes Lebensmittel konnte nicht gespeichert werden.',
      color: 'negative',
      position: 'top'
    })

    return
  }

  $q.notify({
    message: isEditing.value
      ? 'Eigenes Lebensmittel aktualisiert'
      : 'Eigenes Lebensmittel angelegt',
    color: 'primary',
    icon: 'mdi-check',
    position: 'top'
  })

  emit('saved', saved)
  dialogOpen.value = false
}

function toggleArchived() {
  if (!props.food?.id) {
    return
  }

  if (!props.food.archived) {
    $q.dialog({
      title: 'Eigenes Lebensmittel archivieren?',
      message: 'Es verschwindet aus der Suche, bleibt aber für alte Tagebuch-Einträge erhalten.',
      cancel: true,
      persistent: true
    }).onOk(() => {
      emit('saved', store.setCustomFoodArchived(props.food.id, true))
      dialogOpen.value = false
    })

    return
  }

  emit('saved', store.setCustomFoodArchived(props.food.id, false))
  dialogOpen.value = false
}

function setNutrient(target, code, value) {
  const parsed = Number(value)

  if (value !== '' && value !== null && Number.isFinite(parsed) && parsed >= 0) {
    target[code] = parsed
  }
}

function numericOrNull(value) {
  return Number.isFinite(value) ? value : null
}
</script>

<style scoped lang="scss">
.custom-food-dialog {
  width: 760px;
  max-width: calc(100vw - 24px);
}

.custom-food-dialog__hint {
  opacity: 0.55;
}

.custom-food-dialog__body {
  max-height: min(72vh, 760px);
  overflow-y: auto;
}

.custom-food-dialog__micro-header {
  font-size: 0.9rem;
}

.custom-food-dialog__actions {
  flex-wrap: wrap;
  gap: 4px;
}
</style>
