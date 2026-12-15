<!--
  FILE-LINK-MINI-TABS

  Sehr kleine, dünne Tab-Leiste für einen File Link in einer Bibliothekszeile.
  Jede vorhandene Asset-Art (Video, Audio, Quelle, …) wird zu einem Icon-Tab
  ohne Label (nur Tooltip). Aktiv ist immer die Art der aktuellen Bibliothek;
  ein Klick auf ein Icon öffnet/startet das jeweilige Asset über `open`.
-->
<template>
  <div
    v-if="entries.length"
    class="file-link-mini-tabs-wrap"
    role="group"
    :aria-label="$t('fileLinkDialog.fallbackTitle')"
    @click.stop="onClick"
  >
    <BtnTabs
      class="file-link-mini-tabs"
      :model-value="activeValue"
      :options="options"
    >
      <template
        v-for="entry in entries"
        :key="entry.store"
        #[slotName(entry.store)]
      >
        <q-icon
          :name="entry.icon"
          size="12px"
          class="file-link-mini-tabs__icon"
        />
        <q-tooltip
          anchor="top middle"
          self="bottom middle"
          :offset="[0, 4]"
          class="file-link-mini-tabs__tooltip"
        >
          {{ entry.tooltip }}
        </q-tooltip>
      </template>
    </BtnTabs>
  </div>
</template>

<script setup>
import {computed} from 'vue'
import {useI18n} from 'vue-i18n'

import BtnTabs from '@/components/button/BtnTabs.vue'
import {resolveFileLink} from '@/services/files/fileLinkService'

const props = defineProps({
  link: {
    type: Object,
    required: true
  },
  // Asset-Store der Bibliothek, in der die Zeile liegt ('audio' | 'video' | 'source').
  activeStore: {
    type: String,
    required: true
  },
  activeAssetId: {
    type: String,
    default: ''
  },
  activeAssetKey: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['open'])
const {t} = useI18n()

const resolved = computed(() => resolveFileLink(props.link))

function slotName(store) {
  return `file-link-tab-${store}`
}

function iconFor(store, asset, ref) {
  if (store === 'audio') {
    return 'mdi-music-note'
  }

  if (store === 'source') {
    return ref?.provider === 'local' || asset?.storage === 'local'
      ? 'mdi-folder-outline'
      : 'mdi-link-variant'
  }

  if (store === 'docs') {
    return (ref?.role === 'image' || ref?.role === 'video')
      ? (ref.role === 'image' ? 'mdi-image-outline' : 'mdi-video-outline')
      : 'mdi-file-document-outline'
  }

  return 'mdi-video-outline'
}

function tooltipFor(entry) {
  const base = (() => {
    if (entry.store === 'audio') {
      return t('fileLinks.audio')
    }

    if (entry.store === 'source') {
      return entry.isLocal
        ? t('fileLinks.localSource')
        : t('fileLinks.url')
    }

    if (entry.store === 'docs') {
      return entry.ref?.role === 'image'
        ? t('fileLinks.image')
        : t('fileLinks.doc')
    }

    return t('fileLinks.video')
  })()

  return entry.available
    ? base
    : t('fileLinks.unavailable', {type: base})
}

function matchesActive(entry) {
  if (entry.ref?.store !== props.activeStore) {
    return false
  }

  if (
    props.activeAssetKey &&
    entry.ref?.assetKey &&
    entry.ref.assetKey === props.activeAssetKey
  ) {
    return true
  }

  return Boolean(
    props.activeAssetId &&
    (entry.ref?.id === props.activeAssetId ||
      entry.asset?.id === props.activeAssetId)
  )
}

const entries = computed(() => {
  const list = resolved.value?.assets ?? []
  const byStore = new Map()

  for (const item of list) {
    const store = String(item?.ref?.store || '')

    if (!store) {
      continue
    }

    const existing = byStore.get(store)

    if (!existing || matchesActive(item)) {
      byStore.set(store, item)
    }
  }

  return [...byStore.values()].map(item => {
    const ref = item.ref
    const asset = item.asset
    const isLocal = ref?.store === 'source' && (
      ref?.provider === 'local' ||
      asset?.storage === 'local'
    )
    const entry = {
      store: ref.store,
      ref,
      asset,
      available: Boolean(item.available),
      title: item.title || ref?.title || '',
      isLocal,
      icon: iconFor(ref.store, asset, ref)
    }

    entry.tooltip = tooltipFor(entry)
    return entry
  })
})

const activeValue = computed(() => {
  if (entries.value.some(entry => entry.store === props.activeStore)) {
    return props.activeStore
  }

  return entries.value[0]?.store || ''
})

const options = computed(() =>
  entries.value.map(entry => ({
    value: entry.store,
    slot: slotName(entry.store),
    disable: !entry.available && entry.store !== activeValue.value,
    attrs: {
      'aria-label': entry.tooltip,
      'data-file-link-store': entry.store
    }
  }))
)

function onClick(event) {
  const target = event?.target?.closest?.('[data-file-link-store]')

  if (!target) {
    return
  }

  const store = target.dataset.fileLinkStore
  const entry = entries.value.find(item => item.store === store)

  if (!entry || (!entry.available && entry.store !== activeValue.value)) {
    return
  }

  emit('open', {
    store: entry.store,
    ref: entry.ref,
    asset: entry.asset,
    title: entry.title,
    available: entry.available,
    active: entry.store === activeValue.value
  })
}
</script>

<style>
.file-link-mini-tabs-wrap {
  display: inline-flex;
  align-items: center;
  line-height: 1;
}

.file-link-mini-tabs {
  display: inline-flex;
  align-items: center;
  min-height: 18px;
  height: 18px;
  border-radius: 999px;
  overflow: hidden;
  background: color-mix(in srgb, var(--q-secondary) 18%, transparent);
  box-shadow: none;
}

.file-link-mini-tabs .q-btn {
  min-width: 22px !important;
  min-height: 18px !important;
  height: 18px;
  padding: 0 5px !important;
  font-size: 11px !important;
  line-height: 1;
  border-radius: 0;
  box-shadow: none;
  color: color-mix(in srgb, var(--q-secondary) 78%, transparent) !important;
  background: transparent;
}

.file-link-mini-tabs .q-btn .q-btn__content {
  min-height: 0;
  line-height: 1;
}

.file-link-mini-tabs .q-btn .q-icon {
  font-size: 12px;
}

.file-link-mini-tabs .q-btn + .q-btn {
  border-left: 1px solid color-mix(in srgb, currentColor 16%, transparent);
}

.file-link-mini-tabs .q-btn .q-focus-helper {
  border-radius: 999px;
}

.file-link-mini-tabs .q-btn.text-primary {
  color: #fff !important;
  background: var(--q-primary);
}

.file-link-mini-tabs .q-btn:not(.text-primary):hover {
  background: color-mix(in srgb, var(--q-primary) 16%, transparent);
}

.file-link-mini-tabs .q-btn[disabled],
.file-link-mini-tabs .q-btn.q-btn--disabled {
  opacity: 0.45;
}

.file-link-mini-tabs__tooltip {
  font-size: 11px;
}

body.body--dark .file-link-mini-tabs {
  background: color-mix(in srgb, var(--q-secondary) 28%, transparent);
}
</style>
