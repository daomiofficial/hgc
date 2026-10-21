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

import {supabase} from '@/services/supabase'
import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {
  CURRENT_SCHEMA_VERSION,
  migrate
} from '@/migration/migrationService'
import {mergeStoreData, deepEqual} from '@/services/sync/mergeService'

// Pilot-Store des V0.4-Syncs. Weitere Stores kommen mit V0.6.
const SYNC_STORE = STORAGE_KEYS.workoutStatistics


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
 * @returns {Object} migrierter Datenstand
 */
function migrateServerPayload(payload) {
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

    return migrate(envelope, {
      deviceId: storageService.getDeviceId(),
      now: Date.now()
    }).data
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
 * @param {{expectedRevision: number}} options Erwarteter Server-Zählstand
 * @returns {Promise<number>} Der neue Zählstand
 */
async function rpcPush(storeKey, data, {expectedRevision}) {
  const payload = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    data
  }

  const {data: newRevision, error} = await supabase.rpc('hgc_sync_push', {
    p_store_key: storeKey,
    p_payload: payload,
    p_device_id: storageService.getDeviceId(),
    p_expected_revision: expectedRevision
  })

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

    return data.session.user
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
  try {
    const {data, error} = await supabase.auth.getUser()

    if (error) {
      throw error
    }

    return data.user
  } catch (error) {
    throw toFriendlyError(error)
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
 *
 * @param {string} storeKey Eintrag aus STORAGE_KEYS
 * @returns {Promise<{action: string, server?: Object|null,
 *   localEntries?: number, revision?: number}>}
 */
async function evaluateSync(storeKey = SYNC_STORE) {
  await assertAuthenticated()

  const server = await fetchServerDoc(storeKey)
  const info = await storageService.getSyncInfo(storeKey)
  const localData = await storageService.load(storeKey)

  const localEntries = hasData(localData)
    ? (Array.isArray(localData) ? localData.length : Object.keys(localData).length)
    : 0

  const lastSyncedRevision = info?.lastSyncedRevision ?? null

  // Basis des Dreier-Merges (V0.5): der Inhalt, wie er beim letzten
  // Sync auf beiden Seiten identisch war. Fehlt sie (Upgrade-Fall),
  // gilt unten weiter die Zeitstempel-Logik von V0.4.
  const base = info?.lastSyncedData ?? null

  // Serverfach noch komplett leer
  if (server === null) {
    if (localEntries > 0) {
      return {action: 'push', localEntries}
    }

    return {action: 'uptodate', revision: null}
  }

  // Noch nie synchronisiert
  if (lastSyncedRevision === null) {
    if (localEntries === 0) {
      return {action: 'pull', server, localEntries}
    }

    return {action: 'bootstrap', server, localEntries}
  }

  if (server.revision < lastSyncedRevision) {
    // Server-Zählstand KLEINER als unser letzter – wurde das Fach
    // zurückgesetzt (z.B. manuell in der DB)? Sicherster Weg:
    // der Nutzer entscheidet per Konfliktdialog.
    return {action: 'conflict', server, localEntries}
  }

  // --- V0.5: Inhalt gegen die Basis vergleichen (immun gegen ---
  // --- tastloses Nachspeichern, das nur den Zeitstempel anfässt) ---
  if (base !== null) {
    if (server.revision === lastSyncedRevision) {
      if (deepEqual(localData ?? {}, base)) {
        return {action: 'uptodate', server, revision: server.revision}
      }

      return {action: 'push', server, localEntries}
    }

    // Server voraus
    if (deepEqual(localData ?? {}, base)) {
      return {action: 'pull', server, localEntries}
    }

    if (deepEqual(localData ?? {}, server.payload.data)) {
      // Inhaltlich schon identisch (z.B. Phantom-Push vom anderen
      // Gerät) → nur Zählstand/Basis übernehmen, kein Upload.
      return {action: 'pull', server, localEntries}
    }

    return {action: 'merge', server, localEntries}
  }

  // --- V0.4-Fallback: noch keine Basis (Upgrade) → Zeitstempel ---
  // --- wie bisher; die Basis legt der nächste Sync-Schritt an. ---
  const localChanged = info?.lastSyncedAt === null ||
    info?.lastSyncedAt === undefined
    ? localEntries > 0
    : info.updatedAt > info.lastSyncedAt

  if (server.revision > lastSyncedRevision) {
    if (localChanged) {
      return {action: 'conflict', server, localEntries}
    }

    return {action: 'pull', server, localEntries}
  }

  if (localChanged) {
    return {action: 'push', server, localEntries}
  }

  return {action: 'uptodate', server, revision: server.revision}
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
async function pushStore(storeKey = SYNC_STORE, {expectedRevision} = {}) {
  await assertAuthenticated()

  const info = await storageService.getSyncInfo(storeKey)
  const localData = await storageService.load(storeKey)
  const data = localData ?? {}

  const newRevision = await rpcPush(storeKey, data, {
    expectedRevision: expectedRevision ?? info?.lastSyncedRevision ?? 0
  })

  // Daten UND Sync-Stampel in einem Schreibvorgang (siehe save()):
  // lastSyncedData wird zur Basis des nächsten Dreier-Merges.
  await storageService.save(storeKey, data, {
    lastSyncedAt: Date.now(),
    lastSyncedRevision: newRevision,
    lastSyncedData: data,
    lastSyncSummary: `Hochgeladen (Zählstand ${newRevision})`
  })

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
 * @returns {Promise<number>} Der übernommene Zählstand
 */
async function pullStore(storeKey = SYNC_STORE, serverDoc) {
  await assertAuthenticated()

  const data = migrateServerPayload(serverDoc.payload)

  // lastSyncedData wird zur Basis des nächsten Dreier-Merges.
  await storageService.save(storeKey, data, {
    lastSyncedAt: Date.now(),
    lastSyncedRevision: serverDoc.revision,
    lastSyncedData: data,
    lastSyncSummary: `Runtergeladen (Zählstand ${serverDoc.revision})`
  })

  return serverDoc.revision
}

/**
 * V0.5: Dreier-Merge von Basis, lokalem Stand und Serverstand.
 * Reihenfolge bewusst "erst Server, dann lokal": erst wenn der
 * Upload per Revisions-Guard geklappt hat, wird lokal gespeichert –
 * ein Abbruch dazwischen führt beim nächsten Sync einfach nochmal
 * denselben Merge (konvergiert), es entsteht nie eine leere Basis.
 *
 * @param {string} storeKey Eintrag aus STORAGE_KEYS
 * @param {Object} serverDoc Zeile von fetchServerDoc/evaluateSync
 * @returns {Promise<{revision: number, report: Object,
 *   adopted: boolean, localChanged: boolean}>}
 */
async function mergeAndPush(storeKey = SYNC_STORE, serverDoc) {
  await assertAuthenticated()

  const info = await storageService.getSyncInfo(storeKey)
  const base = info?.lastSyncedData ?? null

  if (base === null) {
    throw new Error(
      'Es gibt noch keine Vergleichsbasis – ohne Basis wird nicht ' +
      'zusammengeführt. Bitte zuerst einmalig synchronisieren.'
    )
  }

  const localData = await storageService.load(storeKey)
  const serverData = migrateServerPayload(serverDoc.payload)

  const {data: merged, report} = mergeStoreData(base, localData ?? {}, serverData)
  const localChanged = !deepEqual(merged, localData ?? {})

  // Fall 1: inhaltlich identisch mit dem Server → nur Zählstand
  // und Basis übernehmen, kein Upload (verhindert sinnlose
  // Revisions-Sprünge).
  if (deepEqual(merged, serverData)) {
    await storageService.save(storeKey, merged, {
      lastSyncedAt: Date.now(),
      lastSyncedRevision: serverDoc.revision,
      lastSyncedData: merged,
      lastSyncSummary: `Inhalte identisch (Zählstand ${serverDoc.revision})`
    })

    return {
      revision: serverDoc.revision,
      report,
      adopted: true,
      localChanged
    }
  }

  // Fall 2: hochladen (Guard gegen parallele Änderungen), dann lokal.
  const newRevision = await rpcPush(storeKey, merged, {
    expectedRevision: serverDoc.revision
  })

  await storageService.save(storeKey, merged, {
    lastSyncedAt: Date.now(),
    lastSyncedRevision: newRevision,
    lastSyncedData: merged,
    lastSyncSummary: buildMergeSummary(report, newRevision)
  })

  return {
    revision: newRevision,
    report,
    adopted: false,
    localChanged
  }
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

// endregion SYNC

export {
  SYNC_STORE,
  getSessionEmail,
  signInOrSignUp,
  signOut,
  evaluateSync,
  pushStore,
  pullStore,
  mergeAndPush
}
