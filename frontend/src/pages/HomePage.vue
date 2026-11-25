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
                      <!-- left spacer keeps the title centered -->
                      <div style="width: 40px; flex: 0 0 40px;"/>

                      <div class="col text-h5 text-center" :style="textGradientStyle(member.textColor)">
                        {{ section.titleKey ? $t(section.titleKey) : section.title }}
                      </div>

                      <!-- optional info button, right aligned -->
                      <div class="row justify-end items-center" style="width: 40px; flex: 0 0 40px;">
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

                      <!-- <List of Member Content Items> -->
                      <template
                        v-for="item in section.content"
                        :key="item.titleKey"
                      >
                        <!-- Video- und Musikbibliothek als zwei 50:50-Buttons -->
                        <div
                          v-if="item.librarySplit"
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
import { ref } from 'vue'
import { useQuasar } from 'quasar'

import { hgcProjectsData } from '@/data/OurProjectsData'

import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import ConfirmDialog from '@/components/dialog/ConfirmDialog.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'

// region VARIABLES

const showInfoDialog = ref(false)
const memberData = ref({})

const $q = useQuasar()

// Keys statt Texte: `$t` übersetzt beim Rendern (Sprachwechsel wirkt sofort).
const projectsData = hgcProjectsData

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
 * Eine Karte kann zwei Expansion-Sections haben: Hauptinhalt (offen) und
 * Dev-Tools (eingeklappt). Beide sitzen direkt untereinander im selben
 * q-card – ohne eigenen Wrapper/Padding dazwischen.
 */
function memberSections(member) {
  const sections = [{
    title: member.name,
    infoKey: member.headerInfoKey,
    content: member.content,
    opened: true
  }]

  if (member.devContent?.length) {
    sections.push({
      titleKey: 'home.projects.devTools',
      infoKey: '',
      content: member.devContent,
      opened: false
    })
  }

  return sections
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
</style>
