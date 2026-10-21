import {createClient} from '@supabase/supabase-js'

/**
 * -------------------------------------------------------------------------
 * Supabase Client
 *
 * Beschreibung:
 * Stellt die eine Supabase-Verbindung der App bereit.
 *
 * keepalive (V0.5+):
 * Beim Schließen/Weggehen der App soll der Auto-Sync noch einen
 * letzten Push abschicken können. Normale fetch-Requests werden dabei
 * vom Browser oft abgeschnitten; `fetch(..., {keepalive: true})`
 * überlebt das Schließen (im Rahmen der Browser-Grenzen).
 *
 * Der Supabase-Client erlaubt einen eigenen fetch. Der hier gesetzte
 * Wrapper hängt `keepalive` NUR dann an, wenn es gerade ausdrücklich
 * gewünscht ist (Flag `keepaliveNext`). So bleibt der Alltag völlig
 * unverändert und nur der Beim-Schließen-Push wird "klebrig".
 * -------------------------------------------------------------------------
 */

let keepaliveNext = false

/**
 * Setzt das keepalive-Flag für die NÄCHSTE Supabase-Anfrage.
 * Wird nur vom Auto-Sync-Netz 2 (Beim-Weggehen-Push) benutzt.
 *
 * @param {boolean} value true = nächste Anfrage keepalive senden
 */
export function setKeepaliveNext(value) {
  keepaliveNext = Boolean(value)
}

/**
 * Eigenes fetch für Supabase: reicht an das echte fetch weiter und
 * ergänzt bei Bedarf `keepalive`. Das Flag gilt bewusst nur für
 * genau die nächste Anfrage (danach wieder aus).
 *
 * @param {RequestInfo|URL} input URL
 * @param {RequestInit} [init] Optionen
 * @returns {Promise<Response>}
 */
function keepaliveFetch(input, init = {}) {
  if (!keepaliveNext) {
    return fetch(input, init)
  }

  keepaliveNext = false

  return fetch(input, {...init, keepalive: true})
}

export const supabase = createClient(
  import.meta.env.QCLI_SUPABASE_URL,
  import.meta.env.QCLI_SUPABASE_PUBLISHABLE_KEY,
  {
    global: {
      fetch: keepaliveFetch
    }
  }
)
