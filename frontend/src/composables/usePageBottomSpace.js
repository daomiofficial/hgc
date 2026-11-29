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

// Skilltree (Canvas) lässt Overlays über dem Inhalt liegen – dort kein
// zusätzlicher Freiraum. `/music` nutzt inzwischen ebenfalls den Overlay-
// Player und bekommt den Freiraum regulär.
export const NARRATOR_PADDING_EXCLUDED_ROUTES = new Set(['/skill-tree'])

// Höhe der Audio-Player-Leiste inkl. Abstand (grob, bewusst großzügig).
export const PLAYER_BOTTOM_SPACE = 96
