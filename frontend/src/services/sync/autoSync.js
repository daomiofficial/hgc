/**
 * -------------------------------------------------------------------------
 * Auto-Sync (V0.5+)
 *
 * Beschreibung:
 * Macht den Sync automatisch, wenn "Auto-Sync" eingeschaltet ist.
 * Steuerung und Zustand liegen hier (nicht in der UI), damit die
 * LayoutSettings.vue nur noch ein-/ausschaltet und die Statuszeile
 * liest. Der Auto-Sync kennt KEINE Dialoge und erzeugt KEINE
 * Sicherungsdateien – er macht nur die ruhigen Aktionen.
 *
 * Voraussetzung: eine Sitzung (eingeloggt). Ohne Anmeldung passiert
 * NICHTS – die App läuft wie gewohnt nur lokal weiter (localStorage
 * bleibt die Quelle der Wahrheit). Das prüft jeder Lauf selbst über
 * syncService.runSilentSync (assertAuthenticated).
 *
 * Die drei Fangnetze (mit Nutzer abgestimmt):
 * 1. ÄNDERUNG: jeder normale Speichervorgang (storageService.save
 *    ohne Sync-Patch) plant einen Lauf – entprellt (DEBOUNCE_MS),
 *    damit drei Klicks nicht drei Uploads werden.
 * 2. WEGGEHEN: beim Verstecken/Verlassen der App (visibilitychange
 *    hidden, pagehide) ein last-minute-Push mit keepalive –
 *    best effort, überlebt das Schließen NICHT garantiert.
 * 3. START/ONLINE: beim Start und wenn die Verbindung zurückkommt
 *    einmal still laufen lassen – DAS ist die eigentliche Garantie.
 *    Was Netz 1/2 verpasst hat, geht hier spätestens hoch.
 *
 * Plus Echtzeit (V0.6+, realtimeSync): ein ANDERES Gerät pusht →
 * Supabase meldet es → sofort ein kurzer stiller Lauf. Damit muss
 * man nicht mehr auf Tab-Wechsel/5-Minuten-Netz warten. Fällt der
 * Kanal aus, greifen die drei Fangnetze unverändert weiter.
 *
 * Still heißt still: läuft nur, wenn eingeloggt; sonst nichts.
 * Der stille Merge (beide Seiten geändert) meldet sich EINMAL kurz,
 * weil er Daten verändert – dafür ein Callback (onMerged).
 *
 * Wird verwendet von:
 * - LayoutSettings.vue (Cloud-Sync Sektion: Toggle + Statushinweis)
 * -------------------------------------------------------------------------
 */

import {storageService} from '@/services/storage/storageService'
import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {getSessionEmail, runSilentSync, SYNC_STORES} from '@/services/sync/syncService'
import {realtimeSync} from '@/services/sync/realtimeSync'
import {withSyncLock} from '@/services/sync/syncLock'
import {syncActivity} from '@/services/sync/syncActivity'

// Ruhezeit nach der letzten Änderung, bevor ein Lauf startet.
// 2 s: wie in gängigen Cloud-Apps (kurz genug für "geht gleich hoch",
// lang genug gegen Request-Flut beim schnellen Klicken).
const DEBOUNCE_MS = 2000

// Ruhezeit nach einem REALTIME-Signal (anderes Gerät hat gepusht).
// Kurz (0,5 s): hier ist schon klar, dass es etwas zu holen gibt –
// nur schnell aufeinanderfolgende Signale werden gebündelt.
const REALTIME_DEBOUNCE_MS = 500

// Fangnetz-Intervall (Netz 3 als Ergänzung zu Start/online): alle
// fünf Minuten ein stiller Lauf – holt nach, was offline liegen blieb.
const INTERVAL_MS = 5 * 60 * 1000

export const AUTO_SYNC_INTERVALS = [
  {id: '5m', ms: 5 * 60 * 1000},
  {id: '15m', ms: 15 * 60 * 1000},
  {id: 'hourly', ms: 60 * 60 * 1000},
  {id: 'daily', ms: 24 * 60 * 60 * 1000},
  {id: 'weekly', ms: 7 * 24 * 60 * 60 * 1000}
]

const DEFAULT_INTERVAL_ID = '5m'

function normalizeIntervalId(value) {
  return AUTO_SYNC_INTERVALS.some(item => item.id === value)
    ? value
    : DEFAULT_INTERVAL_ID
}

function intervalMsFor(id) {
  return AUTO_SYNC_INTERVALS.find(item => item.id === id)?.ms ?? INTERVAL_MS
}

let intervalId = DEFAULT_INTERVAL_ID

// Interner Zustand – bewusst Modul-Ebene (ein Auto-Sync pro App).
let enabled = false
let running = false          // ein stiller Lauf läuft gerade
let runQueued = false        // während des Laufs kam eine neue Anfrage
let queuedKeepalive = false  // die nachgehängte Anfrage soll keepalive
let queuedFull = false       // die nachgehängte Anfrage ist ein Voll-Lauf
let debounceTimer = null
let intervalTimer = null
let unsubscribeChange = null
let wired = false            // Browser-Ereignisse schon angehängt?

// Gezielte Läufe (V0.6+):
// - focusKeys: lokal geänderte Stores → zuerst verarbeiten, damit der
//   Push/Realtime-Event früh rausgeht (der Rest läuft danach).
// - onlyKeys: vom Realtime-Signal gemeldete Stores → nur diese prüfen,
//   statt alle 10. Das ist der größte Latenz-Gewinn.
let pendingFocusKeys = new Set()
let pendingOnlyKeys = new Set()
let scheduledFull = false    // der nächste geplante Lauf ist ein Voll-Lauf

// Callbacks der UI (optional).
let onState = null           // (info) => void – Statuszeile aktualisieren
let onMerged = null          // (info) => void – einmalige Merge-Meldung

const syncStoreKeys = new Set(SYNC_STORES.map(store => store.key))

/**
 * Ist Auto-Sync gerade eingeschaltet?
 *
 * @returns {boolean}
 */
function isEnabled() {
  return enabled
}

/**
 * Ist gerade ein stiller Lauf aktiv? (UI: Ladezustand des Knopfs)
 *
 * @returns {boolean}
 */
function isRunning() {
  return running
}

/**
 * Meldet einen Statuswechsel an die UI. Fehler bleiben ohne Folgen
 * (Statuszeile ist reine Anzeige).
 *
 * @param {Object} info Status-Objekt
 */
function emitState(info) {
  if (typeof onState !== 'function') return

  try {
    onState(info)
  } catch (error) {
    console.error('Auto-Sync-Status konnte nicht gemeldet werden:', error)
  }
}

/**
 * Hängt die UI-Callbacks an. Ersetzt vorherige.
 *
 * @param {{onState?: Function, onMerged?: Function}} handlers
 */
function setHandlers({onState: stateCb = null, onMerged: mergedCb = null} = {}) {
  onState = stateCb
  onMerged = mergedCb
}

/**
 * Führt EINEN stillen Lauf aus und meldet das Ergebnis an die UI.
 * Der Lauf selbst ist gegen Doppelausführung gesichert: kommt während
 * eines Laufs eine neue Anfrage, wird nach dem Ende genau ein weiterer
 * Lauf angehängt (runQueued).
 *
 * @param {{keepalive?: boolean, full?: boolean}} [options]
 *   full = alle Stores prüfen (Start/online/5-Minuten/Beim-Weggehen).
 *   Ohne full werden nur die gepufferten Focus-/Realtime-Stores
 *   verarbeitet; focusKeys zuerst.
 * @returns {Promise<Object|null>} Ergebnis oder null (übersprungen)
 */
async function runOnce({keepalive = false, full = false} = {}) {
  if (!enabled) return null

  if (running) {
    runQueued = true
    queuedKeepalive = queuedKeepalive || keepalive
    queuedFull = queuedFull || full
    return null
  }

  // Sperre SOFORT setzen (vor jedem await), damit zwei fast gleichzeitige
  // Aufrufe sich nicht überholen – der zweite hängt sich als Nachlauf an.
  running = true
  syncActivity.value = true

  // Puffer leeren. Ein Voll-Lauf ignoriert die gezielten Keys bewusst –
  // er deckt sie sowieso ab.
  const focusKeys = full ? [] : [...pendingFocusKeys]
  const onlyKeys = full ? [] : [...pendingOnlyKeys]
  pendingFocusKeys.clear()
  pendingOnlyKeys.clear()

  try {
    // Ohne Sitzung still schlafen – nur lokales Speichern, wie bisher.
    const email = await getSessionEmail()

    if (!email) {
      emitState({skipped: 'no-session'})
      return null
    }

    emitState({started: true})

    // Tabübergreifende Sperre: kein zweiter Tab darf parallel mergen.
    const result = await withSyncLock(
      () => runSilentSync({keepalive, focusKeys, onlyKeys})
    )

    console.log('[AutoSync] Lauf fertig:', {
      focusKeys,
      onlyKeys,
      lines: result.lines,
      revised: result.revised,
      revisedKeys: result.revisedKeys,
      merged: result.merged.length,
      failures: result.failures.length,
      needsAttention: result.needsAttention
    })

    emitState({finished: true, result})

    // Ein stiller Merge verändert Daten → EINMAL kurz melden.
    if (result.merged.length > 0 && typeof onMerged === 'function') {
      try {
        onMerged(result)
      } catch (error) {
        console.error('Auto-Merge-Meldung fehlgeschlagen:', error)
      }
    }

    return result
  } catch (error) {
    // Stiller Lauf: Fehler (offline, abgelaufene Sitzung) bleiben
    // ohne Folgen – das nächste Netz holt es nach.
    emitState({failed: true, error})
    console.warn('Auto-Sync-Lauf fehlgeschlagen:', error)
    return null
  } finally {
    running = false

    if (runQueued) {
      const keep = queuedKeepalive
      const runFull = queuedFull

      runQueued = false
      queuedKeepalive = false
      queuedFull = false
      void runOnce({keepalive: keep, full: runFull})
    } else {
      syncActivity.value = false
    }
  }
}

/**
 * Plant einen entprellten Lauf (Netz 1). Jede neue Anfrage setzt den
 * Timer zurück – erst nach DEBOUNCE_MS Ruhe geht der Lauf raus.
 *
 * @param {number} [delay] Ruhezeit in ms (Default DEBOUNCE_MS)
 * @param {{focusKey?: string|null, onlyKey?: string|null,
 *   full?: boolean}} [options] focusKey = lokal geändert (zuerst
 *   verarbeiten), onlyKey = Realtime-Store (nur diesen prüfen),
 *   full = alle Stores prüfen (Fangnetz).
 */
function scheduleRun(delay = DEBOUNCE_MS, {
  focusKey = null,
  onlyKey = null,
  full = false
} = {}) {
  if (!enabled) return

  if (full) {
    scheduledFull = true
  }

  if (focusKey) {
    pendingFocusKeys.add(focusKey)
  }

  if (onlyKey) {
    pendingOnlyKeys.add(onlyKey)
  }

  if (debounceTimer !== null) {
    clearTimeout(debounceTimer)
  }

  debounceTimer = setTimeout(() => {
    debounceTimer = null

    const runFull = scheduledFull
    scheduledFull = false
    void runOnce({full: runFull})
  }, delay)
}

/**
 * Bricht einen geplanten Lauf ab (z.B. vor dem Wegggehen-Push, damit
 * nicht gleich zwei Läufe kurz hintereinander starten).
 */
function cancelScheduled() {
  if (debounceTimer !== null) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }

  scheduledFull = false
}

/**
 * Reagiert auf einen normalen Speichervorgang. Nur Sync-Bereiche
 * lösen einen Lauf aus (die Sync-Einstellung selbst z.B. nicht).
 *
 * @param {string} key Der gespeicherte Storage-Key
 */
function handleStoreChanged(key) {
  if (!enabled) return
  if (!syncStoreKeys.has(key)) return

  console.log('[AutoSync] Netz 1 (lokale Änderung an ' + key + ') → Lauf geplant')
  scheduleRun(DEBOUNCE_MS, {focusKey: key})
}

/**
 * Netz 2: beim Verstecken/Verlassen der App einen last-minute-Push
 * mit keepalive versuchen. Best effort – falls der Debounce-Lauf noch
 * offen war, wird er abgebrochen und stattdessen sofort gesendet.
 */
function handleHide() {
  if (!enabled) return

  cancelScheduled()

  // keepalive: der Request soll das Schließen überleben.
  // Voll-Lauf: beim Weggehen sollen alle gepufferten Änderungen raus.
  void runOnce({keepalive: true, full: true})
}

/**
 * Reagiert auf Sichtbarkeitswechsel: versteckt → Netz 2, sichtbar →
 * Netz 3 (nachholen). Eigene Funktion, damit sie sich sauber wieder
 * abmelden lässt (add/removeEventListener brauchen dieselbe Referenz).
 */
function handleVisibility() {
  if (document.visibilityState === 'hidden') {
    handleHide()
  } else {
    // Wieder sichtbar: einmal kurz nachholen (deckt App-Wechsel ab).
    handleOnline()
  }
}

/**
 * Netz 3: beim Zurückkommen der Verbindung nachholen.
 */
function handleOnline() {
  if (!enabled) return

  console.log('[AutoSync] Netz 3 (online/sichtbar) → Lauf sofort')
  scheduleRun(0, {full: true})
}

/**
 * Realtime-Signal: ein ANDERES Gerät hat gepusht. Das Signal enthält
 * den geänderten `store_key` – damit wird nur dieser Bereich geprüft
 * statt aller 10. Mehrere Signale werden kurz gebündelt.
 *
 * @param {string|null} storeKey Geänderter Sync-Store (oder null)
 */
function handleRealtimeChange(storeKey = null) {
  if (!enabled) return

  if (storeKey && syncStoreKeys.has(storeKey)) {
    console.log(
      '[AutoSync] Netz 4 (Realtime-Signal für ' + storeKey +
      ') → Lauf kurz geplant'
    )
    scheduleRun(REALTIME_DEBOUNCE_MS, {onlyKey: storeKey})
    return
  }

  // Unbekannter/fehlender Key (z.B. DELETE ohne store_key):
  // sicherheitshalber alle Bereiche prüfen.
  console.log('[AutoSync] Netz 4 (Realtime-Signal ohne Store-Key) → voller Lauf')
  scheduleRun(REALTIME_DEBOUNCE_MS, {full: true})
}

/**
 * Hängt die Browser-Ereignisse (Netz 2 + 3) genau einmal an.
 */
function wireBrowserEvents() {
  if (wired) return
  if (typeof window === 'undefined') return

  document.addEventListener('visibilitychange', handleVisibility)
  window.addEventListener('pagehide', handleHide)
  window.addEventListener('online', handleOnline)

  wired = true
}

/**
 * Löst die Browser-Ereignisse wieder (nur für den Aus-Zustand).
 */
function unwireBrowserEvents() {
  if (!wired) return

  document.removeEventListener('visibilitychange', handleVisibility)
  window.removeEventListener('pagehide', handleHide)
  window.removeEventListener('online', handleOnline)

  wired = false
}

/**
 * Schaltet Auto-Sync ein/aus und legt den Zustand gerätespezifisch
 * ab (hgc-sync-settings, neben "Vor dem Ersetzen nach Backup fragen").
 *
 * Beim Einschalten: Browser-Ereignisse anhängen, auf Änderungen
 * hören und einmal sofort still laufen lassen (Netz 3, Start).
 *
 * @param {boolean} value true = an
 */
function startInterval() {
  if (intervalTimer !== null) {
    clearInterval(intervalTimer)
    intervalTimer = null
  }

  if (!enabled) {
    return
  }

  intervalTimer = setInterval(() => {
    cancelScheduled()
    void runOnce({full: true})
  }, intervalMsFor(intervalId))
}

async function setIntervalId(value) {
  const next = normalizeIntervalId(value)

  if (next === intervalId) return

  intervalId = next

  try {
    const existing = await storageService.load(STORAGE_KEYS.syncSettings)

    await storageService.save(STORAGE_KEYS.syncSettings, {
      ...(existing ?? {}),
      autoSyncInterval: intervalId
    })
  } catch (error) {
    console.error('Auto-Sync-Intervall konnte nicht gespeichert werden:', error)
  }

  if (enabled) {
    startInterval()
  }
}

async function setEnabled(value) {
  const next = Boolean(value)

  if (next === enabled) return

  enabled = next

  await persistEnabled()

  if (enabled) {
    wireBrowserEvents()
    unsubscribeChange = storageService.onStoreChanged(handleStoreChanged)

    // Realtime-Signal: sofort mitbekommen, wenn ein anderes Gerät
    // pusht (nur solange Auto-Sync an ist → keine offene Verbindung
    // im Aus-Zustand).
    realtimeSync.setHandler(handleRealtimeChange)
    realtimeSync.start()

    startInterval()

    // Netz 3: beim Einschalten/Start einmal sofort nachholen.
    void runOnce({full: true})
  } else {
    cancelScheduled()
    pendingFocusKeys.clear()
    pendingOnlyKeys.clear()
    queuedFull = false

    // Kanal wieder schließen – ohne Auto-Sync kein offener Empfang.
    realtimeSync.setHandler(null)
    realtimeSync.stop()

    if (unsubscribeChange) {
      unsubscribeChange()
      unsubscribeChange = null
    }

    if (intervalTimer !== null) {
      clearInterval(intervalTimer)
      intervalTimer = null
    }

    unwireBrowserEvents()
  }

  emitState({enabled})
}

/**
 * Legt den Schalter gerätespezifisch ab. Andere Felder der
 * Sync-Einstellungen (z.B. backupAskBeforeReplace) bleiben erhalten.
 */
async function persistEnabled() {
  try {
    const existing = await storageService.load(STORAGE_KEYS.syncSettings)

    await storageService.save(STORAGE_KEYS.syncSettings, {
      ...(existing ?? {}),
      autoSync: enabled
    })
  } catch (error) {
    console.error('Auto-Sync-Einstellung konnte nicht gespeichert werden:', error)
  }
}

/**
 * Liest die gespeicherte Einstellung und stellt den Zustand her.
 * Wird von der UI beim Start aufgerufen. Ist die Einstellung an und
 * eine Sitzung vorhanden, läuft sofort ein stiller Lauf (Netz 3).
 */
async function init() {
  try {
    const settings = await storageService.load(STORAGE_KEYS.syncSettings)

    intervalId = normalizeIntervalId(settings?.autoSyncInterval)

    if (settings?.autoSync === true) {
      await setEnabled(true)
    }
  } catch (error) {
    console.error('Auto-Sync konnte nicht gestartet werden:', error)
  }
}

/**
 * Stoppt alles (z.B. beim Abmelden). Setzt den Zustand NICHT zurück –
 * die Einstellung bleibt gespeichert und greift beim nächsten Mal.
 */
function stop() {
  cancelScheduled()
  pendingFocusKeys.clear()
  pendingOnlyKeys.clear()
  queuedFull = false

  // Realtime-Kanal schließen (z.B. beim Abmelden).
  realtimeSync.setHandler(null)
  realtimeSync.stop()

  if (unsubscribeChange) {
    unsubscribeChange()
    unsubscribeChange = null
  }

  if (intervalTimer !== null) {
    clearInterval(intervalTimer)
    intervalTimer = null
  }

  unwireBrowserEvents()

  enabled = false
}

export const autoSync = {
  DEBOUNCE_MS,
  REALTIME_DEBOUNCE_MS,
  INTERVAL_MS,
  AUTO_SYNC_INTERVALS,
  isEnabled,
  isRunning,
  getInterval: () => intervalId,
  setInterval: setIntervalId,
  setEnabled,
  setHandlers,
  init,
  stop,
  runOnce
}
