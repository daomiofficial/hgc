/**
 * -------------------------------------------------------------------------
 * Share Service
 *
 * Aktuell: Legacy-Workout-Share aus statischen JSON-Dateien
 * (`public/share/<id>.json`).
 *
 * Zielarchitektur und Datenmodell für das zentrale Share-System
 * (Snapshots, `share_links`, Kind-Registry, OG-Vorschauen, Link-Liste):
 * siehe `./README - Share.md`.
 *
 * Diese Datei bleibt die einzige Client-Schnittstelle für Shares; die
 * Legacy-Funktion `getSharedWorkout` wird beim Umbau beibehalten.
 * -------------------------------------------------------------------------
 */

export async function getSharedWorkout(id) {
  const response = await fetch(`/share/${id}.json`)

  if (!response.ok) {
    throw new Error(`Shared workout not found: ${id}`)
  }

  return await response.json()
}
