<template>
  <q-page class="challenges-page">
    <WrapperCard>
      <WrapperHeader :title="$t('ChallengesPage.title')" />

      <!-- SECTION: Intro & Create -->
      <div class="row items-center q-pa-md q-col-gutter-sm">
        <div class="col-12 col-sm">
          <div class="text-subtitle1">
            {{ $t('ChallengesPage.subtitle') }}
          </div>

          <div class="text-caption text-grey-7 q-mt-xs">
            {{ $t('ChallengesPage.intro') }}
          </div>
        </div>

        <div class="col-12 col-sm-auto">
          <q-btn
            class="full-width"
            color="primary"
            icon="add"
            :label="$t('ChallengesPage.newChallenge')"
            @click="openCreate"
          />
        </div>
      </div>

      <q-separator/>

      <!-- SECTION: Empty state -->
      <div v-if="challenges.length === 0" class="q-pa-xl text-center">
        <q-icon name="mdi-flag-checkered" size="56px" class="text-grey-5"/>

        <div class="text-h6 q-mt-md">
          {{ $t('ChallengesPage.empty.title') }}
        </div>

        <div class="text-body2 text-grey-7 q-mt-xs">
          {{ $t('ChallengesPage.empty.text') }}
        </div>

        <q-btn
          class="q-mt-md"
          outline
          color="primary"
          icon="add"
          :label="$t('ChallengesPage.newChallenge')"
          @click="openCreate"
        />
      </div>

      <!-- SECTION: Challenge list -->
      <div v-else class="q-pa-md q-gutter-y-md">
        <ChallengeCard
          v-for="challenge in sortedChallenges"
          :key="challenge.id"
          :challenge="challenge"
          @edit="openEdit"
          @delete="confirmDelete"
          @add-entry="openEntry"
          @remove-entry="removeEntry"
          @toggle-status="toggleStatus"
        />
      </div>
    </WrapperCard>

    <!-- DIALOG: Create / Edit challenge -->
    <ChallengeEditorDialog
      v-model="editorOpen"
      :challenge="editingChallenge"
      @save="saveChallenge"
    />

    <!-- DIALOG: Add value -->
    <ChallengeEntryDialog
      v-model="entryOpen"
      :challenge="entryChallenge"
      :participant="entryParticipant"
      @save="saveEntry"
    />

    <!-- DIALOG: Confirm delete -->
    <q-dialog v-model="deleteOpen">
      <q-card style="width: 100%; max-width: 420px">
        <q-card-section class="text-h6">
          {{ $t('ChallengesPage.confirmDelete.title') }}
        </q-card-section>

        <q-card-section class="q-pt-none">
          {{ $t('ChallengesPage.confirmDelete.text', {
            title: challengeToDelete?.title ?? ''
          }) }}
        </q-card-section>

        <q-card-actions align="right">
          <q-btn flat :label="$t('global.label.cancel')" v-close-popup/>

          <q-btn
            flat
            color="negative"
            :label="$t('ChallengesPage.confirmDelete.delete')"
            @click="deleteConfirmed"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import {computed, onMounted, ref} from 'vue'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import ChallengeCard from '@/components/challenges/ChallengeCard.vue'
import ChallengeEditorDialog from '@/components/challenges/ChallengeEditorDialog.vue'
import ChallengeEntryDialog from '@/components/challenges/ChallengeEntryDialog.vue'

import {useChallengePageStore} from '@/stores/challenges/storeChallengePage'
import {CHALLENGE_STATUS_ACTIVE} from '@/data/challenges/challengeData'

// region VARIABLES

const challengeStore = useChallengePageStore()

const editorOpen = ref(false)
const editingChallenge = ref(null)

const entryOpen = ref(false)
const entryChallenge = ref(null)
const entryParticipant = ref(null)

const deleteOpen = ref(false)
const challengeToDelete = ref(null)

const challenges = computed(() => challengeStore.challenges)

const sortedChallenges = computed(() => {
  return [...challenges.value].sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === CHALLENGE_STATUS_ACTIVE ? -1 : 1
    }

    return b.updatedAt - a.updatedAt
  })
})

// endregion

// region LIFECYCLE HOOKS

onMounted(() => {
  void challengeStore.loadStore()
})

// endregion

// region FUNCTIONS

function openCreate() {
  editingChallenge.value = null
  editorOpen.value = true
}

function openEdit(challenge) {
  editingChallenge.value = challenge
  editorOpen.value = true
}

function saveChallenge(payload) {
  if (editingChallenge.value) {
    challengeStore.updateChallenge(editingChallenge.value.id, payload)
  } else {
    challengeStore.createChallenge(payload)
  }

  editingChallenge.value = null
}

function openEntry(challenge, participant) {
  entryChallenge.value = challenge
  entryParticipant.value = participant
  entryOpen.value = true
}

function saveEntry({amount, note}) {
  if (!entryChallenge.value || !entryParticipant.value) {
    return
  }

  challengeStore.addEntry(
    entryChallenge.value.id,
    entryParticipant.value.id,
    amount,
    note
  )

  entryChallenge.value = null
  entryParticipant.value = null
}

function removeEntry(challenge, entry) {
  challengeStore.removeEntry(challenge.id, entry.id)
}

function toggleStatus(challenge) {
  challengeStore.toggleStatus(challenge.id)
}

function confirmDelete(challenge) {
  challengeToDelete.value = challenge
  deleteOpen.value = true
}

function deleteConfirmed() {
  if (!challengeToDelete.value) {
    return
  }

  challengeStore.removeChallenge(challengeToDelete.value.id)
  challengeToDelete.value = null
  deleteOpen.value = false
}

// endregion
</script>

<style scoped lang="scss">
.challenges-page {
  padding-bottom: 16px;
}
</style>
