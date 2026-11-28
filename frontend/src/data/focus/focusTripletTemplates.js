/**
 * -------------------------------------------------------------------------
 * Fokus-Tripel – Standard-Vorlagen (Awareness · Focus · Release)
 *
 * Beschreibung:
 * Die drei Inhaltstexte der Tripel-Seiten als editierbare Vorlagen.
 * Die Defaults liegen hier (kein i18n – es sind Nutzerinhalte); der
 * Store `storeFocusTriplet` speichert Abweichungen pro Reiter.
 * -------------------------------------------------------------------------
 */

export const FOCUS_TRIPLET_TABS = ['awareness', 'focus', 'release']

export const FOCUS_TRIPLET_DEFAULT_TEMPLATES = {
  // Phasenmodell des Focus: Flow als Zielzone, Clutch als Anspannungs-
  // band dazwischen, Stuck als Warnzone.
  focus: [
    'Flow State = beste Phase',
    'Clutch = dazwischen – aufgeregt, angeregt, gefordert, edged, gepusht, gestresst (wechselnde Modi). Alles dazwischen.',
    'Stuck / verwirrt = schlechteste Phase'
  ].join('\n'),

  // Release: Flow oben, Chill die Mitte, Bored als Unter-/Überforderung.
  release: [
    'Flow State = beste Phase',
    'Chill = medium',
    'Bored = unterfordert, gelangweilt, abgelenkt, überfordert, geschafft, kaputt'
  ].join('\n'),

  // Awareness: Ein-Sein von Vision/Body/Feeling/Being plus Atem- und
  // Mantra-Zeilen (Neem Karoli Baba, Om Ram Bolo).
  awareness: [
    'Flow State = medium / Flow · Vision, Body, Feeling and Being in one.',
    '',
    'Breathe in the universe, float away, and breathe out the connection to to say.',
    '',
    'Meditate and breathe each moment like Maharaji Neem Karoli Baba, Om Ram Bolo Sadhguru.',
    'OM RAM RAM RAM',
    'OM RAM OM RAM',
    'OM OM OM RAM'
  ].join('\n')
}
