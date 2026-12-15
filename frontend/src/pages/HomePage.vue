<template>
  <q-page>
    <wrapper-card>
      <wrapper-header :title="$t('global.title.theHgcProjects')"/>
      <q-card-section class="q-gutter-sm">
        <div v-for="member in projectsData" :key="member.name" class="row">
          <!-- member img -->
          <div class="q-my-auto">
            <q-btn round @click="showPersonInfoDialog(member)">
              <q-avatar class="full-width full-height">
                <img
                  :src="member.img"
                  :alt="$t('global.error.imageNotFound')"
                  style="width: 13vw; max-width: 120px; min-width: 50px"
                >
              </q-avatar>
            </q-btn>
          </div>

          <!-- member info -->
          <div class="col q-ml-md">
            <q-card flat bordered>
              <template
                v-for="(section, sectionIndex) in memberSections(member)"
                :key="section.title"
              >
                <!-- Trenner zwischen Haupt-Section und Dev-Tools -->
                <q-separator v-if="sectionIndex > 0"/>

                <q-expansion-item
                  dense
                  hide-expand-icon
                  :default-opened="section.opened"
                >
                  <!-- Expansion Item: Header -->
                  <template v-slot:header>
                    <div class="full-width row items-center no-wrap q-py-sm">
                      <!-- Linker Slot: Alpha-Badge, gleiche Breite wie rechts,
                           damit der Titel exakt mittig bleibt. -->
                      <div class="home-card-header__side home-card-header__side--stack">
                        <q-badge
                          v-if="member.badgeKey && !section.titleKey"
                          outline
                          text-color="orange-8"
                          class="home-title-badge"
                        >
                          {{ $t(member.badgeKey) }}
                          <q-tooltip>{{ $t('home.projects.alphaTooltip') }}</q-tooltip>
                        </q-badge>

                        <q-badge
                          v-if="member.badgeKey && !section.titleKey"
                          outline
                          clickable
                          text-color="grey-6"
                          class="home-version-badge"
                          @click.stop="goToChangelog"
                        >
                          {{ buildInfoLine }}
                          <q-tooltip>{{ $t('settings.sync.changelog') }}</q-tooltip>
                        </q-badge>
                      </div>

                      <div class="col text-h5 text-center">
                        <span :style="textGradientStyle(member.textColor)">{{ section.titleKey ? $t(section.titleKey) : section.title }}</span>
                      </div>

                      <!-- optional info button, right aligned -->
                      <div class="home-card-header__side row justify-end items-center">
                        <q-btn
                          v-if="section.infoKey"
                          flat
                          round
                          dense
                          class="toolbar-btn"
                          color="primary"
                          icon="mdi-help-circle-outline"
                          @click.stop
                        >
                          <q-tooltip anchor="top middle" self="bottom middle" :delay="200">
                            <div style="max-width: 280px;">{{ $t(section.infoKey) }}</div>
                          </q-tooltip>
                        </q-btn>
                      </div>
                    </div>
                  </template>

                  <!-- Expansion Item: Content -->
                  <div v-if="section.content">
                    <q-separator/>
                    <div class="q-pa-md q-gutter-sm full-width">

                      <!-- DEV: Schnellzugriff (nur bei aktivem Dev-Schalter) -->
                      <div
                        v-if="member.quickAccess && storeConfig.settings.showDevTools"
                        class="home-quick-access full-width"
                      >
                        <span class="home-quick-access__title">{{ $t('home.quickAccess.title') }}</span>

                        <QuickAccessToolbar
                          :items="quickAccessItems"
                          :aria-label="$t('home.quickAccess.title')"
                          class="home-quick-access__toolbar"
                        />
                      </div>

                      <!-- <List of Member Content Items> -->
                      <template
                        v-for="item in section.content"
                        :key="item.titleKey"
                      >
                        <!-- Dev-Tools an: Quelldaten als Paar-Button (wie Header) -->
                        <div
                          v-if="inlineDevPair(item, member)"
                          class="home-library-split row items-stretch no-wrap full-width"
                        >
                          <q-btn
                            v-for="entry in inlinePairItems(item, member)"
                            :key="entry.link"
                            flat
                            no-caps
                            class="col"
                            style="border: 1px solid black;"
                            :style="'border-color:' + member.borderColor"
                            :to="entry.link"
                          >
                            <div class="text-h6 row items-center no-wrap">
                              <span
                                :class="$q.screen.lt.sm ? 'text-subtitle1' : 'text-h6'"
                                :style="textGradientStyle(member.textColor)"
                              >
                                {{ $t(entry.titleKey) }}
                              </span>
                              <q-badge
                                v-if="entry.demo"
                                floating
                                color="orange"
                                text-color="black"
                                :label="$t('home.projects.demo')"
                                class="q-ml-sm"
                              />
                            </div>
                            <q-tooltip v-if="entry.descriptionKey">
                              {{ $t(entry.descriptionKey) }}
                            </q-tooltip>
                          </q-btn>
                        </div>

                        <!-- Video- und Musikbibliothek als zwei 50:50-Buttons -->
                        <div
                          v-else-if="item.librarySplit"
                          class="home-library-split row items-stretch no-wrap full-width"
                        >
                          <q-btn
                            flat
                            no-caps
                            class="col"
                            style="border: 1px solid black;"
                            :style="'border-color:' + member.borderColor"
                            to="/video-library"
                          >
                            <q-icon
                              left
                              name="mdi-bookshelf"
                              :style="textGradientStyle(member.textColor)"
                            />
                            <span
                              :class="$q.screen.lt.sm ? 'text-subtitle1' : 'text-h6'"
                              :style="textGradientStyle(member.textColor)"
                            >
                              {{ $q.screen.lt.sm
                                ? $t('navigation.libraries.videoShort')
                                : $t('navigation.libraries.video') }}
                            </span>
                          </q-btn>

                          <q-btn
                            flat
                            no-caps
                            class="col"
                            style="border: 1px solid black;"
                            :style="'border-color:' + member.borderColor"
                            to="/music-library"
                          >
                            <q-icon
                              left
                              name="mdi-playlist-music"
                              :style="textGradientStyle(member.textColor)"
                            />
                            <span
                              :class="$q.screen.lt.sm ? 'text-subtitle1' : 'text-h6'"
                              :style="textGradientStyle(member.textColor)"
                            >
                              {{ $q.screen.lt.sm
                                ? $t('navigation.libraries.musicShort')
                                : $t('navigation.libraries.music') }}
                            </span>
                          </q-btn>
                        </div>

                        <q-btn
                          v-else
                          no-caps
                          class="full-width"
                          style="border: 1px solid black;"
                          :style="'border-color:' + member.borderColor"
                          :to="isExternalLink(item.link) ? undefined : item.link"
                          :href="isExternalLink(item.link) ? item.link : undefined"
                          :target="isExternalLink(item.link) ? '_blank' : undefined"
                        >
                          <div class="text-h6 row items-center no-wrap">
                            <span :style="textGradientStyle(member.textColor)">{{ $t(item.titleKey) }}</span>
                            <q-badge
                              v-if="item.demo"
                              floating
                              color="orange"
                              text-color="black"
                              :label="$t('home.projects.demo')"
                              class="q-ml-sm"
                            />
                          </div>
                          <q-tooltip v-if="item.descriptionKey">{{ $t(item.descriptionKey) }}</q-tooltip>
                        </q-btn>

                        <!-- Trennlinie unter einem Eintrag, der eine eigene Gruppe beginnt -->
                        <q-separator
                          v-if="item.separatorAfter"
                          class="q-mr-sm"
                          :style="{
                            background: solidColor(member.borderColor),
                            opacity: 0.5
                          }"
                        />
                      </template>

                      <!-- Mini-Dev-Schalter direkt unter dem letzten Button:
                           voll breiter q-btn (Button-Klickfläche), innen
                           Icon + Label + Toggle. -->
                      <q-btn
                        v-if="member.devContent?.length && !section.titleKey"
                        flat
                        no-caps
                        dense
                        class="home-dev-toggle full-width"
                        :aria-checked="storeConfig.settings.showDevTools"
                        @click="toggleDevTools"
                      >
                        <q-icon
                          name="mdi-cog-outline"
                          size="12px"
                          class="q-mr-xs"
                        />
                        <span class="home-dev-toggle__label">
                          {{ $t('navigation.devTools.short') }}
                        </span>
                        <q-toggle
                          v-model="storeConfig.settings.showDevTools"
                          dense
                          size="xs"
                          color="grey"
                          class="q-ml-xs"
                          @click.stop
                          @update:model-value="storeConfig.saveStore()"
                        />
                      </q-btn>

                    </div>
                  </div>

                </q-expansion-item>
              </template>
            </q-card>
          </div>

        </div>
      </q-card-section>
    </wrapper-card>
  </q-page>

  <!-- DIALOG: Member Information -->
  <ConfirmDialog
    :visible="showInfoDialog"
    :close-label="$t('global.label.close')"
    @update:visible="showInfoDialog = false"
    @onCloseEvent="showInfoDialog = false"
    disable-ok-event
  >
    <q-avatar class="full-width full-height q-py-md" style="border-radius: 100%">
      <img
        :src="memberData.img"
        :alt="$t('global.error.imageNotFound')"
        style="width: 13vw; max-width: 120px; min-width: 50px"
      >
    </q-avatar>

    <wrapper-text-block
      v-if="memberData.infoKey"
      class="q-pb-md"
    >
      {{ $t(memberData.infoKey) }}
    </wrapper-text-block>
  </ConfirmDialog>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useQuasar } from 'quasar'
import {useRouter} from 'vue-router'

import { hgcProjectsData } from '@/data/OurProjectsData'
import {useStoreConfig} from '@/stores/storeConfig'
import {getBuildInfoLine} from '@/services/buildInfo'

import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import ConfirmDialog from '@/components/dialog/ConfirmDialog.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import QuickAccessToolbar from '@/components/button/QuickAccessToolbar.vue'

// region VARIABLES

const showInfoDialog = ref(false)
const memberData = ref({})

const $q = useQuasar()
const router = useRouter()
const storeConfig = useStoreConfig()
const { t } = useI18n()

// Gleiche Versionszeile wie im Settings-Fuß (MAJOR.MINOR.PATCH.BUILD).
const buildInfoLine = getBuildInfoLine()

// Keys statt Texte: `$t` übersetzt beim Rendern (Sprachwechsel wirkt sofort).
const projectsData = hgcProjectsData

// Dev-Schnellzugriff oben in der HGC-Tools-Karte.
const quickAccessActions = [
  {
    key: 'music',
    to: '/music-library',
    icon: 'mdi-playlist-music',
    labelKey: 'home.quickAccess.music'
  },
  {
    key: 'video',
    to: '/video-library',
    icon: 'mdi-bookshelf',
    labelKey: 'home.quickAccess.video'
  },
  {
    key: 'journal',
    to: '/journal',
    icon: 'mdi-notebook-outline',
    labelKey: 'home.quickAccess.journal'
  },
  {
    key: 'sources',
    to: '/knowledge/sources',
    icon: 'mdi-book-open-variant',
    labelKey: 'home.quickAccess.sources'
  },
  {
    key: 'files',
    to: '/file-links',
    icon: 'mdi-link-variant',
    labelKey: 'home.quickAccess.files',
    tooltipKey: 'home.quickAccess.filesTooltip'
  }
]

// `$t` erst beim Rendern: Sprachwechsel wirkt sofort.
const quickAccessItems = computed(() => quickAccessActions.map(action => ({
  key: action.key,
  to: action.to,
  icon: action.icon,
  label: t(action.labelKey),
  ...(action.tooltipKey ? {tooltip: t(action.tooltipKey)} : {})
})))

// endregion VARIABLES

// region FUNCTIONS

function showPersonInfoDialog (member) {
  showInfoDialog.value = !showInfoDialog.value
  if (member) {
    if (member.name) {
      memberData.value = member
    }
  }
}

function isExternalLink(link) {
  return link.startsWith('http://') || link.startsWith('https://')
}

/**
 * Klick auf die Versions-Badge öffnet die Changelog-Seite.
 */
function goToChangelog() {
  router.push('/changelog')
}

/**
 * Klick auf die gesamte Dev-Zeile schaltet die Dev-Tools um.
 */
function toggleDevTools() {
  storeConfig.settings.showDevTools = !storeConfig.settings.showDevTools
  storeConfig.saveStore()
}

/**
 * Dev-Paar für einen Haupt-Button (nur bei aktivem Homepage-Schalter):
 * Questlines links von Storyline, Quellen rechts von Statistiken.
 * @param {Object} item Haupt-Eintrag
 * @param {Object} member Mitglied inkl. `devContent`
 * @returns {{left: Object, right: Object}|null}
 */
function inlineDevPair(item, member) {
  if (!storeConfig.settings.showDevTools || !member?.devContent?.length) {
    return null
  }

  const devItems = member.devContent

  if (item.link === '/storyline') {
    const questlines = devItems.find(entry => entry.link === '/questlines')

    return questlines ? {left: questlines, right: item} : null
  }

  if (item.link === '/statistics') {
    const sources = devItems.find(entry => entry.link === '/knowledge/sources')

    return sources ? {left: item, right: sources} : null
  }

  return null
}

function inlinePairItems(item, member) {
  const pair = inlineDevPair(item, member)

  return pair ? [pair.left, pair.right] : []
}

/**
 * Jede Karte hat genau eine Expansion-Section (Hauptinhalt, offen).
 * Dev-Tools sind kein eigener Abschnitt mehr: Die Buttons wandern bei
 * aktivem Toggle direkt in die Hauptliste.
 */
function memberSections(member) {
  return [{
    title: member.name,
    infoKey: member.headerInfoKey,
    content: member.content,
    opened: true
  }]
}

/**
 * Returns the style object for the gradient text used for member titles.
 * The color values in OurProjectsData end with a semicolon (they were written
 * for inline style strings), so strip it before using them as a property value.
 */
function textGradientStyle (color) {
  return {
    background: color.replace(/;\s*$/, ''),
    '-webkit-background-clip': 'text',
    '-webkit-text-fill-color': 'transparent',
    'background-clip': 'text'
  }
}

/**
 * Datenfarben enden ebenfalls auf `;` (z. B. `#0DA;`). Für einen einfarbigen
 * Wert (Trennlinie) muss das Semikolon weg, sonst ist die CSS-Deklaration
 * ungültig und der Trenner fällt auf die Standardfarbe zurück.
 */
function solidColor (color) {
  return String(color || '').replace(/;\s*$/, '')
}

// function test () {
//   const response = api
//     .get('api/v1/get')
//     .then((response) => {
//       return response
//     })
//     .catch((error) => {
//       return error
//     })
//   console.log(response)
// };

// endregion
</script>

<style scoped>
/* Zwei 50:50-Buttons (Video/Musik) mit Abstand statt Trenner. */
.home-library-split {
  gap: 8px;
}

.home-library-split :deep(.q-btn) {
  min-height: 40px;
  border-radius: 4px;
}

/* Dev-Schnellzugriff: eine Zeile, horizontal scrollbar nur bei Überlauf. */
.home-quick-access {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.home-quick-access__title {
  flex: none;
  font-size: 0.68rem;
  font-weight: 500;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.6;
}

.home-quick-access__toolbar {
  flex: 1 1 auto;
  min-width: 0;
}

/* Dev-Tools-Schalter direkt unter dem letzten Button: voll breiter q-btn
 * (Button-Klickfläche), innen Icon + Label + Toggle, Optik mini/grau. */
.home-dev-toggle {
  min-height: 0;
  padding: 4px 8px;

  border: 0;
  border-radius: 4px;

  color: var(--q-grey-7, #757575);
  opacity: 0.75;

  transition: background 0.15s ease;
}

.home-dev-toggle,
.home-dev-toggle:focus,
.home-dev-toggle:focus-visible {
  border: 0 !important;
  outline: 0 !important;
  box-shadow: none !important;
}

/* Kein Quasar-Rahmen/Pseudo-Schatten (Flat-Button). */
.home-dev-toggle:before {
  box-shadow: none !important;
}

/* Sanftes Grau beim Hover/Klick: komplette Button-Fläche, deutlich sichtbar. */
.home-dev-toggle:hover {
  background: color-mix(in srgb, currentColor 17%, transparent);
  opacity: 1;
}

.home-dev-toggle:active,
.home-dev-toggle:focus-visible {
  background: color-mix(in srgb, currentColor 24%, transparent);
  opacity: 1;
}

/* Quasars eigenes Hover-Overlay würde doppelt wirken. */
.home-dev-toggle :deep(.q-focus-helper) {
  display: none;
}

.home-dev-toggle :deep(.q-btn__content) {
  width: 100%;

  flex-wrap: nowrap;
  justify-content: flex-end;
  gap: 4px;
}

.home-dev-toggle__label {
  font-size: 9px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

/* Feste Seitenslots im Kartenkopf: links Badge, rechts Info – der Titel
 * bleibt dadurch exakt zentriert. */
.home-card-header__side {
  width: 64px;
  flex: 0 0 64px;

  display: flex;
  align-items: center;
}

/* Linker Slot mit zwei Badges untereinander (Alpha + Version). */
.home-card-header__side--stack {
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 2px;
}

/* Status-Badge im linken Slot (z. B. „Alpha“). */
.home-title-badge {
  margin: 0;

  font-size: 9px;

  /* Der Gradient-Titel setzt transparente Textfüllung; das Badge erbt sie
   * sonst und wird unsichtbar (Light & Dark). */
  -webkit-text-fill-color: currentColor;
}

/* Versions-Badge darunter: gleiche Optik, klickbar Richtung Changelog. */
.home-version-badge {
  margin: 0;

  font-size: 8px;
  line-height: 1;
  cursor: pointer;

  transition: background 0.15s ease;
}

.home-version-badge:hover {
  background: color-mix(in srgb, currentColor 10%, transparent);
}

.home-version-badge:active {
  background: color-mix(in srgb, currentColor 18%, transparent);
}

/* Paar-Buttons (Questlines | Storyline, Statistiken | Quellen) nutzen das
 * Bibliotheks-Layout: zwei eigenständige Buttons mit Abstand. */
</style>
