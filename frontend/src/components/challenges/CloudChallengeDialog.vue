<template>
  <q-dialog v-model="open" transition-show="scale" transition-hide="scale">
    <q-card style="width: 100%; max-width: 540px">
      <!-- SECTION: Header -->
      <q-card-section class="row items-center q-pb-sm">
        <div class="text-h6">
          {{ $t('ChallengesPage.editor.createTitle') }}
        </div>

        <q-space/>

        <q-btn
          class="toolbar-btn"
          flat
          round
          dense
          icon="close"
          @click="open = false"
        />
      </q-card-section>

      <q-separator/>

      <q-form ref="formRef" @submit.prevent="submit">
        <q-card-section class="q-gutter-sm">
          <div v-if="friendsStore.loading" class="text-center q-pa-md">
            <q-spinner color="primary" size="24px"/>
          </div>

          <q-banner
            v-else-if="friendsStore.error"
            dense
            rounded
            class="bg-negative text-white"
          >
            {{ friendsStore.error }}
          </q-banner>

          <q-banner
            v-else-if="!hasFriends"
            dense
            rounded
            class="bg-warning text-black"
          >
            {{ $t('ChallengesPage.editor.noFriends') }}

            <template v-slot:action>
              <q-btn
                class="toolbar-btn"
                flat
                dense
                color="black"
                :label="$t('ChallengesPage.editor.goFriends')"
                @click="goToFriends"
              />
            </template>
          </q-banner>

          <q-select
            v-else
            v-model="form.friendId"
            :options="friendOptions"
            emit-value
            map-options
            outlined
            dense
            :label="$t('ChallengesPage.editor.friend')"
            :rules="[required]"
          >
            <template v-slot:no-option>
              <q-item>
                <q-item-section class="text-grey">
                  {{ $t('ChallengesPage.editor.noFriends') }}
                </q-item-section>
              </q-item>
            </template>
          </q-select>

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
            maxlength="20"
            :label="$t('ChallengesPage.editor.unit')"
            :hint="$t('ChallengesPage.editor.unitHint')"
          />

          <div class="text-caption text-grey-7">
            {{ $t('ChallengesPage.editor.unitLockedHint') }}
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
          <q-btn
            class="toolbar-btn"
            flat
            :label="$t('global.label.cancel')"
            v-close-popup
          />

          <q-btn
            class="toolbar-btn"
            type="submit"
            color="primary"
            icon="send"
            :loading="busy"
            :disable="!hasFriends"
            :label="$t('ChallengesPage.editor.send')"
          />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, nextTick, reactive, ref, watch} from 'vue'
import {Notify} from 'quasar'
import {useI18n} from 'vue-i18n'

import {useCloudChallengesStore} from '@/stores/challenges/storeCloudChallenges'
import {useFriendsStore} from '@/stores/challenges/storeFriends'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  friend: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['update:modelValue', 'saved', 'go-friends'])

// region VARIABLES

const {t} = useI18n()

const cloudStore = useCloudChallengesStore()
const friendsStore = useFriendsStore()

const formRef = ref(null)
const busy = ref(false)
const errorMessage = ref('')

const form = reactive({
  friendId: '',
  title: '',
  description: '',
  unit: ''
})

const open = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value)
})

const friendOptions = computed(() => {
  return friendsStore.friends.map(friend => ({
    label: friend.displayName,
    value: friend.userId
  }))
})

const hasFriends = computed(() => friendOptions.value.length > 0)

const required = value => {
  return Boolean(String(value ?? '').trim()) ||
    t('ChallengesPage.editor.required')
}

// endregion VARIABLES

// region LIFECYCLE HOOKS

watch(
  () => props.modelValue,
  async isOpen => {
    if (!isOpen) {
      return
    }

    await friendsStore.loadStore()

    form.friendId = props.friend?.userId ?? ''
    form.title = ''
    form.description = ''
    form.unit = ''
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
 * Sendet die Herausforderung an den ausgewählten Freund.
 */
async function submit() {
  const valid = await formRef.value?.validate()

  if (!valid || !form.friendId) {
    return
  }

  busy.value = true
  errorMessage.value = ''

  try {
    await cloudStore.create({
      friendId: form.friendId,
      title: form.title.trim(),
      description: form.description.trim(),
      unit: form.unit.trim()
    })

    Notify.create({
      type: 'positive',
      message: t('ChallengesPage.editor.sent')
    })

    emit('saved')
    open.value = false
  } catch (error) {
    errorMessage.value = error?.message ??
      t('ChallengesPage.friends.unknownError')
  } finally {
    busy.value = false
  }
}

/**
 * Wechselt zum Freunde-Tab, wenn noch keine Freunde existieren.
 */
function goToFriends() {
  emit('go-friends')
  open.value = false
}

// endregion FUNCTIONS
</script>
