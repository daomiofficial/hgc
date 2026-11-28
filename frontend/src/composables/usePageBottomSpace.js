/**
 * -------------------------------------------------------------------------
 * Page-Bottom-Space
 *
 * Gemeinsame Werte für den Freiraum am Seitenende:
 * - Narrator-Dialog (Höhe wird in `useQuestlineNarratorOffset` gemessen)
 * - Audio-Player-Leiste (feste Höhe, sobald sichtbar)
 *
 * `WrapperCard` rechnet daraus sein `padding-bottom`; Seiten ohne Wrapper
 * nutzen weiter den globalen `::after`-Spacer in `app.scss`.
 * -------------------------------------------------------------------------
 */

// Skilltree (Canvas) und Music (eigene Bühne) lassen Overlays über dem
// Inhalt liegen – dort kein zusätzlicher Freiraum.
export const NARRATOR_PADDING_EXCLUDED_ROUTES = new Set(['/skill-tree', '/music'])

// Höhe der Audio-Player-Leiste inkl. Abstand (grob, bewusst großzügig).
export const PLAYER_BOTTOM_SPACE = 96
