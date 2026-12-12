<template>
  <q-list class="lifestyle-tools-menu-list">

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
                  class="lifestyle-menu-link__icon"
                  :class="{ 'lifestyle-menu-link__icon--active': isActiveLink(questlinesTool.link) }"
                  :name="questlinesTool.icon"
                />
              </q-item-section>
              <q-item-section>
                <q-item-label
                  class="lifestyle-menu-link__title"
                  :class="{ 'lifestyle-menu-link__title--active': isActiveLink(questlinesTool.link) }"
                >
                  {{ $t(questlinesTool.titleKey) }}
                </q-item-label>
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
                class="lifestyle-menu-link__icon"
                :class="{ 'lifestyle-menu-link__icon--active': isActiveLink(storylineTool.link) }"
                :name="storylineTool.icon"
              />
            </q-item-section>
            <q-item-section>
              <q-item-label
                class="lifestyle-menu-link__title"
                :class="{ 'lifestyle-menu-link__title--active': isActiveLink(storylineTool.link) }"
              >
                {{ $t(storylineTool.titleKey) }}
              </q-item-label>
              <q-item-label
                v-if="storylineTool.summaryKey"
                caption
              >
                {{ $t(storylineTool.summaryKey) }}
              </q-item-label>
            </q-item-section>
          </q-item>
        </div>

        <!-- Fokus-Tripel: Awareness · Focus · Release als kompakter Zyklus
             (nur im Dev-Modus; sonst bleibt genau ein Trenner übrig). -->
        <template v-if="storeConfig.settings.showDevTools">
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
        </template>

        <q-separator v-else/>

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
                class="lifestyle-menu-link__icon"
                :class="{ 'lifestyle-menu-link__icon--active': isActiveLink(statisticsTool.link) }"
                :name="statisticsTool.icon"
              />
            </q-item-section>
            <q-item-section>
              <q-item-label
                class="lifestyle-menu-link__title"
                :class="{ 'lifestyle-menu-link__title--active': isActiveLink(statisticsTool.link) }"
              >
                {{ $t(statisticsTool.titleKey) }}
              </q-item-label>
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
                  class="lifestyle-menu-link__icon"
                  :class="{ 'lifestyle-menu-link__icon--active': isActiveLink(sourcesTool.link) }"
                  :name="sourcesTool.icon"
                />
              </q-item-section>
              <q-item-section>
                <q-item-label
                  class="lifestyle-menu-link__title"
                  :class="{ 'lifestyle-menu-link__title--active': isActiveLink(sourcesTool.link) }"
                >
                  {{ $t(sourcesTool.titleKey) }}
                </q-item-label>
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
</template>

<script setup>
import {useRoute} from 'vue-router'

import {lifestyleTools} from '@/data/lifestyleTools'
import {useStoreConfig} from '@/stores/storeConfig'

const route = useRoute()
const storeConfig = useStoreConfig()

// Aktive Route → Primary, sonst Secondary (beides aus den Quasar-Variablen).
function isActiveLink(link) {
  return route.path === link
}

// Video Library und Statistics leben im Menü-Fußbereich; Storyline und
// Questlines haben ihre eigene obere Zeile (Dev-Tools).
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
/* Menü-Inhalte (Liste, Fokus-Zyklus, Footer, Captions). Global, weil
   Quasar Menüs/Dialoge nach body teleportiert und tiefe Quasar-Klassen
   (q-item__label--caption) sonst nicht erreichbar wären. */

.lifestyle-tools-menu-list {
  min-width: 240px;
}

/* Titel + Icons der vier Haupt-Links: Secondary, aktiv Primary. */
.lifestyle-menu-link__title,
.lifestyle-menu-link__icon {
  color: var(--q-secondary);
}

.lifestyle-menu-link__title--active,
.lifestyle-menu-link__icon--active {
  color: var(--q-primary);
}

/* Fokus-Tripel: drei kompakte Drittel-Buttons, dazwischen ein Zyklus-Icon. */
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

/* Beschreibungen: kleiner, kompakter, gedämpfter. */
.lifestyle-tools-menu-list .q-item__label--caption {
  font-size: 11px;
  line-height: 1.2;
  color: var(--q-grey-7, #757575);
  opacity: 0.75;
}

body.body--dark .lifestyle-tools-menu-list .q-item__label--caption {
  color: var(--q-grey-5, #9e9e9e);
}

/* Bibliotheks-Zeile (Musik, Videos, Einstellungen): 8-px-Abstand. */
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
</style>
