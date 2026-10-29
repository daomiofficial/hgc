<template>
  <!--
    QUICK MENU (CORNER GRIP)

    Kleiner Griff oben rechts statt einer Nase am Seitenrand.
    Sichtbar nur im App-Modus (Header ausgeblendet) – dann ist er der Zugang
    zu Header und Werkzeugwechsel, ohne den vollen Header einzublenden.

    Inhalt:
    1. Header anzeigen
    2. Schalter "Header beim Scrollen ausblenden"
    3. Werkzeug-Auswahl (dieselbe Liste wie "LIFESTYLE TOOLS")
  -->
  <transition name="quick-handle">
    <div
      v-if="showHandle"
      class="quick-handle"
    >
      <button
        type="button"
        class="quick-handle__btn"
        aria-label="Mehr"
        @click="menuOpen = !menuOpen"
      >
        <q-icon name="mdi-drag-vertical" size="16px"/>

        <q-tooltip anchor="bottom middle" self="top middle" :offset="[0, 4]">
          Mehr
        </q-tooltip>

        <q-menu
          v-model="menuOpen"
          no-parent-event
          anchor="bottom right"
          self="top right"
          :offset="[0, 6]"
        >
          <q-list style="min-width: 260px">
            <!-- HEADER EXPLIZIT ANFRAGEN -->
            <q-item
              clickable
              dense
              @click="onShowHeader"
            >
              <q-item-section side>
                <q-icon name="mdi-chevron-double-up"/>
              </q-item-section>

              <q-item-section>
                Header anzeigen
              </q-item-section>
            </q-item>

            <q-item class="q-pb-sm">
              <q-select
                :model-value="currentToolLink"
                :options="lifestyleTools"
                option-label="title"
                option-value="link"
                emit-value
                map-options
                options-dense
                dense
                borderless
                class="full-width quick-handle__select"
                placeholder="Seite wechseln"
                aria-label="Seite wechseln"
                @update:model-value="onSelectTool"
              >
                <template #option="scope">
                  <q-item v-bind="scope.itemProps">
                    <q-item-section v-if="scope.opt.icon" side>
                      <q-icon :name="scope.opt.icon"/>
                    </q-item-section>

                    <q-item-section>
                      <q-item-label>{{ scope.opt.title }}</q-item-label>
                    </q-item-section>
                  </q-item>
                </template>
              </q-select>
            </q-item>
          </q-list>
        </q-menu>
      </button>
    </div>
  </transition>
</template>

<script setup>
import {computed, ref} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import {storeToRefs} from 'pinia'

import {useStoreConfig} from '@/stores/storeConfig'
import {useLayoutHeaderStore} from '@/stores/layoutHeaderStore'
import {lifestyleTools} from '@/data/lifestyleTools'

// region VARIABLES

const $router = useRouter()
const $route = useRoute()

const storeConfig = useStoreConfig()
const layoutHeaderStore = useLayoutHeaderStore()
const {headerVisible} = storeToRefs(layoutHeaderStore)

const menuOpen = ref(false)

// Griff nur zeigen, wenn das Ausblenden aktiv ist und der Header weg ist.
const showHandle = computed(
  () => storeConfig.settings.revealLayoutHeader && !headerVisible.value
)

// Aktuelle Seite in der Auswahl vorbelegen (leer, wenn keine Tool-Seite).
const currentToolLink = computed(() => {
  const match = lifestyleTools.find(tool => $route.path === tool.link)

  return match ? match.link : ''
})

// endregion

// region FUNCTIONS

function onShowHeader() {
  menuOpen.value = false
  layoutHeaderStore.revealHeader()
}

function onSelectTool(link) {
  menuOpen.value = false

  if (!link || link === $route.path) return

  $router.push(link)
}

// endregion
</script>

<style scoped lang="scss">
.quick-handle {
  position: fixed;
  top: 6px;
  right: 6px;
  z-index: 1900;
}

/*
 * Bewusst unscheinbar: kein Hintergrund, kein Rahmen, keine Erhebung.
 * Nur der Griff-Umriss bleibt – erst bei Hover/Fokus wird er deutlich.
 */
.quick-handle__btn {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 22px;
  height: 22px;
  padding: 0;

  background: transparent;
  border: none;
  border-radius: 6px;
  box-shadow: none;
  color: inherit;
  opacity: 0.35;
  cursor: pointer;

  transition: opacity 0.2s ease;
}

.quick-handle__btn:hover,
.quick-handle__btn:focus-visible {
  opacity: 0.9;
}

.quick-handle__btn:focus-visible {
  outline: none;
}

.quick-handle-enter-active,
.quick-handle-leave-active {
  transition: opacity 0.2s ease;
}

.quick-handle-enter-from,
.quick-handle-leave-to {
  opacity: 0;
}

/*
 * Auswahl-Feld im Stil der Skilltree-Toolbar: bewusst ohne Rahmen,
 * neutrale Fläche, fester 36px-Rhythmus.
 */
.quick-handle__select {
  background: #f5f5f5;
  border: 0;
  border-radius: 8px;

  :deep(.q-field__control) {
    height: 36px;
    min-height: 36px;
    padding: 0 10px;
  }

  :deep(.q-field__native) {
    color: #222;
    font-size: 14px;
  }

  :deep(.q-field__append) {
    height: 36px;
    padding-left: 4px;
  }
}

/*
 * Im Dark Mode bewusst nur eine Spur heller als die Menü-Fläche:
 * gerade so viel, dass man das Feld als Feld erkennt, ohne dass es
 * als eigener Kasten wirkt. Transluzent, damit es auf jeder
 * Menü-Hintergrundfarbe funktioniert.
 */
body.body--dark .quick-handle__select {
  background: rgba(255, 255, 255, 0.07);

  :deep(.q-field__native) {
    color: #f0f0f0;
  }

  :deep(.q-field__append) {
    color: #f0f0f0;
  }
}
</style>
