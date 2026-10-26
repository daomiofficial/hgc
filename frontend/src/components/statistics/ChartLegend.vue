<template>
  <div
    v-if="series.length"
    class="chart-legend"
  >
    <div
      v-for="item in series"
      :key="item.key"
      class="chart-legend-item"
    >
      <span
        class="chart-legend-swatch"
        :style="{ background: item.color }"
      />

      <span>{{ item.label }}</span>
    </div>
  </div>
</template>

<script setup>
defineProps({
  // [{ key, label, color }]
  series: {
    type: Array,
    default: () => []
  }
})
</script>

<style scoped>
.chart-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin-bottom: 8px;
  font-size: 0.75rem;
  line-height: 1.4;
  opacity: 0.8;
}

.chart-legend-item {
  display: flex;
  align-items: center;
  gap: 5px;
}

.chart-legend-swatch {
  flex: none;
  width: 9px;
  height: 9px;
  border-radius: 50%;
}
</style>
