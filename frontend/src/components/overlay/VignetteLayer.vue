<!--
  Vignette-/Black-Layer – Teil der Belohnungs-Animationen.

  Szenischer Hintergrund für Level-Ups (dunkler Raum, damit das Gold leuchtet).
  Aufbau wie eine Reward-Animation: reine Optik, keine Daten, keine Buchung.

  • Liegt per Teleport neben dem App-Inhalt auf `body`.
  • Standardmäßig inaktiv (`active = false`), Ein-/Ausblenden über `v-if`.
  • Volle Fläche, kein Padding, schwarz.
  • z-index 1000: über der Seite, unter der Reward-Layer (9999) – das Level-Up
    erscheint dadurch sichtbar über dem Schwarz.

  Timing (bewusst linear, ohne Easing-Schwung):
  • Einfaden 250 ms
  • Ausfaden 1000 ms (der Elternteil schaltet 1 s vor Ende auf `active = false`)
-->
<template>
  <Teleport
    to="body"
    :disabled="within"
  >
    <Transition
      name="vignette-fade"
      appear
    >
      <div
        v-if="active"
        class="vignette-layer"
        :class="[
          `vignette-layer--design-${design}`,
          {
            'vignette-layer--within': within,
            'vignette-layer--over-header': overHeader
          }
        ]"
        role="presentation"
        :style="{'--vignette-fade-leave': `${fadeOut}ms`}"
        @click="emit('close')"
      >
        <q-btn
          class="toolbar-btn vignette-layer__close"
          flat
          round
          dense
          size="lg"
          icon="mdi-close"
          aria-label="Schließen"
          title="Schließen"
          @click.stop="emit('close')"
        />
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
defineProps({
  // true = Layer sichtbar (vom Elternteil gesteuert).
  active: {type: Boolean, default: false},

  // Design-Version: V1 = ausgelieferter Standard, V2+ = Testvarianten.
  design: {type: String, default: 'v1'},

  // true = im Container der Seite (Testbühne) statt global über allem.
  within: {type: Boolean, default: false},

  // true = Vollbild über dem Header (z-index 9990); false = darunter.
  overHeader: {type: Boolean, default: false},

  // Ausblenddauer in ms (Standard 1 s, VG5 nutzt 2 s).
  fadeOut: {type: Number, default: 1000}
})

const emit = defineEmits(['close'])
</script>

<style scoped>
.vignette-layer {
  position: fixed;
  inset: 0;
  z-index: 1000;

  padding: 0;

  background: #000;

  cursor: pointer;
}

/* Testbühne: im Container statt bildschirmfüllend, unter der Bühnen-Layer. */
.vignette-layer--within {
  position: absolute;
  z-index: 2;
}

.vignette-layer--over-header:not(.vignette-layer--within) {
  z-index: 9990;
}

/* Fade rein/schwarz raus – lineares Tempo, kein Schwung. */
.vignette-fade-enter-active {
  transition: opacity 250ms linear;
}

.vignette-fade-leave-active {
  transition: opacity var(--vignette-fade-leave, 1000ms) linear;
}

.vignette-fade-enter-from,
.vignette-fade-leave-to {
  opacity: 0;
}

/*
 * Stapelreihenfolge (bewusst): Seite < Vignette 1000 < Header/Banner 2000 <
 * Video-Fullscreen 3000 < Mini-Player 3400 < Audio 3500 < Questline-Bubble
 * 6000 < Reward-Layer 9999. Belohnungen und Level-Ups liegen damit sichtbar
 * über dem schwarzen Layer; der Layer blockiert nur die Seite darunter.
 */
.vignette-layer__close {
  position: absolute;
  top: 16px;
  right: 16px;

  background: transparent !important;
  border: 0 !important;
  box-shadow: none !important;

  color: #9e9e9e;
  opacity: 0.5;

  cursor: pointer;
}

.vignette-layer__close:hover {
  opacity: 0.9;
}

/*
 * Design-Versionen: V1 ist der ausgelieferte Standard (keine Zusatzregeln).
 * V2+ bekommen hier eigene Overrides, ohne V1 zu verändern.
 */
.vignette-layer--design-v2 {
  /* Platzhalter: Design V2 */
}
</style>
