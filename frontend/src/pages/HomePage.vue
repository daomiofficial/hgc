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
              <q-expansion-item dense hide-expand-icon default-opened>
                <!-- Expansion Item: Header -->
                <template v-slot:header>
                  <div class="full-width row items-center no-wrap q-py-sm">
                    <!-- left spacer keeps the title centered -->
                    <div style="width: 40px; flex: 0 0 40px;"/>

                    <div class="col text-h5 text-center" :style="textGradientStyle(member.textColor)">
                      {{ member.name }}
                    </div>

                    <!-- optional info button, right aligned -->
                    <div class="row justify-end items-center" style="width: 40px; flex: 0 0 40px;">
                      <q-btn
                        v-if="member.headerInfo"
                        flat
                        round
                        dense
                        class="toolbar-btn"
                        color="primary"
                        icon="mdi-help-circle-outline"
                        @click.stop
                      >
                        <q-tooltip anchor="top middle" self="bottom middle" :delay="200">
                          <div style="max-width: 280px;">{{ member.headerInfo }}</div>
                        </q-tooltip>
                      </q-btn>
                    </div>
                  </div>
                </template>

                <!-- Expansion Item: Content -->
                <div v-if="member.content">
                  <q-separator/>
                  <div class="q-pa-md q-gutter-sm full-width">

                    <!-- <List of Member Content Items> -->
                    <template
                      v-for="item in member.content"
                      :key="item.title"
                    >
                      <q-btn
                        no-caps
                        class="full-width"
                        style="border: 1px solid black;"
                        :style="'border-color:' + member.borderColor"
                        :to="isExternalLink(item.link) ? undefined : item.link"
                        :href="isExternalLink(item.link) ? item.link : undefined"
                        :target="isExternalLink(item.link) ? '_blank' : undefined"
                      >
                        <div class="text-h6 row items-center no-wrap">
                          <span :style="textGradientStyle(member.textColor)">{{ item.title }}</span>
                          <q-badge
                            v-if="item.demo"
                            floating
                            color="orange"
                            text-color="black"
                            label="Demo"
                            class="q-ml-sm"
                          />
                        </div>
                        <q-tooltip v-if="item.description">{{ item.description }}</q-tooltip>
                      </q-btn>

                      <!-- Trennlinie unter einem Eintrag, der eine eigene Gruppe beginnt -->
                      <q-separator
                        v-if="item.separatorAfter"
                        :style="{ background: solidColor(member.borderColor) }"
                      />
                    </template>

                  </div>
                </div>

              </q-expansion-item>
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

    <wrapper-text-block class="q-pb-md">
      {{ memberData.info }}
    </wrapper-text-block>
  </ConfirmDialog>
</template>

<script setup>
import { computed, ref } from 'vue'

import { ourProjectsData, ourProjectsDataDE } from '@/data/OurProjectsData'
import { getGlobalLanguage } from '@/utils/browserUtils'

import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import ConfirmDialog from '@/components/dialog/ConfirmDialog.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'

// region VARIABLES

const showInfoDialog = ref(false)
const memberData = ref({})

/*
 * Sprache folgt der App-Sprache aus den Header-Einstellungen. Den Startwert
 * liefert die Browsersprache (i18n/locale.js), danach zählt die gespeicherte
 * Wahl – sonst bliebe die HomePage nach einem Sprachwechsel stehen.
 */
const projectsData = computed(() => (
  getGlobalLanguage() === 'de' ? ourProjectsDataDE : ourProjectsData
))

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
