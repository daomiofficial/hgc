/**
 * -------------------------------------------------------------------------
 * Sync Activity (V0.6+)
 *
 * Beschreibung:
 * Globaler, reaktiver Status "ein Sync-Lauf ist aktiv". Wird vom
 * Auto-Sync/manuellem Sync gesetzt und von der UI (z.B. PWA-Update-
 * Banner) gelesen, damit während eines Merges kein Reload ausgelöst
 * wird.
 * -------------------------------------------------------------------------
 */

import {ref} from 'vue'

export const syncActivity = ref(false)
