<!-- Workout Builder -->

<template>
  <q-page>
    <!-- Builder Section -->
    <wrapper-card>
      <wrapper-header :title="'Workout Builder'"/>

      <div class="q-pa-sm">
        <!-- SECTION: Header -->
        <q-card-section class="row text-left q-pb-none">
          <!-- Button: Enable drag -->
          <q-btn
            flat dense round
            :icon="enableDrag ? 'mdi-lock-open-variant-outline' : 'mdi-lock-outline'"
            @click="enableDrag = !enableDrag"
          >
            <q-tooltip v-if="enableDrag" :delay="300">{{ $t('module.quest.lock.open') }}</q-tooltip>
            <q-tooltip v-else :delay="300">{{ $t('module.quest.lock.close') }}</q-tooltip>
          </q-btn>

          <q-space/>

          <q-select
            dense outlined
            v-model="selection" :options="selectOptions"
            @update:model-value="(val) => updateFilterSelection(val)"
          />
        </q-card-section>

        <!--        <q-form @submit="submit" class="q-pa-sm q-gutter-sm row">-->
        <!--          <q-input-->
        <!--            dense outlined autofocus-->
        <!--            input-style="text-align: left"-->
        <!--            class="col"-->
        <!--            input-class="text-primary text-center"-->
        <!--            type="url"-->
        <!--            label="URL *"-->
        <!--            v-model="urlInput"-->
        <!--          />-->

        <!--          <q-btn label="Submit" type="submit" color="primary" unelevated outline/>-->
        <!--        </q-form>-->

        <div class="q-pa-sm row q-gutter-sm">
          <div class="col">
            Playlist (selected):
            <!--            TODO make draggable area always same size as other side, so pulling in is easier -->
            <draggable
              class="scroll-y q-pr-sm" style="min-height: 30vh; max-height: 40vh"
              :group="'draggable'"
              v-model="urlsList"
              item-key="id"
              @start="drag=true" @end="drag=false"
              :disabled="!enableDrag"
            >
              <template #item="{ element }">
                <q-card
                  flat bordered
                  class="row q-mt-xs q-px-sm q-py-xs"
                  @click="onRowClickEvent(element)"
                  :class="element.src === activeVideoSrc ? 'bg-primary' : ''"
                >
                  <q-icon
                    left
                    name="mdi-drag-horizontal-variant"
                    size="xs"
                    style="margin-top: auto; margin-bottom: auto"
                  />
                  <div style="margin-top: auto; margin-bottom: auto">
                    {{ element.name }}
                    <span style="font-size: 10px" class="row">{{ element.category }}</span>
                  </div>
                  <q-tooltip delay="500">{{ element.src }}</q-tooltip>

                  <q-space/>

                  <!-- Button: Delete -->
                  <q-btn
                    flat round
                    size="sm"
                    icon="delete"
                    @click="deleteEntry(element)"
                  >
                    <q-tooltip :delay="500">{{ $t('global.label.delete.all') }}</q-tooltip>
                  </q-btn>
                </q-card>
              </template>
            </draggable>
          </div>

          <div class="col">
            Library:
            <!-- :group="{ name: 'draggable', pull: 'clone', put: false }" -->
            <draggable
              class="scroll-y q-pr-sm" style="min-height: 30vh; max-height: 40vh"
              :group="{ name: 'draggable' }"
              v-model="notWatchingList"
              item-key="index"
              @start="drag=true" @end="drag=false"
              :disabled="!enableDrag"
            >
              <template #item="{ element }">
                <q-card
                  flat bordered
                  class="row q-mt-xs q-px-sm q-py-xs"
                  @click="onRowClickEvent(element)"
                  :class="element.src === activeVideoSrc ? 'bg-primary' : ''"
                >
                  <q-icon
                    left
                    name="mdi-drag-horizontal-variant"
                    size="xs"
                    style="margin-top: auto; margin-bottom: auto"
                  />
                  <div style="margin-top: auto; margin-bottom: auto">
                    {{ element.name }}
                    <span style="font-size: 10px" class="row">{{ element.category }}</span>
                  </div>
                  <q-tooltip delay="500">{{ element.src }}</q-tooltip>
                  <!--                  <q-space/>-->
                  <!-- Button: Delete -->
                  <!--                  <q-btn-->
                  <!--                    flat round dense-->
                  <!--                    size="sm"-->
                  <!--                    icon="delete"-->
                  <!--                  >-->
                  <!--                    <q-tooltip :delay="500">{{ $t('global.label.delete.all') }}</q-tooltip>-->
                  <!--                  </q-btn>-->
                </q-card>
              </template>
            </draggable>
          </div>

          <!--          <q-table-->
          <!--            dense flat-->
          <!--            @row-click="onRowClickEvent"-->
          <!--            :rows="urlsList"-->
          <!--            :columns="columns"-->
          <!--            row-key="id"-->
          <!--            hide-pagination-->
          <!--            hide-header-->
          <!--            hide-no-data-->
          <!--          />-->
        </div>
      </div>
    </wrapper-card>

    <!-- Video Section -->
    <wrapper-card>
      <!--      <iframe-->
      <!--        id="iframe"-->
      <!--        :src="activeVideoSrc"-->
      <!--        allowfullscreen-->
      <!--      />-->
      <video controls id="video" style="width: 100%">
        <source :src="activeVideoSrc" type="video/mp4">
      </video>
    </wrapper-card>
  </q-page>
</template>

<script setup>

import { onMounted, ref } from 'vue'
import WrapperCard from 'components/wrapper/WrapperCard.vue'
import WrapperHeader from 'components/wrapper/WrapperHeader.vue'
import draggable from 'vuedraggable'
import { storeBuilder } from 'stores/storeBuilder'

// region VARIABLES

// framework
// const hgcBuilderStore = storeBuilder

// model
const enableDrag = ref(true)
const drag = ref(false)
const indicatorFirstClick = ref(false)
const lastClickedRow = ref({})

const selectOptions = ref(['ALL', 'Breathwork', 'Meditation', 'Mixed'])
const selection = ref('Breathwork')

const video = ref(null)

// const urlInput = ref('')
// const urlModel = ref({})
// const playlistIndex = ref(0)
const urlsList = ref([
  // {
  //   id: 7,
  //   name: 'Alternated Nostril Breathing',
  //   category: 'Breathwork',
  //   src: '../builder/Alternated.mp4'
  // },
  {
    id: 9,
    name: 'Handpan Meditation',
    category: 'Meditation',
    src: '../builder/Handpan Meditation.mp4'
  }
])
const notWatchingList = ref([
  { id: 1, name: 'Air Packing', category: 'Breathwork', src: '../builder/Air Packing.mp4' },
  { id: 3, name: 'Tummo Breathing', category: 'Breathwork', src: '../builder/Tummo Snippet.mp4' },
  {
    id: 4,
    name: 'Tight Bodys (Ext. Breath)',
    category: 'Mixed',
    src: '../builder/Tight Bodys Ext. Breath.mp4'
  },
  { id: 5, name: 'WHMorning Flow', category: 'Mixed', src: '../builder/WHMorning Flow.mp4' },
  { id: 6, name: '5-20-10-5 (s)', category: 'Breathwork', src: '../builder/5-20-10-5 (s).mp4' },
  {
    id: 7,
    name: 'Alternated Nostril Breathing',
    category: 'Breathwork',
    src: '../builder/Alternated.mp4'
  },
  { id: 8, name: 'Box 7-10', category: 'Breathwork', src: '../builder/Box 7-10.mp4' },
  // {
  //   id: 9,
  //   name: 'Handpan Meditation',
  //   category: 'Meditation',
  //   src: '../builder/Handpan Meditation.mp4'
  // },
  {
    id: 10,
    name: 'Awkward Tabletop Both Sides',
    category: 'Mixed',
    src: '../builder/Awkward Tabletop Both Sides.mp4'
  },
  {
    id: 11,
    name: 'Cat Cow',
    category: 'Mixed',
    src: '../builder/Cat Cow.mp4'
  },
  {
    id: 12,
    name: 'Childs Pose',
    category: 'Mixed',
    src: '../builder/Childs Pose.mp4'
  },
  {
    id: 13,
    name: 'Childs Pose to Down Dog to Squat',
    category: 'Mixed',
    src: '../builder/Childs Pose to Down Dog to Squat.mp4'
  },
  {
    id: 14,
    name: 'Down Dog',
    category: 'Mixed',
    src: '../builder/Down Dog.mp4'
  },
  {
    id: 15,
    name: 'Push Up',
    category: 'Mixed',
    src: '../builder/Push Up.mp4'
  },
  {
    id: 16,
    name: 'Side Plank left',
    category: 'Mixed',
    src: '../builder/Side Plank left.mp4'
  },
  {
    id: 17,
    name: 'Side Plank right',
    category: 'Mixed',
    src: '../builder/Side Plank right.mp4'
  },
  {
    id: 18,
    name: 'Side plank step back left',
    category: 'Mixed',
    src: '../builder/Side plank step back left.mp4'
  },
  {
    id: 19,
    name: 'Side plank step back right',
    category: 'Mixed',
    src: '../builder/Side plank step back right.mp4'
  },
  {
    id: 20,
    name: 'Squat Rest',
    category: 'Mixed',
    src: '../builder/Squat Rest.mp4'
  },
  {
    id: 21,
    name: 'Straddle Forward Fold',
    category: 'Mixed',
    src: '../builder/Straddle Forward Fold.mp4'
  },
  {
    id: 22,
    name: 'Tabletop Side Open Up Both Sides',
    category: 'Mixed',
    src: '../builder/Tabletop Side Open Up Both Sides.mp4'
  }
])
const filterExclusionList = ref([])
const activeVideoSrc = ref(urlsList.value[0].src)
// const columns = ref([
//   // left upper corner main separator field
//   {
//     name: 'name',
//     required: true,
//     label: 'Name',
//     align: 'left',
//     field: row => row.name,
//     format: val => `${val}`,
//     sortable: true,
//     style: 'width: 10px',
//     headerStyle: 'width: 10px;'
//   },
//   // column fields
//   { name: 'thumbnail', align: 'center', label: 'Thumbnail', field: 'thumbnail' }
// ])

// IFRAME
// const iframe = document.getElementById('iframe')

// player.on('play', function () {
//   alert('You have played the video')
// })
// player.on('ended', function () {
//   alert('Video play completed')
// })

// player.getVideoTitle().then(function (title) {
//   console.log('title:', title)
// })

// region LIFECYCLE HOOKS

/**
 * Load the page data from localStorage once initially
 */
onMounted(() => {
  try {
    video.value = document.getElementById('video')
  } catch (e) {
    console.log(e)
  }

  video.value.addEventListener('ended', () => {
    if (urlsList.value) {
      playNextVideo(urlsList.value, lastClickedRow.value)
    }
    // reload()
  }, false)

  // add default layout if there is no builder data
  if (!storeBuilder.builderData) {
    storeBuilder.builderData = []
  } else {
    urlsList.value = storeBuilder.builderData
  }

  if (selection.value) {
    updateFilterSelection(selection.value)
  }
})

// endregion

// region FUNCTIONS
/**
 * Update filter selection
 */
function updateFilterSelection (modelValue) {
  // push excluded entries back into main list and clear exclusion table
  for (const element of filterExclusionList.value) {
    notWatchingList.value.push(element)
  }
  filterExclusionList.value = []

  // push element of filtered category to exclusion table (don't delete)
  for (const element of notWatchingList.value) {
    if (modelValue === 'ALL') {
      // keep all entries
    } else {
      if (element.category === modelValue) {
        // keep entry
      } else {
        filterExclusionList.value.push(element)
      }

      // after items have been sucessfully saved in exclusion list, delete entries from urlsList
      notWatchingList.value = notWatchingList.value.filter((element) => element.category === modelValue)
    }
  }
}

/**
 * Delete entry from urlsList
 */
function deleteEntry (element) {
  if (urlsList.value.length > 1) {
    urlsList.value = urlsList.value.filter((filterElement) => filterElement.id === element.id)
  } else {
    urlsList.value = []
  }
}

/**
 *  submit a video url to the builder
 **/
// function submit () {
//   // TODO NEED A function to check if video url is already there and it deletes duplicates.
//   urlModel.value = {}
//   urlModel.value = { name: urlInput.value }
//   urlsList.value.push(urlModel.value)
//
//   // updateLocalStorage()
// }

/**
 *  when clicking on a video in the playlist table, start the video in the player
 **/
function onRowClickEvent (row) {
  // save last clicked row
  lastClickedRow.value = row

  // change first click indicator
  indicatorFirstClick.value = true

  // // get video element
  // try {
  //   video.value = document.getElementById('video')
  //
  //   video.value.addEventListener('ended', () => {
  //     if (urlsList.value && lastClickedRow.value) {
  //       playNextVideo(urlsList.value, lastClickedRow.value)
  //     }
  //   }, false)
  // } catch (e) {
  //   console.log(e)
  // }

  // const videoId = getId(rowValue.name)
  // activeVideoSrc.value = ('//www.youtube.com/embed/' + videoId + '?autoplay=1')

  activeVideoSrc.value = (row.src)

  video.value.pause()
  video.value.load()
  video.value.play()
}

function playNextVideo (urlsList, row) {
  let rowFromList = ''
  if (indicatorFirstClick.value) {
    indicatorFirstClick.value = false
    // play from clicked video next video in playlist
    rowFromList = urlsList.find((el) => el.id === row.id)
  } else {
    // play from currently playing video next video in playlist
    rowFromList = urlsList.find((el) => el.src === activeVideoSrc.value)
  }

  // find video index and get new video src
  const index = urlsList.indexOf(rowFromList)
  try {
    activeVideoSrc.value = urlsList[index + 1].src
    video.value.pause()
    video.value.load()
    video.value.play()
  } catch (e) {
    video.value.pause()
    console.log('end of playlist')
  }
}

// region FUNCTIONS

// region HELPER FUNCTIONS
/**
 *  translate non embedded url to embedded url
 **/
// function getId (url) {
//   const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/
//   const match = url.match(regExp)
//
//   return (match && match[2].length === 11)
//     ? match[2]
//     : null
// }
//
// /**
//  * Updates the browserDB localStorage
//  */
// function updateLocalStorage () {
//   hgcBuilderStore.builderData = urlsList.value
// }

// endregion HELPER FUNCTIONS
</script>
