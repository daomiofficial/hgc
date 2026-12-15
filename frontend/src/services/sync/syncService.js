/**
 * -------------------------------------------------------------------------
 * Sync Service (V0.4)
 *
 * Beschreibung:
 * Synchronisiert einzelne Stores mit Supabase (Persistenz-Schicht C).
 *
 * Pilot: hgc-workout-statistics. Die Tabelle liegt beim Nutzer
 * (Schritt 4 der Anleitung): hgc_sync_docs(user_id, store_key,
 * payload, revision, device_id, updated_at) mit RLS
 * (user_id = auth.uid()) und der Server-Funktion hgc_sync_push.
 *
 * Auth (Plan A): E-Mail + Passwort. Gleiche Zugangsdaten auf allen
 * Geräten = gleiche user_id = dasselbe RLS-Fach. Kein Postfach
 * nötig ("Confirm email" ist aus) – das erste Gerät legt das Konto
 * beim Anmelden automatisch an. Ohne Anmeldung bzw. offline läuft
 * die App wie gewohnt nur lokal weiter.
 *
 * Schutzregeln (Drehtür-Logik):
 * - Push nur, wenn der Server-Zählstand noch der ist, den wir beim
 *   letzten Sync kennen. Die Entscheidung fällt die Server-Funktion
 *   hgc_sync_push (atomar) – der Client kann nichts stillschweigend
 *   überschreiben.
 * - Pull nur, wenn lokal SEIT dem letzten Sync nichts geändert wurde.
 * - Beides geändert → Aktion "merge" (V0.5): der Dreier-Merge
 *   (mergeService) führt Basis, lokal und Server zusammen, lädt das
 *   Ergebnis hoch und zeigt danach den Merge-Bericht.
 * - Erst-Sync (noch nie synchronisiert, beiden Seiten Daten):
 *   Aktion "bootstrap" – die UI lässt den Nutzer explizit wählen.
 * - Fallback "conflict": nur noch, wenn es KEINE Vergleichsbasis
 *   lastSyncedData gibt (Upgrade-Fall) oder der Server-Zählstand
 *   kleiner als der letzte ist – dann wird nichts angefasst.
 *
 * Vergleich (V0.5): entscheidend ist der INHALT gegen die Basis
 * lastSyncedData – nicht der Zeitstempel. Der "Phantom-Push"-Bug
 * (tastloses Nachspeichern erhöht updatedAt, gleicher Inhalt wurde
 * erneut hochgeladen) ist damit behoben.
 *
 * Regeln:
 * - schreibt NICHT direkt auf localStorage (nur über storageService)
 * - der Server bleibt "dumb": Lagern und Zählen, der Merge läuft
 *   als Volltext-Download auf dem Client
 *
 * Wird verwendet von:
 * - LayoutSettings.vue (Cloud-Sync Sektion)
 * -------------------------------------------------------------------------
 */

import {supabase, setKeepaliveNext} from '@/services/supabase'
import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {
  ensureVaultRestored,
  isSealedPayload,
  isVaultLockedError,
  lockVault,
  openSyncPayload,
  sealSyncPayload,
  unlockWithPassword
} from '@/services/crypto/dataVault'
import {requestVaultUnlock} from '@/composables/useVaultUnlock'
import {storageService} from '@/services/storage/storageService'
import {
  CURRENT_SCHEMA_VERSION,
  migrate
} from '@/migration/migrationService'
import {mergeStoreData, deepEqual} from '@/services/sync/mergeService'
import {pendingMergeStore} from '@/services/sync/pendingMerge'
import {normalizeFileLinksPayload} from '@/utils/files/fileLinks'

// Stores des Syncs, in dieser Reihenfolge abgearbeitet. V0.4/V0.5
// war nur der Pilot (Workout-Statistiken); V0.5.1 schließt den
// RLG-Bereich an (Module + RLG-Einstellungen); V0.6 ergänzt das
// Ernährungstagebuch. `label` steht in Dialogen und der Statuszeile –
// so kann der Nutzer die Meldungen auseinanderhalten.
//
// `unit` ist NUR das menschenlesbare Label für den Datenzähler in der
// Sync-Queue (z.B. "22 Trees"). Es ist ausdrücklich NICHT der
// Server-Revisionszähler; der zählt Uploads, nicht Einträge.
//
// Zusätzlich synchronisiert: Skilltree-Inhalte und -Einstellungen
// (Design, Pfeile, Layout, eigene/ausgeblendete Trees, Reihenfolge).
//
// Hinweis RLG-Einstellungen: das Feld `fullscreen` wird vor dem
// Sync entfernt (gerätespezifisch, gehört nicht auf andere Geräte).
//
// Hinweis Ernährung: das Eintrags-Schema (id/foodId) wird NICHT hier
// angehoben, sondern einmalig von der globalen Daten-Migration
// (migration/versions/v1-to-v2.js) beim Laden über den storageService.
// Der Sync bekommt dadurch nie Daten in einem alten Store-Schema.
//
// Bewusst NICHT in dieser Liste: der Config-Store (STORAGE_KEYS.config).
// Er enthält gerätespezifische Darstellung – "Header-Verhalten"
// (headerMode), Dark Mode und die Akzentfarbe.
// Diese Einstellungen gelten pro Gerät und sollen nicht zwischen Handy
// und PC hin- und herwandern. Wer den Store später doch anschließt,
// muss headerMode (und ggf. weitere Felder) ausnehmen – das
// aktuelle omitField kann nur EIN Feld pro Store.
//
// Ebenfalls bewusst draußen: hgc-video-library und hgc-music. Beide
// referenzieren lokale Ordner über die File System Access API; die
// relativen Pfade sind nur auf dem jeweiligen Gerät gültig. Ein Sync
// würde auf dem zweiten Gerät lediglich "fehlende Dateien" erzeugen.
// hgc-file-links darf dagegen mit: gespeichert werden nur portable
// Asset-Referenzen ({store,id,assetKey,title,fingerprint}), keine
// Dateien/Handles; fehlende lokale Assets zeigt der Resolver als
// "nicht verfügbar".
// E2EE-Stores (Daten-Tresor, `services/crypto/dataVault.js`): deren
// Sync-Payload wird vor dem Push versiegelt und nach dem Pull geöffnet.
// Bewusst klein halten – Versiegelung kostet PBKDF2/HKDF-Zeit und macht
// den Cloud-Bestand ohne Login-Passwort unlesbar (Passwortwechsel =
// Rotation nötig, siehe TODO).
const ENCRYPTED_SYNC_KEYS = new Set([
  STORAGE_KEYS.journal,
  STORAGE_KEYS.storyline,
  STORAGE_KEYS.focusTriplet
])

const SYNC_STORES = [
  {
    key: STORAGE_KEYS.workoutStatistics,
    label: 'Workout-Statistiken',
    unit: 'Tage',
    omitField: null
  },
  {
    key: STORAGE_KEYS.workouts,
    label: 'Workout-Templates',
    unit: 'Vorlagen',
    omitField: null
  },
  {
    key: STORAGE_KEYS.questStatistics,
    label: 'ToDo-Statistiken',
    unit: 'Tage',
    omitField: null
  },
  {
    key: STORAGE_KEYS.rlgPage,
    label: 'RLG-Seite',
    unit: 'Seiten',
    omitField: null
  },
  {
    // Zusatzseiten links/rechts: eigener Key, damit `rlg.page` (Array der
    // Hauptseite) unverändert bleibt. Module tragen ids → Eintrags-Merge.
    key: STORAGE_KEYS.rlgPages,
    label: 'RLG-Zusatzseiten',
    unit: 'Module',
    omitField: null
  },
  {
    // Heute-/Dailies-Seite (`/dailies`): eigenes Modul-Array mit IDs. Module
    // tragen `{id, type, data}` → Eintrags-Merge wie bei rlg.page.
    key: STORAGE_KEYS.dailiesPage,
    label: 'Dailies-Seite',
    unit: 'Module',
    omitField: null
  },
  {
    key: STORAGE_KEYS.rlgSettings,
    label: 'RLG-Einstellungen',
    unit: 'Einstellungen',
    omitField: 'fullscreen'
  },
  {
    key: STORAGE_KEYS.nutrition,
    label: 'Ernährung',
    unit: 'Einträge',
    omitField: null
  },
  {
    key: STORAGE_KEYS.statisticsGoals,
    label: 'Statistik-Ziele',
    unit: 'Ziele',
    omitField: null
  },
  {
    // Persönliche Quellen (flaches Array). Jeder Eintrag trägt id und
    // numerisches updatedAt → Eintrags-LWW im Dreier-Merge; Löschen
    // gewinnt wie bei den anderen Listen-Stores.
    key: STORAGE_KEYS.sources,
    label: 'Quellen',
    unit: 'Quellen',
    omitField: null
  },
  {
    // Inhalte der Skilltrees (Nodes, Kanten, Kanten-Overrides). Die
    // Metadaten liegen in `skilltreeSettings`; beide Stores werden
    // gemeinsam synchronisiert, damit keine Ghost-Trees entstehen.
    key: STORAGE_KEYS.skilltrees,
    label: 'Skilltree-Inhalte',
    unit: 'Trees',
    omitField: null
  },
  {
    // Reine Einstellungen + Metadaten eigener/ausgeblendeter Trees.
    // Migration: Serverstände laufen wie bei allen Stores durch
    // migrateServerPayload(); fehlt auf dem Gerät eine Basis, greift
    // der Bootstrap-/Konfliktdialog statt eines stillen Überschreibens.
    key: STORAGE_KEYS.skilltreeSettings,
    label: 'Skilltree-Einstellungen',
    unit: 'Einstellungen',
    omitField: null
  },
  {
    // Charakter-Profil (Demo 0.1): Profilkopf + Werte + Anzeigefelder.
    // Werte und Felder tragen IDs, damit der Dreier-Merge Einträge paaren
    // kann; der Profilkopf wird als Objekt je Schlüssel zusammengeführt.
    key: STORAGE_KEYS.characterProfile,
    label: 'Charakter-Profil',
    unit: 'Bereiche',
    omitField: null
  },
  {
    // Session-Questlines (Demo): Questlines mit Trigger + Text-Blöcken.
    // Questline und Block tragen id + updatedAt → Eintrags-LWW im
    // Dreier-Merge; Löschen gewinnt wie bei den anderen Listen-Stores.
    key: STORAGE_KEYS.questlines,
    label: 'Questlines',
    unit: 'Questlines',
    omitField: null
  },
  {
    // Sleep-Tracker (RLG): flache Ereignisliste (Schlafen/Aufwachen).
    // Jeder Eintrag trägt id + updatedAt → Eintrags-LWW im
    // Dreier-Merge; Löschen gewinnt. Die Sessions werden beim Lesen
    // aus den Ereignissen gebildet (nichts zusätzlich gespeichert).
    key: STORAGE_KEYS.sleep,
    label: 'Schlaf-Tracker',
    unit: 'Einträge',
    omitField: null
  },
  {
    // Aktivitäts-Log (Gehen/Wandern/Laufen): flache Eintragsliste mit
    // Dauer + Distanz und Herkunft je Wert (`measured`/`estimated`).
    // Eintrag = id + updatedAt → Eintrags-LWW; Löschen gewinnt.
    key: STORAGE_KEYS.activities,
    label: 'Aktivitäten',
    unit: 'Einträge',
    omitField: null
  },
  {
    // Journal: ein Markdown-Text pro Tag plus Vorlage. Schlüssel = Tag,
    // jeder Eintrag trägt updatedAt → Tages-LWW; Löschen gewinnt.
    key: STORAGE_KEYS.journal,
    label: 'Journal',
    unit: 'Tage',
    omitField: null
  },
  {
    // Storyline-Chat-Verlauf + Schnellstart-Buttons. Nachrichten sind
    // append-only mit stabilem `id` (+ `at`-Stempel) → Eintrags-Merge,
    // Löschen (Eintrag-Löschen im Chat) gewinnt. Versiegelt wie Journal.
    key: STORAGE_KEYS.storyline,
    label: 'Storyline-Verlauf',
    unit: 'Einträge',
    omitField: null
  },
  {
    // Fokus-Tripel-Vorlagen (Awareness/Focus/Release): fester
    // Tab-Schlüssel + updatedAt je Text → LWW pro Reiter.
    key: STORAGE_KEYS.focusTriplet,
    label: 'Fokus-Tripel-Vorlagen',
    unit: 'Vorlagen',
    omitField: null
  },
  {
    // User-eigene Sprachtexte: stabile IDs + updatedAt je Eintrag.
    key: STORAGE_KEYS.languageTexts,
    label: 'Sprachtexte',
    unit: 'Einträge',
    omitField: null
  },
  {
    // Icon-Bibliothek: Favoriten + zuletzt genutzte Icons (ID = Icon-Name).
    key: STORAGE_KEYS.iconLibrary,
    label: 'Icon-Bibliothek',
    unit: 'Icons',
    omitField: null
  },
  {
    // File Links: Gruppen aus portablen Asset-Referenzen. Eintrags-Merge
    // über Link-ID + updatedAt; lokale Auflösung/Missing-State bleibt in
    // den Asset-Stores (Audio/Video/Quellen werden nicht mitgesynct).
    key: STORAGE_KEYS.fileLinks,
    label: 'File-Links',
    unit: 'Links',
    omitField: null
  }
]

// Der Pilot-Store bleibt exportiert (Rückwärtskompatibilität und
// Default-Parameter der Sync-Funktionen) – bewusst fest verdrahtet,
// damit neue Bereiche in SYNC_STORES den Default nicht verschieben.
const SYNC_STORE = STORAGE_KEYS.workoutStatistics

/**
 * Findet den Sync-Eintrag zu einem Store-Key.
 *
 * @param {string} storeKey Eintrag aus STORAGE_KEYS
 * @returns {{key: string, label: string, omitField: string|null}|null}
 */
function getSyncStore(storeKey) {
  return SYNC_STORES.find(entry => entry.key === storeKey) ?? null
}

/**
 * Hebt File-Link-Daten vor Merge/Pull auf Schema v2 (Links + Grabsteine),
 * damit auch alte v1-Server-/Basis-Stände dieselbe Merge-Logik nutzen.
 * `null` bleibt `null` (keine Vergleichsbasis).
 */
function normalizeSyncStoreData(storeKey, data) {
  if (storeKey !== STORAGE_KEYS.fileLinks || data === null || data === undefined) {
    return data
  }

  return normalizeFileLinksPayload(data)
}

/**
 * Bezugszeitpunkte für Blatt-Konflikte auf ROOT-Ebene: bei flachen
 * Stores (z.B. RLG-Einstellungen) gibt es keine Eintrags-Stempel
 * (V0.3). Als Ersatz dienen die Speicher-Zeitpunkte der beiden
 * Seiten aus der Envelope – sonst würde bei einer echten
 * Doppeländerung immer "lokal" gewinnen, auch wenn das andere
 * Gerät neuer war.
 *
 * @param {Object} info Sync-Metadaten des lokalen Stores
 * @param {Object} serverDoc Serverzeile aus evaluateSync
 * @returns {{local: number, server: number}}
 */
function storeStamps(info, serverDoc) {
  return {
    local: Number(info?.updatedAt) || 0,
    server: Date.parse(serverDoc?.updated_at ?? '') || 0
  }
}

/**
 * Entfernt gerätespezifische Felder (z.B. `fullscreen`) aus einem
 * Datenstand – VOR dem Hochladen, damit sie nie auf ein anderes
 * Gerät wandern. Die lokalen Daten bleiben unangetastet.
 *
 * @param {string} storeKey Eintrag aus STORAGE_KEYS
 * @param {*} data Kompletter Datenstand
 * @returns {*} Datenstand ohne die Pauschal-Felder des Stores
 */
function withoutOmittedFields(storeKey, data) {
  const omit = getSyncStore(storeKey)?.omitField ?? null

  if (
    omit === null ||
    data === null ||
    typeof data !== 'object' ||
    Array.isArray(data)
  ) {
    return data
  }

  const copy = {...data}
  delete copy[omit]

  return copy
}

/**
 * Gegenstück für den Pull/Merge: der lokale Wert eines
 * gerätespezifischen Feldes (z.B. `fullscreen`) wird wieder
 * eingesetzt, damit eine Übernahme vom Server ihn nicht löscht.
 *
 * @param {string} storeKey Eintrag aus STORAGE_KEYS
 * @param {*} data Datenstand OHNE die Pauschal-Felder
 * @param {*} localData Aktueller lokaler Stand (Quelle des Werts)
 * @returns {*} Datenstand mit dem lokalen Wert des Feldes
 */
function keepOmittedFields(storeKey, data, localData) {
  const omit = getSyncStore(storeKey)?.omitField ?? null

  if (
    omit === null ||
    data === null ||
    typeof data !== 'object' ||
    Array.isArray(data) ||
    localData === null ||
    typeof localData !== 'object' ||
    Array.isArray(localData) ||
    !(omit in localData)
  ) {
    return data
  }

  return {...data, [omit]: localData[omit]}
}


// region HELPERS

/**
 * Übersetzt Supabase-/Netzwerkfehler in verständliche Meldungen.
 * Die UI zeigt error.message direkt an. Das Original hängt als
 * cause dran (Fehlersuche in der Konsole).
 *
 * @param {*} error Gefangener Fehler
 * @returns {Error} Fehler mit Nutzer-Text
 */
function toFriendlyError(error) {
  const message = String(error?.message ?? error ?? '')

  if (/failed to fetch|networkerror|fetch failed|load failed/i.test(message)) {
    return new Error(
      'Keine Verbindung zum Server. ' +
      'Die App läuft wie gewohnt nur lokal weiter.',
      {cause: error}
    )
  }

  if (message.includes('permission denied') || error?.code === '42501') {
    return new Error(
      'Kein Zugriff auf die Sync-Daten. Meist fehlen die ' +
      'Datenbank-Rechte (Grant-SQL) oder die Sitzung ist abgelaufen.',
      {cause: error}
    )
  }

  if (message.includes('Email not confirmed')) {
    return new Error(
      'Das Konto ist noch nicht bestätigt. In Supabase unter ' +
      'Authentication → E-Mail "Confirm email" ausschalten (Schritt 3).',
      {cause: error}
    )
  }

  if (message.includes('rate limit') || message.includes('too many requests')) {
    return new Error(
      'Zu viele Versuche – bitte einen Moment warten und erneut probieren.',
      {cause: error}
    )
  }

  return new Error(
    message || 'Unbekannter Fehler beim Serverzugriff.',
    {cause: error}
  )
}

/**
 * Kleine Leer-Prüfung für Store-Daten beliebiger Form
 * (Statistik = Objekt mit Datums-Keys).
 *
 * @param {*} data Store-Daten
 * @returns {boolean} true = es sind Inhalt da
 */
function hasData(data) {
  if (data === null || data === undefined) {
    return false
  }

  if (Array.isArray(data)) {
    return data.length > 0
  }

  if (typeof data === 'object') {
    return Object.keys(data).length > 0
  }

  return true
}

/**
 * Menschenlesbarer Datenzähler eines Stores – NICHT der Revisionszähler.
 *
 * Viele Stores haben eine Hülle (Skilltrees: `schemaVersion` + `trees`,
 * Ernährung: `days` + Rezepte). `Object.keys(data).length` würde dann
 * 2 statt 22 Trees anzeigen. Diese Funktion zählt die fachlichen
 * Einträge; die Einheit steht in `SYNC_STORES[].unit`.
 *
 * @param {string} storeKey Eintrag aus STORAGE_KEYS
 * @param {*} data Store-Daten
 * @returns {number} Anzahl der fachlichen Einträge
 */
function countStoreEntries(storeKey, data) {
  if (!hasData(data)) {
    return 0
  }

  if (storeKey === STORAGE_KEYS.skilltrees) {
    return Object.keys(data?.trees ?? {}).length
  }

  if (storeKey === STORAGE_KEYS.nutrition) {
    const days = Object.keys(data?.days ?? {}).length
    const recipes = Object.keys(data?.recipes ?? {}).length
    const pins = Array.isArray(data?.pins)
      ? data.pins.length
      : Object.keys(data?.pins ?? {}).length

    return days + recipes + pins
  }

  if (storeKey === STORAGE_KEYS.questlines) {
    return Array.isArray(data?.questlines) ? data.questlines.length : 0
  }

  if (storeKey === STORAGE_KEYS.rlgPages) {
    const left = Array.isArray(data?.left) ? data.left.length : 0
    const right = Array.isArray(data?.right) ? data.right.length : 0

    return left + right
  }

  if (storeKey === STORAGE_KEYS.sleep) {
    return Array.isArray(data?.entries) ? data.entries.length : 0
  }

  if (storeKey === STORAGE_KEYS.activities) {
    return Array.isArray(data?.entries) ? data.entries.length : 0
  }

  if (storeKey === STORAGE_KEYS.journal) {
    return Object.keys(data?.entries ?? {}).length
  }

  if (storeKey === STORAGE_KEYS.languageTexts) {
    return Array.isArray(data?.texts) ? data.texts.length : 0
  }

  if (storeKey === STORAGE_KEYS.iconLibrary) {
    return Array.isArray(data?.icons) ? data.icons.length : 0
  }

  if (storeKey === STORAGE_KEYS.fileLinks) {
    return Array.isArray(data?.links) ? data.links.length : 0
  }

  if (Array.isArray(data)) {
    return data.length
  }

  return Object.keys(data ?? {}).length
}

/**
 * Store-spezifische Leer-Prüfung für die Sync-Sicherheit.
 * `hasData` ist bewusst grob. Stores, die strukturell immer Keys
 * tragen (Skilltrees: `schemaVersion` + `trees`, Nutrition: `days`),
 * brauchen eine tiefere Prüfung – sonst würde ein leerer Store als
 * "hat Daten" gelten und könnte den Server überschreiben.
 *
 * @param {string} storeKey Eintrag aus STORAGE_KEYS
 * @param {*} data Store-Daten
 * @returns {boolean} true = fachlich leer
 */
function isEmptyStoreData(storeKey, data) {
  if (!hasData(data)) {
    return true
  }

  if (storeKey === STORAGE_KEYS.skilltrees) {
    return !data?.trees || Object.keys(data.trees).length === 0
  }

  if (storeKey === STORAGE_KEYS.nutrition) {
    // Rezepte/Pins sind Nutzerdaten, auch wenn noch kein Tag existiert.
    return (
      !hasData(data?.days) &&
      !hasData(data?.recipes) &&
      !hasData(data?.pins)
    )
  }

  if (storeKey === STORAGE_KEYS.characterProfile) {
    return (
      !hasData(data?.profile) &&
      !hasData(data?.attributes) &&
      !hasData(data?.fields)
    )
  }

  if (storeKey === STORAGE_KEYS.questlines) {
    return !hasData(data?.questlines)
  }

  if (storeKey === STORAGE_KEYS.languageTexts) {
    return !hasData(data?.texts)
  }

  if (storeKey === STORAGE_KEYS.iconLibrary) {
    return !hasData(data?.icons)
  }

  if (storeKey === STORAGE_KEYS.sleep) {
    return !hasData(data?.entries)
  }

  if (storeKey === STORAGE_KEYS.activities) {
    return !hasData(data?.entries)
  }

  if (storeKey === STORAGE_KEYS.journal) {
    return !hasData(data?.entries) && !hasData(data?.template)
  }

  if (storeKey === STORAGE_KEYS.rlgPages) {
    return !hasData(data?.left) && !hasData(data?.right)
  }

  if (storeKey === STORAGE_KEYS.fileLinks) {
    return !hasData(data?.links)
  }

  return false
}

/**
 * Prüft den payload eines Serverstands OHNE ihn anzufassen.
 * Spiegelt die Validierung des Backup-Imports: Fremd- oder
 * neuere Stände werden nicht geladen.
 *
 * @param {*} payload Serverpayload {schemaVersion, data}
 * @throws Klare Fehlermeldung – es wird nichts geladen
 */
function assertServerPayload(payload) {
  if (
    payload === null ||
    typeof payload !== 'object' ||
    Array.isArray(payload) ||
    !('data' in payload)
  ) {
    throw new Error(
      'Der Serverstand hat ein unbekanntes Format und wird nicht geladen.'
    )
  }

  if (!Number.isInteger(payload.schemaVersion) || payload.schemaVersion < 0) {
    throw new Error('Der Serverstand hat keine gültige Schema-Version.')
  }

  if (payload.schemaVersion > CURRENT_SCHEMA_VERSION) {
    throw new Error(
      `Der Serverstand stammt aus einer neueren HGC-Version ` +
      `(Schema ${payload.schemaVersion}, bekannt bis ` +
      `${CURRENT_SCHEMA_VERSION}). Aktualisiere zuerst die App.`
    )
  }
}

/**
 * Wandelt einen Serverpayload in lokale Store-Daten (V0.4-Kette):
 * Schema der Quelle rekonstruieren, Migrationskette laufen lassen.
 * Wird von pullStore UND mergeAndPush genutzt.
 *
 * @param {*} payload Serverpayload {schemaVersion, data}
 * @param {string} storeKey Storage-Key des Bereichs (für die Migration)
 * @returns {Object} migrierter Datenstand
 */
function migrateServerPayload(payload, storeKey) {
  assertServerPayload(payload)

  try {
    // Wie im Backup-Import: aus dem payload wieder die Envelope
    // in der Schema-Version der Quelle rekonstruieren.
    const envelope = payload.schemaVersion < 1
      ? payload.data // nackte Altdaten (v0)
      : {
        schemaVersion: payload.schemaVersion,
        data: payload.data,
        sync: null
      }

    const migrated = migrate(envelope, {
      deviceId: storageService.getDeviceId(),
      now: Date.now(),
      key: storeKey
    }).data

    return normalizeSyncStoreData(storeKey, migrated)
  } catch (error) {
    throw new Error(
      `Der Serverstand konnte nicht verarbeitet werden: ` +
      `${error instanceof Error ? error.message : 'Unbekannter Fehler'}`,
      {cause: error}
    )
  }
}

/**
 * Ruft die Server-Funktion hgc_sync_push auf (atomarer
 * Revisions-Guard). Liefert den neuen Zählstand – oder wirft bei
 * Abweichung (null) einen klartextigen Fehler: nichts wurde geladen.
 *
 * @param {string} storeKey Eintrag aus STORAGE_KEYS
 * @param {Object} data Kompletter Datenstand des Stores
 * @param {{expectedRevision: number, keepalive?: boolean}} options
 *   Erwarteter Server-Zählstand; keepalive = Request überlebt das
 *   Schließen (nur beim Auto-Sync-Netz 2).
 * @returns {Promise<number>} Der neue Zählstand
 */
async function rpcPush(storeKey, data, {expectedRevision, keepalive = false}) {
  let payload = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    data
  }

  // E2EE-Stores verlassen das Gerät nur als Ciphertext (Daten-Tresor).
  if (ENCRYPTED_SYNC_KEYS.has(storeKey)) {
    const user = await assertAuthenticated().catch(() => null)

    await ensureVaultRestored(user?.id)

    try {
      payload = await sealSyncPayload(storeKey, payload)
    } catch (error) {
      if (isVaultLockedError(error)) {
        requestVaultUnlock(() => runSilentSync())
      }

      throw error
    }
  }

  if (keepalive) {
    setKeepaliveNext(true)
  }

  const {data: newRevision, error} = await supabase.rpc('hgc_sync_push', {
    p_store_key: storeKey,
    p_payload: payload,
    p_device_id: storageService.getDeviceId(),
    p_expected_revision: expectedRevision
  })

  // Sicherheitsnetz: falls die Anfrage gar nicht rausging (Fehler vor
  // dem fetch), das Flag wieder löschen, damit es nicht auf eine
  // spätere Anfrage überläuft.
  setKeepaliveNext(false)

  if (error) {
    throw toFriendlyError(error)
  }

  if (newRevision === null) {
    throw new Error(
      'Der Serverstand hat sich geändert, seit du ihn zuletzt ' +
      'geladen hast. Es wurde nichts hochgeladen – bitte erneut ' +
      'synchronisieren.'
    )
  }

  return newRevision
}

// endregion HELPERS


// region AUTH

// Auth-Cache (V0.6+): getUser() ist ein Netzwerk-Roundtrip. Ein Lauf
// ruft assertAuthenticated pro Store mehrfach auf – ohne Cache sind
// das schnell 20+ Requests. Der Cache lebt nur im Arbeitsspeicher,
// wird bei Login/Logout/Token-Events geleert und ersetzt KEINE
// Server-Autorisierung: Jede DB-Anfrage trägt weiterhin das JWT und
// wird von RLS geprüft.
const AUTH_CACHE_MS = 30 * 1000
let cachedAuthUser = null
let cachedAuthAt = 0

// Bei Auth-Wechseln sofort reagieren: Logout leert den Cache,
// Login/Token-Refresh übernimmt den User aus der Session.
supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_OUT') {
    cachedAuthUser = null
    cachedAuthAt = 0
    return
  }

  if (session?.user) {
    cachedAuthUser = session.user
    cachedAuthAt = Date.now()
  }
})

/**
 * E-Mail-Adresse des aktuell angemeldeten Kontos oder null.
 * Liest die lokal gespeicherte Sitzung (kein Netzwerk-Aufruf).
 *
 * @returns {Promise<string|null>}
 */
async function getSessionEmail() {
  try {
    const {data} = await supabase.auth.getSession()

    return data?.session?.user?.email ?? null
  } catch {
    // Keine Sitzung herausfinden = als abgemeldet gelten.
    return null
  }
}

/**
 * Meldet an – oder legt beim ersten Mal automatisch das Konto an
 * (Plan A: "Confirm email" ist aus, signUp liefert direkt Sitzung).
 *
 * Reihenfolge bewusst: erst signIn. Schlägt es mit "ungültige
 * Anmeldedaten" fehl, wird versucht anzulegen:
 * - Anlegen mit Sitzung → neues Konto, fertig
 * - "bereits registriert" bzw. Nutzer ohne Identitäten →
 *   das Konto existiert, das Passwort war also falsch
 * - Sitzung null trotz neuem Nutzer → "Confirm email" noch aktiv
 *
 * @param {string} emailKontoName Adresse beliebig, muss wie
 *   E-Mail aussehen (Postfach wird nicht gebraucht)
 * @param {string} password Passwort (auf allen Geräten gleich)
 * @returns {Promise<Object>} Supabase-User
 */
async function signInOrSignUp(emailKontoName, password) {
  // 1) Bestehendes Konto?
  const {error: signInError} = await supabase.auth.signInWithPassword({
    email: emailKontoName,
    password
  })

  if (!signInError) {
    const {data} = await supabase.auth.getSession()
    const user = data.session.user

    cachedAuthUser = user
    cachedAuthAt = Date.now()

    // Tresor entsperren: Master = PBKDF2(Login-Passwort). Darf den
    // Login nie blockieren, daher best-effort.
    try {
      await unlockWithPassword(user.id, password)
    } catch (error) {
      console.warn('[Vault] Entsperren beim Login fehlgeschlagen:', error)
    }

    return user
  }

  const signInMessage = String(signInError.message ?? '')

  if (!signInMessage.includes('Invalid login credentials')) {
    throw toFriendlyError(signInError)
  }

  // 2) Kein Konto? → anlegen
  const {data: signUpData, error: signUpError} = await supabase.auth.signUp({
    email: emailKontoName,
    password
  })

  if (signUpError) {
    const signUpMessage = String(signUpError.message ?? '')

    if (
      signUpMessage.includes('already registered') ||
      signUpMessage.includes('already been registered')
    ) {
      throw new Error('Anmeldung fehlgeschlagen – Passwort stimmt nicht.')
    }

    throw toFriendlyError(signUpError)
  }

  if (signUpData.session) {
    cachedAuthUser = signUpData.user
    cachedAuthAt = Date.now()

    try {
      await unlockWithPassword(signUpData.user.id, password)
    } catch (error) {
      console.warn('[Vault] Entsperren beim Anlegen fehlgeschlagen:', error)
    }

    return signUpData.user
  }

  // Kein Fehler, aber auch keine Sitzung:
  // - identities leer → bestehendes Konto mit falschem Passwort
  // - sonst → "Confirm email" ist noch aktiv (Schritt 3 fehlt)
  if ((signUpData.user?.identities?.length ?? 0) === 0) {
    throw new Error('Anmeldung fehlgeschlagen – Passwort stimmt nicht.')
  }

  throw new Error(
    'Konto angelegt, aber es fehlt die Bestätigung. In Supabase unter ' +
    'Authentication → E-Mail "Confirm email" ausschalten (Schritt 3).'
  )
}

/**
 * Abmelden – die lokalen Daten bleiben unberührt.
 *
 * @returns {Promise<void>}
 */
async function signOut() {
  cachedAuthUser = null
  cachedAuthAt = 0

  // Tresor vollständig sperren (Memory + lokaler Cache).
  await lockVault()

  try {
    await supabase.auth.signOut()
  } catch (error) {
    console.error('Abmeldung fehlgeschlagen:', error)
  }
}

// endregion AUTH


// region SYNC

/**
 * Stellt sicher, dass ein Konto angemeldet ist (Server-Check).
 * Ohne Anmeldung laufen alle Anfragen bei RLS ins Leere.
 *
 * @returns {Promise<Object>} Supabase-User
 */
async function assertAuthenticated() {
  if (cachedAuthUser && Date.now() - cachedAuthAt < AUTH_CACHE_MS) {
    return cachedAuthUser
  }

  try {
    const {data, error} = await supabase.auth.getUser()

    if (error) {
      throw error
    }

    if (data?.user) {
      cachedAuthUser = data.user
      cachedAuthAt = Date.now()
    }

    return data.user
  } catch (error) {
    cachedAuthUser = null
    cachedAuthAt = 0

    // toFriendlyError übersetzt die Meldung. Das Original wird hier
    // ausdrücklich als `cause` mitgegeben, damit die Ursache (und der
    // Stacktrace) erhalten bleibt – preserve-caught-error.
    const friendly = toFriendlyError(error)

    friendly.cause = error

    throw friendly
  }
}

/**
 * Holt den Serverstand eines Stores – OHNE etwas zu verändern.
 *
 * @param {string} storeKey Eintrag aus STORAGE_KEYS
 * @returns {Promise<Object|null>} Zeile {payload, revision,
 *   updated_at, device_id} oder null (Fach noch leer)
 */
async function fetchServerDoc(storeKey) {
  const {data, error} = await supabase
    .from('hgc_sync_docs')
    .select('payload, revision, updated_at, device_id')
    .eq('store_key', storeKey)
    .maybeSingle()

  if (error) {
    throw toFriendlyError(error)
  }

  if (data) {
    // Versiegelte Serverstände transparent entsiegeln, bevor sie wie
    // bisher geprüft und migriert werden.
    if (isSealedPayload(data.payload)) {
      const user = await assertAuthenticated().catch(() => null)

      await ensureVaultRestored(user?.id)

      try {
        data.payload = await openSyncPayload(storeKey, data.payload)
      } catch (error) {
        if (isVaultLockedError(error)) {
          requestVaultUnlock(() => runSilentSync())
        }

        throw error
      }
    }

    assertServerPayload(data.payload)
  }

  return data
}

/**
 * Bewertet den Sync-Zustand eines Stores – reine Lese-Operation.
 *
 * Ergebnis-Aktionen:
 * - 'uptodate' : nichts zu tun (Inhalt = letzter Stand bzw. nichts da)
 * - 'push'     : lokal geändert → hochladen
 * - 'pull'     : lokal unverändert, Server voraus → herunterladen
 * - 'merge'    : beide Seiten geändert UND Basis vorhanden →
 *                Dreier-Merge, Ergebnis wird hochgeladen (V0.5)
 * - 'bootstrap': noch nie synchronisiert, beide Seiten haben Daten →
 *                UI fragt explizit, welche Seite gilt
 * - 'conflict' : Fallback (keine Basis oder Server-Zählstand kleiner)
 *                → NICHTS anfassen, Klartext
 * - 'pendingMerge': ein früherer Merge wurde unterbrochen (z.B. Reload)
 *                → NICHT still erneut mergen, Nutzer entscheidet
 * - 'accountChanged': die gespeicherte Sync-Basis gehört zu einem
 *                anderen Konto → NICHTS automatisch mischen
 *
 * @param {string} storeKey Eintrag aus STORAGE_KEYS
 * @returns {Promise<{action: string, server?: Object|null,
 *   localEntries?: number, revision?: number,
 *   localUpdatedAt?: number|null, pendingMerge?: Object,
 *   accountId?: string|null, lastSyncedAccountId?: string|null}>}
 */
async function evaluateSync(storeKey = SYNC_STORE) {
  const user = await assertAuthenticated()
  const accountId = user?.id ?? null

  const server = await fetchServerDoc(storeKey)
  const info = await storageService.getSyncInfo(storeKey)
  const localData = await storageService.load(storeKey)

  // Vergleichsstand ohne gerätespezifische Felder: Die Basis und der
  // Server sind ebenfalls serverförmig. Sonst würde z.B. `fullscreen`
  // dauerhaft einen Ungleichstand erzeugen und jeden Lauf pushen.
  const comparableLocal = withoutOmittedFields(storeKey, localData ?? {})

  const localEntries = countStoreEntries(storeKey, localData)

  const lastSyncedRevision = info?.lastSyncedRevision ?? null
  const lastSyncedAccountId = info?.lastSyncedAccountId ?? null
  const localUpdatedAt = info?.updatedAt ?? null

  // Basis des Dreier-Merges (V0.5): der Inhalt, wie er beim letzten
  // Sync auf beiden Seiten identisch war. Fehlt sie (Upgrade-Fall),
  // gilt unten weiter die Zeitstempel-Logik von V0.4.
  const base = info?.lastSyncedData ?? null

  // Kontowechsel hat Vorrang vor allem anderen: Die lokale Basis
  // (lastSyncedData) gehört dann zu einem fremden Account. Ein Merge
  // damit würde Änderungen falsch interpretieren und Daten mischen.
  if (
    lastSyncedAccountId !== null &&
    accountId !== null &&
    lastSyncedAccountId !== accountId
  ) {
    return {
      action: 'accountChanged',
      server,
      localEntries,
      localUpdatedAt,
      accountId,
      lastSyncedAccountId
    }
  }

  // Ein unterbrochener Merge hat Vorrang vor allen normalen Aktionen.
  // Sonst würde der nächste Lauf mit der alten Basis erneut mergen
  // (doppelte Zähler / inkonsistente Stände).
  const pendingMerge = pendingMergeStore.get(storeKey)

  if (pendingMerge) {
    return {
      action: 'pendingMerge',
      server,
      localEntries,
      localUpdatedAt,
      pendingMerge
    }
  }

  // Serverfach noch komplett leer
  if (server === null) {
    if (!isEmptyStoreData(storeKey, localData)) {
      return {action: 'push', localEntries, localUpdatedAt}
    }

    return {action: 'uptodate', revision: null, localEntries}
  }

  // Noch nie synchronisiert (allererster Sync nach dem Login).
  //
  // V0.6: Die RLG-Beispiel-Module werden nur noch ANGEZEIGT, nicht mehr
  // gespeichert (PageBuilder.vue). Ein frisches Gerät hat darum keinen
  // gespeicherten rlg.page-Stand → kein lokaler Inhalt → pull. Damit
  // kommt der echte Server-Stand beim ersten Login sofort an.
  //
  // Liegt hier trotzdem lokaler Inhalt, ist er echt (der Nutzer hat
  // etwas gebaut) → bootstrap: der Nutzer entscheidet (kein stiller
  // Datenverlust).
  if (lastSyncedRevision === null) {
    if (isEmptyStoreData(storeKey, localData)) {
      return {action: 'pull', server, localEntries, localUpdatedAt}
    }

    return {action: 'bootstrap', server, localEntries, localUpdatedAt}
  }

  if (server.revision < lastSyncedRevision) {
    // Server-Zählstand KLEINER als unser letzter – wurde das Fach
    // zurückgesetzt (z.B. manuell in der DB)? Sicherster Weg:
    // der Nutzer entscheidet per Konfliktdialog.
    return {action: 'conflict', server, localEntries, localUpdatedAt}
  }

  // --- V0.5: Inhalt gegen die Basis vergleichen (immun gegen ---
  // --- tastloses Nachspeichern, das nur den Zeitstempel anfässt) ---
  if (base !== null) {
    if (server.revision === lastSyncedRevision) {
      if (deepEqual(comparableLocal, base)) {
        // Gleicher Zählstand heißt nicht automatisch gleicher Inhalt:
        // Nach einem Konto-Wechsel oder Server-Reset kann die Revision
        // zufällig passen, der Serverstand aber ein anderer sein.
        if (!deepEqual(server.payload.data, base)) {
          return {action: 'conflict', server, localEntries, localUpdatedAt}
        }

        return {
          action: 'uptodate',
          server,
          revision: server.revision,
          localEntries
        }
      }

      // Lokal leer, Basis nicht-leer → eher korrupt/geleert als ein
      // bewusster Push. Der Nutzer entscheidet (Konfliktdialog).
      if (
        isEmptyStoreData(storeKey, comparableLocal) &&
        !isEmptyStoreData(storeKey, base)
      ) {
        return {action: 'conflict', server, localEntries, localUpdatedAt}
      }

      return {action: 'push', server, localEntries, localUpdatedAt}
    }

    // Server voraus
    if (deepEqual(comparableLocal, base)) {
      return {action: 'pull', server, localEntries, localUpdatedAt}
    }

    if (deepEqual(comparableLocal, server.payload.data)) {
      // Inhaltlich schon identisch (z.B. Phantom-Push vom anderen
      // Gerät) → nur Zählstand/Basis übernehmen, kein Upload.
      return {action: 'pull', server, localEntries, localUpdatedAt}
    }

    return {action: 'merge', server, localEntries, localUpdatedAt}
  }

  // --- V0.4-Fallback: noch keine Basis (Upgrade) → Zeitstempel ---
  // --- wie bisher; die Basis legt der nächste Sync-Schritt an. ---
  const localChanged = info?.lastSyncedAt === null ||
    info?.lastSyncedAt === undefined
    ? localEntries > 0
    : info.updatedAt > info.lastSyncedAt

  if (server.revision > lastSyncedRevision) {
    if (localChanged) {
      return {action: 'conflict', server, localEntries, localUpdatedAt}
    }

    return {action: 'pull', server, localEntries, localUpdatedAt}
  }

  if (localChanged) {
    if (
      isEmptyStoreData(storeKey, localData) &&
      !isEmptyStoreData(storeKey, base)
    ) {
      return {action: 'conflict', server, localEntries, localUpdatedAt}
    }

    return {action: 'push', server, localEntries, localUpdatedAt}
  }

  return {
    action: 'uptodate',
    server,
    revision: server.revision,
    localEntries
  }
}

/**
 * Fehler, wenn sich der lokale Store WÄHREND eines Pulls/Merges
 * verändert hat. Dann darf der Serverstand nicht mehr lokal
 * geschrieben werden – sonst gehen die neuen Änderungen verloren.
 *
 * @returns {Error}
 */
function localChangedDuringSyncError() {
  return new Error(
    'Der lokale Stand hat sich während des Synchronisierens ' +
    'geändert. Es wurde nichts überschrieben – bitte erneut ' +
    'synchronisieren.'
  )
}

/**
 * Lädt den lokalen Stand hoch. OB das erlaubt ist, entscheidet
 * die Server-Funktion hgc_sync_push (Revisions-Guard) – bei
 * Abweichung kommt null zurück und hier ein klartextiger Fehler.
 *
 * @param {string} storeKey Eintrag aus STORAGE_KEYS
 * @param {{expectedRevision?: number}} [options] Erwarteter
 *   Server-Zählstand. Default: der eigene letzte Sync-Stand –
 *   beim Erst-Sync-Bootstrap wird die Server-Zählstand explizit
 *   übergeben, weil der Nutzer dort bewusst überschreibt.
 * @returns {Promise<number>} Der neue Zählstand
 */
async function pushStore(
  storeKey = SYNC_STORE,
  {expectedRevision, keepalive = false} = {}
) {
  const user = await assertAuthenticated()
  const accountId = user?.id ?? null

  const info = await storageService.getSyncInfo(storeKey)
  const localData = normalizeSyncStoreData(
    storeKey,
    await storageService.load(storeKey)
  )

  // Gerätespezifische Felder (z.B. fullscreen) bleiben lokal.
  const data = withoutOmittedFields(storeKey, localData ?? {})

  // NIEMALS einen leeren Stand über eine nicht-leere Basis hochladen.
  // Das ist der gefährlichste Datenverlust-Pfad (z.B. korrupter Store).
  if (
    isEmptyStoreData(storeKey, data) &&
    !isEmptyStoreData(storeKey, info?.lastSyncedData)
  ) {
    throw new Error(
      'Der lokale Stand ist leer, aber die letzte Sync-Basis nicht. ' +
      'Es wird nichts hochgeladen – bitte zuerst den Serverstand laden ' +
      'oder ein Backup prüfen.'
    )
  }

  const newRevision = await rpcPush(storeKey, data, {
    expectedRevision: expectedRevision ?? info?.lastSyncedRevision ?? 0,
    keepalive
  })

  // Lokal den VOLLEN Stand behalten (inkl. gerätespezifischer Felder).
  // Nur die Merge-Basis (`lastSyncedData`) ist serverförmig, also ohne
  // die ausgelassenen Felder.
  await storageService.save(storeKey, localData ?? {}, {
    lastSyncedAt: Date.now(),
    lastSyncedRevision: newRevision,
    lastSyncedData: data,
    lastSyncSummary: `Hochgeladen (Zählstand ${newRevision})`,
    lastSyncedAccountId: accountId
  })

  // Ein bewusster Push löst einen evtl. offenen Merge-Marker auf.
  pendingMergeStore.clear(storeKey)

  return newRevision
}

/**
 * Zieht den Serverstand herunter und ersetzt den lokalen Stand.
 * Die UI ruft das NUR auf, wenn evaluateSync 'pull' meldet
 * (lokal unverändert) oder der Nutzer den Ersatz explizit
 * gewählt hat (bootstrap/conflict) – in den Ersatz-Fällen
 * entscheidet der Nutzer über ein vorheriges Backup (V0.5,
 * Einstellung "Vor dem Ersetzen nach Backup fragen").
 *
 * @param {string} storeKey Eintrag aus STORAGE_KEYS
 * @param {Object} serverDoc Zeile von fetchServerDoc/evaluateSync
 * @param {{expectedLocalUpdatedAt?: number|null}} [options]
 *   Erwarteter lokaler Speicher-Stempel aus evaluateSync. Hat sich der
 *   lokale Store seitdem geändert, wird NICHTS überschrieben.
 * @returns {Promise<number>} Der übernommene Zählstand
 */
async function pullStore(
  storeKey = SYNC_STORE,
  serverDoc,
  {expectedLocalUpdatedAt = null} = {}
) {
  const user = await assertAuthenticated()
  const accountId = user?.id ?? null

  const info = await storageService.getSyncInfo(storeKey)

  if (
    expectedLocalUpdatedAt !== null &&
    (info?.updatedAt ?? null) !== expectedLocalUpdatedAt
  ) {
    throw localChangedDuringSyncError()
  }

  const serverData = migrateServerPayload(serverDoc.payload, storeKey)

  // V0.5.1: gerätespezifische Felder (z.B. fullscreen in den
  // RLG-Einstellungen) bleiben erhalten – sie stehen nie auf dem
  // Server und dürfen hier nicht verloren gehen.
  const localData = await storageService.load(storeKey)
  const data = keepOmittedFields(storeKey, serverData, localData)

  // Kurz vor dem Schreiben erneut prüfen: in der Zwischenzeit kann
  // der Nutzer lokal gespeichert haben (z.B. während des Server-Fetch).
  const currentInfo = await storageService.getSyncInfo(storeKey)

  if (
    expectedLocalUpdatedAt !== null &&
    (currentInfo?.updatedAt ?? null) !== expectedLocalUpdatedAt
  ) {
    throw localChangedDuringSyncError()
  }

  // lastSyncedData wird zur Basis des nächsten Dreier-Merges. Sie muss
  // serverförmig sein (ohne gerätespezifische Felder), sonst würde der
  // nächste Merge das Fehlen dieser Felder als Löschung interpretieren.
  await storageService.save(storeKey, data, {
    lastSyncedAt: Date.now(),
    lastSyncedRevision: serverDoc.revision,
    lastSyncedData: withoutOmittedFields(storeKey, data),
    lastSyncSummary: `Runtergeladen (Zählstand ${serverDoc.revision})`,
    lastSyncedAccountId: accountId
  })

  // Ein bewusster Pull löst einen evtl. offenen Merge-Marker auf.
  pendingMergeStore.clear(storeKey)

  return serverDoc.revision
}

/**
 * V0.5: Dreier-Merge von Basis, lokalem Stand und Serverstand.
 * Reihenfolge bewusst "erst Server, dann lokal": der Server-Push ist
 * der Commit des Merges. Ein Reload/Fehler dazwischen wird über das
 * Pending-Journal erkannt – der nächste Lauf mergt NICHT still mit
 * der alten Basis (sonst doppelte Zähler), sondern fragt den Nutzer.
 *
 * @param {string} storeKey Eintrag aus STORAGE_KEYS
 * @param {Object} serverDoc Zeile von fetchServerDoc/evaluateSync
 * @returns {Promise<{revision: number, report: Object,
 *   adopted: boolean, localChanged: boolean}>}
 */
async function mergeAndPush(
  storeKey = SYNC_STORE,
  serverDoc,
  {expectedLocalUpdatedAt = null} = {}
) {
  const user = await assertAuthenticated()
  const accountId = user?.id ?? null

  const info = await storageService.getSyncInfo(storeKey)
  const base = normalizeSyncStoreData(
    storeKey,
    info?.lastSyncedData ?? null
  )

  if (base === null) {
    throw new Error(
      'Es gibt noch keine Vergleichsbasis – ohne Basis wird nicht ' +
      'zusammengeführt. Bitte zuerst einmalig synchronisieren.'
    )
  }

  if (
    expectedLocalUpdatedAt !== null &&
    (info?.updatedAt ?? null) !== expectedLocalUpdatedAt
  ) {
    throw localChangedDuringSyncError()
  }

  const localData = normalizeSyncStoreData(
    storeKey,
    await storageService.load(storeKey)
  )
  const serverData = migrateServerPayload(serverDoc.payload, storeKey)

  // Root-Stempel: bei flachen Stores (RLG-Einstellungen ohne
  // V0.3-Einzelstempel) entscheiden die Speicher-Zeitpunkte beider
  // Seiten den Feld-Konflikt – sonst gewinnt immer "lokal".
  const stamps = storeStamps(info, serverDoc)

  const {data: mergedData, report} = mergeStoreData(
    base,
    localData ?? {},
    serverData,
    stamps
  )
  const mergedRaw = normalizeSyncStoreData(storeKey, mergedData)

  // Gerätespezifische Felder (fullscreen) bleiben lokal erhalten.
  const merged = keepOmittedFields(storeKey, mergedRaw, localData)

  const localChanged = !deepEqual(merged, localData ?? {})

  // Während der Merge-Berechnung kann der Nutzer lokal gespeichert
  // haben. Dann ist der Merge-Ergebnisstand veraltet → nichts pushen
  // und nichts lokal überschreiben.
  const beforeSaveInfo = await storageService.getSyncInfo(storeKey)

  if ((beforeSaveInfo?.updatedAt ?? null) !== (info?.updatedAt ?? null)) {
    throw localChangedDuringSyncError()
  }

  // Fall 1: inhaltlich identisch mit dem Server → nur Zählstand
  // und Basis übernehmen, kein Upload (verhindert sinnlose
  // Revisions-Sprünge).
  if (deepEqual(withoutOmittedFields(storeKey, merged), serverData)) {
    await storageService.save(storeKey, merged, {
      lastSyncedAt: Date.now(),
      lastSyncedRevision: serverDoc.revision,
      lastSyncedData: withoutOmittedFields(storeKey, merged),
      lastSyncSummary: `Inhalte identisch (Zählstand ${serverDoc.revision})`,
      lastSyncedAccountId: accountId
    })

    pendingMergeStore.clear(storeKey)

    return {
      revision: serverDoc.revision,
      report,
      adopted: true,
      localChanged
    }
  }

  // Fall 2: hochladen (Guard gegen parallele Änderungen), dann lokal.
  const upload = withoutOmittedFields(storeKey, merged)

  // Merge-Journal: Ab hier kann ein Reload den lokalen Save verhindern.
  // Der Marker verhindert, dass der nächste Lauf still mit der alten
  // Basis erneut mergt (doppelte Zähler).
  const pendingBase = {
    startedAt: Date.now(),
    serverRevisionBefore: serverDoc.revision,
    phase: 'before-push'
  }

  pendingMergeStore.set(storeKey, pendingBase)

  const newRevision = await rpcPush(storeKey, upload, {
    expectedRevision: serverDoc.revision
  })

  pendingMergeStore.set(storeKey, {
    ...pendingBase,
    phase: 'pushed',
    newRevision
  })

  // Nach dem Push kann der Nutzer lokal gespeichert haben. Dann NICHT
  // den Merge über den neuen lokalen Stand schreiben – der Server hat
  // das Merge-Ergebnis, die lokale Änderung bleibt erhalten. Der
  // Pending-Marker erzwingt beim nächsten Lauf eine Entscheidung.
  const afterPushInfo = await storageService.getSyncInfo(storeKey)

  if ((afterPushInfo?.updatedAt ?? null) !== (info?.updatedAt ?? null)) {
    throw localChangedDuringSyncError()
  }

  await storageService.save(storeKey, merged, {
    lastSyncedAt: Date.now(),
    lastSyncedRevision: newRevision,
    lastSyncedData: upload,
    lastSyncSummary: buildMergeSummary(report, newRevision),
    lastSyncedAccountId: accountId
  })

  pendingMergeStore.clear(storeKey)

  return {
    revision: newRevision,
    report,
    adopted: false,
    localChanged
  }
}

/**
 * Trägt die aktuelle Konto-ID in die Sync-Metadaten eines Stores ein,
 * ohne die Store-Daten zu verändern.
 *
 * Wird für "uptodate"-Stores genutzt: Nach dem Upgrade haben alte
 * Stände noch keine `lastSyncedAccountId`. So wird der Account-Guard
 * auch dann scharf, wenn ein Store einfach nur unverändert ist.
 *
 * @param {string} storeKey Eintrag aus STORAGE_KEYS
 * @param {string|null} [accountId] Aktuelle User-ID (sonst frisch laden)
 */
async function stampSyncAccount(storeKey = SYNC_STORE, accountId = null) {
  const info = await storageService.getSyncInfo(storeKey)

  if (!info) {
    return
  }

  // Ohne jemals erfolgten Sync gibt es keine Basis, die geschützt
  // werden müsste – der erste Push/Pull setzt die Konto-ID selbst.
  if (
    info.lastSyncedRevision === null ||
    info.lastSyncedRevision === undefined
  ) {
    return
  }

  const currentId = accountId ?? (await assertAuthenticated())?.id ?? null

  if (!currentId || info.lastSyncedAccountId === currentId) {
    return
  }

  const data = await storageService.load(storeKey)

  if (data === null) {
    return
  }

  await storageService.save(storeKey, data, {
    lastSyncedAt: info.lastSyncedAt ?? Date.now(),
    lastSyncedRevision: info.lastSyncedRevision,
    lastSyncedData: info.lastSyncedData ?? null,
    lastSyncSummary: info.lastSyncSummary ?? null,
    lastSyncedAccountId: currentId
  })
}

/**
 * Kurze Merge-Zusammenfassung für die "Letzter Sync"-Statuszeile.
 *
 * @param {Object} report Report aus mergeStoreData
 * @param {number} revision Neuer Zählstand
 * @returns {string} z.B. "Zusammengeführt: 3 übernommen … (Zählstand 7)"
 */
function buildMergeSummary(report, revision) {
  const parts = []

  if (report.fromServer) {
    parts.push(`${report.fromServer} übernommen`)
  }

  if (report.localNew) {
    parts.push(`${report.localNew} lokal`)
  }

  if (report.combined) {
    parts.push(`${report.combined} zusammengeführt`)
  }

  if (report.lwwFields) {
    parts.push(`${report.lwwFields} entschieden`)
  }

  if (report.deleted) {
    parts.push(`${report.deleted} gelöscht`)
  }

  return parts.length
    ? `Zusammengeführt: ${parts.join(', ')} (Zählstand ${revision})`
    : `Zusammengeführt (Zählstand ${revision})`
}

/**
 * Baut einen strukturierten Protokoll-Eintrag für das Sync-Log.
 * Die UI rendert daraus Richtung (hoch/runter), Zählstand und Text.
 *
 * @param {{key: string, label: string}} store Sync-Bereich
 * @param {'up'|'down'|'both'|'none'|'attention'|'error'} action
 * @param {number|null} revision Server-Zählstand (oder null)
 * @param {string} text Kurztext für die Zeile
 * @returns {{key: string, label: string, action: string,
 *   revision: number|null, text: string}}
 */
function makeSyncEntry(store, action, revision, text) {
  return {
    key: store.key,
    label: store.label,
    action,
    revision: revision ?? null,
    text
  }
}

/**
 * V0.5+: Ein STILLER Sync-Lauf über alle Bereiche – der Kern des
 * Auto-Sync. Führt ausschließlich die ruhigen Aktionen aus:
 *
 * - push     : lokal oben drauflegen
 * - pull     : Serverstand war eindeutig voraus → nachziehen
 * - merge    : beide Seiten → Dreier-Merge
 * - uptodate : nichts zu tun
 *
 * NICHT hier drin (bewusst, weil sie eine Nutzerentscheidung
 * brauchen): bootstrap (Erst-Sync) und conflict. Diese Bereiche
 * werden nur als `needsAttention` gemeldet – der nächste MANUELLE
 * Sync fragt dann nach. Es wird NIE eine Sicherungsdatei
 * (-prepul/-serversync) geschrieben: Dateien entstehen nur beim
 * bewussten Ersetzen über den manuellen Knopf.
 *
 * Es gibt keine Dialoge und keine Meldungen – der Aufrufer entscheidet,
 * was er mit dem Ergebnis zeigt (Statuszeile / einmalige Meldung nach
 * stillem Merge).
 *
 * @param {{keepalive?: boolean, focusKeys?: string[],
 *   onlyKeys?: string[]}} [options]
 *   keepalive = Push überlebt das Schließen (Netz 2).
 *   focusKeys = lokal geänderte Bereiche, zuerst verarbeiten
 *   (Push/Realtime-Event geht früh raus).
 *   onlyKeys = vom Realtime-Signal gemeldete Bereiche; nur diese
 *   prüfen statt aller 10.
 * @returns {Promise<{lines: string[], entries: Array<Object>,
 *   needsAttention: string[],
 *   failures: Array<{key: string, label: string, message: string}>,
 *   merged: Array<{key: string, label: string, mergeResult: Object}>,
 *   revised: boolean, revisedKeys: string[], any: boolean}>}
 *   lines = Klartext je Bereich; entries = strukturierte Log-Zeilen
 *   (Richtung + Zählstand, für das Live-Protokoll in den Settings);
 *   needsAttention = Bereiche mit Erst-Sync/Konflikt/unterbrochenem Merge;
 *   failures = Bereiche, die in diesem Lauf mit einem Fehler
 *   abgebrochen sind (die übrigen laufen weiter);
 *   revised = lokal wurde etwas geändert (Pull/Merge mit localChanged);
 *   revisedKeys = welche Store-Keys betroffen sind (für das Nachladen
 *   der In-Memory-Stores).
 */
async function runSilentSync({
  keepalive = false,
  focusKeys = [],
  onlyKeys = []
} = {}) {
  await assertAuthenticated()

  const result = {
    lines: [],
    entries: [],
    needsAttention: [],
    failures: [],
    merged: [],
    revised: false,
    revisedKeys: [],
    any: false
  }

  const focusSet = new Set(focusKeys ?? [])
  const onlySet = new Set(onlyKeys ?? [])

  let selected = SYNC_STORES

  if (onlySet.size > 0) {
    const matching = SYNC_STORES.filter(
      store => onlySet.has(store.key) || focusSet.has(store.key)
    )

    // Unbekannter Key (z.B. neuere App-Version auf dem anderen Gerät):
    // sicherheitshalber alle Bereiche prüfen.
    if (matching.length > 0) {
      selected = matching
    }
  }

  // Lokale Änderungen zuerst – der Push/Realtime-Event geht dann früh
  // raus, während der Rest des Laufs noch arbeitet.
  const stores = [
    ...selected.filter(store => focusSet.has(store.key)),
    ...selected.filter(store => !focusSet.has(store.key))
  ]

  for (const store of stores) {
    try {
      const evaluation = await evaluateSync(store.key)

      switch (evaluation.action) {
      case 'uptodate': {
        const revision = evaluation.revision ?? null

        result.any = true
        result.lines.push(
          revision === null
            ? `${store.label}: noch nichts vorhanden`
            : `${store.label}: aktuell`
        )
        result.entries.push(makeSyncEntry(
          store,
          'none',
          revision,
          revision === null
            ? 'noch nichts vorhanden'
            : `aktuell · Zählstand ${revision}`
        ))

        // Upgrade-Fall: alte Stände ohne Konto-ID bekommen sie hier,
        // damit der Account-Guard danach auch bei "aktuell" greift.
        await stampSyncAccount(store.key)
        break
      }

      case 'push': {
        const revision = await pushStore(store.key, {
          keepalive,
          expectedRevision: evaluation.server?.revision ?? 0
        })

        result.any = true
        result.lines.push(
          `${store.label}: hochgeladen (Zählstand ${revision})`
        )
        result.entries.push(makeSyncEntry(
          store,
          'up',
          revision,
          `hochgeladen · Zählstand ${revision}`
        ))
        break
      }

      case 'pull': {
        await pullStore(store.key, evaluation.server, {
          expectedLocalUpdatedAt: evaluation.localUpdatedAt
        })

        const revision = evaluation.server.revision

        result.any = true
        result.revised = true
        result.revisedKeys.push(store.key)
        result.lines.push(`${store.label}: Serverstand übernommen`)
        result.entries.push(makeSyncEntry(
          store,
          'down',
          revision,
          `runtergeladen · Zählstand ${revision}`
        ))
        break
      }

      case 'merge': {
        const mergeResult = await mergeAndPush(
          store.key,
          evaluation.server,
          {expectedLocalUpdatedAt: evaluation.localUpdatedAt}
        )

        result.any = true
        result.merged.push({
          key: store.key,
          label: store.label,
          mergeResult
        })

        if (mergeResult.localChanged) {
          result.revised = true
          result.revisedKeys.push(store.key)
        }

        result.lines.push(
          `${store.label}: ` +
          (mergeResult.adopted
            ? 'Inhalte identisch'
            : 'zusammengeführt & hochgeladen')
        )
        result.entries.push(makeSyncEntry(
          store,
          mergeResult.adopted ? 'none' : 'both',
          mergeResult.revision,
          mergeResult.adopted
            ? `Inhalte identisch · Zählstand ${mergeResult.revision}`
            : `zusammengeführt & hochgeladen · Zählstand ` +
              `${mergeResult.revision}`
        ))
        break
      }

      case 'pendingMerge': {
        // Ein früherer Merge wurde unterbrochen → nicht still erneut
        // mergen, der Nutzer entscheidet manuell.
        result.needsAttention.push(store.label)
        result.lines.push(
          `${store.label}: Merge unterbrochen – bitte manuell prüfen`
        )
        result.entries.push(makeSyncEntry(
          store,
          'attention',
          evaluation.server?.revision ?? null,
          'Merge unterbrochen – bitte manuell prüfen'
        ))
        break
      }

      case 'accountChanged': {
        // Die Basis gehört zu einem anderen Konto → niemals still
        // mergen oder hochladen. Der Nutzer entscheidet manuell.
        result.needsAttention.push(store.label)
        result.lines.push(
          `${store.label}: anderes Konto – bitte manuell prüfen`
        )
        result.entries.push(makeSyncEntry(
          store,
          'attention',
          evaluation.server?.revision ?? null,
          'anderes Konto – bitte manuell prüfen'
        ))
        break
      }

      case 'bootstrap':
      case 'conflict': {
        // Braucht eine Entscheidung → still liegen lassen.
        result.needsAttention.push(store.label)
        result.entries.push(makeSyncEntry(
          store,
          'attention',
          evaluation.server?.revision ?? null,
          'wartet auf Entscheidung'
        ))
        break
      }
      }
    } catch (error) {
      // Ein fehlerhafter Bereich darf die übrigen nicht blockieren.
      console.error(`[AutoSync] ${store.label} fehlgeschlagen:`, error)

      result.failures.push({
        key: store.key,
        label: store.label,
        message: error?.message ?? String(error)
      })

      result.entries.push(makeSyncEntry(
        store,
        'error',
        null,
        'fehlgeschlagen'
      ))

      result.lines.push(`${store.label}: fehlgeschlagen`)
    }
  }

  return result
}

// endregion SYNC

export {
  SYNC_STORE,
  SYNC_STORES,
  getSyncStore,
  getSessionEmail,
  signInOrSignUp,
  signOut,
  evaluateSync,
  pushStore,
  pullStore,
  mergeAndPush,
  stampSyncAccount,
  countStoreEntries,
  runSilentSync
}
