<template>
  <ConfirmDialog
    :visible="visible"
    :title="$t('settings.sync.log')"
    :close-label="$t('global.label.close')"
    floating
    draggable
    disable-ok-event
    @onCloseEvent="close"
    @update:visible="value => emit('update:visible', value)"
  >
    <div class="q-px-lg q-py-md sync-log-dialog">
      <div
        v-if="logLine"
        class="text-caption text-grey-7 q-mb-sm"
      >
        {{ logLine }}
      </div>

      <div class="sync-log-dialog__list">
        <div
          v-for="entry in entries"
          :key="entry.key"
          class="sync-log-line"
          :class="{'is-fresh': entry.fresh}"
        >
          <q-icon
            :name="entry.icon"
            size="14px"
            :class="entry.iconClass"
          />
          <span class="text-weight-medium sync-log-label">
            {{ entry.label }}
          </span>
          <span class="sync-log-count">
            · {{ entry.count }}
          </span>
          <q-badge
            outline
            color="grey-6"
            class="sync-log-badge"
          >
            {{ entry.badge }}
          </q-badge>
          <span
            class="sync-log-time"
            :class="{'sync-log-time--latest': entry.latest}"
            :title="entry.relative"
          >
            {{ entry.time }}
          </span>
          <q-tooltip max-width="320px">
            <div class="text-caption text-weight-medium">
              {{ entry.label }}
            </div>
            <div class="text-caption">
              {{ entry.migration }}
            </div>
            <div class="text-caption q-mt-xs">
              {{ entry.action }}
            </div>
          </q-tooltip>
        </div>

        <div
          v-if="!entries.length"
          class="text-caption text-grey-7"
        >
          {{ $t('settings.sync.logEmpty') }}
        </div>
      </div>
    </div>
  </ConfirmDialog>
</template>

<script setup>
import ConfirmDialog from '@/components/dialog/ConfirmDialog.vue'

defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  entries: {
    type: Array,
    default: () => []
  },
  logLine: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['update:visible'])

function close() {
  emit('update:visible', false)
}
</script>

<style scoped>
.sync-log-dialog__list {
  max-height: 60vh;
  overflow-y: auto;
}

.sync-log-line {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 2px 2px 2px 4px;
  border-left: 2px solid transparent;
  border-radius: 3px;
  font-size: 12px;
  line-height: 1.5;
}

.sync-log-line + .sync-log-line {
  margin-top: 2px;
}

.sync-log-line.is-fresh {
  border-left-color: var(--q-primary);
}

.sync-log-label {
  opacity: 0.65;
}

.sync-log-count {
  flex: 0 0 auto;
  color: #9e9e9e;
  font-variant-numeric: tabular-nums;
}

.sync-log-badge {
  flex: 0 0 auto;
  padding: 0 4px;
  font-size: 9px;
  line-height: 1.3;
  letter-spacing: 0.02em;
}

.sync-log-time {
  flex: 0 0 auto;
  margin-left: auto;
  color: #9e9e9e;
  font-size: 10px;
  white-space: nowrap;
}

.sync-log-time--latest {
  color: inherit;
  font-weight: 700;
}
</style>
