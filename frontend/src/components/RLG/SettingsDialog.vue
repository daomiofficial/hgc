<template>
  <q-card style="min-width: 350px;">
    <!-- SECTION: Header -->
    <q-card-section class="row">
      <div class="h-2 text-primary">{{ $t('global.label.settings') }}</div>

      <q-space/>

      <q-btn
        flat round
        :icon="rlgSettingsStore.settings.fullscreen ? 'mdi-fullscreen-exit' : 'mdi-fullscreen'"
        @click="onFullscreen"
      >
        <q-tooltip v-if="rlgSettingsStore.settings.fullscreen" delay="300">{{
            $t('settings.fullscreen.off')
          }}
        </q-tooltip>
        <q-tooltip v-else delay="300">{{ $t('settings.fullscreen.on') }}</q-tooltip>
      </q-btn>
    </q-card-section>

    <q-separator/>

    <!-- SECTION: Page Builder -->
    <q-expansion-item
      class="h-4"
      default-opened
      group="settings"
      :label="$t('global.label.pagebuilder')"
      :aria-label="$t('global.label.pagebuilder')"
    >
      <q-separator inset/>

      <q-card-section>
        <page-builder-form/>
      </q-card-section>
    </q-expansion-item>

    <q-separator/>

    <!-- SECTION: UI -->
    <q-expansion-item
      class="h-4"
      group="settings"
      :label="$t('RLG.settings.title.UI')"
      :aria-label="$t('RLG.settings.title.UI')"
    >
      <q-separator inset/>

      <q-card-section class="flex" style="flex-direction: column">
        <!-- checkbox: enable fullscreen always on -->
        <!--<q-checkbox-->
        <!--  dense-->
        <!--  v-model="rlgSettingsStore.settings.fullscreen"-->
        <!--  :label="$t('RLG.settings.enable.header')"-->
        <!--/>-->

        <!-- INPUT: module title size -->
        <q-input
          v-model="rlgSettingsStore.settings.moduleTitleSize"
          :label="$t('module.title.size')"
          :aria-label="$t('module.title.size')"
          type="number"
          class="col-12 q-mr-sm q-mb-sm"
          outlined dense
        />

        <!-- CHECKBOX: modules dense -->
        <q-checkbox
          dense
          v-model="rlgSettingsStore.settings.modulesDense"
          :label="$t('module.dense')"
        />

        <!-- CHECKBOX: enable dense ticker module -->
        <q-checkbox
          dense
          v-model="rlgSettingsStore.settings.tickerModuleDense"
          :label="$t('module.ticker.dense')"
        />

        <!-- checkbox: enable Daomi header -->
        <!--        <q-checkbox-->
        <!--          dense-->
        <!--          v-model="rlgSettingsStore.settings.mainHeaderActive"-->
        <!--          :label="$t('RLG.settings.enable.header')"-->
        <!--        />-->

        <!-- checkbox: enable RLG title -->
        <q-checkbox
          dense
          v-model="rlgSettingsStore.settings.titleActive"
          :label="$t('RLG.settings.enable.title')"
        />

        <!-- checkbox: enable RLG subtitle -->
        <q-checkbox
          dense
          v-model="rlgSettingsStore.settings.subtitleActive"
          :label="$t('RLG.settings.enable.subtitle')"
        />

        <!-- checkbox: enable dense mode -->
        <q-checkbox
          dense
          v-model="rlgSettingsStore.settings.dense"
          :label="$t('RLG.settings.enable.dense')"
        />

        <!-- input-field: primary color -->
        <color-input-field
          class="col-12 q-mr-sm q-mt-sm"
          style="max-width: 350px"
          :label="$t('RLG.settings.color.primary')"
          :dense="rlgSettingsStore.settings.dense"
          :modelValue="rlgSettingsStore.settings.colorPrimary"
          @update:model-value="(color) => updateColor(color, 'colorPrimary')"
          @resetColor="() => rlgSettingsStore.settings.colorPrimary = initialData.colorPrimary"
        />

        <!-- input-field: background color -->
        <color-input-field
          class="col-12 q-mr-sm q-mt-sm"
          style="max-width: 350px"
          :label="$t('RLG.settings.color.background')"
          :dense="rlgSettingsStore.settings.dense"
          :modelValue="rlgSettingsStore.settings.colorBackground"
          @update:model-value="(color) => updateColor(color, 'colorBackground')"
          @resetColor="() => rlgSettingsStore.settings.colorBackground = initialData.colorBackground"
        />
      </q-card-section>
    </q-expansion-item>

    <q-separator/>

    <!-- SECTION: Debugging -->
    <q-expansion-item
      class="h-4"
      group="settings"
      :label="$t('RLG.settings.titledebugging')"
      :aria-label="$t('RLG.settings.titledebugging')"
    >
      <q-separator inset/>

      <q-card-section class="flex" style="flex-direction: column">
        <!-- BUTTON: Reset Settings -->
        <q-btn
          flat no-caps dense
          align="left"
          icon="mdi-reload"
          :label="$t('RLG.settings.button.resetSettings.title')"
          :aria-label="$t('RLG.settings.button.resetSettings.title')"
          @click="reset(true, false)"
        >
          <q-tooltip :delay="500">{{ $t('RLG.settings.button.resetSettings.tooltip') }}</q-tooltip>
        </q-btn>

        <!-- BUTTON: Reset Data -->
        <q-btn
          flat no-caps dense
          align="left"
          icon="mdi-reload"
          :label="$t('RLG.settings.button.resetData.title')"
          :aria-label="$t('RLG.settings.button.resetData.title')"
          @click="reset(false, true)"
        >
          <q-tooltip :delay="500">{{ $t('RLG.settings.button.resetData.tooltip') }}</q-tooltip>
        </q-btn>
      </q-card-section>
    </q-expansion-item>
  </q-card>
</template>

<script setup>
import {ref, watch} from 'vue'
import {useRouter} from 'vue-router'
import {getCssVar, setCssVar} from 'quasar'
import ColorInputField from "@/components/general/ColorInputField.vue"
import PageBuilderForm from "@/components/RLG/PageBuilderForm.vue"
import {useRLGSettingsStore} from "@/stores/RLG/settings-store"

// region VARIABLES

// framework
const $router = useRouter()
const rlgSettingsStore = useRLGSettingsStore()

// local
const initialData = ref({
  colorPrimary: getCssVar('primary'),
  colorBackground: getCssVar('accent')
})

// endregion

// region LIFECYCLE HOOKS
// SAVES SETTINGS WHEN THEY CHANGE
watch(
  () => rlgSettingsStore.settings,
  () => {
    rlgSettingsStore.saveStore()
  },
  {deep: true}
)
// endregion

// region FUNCTIONS

/**
 * Activate fullscreen
 */
function onFullscreen() {
  rlgSettingsStore.settings.fullscreen = !rlgSettingsStore.settings.fullscreen
  rlgSettingsStore.setFullscreen()
}

/**
 * Update color on every change in input field
 * @param color
 * @param field
 */
function updateColor(color, field) {
  switch (field) {
    case 'colorPrimary':
      setCssVar('primary', color)
      rlgSettingsStore.settings.colorPrimary = color
      break
    case 'colorBackground':
      setCssVar('accent', color)
      rlgSettingsStore.settings.colorBackground = color
      break
  }
}

// RESETS RLG SETTINGS OR PAGE DATA
function reset(resetSettings = false, resetPage = false) {
  if (resetSettings) {
    localStorage.removeItem('rlg.settings')
  }

  if (resetPage) {
    localStorage.removeItem('rlg.page')
  }

  $router.go(0)
}

// endregion
</script>
