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

      <q-card-section class="q-gutter-sm">
        <!-- SECTION: Public identity (read-only) -->
        <div class="row items-center q-gutter-md">
          <q-avatar
            size="52px"
            :color="publicAvatar ? undefined : 'primary'"
            :text-color="publicAvatar ? undefined : 'white'"
          >
            <img
              v-if="publicAvatar"
              :src="publicAvatar"
              alt=""
              class="friend-profile__avatar-image"
            />

            <template v-else>{{ initials }}</template>
          </q-avatar>

          <div class="col">
            <div class="text-caption text-grey-7">
              {{ $t('ChallengesPage.friends.publicName') }}
            </div>

            <div class="text-subtitle1">
              {{ publicName || $t('ChallengesPage.friends.noName') }}
            </div>
          </div>

          <q-btn
            class="toolbar-btn"
            outline
            dense
            no-caps
            color="primary"
            icon="mdi-account-edit-outline"
            :label="$t('ChallengesPage.friends.editInProfile')"
            @click="openProfile"
          />
        </div>

        <div class="text-caption text-grey-7">
          {{ $t('ChallengesPage.friends.publicNameHint') }}
        </div>

        <!-- SECTION: Friend code -->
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
      </q-card-section>

      <q-separator/>

      <q-card-actions align="right">
        <q-btn
          class="toolbar-btn"
          flat
          :label="$t('global.label.cancel')"
          v-close-popup
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, watch} from 'vue'
import {Notify, useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'
import {useRouter} from 'vue-router'

import {useFriendsStore} from '@/stores/challenges/storeFriends'
import {useCharacterProfileStore} from '@/stores/profile/storeCharacterProfile'
import {isPlaceholderName} from '@/services/profile/publicProfile'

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
const router = useRouter()
const store = useFriendsStore()
const profileStore = useCharacterProfileStore()

const open = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value)
})

const publicName = computed(() => {
  const local = String(profileStore.profile?.name || '').trim()

  if (!isPlaceholderName(local)) {
    return local
  }

  return store.displayName || local
})
const publicAvatar = computed(
  () => String(profileStore.profile?.avatar || '').trim()
)
const initials = computed(() => initialsFor(publicName.value))

// endregion VARIABLES

// region LIFECYCLE HOOKS

watch(
  () => props.modelValue,
  isOpen => {
    if (isOpen) {
      void profileStore.loadStore()
    }
  }
)

// endregion LIFECYCLE HOOKS

// region FUNCTIONS

/**
 * Bis zu zwei Initialen als Avatar-Fallback.
 *
 * @param {string} name Anzeigename
 * @returns {string} Initialen
 */
function initialsFor(name) {
  const parts = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (parts.length === 0) {
    return '?'
  }

  return parts
    .slice(0, 2)
    .map(part => part[0].toUpperCase())
    .join('')
}

/**
 * Der einzige Editor für Name und Bild ist die Profilseite.
 */
function openProfile() {
  open.value = false
  void router.push('/profile')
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

<style scoped>
.friend-profile__avatar-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
