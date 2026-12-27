<template>
  <!--
    PAGE-WRAPPER (Karte)

    Varianten (alle Defaults = bisheriges Verhalten, 38 Seiten bleiben unverändert):
      width="narrow"   max. 800 px, zentriert        (Default)
      width="full"     volle Breite
      :margin="false"  kein 16-px-Außenabstand (Karte stößt an den Viewport-Rand)
      appearance       Kartendarstellung:
                         auto      Dark = flach + Umriss, Light = elevated (Default)
                         plain     kein Rahmen, kein Schatten, transparent
                         outline   flach + Umriss
                         elevated  immer mit Schatten
                         parchment Papier-/Karten-Optik (beige, wie WorldPeaceMap)
      no-header        unterdrückt einen direkt eingehängten `WrapperHeader`

    Der Außenabstand ist Wrapper-Padding, kein CSS-`margin`: So kann die Karte
    nie breiter als der Viewport werden. Unter 800 px ist er ohnehin 0.

    Kanonische Variante für randlose Seiten (z. B. `/music`):
      <WrapperCard width="full" :margin="false" appearance="plain">
  -->
  <div
    class="wrapper-card row flex-center"
    :class="[
      `wrapper-card--${width}`,
      { 'wrapper-card--no-margin': !margin },
      { 'wrapper-card--mobile-full': mobileFull }
    ]"
    :style="wrapperStyle"
  >
    <q-card
      :flat="cardFlags.flat"
      :bordered="cardFlags.bordered"
      :square="square"
      class="full-width wrapper-card__card"
      :class="{
        'wrapper-card__card--plain': appearance === 'plain',
        'wrapper-card__card--parchment': appearance === 'parchment' ||
          appearance === 'parchment-dark',
        'wrapper-card__card--parchment-dark': appearance === 'parchment-dark',
        'wrapper-card__card--soft': soft
      }"
    >
      <slot/>
    </q-card>
  </div>
</template>

<script setup>
import {computed, onBeforeUnmount, onMounted, provide, ref} from 'vue'
import {debounce, useQuasar} from 'quasar'
import {useRoute} from 'vue-router'

import {contentMaxWidth} from '@/utils/layoutUtils'
import {overlayBottomSpace} from '@/composables/useOverlayLayer'
import {NARRATOR_PADDING_EXCLUDED_ROUTES} from '@/composables/usePageBottomSpace'

const props = defineProps({
  // 'narrow' = 800 px (bisheriges Verhalten), 'full' = volle Breite
  width: {
    type: String,
    default: 'narrow',
    validator: value => ['narrow', 'full'].includes(value)
  },

  // Außenabstand zum Viewport-Rand (16 px); unter 800 px immer 0
  margin: {
    type: Boolean,
    default: true
  },

  // Unter 600 px randlose Vollbild-Karte (kein Wrapper-Padding, kein Rahmen,
  // keine Rundung, kein Schatten) für Library-/Quellen-Seiten.
  mobileFull: {
    type: Boolean,
    default: false
  },

  // Kartendarstellung; Default reproduziert die bisherige Dark/Light-Logik
  appearance: {
    type: String,
    default: 'auto',
    validator: value =>
      ['auto', 'plain', 'outline', 'elevated', 'parchment', 'parchment-dark'].includes(value)
  },

  /*
   * Weiches Panel (wie die Music-Panels): abgerundete Ecken + dezenter
   * Primär-Tint. EINE Quelle für Radius/Hintergrund, damit alle Seiten
   * identisch aussehen. Unabhängig von `appearance` nutzbar.
   */
  soft: {
    type: Boolean,
    default: false
  },

  /*
   * Freiraum am Seitenende: Höhe des aktuell offenen Overlays (Narrator
   * Peek/groß, Audio-Player, künftige Overlay-Dialoge) aus `useOverlayLayer`.
   * Abschaltbar für Seiten, bei denen Overlays über dem Inhalt liegen.
   */
  overlaySpace: {
    type: Boolean,
    default: true
  },

  // Zusätzlicher fester Freiraum in px (z. B. für Seiten-Footer).
  bottomSpace: {
    type: Number,
    default: 0
  },

  /*
   * Unterdrückt einen direkt eingehängten `WrapperHeader` (Titel, Actions,
   * Reveal-Menü). Der Header ist eine eigene Komponente und kein Teil des
   * Wrappers – er liest das Flag per provide/inject und rendert sich dann
   * gar nicht (kein `display: none`, keine toten Buttons).
   */
  noHeader: {
    type: Boolean,
    default: false
  }
})

// Siehe `noHeader`: WrapperHeader entscheidet selbst, ob er sich rendert.
provide('wrapperCardNoHeader', computed(() => props.noHeader))

const $q = useQuasar()

// Fensterbreite entscheidet, ob überhaupt ein Außenabstand greift.
const windowWidth = ref(window.innerWidth)

const hasMargin = computed(
  () => props.margin && windowWidth.value >= contentMaxWidth
)

// Ohne Abstand liegt die Karte am Rand → keine abgerundeten Ecken.
const square = computed(() => !hasMargin.value)

// Freiraum unten: exakt die Höhe des größten offenen Overlays (Narrator
// Peek/groß, Audio-Player, …) plus optionaler Seiten-Extra-Raum. Der Wert
// wird animiert, wenn der Overlay seine Größe ändert.
const route = useRoute()

const bottomSpace = computed(() => {
  const extra = Number(props.bottomSpace) || 0

  if (!props.overlaySpace || NARRATOR_PADDING_EXCLUDED_ROUTES.has(route.path)) {
    return extra
  }

  return extra + overlayBottomSpace.value
})

const wrapperStyle = computed(() => {
  const edge = hasMargin.value ? 16 : 0

  return {
    '--wrapper-edge-padding': `${edge}px`,
    '--wrapper-padding-bottom': `${edge + bottomSpace.value}px`
  }
})

const cardFlags = computed(() => {
  switch (props.appearance) {
    case 'plain':
      return {flat: true, bordered: false}
    case 'outline':
      return {flat: true, bordered: true}
    case 'parchment':
    case 'parchment-dark':
      // Rahmen und Papierkante zeichnet die eigene CSS-Regel.
      return {flat: true, bordered: false}
    case 'elevated':
      return {flat: false, bordered: false}
    default:
      return {flat: $q.dark.isActive, bordered: $q.dark.isActive}
  }
})

const updateWindowWidth = debounce(() => {
  windowWidth.value = window.innerWidth
}, 100)

// region LIFECYCLE HOOKS

onMounted(() => {
  window.addEventListener('resize', updateWindowWidth)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateWindowWidth)
  updateWindowWidth.cancel?.()
})

// endregion
</script>

<style scoped>
.wrapper-card {
  --wrapper-edge-padding: 16px;
  --wrapper-padding-bottom: 16px;

  padding: 16px;
  padding-bottom: var(--wrapper-padding-bottom);

  /* Narrator-/Player-Freiraum unten weich nachziehen. */
  transition: padding-bottom 0.25s ease;
}

/*
 * Mehrere Karten auf einer Seite (z. B. Library-Karte + In-Page-Player):
 * Der Overlay-/Audio-Player-Freiraum gehört nur unter die letzte Karte,
 * nicht als Abstand zwischen den Karten.
 */
.wrapper-card:has(~ .wrapper-card) {
  padding-bottom: var(--wrapper-edge-padding);
}

.wrapper-card--no-margin {
  padding-top: 0;
  padding-right: 0;
  padding-left: 0;
  padding-bottom: var(--wrapper-padding-bottom);
}

/* Default: 800-px-Karte, zentriert (bisheriges Verhalten). */
.wrapper-card--narrow .wrapper-card__card {
  max-width: 800px;
}

/* Volle Breite: nur durch den Wrapper-Außenabstand begrenzt. */
.wrapper-card--full .wrapper-card__card {
  max-width: none;
}

/* `plain` = kein Karten-Look: zusätzlich transparenter Hintergrund. */
.wrapper-card__card--plain {
  background: transparent;
}

/* `soft` = weiches Panel wie auf der Music-Page: eine Quelle für Radius
   und Tint. Steht nach `--plain`, damit der Tint gewinnt. */
.wrapper-card__card--soft {
  border-radius: 18px;

  background: color-mix(in srgb, var(--q-primary) 6%, transparent);
}

/*
 * `parchment` = Papier-/Karten-Optik wie die WorldPeaceMap-Dialoge:
 * beige-bräunlicher Verlauf, harte Kartenkante, gestrichelte Innenkante,
 * ein paar vergilbte Flecken. Steht nach `plain`/`soft`, damit die Optik
 * gewinnt. Inhalte erben bewusst die braune Textfarbe.
 */
.wrapper-card__card--parchment {
  position: relative;

  color: #3d2a16;

  font-family: var(--hgc-parchment-font, Georgia, 'Times New Roman', serif);
  line-height: 1.5;

  background:
    radial-gradient(
      circle at 18% 12%,
      rgba(255, 255, 255, 0.35),
      transparent 38%
    ),
    radial-gradient(
      ellipse at 82% 24%,
      rgba(150, 100, 35, 0.14),
      transparent 52%
    ),
    radial-gradient(
      ellipse at 30% 88%,
      rgba(135, 90, 30, 0.18),
      transparent 58%
    ),
    radial-gradient(
      ellipse at center,
      #f4dfaa 0%,
      #e8c987 70%,
      #d5b36c 100%
    );
  /* Fester Fallback: `.q-dark` (Quasar) setzt sonst eine dunkle Fläche. */
  background-color: #e8c987;

  border: 2px solid #76552d;
  border-radius: 2px;

  outline: 1px solid rgba(90, 55, 20, 0.35);
  outline-offset: 3px;

  box-shadow:
    3px 4px 12px rgba(40, 25, 10, 0.45),
    inset 0 0 16px rgba(90, 55, 20, 0.18);
}

/* Gestrichelte "Kartenkante" innen. */
.wrapper-card__card--parchment::before {
  content: '';

  position: absolute;
  inset: 5px;

  border: 1px dashed rgba(90, 55, 20, 0.3);
  border-radius: 1px;

  pointer-events: none;
}

/* Vergilbte Stellen – sehr dezent, damit Text lesbar bleibt. */
.wrapper-card__card--parchment::after {
  content: '';

  position: absolute;
  inset: 0;

  pointer-events: none;
  mix-blend-mode: multiply;

  background:
    radial-gradient(
      ellipse at 8% 92%,
      rgba(120, 80, 25, 0.1),
      transparent 26%
    ),
    radial-gradient(
      ellipse at 95% 8%,
      rgba(120, 80, 25, 0.08),
      transparent 22%
    );
}

/* Titel in Buchschrift (nur der Seitenkopf, nicht der ganze Inhalt). */
.wrapper-card__card--parchment :deep(.wrapper-header-title) {
  letter-spacing: 0.5px;
}

/*
 * `parchment-dark`: gealtertes, dunkles Papier. Gleiche Kanten-Idee wie
 * `parchment`, aber dunkle Fläche + helle Tinte, damit es im Dark Mode
 * nicht wie ein weißes Blatt wirkt.
 */
.wrapper-card__card--parchment-dark {
  color: #f2e6c8;

  background:
    radial-gradient(
      circle at 18% 12%,
      rgba(255, 240, 210, 0.06),
      transparent 38%
    ),
    radial-gradient(
      ellipse at 82% 24%,
      rgba(120, 85, 40, 0.25),
      transparent 52%
    ),
    radial-gradient(
      ellipse at center,
      #4b3a25 0%,
      #3f301d 65%,
      #332617 100%
    );
  background-color: #3f301d;

  border-color: #6b5334;

  outline-color: rgba(232, 214, 180, 0.18);

  box-shadow:
    3px 4px 14px rgba(0, 0, 0, 0.55),
    inset 0 0 18px rgba(0, 0, 0, 0.45);
}

.wrapper-card__card--parchment-dark::before {
  border-color: rgba(232, 214, 180, 0.16);
}

.wrapper-card__card--parchment-dark::after {
  mix-blend-mode: screen;

  background:
    radial-gradient(
      ellipse at 8% 92%,
      rgba(200, 160, 90, 0.06),
      transparent 26%
    ),
    radial-gradient(
      ellipse at 95% 8%,
      rgba(200, 160, 90, 0.05),
      transparent 22%
    );
}

.wrapper-card__card--parchment-dark :deep(.q-item) {
  color: inherit;
}

/*
 * Papier-Designs sind vom Dark Mode ENTKOPPELT: Quasar setzt auf jeder Karte
 * im Dark Mode `.q-card--dark` (dunkle Fläche). Hier gewinnt bewusst das
 * Papier – die Wahl „Pergament" gilt unabhängig von Light/Dark.
 */
body.body--dark .wrapper-card__card--parchment.q-card--dark {
  color: #3d2a16;

  background:
    radial-gradient(
      circle at 18% 12%,
      rgba(255, 255, 255, 0.35),
      transparent 38%
    ),
    radial-gradient(
      ellipse at 82% 24%,
      rgba(150, 100, 35, 0.14),
      transparent 52%
    ),
    radial-gradient(
      ellipse at 30% 88%,
      rgba(135, 90, 30, 0.18),
      transparent 58%
    ),
    radial-gradient(
      ellipse at center,
      #f4dfaa 0%,
      #e8c987 70%,
      #d5b36c 100%
    );
  background-color: #e8c987;

  border-color: #76552d;
}

body.body--dark .wrapper-card__card--parchment-dark.q-card--dark {
  color: #f2e6c8;

  background:
    radial-gradient(
      circle at 18% 12%,
      rgba(255, 240, 210, 0.06),
      transparent 38%
    ),
    radial-gradient(
      ellipse at 82% 24%,
      rgba(120, 85, 40, 0.25),
      transparent 52%
    ),
    radial-gradient(
      ellipse at center,
      #4b3a25 0%,
      #3f301d 65%,
      #332617 100%
    );
  background-color: #3f301d;

  border-color: #6b5334;
}

/*
 * Quasar setzt `.q-item--dark` im Dark Mode auf weiße Schrift. Auf der
 * Pappe gilt stattdessen die braune Kartenschrift – auch für Titel und
 * Captions der SortableList.
 */
.wrapper-card__card--parchment :deep(.q-item) {
  color: #3d2a16;
}

/* Trenner statt Grau in Braun, damit die Papieroptik durchgeht. */
.wrapper-card__card--parchment :deep(.q-separator) {
  background: rgba(90, 55, 20, 0.35);
}

/*
 * Kopf-Trenner: dockt links/rechts genau an die gestrichelte Papierkante
 * an (die liegt bei `inset: 5px`) und nutzt dieselbe Farbe/Deckkraft wie
 * die seitlichen Linien (`rgba(90, 55, 20, 0.3)`).
 */
.wrapper-card__card--parchment :deep(.wrapper-header + .q-separator) {
  margin: 0 5px;

  background: none;
  border-top: 1px dashed rgba(90, 55, 20, 0.3);
}

/*
 * Braun statt Primary für Links, Icons und Abschnittstitel (alle drei
 * laufen in Quasar über `.text-primary`). Flaechen mit `bg-primary`
 * bleiben bewusst beim App-Primary – das ist der einzige Akzent.
 */
.wrapper-card__card--parchment :deep(.text-primary) {
  color: #76552d;
}

.wrapper-card__card--parchment :deep(a) {
  color: #76552d;
  text-decoration: underline;
}

/*
 * `modern` (= plain + soft): alle Trenner wie der Kopf-Trenner – eingerückt
 * (16 px) und als sehr feine Primary-Linie, die zu den Rändern ausläuft.
 * Dadurch wirken Kopf- und Abschnittstrenner identisch statt als graue Stege.
 */
.wrapper-card__card--plain.wrapper-card__card--soft
  :deep(.q-separator) {
  height: 1px;
  margin: 0 16px;

  background: linear-gradient(
    to right,
    transparent,
    color-mix(in srgb, var(--q-primary) 32%, transparent),
    transparent
  );
}

/*
 * Sub-Header (`WrapperInlineHeader`) starten links und faden nach rechts
 * aus – der Kopf-Trenner bleibt mittig auslaufend. Der Titel bekommt
 * denselben 16-px-Versatz wie die Linien, damit er zwischen ihnen sitzt
 * statt links daneben zu stehen.
 */
.wrapper-card__card--plain.wrapper-card__card--soft
  :deep(.wrapper-inline-header .q-separator) {
  background: linear-gradient(
    to right,
    color-mix(in srgb, var(--q-primary) 32%, transparent),
    transparent
  );
}

.wrapper-card__card--plain.wrapper-card__card--soft
  :deep(.wrapper-inline-header .text-h6) {
  width: fit-content;
  max-width: 100%;

  padding-left: 32px;

  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;

  /* Gradient-Fade diagonal aus der oberen linken Ecke über den Titeltext. */
  background-image: linear-gradient(
    115deg,
    var(--q-primary),
    color-mix(in srgb, var(--q-primary) 50%, transparent)
  );
  -webkit-background-clip: text;
  background-clip: text;

  color: transparent;
  -webkit-text-fill-color: transparent;
}

.wrapper-card__card--plain.wrapper-card__card--soft {
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

/*
 * `modern`: ruhigere Typografie (Paket A) – etwas mehr Luft, Gewicht 400
 * statt 300, kein reines Weiß (color-mix statt fester Farbe, damit Light
 * Mode mitgeht), Lesebreite gedeckelt. Gilt nur für plain + soft.
 */
.wrapper-card__card--plain.wrapper-card__card--soft
  :deep(.wrapper-header-title) {
  font-weight: 600;
  letter-spacing: 0.01em;
  text-wrap: balance;

  /*
   * Spiegel des Inline-Header-Gradients: Licht kommt hier von rechts
   * unten (295deg), damit Seitenkopf und Abschnittstitel sich leicht
   * unterscheiden, aber dieselbe Farbfamilie bleiben.
   */
  background-image: linear-gradient(
    295deg,
    var(--q-primary),
    color-mix(in srgb, var(--q-primary) 50%, transparent)
  );
  -webkit-background-clip: text;
  background-clip: text;

  color: transparent;
  -webkit-text-fill-color: transparent;
}

.wrapper-card__card--plain.wrapper-card__card--soft
  :deep(.text-body2) {
  max-width: 68ch;

  font-size: 14px;
  font-weight: 400;
  line-height: 1.6;
  letter-spacing: 0.1px;

  color: color-mix(in srgb, currentColor 88%, transparent);

  text-wrap: pretty;
}

/* Lead: der erste Textblock direkt unter dem Seitenkopf. */
.wrapper-card__card--plain.wrapper-card__card--soft
  :deep(.wrapper-header + .q-separator + .wrapper-text-block) {
  font-size: 15px;
  line-height: 1.55;

  color: color-mix(in srgb, currentColor 82%, transparent);
}

.wrapper-card__card--plain.wrapper-card__card--soft
  :deep(.q-item__label--caption) {
  font-size: 12px;
  color: color-mix(in srgb, currentColor 60%, transparent);
}

/* Sehr dezenter Tiefen-Schatten im Dark Mode nimmt dem Weiß die Schärfe. */
body.body--dark .wrapper-card__card--plain.wrapper-card__card--soft
  :deep(.text-body2),
body.body--dark .wrapper-card__card--plain.wrapper-card__card--soft
  :deep(.sortable-list__item .q-item__label) {
  text-shadow: 0 1px 1px rgba(0, 0, 0, 0.22);
}

.wrapper-card__card--plain.wrapper-card__card--soft
  :deep(.sortable-list__header-label) {
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  opacity: 0.6;
}

.wrapper-card__card--plain.wrapper-card__card--soft
  :deep(.sortable-list__item .q-item__label:not(.q-item__label--caption)) {
  font-size: 14px;
  font-weight: 500;
  letter-spacing: 0.01em;

  color: color-mix(in srgb, currentColor 90%, transparent);
}

.wrapper-card__card--plain.wrapper-card__card--soft
  :deep(.sortable-list__drag) {
  opacity: 0.45;
}

.wrapper-card__card--plain.wrapper-card__card--soft
  :deep(.sortable-list__empty) {
  font-size: 13px;
  color: color-mix(in srgb, currentColor 55%, transparent);
}

/*
 * Scrollbalken der Liste: schmal und in zartem Primary statt System-Grau.
 * Gilt für interne Listen-Scrolls (max-height); Firefox + WebKit.
 */
.wrapper-card__card--plain.wrapper-card__card--soft
  :deep(.sortable-list__items) {
  scrollbar-width: thin;
  scrollbar-color:
    color-mix(in srgb, var(--q-primary) 28%, transparent)
    transparent;
}

.wrapper-card__card--plain.wrapper-card__card--soft
  :deep(.sortable-list__items::-webkit-scrollbar) {
  width: 6px;
  height: 6px;
}

.wrapper-card__card--plain.wrapper-card__card--soft
  :deep(.sortable-list__items::-webkit-scrollbar-track) {
  background: transparent;
}

.wrapper-card__card--plain.wrapper-card__card--soft
  :deep(.sortable-list__items::-webkit-scrollbar-thumb) {
  background: color-mix(in srgb, var(--q-primary) 28%, transparent);
  border-radius: 999px;
}

.wrapper-card__card--plain.wrapper-card__card--soft
  :deep(.sortable-list__items::-webkit-scrollbar-thumb:hover) {
  background: color-mix(in srgb, var(--q-primary) 45%, transparent);
}

@media (max-width: 799px) {
  .wrapper-card {
    padding: 0;
    padding-bottom: var(--wrapper-padding-bottom);
  }
}

@media (max-width: 599.98px) {
  .wrapper-card--mobile-full {
    align-items: stretch;

    min-height: calc(100dvh - 44px);
    padding: 0;
    padding-bottom: var(--wrapper-padding-bottom);
  }

  .wrapper-card--mobile-full .wrapper-card__card {
    width: 100%;
    max-width: none !important;
    min-height: 100%;
    margin: 0;

    border: 0 !important;
    border-radius: 0 !important;
    box-shadow: none !important;
  }
}
</style>
