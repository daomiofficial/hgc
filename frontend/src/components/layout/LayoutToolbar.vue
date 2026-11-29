<template>
  <div class="layout-toolbar-scroll full-height">
    <div class="layout-toolbar full-height">
      <!-- button - knowledge hub -->
      <ButtonLayoutLink
        v-if="$q.screen.gt.xs"
        to="/knowledge"
        :label="$q.screen.gt.sm ? $t('knowledge.home.title') : ''"
        :icon="$q.screen.gt.xs && $q.screen.lt.md ? 'mdi-telescope' : ''"
        class="layout-header-text"
      />

      <q-separator
        v-if="$q.screen.gt.xs"
        vertical
        inset
        class="q-my-lg"
      />

      <!-- button - about us -->
      <ButtonLayoutLink
        v-if="$q.screen.gt.sm"
        to="/about"
        :label="$t('navigation.aboutus.title')"
        class="layout-header-text"
      />

      <q-separator v-if="$q.screen.gt.sm" vertical inset class="q-my-lg"/>

      <!-- button - HOME -->
      <ButtonHome v-if="$q.screen.gt.xs" />

      <q-separator v-if="$q.screen.gt.xs" vertical inset class="q-my-lg"/>

      <!-- button - lifestyle tools -->
      <q-btn-dropdown
        flat
        dense
        stretch
        no-caps
        class="row layout-header-text"
        :class="$q.screen.lt.sm ? 'q-px-sm' : 'q-px-md'"
        content-class="lifestyle-tools-menu"
        label="LIFESTYLE TOOLS"
      >
        <q-list style="min-width: 240px">
          <!-- Storyline; mit Dev-Tools zusätzlich Questlines links daneben -->
          <div
            v-if="storylineTool"
            class="lifestyle-menu-top row items-stretch no-wrap"
          >
            <template v-if="storeConfig.settings.showDevTools && questlinesTool">
              <q-item
                clickable
                v-close-popup
                :to="questlinesTool.link"
                class="col"
              >
                <q-item-section avatar>
                  <q-icon
                    size="sm"
                    :name="questlinesTool.icon"
                  />
                </q-item-section>
                <q-item-section>
                  <q-item-label>{{ $t(questlinesTool.titleKey) }}</q-item-label>
                  <q-item-label
                    v-if="questlinesTool.summaryKey"
                    caption
                  >
                    {{ $t(questlinesTool.summaryKey) }}
                  </q-item-label>
                </q-item-section>
              </q-item>

              <q-separator vertical/>
            </template>

            <q-item
              clickable
              v-close-popup
              :to="storylineTool.link"
              class="col"
            >
              <q-item-section avatar>
                <q-icon
                  size="sm"
                  :name="storylineTool.icon"
                />
              </q-item-section>
              <q-item-section>
                <q-item-label>{{ $t(storylineTool.titleKey) }}</q-item-label>
                <q-item-label
                  v-if="storylineTool.summaryKey"
                  caption
                >
                  {{ $t(storylineTool.summaryKey) }}
                </q-item-label>
              </q-item-section>
            </q-item>
          </div>

          <!-- Fokus-Tripel: Awareness · Focus · Release als kompakter Zyklus -->
          <q-separator/>

          <div class="lifestyle-menu-cycle row items-center no-wrap">
            <q-btn
              flat
              dense
              no-caps
              class="toolbar-btn col lifestyle-menu-cycle__btn"
              color="primary"
              :label="$t('focusTriplet.tabs.awareness')"
              to="/open-awareness"
              v-close-popup
            />

            <q-icon
              name="mdi-sync"
              size="14px"
              class="lifestyle-menu-cycle__icon"
              aria-hidden="true"
            />

            <q-btn
              flat
              dense
              no-caps
              class="toolbar-btn col lifestyle-menu-cycle__btn"
              color="primary"
              :label="$t('focusTriplet.tabs.focus')"
              to="/focus"
              v-close-popup
            />

            <q-icon
              name="mdi-sync"
              size="14px"
              class="lifestyle-menu-cycle__icon"
              aria-hidden="true"
            />

            <q-btn
              flat
              dense
              no-caps
              class="toolbar-btn col lifestyle-menu-cycle__btn"
              color="primary"
              :label="$t('focusTriplet.tabs.release')"
              to="/release"
              v-close-popup
            />
          </div>

          <q-separator/>

          <template
            v-for="tool in menuTools"
            :key="tool.link"
          >
            <q-item
              clickable
              v-close-popup
              :to="tool.link"
            >
              <q-item-section v-if="tool.icon" side>
                <q-icon
                  size="sm"
                  :name="tool.icon"
                />
              </q-item-section>
              <q-item-section>
                <q-item-label>{{ $t(tool.titleKey) }}</q-item-label>
                <q-item-label
                  v-if="tool.summaryKey"
                  caption
                >
                  {{ $t(tool.summaryKey) }}
                </q-item-label>
              </q-item-section>
            </q-item>

            <q-separator v-if="tool.separatorAfter"/>
          </template>

          <q-separator/>

          <!-- Statistiken; mit Dev-Tools zusätzlich Quellen daneben -->
          <div
            v-if="statisticsTool"
            class="row items-stretch no-wrap"
          >
            <q-item
              clickable
              v-close-popup
              :to="statisticsTool.link"
              class="col"
            >
              <q-item-section side>
                <q-icon
                  size="sm"
                  :name="statisticsTool.icon"
                />
              </q-item-section>
              <q-item-section>
                <q-item-label>{{ $t(statisticsTool.titleKey) }}</q-item-label>
                <q-item-label
                  v-if="statisticsTool.summaryKey"
                  caption
                >
                  {{ $t(statisticsTool.summaryKey) }}
                </q-item-label>
              </q-item-section>
            </q-item>

            <template v-if="storeConfig.settings.showDevTools && sourcesTool">
              <q-separator vertical/>

              <q-item
                clickable
                v-close-popup
                :to="sourcesTool.link"
                class="col"
              >
                <q-item-section side>
                  <q-icon
                    size="sm"
                    :name="sourcesTool.icon"
                  />
                </q-item-section>
                <q-item-section>
                  <q-item-label>{{ $t(sourcesTool.titleKey) }}</q-item-label>
                  <q-item-label
                    v-if="sourcesTool.summaryKey"
                    caption
                  >
                    {{ $t(sourcesTool.summaryKey) }}
                  </q-item-label>
                </q-item-section>
              </q-item>
            </template>
          </div>

          <q-separator/>

          <!-- Bibliotheken: kurze Labels, volle Namen im Tooltip -->
          <div class="lifestyle-menu-libraries row items-center justify-start q-py-sm q-px-md">
            <q-btn
              flat
              dense
              no-caps
              class="toolbar-btn lifestyle-menu-btn"
              color="primary"
              icon="mdi-playlist-music"
              :label="$t('navigation.libraries.musicShort')"
              to="/music-library"
              v-close-popup
            >
              <q-tooltip>{{ $t('navigation.libraries.music') }}</q-tooltip>
            </q-btn>

            <q-btn
              flat
              dense
              no-caps
              class="toolbar-btn lifestyle-menu-btn"
              color="primary"
              icon="mdi-bookshelf"
              :label="$t('navigation.libraries.videoShort')"
              to="/video-library"
              v-close-popup
            >
              <q-tooltip>{{ $t('navigation.libraries.video') }}</q-tooltip>
            </q-btn>

            <q-space/>

            <!-- Menü-Einstellungen: User-View / Dev-Tools -->
            <q-btn
              flat
              dense
              size="sm"
              color="grey"
              icon="mdi-cog-outline"
              class="toolbar-btn lifestyle-menu-settings-btn"
              :aria-label="$t('navigation.devTools.aria')"
            >
              <q-tooltip>{{ $t('navigation.devTools.aria') }}</q-tooltip>

              <q-menu
                anchor="bottom right"
                self="top right"
              >
                <q-item
                  clickable
                  role="switch"
                  :aria-checked="storeConfig.settings.showDevTools"
                  @click="toggleShowDevTools"
                >
                  <q-item-section>
                    <q-item-label>{{ $t('navigation.devTools.title') }}</q-item-label>
                    <q-item-label caption>{{ $t('navigation.devTools.caption') }}</q-item-label>
                  </q-item-section>

                  <q-item-section side>
                    <q-toggle
                      v-model="storeConfig.settings.showDevTools"
                      dense
                      @click.stop
                      @update:model-value="storeConfig.saveStore()"
                    />
                  </q-item-section>
                </q-item>
              </q-menu>
            </q-btn>
          </div>
        </q-list>
      </q-btn-dropdown>

      <q-separator v-if="$q.screen.gt.sm" vertical inset class="q-my-lg"/>

      <!-- button - banana time -->
      <BananaTime v-if="$q.screen.gt.sm"/>
    </div>
  </div>
</template>

<script setup>
import {useQuasar} from 'quasar'
import ButtonLayoutLink from '@/components/button/ButtonLayoutLink.vue'
import BananaTime from '@/components/tools/BananaTime.vue'
import ButtonHome from '@/components/button/ButtonHome.vue'
import {lifestyleTools} from '@/data/lifestyleTools'
import {useStoreConfig} from '@/stores/storeConfig'

const $q = useQuasar()
const storeConfig = useStoreConfig()

// Video Library und Statistics leben im Menü-Fußbereich; Storyline und
// Questlines haben ihre eigene obere Zeile (Dev-Tools). Die zentrale Liste
// bleibt unverändert, damit ToolSwitcherSelect dieselben Tools behält.
const statisticsTool = lifestyleTools.find(
  tool => tool.link === '/statistics'
)

const storylineTool = lifestyleTools.find(
  tool => tool.link === '/storyline'
)

const questlinesTool = lifestyleTools.find(
  tool => tool.link === '/questlines'
)

// Quellen stehen nur mit Dev-Tools neben den Statistiken (wie Questlines).
const sourcesTool = {
  link: '/knowledge/sources',
  titleKey: 'navigation.tools.sources.title',
  summaryKey: 'navigation.tools.sources.summary',
  icon: 'mdi-book-open-page-variant-outline'
}

const menuTools = lifestyleTools.filter(tool => (
  tool.link !== '/statistics' &&
  tool.link !== '/video-library' &&
  tool.link !== '/storyline' &&
  tool.link !== '/questlines'
))

/**
 * Ganze Menüzeile schaltet die Dev-Tools (Header und Homepage teilen den Wert).
 */
function toggleShowDevTools() {
  storeConfig.settings.showDevTools = !storeConfig.settings.showDevTools
  storeConfig.saveStore()
}
</script>

<style>
/* region CUSTOM */

.layout-toolbar-scroll {
  min-width: 0;
  max-width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
}

.layout-toolbar-scroll::-webkit-scrollbar {
  display: none;
}

.layout-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  width: max-content;
}

/*
 * Fokus-Tripel im Lifestyle-Menü: drei kompakte Drittel-Buttons, dazwischen
 * ein kleines Zyklus-Icon. Bewusst ~2/3 der Höhe eines normalen Menü-Eintrags.
 */
.lifestyle-menu-cycle {
  gap: 2px;

  padding: 4px 8px;
}

.lifestyle-menu-cycle__btn {
  flex: 1 1 0;
  min-width: 0;
  height: 30px;
  min-height: 30px;
  padding: 0 4px;

  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}

.lifestyle-menu-cycle__icon {
  flex: none;

  color: var(--q-primary);
  opacity: 0.55;
}

/* Quasars Position-Engine löscht Inline-max-height und liest die Grenze aus
 * dem Stylesheet (dort 65vh). Deshalb hier als Klasse, mit !important, damit
 * das Menü fast die volle Viewporthöhe nutzen darf und intern scrollt. */
.lifestyle-tools-menu {
  max-height: calc(100vh - 8px) !important;
  overflow-y: auto;
}

/* Beschreibungen unter den Menü-Buttons: kleiner, kompakter, gedämpfter. */
.lifestyle-tools-menu .q-item__label--caption {
  font-size: 11px;
  line-height: 1.2;
  color: var(--q-grey-7, #757575);
  opacity: 0.75;
}

body.body--dark .lifestyle-tools-menu .q-item__label--caption {
  color: var(--q-grey-5, #9e9e9e);
}

/* Bibliotheks-Zeile (Musik, Videos, Einstellungen): Padding über q-pa-sm,
 * 8-px-Abstand zwischen den Buttons. */
.lifestyle-menu-libraries {
  gap: 8px;
}

/* Nur rechts vom Label etwas mehr Luft (Default dense = 4 px → 8 px). */
.lifestyle-menu-btn {
  padding-right: 8px;
}

/* Settings: quadratisch, gleicher Radius wie die Buttons links. */
.lifestyle-menu-settings-btn {
  min-width: 30px;
  min-height: 30px;
  padding: 0;

  border-radius: 4px;
}

/* Dev-Tools-Zahnrad neben Videos/Musik: bewusst grau, Hover/Klick kommt vom
 * q-btn-Standard (kein eigener Opacity-Deckel mehr). */


/* DESKTOP */
@media only screen and (min-width: 1024px) {
  .layout-header-text {
    line-height: 90%;
    /*
     * vmin allein skaliert mit der KLEINEREN Seite – im Hochformat eines
     * Tablets (z. B. iPad 1032×1376) ist das die Breite, dadurch wird die
     * Schrift so groß wie auf einem 1032px-Monitor und der Header läuft über.
     * min(2.5vmin, 1.6vw) deckelt zusätzlich über die Breite; der clamp
     * verhindert Extreme nach oben und unten.
     */
    font-size: clamp(14px, min(2.5vmin, 1.6vw), 28px);
    text-align: left;
    font-weight: 300;
  }
}

/* TABLET / MOBILE */
@media only screen and (max-width: 1024px) {
  .layout-header-text {
    line-height: 90%;
    font-size: 2vmin;
    text-align: left;
    font-weight: 300;
  }
}

/* endregion */
</style>
