<template>
  <!--
    Abdunklung außerhalb des aktiven Kapitels (Shadow-of-War-Effekt).

    Die Node ist nur eine Fläche: Die Page schneidet sie so zu, dass genau
    das aktive Band ausgespart bleibt. Deshalb je Seite eine Node statt
    eines Masken-Ausschnitts — so liegt die Kante exakt auf der
    Kapitelgrenze und nicht auf einer Pixel-Schätzung.
  -->
  <div
    class="world-peace-chapter-dim"
    :class="[
      `world-peace-chapter-dim--${data.orientation}`,
      `world-peace-chapter-dim--${data.edge}`
    ]"
    aria-hidden="true"
  />
</template>

<script setup>
defineProps({
  data: {
    type: Object,
    required: true
  }
})
</script>

<style scoped lang="scss">
.world-peace-chapter-dim {
  // Wie beim Band: Vue Flow setzt die Größe am Wrapper, nicht am Root.
  width: 100%;
  height: 100%;

  pointer-events: none;

  // Bewusst kein reines Schwarz — ein warmes Braun bleibt in der Palette
  // und lässt die Karte wie Pergament im Schatten wirken.
  --dim: rgba(30, 18, 7, 0.62);

  animation: world-peace-chapter-dim-in 0.22s ease both;
}

// Die Kante zum aktiven Band wird weich ausgeblendet, sonst wirkt die
// Abdunklung wie ein aufgeklebtes Rechteck.

.world-peace-chapter-dim--horizontal.world-peace-chapter-dim--before {
  background: linear-gradient(
    to bottom,
    var(--dim) 0,
    var(--dim) calc(100% - 18px),
    transparent 100%
  );
}

.world-peace-chapter-dim--horizontal.world-peace-chapter-dim--after {
  background: linear-gradient(
    to bottom,
    transparent 0,
    var(--dim) 18px,
    var(--dim) 100%
  );
}

.world-peace-chapter-dim--vertical.world-peace-chapter-dim--before {
  background: linear-gradient(
    to right,
    var(--dim) 0,
    var(--dim) calc(100% - 18px),
    transparent 100%
  );
}

.world-peace-chapter-dim--vertical.world-peace-chapter-dim--after {
  background: linear-gradient(
    to right,
    transparent 0,
    var(--dim) 18px,
    var(--dim) 100%
  );
}

@keyframes world-peace-chapter-dim-in {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .world-peace-chapter-dim {
    animation: none;
  }
}
</style>
