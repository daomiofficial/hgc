<template>
  <div class="rating-file-batch">
    <BtnWrapper
      icon="mdi-star-outline"
      :label="$t('fileRating.batchButton')"
      class="rating-file-batch__btn"
      @click="openConfirm"
    />

    <ConfirmDialog
      :visible="confirmOpen"
      :title="$t('fileRating.batchConfirmTitle')"
      :close-label="$t('global.label.cancel')"
      :ok-label="missingCount ? $t('fileRating.batchConfirmOk') : $t('global.label.ok')"
      :disable-ok-event="missingCount === 0"
      @update:visible="confirmOpen = $event"
      @on-close-event="confirmOpen = false"
      @on-ok-event="startBatch"
    >
      <div class="rating-file-batch__confirm q-pa-md">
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
      </div>
    </ConfirmDialog>

    <DialogShell
      v-model="runningOpen"
      :title="$t('fileRating.batchProgressTitle')"
      persistent
      :width="380"
    >
      <div class="rating-file-batch__progress q-pa-md">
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
      </div>
    </DialogShell>
  </div>
</template>

<script setup>
import {computed, ref} from 'vue'
import {Notify} from 'quasar'
import {useI18n} from 'vue-i18n'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import ConfirmDialog from '@/components/dialog/ConfirmDialog.vue'
import DialogShell from '@/components/dialog/DialogShell.vue'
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

const confirmOpen = ref(false)
const runningOpen = ref(false)
const missing = ref([])
const differing = ref([])
const progress = ref({done: 0, total: 0, name: ''})

const missingCount = computed(() => missing.value.length)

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

  confirmOpen.value = true
}

async function startBatch() {
  confirmOpen.value = false

  const entries = missing.value

  if (!entries.length) {
    return
  }

  const differingCount = differing.value.length

  progress.value = {done: 0, total: entries.length, name: ''}
  runningOpen.value = true

  let stats

  try {
    stats = await runBatch(props.kind, entries, update => {
      progress.value = {
        done: update.done,
        total: update.total,
        name: update.name
      }
    })
  } catch (error) {
    console.error('[RatingBatch] Lauf fehlgeschlagen:', error)
    stats = {
      total: entries.length,
      done: entries.length,
      written: 0,
      skipped: 0,
      failed: entries.length
    }
  } finally {
    runningOpen.value = false
  }

  Notify.create({
    type: stats.failed > 0 ? 'warning' : 'positive',
    message: t('fileRating.batchResult', {
      written: stats.written,
      skipped: stats.skipped,
      failed: stats.failed
    }),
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

  &__confirm {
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
