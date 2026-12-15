<!--
  Share Dialog

  Zeigt eine Vorschau des Snapshots und erstellt daraus einen Link.
  Eingeloggte Nutzer erhalten einen dauerhaften Link; Gäste einen
  Gast-Link mit 30 Tagen Laufzeit (Hinweis im Dialog).

  Konzept: @/services/share/README - Share.md
-->
<template>
  <q-dialog
    v-model="visible"
    transition-show="scale"
    transition-hide="scale"
  >
    <q-card class="share-dialog">
      <q-card-section class="row items-center q-pb-sm">
        <q-icon
          :name="kindEntry?.icon ?? 'mdi-share-variant'"
          size="24px"
          color="primary"
          class="q-mr-sm"
        />

        <div class="col">
          <div class="text-h6">
            {{ share ? $t('share.dialog.createdTitle') : $t('share.dialog.title') }}
          </div>

          <div class="text-caption text-grey-7">
            {{ kindEntry?.label ?? $t('share.dialog.fallbackKind') }}
            <template v-if="prepared">
              · {{ sizeLabel }}
            </template>
          </div>
        </div>

        <q-btn
          flat
          round
          dense
          icon="close"
          :aria-label="$t('global.label.close')"
          @click="visible = false"
        />
      </q-card-section>

      <q-separator/>

      <!-- FEHLER: zu groß / ungültig -->
      <q-card-section v-if="prepareError">
        <q-banner
          rounded
          class="bg-negative text-white"
        >
          <template #avatar>
            <q-icon name="mdi-alert-outline" />
          </template>

          <div class="text-weight-medium">
            {{ prepareError.message }}
          </div>

          <div
            v-if="prepareError.code === 'share_payload_too_large'"
            class="text-caption q-mt-xs"
          >
            {{ tooLargeLabel }}
            {{ $t('share.dialog.tooLargeText') }}
          </div>
        </q-banner>
      </q-card-section>

      <!-- SCHRITT 1: VORSCHAU -->
      <template v-else-if="!share">
        <q-card-section class="q-pt-md">
          <div class="text-subtitle1 text-weight-medium">
            {{ prepared?.title }}
          </div>

          <div
            v-if="prepared?.description"
            class="text-caption text-grey-7 q-mt-xs"
          >
            {{ prepared.description }}
          </div>

          <div class="row q-gutter-xs q-mt-sm">
            <q-chip
              v-for="item in prepared?.entry.summary(prepared.payload) ?? []"
              :key="item"
              dense
              outline
              color="primary"
              class="share-dialog__chip"
            >
              {{ item }}
            </q-chip>
          </div>

          <div
            v-if="kind === 'skilltree'"
            class="text-caption text-grey-7 q-mt-sm"
          >
            {{ $t('share.dialog.skilltreeHint') }}
          </div>

          <div
            v-else-if="kind === 'workout'"
            class="text-caption text-grey-7 q-mt-sm"
          >
            {{ $t('share.dialog.workoutHint') }}
          </div>
        </q-card-section>

        <q-card-section
          v-if="previewItems.length"
          class="q-pt-none"
        >
          <div class="share-dialog__preview scroll">
            <div
              v-for="(item, index) in previewItems"
              :key="`${item.title}-${index}`"
              class="share-dialog__preview-row"
            >
              <span class="share-dialog__preview-icon">
                {{ item.icon }}
              </span>

              <span class="share-dialog__preview-title">
                {{ item.title }}
              </span>

              <span
                v-if="item.caption"
                class="share-dialog__preview-caption"
              >
                {{ item.caption }}
              </span>
            </div>
          </div>

          <div
            v-if="prepared.payload.nodes?.length > previewItems.length ||
              prepared.payload.playlist?.length > previewItems.length"
            class="text-caption text-grey-7 q-mt-xs"
          >
            {{ $t('share.dialog.more') }}
          </div>
        </q-card-section>

        <q-card-section
          v-if="!authenticated"
          class="q-pt-none"
        >
          <q-banner
            rounded
            class="share-dialog__guest-banner"
          >
            <template #avatar>
              <q-icon name="mdi-clock-outline" />
            </template>

            <div class="text-weight-medium">
              {{ $t('share.dialog.guestBannerExpiry') }}
            </div>

            <div class="text-caption">
              {{ $t('share.dialog.guestBannerText') }}
            </div>
          </q-banner>
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md">
          <q-btn
            flat
            no-caps
            :label="$t('global.label.cancel')"
            @click="visible = false"
          />

          <q-btn
            unelevated
            no-caps
            color="primary"
            icon="mdi-link-variant"
            :label="$t('share.dialog.create')"
            :loading="creating"
            @click="createLink"
          />
        </q-card-actions>
      </template>

      <!-- SCHRITT 2: ERGEBNIS -->
      <template v-else>
        <q-card-section class="q-pt-md">
          <q-banner
            v-if="share.guest"
            rounded
            class="share-dialog__guest-banner q-mb-md"
          >
            <template #avatar>
              <q-icon name="mdi-clock-outline" />
            </template>

            <div class="text-weight-medium">
              {{ $t('share.dialog.guestExpiresAt', {date: formatDate(share.expiresAt)}) }}
            </div>

            <div class="text-caption">
              {{ $t('share.dialog.guestSaveHint') }}
            </div>
          </q-banner>

          <div class="text-subtitle2 q-mb-xs">
            {{ share.title }}
          </div>

          <q-input
            :model-value="share.url"
            dense
            outlined
            readonly
            class="share-dialog__url"
            @focus="$event.target.select()"
          >
            <template #append>
              <q-btn
                flat
                dense
                round
                icon="mdi-content-copy"
                :aria-label="$t('share.dialog.copyLink')"
                @click="copyLink"
              />
            </template>
          </q-input>

          <div class="text-caption text-grey-7 q-mt-xs">
            {{ $t('share.dialog.copyNote') }}
          </div>
        </q-card-section>

        <q-card-actions class="q-pa-md q-pt-none q-gutter-sm">
          <q-btn
            unelevated
            no-caps
            color="primary"
            icon="mdi-content-copy"
            :label="$t('share.dialog.copy')"
            @click="copyLink"
          />

          <q-btn
            outline
            no-caps
            color="primary"
            icon="mdi-share-variant"
            :label="$t('share.dialog.share')"
            @click="nativeShare"
          />

          <q-btn
            flat
            no-caps
            icon="mdi-open-in-new"
            :label="$t('share.dialog.preview')"
            @click="openPreview"
          />

          <q-space/>

          <q-btn
            flat
            no-caps
            :label="$t('share.dialog.myLinks')"
            @click="goToLinks"
          />
        </q-card-actions>
      </template>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, ref, watch} from 'vue'
import {Notify} from 'quasar'
import {useRouter} from 'vue-router'
import {useI18n} from 'vue-i18n'

import {getShareKind} from '@/data/share/shareKinds'
import {
  copyToClipboard,
  hasSession,
  prepareShareContent,
  shareContent,
  shareLink
} from '@/services/share/shareService'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  kind: {
    type: String,
    default: ''
  },
  payload: {
    type: Object,
    default: null
  },
  title: {
    type: String,
    default: ''
  },
  description: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['update:modelValue'])

const router = useRouter()
const {t, locale: currentLocale} = useI18n()

const visible = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value)
})

const kindEntry = computed(() => getShareKind(props.kind))

const prepared = ref(null)
const prepareError = ref(null)
const authenticated = ref(true)
const creating = ref(false)
const share = ref(null)

const previewItems = computed(() => {
  if (!prepared.value) {
    return []
  }

  return prepared.value.entry.previewItems(prepared.value.payload).slice(0, 8)
})

const sizeLabel = computed(() => {
  const bytes = prepared.value?.bytes ?? 0

  return t('share.dialog.sizeLabel', {kb: Math.max(1, Math.ceil(bytes / 1024))})
})

const tooLargeLabel = computed(() => {
  const bytes = prepareError.value?.bytes

  if (!Number.isFinite(bytes)) {
    return t('share.dialog.tooLargeDefault')
  }

  return t('share.dialog.tooLargeCurrent', {kb: Math.ceil(bytes / 1024)})
})

/**
 * Beim Öffnen neu vorbereiten: Größe, Authentifizierung und Vorschau.
 * Die eigentliche Erstellung passiert erst auf Klick.
 */
watch(
  () => props.modelValue,
  async open => {
    if (!open) {
      return
    }

    share.value = null
    prepared.value = null
    prepareError.value = null

    authenticated.value = await hasSession()

    try {
      prepared.value = prepareShareContent({
        kind: props.kind,
        payload: props.payload,
        title: props.title,
        description: props.description
      })
    } catch (error) {
      prepareError.value = error
    }
  },
  {immediate: true}
)

async function createLink() {
  if (creating.value || !prepared.value) {
    return
  }

  creating.value = true

  try {
    share.value = await shareContent({
      kind: props.kind,
      payload: props.payload,
      title: props.title,
      description: props.description
    })
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: error?.message ?? t('share.errors.createFailed'),
      timeout: 5000
    })
  } finally {
    creating.value = false
  }
}

async function copyLink() {
  if (!share.value) {
    return
  }

  const copied = await copyToClipboard(share.value.url)

  Notify.create({
    type: copied ? 'positive' : 'negative',
    message: copied
      ? t('share.errors.copied')
      : t('share.errors.copyFailed'),
    timeout: 1800
  })
}

async function nativeShare() {
  if (!share.value) {
    return
  }

  const result = await shareLink({
    title: share.value.title,
    text: t('share.dialog.nativeText', {
      emoji: kindEntry.value?.emoji ?? '🔗',
      label: kindEntry.value?.label ?? t('share.dialog.linkFallback'),
      title: share.value.title
    }),
    url: share.value.url
  })

  if (result === 'copied') {
    Notify.create({
      type: 'positive',
      message: t('share.errors.copied'),
      timeout: 1800
    })
  }
}

function openPreview() {
  if (share.value?.url) {
    window.open(share.value.url, '_blank', 'noopener')
  }
}

function goToLinks() {
  visible.value = false
  router.push('/shares')
}

/**
 * @param {string|null} value ISO-Datum
 * @returns {string}
 */
function formatDate(value) {
  if (!value) {
    return '—'
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return '—'
  }

  return new Intl.DateTimeFormat(currentLocale.value === 'de' ? 'de-DE' : 'en-US', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(date)
}
</script>

<style scoped>
.share-dialog {
  width: 540px;
  max-width: 94vw;
  border-radius: 14px;
}

.share-dialog__chip {
  font-size: 11px;
}

.share-dialog__preview {
  max-height: 190px;
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 10px;
  padding: 4px 10px;
}

.share-dialog__preview-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.share-dialog__preview-row:last-child {
  border-bottom: none;
}

.share-dialog__preview-icon {
  width: 22px;
  text-align: center;
  flex: 0 0 auto;
}

.share-dialog__preview-title {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
}

.share-dialog__preview-caption {
  color: var(--q-grey-6, #9e9e9e);
  font-size: 11px;
  flex: 0 0 auto;
}

.share-dialog__guest-banner {
  background: rgba(255, 193, 7, 0.12);
  color: inherit;
  border: 1px solid rgba(255, 193, 7, 0.35);
}

.share-dialog__url :deep(input) {
  font-size: 12px;
}
</style>
