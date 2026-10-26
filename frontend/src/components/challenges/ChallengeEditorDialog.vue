<template>
  <q-dialog v-model="open" transition-show="scale" transition-hide="scale">
    <q-card style="width: 100%; max-width: 540px">
      <!-- SECTION: Header -->
      <q-card-section class="row items-center q-pb-sm">
        <div class="text-h6">
          {{ isEdit
            ? $t('ChallengesPage.editor.editTitle')
            : $t('ChallengesPage.editor.createTitle') }}
        </div>

        <q-space/>

        <q-btn flat round dense icon="close" @click="open = false"/>
      </q-card-section>

      <q-separator/>

      <q-form ref="formRef" @submit.prevent="save">
        <q-card-section class="q-gutter-sm">
          <q-input
            v-model="form.title"
            outlined
            dense
            autofocus
            maxlength="80"
            :label="$t('ChallengesPage.editor.name')"
            :placeholder="$t('ChallengesPage.editor.namePlaceholder')"
            :rules="[required]"
          />

          <q-input
            v-model="form.description"
            outlined
            dense
            autogrow
            type="textarea"
            maxlength="500"
            :label="$t('ChallengesPage.editor.description')"
          />

          <q-input
            v-model="form.unit"
            outlined
            dense
            maxlength="12"
            :label="$t('ChallengesPage.editor.unit')"
            :hint="$t('ChallengesPage.editor.unitHint')"
          />

          <div class="text-subtitle2 q-mt-md">
            {{ $t('ChallengesPage.editor.players') }}
          </div>

          <div class="row q-col-gutter-sm">
            <div class="col-12 col-sm-6">
              <q-input
                v-model="form.playerOne"
                outlined
                dense
                maxlength="40"
                color="positive"
                :label="$t('ChallengesPage.editor.playerOne')"
                :rules="[required]"
              />
            </div>

            <div class="col-12 col-sm-6">
              <q-input
                v-model="form.playerTwo"
                outlined
                dense
                maxlength="40"
                color="negative"
                :label="$t('ChallengesPage.editor.playerTwo')"
                :rules="[required]"
              />
            </div>
          </div>
        </q-card-section>

        <q-separator/>

        <q-card-actions align="right">
          <q-btn flat :label="$t('global.label.cancel')" @click="open = false"/>
          <q-btn
            type="submit"
            color="primary"
            :label="$t('global.label.save')"
          />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, nextTick, reactive, ref, watch} from 'vue'
import {useI18n} from 'vue-i18n'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  challenge: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['update:modelValue', 'save'])

// region VARIABLES

const {t} = useI18n()

const formRef = ref(null)

const form = reactive({
  title: '',
  description: '',
  unit: '',
  playerOne: '',
  playerTwo: ''
})

const open = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value)
})

const isEdit = computed(() => Boolean(props.challenge?.id))

const required = value => {
  return Boolean(String(value ?? '').trim()) ||
    t('ChallengesPage.editor.required')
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

watch(
  () => props.challenge,
  () => {
    if (props.modelValue) {
      resetForm()
    }
  }
)

// endregion

// region FUNCTIONS

/**
 * Füllt das Formular aus der aktuellen Challenge (oder leer für eine neue).
 */
function resetForm() {
  form.title = props.challenge?.title ?? ''
  form.description = props.challenge?.description ?? ''
  form.unit = props.challenge?.unit ?? ''
  form.playerOne = props.challenge?.participants?.[0]?.name ?? ''
  form.playerTwo = props.challenge?.participants?.[1]?.name ?? ''

  nextTick(() => {
    formRef.value?.resetValidation()
  })
}

/**
 * Validiert und speichert das Formular.
 */
async function save() {
  const valid = await formRef.value?.validate()

  if (!valid) {
    return
  }

  emit('save', {
    title: form.title.trim(),
    description: form.description.trim(),
    unit: form.unit.trim(),
    playerOne: form.playerOne.trim(),
    playerTwo: form.playerTwo.trim()
  })

  open.value = false
}

// endregion
</script>
