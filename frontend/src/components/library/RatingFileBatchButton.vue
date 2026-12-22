<template>
  <div class="rating-file-batch">
    <BtnWrapper
      icon="mdi-star-outline"
      :label="$t('fileRating.batchButton')"
      class="rating-file-batch__btn"
      @click="openConfirm"
    />

    <ConfirmDialog
      :visible="dialogOpen"
      :is-persistent="phase === 'running'"
      :title="dialogTitle"
      :close-label="closeLabel"
      :ok-label="$t('fileRating.batchConfirmOk')"
      :disable-ok-event="phase !== 'confirm'"
      @update:visible="handleDialogVisible"
      @on-close-event="handlePrimaryClose"
      @on-ok-event="startBatch"
    >
      <div class="rating-file-batch__body q-pa-md">
        <template v-if="phase === 'confirm'">
          <div
            v-if="missingCount"
            class="text-body2"
          >
            {{ $t('fileRating.batchConfirmMissing', {count: missingCount}) }}
          </div>
          <div
            v-else
            class="text-body2 text-grey-6"
          >
            {{ $t('fileRating.batchNothingMissing') }}
          </div>

          <template v-if="differing.length">
            <div class="text-body2 q-mt-sm">
              {{ $t('fileRating.batchConfirmDiffering', {count: differing.length}) }}
            </div>

            <q-list
              dense
              class="rating-file-batch__conflicts q-mt-xs"
            >
              <q-item
                v-for="entry in differing"
                :key="entry.id"
              >
                <q-item-section>
                  <q-item-label lines="1">{{ entry.name }}</q-item-label>
                </q-item-section>
                <q-item-section side>
                  <span class="text-caption text-grey-6">
                    {{ $t('fileRating.batchConflictValues', {
                      hgc: entry.rating,
                      file: entry.fileRating
                    }) }}
                  </span>
                </q-item-section>
              </q-item>
            </q-list>
          </template>
        </template>

        <template v-else-if="phase === 'running'">
          <div class="text-body2">
            {{ $t('fileRating.batchProgress', {
              done: progress.done,
              total: progress.total
            }) }}
          </div>
          <div
            v-if="progress.name"
            class="text-caption text-grey-6 ellipsis"
          >
            {{ progress.name }}
          </div>
          <q-linear-progress
            :value="progress.total ? progress.done / progress.total : 0"
            size="8px"
            rounded
            color="primary"
            class="q-mt-sm"
          />
          <div
            v-if="cancelRequested"
            class="text-caption text-grey-6 q-mt-xs"
          >
            {{ $t('fileRating.batchCancelling') }}
          </div>
        </template>

        <template v-else>
          <div class="text-body2">
            {{ resultMessage }}
          </div>
          <div
            v-if="differing.length"
            class="text-caption text-grey-6 q-mt-xs"
          >
            {{ $t('fileRating.batchResultDiffering', {count: differing.length}) }}
          </div>
        </template>
      </div>
    </ConfirmDialog>
  </div>
</template>

<script setup>
import {computed, ref} from 'vue'
import {Notify} from 'quasar'
import {useI18n} from 'vue-i18n'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import ConfirmDialog from '@/components/dialog/ConfirmDialog.vue'
import {useBatchRatingFileWrite} from '@/composables/useBatchRatingFileWrite'

const props = defineProps({
  kind: {
    type: String,
    default: 'audio',
    validator: value => ['audio', 'video'].includes(value)
  }
})

const {t} = useI18n()

const {analyzeTargets, runBatch} = useBatchRatingFileWrite()

// Ein Dialog für alle Phasen: Bestätigung → Fortschritt → Ergebnis.
const phase = ref('confirm')
const dialogOpen = ref(false)
const cancelRequested = ref(false)
const missing = ref([])
const differing = ref([])
const progress = ref({done: 0, total: 0, name: ''})
const stats = ref(null)

const missingCount = computed(() => missing.value.length)

const dialogTitle = computed(() => {
  if (phase.value === 'running') {
    return t('fileRating.batchProgressTitle')
  }

  if (phase.value === 'done') {
    return t('fileRating.batchDoneTitle')
  }

  return t('fileRating.batchConfirmTitle')
})

const closeLabel = computed(() => {
  if (phase.value === 'running') {
    return t('fileRating.batchCancel')
  }

  if (phase.value === 'done') {
    return t('fileRating.batchClose')
  }

  return t('global.label.cancel')
})

const resultMessage = computed(() => {
  const current = stats.value || {
    written: 0,
    skipped: 0,
    failed: 0,
    cancelled: false
  }

  return current.cancelled
    ? t('fileRating.batchResultCancelled', current)
    : t('fileRating.batchResult', current)
})

function openConfirm() {
  const plan = analyzeTargets(props.kind)

  missing.value = plan.missing
  differing.value = plan.differing

  if (!plan.missing.length && !plan.differing.length) {
    Notify.create({
      type: 'info',
      message: t('fileRating.batchNothingToDo'),
      timeout: 4000
    })
    return
  }

  phase.value = 'confirm'
  cancelRequested.value = false
  dialogOpen.value = true
}

function handleDialogVisible(value) {
  if (value) {
    return
  }

  if (phase.value === 'running') {
    cancelRequested.value = true
    return
  }

  dialogOpen.value = false
}

function handlePrimaryClose() {
  if (phase.value === 'running') {
    cancelRequested.value = true
    return
  }

  dialogOpen.value = false
}

async function startBatch() {
  const entries = missing.value

  if (!entries.length || phase.value !== 'confirm') {
    return
  }

  const differingCount = differing.value.length

  phase.value = 'running'
  progress.value = {done: 0, total: entries.length, name: ''}
  cancelRequested.value = false
  stats.value = null

  let result

  try {
    result = await runBatch(props.kind, entries, update => {
      progress.value = {
        done: update.done,
        total: update.total,
        name: update.name
      }
    }, {
      isCancelled: () => cancelRequested.value
    })
  } catch (error) {
    console.error('[RatingBatch] Lauf fehlgeschlagen:', error)
    result = {
      total: entries.length,
      done: entries.length,
      written: 0,
      skipped: 0,
      failed: entries.length,
      cancelled: cancelRequested.value
    }
  }

  stats.value = result
  phase.value = 'done'
  dialogOpen.value = true

  Notify.create({
    type: result.failed > 0
      ? 'warning'
      : (result.cancelled ? 'info' : 'positive'),
    message: result.cancelled
      ? t('fileRating.batchResultCancelled', result)
      : t('fileRating.batchResult', result),
    caption: differingCount > 0
      ? t('fileRating.batchResultDiffering', {count: differingCount})
      : undefined,
    timeout: 6000
  })
}
</script>

<style scoped lang="scss">
.rating-file-batch {
  margin-top: 8px;

  &__btn {
    width: 100% !important;
  }

  &__body {
    max-height: 60vh;
    overflow-y: auto;
  }

  &__conflicts {
    max-height: 160px;
    overflow-y: auto;

    border: 1px solid rgba(128, 128, 128, 0.25);
    border-radius: 8px;
  }
}
</style>
