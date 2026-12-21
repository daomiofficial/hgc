<template>
  <!--
    Gemeinsames „Ansicht“-Menü für Musik-, Video- und Sources-Bibliothek:
    Listen-Ansicht (Standard/Kompakt), 2 pro Zeile, linke Spalte spiegeln
    und Ausrichtung der Infos (oben = Default, mittig).
  -->
  <BtnWrapper
    icon="mdi-view-list-outline"
    :label="$t('libraryView.menuShort')"
    icon-size="18px"
    :size="30"
    :aria-label="$t('libraryView.menuLabel')"
    @click="menuOpen = !menuOpen"
  >
    <q-tooltip>{{ $t('libraryView.menuLabel') }}</q-tooltip>

    <QMenuWrapper
      v-model="menuOpen"
      no-parent-event
      anchor="bottom right"
      self="top right"
    >
      <div class="library-view-menu q-pa-sm">
        <div class="library-view-menu__toggles">
          <q-toggle
            :model-value="autoJump"
            :label="$t('libraryView.autoJump')"
            dense
            color="primary"
            @update:model-value="value => emit('update:autoJump', value === true)"
          >
            <q-tooltip>{{ $t('libraryView.autoJumpHint') }}</q-tooltip>
          </q-toggle>

          <q-separator class="library-view-menu__separator" />

          <q-toggle
            :model-value="view === 'compact'"
            :label="$t(view === 'compact'
              ? 'libraryView.twoLines'
              : 'libraryView.fourLines')"
            dense
            color="primary"
            @update:model-value="value => emit('update:view', value === true ? 'compact' : 'standard')"
          >
            <q-tooltip>{{ $t('libraryView.compactHint') }}</q-tooltip>
          </q-toggle>

          <q-toggle
            :model-value="twoPerRow"
            :label="$t('libraryView.twoPerRow')"
            dense
            color="primary"
            @update:model-value="value => emit('update:twoPerRow', value === true)"
          />

          <q-toggle
            :model-value="mirrorLeftColumn"
            :label="$t('libraryView.mirrorLeftColumn')"
            dense
            color="primary"
            :disable="!twoPerRow"
            @update:model-value="value => emit('update:mirrorLeftColumn', value === true)"
          />

          <q-separator class="library-view-menu__separator" />

          <q-toggle
            :model-value="infoCentered"
            :label="$t('libraryView.infoCentered')"
            dense
            color="primary"
            @update:model-value="value => emit('update:infoCentered', value === true)"
          >
            <q-tooltip>{{ $t('libraryView.infoCenteredHint') }}</q-tooltip>
          </q-toggle>

          <q-toggle
            v-if="showLocalBadgeStyle"
            :model-value="localBadgeIcon"
            :label="$t('libraryView.localBadgeIcon')"
            dense
            color="primary"
            @update:model-value="value => emit('update:localBadgeIcon', value === true)"
          >
            <q-tooltip>{{ $t('libraryView.localBadgeIconHint') }}</q-tooltip>
          </q-toggle>
        </div>
      </div>
    </QMenuWrapper>
  </BtnWrapper>
</template>

<script setup>
import {ref} from 'vue'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'

defineProps({
  view: {
    type: String,
    default: 'standard'
  },
  twoPerRow: {
    type: Boolean,
    default: false
  },
  mirrorLeftColumn: {
    type: Boolean,
    default: false
  },
  infoCentered: {
    type: Boolean,
    default: false
  },
  autoJump: {
    type: Boolean,
    default: false
  },
  showLocalBadgeStyle: {
    type: Boolean,
    default: false
  },
  localBadgeIcon: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits([
  'update:view',
  'update:twoPerRow',
  'update:mirrorLeftColumn',
  'update:infoCentered',
  'update:autoJump',
  'update:localBadgeIcon'
])

const menuOpen = ref(false)
</script>

<style scoped>
.library-view-menu {
  min-width: 260px;
  max-width: 90vw;
}

.library-view-menu__toggles {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.library-view-menu__separator {
  margin: 2px 0;
}
</style>
