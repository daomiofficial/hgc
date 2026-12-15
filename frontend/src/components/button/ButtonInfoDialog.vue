<template>
  <!-- Kompakter Modus: kleines Icon, große Touch-Fläche, Klick/Tap
       öffnet einen Dialog (auf dem Handy als Bottom-Sheet). -->
  <template v-if="mini">
    <q-btn
      flat
      round
      dense
      class="button-info-mini"
      :icon="icon"
      :aria-label="ariaLabel || tooltip || $t('global.label.moreinfo')"
      @click="show = true"
    >
      <q-tooltip
        v-if="!$q.platform.has.touch"
        :delay="300"
      >
        {{ tooltip || $t('global.label.moreinfo') }}
      </q-tooltip>
    </q-btn>

    <q-dialog
      v-model="show"
      :position="resolvedPosition"
    >
      <q-card
        class="button-info-mini__card"
        :class="{'button-info-mini__card--sheet': isBottomSheet}"
        :style="cardStyle"
      >
        <q-card-section
          v-if="title"
          class="row items-center q-pb-none"
        >
          <div class="text-h6">{{ title }}</div>

          <q-space/>

          <q-btn
            flat
            round
            dense
            icon="close"
            :aria-label="$t('global.label.close')"
            v-close-popup
          />
        </q-card-section>

        <q-card-section class="text-body2">
          <slot/>
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            no-caps
            :label="$t('global.label.close')"
            v-close-popup
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </template>

  <!-- Standard-Modus: unverändertes Verhalten für bestehende Seiten. -->
  <template v-else>
    <q-btn
      flat round dense
      size="md"
      :icon="icon"
      :aria-label="ariaLabel || undefined"
      @click="show = !show"
    >
      <q-tooltip :delay="300">
        {{ tooltip || $t('global.label.moreinfo') }}
      </q-tooltip>
    </q-btn>

    <confirm-dialog
      :visible="show"
      :close-label="$t('global.label.close')"
      disable-ok-event
      @onCloseEvent="show = false"
      @update:visible="show = false"
    >
      <div class="q-px-lg q-py-md">
        <slot/>
      </div>
    </confirm-dialog>
  </template>
</template>

<script setup>
import {computed, ref} from 'vue'
import {useQuasar} from 'quasar'

import ConfirmDialog from '@/components/dialog/ConfirmDialog.vue'

const props = defineProps({
  // Kompakter Info-Button für enge Stellen (z.B. Section-Header).
  mini: {
    type: Boolean,
    default: false
  },
  // Optionaler Dialog-Titel; im Standard-Modus ungenutzt.
  title: {
    type: String,
    default: ''
  },
  icon: {
    type: String,
    default: 'mdi-help-circle-outline'
  },
  // Tooltip-Text; Default bleibt "Mehr Infos" aus i18n.
  tooltip: {
    type: String,
    default: ''
  },
  ariaLabel: {
    type: String,
    default: ''
  },
  // 'standard' | 'bottom' | 'top' | 'left' | 'right'; leer = automatisch.
  position: {
    type: String,
    default: ''
  },
  maxWidth: {
    type: String,
    default: '420px'
  }
})

const $q = useQuasar()

const show = ref(false)

const resolvedPosition = computed(
  () => props.position || ($q.platform.is.mobile ? 'bottom' : 'standard')
)

const isBottomSheet = computed(() => resolvedPosition.value === 'bottom')

const cardStyle = computed(() => ({
  width: $q.platform.is.mobile ? '100%' : props.maxWidth,
  maxWidth: '100%'
}))
</script>

<style scoped>
.button-info-mini {
  width: 32px;
  height: 32px;
  min-width: 32px;
  min-height: 32px;
  padding: 0;
}

.button-info-mini :deep(.q-icon) {
  font-size: 16px;
}

.button-info-mini__card {
  border-radius: 16px;
}

.button-info-mini__card--sheet {
  border-radius: 16px 16px 0 0;
}
</style>
