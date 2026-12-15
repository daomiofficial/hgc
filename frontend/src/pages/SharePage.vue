<!--
  Share-Seite

  Kanonische öffentliche Vorschau für `/share/:slug` (Alias `/s/:slug`).
  Liest den Snapshot über `getShareLink`, zeigt eine Kind-spezifische
  Vorschau und importiert auf Wunsch eine Kopie in den lokalen Store.

  Alte statische Workout-Links (`/share/<id>` → `/share/<id>.json`)
  bleiben als Legacy-Fallback funktionsfähig.

  Konzept: @/services/share/README - Share.md
-->
<template>
  <div class="share-page">
    <!-- LADEN -->
    <div
      v-if="loading"
      class="share-page__state"
    >
      <q-spinner-dots size="42px" color="primary" />

      <div class="text-caption text-grey-7 q-mt-sm">
        {{ $t('share.page.loading') }}
      </div>
    </div>

    <!-- FEHLER -->
    <q-card
      v-else-if="loadError"
      class="share-page__card"
    >
      <q-card-section class="share-page__state">
        <q-icon
          :name="errorIcon"
          size="48px"
          color="warning"
        />

        <div class="text-h6 q-mt-sm">
          {{ errorTitle }}
        </div>

        <div class="text-body2 text-grey-7 q-mt-xs">
          {{ loadError.message }}
        </div>

        <q-btn
          class="q-mt-md"
          outline
          no-caps
          color="primary"
          icon="mdi-home-outline"
          :label="$t('share.page.backHome')"
          to="/home"
        />
      </q-card-section>
    </q-card>

    <!-- VORSCHAU -->
    <q-card
      v-else-if="share"
      class="share-page__card"
    >
      <q-card-section class="share-page__hero">
        <div class="share-page__hero-icon">
          <q-icon
            :name="entry?.icon ?? 'mdi-share-variant'"
            size="30px"
          />
        </div>

        <div class="col">
          <div class="text-caption text-grey-7">
            {{ entry?.label ?? share.kind }}
            <template v-if="share.ownerName">
              {{ $t('share.page.sharedBy', {name: share.ownerName}) }}
            </template>
            <template v-else-if="share.guest">
              {{ $t('share.page.guestLink') }}
            </template>
          </div>

          <div class="text-h5 share-page__title">
            {{ share.title }}
          </div>

          <div
            v-if="share.description"
            class="text-body2 text-grey-7 q-mt-xs"
          >
            {{ share.description }}
          </div>

          <div class="row q-gutter-xs q-mt-sm">
            <q-chip
              v-for="item in summaryItems"
              :key="item"
              dense
              outline
              color="primary"
              class="share-page__chip"
            >
              {{ item }}
            </q-chip>
          </div>
        </div>
      </q-card-section>

      <q-separator/>

      <q-card-section v-if="previewItems.length">
        <div class="text-overline text-grey-7 q-mb-xs">
          {{ $t('share.page.content') }}
        </div>

        <div class="share-page__preview">
          <div
            v-for="(item, index) in previewItems"
            :key="`${item.title}-${index}`"
            class="share-page__preview-row"
          >
            <span class="share-page__preview-icon">
              {{ item.icon }}
            </span>

            <span class="share-page__preview-title">
              {{ item.title }}
            </span>

            <span
              v-if="item.caption"
              class="share-page__preview-caption"
            >
              {{ item.caption }}
            </span>
          </div>

          <div
            v-if="remainingCount > 0"
            class="text-caption text-grey-7 q-mt-xs"
          >
            {{ $t('share.page.more', {count: remainingCount}) }}
          </div>
        </div>
      </q-card-section>

      <q-separator/>

      <q-card-section>
        <q-banner
          v-if="share.guest && share.expiresAt"
          rounded
          class="share-page__guest-banner q-mb-md"
        >
          <template #avatar>
            <q-icon name="mdi-clock-outline" />
          </template>

          {{ $t('share.page.guestValidUntil', {date: formatDate(share.expiresAt)}) }}
        </q-banner>

        <q-banner
          v-if="share.legacy"
          rounded
          class="share-page__legacy-banner q-mb-md"
        >
          <template #avatar>
            <q-icon name="mdi-history" />
          </template>

          {{ $t('share.page.legacy') }}
        </q-banner>

        <!-- ERFOLG -->
        <div
          v-if="imported"
          class="share-page__success"
        >
          <div class="row items-center">
            <q-icon
              name="mdi-check-circle-outline"
              size="26px"
              color="positive"
              class="q-mr-sm"
            />

            <div class="col">
              <div class="text-weight-medium">
                {{ $t('share.page.importSuccess') }}
              </div>

              <div class="text-caption text-grey-7">
                {{ imported.message }}
              </div>
            </div>
          </div>

          <div class="row q-gutter-sm q-mt-md">
            <q-btn
              unelevated
              no-caps
              color="primary"
              icon="mdi-open-in-app"
              :label="$t('share.page.open')"
              @click="openImported"
            />

            <q-btn
              flat
              no-caps
              :label="$t('share.page.continueViewing')"
              @click="imported = null"
            />
          </div>
        </div>

        <!-- AKTIONEN -->
        <div
          v-else
          class="row items-center q-gutter-sm"
        >
          <q-btn
            unelevated
            no-caps
            color="primary"
            :icon="entry?.icon ?? 'mdi-download'"
            :label="entry?.importLabel ?? $t('share.page.importCopy')"
            :loading="importing"
            @click="runImport"
          />

          <q-btn
            flat
            no-caps
            icon="mdi-content-copy"
            :label="$t('share.dialog.copyLink')"
            @click="copyShareUrl"
          />

          <q-space/>

          <q-btn
            flat
            no-caps
            :label="$t('share.dialog.myLinks')"
            to="/shares"
          />
        </div>
      </q-card-section>
    </q-card>
  </div>
</template>

<script setup>
import {computed, onMounted, ref} from 'vue'
import {Notify} from 'quasar'
import {useRoute, useRouter} from 'vue-router'
import {useI18n} from 'vue-i18n'

import {getShareKind} from '@/data/share/shareKinds'
import {
  copyToClipboard,
  getShareLink,
  getSharedWorkout,
  importSharedContent,
  trackShareImport
} from '@/services/share/shareService'

const route = useRoute()
const router = useRouter()
const {t, locale: currentLocale} = useI18n()

const loading = ref(true)
const loadError = ref(null)
const share = ref(null)
const importing = ref(false)
const imported = ref(null)

const entry = computed(() => getShareKind(share.value?.kind))

const summaryItems = computed(() =>
  share.value && entry.value
    ? entry.value.summary(share.value.payload)
    : []
)

const allPreviewItems = computed(() =>
  share.value && entry.value
    ? entry.value.previewItems(share.value.payload)
    : []
)

const previewItems = computed(() => allPreviewItems.value.slice(0, 12))

const remainingCount = computed(() =>
  Math.max(0, allPreviewItems.value.length - previewItems.value.length)
)

const errorTitle = computed(() => {
  if (loadError.value?.code === 'share_expired') {
    return t('share.page.expired')
  }

  if (loadError.value?.code === 'share_revoked') {
    return t('share.page.revoked')
  }

  if (!loadError.value?.code || loadError.value?.code === 'share_request_failed') {
    return t('share.page.loadFailed')
  }

  return t('share.page.notFound')
})

const errorIcon = computed(() => {
  if (loadError.value?.code === 'share_expired') {
    return 'mdi-clock-alert-outline'
  }

  if (loadError.value?.code === 'share_revoked') {
    return 'mdi-link-variant-off'
  }

  return 'mdi-help-circle-outline'
})

onMounted(load)

async function load() {
  loading.value = true
  loadError.value = null
  share.value = null

  const slug = String(route.params.slug ?? route.params.id ?? '').trim()

  try {
    share.value = await getShareLink(slug)
  } catch (error) {
    // Legacy-Links sollen auch dann funktionieren, wenn die Share-RPCs
    // (noch) nicht eingerichtet sind. Nur echte Statusfehler eines neuen
    // Links (abgelaufen/widerrufen) brechen bewusst ab.
    if (['share_not_found', 'share_request_failed'].includes(error?.code)) {
      const legacy = await loadLegacyWorkout(slug)

      if (legacy) {
        share.value = legacy
        loading.value = false

        return
      }
    }

    loadError.value = error
  } finally {
    loading.value = false
  }
}

/**
 * Alte statische Workout-Links weiter bedienen.
 *
 * @param {string} id
 * @returns {Promise<Object|null>}
 */
async function loadLegacyWorkout(id) {
  if (!id || id.includes('.')) {
    return null
  }

  try {
    const workout = await getSharedWorkout(id)

    if (!workout || !Array.isArray(workout.playlist)) {
      return null
    }

    return {
      slug: id,
      kind: 'workout',
      title: workout.name || t('share.page.sharedWorkout'),
      description: workout.description ?? '',
      payload: {
        name: workout.name,
        description: workout.description,
        playlist: workout.playlist
      },
      guest: false,
      legacy: true,
      expiresAt: null
    }
  } catch {
    return null
  }
}

async function runImport() {
  if (importing.value || !share.value) {
    return
  }

  importing.value = true

  try {
    const result = await importSharedContent(
      share.value.kind,
      share.value.payload
    )

    imported.value = result

    if (!share.value.legacy) {
      await trackShareImport(share.value.slug)
    }

    Notify.create({
      type: 'positive',
      message: result?.message ?? t('share.page.importSuccess'),
      timeout: 3200
    })
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: error?.message ?? t('share.page.importFailed'),
      timeout: 5000
    })
  } finally {
    importing.value = false
  }
}

function openImported() {
  const target = imported.value?.route

  if (target) {
    router.push(target)
  }
}

async function copyShareUrl() {
  const url = share.value?.url ?? window.location.href
  const copied = await copyToClipboard(url)

  Notify.create({
    type: copied ? 'positive' : 'negative',
    message: copied
      ? t('share.errors.copied')
      : t('share.errors.copyFailed'),
    timeout: 1800
  })
}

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
.share-page {
  max-width: 760px;
  margin: 0 auto;
  padding: 16px 4px 40px;
}

.share-page__card {
  border-radius: 16px;
}

.share-page__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 48px 20px;
}

.share-page__hero {
  display: flex;
  align-items: flex-start;
  gap: 14px;
}

.share-page__hero-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.06);
  color: var(--q-primary);
  flex: 0 0 auto;
}

.share-page__title {
  line-height: 1.2;
  margin-top: 2px;
}

.share-page__chip {
  font-size: 11px;
}

.share-page__preview {
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 4px 12px;
}

.share-page__preview-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.share-page__preview-row:last-child {
  border-bottom: none;
}

.share-page__preview-icon {
  width: 24px;
  text-align: center;
  flex: 0 0 auto;
}

.share-page__preview-title {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
}

.share-page__preview-caption {
  flex: 0 0 auto;
  color: var(--q-grey-6, #9e9e9e);
  font-size: 11px;
}

.share-page__guest-banner {
  background: rgba(255, 193, 7, 0.12);
  border: 1px solid rgba(255, 193, 7, 0.35);
}

.share-page__legacy-banner {
  background: rgba(33, 150, 243, 0.1);
  border: 1px solid rgba(33, 150, 243, 0.3);
}

.share-page__success {
  padding: 10px 12px;
  border: 1px solid rgba(76, 175, 80, 0.32);
  border-radius: 12px;
  background: rgba(76, 175, 80, 0.07);
}
</style>
