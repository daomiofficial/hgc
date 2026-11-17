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
          Meine Links
        </div>

        <div class="text-caption text-grey-7">
          Geteilte Skilltrees und Workouts verwalten.
        </div>
      </div>

      <q-space/>

      <q-btn
        flat
        round
        dense
        icon="mdi-refresh"
        aria-label="Neu laden"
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
        Du bist nicht angemeldet.
      </div>

      <div class="text-caption">
        Gast-Links liegen nur auf diesem Gerät und laufen nach 30 Tagen ab.
        Für dauerhafte Links und eine serverseitige Liste bitte anmelden.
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
        Noch keine Links
      </div>

      <div class="text-caption text-grey-7">
        Teile einen Skilltree oder ein Workout, um hier einen Link zu sehen.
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
                label="Gast"
              />

              <q-badge
                :color="statusColor(link.status)"
                :label="statusLabel(link.status)"
              />

              <span>· {{ formatDate(link.createdAt) }}</span>

              <span v-if="link.expiresAt">
                · bis {{ formatDate(link.expiresAt) }}
              </span>

              <span v-if="link.importCount">
                · {{ link.importCount }}
                {{ link.importCount === 1 ? 'Import' : 'Importe' }}
              </span>
            </div>
          </div>

          <div class="row q-gutter-xs q-ml-sm">
            <q-btn
              flat
              round
              dense
              icon="mdi-content-copy"
              aria-label="Link kopieren"
              :disable="link.status !== 'active'"
              @click="copyLink(link)"
            >
              <q-tooltip>Link kopieren</q-tooltip>
            </q-btn>

            <q-btn
              flat
              round
              dense
              icon="mdi-open-in-new"
              aria-label="Link öffnen"
              :disable="link.status !== 'active'"
              @click="openLink(link)"
            >
              <q-tooltip>Vorschau öffnen</q-tooltip>
            </q-btn>

            <q-btn
              flat
              round
              dense
              color="negative"
              icon="mdi-link-variant-off"
              aria-label="Link widerrufen"
              :disable="link.status !== 'active'"
              @click="confirmRevoke(link)"
            >
              <q-tooltip>Widerrufen</q-tooltip>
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
          message: error?.message ?? 'Links konnten nicht geladen werden.',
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
    return 'widerrufen'
  }

  if (status === 'expired') {
    return 'abgelaufen'
  }

  return 'aktiv'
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
      ? 'Link kopiert.'
      : 'Der Link konnte nicht kopiert werden.',
    timeout: 1800
  })
}

function openLink(link) {
  window.open(link.url, '_blank', 'noopener')
}

function confirmRevoke(link) {
  $q.dialog({
    title: 'Link widerrufen?',
    message: link.source === 'guest'
      ? 'Der Gast-Link wird sofort ungültig. Die Zeile bleibt auf diesem Gerät sichtbar.'
      : 'Der Link wird sofort ungültig. Du kannst ihn danach nicht wieder aktivieren.',
    cancel: {
      label: 'Abbrechen',
      flat: true
    },
    ok: {
      label: 'Widerrufen',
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
        message: 'Link widerrufen.',
        timeout: 2200
      })
    } catch (error) {
      Notify.create({
        type: 'negative',
        message: error?.message ?? 'Der Link konnte nicht widerrufen werden.',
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

  return new Intl.DateTimeFormat('de-DE', {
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
