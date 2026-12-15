<!--
  Meine Links

  Zeigt eigene, eingeloggte Share-Links (serverseitig) und Gast-Links,
  die auf diesem Gerät erstellt wurden. Widerruf ist soft (Link wird
  öffentlich ungültig), die Zeile bleibt sichtbar.

  Konzept: @/services/share/README - Share.md
-->
<template>
  <div class="shares-page">
    <div class="row items-center q-mb-md">
      <div>
        <div class="text-h5">
          {{ $t('share.links.title') }}
        </div>

        <div class="text-caption text-grey-7">
          {{ $t('share.links.subtitle') }}
        </div>
      </div>

      <q-space/>

      <q-btn
        flat
        round
        dense
        icon="mdi-refresh"
        :aria-label="$t('share.links.reload')"
        :loading="loading"
        @click="load"
      />
    </div>

    <q-banner
      v-if="!authenticated"
      rounded
      class="shares-page__banner q-mb-md"
    >
      <template #avatar>
        <q-icon name="mdi-account-outline" />
      </template>

      <div class="text-weight-medium">
        {{ $t('share.links.notSignedIn') }}
      </div>

      <div class="text-caption">
        {{ $t('share.links.guestHint') }}
      </div>
    </q-banner>

    <div
      v-if="loading && !links.length"
      class="row justify-center q-py-xl"
    >
      <q-spinner-dots size="36px" color="primary" />
    </div>

    <div
      v-else-if="!links.length"
      class="shares-page__empty"
    >
      <q-icon
        name="mdi-link-variant-off"
        size="42px"
        class="q-mb-sm"
      />

      <div class="text-subtitle1">
        {{ $t('share.links.emptyTitle') }}
      </div>

      <div class="text-caption text-grey-7">
        {{ $t('share.links.emptyHint') }}
      </div>
    </div>

    <div
      v-else
      class="shares-page__list"
    >
      <q-card
        v-for="link in links"
        :key="`${link.source}-${link.slug}`"
        class="shares-page__card"
      >
        <q-card-section class="row items-center no-wrap q-py-sm">
          <q-icon
            :name="kindIcon(link.kind)"
            size="22px"
            color="primary"
            class="q-mr-sm"
          />

          <div class="col shares-page__meta">
            <div class="shares-page__title">
              {{ link.title }}
            </div>

            <div class="shares-page__subline">
              <q-badge
                outline
                color="primary"
                :label="kindLabel(link.kind)"
              />

              <q-badge
                v-if="link.source === 'guest'"
                outline
                color="warning"
                :label="$t('share.links.guestBadge')"
              />

              <q-badge
                :color="statusColor(link.status)"
                :label="statusLabel(link.status)"
              />

              <span>· {{ formatDate(link.createdAt) }}</span>

              <span v-if="link.expiresAt">
                · {{ $t('share.links.until', {date: formatDate(link.expiresAt)}) }}
              </span>

              <span v-if="link.importCount">
                · {{ link.importCount }}
                {{ link.importCount === 1
                  ? $t('share.links.importSingular')
                  : $t('share.links.importPlural') }}
              </span>
            </div>
          </div>

          <div class="row q-gutter-xs q-ml-sm">
            <q-btn
              flat
              round
              dense
              icon="mdi-content-copy"
              :aria-label="$t('share.dialog.copyLink')"
              :disable="link.status !== 'active'"
              @click="copyLink(link)"
            >
              <q-tooltip>{{ $t('share.dialog.copyLink') }}</q-tooltip>
            </q-btn>

            <q-btn
              flat
              round
              dense
              icon="mdi-open-in-new"
              :aria-label="$t('share.links.open')"
              :disable="link.status !== 'active'"
              @click="openLink(link)"
            >
              <q-tooltip>{{ $t('share.links.openTooltip') }}</q-tooltip>
            </q-btn>

            <q-btn
              flat
              round
              dense
              color="negative"
              icon="mdi-link-variant-off"
              :aria-label="$t('share.links.revoke')"
              :disable="link.status !== 'active'"
              @click="confirmRevoke(link)"
            >
              <q-tooltip>{{ $t('share.links.revokeTooltip') }}</q-tooltip>
            </q-btn>
          </div>
        </q-card-section>
      </q-card>
    </div>
  </div>
</template>

<script setup>
import {computed, onMounted, ref} from 'vue'
import {Notify, useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'

import {getShareKind} from '@/data/share/shareKinds'
import {
  buildShareUrl,
  copyToClipboard,
  hasSession,
  listGuestShares,
  listMyShareLinks,
  revokeShareLink
} from '@/services/share/shareService'

const $q = useQuasar()
const {t, locale: currentLocale} = useI18n()

const loading = ref(false)
const authenticated = ref(false)
const accountLinks = ref([])
const guestLinks = ref([])

const links = computed(() => [...accountLinks.value, ...guestLinks.value])

onMounted(load)

/**
 * Lädt serverseitige Links (falls angemeldet) und lokale Gast-Links.
 */
async function load() {
  loading.value = true

  try {
    authenticated.value = await hasSession()

    const guests = await listGuestShares()

    guestLinks.value = guests.map(entry => ({
      ...entry,
      source: 'guest',
      url: buildShareUrl(entry.slug),
      status: guestStatus(entry)
    }))

    if (authenticated.value) {
      try {
        const serverLinks = await listMyShareLinks()

        accountLinks.value = serverLinks.map(entry => ({
          ...entry,
          source: 'account',
          url: buildShareUrl(entry.slug)
        }))
      } catch (error) {
        accountLinks.value = []

        Notify.create({
          type: 'negative',
          message: error?.message ?? t('share.links.loadFailed'),
          timeout: 4000
        })
      }
    } else {
      accountLinks.value = []
    }
  } finally {
    loading.value = false
  }
}

/**
 * @param {Object} entry
 * @returns {'active'|'expired'|'revoked'}
 */
function guestStatus(entry) {
  if (entry.revokedAt) {
    return 'revoked'
  }

  if (entry.expiresAt) {
    const expires = new Date(entry.expiresAt).getTime()

    if (Number.isFinite(expires) && expires <= Date.now()) {
      return 'expired'
    }
  }

  return 'active'
}

function kindLabel(kind) {
  return getShareKind(kind)?.label ?? kind
}

function kindIcon(kind) {
  return getShareKind(kind)?.icon ?? 'mdi-link-variant'
}

function statusLabel(status) {
  if (status === 'revoked') {
    return t('share.links.statusRevoked')
  }

  if (status === 'expired') {
    return t('share.links.statusExpired')
  }

  return t('share.links.statusActive')
}

function statusColor(status) {
  if (status === 'revoked') {
    return 'grey'
  }

  if (status === 'expired') {
    return 'warning'
  }

  return 'positive'
}

async function copyLink(link) {
  const copied = await copyToClipboard(link.url)

  Notify.create({
    type: copied ? 'positive' : 'negative',
    message: copied
      ? t('share.errors.copied')
      : t('share.errors.copyFailed'),
    timeout: 1800
  })
}

function openLink(link) {
  window.open(link.url, '_blank', 'noopener')
}

function confirmRevoke(link) {
  $q.dialog({
    title: t('share.links.revokeDialogTitle'),
    message: link.source === 'guest'
      ? t('share.links.revokeDialogGuest')
      : t('share.links.revokeDialogAccount'),
    cancel: {
      label: t('global.label.cancel'),
      flat: true
    },
    ok: {
      label: t('share.links.revokeTooltip'),
      color: 'negative',
      unelevated: true
    },
    persistent: true
  }).onOk(async () => {
    try {
      await revokeShareLink(link.slug)

      if (link.source === 'guest') {
        guestLinks.value = guestLinks.value.map(entry =>
          entry.slug === link.slug
            ? {...entry, status: 'revoked', revokedAt: new Date().toISOString()}
            : entry
        )
      } else {
        await load()
      }

      Notify.create({
        type: 'positive',
        message: t('share.links.revokeDone'),
        timeout: 2200
      })
    } catch (error) {
      Notify.create({
        type: 'negative',
        message: error?.message ?? t('share.links.revokeFailed'),
        timeout: 4000
      })
    }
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
.shares-page {
  max-width: 900px;
  margin: 0 auto;
  padding: 8px 4px 32px;
}

.shares-page__banner {
  background: rgba(255, 193, 7, 0.11);
  border: 1px solid rgba(255, 193, 7, 0.32);
}

.shares-page__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 48px 16px;
  color: var(--q-grey-5, #9e9e9e);
  border: 1px dashed rgba(255, 255, 255, 0.14);
  border-radius: 14px;
}

.shares-page__list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.shares-page__card {
  border-radius: 12px;
}

.shares-page__meta {
  min-width: 0;
}

.shares-page__title {
  font-weight: 600;
  font-size: 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.shares-page__subline {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 4px;
  font-size: 11px;
  color: var(--q-grey-6, #9e9e9e);
}
</style>
