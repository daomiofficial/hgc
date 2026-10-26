<template>
  <!--
    Kapitel-Band im Vue Flow.

    Der Node ist bewusst nicht interaktiv: Er liegt als Fläche hinter den
    Stationen und soll weder Klicks noch Panning abfangen. Die Navigation
    läuft über die Kapitel-Leiste am rechten Bildschirmrand.
  -->
  <div
    class="world-peace-chapter-area"
    :class="[
      `world-peace-chapter-area--${data.orientation}`,
      {'world-peace-chapter-area--active': data.active}
    ]"
    :style="{'--accent': data.accent}"
    aria-hidden="true"
  >
    <div class="world-peace-chapter-area__label">
      <span class="world-peace-chapter-area__number">{{ data.number }}</span>
      <span class="world-peace-chapter-area__divider">·</span>
      <span class="world-peace-chapter-area__name">{{ data.label }}</span>
    </div>
  </div>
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
.world-peace-chapter-area {
  display: flex;
  align-items: center;

  // Ohne diese beiden Zeilen ist das Band nur so hoch wie seine Beschriftung:
  // Vue Flow setzt die Größe am Wrapper, nicht am Komponenten-Root. Dann
  // wirken die Bänder ungleich, weil jedes Label unterschiedlich lang ist.
  width: 100%;
  height: 100%;

  box-sizing: border-box;

  pointer-events: none;

  background: color-mix(in srgb, var(--accent) 5%, transparent);

  transition: background-color 0.2s ease;

  font-family: Georgia, 'Times New Roman', serif;
}

.world-peace-chapter-area--active {
  background: color-mix(in srgb, var(--accent) 10%, transparent);
}

// Band quer zur Route (Karte um 270° gedreht): Kapitelanfang liegt unten.
.world-peace-chapter-area--horizontal {
  padding-left: 14px;

  border-bottom: 2px dashed color-mix(in srgb, var(--accent) 55%, transparent);
}

.world-peace-chapter-area--horizontal.world-peace-chapter-area--active {
  border-bottom-style: solid;
}

// Band längs zur Route (Karte ungedreht): Kapitelanfang liegt links.
.world-peace-chapter-area--vertical {
  align-items: flex-start;

  padding: 14px;

  border-left: 2px dashed color-mix(in srgb, var(--accent) 55%, transparent);
}

.world-peace-chapter-area--vertical.world-peace-chapter-area--active {
  border-left-style: solid;
}

.world-peace-chapter-area__label {
  display: inline-flex;
  align-items: center;
  gap: 0;

  color: var(--accent);

  font-size: 22px;
  font-weight: bold;

  text-transform: uppercase;
  letter-spacing: 4px;

  opacity: 0.65;

  text-shadow:
    0 1px 2px rgba(244, 223, 170, 0.9),
    0 0 6px rgba(244, 223, 170, 0.7);

  transition: opacity 0.2s ease;
}

.world-peace-chapter-area--active .world-peace-chapter-area__label {
  opacity: 1;
}

.world-peace-chapter-area__number {
  font-size: 28px;
  letter-spacing: 2px;
}

.world-peace-chapter-area__divider {
  margin: 0 10px;
  opacity: 0.6;
}

// Hochkant lesbar: von unten nach oben, wie die Route.
.world-peace-chapter-area--horizontal .world-peace-chapter-area__label {
  writing-mode: vertical-rl;

  transform: rotate(180deg);
}

.world-peace-chapter-area--horizontal .world-peace-chapter-area__divider {
  margin: 10px 0;
}
</style>
