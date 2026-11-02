<template>
  <q-dialog v-model="open" transition-show="scale" transition-hide="scale">
    <q-card style="width: 100%; max-width: 420px">
      <!-- SECTION: Header -->
      <q-card-section class="row items-center q-pb-sm">
        <div class="text-h6">
          {{ $t('ChallengesPage.friends.addFriendTitle') }}
        </div>

        <q-space/>

        <q-btn class="toolbar-btn" flat round dense icon="close" @click="open = false"/>
      </q-card-section>

      <q-separator/>

      <q-form ref="formRef" @submit.prevent="submit">
        <q-card-section class="q-gutter-sm">
          <q-input
            v-model="code"
            outlined
            dense
            autofocus
            maxlength="20"
            autocomplete="off"
            spellcheck="false"
            :label="$t('ChallengesPage.friends.addFriendCode')"
            :hint="$t('ChallengesPage.friends.addFriendHint')"
            :rules="[required]"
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
          <q-btn class="toolbar-btn" flat :label="$t('global.label.cancel')" v-close-popup/>

          <q-btn class="toolbar-btn"
            type="submit"
            color="primary"
            icon="person_add"
            :loading="busy"
            :label="$t('ChallengesPage.friends.sendRequest')"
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

import {useFriendsStore} from '@/stores/challenges/storeFriends'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue'])

// region VARIABLES

const {t} = useI18n()
const store = useFriendsStore()

const formRef = ref(null)
const code = ref('')
const busy = ref(false)
const errorMessage = ref('')

const open = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value)
})

const required = value => {
  return Boolean(String(value ?? '').trim()) ||
    t('ChallengesPage.friends.required')
}

const statusMessages = {
  not_found: 'codeNotFound',
  self: 'ownCode',
  already_friends: 'alreadyFriends',
  already_requested: 'alreadyRequested',
  incoming_exists: 'incomingExists',
  declined_by_them: 'declinedByThem'
}

const keepingDialogOpen = new Set(['not_found', 'self'])

// endregion VARIABLES

// region LIFECYCLE HOOKS

watch(
  () => props.modelValue,
  isOpen => {
    if (!isOpen) {
      return
    }

    code.value = ''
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
 * Sendet die Anfrage und übersetzt das Ergebnis in eine Meldung.
 */
async function submit() {
  const valid = await formRef.value?.validate()

  if (!valid) {
    return
  }

  busy.value = true
  errorMessage.value = ''

  try {
    const result = await store.addFriend(code.value.trim())
    const status = result?.status ?? ''

    if (status === 'pending') {
      Notify.create({
        type: 'positive',
        message: t('ChallengesPage.friends.requestSent')
      })

      open.value = false
      return
    }

    const messageKey = statusMessages[status]

    if (!messageKey) {
      errorMessage.value = t('ChallengesPage.friends.unknownError')
      return
    }

    Notify.create({
      type: 'warning',
      message: t(`ChallengesPage.friends.${messageKey}`)
    })

    if (!keepingDialogOpen.has(status)) {
      open.value = false
    }
  } catch (error) {
    errorMessage.value = error?.message ??
      t('ChallengesPage.friends.unknownError')
  } finally {
    busy.value = false
  }
}

// endregion FUNCTIONS
</script>
