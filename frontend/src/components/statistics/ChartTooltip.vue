<template>
  <div
    class="chart-tooltip"
    :style="{ left: `${x}px`, top: `${y}px` }"
  >
    <div
      v-if="title"
      class="chart-tooltip-title"
    >
      {{ title }}
    </div>

    <div
      v-for="(item, index) in items"
      :key="index"
      class="chart-tooltip-row"
    >
      <span
        v-if="item.color"
        class="chart-tooltip-swatch"
        :style="{ background: item.color }"
      />

      <span
        v-if="item.label"
        class="chart-tooltip-label"
      >
        {{ item.label }}
      </span>

      <span class="chart-tooltip-value">
        {{ item.value }}
      </span>
    </div>
  </div>
</template>

<script setup>
defineProps({
  x: {
    type: Number,
    required: true
  },
  y: {
    type: Number,
    required: true
  },
  title: {
    type: String,
    default: ''
  },
  // [{ label, value, color? }]
  items: {
    type: Array,
    default: () => []
  }
})
</script>

<style scoped>
.chart-tooltip {
  position: absolute;
  z-index: 10;
  transform: translate(-50%, calc(-100% - 12px));
  min-width: 90px;
  padding: 6px 9px;
  border: 1px solid rgba(0, 0, 0, 0.12);
  border-radius: 6px;
  background: #fff;
  color: #1d1d1d;
  font-size: 12px;
  line-height: 1.5;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: 0 3px 12px rgba(0, 0, 0, 0.18);
}

.body--dark .chart-tooltip {
  border-color: rgba(255, 255, 255, 0.18);
  background: var(--q-dark, #1d1d1d);
  color: #fff;
  box-shadow: 0 3px 12px rgba(0, 0, 0, 0.45);
}

.chart-tooltip-title {
  margin-bottom: 2px;
  font-weight: 600;
}

.chart-tooltip-row {
  display: flex;
  align-items: center;
  gap: 5px;
}

.chart-tooltip-label {
  opacity: 0.8;
}

.chart-tooltip-value {
  margin-left: auto;
  font-variant-numeric: tabular-nums;
}

.chart-tooltip-swatch {
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 50%;
}
</style>
