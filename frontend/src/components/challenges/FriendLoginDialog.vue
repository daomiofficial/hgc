<template>
  <q-dialog v-model="open" transition-show="scale" transition-hide="scale">
    <q-card style="width: 100%; max-width: 420px">
      <!-- SECTION: Header -->
      <q-card-section class="row items-center q-pb-sm">
        <div class="text-h6">
          {{ $t('ChallengesPage.friends.loginTitle') }}
        </div>

        <q-space/>

        <q-btn class="toolbar-btn" flat round dense icon="close" @click="open = false"/>
      </q-card-section>

      <q-separator/>

      <q-form ref="formRef" @submit.prevent="submit">
        <q-card-section class="q-gutter-sm">
          <div class="text-body2 text-grey-8">
            {{ $t('ChallengesPage.friends.loginText') }}
          </div>

          <q-input
            v-model="email"
            type="email"
            outlined
            dense
            autofocus
            autocomplete="email"
            :label="$t('ChallengesPage.friends.email')"
            :rules="[required]"
          />

          <q-input
            v-model="password"
            type="password"
            outlined
            dense
            autocomplete="current-password"
            :label="$t('ChallengesPage.friends.password')"
            :rules="[required]"
          />

          <div class="text-caption text-grey-7">
            {{ $t('ChallengesPage.friends.loginHint') }}
          </div>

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
          <q-btn class="toolbar-btn" flat :label="$t('global.label.cancel')" v-close-popup/>

          <q-btn class="toolbar-btn"
            type="submit"
            color="primary"
            :loading="busy"
            :label="$t('ChallengesPage.friends.loginButton')"
          />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, nextTick, ref, watch} from 'vue'
import {Notify} from 'quasar'
import {useI18n} from 'vue-i18n'

import {signInOrSignUp} from '@/services/sync/syncService'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue', 'logged-in'])

// region VARIABLES

const {t} = useI18n()

const formRef = ref(null)
const email = ref('')
const password = ref('')
const busy = ref(false)
const errorMessage = ref('')

const open = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value)
})

const required = value => {
  return Boolean(String(value ?? '').trim()) ||
    t('ChallengesPage.editor.required')
}

// endregion VARIABLES

// region LIFECYCLE HOOKS

watch(
  () => props.modelValue,
  isOpen => {
    if (!isOpen) {
      return
    }

    email.value = ''
    password.value = ''
    busy.value = false
    errorMessage.value = ''

    nextTick(() => {
      formRef.value?.resetValidation()
    })
  }
)

// endregion LIFECYCLE HOOKS

// region FUNCTIONS

/**
 * Meldet an oder legt beim ersten Mal das Konto an.
 */
async function submit() {
  const valid = await formRef.value?.validate()

  if (!valid) {
    return
  }

  busy.value = true
  errorMessage.value = ''

  try {
    await signInOrSignUp(email.value.trim().toLowerCase(), password.value)

    Notify.create({
      type: 'positive',
      message: t('ChallengesPage.friends.loginSuccess')
    })

    emit('logged-in')
    open.value = false
  } catch (error) {
    errorMessage.value = error?.message ?? t('ChallengesPage.friends.unknownError')
  } finally {
    busy.value = false
  }
}

// endregion FUNCTIONS
</script>
