<template>
  <q-dialog v-model="open" transition-show="scale" transition-hide="scale">
    <q-card style="width: 100%; max-width: 420px">
      <!-- SECTION: Header -->
      <q-card-section class="row items-center q-pb-sm">
        <div class="text-h6">{{ $t('ChallengesPage.entry.title') }}</div>

        <q-space/>

        <q-btn class="toolbar-btn" flat round dense icon="close" @click="open = false"/>
      </q-card-section>

      <q-separator/>

      <q-form ref="formRef" @submit.prevent="save">
        <q-card-section class="q-gutter-sm">
          <div class="text-body2 text-grey-8">
            {{ $t('ChallengesPage.entry.for', {
              name: participant?.name ?? '',
              title: challenge?.title ?? ''
            }) }}
          </div>

          <ChallengeDurationInput
            v-if="metric === 'duration'"
            v-model="amount"
            :label="$t('ChallengesPage.entry.duration')"
          />

          <q-input
            v-else
            v-model="amount"
            type="number"
            inputmode="decimal"
            step="any"
            outlined
            dense
            autofocus
            :label="$t('ChallengesPage.entry.amount')"
            :suffix="challenge?.unit"
            :rules="[positiveNumber]"
          />

          <q-input
            v-model="note"
            outlined
            dense
            maxlength="120"
            :label="$t('ChallengesPage.entry.note')"
          />

          <q-banner
            v-if="errorMessage"
            dense
            rounded
            class="bg-negative text-white"
          >
            {{ errorMessage }}
          </q-banner>
        </q-card-section>

        <q-separator/>

        <q-card-actions align="right">
          <q-btn
            class="toolbar-btn"
            flat
            :disable="busy"
            :label="$t('global.label.cancel')"
            @click="open = false"
          />
          <q-btn
            class="toolbar-btn"
            type="submit"
            color="primary"
            :loading="busy"
            :label="$t('ChallengesPage.entry.save')"
          />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, nextTick, ref, watch} from 'vue'
import {useI18n} from 'vue-i18n'

import ChallengeDurationInput from '@/components/challenges/ChallengeDurationInput.vue'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  challenge: {
    type: Object,
    default: null
  },
  participant: {
    type: Object,
    default: null
  },
  metric: {
    type: String,
    default: 'quantity'
  },
  saveHandler: {
    type: Function,
    default: null
  }
})

const emit = defineEmits(['update:modelValue'])

// region VARIABLES

const {t} = useI18n()

const formRef = ref(null)
const amount = ref(null)
const note = ref('')
const busy = ref(false)
const errorMessage = ref('')

const open = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value)
})

const positiveNumber = value => {
  const numeric = Number(value)

  return (Number.isFinite(numeric) && numeric > 0) ||
    t('ChallengesPage.entry.invalid')
}

// endregion

// region LIFECYCLE HOOKS

watch(
  () => props.modelValue,
  isOpen => {
    if (isOpen) {
      resetForm()
    }
  }
)

// endregion

// region FUNCTIONS

/**
 * Leert das Formular für den nächsten Eintrag.
 */
function resetForm() {
  amount.value = null
  note.value = ''
  busy.value = false
  errorMessage.value = ''

  nextTick(() => {
    formRef.value?.resetValidation()
  })
}

/**
 * Validiert und übergibt den neuen Wert an die Seite.
 * Der Dialog bleibt bei einem Fehler offen, damit die Eingabe nicht
 * verloren geht (z. B. wenn die Challenge inzwischen beendet wurde).
 */
async function save() {
  const valid = await formRef.value?.validate()

  if (!valid) {
    return
  }

  if (props.metric === 'duration' && Number(amount.value) <= 0) {
    errorMessage.value = t('ChallengesPage.entry.durationInvalid')
    return
  }

  busy.value = true
  errorMessage.value = ''

  try {
    if (props.saveHandler) {
      await props.saveHandler({
        amount: Number(amount.value),
        note: note.value.trim()
      })
    }

    open.value = false
  } catch (error) {
    errorMessage.value = error?.message ??
      t('ChallengesPage.friends.unknownError')
  } finally {
    busy.value = false
  }
}

// endregion
</script>
