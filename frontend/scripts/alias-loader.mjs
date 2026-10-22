/**
 * Minimaler ESM-Loader für Ad-hoc-Prüfskripte: löst den Vite-Alias
 * "@/" auf frontend/src/ auf, damit Skripte die echten App-Module
 * importieren können (statt Kopien zu pflegen).
 *
 * Aufruf:
 *   node --import ./scripts/alias-loader.mjs scripts/<pruefung>.mjs
 */
import {register} from 'node:module'

register('./alias-resolver.mjs', import.meta.url)
