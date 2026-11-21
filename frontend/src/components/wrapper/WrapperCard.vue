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
      { 'wrapper-card--no-margin': !margin }
    ]"
  >
    <q-card
      :flat="cardFlags.flat"
      :bordered="cardFlags.bordered"
      :square="square"
      class="full-width wrapper-card__card"
      :class="{
        'wrapper-card__card--plain': appearance === 'plain',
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

import {contentMaxWidth} from '@/utils/layoutUtils'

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

  // Kartendarstellung; Default reproduziert die bisherige Dark/Light-Logik
  appearance: {
    type: String,
    default: 'auto',
    validator: value =>
      ['auto', 'plain', 'outline', 'elevated'].includes(value)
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

const cardFlags = computed(() => {
  switch (props.appearance) {
    case 'plain':
      return {flat: true, bordered: false}
    case 'outline':
      return {flat: true, bordered: true}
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
  padding: 16px;
}

.wrapper-card--no-margin {
  padding: 0;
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

@media (max-width: 799px) {
  .wrapper-card {
    padding: 0;
  }
}
</style>
