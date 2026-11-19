/**
 * -------------------------------------------------------------------------
 * Storyline-Events
 *
 * Kleiner, zustandsloser Bus zwischen Narrator und Storyline-Seite.
 * Der Narrator meldet ausgeführte Antwort-Aktionen; die Storyline schreibt
 * daraus Verlaufs-Einträge (gewählte Antwort + Aktions-Text).
 *
 * Bewusst kein Pinia-Store: Es geht nur um flüchtige Ereignisse innerhalb
 * der laufenden Sitzung.
 * -------------------------------------------------------------------------
 */

const listeners = new Set()

export function emitStorylineEvent(event) {
  for (const listener of listeners) {
    listener(event)
  }
}

/**
 * @param {(event: Object) => void} listener
 * @returns {() => void} Unsubscribe
 */
export function onStorylineEvent(listener) {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}
