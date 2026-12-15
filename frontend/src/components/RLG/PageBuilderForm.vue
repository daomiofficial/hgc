<template>
  <!-- Page Builder Form -->
  <div style="transition: 0.5s" :style="'height:' + containerHeight + 'px'">
    <!-- SECTION: Toolbar -->
    <q-toolbar class="row q-px-none q-gutter-xs" ref="refToolbarArea">
      <!-- Button: Add (Status) Bar Module -->
      <q-btn
        round
        color="primary"
        :icon="moduleIcons.bar"
        @click="add('bar')"
      >
        <q-tooltip>{{ $t('RLG.pagebuilder.addmodule.bar') }}</q-tooltip>
      </q-btn>

      <!-- Button: Add Vitals (XP/Mastery/HP) Module -->
      <q-btn
        round
        color="primary"
        :icon="moduleIcons.vitals"
        @click="add('vitals')"
      >
        <q-tooltip>{{ $t('RLG.pagebuilder.addmodule.vitals') }}</q-tooltip>
      </q-btn>

      <!-- Button: Add Ticker Module -->
      <q-btn
        round
        color="primary"
        :icon="moduleIcons.ticker"
        @click="add('ticker')"
      >
        <q-tooltip>{{ $t('RLG.pagebuilder.addmodule.ticker') }}</q-tooltip>
      </q-btn>

      <!-- Button: Add Timer Module -->
      <q-btn
        round
        color="primary"
        :icon="moduleIcons.timer"
        @click="add('timer')"
      >
        <q-tooltip>{{ $t('RLG.pagebuilder.addmodule.timer') }}</q-tooltip>
      </q-btn>

      <!-- Button: Add Quests Module -->
      <q-btn
        round
        color="primary"
        :icon="moduleIcons.quests"
        @click="add('quests')"
      >
        <q-tooltip>{{ $t('RLG.pagebuilder.addmodule.quests') }}</q-tooltip>
      </q-btn>

      <!-- Button: Add Dailies Module -->
      <q-btn
        round
        color="primary"
        :icon="moduleIcons.dailies"
        @click="add('dailies')"
      >
        <q-tooltip>{{ $t('RLG.pagebuilder.addmodule.dailies') }}</q-tooltip>
      </q-btn>

      <!-- Button: Add Sleep Tracker Module (nur einmal im gesamten RLG) -->
      <q-btn
        round
        color="primary"
        :icon="moduleIcons.sleep"
        :disable="hasSleepModule"
        @click="add('sleep')"
      >
        <q-tooltip>
          {{ hasSleepModule
            ? $t('RLG.pagebuilder.addmodule.sleepSingleton')
            : $t('RLG.pagebuilder.addmodule.sleep') }}
        </q-tooltip>
      </q-btn>

      <!-- Button: Add Note Module -->
      <q-btn
        round
        color="primary"
        :icon="moduleIcons.note"
        @click="add('note')"
      >
        <q-tooltip>{{ $t('module.note.create') }}</q-tooltip>
      </q-btn>
    </q-toolbar>

    <!-- SECTION: Modules List -->
    <div v-if="list" class="col q-pt-sm full-width">
      <VueDraggable
        v-model="list"
        @start="drag = true"
        @end="drag = false"
        ref="refListArea"
        handle=".draggablehandle"
      >
        <q-card
          v-for="element in list"
          :key="element.id"
          flat
          bordered
          class="row q-mt-xs q-px-sm q-py-xs"
          @contextmenu="edit(element.id, $event)"
        >
          <q-icon
            class="draggablehandle cursor-pointer"
            left
            name="mdi-drag-horizontal-variant"
            size="xs"
            style="margin-top: auto; margin-bottom: auto"
          />

          <div style="margin-top: auto; margin-bottom: auto">
            {{ element.data[0].title }}
          </div>

          <q-tooltip delay="500">{{ element.type }}</q-tooltip>

          <q-space/>

          <!-- Button: Delete -->
          <q-btn
            flat round dense
            size="sm"
            icon="delete"
            @pointerdown.stop
            @click.stop="confirmRemove(element.id)"
          >
            <q-tooltip :delay="500">{{ $t('global.label.deleteall') }}</q-tooltip>
          </q-btn>
        </q-card>
      </VueDraggable>
    </div>
  </div>

  <!-- DIALOG: Add Module -->
  <q-dialog v-model="openDialog.editModule">
    <input-dialog
      :title="$t('global.label.add.module')"
      @onSave="save"
      @onCancel="resetMask"
    >
      <!-- CONTENT -->
      <q-card-section>
        <div class="q-gutter-sm">
          <q-input
            outlined autofocus dense
            :label="$t('global.label.title')"
            v-model="moduleData.title"
          />
        </div>
      </q-card-section>
    </input-dialog>
  </q-dialog>

  <!-- DIALOG: Confirm Removing Module from List -->
  <q-dialog v-model="openDialog.confirmRemove">
    <q-card style="min-width: 350px;">
      <q-card-section>
        <div class="text-h6">{{ $t('RLG.pagebuilder.removeModuleTitle') }}</div>
      </q-card-section>

      <q-card-section>
        {{ $t('RLG.pagebuilder.removeModuleMessage') }}
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          flat
          :label="$t('global.label.cancel')"
          v-close-popup
        />

        <q-btn
          flat
          color="negative"
          :label="$t('global.label.delete')"
          @click="removeConfirmed"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {capitalize, computed, onMounted, reactive, ref, watch} from 'vue'
import {VueDraggable} from 'vue-draggable-plus'
import {useI18n} from 'vue-i18n'

import {useRLGPagesStore} from "@/stores/RLG/page-store";
import {RLG_MODULE_TYPE_OPTIONS} from '@/data/RLG/rlgModuleTypes'
import InputDialog from "@/components/general/InputDialog.vue";
import {getCssVar} from "quasar";

// region VARIABLES

const moduleIcons = Object.fromEntries(
  RLG_MODULE_TYPE_OPTIONS.map(module => [module.value, module.icon])
)

// framework
const rlgPagesStore = useRLGPagesStore()
const {t} = useI18n()

// local
const refToolbarArea = ref(null)
const refListArea = ref(null)
const initialHeight = 150
const containerHeight = ref(JSON.parse(JSON.stringify(initialHeight)))
const list = ref([])
const openDialog = reactive({
  editModule: false,
  confirmRemove: false
})
const drag = ref(false)
const moduleData = ref({})

const moduleToRemove = ref(null)

// Der Page Builder bearbeitet immer die aktuell sichtbare RLG-Seite
// (links/Mitte/rechts). Die Seite wechselt nur außerhalb dieses Dialogs.
const pageIndex = computed(() => rlgPagesStore.activePage)

// Genau ein Sleep-Modul im gesamten RLG (Architekturziel).
const hasSleepModule = computed(() => (
  rlgPagesStore.allModules.some(module => module.type === 'sleep')
))

// endregion

// region LIFECYCLE HOOKS

/**
 * Load the page data from the store once initially
 */
onMounted(() => {
  list.value = rlgPagesStore.getPageLayout(pageIndex.value)
  reloadPageBuilderHeight()
})

/**
 * Seite gewechselt (z. B. Dialog bleibt offen) → Liste neu binden.
 */
watch(pageIndex, () => {
  list.value = rlgPagesStore.getPageLayout(pageIndex.value)
  reloadPageBuilderHeight()
})

/**
 * Watch @list.value & @drag.value if there is a change in list and save it
 */
watch(() => [list.value.length, drag.value], (newValue, oldValue) => {
  if (newValue[1] === false || newValue[0] > oldValue[0]) {
    rlgPagesStore.setPageLayout(pageIndex.value, list.value)
    rlgPagesStore.saveStore()
  }
})

// endregion

// region FUNCTIONS

/**
 * Reset and open module @type edit mask
 * @param type
 */
function add(type) {
  // Architekturziel: genau ein Sleep-Modul im gesamten RLG. Es gibt nur
  // eine Datenquelle; ein zweites Modul hätte keinen Mehrwert.
  if (
    type === 'sleep'
    && rlgPagesStore.allModules.some(module => module.type === 'sleep')
  ) {
    return
  }

  moduleData.value = {
    type,
    id: crypto.randomUUID(),
    // Sleep bekommt direkt einen passenden i18n-Titel; alle anderen
    // Typen fallen beim Speichern auf capitalize(type) zurück.
    title: type === 'sleep'
      ? t('RLG.sleep.title')
      : (type === 'vitals' ? t('RLG.vitals.title') : '')
  }
  openDialog.editModule = true
}

/**
 * Edit a module
 */
function edit(id, event) {
  event.preventDefault() // prevent browser context menu on right click

  const obj = list.value.filter(obj => obj.id === id)[0]

  moduleData.value.type = obj.type
  moduleData.value.id = obj.id
  moduleData.value.title = obj.data[0].title

  openDialog.editModule = true
}

/**
 * confirm that you want to remove the module from the module builder list
 * @param id
 */
function confirmRemove(id) {
  moduleToRemove.value = id
  openDialog.confirmRemove = true
}

function removeConfirmed() {
  remove(moduleToRemove.value)

  moduleToRemove.value = null
  openDialog.confirmRemove = false
}

/**
 * Remove module of @id from list
 * @param id
 */
function remove(id) {
  list.value = list.value.filter(obj => obj.id !== id)
  reloadPageBuilderHeight()
}

/**
 * Save input to module
 */
function save() {
  const existingEntry = list.value.filter(obj => obj.id === moduleData.value.id)
  console.log(existingEntry[0])

  if (existingEntry.length > 0) {
    existingEntry[0].data[0].title = moduleData.value.title
    // Titel-Änderungen ändern die Listenlänge nicht → explizit speichern
    // (der Längen-/Drag-Watcher greift hier nicht).
    rlgPagesStore.saveStore()
  } else {
    const newObj = {
      type: moduleData.value.type,
      id: moduleData.value.id,
      data: []
    }

    if (moduleData.value.title.length === 0) {
      moduleData.value.title = capitalize(moduleData.value.type)
    }

    // declares the initial values of newly added objects
    switch (moduleData.value.type) {
      case 'bar': {
        newObj.data[0] = {
          title: moduleData.value.title,
          barValue: 0,
          barColor: getCssVar('primary'),
        }
        break
      }
      case 'vitals': {
        newObj.data[0] = {
          title: moduleData.value.title,
          // HP ist vorerst ein Demo-Wert ohne Hintergrunddaten.
          hp: 68,
          hpMax: 100
        }
        break
      }
      case 'ticker': {
        newObj.data[0] = {
          title: moduleData.value.title,
          tickerValue: 0
        }
        break
      }      case 'timer': {
        newObj.data[0] = {
          title: moduleData.value.title,
          message: '',
          durationHours: 0,
          durationMinutes: 5,
          durationSeconds: 0,
          repeatEnabled: false,
          repeatIntervalMinutes: 30,
          timerEndTime: null,
          timerPaused: false,
          timerRemaining: 0,
          timerRepeating: false,
          timerRepeatNextAt: null
        }
        break
      }
      case 'quests': {
        newObj.data[0] = {
          title: moduleData.value.title,
          quests: [
            // dummyData.quests
          ]
        }
        break
      }
      case 'dailies': {
        newObj.data[0] = {
          title: moduleData.value.title,
          dailyQuests: [
            // dummyData.dailies
          ]
        }
        break
      }
      case 'sleep': {
        newObj.data[0] = {
          title: moduleData.value.title,
          // Anzeige-Zeitraum der Statistik (Tage)
          rangeDays: 3
        }
        break
      }
      case 'note': {
        newObj.data[0] = {
          title: moduleData.value.title,
          note: ''
        }
        break
      }
      case 'inventory': {
        newObj.data[0] = {
          title: moduleData.value.title,
          items: [
            // dummyData.inventory
          ]
        }
        break
      }
    }

    list.value.push(newObj)
  }

  reloadPageBuilderHeight()
}

// endregion

// region HELPER FUNCTIONS

/**
 * Reset input mask
 */
function resetMask() {
  moduleData.value = {title: ''}
}

/**
 * Recalculate the page builder container height
 */
function reloadPageBuilderHeight() {
  // clear timeout
  // let timeout = null

  // if (timeout) {
  //   timeout.clearTimeout()
  // }

  // set timeout to wait for a bit, so the DOM can load
  // timeout = setTimeout(() => {
  setTimeout(() => {
    if (refToolbarArea.value && refListArea.value) {
      // set initial values
      const listAreaHeight = refListArea.value.$el.clientHeight
      const toolbarAreaHeight = refToolbarArea.value.$el.clientHeight
      let height

      if (toolbarAreaHeight === 0 && listAreaHeight === 0) {
        height = initialHeight // fallback height
      } else if (listAreaHeight === 0) {
        height = toolbarAreaHeight
      } else {
        height = toolbarAreaHeight + listAreaHeight + 15 // add bottom padding
      }

      containerHeight.value = height
    }
  }, 20)
}

// endregion
</script>
