/**
 * Begrüßung der Storyline.
 *
 * Die Begrüßung ist eine einzige UI-Nachricht mit zwei Zeilen und wird NIE
 * im Verlauf gespeichert. Der Store filtert sie zusätzlich aus Altbeständen
 * heraus (früher waren es zwei separate Nachrichten).
 */

export const STORYLINE_WELCOME_MESSAGES = [
  'Hei! Willkommen bei den Wachstums-Werkzeugen des Human Growth Club!\n' +
  'Womit kann ich dir helfen? (Schreibe "Hilfe")'
]

const LEGACY_WELCOME_MESSAGES = [
  'Hei! Willkommen bei den Wachstums-Werkzeugen des Human Growth Club!',
  'Womit kann ich dir helfen? (Schreibe "Hilfe")'
]

const WELCOME_TEXTS = new Set([
  ...STORYLINE_WELCOME_MESSAGES,
  ...LEGACY_WELCOME_MESSAGES
])

export function isStorylineWelcomeEntry(entry) {
  return (
    entry?.role === 'narrator' &&
    !entry?.intent &&
    !entry?.questlineTitle &&
    WELCOME_TEXTS.has(String(entry?.text || ''))
  )
}
