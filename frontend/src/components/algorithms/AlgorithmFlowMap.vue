<template>
  <div class="algorithm-flow">
    <div class="algorithm-flow__head">
      <div class="text-subtitle1 text-weight-medium">
        {{ algorithm.title }}
      </div>
      <div class="text-caption text-grey-6">
        {{ algorithm.description }}
      </div>
    </div>

    <div class="algorithm-flow__facts">
      <div class="algorithm-flow__fact">
        <div class="algorithm-flow__fact-title">
          Eingaben
        </div>
        <div class="algorithm-flow__chips">
          <q-chip
            v-for="input in algorithm.inputs"
            :key="input"
            dense
            outline
            color="primary"
            :label="input"
          />
        </div>
      </div>

      <div class="algorithm-flow__fact">
        <div class="algorithm-flow__fact-title">
          Filter
        </div>
        <div class="algorithm-flow__chips">
          <q-chip
            v-for="filter in algorithm.filters"
            :key="filter"
            dense
            outline
            color="secondary"
            :label="filter"
          />
        </div>
      </div>
    </div>

    <div
      v-for="mode in algorithm.modes"
      :key="mode.id"
      class="algorithm-flow__mode"
    >
      <div class="algorithm-flow__mode-head">
        <div class="text-subtitle2">
          {{ mode.title }}
        </div>
        <q-badge
          outline
          color="primary"
          :label="mode.formula"
        />
      </div>

      <div
        v-if="mode.note"
        class="text-caption text-grey-6 q-mb-sm"
      >
        {{ mode.note }}
      </div>

      <div class="algorithm-flow__tree">
        <div class="algorithm-flow__node algorithm-flow__node--root">
          Kandidaten
        </div>

        <div class="algorithm-flow__arrow"/>

        <div class="algorithm-flow__node algorithm-flow__node--filter">
          Filter anwenden
        </div>

        <div class="algorithm-flow__arrow"/>

        <div class="algorithm-flow__weights">
          <div
            v-for="row in rowsFor(mode)"
            :key="row.label"
            class="algorithm-flow__weight"
            :class="{'algorithm-flow__weight--excluded': row.excluded}"
          >
            <div class="algorithm-flow__weight-head">
              <span>{{ row.label }}</span>
              <span class="algorithm-flow__weight-value">
                {{ row.excluded ? 'ausgeschlossen' : formatPercent(row.percent) }}
              </span>
            </div>

            <div class="algorithm-flow__bar">
              <div
                class="algorithm-flow__bar-fill"
                :style="{width: `${row.percent}%`}"
              />
            </div>
          </div>
        </div>

        <div class="algorithm-flow__arrow"/>

        <div class="algorithm-flow__node algorithm-flow__node--result">
          {{ mode.result }}
        </div>
      </div>
    </div>

    <div class="text-caption text-grey-6 algorithm-flow__hint">
      Prozentwerte = Anteil an der Gewichtungssumme der gezeigten
      Beispielwerte. Die echte Verteilung hängt von den vorhandenen
      Kandidaten ab.
    </div>
  </div>
</template>

<script setup>
defineProps({
  algorithm: {
    type: Object,
    required: true
  }
})

function formatPercent(value) {
  return `${Number(value).toFixed(1)} %`
}

function rowsFor(mode) {
  const included = (mode.weights ?? []).filter(
    weight => !weight.excluded && Number(weight.weight) > 0
  )
  const total = included.reduce(
    (sum, weight) => sum + Number(weight.weight),
    0
  )

  return (mode.weights ?? []).map(weight => {
    const value = Number(weight.weight) || 0
    const excluded = Boolean(weight.excluded) || value <= 0
    const percent = excluded || total <= 0
      ? 0
      : (value / total) * 100

    return {
      label: weight.label,
      percent,
      excluded
    }
  })
}
</script>

<style scoped>
.algorithm-flow {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.algorithm-flow__facts {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.algorithm-flow__fact-title {
  margin-bottom: 2px;

  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.65;
}

.algorithm-flow__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.algorithm-flow__mode {
  padding: 12px;

  border: 1px solid rgba(128, 128, 128, 0.28);
  border-radius: 10px;
}

.algorithm-flow__mode-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;

  margin-bottom: 6px;
}

.algorithm-flow__tree {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;

  padding: 10px;

  border-radius: 8px;

  background: color-mix(
    in srgb,
    var(--q-primary) 4%,
    transparent
  );
}

.algorithm-flow__node {
  width: 100%;
  max-width: 520px;

  padding: 6px 10px;

  border: 1px solid rgba(128, 128, 128, 0.32);
  border-radius: 6px;

  text-align: center;
  font-size: 12px;
}

.algorithm-flow__node--root {
  border-color: color-mix(
    in srgb,
    var(--q-primary) 45%,
    transparent
  );
  background: color-mix(
    in srgb,
    var(--q-primary) 10%,
    transparent
  );
}

.algorithm-flow__node--result {
  border-color: color-mix(
    in srgb,
    var(--q-secondary) 45%,
    transparent
  );
  background: color-mix(
    in srgb,
    var(--q-secondary) 10%,
    transparent
  );
}

.algorithm-flow__arrow {
  width: 1px;
  height: 12px;

  background: rgba(128, 128, 128, 0.45);
}

.algorithm-flow__weights {
  display: flex;
  flex-direction: column;
  gap: 6px;

  width: 100%;
  max-width: 520px;
}

.algorithm-flow__weight {
  padding: 6px 8px;

  border: 1px solid rgba(128, 128, 128, 0.24);
  border-radius: 6px;
}

.algorithm-flow__weight--excluded {
  opacity: 0.55;
}

.algorithm-flow__weight-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;

  margin-bottom: 4px;

  font-size: 12px;
}

.algorithm-flow__weight-value {
  font-variant-numeric: tabular-nums;
}

.algorithm-flow__bar {
  height: 5px;
  overflow: hidden;

  border-radius: 3px;

  background: color-mix(
    in srgb,
    currentColor 12%,
    transparent
  );
}

.algorithm-flow__bar-fill {
  height: 100%;

  border-radius: inherit;

  background: var(--q-primary);
}

.algorithm-flow__weight--excluded .algorithm-flow__bar-fill {
  background: rgba(128, 128, 128, 0.45);
}

.algorithm-flow__hint {
  padding-top: 4px;
}
</style>
