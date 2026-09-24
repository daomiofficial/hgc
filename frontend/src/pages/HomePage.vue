<template>
  <q-page>
    <wrapper-card>
      <wrapper-header :title="$t('global.title.theHgcProjects')"/>

      <!-- list of members -->
      <q-card-section class="q-gutter-sm">
        <div v-for="member in projectsData" :key="member.name" class="row">
          <!-- member img -->
          <div class="q-my-auto">
            <q-btn round @click="showPersonInfoDialog(member)">
              <q-avatar class="full-width full-height">
                <img
                  :class="member.name === $t('global.label.general') ? 'q-pa-xs' : ''"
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
              <q-expansion-item
                dense hide-expand-icon default-opened
                :header-style="
                    'background:' + member.textColor + ';'
                    + '-webkit-background-clip: text;'
                    + '-webkit-text-fill-color: transparent;'"
              >
                <!-- Expansion Item: Header -->
                <template v-slot:header>
                  <div class="text-center full-width q-py-sm text-h5">
                    {{ member.name }}
                  </div>
                </template>

                <!-- Expansion Item: Content -->
                <div v-if="member.content">
                  <q-separator/>
                  <div class="q-pa-md q-gutter-sm full-width">

                    <!-- <List of Member Content Items> -->
                    <q-btn
                      no-caps
                      class="full-width"
                      style="border: 1px solid black;"
                      :style="'border-color:' + member.borderColor"
                      v-for="item in member.content"
                      :key="item"
                      :to="isExternalLink(item.link) ? undefined : item.link"
                      :href="isExternalLink(item.link) ? item.link : undefined"
                      :target="isExternalLink(item.link) ? '_blank' : undefined"
                    >
                      <div
                        class="text-h6"
                        style="
                            background: linear-gradient(black, black);
                            -webkit-background-clip: text;
                            -webkit-text-fill-color: transparent;"
                        :style="'background:' + member.textColor"
                      >
                        {{ item.title }}
                      </div>
                      <q-tooltip v-if="item.description">{{ item.description }}</q-tooltip>
                    </q-btn>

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
    @update:visible="showInfoDialog = !showInfoDialog"
    @onCloseEvent="showInfoDialog = !showInfoDialog"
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
import { onMounted, ref } from 'vue'

import { ourProjectsData, ourProjectsDataDE } from '@/data/OurProjectsData'

import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import ConfirmDialog from '@/components/dialog/ConfirmDialog.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'

// region VARIABLES

const showInfoDialog = ref(false)
const memberData = ref({})
const projectsData = ref(ourProjectsData)

// endregion VARIABLES

// region LIFECYCLE HOOKS

onMounted(() => {
  // set project data based on language
  if (navigator.language === 'de-DE' || navigator.language === 'de') {
    projectsData.value = ourProjectsDataDE
  } else {
    projectsData.value = ourProjectsData
  }
})

// endregion LIFECYCLE HOOKS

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
