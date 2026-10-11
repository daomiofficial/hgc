<template>
  <q-btn
    flat
    round
    dense
    icon="settings"
  >
    <q-menu>
      <q-list style="min-width: 240px">
        <q-item-label
          header
          class="layout-settings__header row"
        >
          Layout-Einstellungen

          <q-space/>

          <q-btn
            class="admin-button"
            dense
            flat
            size="xs"
            :ripple="false"
            @click="handleAdminButton"
          />
        </q-item-label>

        <!-- SETTING: REVEAL LAYOUT HEADER -->
        <q-item
          clickable
          dense
          class="layout-settings__option"
          @click="storeConfig.settings.revealLayoutHeader = !storeConfig.settings.revealLayoutHeader"
        >
          <q-item-section>
            Header beim Scrollen ausblenden
          </q-item-section>

          <q-item-section side>
            <q-toggle
              v-model="storeConfig.settings.revealLayoutHeader"
              @click.stop
            />
          </q-item-section>
        </q-item>

        <!-- SETTING: DARK MODE -->
        <q-item-label
          header
          class="layout-settings__header"
        >
          Erscheinungsbild
        </q-item-label>

        <q-item
          clickable
          dense
          class="layout-settings__option"
          @click="storeConfig.settings.darkmodeActive = true"
        >
          <q-item-section>
            Dunkel
          </q-item-section>

          <q-item-section side>
            <q-radio
              dense
              v-model="storeConfig.settings.darkmodeActive"
              :val="true"
              @click.stop
            />
          </q-item-section>
        </q-item>

        <q-item
          clickable
          dense
          class="layout-settings__option"
          @click="storeConfig.settings.darkmodeActive = false"
        >
          <q-item-section>
            Hell
          </q-item-section>

          <q-item-section side>
            <q-radio
              dense
              v-model="storeConfig.settings.darkmodeActive"
              :val="false"
              @click.stop
            />
          </q-item-section>
        </q-item>

        <q-item
          clickable
          dense
          class="layout-settings__option"
          @click="storeConfig.settings.darkmodeActive = null"
        >
          <q-item-section>
            System
          </q-item-section>

          <q-item-section side>
            <q-radio
              dense
              v-model="storeConfig.settings.darkmodeActive"
              :val="null"
              @click.stop
            />
          </q-item-section>
        </q-item>

        <!-- SETTING: BACKGROUND STARS -->
        <q-item-label
          header
          class="layout-settings__header"
        >
          Background Stars
        </q-item-label>

        <q-item
          clickable
          dense
          class="layout-settings__option"
          @click="storeConfig.settings.backgroundStars = 'off'"
        >
          <q-item-section>
            Aus
          </q-item-section>

          <q-item-section side>
            <q-radio
              dense
              v-model="storeConfig.settings.backgroundStars"
              val="off"
              @click.stop
            />
          </q-item-section>
        </q-item>

        <q-item
          clickable
          dense
          class="layout-settings__option"
          @click="storeConfig.settings.backgroundStars = 'background'"
        >
          <q-item-section>
            Im Hintergrund
          </q-item-section>

          <q-item-section side>
            <q-radio
              dense
              v-model="storeConfig.settings.backgroundStars"
              val="background"
              @click.stop
            />
          </q-item-section>
        </q-item>

        <q-item
          clickable
          dense
          class="layout-settings__option"
          @click="storeConfig.settings.backgroundStars = 'overlay'"
        >
          <q-item-section>
            Über dem Inhalt
          </q-item-section>

          <q-item-section side>
            <q-radio
              dense
              v-model="storeConfig.settings.backgroundStars"
              val="overlay"
              @click.stop
            />
          </q-item-section>
        </q-item>

        <!-- SETTING: COLOURING -->
        <q-item-label
          header
          class="layout-settings__header"
        >
          Colouring
        </q-item-label>

        <q-item
          dense
          class="layout-settings__option"
          style="padding-bottom: 8px;"
        >
          <color-input-field
            class="col-12 q-mr-sm q-mt-sm"
            style="max-width: 350px"
            :label="$t('RLG.settings.color.primary')"
            :default-color="getCssVar('primary')"
            dense
            :modelValue="storeConfig.settings.colorPrimary"
            @update:model-value="(color) => updateColor(color, 'colorPrimary')"
            @resetColor="() => storeConfig.settings.colorPrimary = initialData.colorPrimary"
          />
        </q-item>
      </q-list>
    </q-menu>
  </q-btn>

  <!-- DIALOG: ADMIN -->
  <q-dialog
    v-model="showAdminDialog"
    persistent
  >
    <q-card style="min-width: 350px;">
      <q-card-section>
        <div class="text-h6">Admin-Tools</div>
      </q-card-section>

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

      <q-separator/>

      <q-card-actions align="right">
        <q-btn
          flat
          label="Schließen"
          v-close-popup
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {ref} from "vue";
import {useRouter} from "vue-router";
import {getCssVar, setCssVar} from "quasar";
import {useStoreConfig} from '@/stores/storeConfig'
import ColorInputField from "@/components/general/ColorInputField.vue";

// region VARIABLES

// frameworks
const $router = useRouter()

// stores
const storeConfig = useStoreConfig()

// objects
const initialData = ref({
  colorPrimary: getCssVar('primary'),
  // colorBackground: getCssVar('accent')
})

const adminClickCount = ref(0)
const showAdminDialog = ref(false)

// endregion

// region FUNCTIONS

function handleAdminButton() {
  adminClickCount.value++

  if (adminClickCount.value >= 5) {
    showAdminDialog.value = true
    adminClickCount.value = 0
  }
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
      storeConfig.settings.colorPrimary = color
      break
    // case 'colorBackground':
    //   setCssVar('accent', color)
    //   storeConfig.settings.colorBackground = color
    //   break
  }
}

/**
 * RESETS RLG SETTINGS OR PAGE DATA
 * @param resetSettings
 * @param resetPage
 */
function reset(resetSettings = false, resetPage = false) {
  if (resetSettings) {
    localStorage.removeItem('hgc-config')
    localStorage.removeItem('rlg.settings')
  }


  if (resetPage) {
    const settingsKeys = [
      'hgc-config',
      'rlg.settings',
      'hgc-skilltree-settings',
      // Weitere Settings-Keys hier ergänzen
    ]

    for (const key of Object.keys(localStorage)) {
      if (!settingsKeys.includes(key)) {
        localStorage.removeItem(key)
      }
    }
  }


  $router.go(0)
}

// endregion
</script>

<style scoped>
.layout-settings__header {
  padding-top: 8px;
  padding-bottom: 4px;
}

.layout-settings__option {
  min-height: 28px;
  padding-top: 0;
  padding-bottom: 0;
}

.admin-button {
  width: 32px;
  padding: 0;
  opacity: 0;
  cursor: default;
  pointer-events: auto;

  &:hover,
  &:focus,
  &:active {
    background: transparent !important;
    box-shadow: none !important;
    outline: none !important;
  }

  &::before {
    display: none !important;
  }
}
</style>
