<template>
  <q-dialog v-model="open" transition-show="scale" transition-hide="scale">
    <q-card style="width: 100%; max-width: 480px">
      <!-- SECTION: Header -->
      <q-card-section class="row items-center q-pb-sm">
        <div class="text-h6">
          {{ $t('ChallengesPage.friends.myProfile') }}
        </div>

        <q-space/>

        <q-btn class="toolbar-btn" flat round dense icon="close" @click="open = false"/>
      </q-card-section>

      <q-separator/>

      <q-form ref="formRef" @submit.prevent="save">
        <q-card-section class="q-gutter-sm">
          <q-input
            v-model="displayName"
            outlined
            dense
            maxlength="40"
            counter
            :label="$t('ChallengesPage.friends.displayName')"
            :hint="$t('ChallengesPage.friends.displayNameHint')"
            :rules="[required]"
          />

          <div class="q-mt-md">
            <div class="text-caption text-grey-7">
              {{ $t('ChallengesPage.friends.friendCode') }}
            </div>

            <div class="row items-center q-gutter-sm q-mt-xs">
              <q-input
                :model-value="store.friendCode"
                outlined
                dense
                readonly
                class="col"
                input-style="font-family: monospace; letter-spacing: 0.08em"
              >
                <template v-slot:append>
                  <q-btn class="toolbar-btn"
                    flat
                    round
                    dense
                    icon="content_copy"
                    :aria-label="$t('ChallengesPage.friends.copyCode')"
                    @click="copyCode"
                  >
                    <q-tooltip>{{ $t('ChallengesPage.friends.copyCode') }}</q-tooltip>
                  </q-btn>
                </template>
              </q-input>

              <q-btn class="toolbar-btn"
                outline
                dense
                color="primary"
                icon="refresh"
                :label="$t('ChallengesPage.friends.regenerateCode')"
                @click="confirmRegenerate"
              />
            </div>

            <div class="text-caption text-grey-7 q-mt-xs">
              {{ $t('ChallengesPage.friends.friendCodeHint') }}
            </div>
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
            :label="$t('ChallengesPage.friends.save')"
          />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, nextTick, ref, watch} from 'vue'
import {Notify, useQuasar} from 'quasar'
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
const $q = useQuasar()
const store = useFriendsStore()

const formRef = ref(null)
const displayName = ref('')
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

// endregion VARIABLES

// region LIFECYCLE HOOKS

watch(
  () => props.modelValue,
  isOpen => {
    if (!isOpen) {
      return
    }

    displayName.value = store.displayName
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
 * Speichert den Anzeigenamen.
 */
async function save() {
  const valid = await formRef.value?.validate()

  if (!valid) {
    return
  }

  busy.value = true
  errorMessage.value = ''

  try {
    await store.saveName(displayName.value.trim())

    Notify.create({
      type: 'positive',
      message: t('ChallengesPage.friends.profileSaved')
    })

    open.value = false
  } catch (error) {
    errorMessage.value = error?.message ??
      t('ChallengesPage.friends.unknownError')
  } finally {
    busy.value = false
  }
}

/**
 * Kopiert den Freundescode in die Zwischenablage.
 */
async function copyCode() {
  if (!store.friendCode) {
    return
  }

  try {
    await navigator.clipboard.writeText(store.friendCode)

    Notify.create({
      type: 'positive',
      message: t('ChallengesPage.friends.copied')
    })
  } catch (error) {
    console.error('Freundescode konnte nicht kopiert werden:', error)

    Notify.create({
      type: 'negative',
      message: t('ChallengesPage.friends.copyFailed')
    })
  }
}

/**
 * Fragt nach und erzeugt anschließend einen neuen Freundescode.
 */
function confirmRegenerate() {
  $q.dialog({
    title: t('ChallengesPage.friends.regenerateConfirmTitle'),
    message: t('ChallengesPage.friends.regenerateConfirmText'),
    cancel: true,
    persistent: true,
    ok: {
      label: t('ChallengesPage.friends.regenerateCode'),
      color: 'primary'
    }
  }).onOk(async () => {
    try {
      await store.createNewFriendCode()

      Notify.create({
        type: 'positive',
        message: t('ChallengesPage.friends.codeRegenerated')
      })
    } catch (error) {
      Notify.create({
        type: 'negative',
        message: error?.message ??
          t('ChallengesPage.friends.unknownError')
      })
    }
  })
}

// endregion FUNCTIONS
</script>
