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

            <!-- SETTING: DARK MODE (nur mobil – am Desktop sitzt der Toggle im Header) -->
            <q-item
              v-if="$q.screen.lt.sm"
              dense
              class="layout-settings__option"
            >
              <q-item-section>
                Dark Mode
              </q-item-section>

              <q-item-section side>
                <ToggleDarkMode/>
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
              Synchronisiert Statistiken, RLG, Ernährung, Herausforderungen und Ziele über HGC-Cloud.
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
                v-if="autoSyncLine"
                class="text-caption text-grey-7"
              >
                {{ autoSyncLine }}
              </div>

              <div
                v-if="syncStatusLines.length"
                class="text-caption text-grey-7"
              >
                <div
                  v-for="line in syncStatusLines"
                  :key="line.label"
                  class="sync-status-line"
                >
                  {{ line.text }}
                </div>
              </div>

              <q-btn
                flat
                no-caps
                dense
                align="left"
                icon="mdi-cloud-sync"
                label="Jetzt synchronisieren"
                :loading="syncBusy || syncAutoRunning"
                :disable="syncAuto"
                @click="handleSyncRun"
              >
                <!-- Auto-Sync ist an: Knopf bleibt sichtbar, erklärt
                     sich aber, statt klickbar zu sein. -->
                <q-tooltip v-if="syncAuto">
                  Auto-Sync ist aktiv – läuft automatisch. Ausschalten,
                  um manuell (mit Dialogen) zu synchronisieren.
                </q-tooltip>
              </q-btn>

              <q-btn
                flat
                no-caps
                dense
                align="left"
                icon="mdi-logout"
                label="Abmelden"
                @click="handleSyncLogout"
              />

              <q-separator inset class="q-mt-sm"/>

              <q-toggle
                v-model="syncAuto"
                dense
                class="q-mb-none"
                icon="mdi-autorenew"
                label="Auto-Sync"
              />

              <div class="text-caption text-grey-7">
                Synchronisiert automatisch bei Änderungen (kurz
                entprellt), beim Weggehen und beim Start. Nur mit
                Anmeldung – sonst bleibt alles lokal.
              </div>

              <q-toggle
                v-model="syncBackupAsk"
                dense
                class="q-mb-none"
                label="Vor dem Ersetzen nach Backup fragen"
              />

              <div class="text-caption text-grey-7">
                Wenn aus: die Backup-Entscheidung erscheint als
                Häkchen direkt in den Ersetzungs-Dialogen.
              </div>

              <div class="text-caption text-grey-7">
                Bereiche: Workout-Statistiken, RLG-Seite,
                RLG-Einstellungen. Weitere folgen mit V0.6.
              </div>
            </template>
          </q-card-section>
        </q-expansion-item>

        <!-- UPDATE: manuelle PWA-Prüfung -->
        <q-separator inset/>
        <q-item
          clickable
          dense
          class="layout-settings__option"
          @click="handlePwaCheck"
        >
          <q-item-section avatar>
            <q-icon name="system_update" size="xs" />
          </q-item-section>

          <q-item-section>
            Nach Update suchen
          </q-item-section>

          <q-item-section side>
            <q-spinner
              v-if="pwaChecking"
              size="xs"
              color="primary"
            />
          </q-item-section>
        </q-item>
      </q-list>

      <!-- Versionszeile (x.x.x.x): Fuß, unten rechts, klein/grau -->
      <q-separator/>
      <div class="text-right text-caption text-grey-6 q-px-md q-py-xs">
        {{ buildInfoLine }}
      </div>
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
        <div
          v-if="bootstrapContext?.storeLabel"
          class="text-caption text-grey-7"
        >
          Bereich: {{ bootstrapContext.storeLabel }}
        </div>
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
          du entscheidest über ein vorheriges Backup.
        </div>

        <q-checkbox
          v-if="!syncBackupAsk"
          v-model="inlineBackupWanted"
          dense
          label="Vorher lokales Backup anlegen"
        />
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
          @click="requestBootstrapReplace"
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


  <!-- ------------------------------------------------- -->
  <!-- DIALOG: BACKUP-WAHL VOR DEM ERSETZEN (V0.5)      -->
  <!-- Erscheint nur, wenn die Einstellung "vor dem     -->
  <!-- Ersetzen nach Backup fragen" AN ist (Default).   -->
  <!-- ------------------------------------------------- -->
  <q-dialog
    v-model="showBackupChoiceDialog"
    persistent
    @hide="backupChoiceContext = null"
  >
    <q-card style="min-width: 320px; max-width: 420px;">
      <q-card-section>
        <div class="text-h6">Vor dem Ersetzen sichern?</div>
      </q-card-section>

      <q-separator/>

      <q-card-section class="text-body2">
        Der lokale Stand wird durch den Serverstand ersetzt.
        Vorher ein lokales Backup anlegen? Es wird als Datei
        heruntergeladen und lässt sich jederzeit über
        "Vollständiges Backup einspielen" zurückholen.
      </q-card-section>

      <q-card-actions
        align="stretch"
        class="column q-pa-sm"
      >
        <q-btn
          unelevated
          color="primary"
          no-caps
          label="Ja, sichern &amp; laden"
          :disable="syncBusy"
          @click="resolveBackupChoice(true)"
        />

        <q-btn
          outline
          color="primary"
          no-caps
          label="Nein, direkt laden"
          :disable="syncBusy"
          @click="resolveBackupChoice(false)"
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


  <!-- ------------------------------------------------- -->
  <!-- DIALOG: SYNC-KONFLIKT (V0.5, nur noch Fallback)  -->
  <!-- Greift nur ohne Vergleichsbasis (Upgrade) oder   -->
  <!-- bei zurückgesetztem Server-Zählstand.            -->
  <!-- ------------------------------------------------- -->
  <q-dialog
    v-model="showConflictDialog"
    persistent
    @hide="conflictServer = null; conflictContext = null"
  >
    <q-card style="min-width: 320px; max-width: 440px;">
      <q-card-section>
        <div class="text-h6">Konflikt – automatisch nicht möglich</div>
        <div
          v-if="conflictContext?.label"
          class="text-caption text-grey-7"
        >
          Bereich: {{ conflictContext.label }}
        </div>
      </q-card-section>

      <q-separator/>

      <q-card-section
        v-if="conflictServer"
        class="q-gutter-sm"
      >
        <div class="text-body2">
          Auf dem Server liegt Zählstand
          {{ conflictServer.revision }}
          (zuletzt {{ new Date(conflictServer.updated_at).toLocaleString('de-DE') }}),
          und hier lokal hat es Änderungen gegeben.
          Ohne Vergleichsbasis (noch nie zusammengeführt)
          kann ich sicherheitshalber nichts zusammenführen –
          es wird nichts überschrieben.
        </div>

        <div class="text-caption text-grey-7">
          Entweder weiter lokal arbeiten und später erneut
          synchronisieren – oder den Serverstand laden. Die
          Zusammenführung greift automatisch, sobald einmal
          erfolgreich synchronisiert wurde.
        </div>

        <q-checkbox
          v-if="!syncBackupAsk"
          v-model="inlineBackupWanted"
          dense
          label="Vorher lokales Backup anlegen"
        />
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          flat
          no-caps
          label="Verstanden"
          v-close-popup
        />

        <q-btn
          unelevated
          color="negative"
          no-caps
          label="Serverstand laden"
          :disable="syncBusy"
          @click="requestConflictReplace"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {ref, onMounted, onUnmounted, watch} from "vue";
import {useRouter} from "vue-router";
import {useQuasar, getCssVar, setCssVar, Dialog, Notify} from "quasar";

import {useStoreConfig} from '@/stores/storeConfig'
import { useRLGPagesStore } from '@/stores/RLG/page-store'
import { useRLGSettingsStore } from '@/stores/RLG/settings-store'
import { useStoreWorkoutStatistics } from '@/stores/workout/storeWorkoutStatistics'
import { useStoreWorkouts } from '@/stores/workout/storeWorkouts'
import { useStoreNutrition } from '@/stores/nutrition/storeNutrition'
import { useChallengePageStore } from '@/stores/challenges/storeChallengePage'
import { useStoreStatisticsGoals } from '@/stores/storeStatisticsGoals'
import { useStoreQuestStatistics } from '@/stores/RLG/storeQuestStatistics'
import { useSkillTreeSettingsStore } from '@/stores/skilltree/settings-store'
import { useSkillTreeStore } from '@/stores/skilltree/skilltree-store'

import { downloadRLGBackup } from '@/services/backup/rlgBackupService'
import { readRLGBackupFile, importRLGBackup } from '@/services/backup/rlgBackupImportService'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {getBuildInfoLine} from '@/services/buildInfo'
import {
  PWA_CHECK_RESULT_EVENT,
  requestPwaUpdateCheck
} from '@/services/pwaUpdate'
import {
  downloadFullBackup,
  readFullBackupFile,
  importFullBackup,
  downloadStoresAsBackup
} from '@/services/backup/fullBackupService'

import {
  SYNC_STORE,
  SYNC_STORES,
  getSessionEmail,
  signInOrSignUp,
  signOut,
  evaluateSync,
  pushStore,
  pullStore,
  mergeAndPush
} from '@/services/sync/syncService'

import {autoSync} from '@/services/sync/autoSync'

import ColorInputField from "@/components/general/ColorInputField.vue";
import ToggleDarkMode from '@/components/toggle/ToggleDarkMode.vue'

// region VARIABLES

// frameworks
const $q = useQuasar()
const $router = useRouter()

// stores
const storeConfig = useStoreConfig()
// for backup
const rlgPagesStore = useRLGPagesStore()
const rlgSettingsStore = useRLGSettingsStore()
const workoutsStore = useStoreWorkouts()
const workoutStatisticsStore = useStoreWorkoutStatistics()
const nutritionStore = useStoreNutrition()
const challengePageStore = useChallengePageStore()
const statisticsGoalsStore = useStoreStatisticsGoals()
const questStatisticsStore = useStoreQuestStatistics()
const skillTreeSettingsStore = useSkillTreeSettingsStore()
const skillTreeStore = useSkillTreeStore()
const rlgBackupFile = ref(null)
const rlgBackupImporting = ref(false)

// for full backup (V0.2)
const fullBackupFile = ref(null)
const fullBackupImporting = ref(false)

// for cloud sync (V0.4)
const syncEmail = ref('')
const syncPassword = ref('')
const syncUserEmail = ref(null)
const syncStatusLines = ref([])
const syncBusy = ref(false)
const showBootstrapDialog = ref(false)
const bootstrapContext = ref(null)

// for cloud sync (V0.5: Merge + Backup-Wahl)
const syncBackupAsk = ref(true)          // Einstellung: Rückfrage vor Ersetzen
const inlineBackupWanted = ref(true)     // Häkchen in den Ersetzungs-Dialogen
const showBackupChoiceDialog = ref(false)
const backupChoiceContext = ref(null)
const showConflictDialog = ref(false)
const conflictServer = ref(null)
const conflictContext = ref(null)        // Sync-Eintrag zum Konfliktdialog

// Auto-Sync (V0.5+): Schalter neben dem Sync-Knopf. Greift nur mit
// Sitzung; ohne Anmeldung bleibt alles lokal (Quelle der Wahrheit).
const syncAuto = ref(false)
const syncAutoRunning = ref(false)       // stiller Lauf aktiv (Knopf-Ladezustand)
const autoSyncLine = ref('')             // Kurzzeile: lebt der Auto-Sync?

// objects
const initialData = ref({
  colorPrimary: getCssVar('primary'),
  // colorBackground: getCssVar('accent')
})

// dialogs
const adminClickCount = ref(0)
const showAdminDialog = ref(false)
const settingsMenuOpen = ref(false)

// Versionszeile im Fuß des Settings-Menüs (x.x.x.x, Konzept 21.10.2026)
const buildInfoLine = getBuildInfoLine()

// PWA-Update: manuelle Prüfung (Spinner im Settings-Menü)
const pwaChecking = ref(false)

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
 * PWA-Update: manuelle Prüfung anstoßen. Das Ergebnis kommt
 * asynchron als PWA_CHECK_RESULT_EVENT aus src-pwa/register-sw.js.
 */
function handlePwaCheck() {
  pwaChecking.value = true
  requestPwaUpdateCheck()

  // Sicherheitsnetz: im Dev-Modus (kein Service Worker) oder bei
  // einem verschluckten Ereignis den Spinner wieder ausblenden.
  setTimeout(() => {
    pwaChecking.value = false
  }, 4000)
}

/**
 * Zeigt das Ergebnis der manuellen Update-Prüfung.
 *
 * @param {CustomEvent} event detail.status:
 *   checking | available | downloading | current | unavailable | error
 */
function handlePwaCheckResult(event) {
  const status = event?.detail?.status

  // Eine andere Prüfung läuft bereits: Spinner anlassen.
  if (status === 'checking') {
    pwaChecking.value = true
    return
  }

  pwaChecking.value = false

  if (status === 'available') {
    Notify.create({
      type: 'info',
      message: 'Neue Version verfügbar',
      caption: 'Oben erscheint ein Hinweis. Dort kannst du neu laden.',
      icon: 'system_update',
      position: 'top',
      timeout: 5000,
    })
    return
  }

  if (status === 'downloading') {
    Notify.create({
      type: 'info',
      message: 'Neue Version wird geladen …',
      caption: 'Du wirst benachrichtigt, sobald sie bereit ist.',
      icon: 'cloud_download',
      position: 'top',
      timeout: 5000,
    })
    return
  }

  if (status === 'current') {
    Notify.create({
      type: 'positive',
      message: 'Du bist aktuell',
      caption: 'Es gibt keine neuere Version.',
      icon: 'done_all',
      position: 'top',
      timeout: 3000,
    })
    return
  }

  if (status === 'unavailable') {
    Notify.create({
      type: 'warning',
      message: 'Update-Prüfung nicht verfügbar',
      caption: 'Im Entwicklungsmodus gibt es keinen Service Worker.',
      icon: 'info',
      position: 'top',
      timeout: 4000,
    })
    return
  }

  if (status === 'error') {
    Notify.create({
      type: 'negative',
      message: 'Update-Prüfung fehlgeschlagen',
      caption: 'Bitte später erneut versuchen.',
      icon: 'error',
      position: 'top',
      timeout: 4000,
    })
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
 * Aktualisiert Anmelde- und Sync-Statuszeilen der Cloud-Sektion.
 * Liest nur die Sync-Hüllen – die Store-Daten bleiben unberührt.
 * V0.5.1: eine Zeile je Bereich (Statistiken, RLG-Seite,
 * RLG-Einstellungen), die Bereichsnamen stehen als Präfix.
 */
async function refreshSyncStatus() {
  try {
    syncUserEmail.value = await getSessionEmail()

    if (!syncUserEmail.value) {
      syncStatusLines.value = []
      return
    }

    const lines = []

    for (const store of SYNC_STORES) {
      const info = await storageService.getSyncInfo(store.key)

      // V0.5: die Sync-Zusammenfassung (z.B. Merge-Bericht-Zeile)
      // hängt an der Zeile – ohne sie nur der Zählstand.
      const summary = info?.lastSyncSummary
        ? ` – ${info.lastSyncSummary}`
        : ` (Zählstand ${info.lastSyncedRevision ?? '–'})`

      const text = info?.lastSyncedAt
        ? `Zuletzt synchronisiert: ` +
          `${new Date(info.lastSyncedAt).toLocaleString('de-DE')}` +
          `${summary}`
        : 'Noch nie synchronisiert.'

      lines.push({label: store.key, text: `${store.label}: ${text}`})
    }

    syncStatusLines.value = lines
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
  // Auto-Sync zuerst stoppen – ohne Sitzung läuft nichts mehr.
  autoSync.stop()
  syncAuto.value = false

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
 * Auto-Sync-Status aus dem Service in die UI spiegeln. Bei einem
 * beendeten Lauf werden die Statuszeilen aktualisiert (stiller Lauf
 * hat die Metadaten der Bereiche verändert).
 *
 * V0.5++: hat ein stiller Lauf lokal etwas ersetzt (Pull/Merge),
 * werden die betroffenen In-Memory-Stores nachgeladen – der Nutzer
 * sieht die Änderung OHNE manuellen Reload. Offene Ansichten, die
 * ihre Kopie nicht vom Store beziehen, aktualisieren sich weiter
 * erst beim nächsten Öffnen (bewusst kein harter Neustart wie beim
 * manuellen Sync, der würde mitten im Arbeiten unterbrechen).
 *
 * @param {Object} info Status-Objekt aus autoSync
 */
function handleAutoSyncState(info) {
  syncAutoRunning.value = Boolean(info?.started) && !info?.finished &&
    !info?.failed

  if (info?.started) {
    autoSyncLine.value = 'Auto-Sync: läuft …'
  }

  if (info?.skipped === 'no-session') {
    autoSyncLine.value = 'Auto-Sync: pausiert (nicht angemeldet)'
  }

  if (info?.finished) {
    syncAutoRunning.value = false

    const result = info.result ?? {}
    const failures = result.failures ?? []
    const time = new Date().toLocaleTimeString('de-DE')

    // Kurzzeile: zeigt, DASS der Auto-Sync lebt und wann er zuletzt
    // lief – die eigentliche Prüfhilfe beim Test.
    autoSyncLine.value = failures.length
      ? `Auto-Sync: ${time} – ${failures.length} Bereich(e) fehlgeschlagen`
      : result.revised
        ? `Auto-Sync: ${time} – Änderung übernommen`
        : `Auto-Sync: ${time} – geprüft`

    if (failures.length) {
      // Gebündelt statt pro Store; Quasar ersetzt dieselbe Gruppe,
      // damit wiederholte Läufe nicht den Bildschirm zupflastern.
      Notify.create({
        group: 'auto-sync-store-error',
        type: 'warning',
        message: `Auto-Sync: ${failures.length} Bereich(e) nicht aktualisiert`,
        caption: failures.map(failure => failure.label).join(', '),
        position: 'top',
        timeout: 5000,
      })
    }

    void refreshSyncStatus()

    if (result.revised) {
      void reloadRevisedStores(result.revisedKeys ?? [])
    }
  }

  if (info?.failed) {
    syncAutoRunning.value = false
    autoSyncLine.value = 'Auto-Sync: letzter Lauf fehlgeschlagen (offline?)'
  }
}

/**
 * Lädt die In-Memory-Stores nach, die ein stiller Lauf verändert hat.
 * Deckt alle Sync-Bereiche ab – alle haben loadStore(), das die
 * Daten nur aus localStorage liest (kein Netzwerk).
 *
 * @param {string[]} keys Betroffene Store-Keys (STORAGE_KEYS)
 */
async function reloadRevisedStores(keys) {
  const reloads = {
    [STORAGE_KEYS.workouts]: () => workoutsStore.loadStore(),
    [STORAGE_KEYS.workoutStatistics]: () => workoutStatisticsStore.loadStore(),
    [STORAGE_KEYS.questStatistics]: () => questStatisticsStore.loadStore(),
    [STORAGE_KEYS.rlgPage]: () => rlgPagesStore.loadStore(),
    [STORAGE_KEYS.rlgSettings]: () => rlgSettingsStore.loadStore(),
    [STORAGE_KEYS.nutrition]: () => nutritionStore.loadStore(),
    [STORAGE_KEYS.challenges]: () => challengePageStore.loadStore(),
    [STORAGE_KEYS.statisticsGoals]: () => statisticsGoalsStore.loadStore(),
    [STORAGE_KEYS.skilltrees]: () => skillTreeStore.loadStore(),
    [STORAGE_KEYS.skilltreeSettings]: () => skillTreeSettingsStore.loadStore(),
  }

  for (const key of keys) {
    const reload = reloads[key]

    if (!reload) continue

    try {
      await reload()
    } catch (error) {
      console.error('Store-Nachladen nach Auto-Sync fehlgeschlagen:', error)
    }
  }
}

/**
 * Einmalige Meldung nach einem STILLEN Merge: er verändert Daten,
 * das soll der Nutzer wissen (die Statuszeile zeigt sonst nichts
 * Aufdringliches).
 *
 * @param {Object} result Ergebnis aus runSilentSync
 */
function handleAutoSyncMerged(result) {
  const labels = result.merged.map(entry => entry.label).join(', ')

  Notify.create({
    type: 'info',
    message: 'Automatisch zusammengeführt',
    caption: `${labels} – beide Geräte zeigen jetzt denselben Stand.`,
    icon: 'merge_type',
    position: 'top',
    timeout: 4000,
  })
}

/**
 * Der eine Sync-Knopf (V0.5.1): bewertet ALLE Sync-Bereiche
 * (Workout-Statistiken, RLG-Seite, RLG-Einstellungen) und führt
 * je Bereich die sichere Aktion aus. Es gibt keinen Pfad, auf dem
 * Daten still überschrieben werden.
 *
 * Ablauf bewusst zweistufig:
 * 1. BEWERTEN (nur lesen) – alle Bereiche werden eingeteilt.
 * 2. AUSFÜHREN – automatische Aktionen laufen sofort; Bereiche mit
 *    Erst-Sync/Konflikt öffnen ihren Dialog (mit Bereichsnamen im
 *    Text). Am Ende EINE Zusammenfassung statt vieler Meldungen.
 */
async function handleSyncRun() {
  if (syncBusy.value) return

  syncBusy.value = true

  try {
    const run = createSyncRun()

    for (const store of SYNC_STORES) {
      try {
        const result = await evaluateSync(store.key)

        await applySyncResult(run, store, result)
      } catch (error) {
        // Ein Bereich darf die übrigen nicht blockieren.
        console.error(`[Sync] ${store.label} fehlgeschlagen:`, error)

        run.errors.push({
          label: store.label,
          message: error?.message ?? String(error)
        })
        run.lines.push(`${store.label}: fehlgeschlagen`)
      }
    }

    finishSyncRun(run)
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
 * Sammelbehälter eines Sync-Durchlaufs über alle Bereiche: merkt
 * sich die Ergebnisse in Klartext und ob am Ende ein Neustart nötig
 * ist (irgendwo wurde lokal etwas ersetzt/zusammengeführt).
 *
 * @returns {Object} Lauf-Objekt
 */
function createSyncRun() {
  return {
    lines: [],        // Klartext-Zeilen für die Zusammenfassung
    merged: [],       // Bereiche mit Dreier-Merge (für den Bericht)
    errors: [],       // Bereiche, die in diesem Lauf fehlgeschlagen sind
    restartNeeded: false, // mind. ein Bereich hat lokal Daten geändert
    manual: 0,        // Bereiche, die einen Dialog öffnen (warten auf Nutzer)
    any: false        // überhaupt etwas passiert?
  }
}

/**
 * Führt die Aktion EINES Bereichs aus und schreibt das Ergebnis in
 * den Lauf. Automatische Aktionen (push/pull/merge/uptodate) laufen
 * sofort; bootstrap/conflict öffnen den jeweiligen Dialog und der
 * Bereich wird nur gezählt (der Dialog übernimmt den Rest).
 *
 * @param {Object} run Lauf-Objekt aus createSyncRun
 * @param {{key: string, label: string}} store Sync-Eintrag
 * @param {Object} result Ergebnis aus evaluateSync
 */
async function applySyncResult(run, store, result) {
  switch (result.action) {
    case 'uptodate':
      run.any = true
      run.lines.push(
        result.revision === null
          ? `${store.label}: noch nichts vorhanden`
          : `${store.label}: aktuell (Zählstand ${result.revision})`
      )
      break

    case 'push': {
      const revision = await pushStore(store.key)

      run.any = true
      run.lines.push(`${store.label}: hochgeladen (Zählstand ${revision})`)
      break
    }

    case 'pull':
      await pullStore(store.key, result.server)

      run.any = true
      run.restartNeeded = true
      run.lines.push(`${store.label}: Serverstand übernommen`)
      break

    case 'merge': {
      const mergeResult = await mergeAndPush(store.key, result.server)

      run.any = true
      run.merged.push({store, mergeResult})

      if (mergeResult.localChanged) {
        run.restartNeeded = true
      }

      run.lines.push(
        `${store.label}: ` +
        (mergeResult.adopted
          ? 'Inhalte identisch, Zählstand übernommen'
          : 'zusammengeführt & hochgeladen')
      )
      break
    }

    case 'bootstrap':
      run.any = true
      run.manual++

      bootstrapContext.value = {
        storeKey: store.key,
        storeLabel: store.label,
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
      run.any = true
      run.manual++

      openConflictDialog(result.server, store)
      break
  }
}

/**
 * Eine Zusammenfassung am Ende statt einer Meldung je Bereich.
 * - Nur ein Bereich & nur "aktuell"/nichts: kurze Notify (wie V0.4).
 * - Merge-Bericht(e): eigener Dialog mit Neustart (V0.5-Logik).
 * - Sonst: Notify mit allen Zeilen als caption.
 *
 * @param {Object} run Lauf-Objekt aus createSyncRun
 */
function finishSyncRun(run) {
  // Fehler einzelner Bereiche melden – auch wenn zusätzlich Dialoge
  // für Erst-Sync/Konflikt warten.
  if (run.errors.length > 0) {
    Notify.create({
      group: 'sync-store-error',
      type: 'negative',
      message: `Synchronisierung: ${run.errors.length} Bereich(e) fehlgeschlagen`,
      caption: run.errors
        .map(error => `${error.label}: ${error.message}`)
        .join(' • '),
      position: 'top',
      timeout: 8000,
    })
  }

  // Es warten noch Dialoge (Erst-Sync/Konflikt) – die melden sich
  // selbst, hier keine zusätzliche Zusammenfassung.
  if (run.manual > 0) return

  void refreshSyncStatus()

  // Ein Bereich war schon "aktuell": nichts weiter zu melden ist ok,
  // bei mehreren Bereichen aber soll der Nutzer sehen, dass alle
  // geprüft wurden.
  if (run.merged.length > 0) {
    showMergeDoneDialog(run.merged, run.restartNeeded)
    return
  }

  if (!run.any) return

  const caption = run.lines.join(' • ')

  if (run.restartNeeded) {
    Dialog.create({
      title: 'Synchronisiert',
      message: `${caption}. Die App wird neu gestartet.`,
      ok: {label: 'Neu starten'},
      persistent: true,
    }).onOk(() => {
      $router.go(0)
    })
    return
  }

  Notify.create({
    type: 'positive',
    message: 'Synchronisiert',
    caption,
    icon: 'done_all',
    position: 'top',
    timeout: 4000,
  })
}

/**
 * Einstieg für JEDE Ersetzung (lokal wird durch Serverstand
 * ersetzt, bootstrap wie conflict). V0.5 kennt zwei Modi:
 * - Einstellung AN (Default): extra Auswahldialog mit
 *   [Ja, sichern & laden / Nein, direkt laden / Abbrechen]
 * - Einstellung AUS: die Entscheidung kam als Häkchen im
 *   aufrufenden Dialog (inlineBackupWanted)
 * Saubere Syncs (push/pull/merge) laufen nie über diesen Weg.
 *
 * @param {string} storeKey Eintrag aus STORAGE_KEYS
 * @param {Object} serverDoc Serverzeile aus evaluateSync
 */
function requestServerReplace(storeKey, serverDoc) {
  if (syncBusy.value || !serverDoc) return

  if (syncBackupAsk.value) {
    backupChoiceContext.value = {storeKey, serverDoc}
    showBackupChoiceDialog.value = true
    return
  }

  return performServerReplace(storeKey, serverDoc, inlineBackupWanted.value)
}

/**
 * "Serverstand laden" im Erst-Sync-Dialog – mit Guard, weil der
 * Button außerhalb des v-if des Dialoginhalts liegt.
 */
function requestBootstrapReplace() {
  if (!bootstrapContext.value) return

  return requestServerReplace(
    bootstrapContext.value.storeKey,
    bootstrapContext.value.serverDoc
  )
}

/**
 * Auflösung des Backup-Wahl-Dialogs (siehe requestServerReplace).
 *
 * @param {boolean} withBackup lokales Backup vorher als Datei?
 */
function resolveBackupChoice(withBackup) {
  const context = backupChoiceContext.value

  showBackupChoiceDialog.value = false
  backupChoiceContext.value = null

  if (!context) return

  return performServerReplace(context.storeKey, context.serverDoc, withBackup)
}

/**
 * Gemeinsamer Weg "lokal ersetzen": optional den lokalen Stand
 * vorher als Datei sichern (Sicherheitsnetz wie beim
 * Backup-Import), dann den Serverstand laden, dann Neustart.
 *
 * @param {string} storeKey Eintrag aus STORAGE_KEYS
 * @param {Object} serverDoc Serverzeile aus evaluateSync
 * @param {boolean} withBackup lokales Backup vorher als Datei?
 */
async function performServerReplace(storeKey, serverDoc, withBackup) {
  if (syncBusy.value) return

  syncBusy.value = true

  try {
    let filename = null

    if (withBackup) {
      const result = await downloadFullBackup({suffix: '-prepul'})
      filename = result.filename
    }

    await pullStore(storeKey, serverDoc)

    showBootstrapDialog.value = false
    showConflictDialog.value = false

    Dialog.create({
      title: 'Serverstand übernommen',
      message:
        (filename
          ? `Der Serverstand wurde geladen. ` +
            `Dein vorheriger Stand: ${filename}. `
          : 'Der Serverstand wurde geladen (ohne Backup, wie gewählt). ') +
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
 * Fallback-Konflikt (V0.5): greift nur noch, wenn es keine
 * Vergleichsbasis gibt (Upgrade-Fall) oder der Server-Zählstand
 * zurückgesetzt wurde. "Serverstand laden" ist der bewusste
 * Ausweg – sie geht über requestServerReplace (Backup-Wahl).
 *
 * V0.5.1: der aufrufende Bereich wird mitgegeben, damit der Dialog
 * benennen kann, für welchen Bereich er gilt.
 *
 * @param {Object|null} server Aktuelle Serverzeile
 * @param {{key: string, label: string}} [store] Sync-Eintrag
 */
function openConflictDialog(server, store = null) {
  conflictServer.value = server
  conflictContext.value = store
  showConflictDialog.value = true
}

/**
 * "Serverstand laden" im Konfliktdialog – ersetzt den lokalen
 * Stand nach der Backup-Entscheidung (siehe requestServerReplace).
 */
function requestConflictReplace() {
  if (!conflictServer.value) return

  const storeKey = conflictContext.value?.key ?? SYNC_STORE

  showConflictDialog.value = false

  return requestServerReplace(storeKey, conflictServer.value)
}

/**
 * Baut die Klartext-Zeilen des Merge-Berichts – nur nicht-leere
 * Zählwerte, verständlich statt technisch.
 *
 * @param {Object} Report aus mergeStoreData
 * @returns {string[]} Zeilen für den Dialog
 */
function buildMergeLines(report) {
  const lines = []

  if (report.fromServer) {
    lines.push(`${report.fromServer} Einträge vom Server übernommen`)
  }

  if (report.localNew) {
    lines.push(`${report.localNew} Einträge lokal angelegt`)
  }

  if (report.combined) {
    lines.push(
      `${report.combined} Einträge auf beiden Geräten geändert – zusammengeführt`
    )
  }

  if (report.counters) {
    lines.push(`davon ${report.counters} Zähler additiv zusammengeführt`)
  }

  if (report.lwwFields) {
    lines.push(`${report.lwwFields} Feldänderungen nach neuerem Stand entschieden`)
  }

  if (report.deleted) {
    lines.push(`${report.deleted} Einträge gelöscht (Löschen gewinnt)`)
  }

  if (!lines.length) {
    lines.push('Keine inhaltlichen Unterschiede')
  }

  return lines
}

/**
 * Merge-Bericht nach einem erfolgreichen Sync: zeigt, was
 * zusammengeführt wurde – bewusst pro Sync, kein Dauer-Log.
 *
 * V0.5.1: fasst die Merges ALLER Bereiche in EINEM Dialog zusammen
 * (Bereichsname als Präfix). Ein Neustart wird nur angeboten, wenn
 * irgendwo lokale Daten geändert wurden.
 *
 * @param {Array<{store: Object, mergeResult: Object}>} merges
 *   Bereiche mit Dreier-Merge
 * @param {boolean} restartNeeded mind. ein Bereich hat lokal geändert
 */
function showMergeDoneDialog(merges, restartNeeded) {
  const blocks = merges.map(({store, mergeResult}) => {
    const lines = buildMergeLines(mergeResult.report)

    return `${store.label}: ${lines.join(' • ')}`
  })

  const tail = restartNeeded
    ? 'Die App wird neu gestartet.'
    : 'Kein Neustart nötig.'

  Dialog.create({
    title: 'Zusammengeführt',
    message: `${blocks.join('\n')} – beide Geräte zeigen jetzt ` +
      `denselben Stand. ${tail}`,
    ok: {label: restartNeeded ? 'Neu starten' : 'Schließen'},
    persistent: restartNeeded,
  }).onOk(() => {
    if (restartNeeded) {
      $router.go(0)
    }
  })
}

// V0.5: Einstellung "Vor dem Ersetzen nach Backup fragen" laden
// (Default: an) und bei Änderung sofort gerätespezifisch speichern.
async function loadSyncSettings() {
  const settings = await storageService.load(STORAGE_KEYS.syncSettings)

  syncBackupAsk.value = settings?.backupAskBeforeReplace ?? true
  syncAuto.value = settings?.autoSync === true
}

watch(syncBackupAsk, async () => {
  // WICHTIG: andere Felder derselben Einstellungsdatei erhalten
  // (z.B. autoSync) – sonst würde ein Schalter den anderen löschen.
  const existing = await storageService.load(STORAGE_KEYS.syncSettings)

  storageService.save(STORAGE_KEYS.syncSettings, {
    ...(existing ?? {}),
    backupAskBeforeReplace: syncBackupAsk.value
  })
})

// Auto-Sync-Schalter (V0.5+): der Service übernimmt das Speichern
// der Einstellung und alle Netze – die UI spiegelt nur den Zustand.
watch(syncAuto, (value) => {
  void autoSync.setEnabled(value)
})

// Beim Start der App den Anmelde-/Sync-Status und die
// Sync-Einstellungen ermitteln (beim Öffnen der Sektion
// zusätzlich über @show).
onMounted(async () => {
  autoSync.setHandlers({
    onState: handleAutoSyncState,
    onMerged: handleAutoSyncMerged,
  })

  await loadSyncSettings()
  await refreshSyncStatus()

  // Gespeicherte Einstellung greifen lassen (startet bei "an" sofort
  // einen stillen Lauf – Netz 3).
  await autoSync.init()
  syncAuto.value = autoSync.isEnabled()
})

// PWA-Update: Ergebnis der manuellen Prüfung anzeigen.
onMounted(() => {
  window.addEventListener(PWA_CHECK_RESULT_EVENT, handlePwaCheckResult)
})

onUnmounted(() => {
  window.removeEventListener(PWA_CHECK_RESULT_EVENT, handlePwaCheckResult)
})

// endregion
</script>

<style scoped>
.layout-settings__header {
  padding-top: 8px;
  padding-bottom: 4px;
}

/* V0.5.1: eine Zeile je Sync-Bereich, kompakt lesbar */
.sync-status-line + .sync-status-line {
  margin-top: 2px;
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
