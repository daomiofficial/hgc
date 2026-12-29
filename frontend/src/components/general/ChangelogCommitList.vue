<template>
  <div
    class="changelog-commits"
    :class="{'changelog-commits--archive': archive}"
  >
    <article
      v-for="entry in entries"
      :key="entry.hash"
      class="changelog-commit"
    >
      <div class="changelog-commit__meta">
        <span
          v-if="entry.version"
          class="changelog-commit__version"
        >{{ entry.version }}</span>
        <span class="changelog-commit__date">{{ entry.date }}</span>
      </div>

      <code class="changelog-commit__hash">{{ entry.short }}</code>

      <div class="changelog-commit__message">{{ entry.message }}</div>

      <q-expansion-item
        v-if="entry.explanationHtml"
        dense
        class="changelog-commit__explain"
        icon="mdi-text-box-outline"
        :label="$t('changelog.explanationLabel')"
      >
        <div
          class="changelog-commit__explain-body"
          v-html="entry.explanationHtml"
        />
      </q-expansion-item>
    </article>
  </div>
</template>

<script setup>
defineProps({
  entries: {
    type: Array,
    default: () => []
  },

  archive: {
    type: Boolean,
    default: false
  }
})
</script>

<style scoped lang="scss">
.changelog-commits {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.changelog-commit {
  padding: 10px 12px;

  border: 1px solid color-mix(in srgb, currentColor 12%, transparent);
  border-radius: 10px;
}

.changelog-commits--archive .changelog-commit {
  border-color: color-mix(in srgb, currentColor 9%, transparent);
}

.changelog-commit__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px;

  line-height: 1.25;
}

.changelog-commit__version {
  color: var(--q-primary);

  font-size: 0.84rem;
  font-weight: 800;
  letter-spacing: 0.01em;
}

.changelog-commit__date {
  font-size: 0.8rem;
  font-weight: 700;
  white-space: nowrap;
}

.changelog-commit__hash {
  display: block;

  margin-top: 1px;

  color: var(--q-secondary);
  opacity: 0.5;

  font-family: monospace;
  font-size: 0.65rem;
  line-height: 1.2;
}

.changelog-commit__message {
  margin-top: 4px;

  font-size: 0.92rem;
  line-height: 1.4;

  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.changelog-commit__explain {
  margin-top: 6px;

  :deep(.q-expansion-item > .q-expansion-item__container > .q-item) {
    min-height: 26px;
    padding: 0 4px;
  }

  :deep(.q-item__label) {
    font-size: 0.7rem;
    opacity: 0.65;
  }

  :deep(.q-expansion-item__icon) {
    min-width: 22px;
    padding: 0;

    font-size: 16px;
  }
}

.changelog-commit__explain-body {
  padding: 2px 4px 2px 28px;

  font-size: 0.82rem;
  line-height: 1.45;

  :deep(p) {
    margin: 0 0 4px;
  }

  :deep(ul) {
    margin: 4px 0;
    padding-left: 18px;
  }

  :deep(li) {
    margin-bottom: 2px;
  }
}
</style>
