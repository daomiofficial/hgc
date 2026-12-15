<template>
  <q-dialog
    :model-value="modelValue"
    @update:model-value="value => emit('update:modelValue', value)"
  >
    <q-card class="file-link-dialog">
      <q-card-section class="file-link-dialog__header">
        <div class="file-link-dialog__title">
          {{ link?.title || $t('fileLinkDialog.fallbackTitle') }}
        </div>

        <div class="row items-center q-gutter-xs">
          <q-btn
            class="toolbar-btn"
            flat
            dense
            round
            :icon="editMode ? 'mdi-eye-outline' : 'mdi-pencil-outline'"
            :aria-label="editMode ? $t('fileLinkDialog.view') : $t('fileLinkDialog.edit')"
            @click="editMode = !editMode"
          >
            <q-tooltip>{{ editMode ? $t('fileLinkDialog.view') : $t('fileLinkDialog.edit') }}</q-tooltip>
          </q-btn>

          <q-btn
            class="toolbar-btn"
            flat
            dense
            round
            icon="close"
            :aria-label="$t('global.label.close')"
            @click="emit('update:modelValue', false)"
          />
        </div>
      </q-card-section>

      <q-separator />

      <template v-if="resolved">
        <q-tabs
          v-model="activeKey"
          dense
          align="left"
          narrow-indicator
          mobile-arrows
          no-caps
          class="file-link-dialog__tabs"
        >
          <q-tab
            v-for="asset in resolved.assets"
            :key="assetKey(asset.ref)"
            :name="assetKey(asset.ref)"
            :icon="assetIcon(asset.ref)"
            :label="asset.title || asset.ref.title || asset.ref.id"
          />
        </q-tabs>

        <q-separator />

        <q-card-section class="file-link-dialog__body">
          <template v-if="!editMode">
            <div v-if="!currentAsset" class="file-link-dialog__empty">
              {{ $t('fileLinkDialog.noAsset') }}
            </div>

            <div v-else-if="!currentAsset.available" class="file-link-dialog__empty">
              {{ $t('fileLinkDialog.assetUnavailable') }}
            </div>

            <div v-else class="file-link-dialog__asset">
              <div class="file-link-dialog__asset-head">
                <q-icon :name="assetIcon(currentAsset.ref)" size="18px" />
                <span class="file-link-dialog__asset-title">
                  {{ currentAsset.title }}
                </span>
                <q-badge
                  outline
                  color="grey-6"
                  :label="currentAsset.ref.store"
                />
              </div>

              <VideoPlayer
                v-if="currentAsset.ref.store === 'video' && currentAsset.asset"
                :video="currentAsset.asset"
                class="file-link-dialog__video"
              />

              <div class="file-link-dialog__actions">
                <q-btn
                  class="toolbar-btn"
                  color="primary"
                  no-caps
                  icon="mdi-open-in-new"
                  :label="$t('fileLinkDialog.open')"
                  @click="emit('open-asset', currentAsset)"
                />
              </div>
            </div>
          </template>

          <template v-else>
            <q-input
              v-model="editTitle"
              outlined
              dense
              :label="$t('global.label.title')"
              class="file-link-dialog__title-input"
              @blur="commitTitle"
              @keyup.enter="commitTitle"
            />

            <q-list dense class="file-link-dialog__assets">
              <q-item
                v-for="asset in resolved.assets"
                :key="assetKey(asset.ref)"
                class="file-link-dialog__asset-row"
              >
                <q-item-section avatar>
                  <q-icon :name="assetIcon(asset.ref)" size="18px" />
                </q-item-section>

                <q-item-section>
                  <q-item-label>
                    {{ asset.title || asset.ref.title || asset.ref.id }}
                  </q-item-label>
                  <q-item-label caption>
                    {{ asset.ref.store }} · {{ asset.available ? $t('fileLinkDialog.available') : $t('fileLinkDialog.missing') }}
                  </q-item-label>
                </q-item-section>

                <q-item-section side>
                  <q-btn
                    class="toolbar-btn"
                    flat
                    dense
                    round
                    icon="mdi-link-variant-off"
                    :aria-label="$t('fileLinkDialog.removeAssetAria')"
                    @click="removeAsset(asset.ref)"
                  />
                </q-item-section>
              </q-item>
            </q-list>

            <div class="file-link-dialog__actions">
              <q-btn
                class="toolbar-btn"
                outline
                no-caps
                icon="mdi-plus"
                :label="$t('fileLinkDialog.addAsset')"
                @click="assetPickerOpen = true"
              />
            </div>

            <AssetPickerDialog
              v-model="assetPickerOpen"
              :title="$t('fileLinkDialog.addAssetTitle')"
              :types="['video', 'audio', 'source']"
              :exclude-refs="existingRefs"
              :confirm-label="$t('fileLinkDialog.confirmAdd')"
              @confirm="addAsset"
            />

            <div class="file-link-dialog__actions file-link-dialog__actions--end">
              <q-btn
                class="toolbar-btn"
                color="primary"
                no-caps
                :label="$t('fileLinkDialog.done')"
                @click="saveEdit"
              />
            </div>
          </template>
        </q-card-section>
      </template>

      <q-card-section v-else class="file-link-dialog__empty">
        {{ $t('fileLinkDialog.notFound') }}
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, ref, watch} from 'vue'
import {useStoreFileLinks} from '@/stores/files/storeFileLinks'
import {resolveFileLink} from '@/services/files/fileLinkService'
import {assetRefKey} from '@/utils/files/fileLinks'
import VideoPlayer from '@/components/VideoPlayer.vue'
import AssetPickerDialog from '@/components/files/AssetPickerDialog.vue'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  linkId: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['update:modelValue', 'open-asset'])

const fileLinks = useStoreFileLinks()
const editMode = ref(false)
const activeKey = ref('')
const editTitle = ref('')
const assetPickerOpen = ref(false)

const link = computed(() => fileLinks.getLink(props.linkId))
const resolved = computed(() => resolveFileLink(link.value))

const existingRefs = computed(
  () => resolved.value?.assets.map(asset => asset.ref) ?? []
)

function assetKey(ref) {
  return assetRefKey(ref)
}

function assetIcon(ref) {
  if (ref.store === 'audio') {
    return 'mdi-music-note'
  }

  if (ref.store === 'source') {
    return 'mdi-link-variant'
  }

  if (ref.store === 'docs') {
    return 'mdi-file-document-outline'
  }

  return 'mdi-play-circle-outline'
}

const currentAsset = computed(
  () => resolved.value?.assets.find(
    asset => assetKey(asset.ref) === activeKey.value
  ) ?? null
)

watch(
  () => props.modelValue,
  visible => {
    if (!visible) {
      return
    }

    editMode.value = false
    activeKey.value = resolved.value?.assets[0]
      ? assetKey(resolved.value.assets[0].ref)
      : ''
    editTitle.value = link.value?.title || ''
  },
  {immediate: true}
)

watch(
  () => resolved.value?.assets?.[0]?.ref,
  () => {
    if (!activeKey.value && resolved.value?.assets?.[0]) {
      activeKey.value = assetKey(resolved.value.assets[0].ref)
    }
  }
)

async function commitTitle() {
  const title = editTitle.value.trim()

  if (title && title !== link.value?.title) {
    await fileLinks.updateLink(props.linkId, {title})
  }
}

async function saveEdit() {
  await commitTitle()
  editMode.value = false
}

async function removeAsset(ref) {
  await fileLinks.removeAsset(props.linkId, ref)

  if (activeKey.value === assetKey(ref)) {
    activeKey.value = resolved.value?.assets?.[0]
      ? assetKey(resolved.value.assets[0].ref)
      : ''
  }
}

async function addAsset(result) {
  if (!result?.store || !result?.id) {
    return
  }

  await fileLinks.addAsset(props.linkId, {
    store: result.store,
    id: result.id,
    role: result.role || result.store,
    assetKey: result.assetKey,
    title: result.title,
    fingerprint: result.fingerprint
  })

  activeKey.value = result.assetKey || `${result.store}:${result.id}`
}
</script>

<style scoped lang="scss">
.file-link-dialog {
  display: flex;
  flex-direction: column;

  width: min(720px, 96vw);
  max-width: 96vw;
  max-height: min(84vh, 760px);
}

.file-link-dialog__header {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;

  padding: 10px 14px;
}

.file-link-dialog__title {
  overflow: hidden;

  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-link-dialog__tabs {
  flex-shrink: 0;

  max-width: 100%;
}

.file-link-dialog__body {
  flex: 1;

  min-height: 120px;
  padding: 12px 14px;

  overflow-y: auto;
}

.file-link-dialog__empty {
  padding: 12px 0;

  font-size: 12px;

  opacity: 0.65;
}

.file-link-dialog__asset {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.file-link-dialog__asset-head {
  display: flex;
  align-items: center;
  gap: 8px;

  min-width: 0;

  font-weight: 600;
}

.file-link-dialog__asset-title {
  overflow: hidden;

  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-link-dialog__video {
  width: 100%;
  max-height: 360px;

  border-radius: 10px;

  background: #000;
}

.file-link-dialog__actions {
  display: flex;
  justify-content: flex-start;

  margin-top: 10px;
}

.file-link-dialog__actions--end {
  justify-content: flex-end;
}

.file-link-dialog__title-input {
  margin-bottom: 10px;
}

.file-link-dialog__assets {
  padding: 2px;

  border: 1px solid rgba(0, 0, 0, 0.10);
  border-radius: 10px;
}

.file-link-dialog__asset-row {
  min-height: 38px;

  border-radius: 7px;
}

body.body--dark .file-link-dialog__assets {
  border-color: rgba(255, 255, 255, 0.12);
}
</style>
