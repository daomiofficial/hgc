/**
 * -------------------------------------------------------------------------
 * Realtime-Sync-Signal (V0.6+)
 *
 * Beschreibung:
 * Ohne dieses Modul erfährt Gerät B erst beim nächsten eigenen Auslöser
 * (Tab-Wechsel, eigener Speichervorgang, 5-Minuten-Netz), dass Gerät A
 * etwas geändert hat. Das ist der "Realtime-Teil", der das Verhalten
 * normaler Cloud-Apps nachahmt:
 *
 *   Gerät A pusht  ->  Supabase meldet "Doc hat sich geändert"
 *                  ->  Gerät B startet SOFORT einen stillen Sync-Lauf.
 *
 * Wichtig: Es wird NUR EIN SIGNAL übertragen (kein Dateninhalt!). Die
 * eigentlichen Daten holt Gerät B danach über den normalen Pull – genau
 * wie heute. Dadurch ist der zusätzliche Datenverbrauch praktisch null.
 *
 * Schutz gegen die Endlosschleife (Selbst-Push):
 * Jede Zeile trägt eine `device_id`. Meldet Supabase eine Änderung,
 * deren `device_id` unsere eigene ist, stammt sie von unserem eigenen
 * Push -> wird ignoriert. Sonst würden sich Geräte gegenseitig aufwecken.
 *
 * Lebenszyklus:
 * Der Kanal wird NUR geöffnet, wenn Auto-Sync an ist (mit dem Nutzer
 * abgestimmt). Aus = keine offene Verbindung. Beim Abmelden (stop)
 * wird er geschlossen. Realtime-Empfang ist reine Beschleunigung –
 * fällt er aus, greifen die bestehenden Fangnetze unverändert.
 *
 * Wird verwendet von:
 * - services/sync/autoSync.js (startet/stoppt den Kanal mit dem Schalter)
 * -------------------------------------------------------------------------
 */

import {supabase} from '@/services/supabase'
import {storageService} from '@/services/storage/storageService'

// Tabelle/Spalte des Sync-Faches (siehe syncService.js Kopf).
const SYNC_TABLE = 'hgc_sync_docs'

// Kanäle und Abos laufen bewusst auf Modulebene (ein Signal pro App).
let channel = null
let onChange = null

/**
 * Legt den Callback fest, der bei einer FREMDEN Änderung gerufen wird.
 * Der Aufrufer (autoSync) hängt daran seinen stillen Lauf.
 *
 * @param {((storeKey: string|null) => void)|null} cb Callback mit dem
 *   geänderten `store_key` (oder null, wenn nicht ermittelbar)
 */
function setHandler(cb) {
  onChange = typeof cb === 'function' ? cb : null
}

/**
 * Ist der Kanal gerade offen?
 *
 * @returns {boolean}
 */
function isActive() {
  return channel !== null
}

/**
 * Öffnet den Realtime-Kanal auf dem Sync-Fach. Mehrfachaufrufe sind
 * unkritisch: ein bereits offener Kanal wird nicht doppelt geöffnet.
 *
 * Fehler bleiben ohne Folgen – ohne Kanal läuft der Sync weiter wie
 * bisher (nur langsamer). Deshalb wird hier bewusst nichts geworfen.
 */
function start() {
  if (channel !== null) {
    console.log('[Realtime] start() übersprungen – Kanal ist schon offen')
    return
  }

  const ownDeviceId = storageService.getDeviceId()

  console.log('[Realtime] start() – eigene device_id =', ownDeviceId)

  channel = supabase
    .channel('hgc-sync-docs')
    .on(
      'postgres_changes',
      {event: '*', schema: 'public', table: SYNC_TABLE},
      (payload) => {
        console.log('[Realtime] EVENT empfangen:', payload)

        try {
          handleChange(payload, ownDeviceId)
        } catch (error) {
          console.warn('Realtime-Signal konnte nicht verarbeitet werden:', error)
        }
      }
    )
    .subscribe((status, err) => {
      console.log('[Realtime] Kanal-Status:', status, err ?? '')

      if (status === 'SUBSCRIBED') {
        console.log('[Realtime] Kanal steht – hört jetzt auf ' + SYNC_TABLE)
      }

      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        console.warn('Realtime-Kanal gestört (Status ' + status + ') – ' +
          'der Sync läuft über die normalen Fangnetze weiter.')
      }
    })
}

/**
 * Verarbeitet ein Realtime-Ereignis: eigener Push wird verworfen, jede
 * fremde (echte) Änderung löst genau ein Signal aus.
 *
 * @param {Object} payload Realtime-Payload (u.a. new/old)
 * @param {string} ownDeviceId ID dieses Geräts
 */
function handleChange(payload, ownDeviceId) {
  const row = payload.new ?? payload.old ?? null

  // DELETE-Ereignisse liefern nur `old` (kein `new`) – dann gibt es
  // keine device_id zum Prüfen. Löschungen entstehen im Sync nie
  // (es wird immer gepusht/aktualisiert), also defensiv: melden.
  const changedBy = row?.device_id ?? null
  const storeKey = row?.store_key ?? null

  console.log(
    '[Realtime] handleChange: store_key =', storeKey,
    '| device_id =', changedBy,
    '| von mir?', changedBy === ownDeviceId
  )

  if (changedBy !== null && changedBy === ownDeviceId) {
    // Unser eigener Push – kein Signal an uns selbst.
    console.log('[Realtime] eigener Push → ignoriert')
    return
  }

  if (typeof onChange === 'function') {
    console.log(
      '[Realtime] fremde Änderung → Signal feuert',
      storeKey ? `(${storeKey})` : '(ohne Store-Key)'
    )
    onChange(storeKey)
  } else {
    console.warn('[Realtime] fremde Änderung, aber KEIN Handler gesetzt!')
  }
}

/**
 * Schließt den Kanal sauber. Danach kann start() ihn erneut öffnen.
 */
function stop() {
  if (channel === null) {
    return
  }

  const closing = channel

  channel = null

  void supabase.removeChannel(closing)
}

export const realtimeSync = {
  SYNC_TABLE,
  setHandler,
  isActive,
  start,
  stop
}
