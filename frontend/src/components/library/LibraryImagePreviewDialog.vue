<template>
  <DialogShell
    :model-value="previewState.open"
    :width="960"
    @update:model-value="value => !value && closeLibraryImagePreview()"
  >
    <template #header>
      <div class="row items-center no-wrap full-width q-gutter-sm">
        <div class="col text-subtitle1 text-weight-bold ellipsis">
          {{ previewState.alt || $t('libraryImagePreview.title') }}
        </div>

        <BtnWrapper
          icon="close"
          :size="32"
          icon-size="18px"
          :aria-label="$t('libraryImagePreview.close')"
          @click="closeLibraryImagePreview"
        >
          <q-tooltip>{{ $t('libraryImagePreview.close') }}</q-tooltip>
        </BtnWrapper>
      </div>
    </template>

    <div class="library-image-preview">
      <q-img
        v-if="displaySrc"
        :src="displaySrc"
        :alt="previewState.alt"
        fit="contain"
        no-spinner
        class="library-image-preview__image"
        :class="{
          'library-image-preview__image--loading': previewState.loading
        }"
      />

      <div
        v-if="previewState.loading"
        class="library-image-preview__state"
      >
        <q-spinner color="primary" size="34px" />
        <span>{{ $t('libraryImagePreview.loading') }}</span>
      </div>

      <div
        v-else-if="previewState.error && !previewState.thumbSrc"
        class="library-image-preview__state"
      >
        <q-icon name="mdi-image-off-outline" size="34px" />
        <span>{{ $t('libraryImagePreview.error') }}</span>
      </div>
    </div>
  </DialogShell>
</template>

<script setup>
import {computed} from 'vue'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import DialogShell from '@/components/dialog/DialogShell.vue'
import {
  closeLibraryImagePreview,
  useLibraryImagePreview
} from '@/composables/useLibraryImagePreview'

const {previewState} = useLibraryImagePreview()

const displaySrc = computed(
  () => previewState.fullSrc || previewState.thumbSrc || ''
)
</script>

<style scoped>
.library-image-preview {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;

  width: 100%;
  height: min(78vh, 720px);

  overflow: hidden;
  background: rgba(0, 0, 0, 0.82);
}

.library-image-preview__image {
  width: 100%;
  height: 100%;
}

.library-image-preview__image--loading {
  opacity: 0.45;
  filter: blur(2px);
}

.library-image-preview__state {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;

  color: #fff;
  font-size: 12px;
  text-align: center;
  pointer-events: none;
}
</style>
