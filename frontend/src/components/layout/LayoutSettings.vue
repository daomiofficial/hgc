<template>
  <q-btn
    flat
    round
    dense
    icon="settings"
    :size="$q.screen.lt.xs ? 'sm' : 'md'"
  >
    <q-menu v-model="settingsMenuOpen">
      <q-list style="min-width: 280px">
        <!-- ---------------------------------- -->
        <!-- SECTION: LAYOUT & ERSCHEINUNGSBILD -->
        <!-- ---------------------------------- -->
        <q-expansion-item
          group="header-settings"
          icon="mdi-tune"
          label="Layout & Erscheinungsbild"
          caption="Darstellung und Farben"
        >
          <q-separator inset/>

          <q-list dense>
            <!-- Header + Adm*n-Button -->
            <q-item-label
              header
              class="layout-settings__header row"
            >
              Layout-Einstellungen

              <q-space />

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
              <ColorInputField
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
        </q-expansion-item>

        <q-separator />

        <!-- ------------------------ -->
        <!-- SECTION: DATENVERWALTUNG -->
        <!-- ------------------------ -->
        <q-expansion-item
          group="header-settings"
          icon="mdi-database"
          label="Datenverwaltung"
          caption="Backup und Wiederherstellung"
        >
          <q-separator inset/>

          <q-card-section class="q-gutter-sm">
            <div class="text-body2">
              Sichere ALLE HGC-Daten als eine Datei:
              Workouts, Statistiken, Video Library, Skilltrees,
              Quests und Einstellungen.
            </div>

            <q-btn
              flat
              no-caps
              dense
              align="left"
              icon="download"
              label="Vollständiges Backup herunterladen"
              @click="handleFullBackupExport"
            />

            <q-file
              v-model="fullBackupFile"
              accept=".json,application/json"
              dense
              outlined
              clearable
              label="Vollständiges Backup einspielen"
              :loading="fullBackupImporting"
              @update:model-value="handleFullBackupImport"
            />

            <q-separator spaced/>

            <div class="text-body2 text-grey-7">
              Nur der RLG-Bereich (Module &amp; Einstellungen):
            </div>

            <q-btn
              flat
              no-caps
              dense
              align="left"
              icon="download"
              label="RLG-Backup erstellen"
              @click="handleRLGBackupExport"
            />

            <q-file
              v-model="rlgBackupFile"
              accept=".json,application/json"
              dense
              outlined
              clearable
              label="RLG-Backup auswählen"
              :loading="rlgBackupImporting"
              @update:model-value="handleRLGBackupImport"
            />

          </q-card-section>
        </q-expansion-item>
      </q-list>
    </q-menu>
  </q-btn>


  <!-- ------------- -->
  <!-- DIALOG: ADMIN -->
  <!-- ------------- -->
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
import {useQuasar, getCssVar, setCssVar, Dialog, Notify} from "quasar";

import {useStoreConfig} from '@/stores/storeConfig'
import { useRLGPagesStore } from '@/stores/RLG/page-store'
import { useRLGSettingsStore } from '@/stores/RLG/settings-store'

import { downloadRLGBackup } from '@/services/backup/rlgBackupService'
import { readRLGBackupFile, importRLGBackup } from '@/services/backup/rlgBackupImportService'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {
  downloadFullBackup,
  readFullBackupFile,
  importFullBackup
} from '@/services/backup/fullBackupService'

import ColorInputField from "@/components/general/ColorInputField.vue";

// region VARIABLES

// frameworks
const $q = useQuasar()
const $router = useRouter()

// stores
const storeConfig = useStoreConfig()
// for backup
const rlgPagesStore = useRLGPagesStore()
const rlgSettingsStore = useRLGSettingsStore()
const rlgBackupFile = ref(null)
const rlgBackupImporting = ref(false)

// for full backup (V0.2)
const fullBackupFile = ref(null)
const fullBackupImporting = ref(false)

// objects
const initialData = ref({
  colorPrimary: getCssVar('primary'),
  // colorBackground: getCssVar('accent')
})

// dialogs
const adminClickCount = ref(0)
const showAdminDialog = ref(false)
const settingsMenuOpen = ref(false)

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
      setCssVar('secondary', 'color-mix(in srgb, var(--q-primary) 60%, black)')
      setCssVar('accent', 'color-mix(in srgb, var(--q-primary) 80%, white)')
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
 *
 * Keys laufen über die Storage-Registry – neu registrierte Keys
 * werden automatisch berücksichtigt. Die Device-ID (hgc-device-id)
 * liegt bewusst außerhalb der Registry und bleibt erhalten:
 * sie ist keine Nutzerdaten.
 *
 * @param resetSettings
 * @param resetPage
 */
async function reset(resetSettings = false, resetPage = false) {
  if (resetSettings) {
    await storageService.remove(STORAGE_KEYS.config)
    await storageService.remove(STORAGE_KEYS.rlgSettings)
  }


  if (resetPage) {
    // Alles löschen, außer den Settings-Bereichen.
    const keepKeys = [
      STORAGE_KEYS.config,
      STORAGE_KEYS.rlgSettings,
      STORAGE_KEYS.skilltreeSettings,
      // Weitere Settings-Keys hier ergänzen
    ]

    for (const key of Object.values(STORAGE_KEYS)) {
      if (!keepKeys.includes(key)) {
        await storageService.remove(key)
      }
    }
  }


  $router.go(0)
}

// endregion

// region FUNCTIONS - FULL BACKUP (V0.2)

async function handleFullBackupExport() {
  try {
    const { backup } = await downloadFullBackup()

    Notify.create({
      type: 'positive',
      message: 'Vollständiges Backup heruntergeladen',
      caption: `${Object.keys(backup.stores).length} Bereiche gesichert.`,
      icon: 'check_circle',
      position: 'top',
      timeout: 3000,
    })
  } catch (error) {
    Dialog.create({
      title: 'Export fehlgeschlagen',
      message: error instanceof Error
        ? error.message
        : 'Das Backup konnte nicht erstellt werden.',
      ok: { label: 'Schließen', flat: true },
    })
  }
}

async function handleFullBackupImport(file) {
  if (!file) return

  let backup

  try {
    backup = await readFullBackupFile(file)
  } catch (error) {
    Dialog.create({
      title: 'Backup ungültig',
      message: error instanceof Error
        ? error.message
        : 'Die Datei konnte nicht gelesen werden.',
      ok: { label: 'Schließen', flat: true },
    })

    fullBackupFile.value = null
    return
  }

  Dialog.create({
    title: 'Vollständiges Backup einspielen?',
    message:
      `Backup vom ${new Date(backup.exportedAt).toLocaleString()} ` +
      `(${Object.keys(backup.stores).length} Bereiche). ` +
      'ALLE aktuellen HGC-Daten werden 1:1 durch den Backup-Stand ersetzt. ' +
      'Dein aktueller Stand wird vorher automatisch als separate Datei ' +
      'in deinen Download-Ordner gesichert – jederzeit umkehrbar.',
    cancel: { label: 'Abbrechen', flat: true },
    ok: { label: 'Sichern & Alles ersetzen', color: 'negative' },
    persistent: true,
  }).onCancel(() => {
    fullBackupFile.value = null
  }).onOk(async () => {
    if (fullBackupImporting.value) return

    fullBackupImporting.value = true

    try {
      // Sicherheitsnetz: aktueller Stand geht als eigene Datei raus,
      // BEVOR irgendetwas überschrieben wird.
      const { filename } = await downloadFullBackup({ suffix: '-preimport' })

      // Auf dem Handy landet der Download unsichtbar in Downloads –
      // dort gibt es vor dem Weitermachen eine sichtbare Rückfrage.
      // Am PC zeigt der Browser den Download ohnehin an.
      if ($q.platform.is.mobile) {
        const proceed = await new Promise((resolve) => {
          Dialog.create({
            title: 'Sicherung gestartet',
            message:
              'Dein aktueller Stand wurde als Datei gesichert: ' +
              `<b>${filename}</b>. ` +
              'Sie liegt in den Downloads deines Browsers – ' +
              'auf dem Handy gibt es dafür keine Vorschau. ' +
              'Danach werden alle HGC-Daten ersetzt. ' +
              'Abbrechen verändert nichts.',
            cancel: { label: 'Abbrechen', flat: true },
            ok: { label: 'Weiter mit dem Import', color: 'negative' },
            persistent: true,
          })
            .onOk(() => resolve(true))
            .onCancel(() => resolve(false))
        })

        if (!proceed) {
          Notify.create({
            type: 'info',
            message: 'Import abgebrochen – deine Daten wurden nicht verändert',
            icon: 'info',
            position: 'top',
            timeout: 2500,
          })
          return
        }
      }

      const result = await importFullBackup(file)

      settingsMenuOpen.value = false

      Dialog.create({
        title: 'Backup eingespielt',
        message:
          `${result.importedKeys.length} Bereiche übernommen` +
          (result.removedKeys.length > 0
            ? `, ${result.removedKeys.length} entfernt. `
            : '. ') +
          `Dein vorheriger Stand: ${filename}. ` +
          'Die App wird jetzt neu gestartet.',
        ok: { label: 'Neu starten' },
        persistent: true,
      }).onOk(() => {
        $router.go(0)
      })
    } catch (error) {
      Dialog.create({
        title: 'Import fehlgeschlagen',
        message: error instanceof Error
          ? error.message
          : 'Die Daten konnten nicht eingespielt werden.',
        ok: { label: 'Schließen', flat: true },
      })
    } finally {
      fullBackupImporting.value = false
      fullBackupFile.value = null
    }
  })
}

// endregion

// region FUNCTIONS - BACKUP
function handleRLGBackupExport() {
  downloadRLGBackup(rlgPagesStore, rlgSettingsStore)
}

async function handleRLGBackupImport(file) {
  if (!file) return

  let backup

  try {
    backup = await readRLGBackupFile(file)
  } catch (error) {
    Dialog.create({
      title: 'Backup ungültig',
      message: error instanceof Error
        ? error.message
        : 'Die Datei konnte nicht gelesen werden.',
      ok: { label: 'Schließen', flat: true },
    })

    rlgBackupFile.value = null
    return
  }

  Dialog.create({
    title: 'RLG-Backup wiederherstellen?',
    message:
      `Backup vom ${new Date(backup.createdAt).toLocaleString()}. ` +
      `${backup.sections.pages.length} Module werden übernommen. ` +
      'Deine bisherigen RLG-Daten und Einstellungen werden ersetzt. ' +
      'Erstelle vorher ein Backup des aktuellen Standes.',
    cancel: { label: 'Abbrechen', flat: true },
    ok: { label: 'Wiederherstellen', color: 'negative' },
    persistent: true,
  }).onOk(async () => {
    if (rlgBackupImporting.value) return

    rlgBackupImporting.value = true

    try {
      await importRLGBackup(
        backup,
        rlgPagesStore,
        rlgSettingsStore,
      )

      settingsMenuOpen.value = false

      Notify.create({
        type: 'positive',
        message: 'RLG-Backup wiederhergestellt',
        caption: `${backup.sections.pages.length} Module importiert.`,
        icon: 'check_circle',
        position: 'top',
        timeout: 3000,
      })
    } catch (error) {
      Dialog.create({
        title: 'Import fehlgeschlagen',
        message: error instanceof Error
          ? error.message
          : 'Die Daten konnten nicht wiederhergestellt werden.',
        ok: { label: 'Schließen', flat: true },
      })
    } finally {
      rlgBackupImporting.value = false
      rlgBackupFile.value = null
    }
  })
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
