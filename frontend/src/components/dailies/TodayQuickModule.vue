<!--
  `today-quick` – fester Schnellzugriff (read-only).

  Vier feste Direktziele wie im HomePage-Schnellzugriff
  (`pages/HomePage.vue` `quickAccessActions`):
  Musik, Videos, Journal, Quellen. Keine Konfiguration,
  keine Persistenz außer optionalem Modul-Titel in `data[0].title`.
-->
<template>
  <q-card class="rlg-module today-card today-quick">
    <q-card-section class="today-card__head row items-center no-wrap">
      <q-icon
        name="mdi-lightning-bolt-outline"
        size="18px"
        class="today-card__head-icon"
      />

      <div class="today-card__title">
        {{ moduleData?.title || $t('Dailies.todayQuick.title') }}
      </div>
    </q-card-section>

    <q-card-section class="q-pt-none today-card__body">
      <div class="today-quick__grid">
        <BtnWrapper
          v-for="action in quickActions"
          :key="action.link"
          :icon="action.icon"
          icon-size="20"
          :label="$t(action.labelKey)"
          :to="action.link"
          color="primary"
          :size="36"
          class="today-quick__action"
        />
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup>
import {computed} from 'vue'

import BtnWrapper from '@/components/button/BtnWrapper.vue'

import {useModuleInstance} from '@/composables/useModuleInstance'

const props = defineProps({
  id: {
    type: [String, Number],
    required: true
  }
})

const instance = useModuleInstance(props.id)
const moduleData = computed(() => instance.data.value ?? {})

const quickActions = Object.freeze([
  {
    link: '/music-library',
    icon: 'mdi-playlist-music',
    labelKey: 'home.quickAccess.music'
  },
  {
    link: '/video-library',
    icon: 'mdi-bookshelf',
    labelKey: 'home.quickAccess.video'
  },
  {
    link: '/journal',
    icon: 'mdi-notebook-outline',
    labelKey: 'home.quickAccess.journal'
  },
  {
    link: '/knowledge/sources',
    icon: 'mdi-book-open-variant',
    labelKey: 'home.quickAccess.sources'
  }
])
</script>

<style scoped lang="scss">
.today-card {
  overflow: hidden;
}

.today-card__head {
  gap: 8px;
  padding: 8px 12px;
  min-height: 44px;
}

.today-card__head-icon {
  flex: none;
  opacity: 0.75;
  color: var(--q-primary);
}

.today-card__title {
  min-width: 0;
  overflow: hidden;
  font-size: 13px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.today-card__body {
  padding: 0 12px 12px;
}

.today-quick__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.today-quick__action {
  width: 100%;
}

.today-quick__action :deep(.btn-wrapper__label) {
  font-size: 12px;
}

@media (max-width: 600px) {
  .today-card__head {
    padding: 8px 12px;
  }

  .today-card__body {
    padding: 0 12px 12px;
  }

  .today-quick__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
