<template>
  <!--
    Gemeinsame Zeilen-Basis für alle Bibliotheks-Listen: q-item mit
    library-list-item (+ Mirror-Klasse in der 2er-Ansicht). Inhalte und
    librar-spezifisches Design kommen aus den Row-Komponenten.
  -->
  <q-item
    v-bind="$attrs"
    class="library-list-item"
    :class="{'library-list-item--mirror': mirror}"
  >
    <span
      v-if="index !== null"
      class="library-row-index"
      aria-hidden="true"
    >
      {{ index + 1 }}
    </span>

    <slot />
  </q-item>
</template>

<script setup>
defineOptions({inheritAttrs: false})

defineProps({
  mirror: {
    type: Boolean,
    default: false
  },
  // 0-basierter Listenindex; angezeigt wird die Zeilennummer (index + 1).
  // Ohne index bleibt die Zeile unverändert.
  index: {
    type: Number,
    default: null
  }
})
</script>

<style scoped>
.library-row-index {
  position: absolute;
  top: 50%;
  left: 3px;
  z-index: 2;

  padding: 1px 2px;
  border-radius: 3px;

  font-size: 9px;
  font-weight: 500;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: #808080;

  background: transparent;
  box-shadow: none;

  transform: translateY(-50%);

  opacity: 0;
  pointer-events: none;
  user-select: none;
  transition: opacity 0.12s ease;
}

.library-list-item:hover > .library-row-index {
  opacity: 0.5;
}

/* Gespiegelte linke Spalte: Nummer bleibt an der Thumbnail-Außenkante. */
.library-list-item--mirror > .library-row-index {
  right: 3px;
  left: auto;
}

@media (prefers-reduced-motion: reduce) {
  .library-row-index {
    transition: none;
  }
}
</style>
