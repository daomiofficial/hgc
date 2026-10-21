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

        <q-separator />

        <!-- ------------------ -->
        <!-- SECTION: CLOUD-SYNC (V0.4) -->
        <!-- ------------------ -->
        <q-expansion-item
          group="header-settings"
          icon="mdi-cloud-sync-outline"
          label="Cloud-Sync"
          caption="Zwischen PC und Handy"
          @show="refreshSyncStatus"
        >
          <q-separator inset/>

          <q-card-section class="q-gutter-sm">
            <div class="text-body2">
              Synchronisiert die Workout-Statistiken über HGC-Cloud.
              Melde dich auf ALLEN Geräten mit derselben
              E-Mail-Adresse und demselben Passwort an –
              dann zeigt dasselbe Fach beiden Geräten dieselben Daten.
            </div>

            <!-- STATUS: NICHT ANGEMELDET -->
            <template v-if="!syncUserEmail">
              <q-input
                v-model="syncEmail"
                dense
                outlined
                type="email"
                label="E-Mail-Adresse (kein Postfach nötig)"
                @keyup.enter="handleSyncLogin"
              />

              <q-input
                v-model="syncPassword"
                dense
                outlined
                type="password"
                label="Passwort"
                @keyup.enter="handleSyncLogin"
              />

              <q-btn
                flat
                no-caps
                dense
                align="left"
                icon="mdi-login"
                label="Anmelden"
                :loading="syncBusy"
                @click="handleSyncLogin"
              />

              <div class="text-caption text-grey-7">
                Beim ersten Klick wird das Konto automatisch angelegt.
                Ohne Anmeldung bzw. ohne Verbindung läuft
                alles wie gewohnt nur lokal weiter.
              </div>
            </template>

            <!-- STATUS: ANGEMELDET -->
            <template v-else>
              <div class="text-body2">
                Angemeldet als {{ syncUserEmail }}
              </div>

              <div
                v-if="syncStatusLine"
                class="text-caption text-grey-7"
              >
                {{ syncStatusLine }}
              </div>

              <q-btn
                flat
                no-caps
                dense
                align="left"
                icon="mdi-cloud-sync"
                label="Jetzt synchronisieren"
                :loading="syncBusy"
                @click="handleSyncRun"
              />

              <q-btn
                flat
                no-caps
                dense
                align="left"
                icon="mdi-logout"
                label="Abmelden"
                @click="handleSyncLogout"
              />

              <div class="text-caption text-grey-7">
                Pilot-Bereich: Workout-Statistiken.
                Weitere Bereiche folgen mit V0.6.
              </div>
            </template>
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


  <!-- --------------------------------------- -->
  <!-- DIALOG: SYNC ERST-SYNC-WAHL (V0.4)     -->
  <!-- --------------------------------------- -->
  <q-dialog
    v-model="showBootstrapDialog"
    persistent
    @hide="bootstrapContext = null"
  >
    <q-card style="min-width: 320px; max-width: 420px;">
      <q-card-section>
        <div class="text-h6">Zwei Stände vorhanden</div>
      </q-card-section>

      <q-separator/>

      <q-card-section
        v-if="bootstrapContext"
        class="q-gutter-sm"
      >
        <div class="text-body2">
          Auf dem Server liegt ein Stand
          (Zählstand {{ bootstrapContext.serverDoc.revision }},
          zuletzt {{ bootstrapContext.serverTime }},
          Gerät {{ bootstrapContext.serverDevice }}),
          und auf diesem Gerät stehen
          <b>{{ bootstrapContext.localEntries }}</b> Einträge.
          Was soll gelten?
        </div>

        <div class="text-caption text-grey-7">
          Nichts wird stillschweigend überschrieben –
          der jeweils andere Stand wird vorher als Datei gesichert.
        </div>
      </q-card-section>

      <q-card-actions
        align="stretch"
        class="column q-pa-sm"
      >
        <q-btn
          unelevated
          color="primary"
          no-caps
          label="Serverstand laden (diese Daten werden ersetzt)"
          :disable="syncBusy"
          @click="applyBootstrapServer"
        />

        <q-btn
          outline
          color="primary"
          no-caps
          label="Lokalen Stand behalten &amp; hochladen"
          :disable="syncBusy"
          @click="applyBootstrapLocal"
        />

        <q-btn
          flat
          no-caps
          label="Abbrechen"
          v-close-popup
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {ref, onMounted} from "vue";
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
  importFullBackup,
  downloadStoresAsBackup
} from '@/services/backup/fullBackupService'

import {
  SYNC_STORE,
  getSessionEmail,
  signInOrSignUp,
  signOut,
  evaluateSync,
  pushStore,
  pullStore
} from '@/services/sync/syncService'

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

// for cloud sync (V0.4)
const syncEmail = ref('')
const syncPassword = ref('')
const syncUserEmail = ref(null)
const syncStatusLine = ref('')
const syncBusy = ref(false)
const showBootstrapDialog = ref(false)
const bootstrapContext = ref(null)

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


// region FUNCTIONS - CLOUD SYNC (V0.4)

/**
 * Aktualisiert Anmelde- und Sync-Statuszeile der Cloud-Sektion.
 * Liest nur die Sync-Hülle – die Store-Daten bleiben unberührt.
 */
async function refreshSyncStatus() {
  try {
    syncUserEmail.value = await getSessionEmail()

    if (!syncUserEmail.value) {
      syncStatusLine.value = ''
      return
    }

    const info = await storageService.getSyncInfo(SYNC_STORE)

    syncStatusLine.value = info?.lastSyncedAt
      ? `Zuletzt synchronisiert: ` +
        `${new Date(info.lastSyncedAt).toLocaleString('de-DE')} ` +
        `(Zählstand ${info.lastSyncedRevision ?? '–'})`
      : 'Noch nie synchronisiert.'
  } catch {
    // Statuszeile ist reine Anzeige – Fehler bleiben ohne Folgen.
  }
}

/**
 * Zeigt einen Fehlerdialog mit Nutzer-Text UND loggt die
 * vollständige Fehlerkette (cause) in die Konsole – damit bei
 * Serverproblemen der technische Grund sichtbar bleibt.
 *
 * @param {string} title Dialogtitel
 * @param {*} error Gefangener Fehler
 * @param {string} fallback Text, wenn kein Error-Objekt vorliegt
 */
function showSyncError(title, error, fallback) {
  console.error(`${title}:`, error)

  const message = error instanceof Error ? error.message : fallback
  const technical = error?.cause?.message ?? null

  Dialog.create({
    title,
    message: technical
      ? `${message} (Technischer Grund: ${technical})`
      : message,
    ok: {label: 'Schließen', flat: true},
  })
}

async function handleSyncLogin() {
  const email = syncEmail.value.trim().toLowerCase()
  const password = syncPassword.value

  if (!email || !password) {
    Dialog.create({
      title: 'Anmeldung',
      message: 'Bitte E-Mail-Adresse und Passwort eintragen.',
      ok: {label: 'Schließen', flat: true},
    })
    return
  }

  if (syncBusy.value) return

  syncBusy.value = true

  try {
    await signInOrSignUp(email, password)

    syncEmail.value = email
    syncPassword.value = ''

    await refreshSyncStatus()

    Notify.create({
      type: 'positive',
      message: 'Angemeldet',
      icon: 'check_circle',
      position: 'top',
      timeout: 2500,
    })
  } catch (error) {
    showSyncError(
      'Anmeldung fehlgeschlagen',
      error,
      'Unbekannter Fehler bei der Anmeldung.'
    )
  } finally {
    syncBusy.value = false
  }
}

async function handleSyncLogout() {
  await signOut()
  await refreshSyncStatus()

  Notify.create({
    type: 'info',
    message: 'Abgemeldet – deine lokalen Daten bleiben erhalten',
    icon: 'info',
    position: 'top',
    timeout: 2500,
  })
}

/**
 * Der eine Sync-Knopf: bewertet den Zustand (syncService) und
 * führt die sichere Aktion aus. Es gibt keinen Pfad, auf dem
 * Daten still überschrieben werden.
 */
async function handleSyncRun() {
  if (syncBusy.value) return

  syncBusy.value = true

  try {
    const result = await evaluateSync(SYNC_STORE)

    switch (result.action) {
      case 'uptodate':
        if (result.revision === null) {
          Notify.create({
            type: 'info',
            message: 'Noch nichts vorhanden zum Synchronisieren',
            icon: 'info',
            position: 'top',
            timeout: 3000,
          })
        } else {
          Notify.create({
            type: 'info',
            message: 'Alles aktuell',
            caption: `Zählstand ${result.revision}`,
            icon: 'info',
            position: 'top',
            timeout: 3000,
          })
        }
        break

      case 'push': {
        const revision = await pushStore(SYNC_STORE)

        await refreshSyncStatus()

        Notify.create({
          type: 'positive',
          message: 'Hochgeladen',
          caption: `Zählstand ${revision}`,
          icon: 'cloud_upload',
          position: 'top',
          timeout: 3000,
        })
        break
      }

      case 'pull':
        await pullStore(SYNC_STORE, result.server)
        showPullDoneDialog(result.server.revision)
        break

      case 'bootstrap':
        bootstrapContext.value = {
          storeKey: SYNC_STORE,
          serverDoc: result.server,
          localEntries: result.localEntries,
          serverTime: new Date(result.server.updated_at).toLocaleString('de-DE'),
          serverDevice: result.server.device_id
            ? result.server.device_id.slice(0, 8)
            : 'unbekannt',
        }
        showBootstrapDialog.value = true
        break

      case 'conflict':
        showConflictDialog(result.server)
        break
    }
  } catch (error) {
    showSyncError(
      'Synchronisierung fehlgeschlagen',
      error,
      'Unbekannter Fehler beim Synchronisieren.'
    )
  } finally {
    syncBusy.value = false
  }
}

/**
 * Nach einem Pull ohne Datenverlust: kurze Rückmeldung +
 * Neustart, damit alle abgeleiteten Ansichten den neuen Stand
 * zeigen – dieselbe Strategie wie beim Backup-Import.
 *
 * @param {number} revision Der übernommene Zählstand
 */
function showPullDoneDialog(revision) {
  Dialog.create({
    title: 'Serverstand übernommen',
    message:
      `Zählstand ${revision} wurde geladen. ` +
      'Die App wird neu gestartet.',
    ok: {label: 'Neu starten'},
    persistent: true,
  }).onOk(() => {
    $router.go(0)
  })
}

/**
 * Gemeinsamer Weg "lokal ersetzen": vorher den lokalen Stand als
 * Datei sichern (Sicherheitsnetz wie beim Backup-Import), dann
 * den Serverstand laden, dann Neustart.
 *
 * @param {string} storeKey Eintrag aus STORAGE_KEYS
 * @param {Object} serverDoc Serverzeile aus evaluateSync
 */
async function applyPullWithBackup(storeKey, serverDoc) {
  if (syncBusy.value) return

  syncBusy.value = true

  try {
    const {filename} = await downloadFullBackup({suffix: '-prepul'})

    await pullStore(storeKey, serverDoc)

    showBootstrapDialog.value = false

    Dialog.create({
      title: 'Serverstand übernommen',
      message:
        'Der Serverstand wurde geladen. ' +
        `Dein vorheriger Stand: ${filename}. ` +
        'Die App wird neu gestartet.',
      ok: {label: 'Neu starten'},
      persistent: true,
    }).onOk(() => {
      $router.go(0)
    })
  } catch (error) {
    showSyncError(
      'Übernahme fehlgeschlagen',
      error,
      'Der Serverstand konnte nicht geladen werden.'
    )
  } finally {
    syncBusy.value = false
  }
}

function applyBootstrapServer() {
  if (!bootstrapContext.value) return

  return applyPullWithBackup(
    bootstrapContext.value.storeKey,
    bootstrapContext.value.serverDoc
  )
}

/**
 * Erst-Sync-Wahl: lokalen Stand behalten & hochladen.
 * Sicherheitsnetz: DER SERVERSTAND geht vorher als Backup-Datei
 * raus – gleiche Dateiform wie das Vollbackup, also jederzeit
 * über "Vollständiges Backup einspielen" zurückholbar.
 */
async function applyBootstrapLocal() {
  if (syncBusy.value || !bootstrapContext.value) return

  syncBusy.value = true

  try {
    const {storeKey, serverDoc} = bootstrapContext.value

    const filename = downloadStoresAsBackup(
      {[storeKey]: serverDoc.payload.data},
      {
        suffix: '-serversync',
        schemaVersion: serverDoc.payload.schemaVersion
      }
    )

    const revision = await pushStore(storeKey, {
      expectedRevision: serverDoc.revision
    })

    showBootstrapDialog.value = false

    await refreshSyncStatus()

    Notify.create({
      type: 'positive',
      message: 'Lokaler Stand hochgeladen',
      caption:
        `Zählstand ${revision} – vorheriger Serverstand: ${filename}`,
      icon: 'cloud_upload',
      position: 'top',
      timeout: 5000,
    })
  } catch (error) {
    showSyncError(
      'Hochladen fehlgeschlagen',
      error,
      'Der lokale Stand konnte nicht hochgeladen werden.'
    )
  } finally {
    syncBusy.value = false
  }
}

/**
 * Beidseitig geändert: Klartext statt Raten (V0.4 verweigert,
 * V0.5 bringt den Merge). "Serverstand laden" ist die bewusste
 * Zusatzoption – sie ist auch der Ausweg, falls der Sync je in
 * eine Sackgasse gerät.
 *
 * @param {Object|null} server Aktuelle Serverzeile
 */
function showConflictDialog(server) {
  const serverInfo = server
    ? `Server: Zählstand ${server.revision}, zuletzt ` +
      `${new Date(server.updated_at).toLocaleString('de-DE')}.`
    : 'Auf dem Server ist kein Stand mehr vorhanden.'

  Dialog.create({
    title: 'Konflikt – beide Seiten geändert',
    message:
      `Seit deinem letzten Sync wurde auf dem Server geschrieben ` +
      `UND hier lokal. Aus Sicherheit wird nichts überschrieben. ` +
      `${serverInfo} Entweder weiter lokal arbeiten und später ` +
      'erneut synchronisieren – oder den Serverstand laden ' +
      '(lokal ersetzt, mit Sicherungsdatei). Die elegante Lösung ' +
      '(Merge beider Stände) kommt mit V0.5.',
    cancel: {label: 'Verstanden', flat: true},
    ok: {label: 'Serverstand laden', color: 'negative'},
    persistent: true,
  }).onOk(() => {
    return applyPullWithBackup(SYNC_STORE, server)
  })
}

// Beim Start der App den Anmelde-/Sync-Status ermitteln
// (beim Öffnen der Sektion zusätzlich über @show).
onMounted(refreshSyncStatus)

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
