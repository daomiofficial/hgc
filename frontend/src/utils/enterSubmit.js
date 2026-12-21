/**
 * Entscheidet, ob Enter in einem Eingabefeld das Bestätigen/Speichern eines
 * Dialogs auslösen darf.
 *
 * Nicht auslösen bei: Textareas (Zeilenumbruch), Selects/Comboboxen (Option
 * wählen), Checkboxen/Toggles, Buttons, IME-Komposition, Modifier-Tasten
 * oder gehaltener Enter-Taste. So bleiben Tag-/Kategorie-Eingaben und
 * mehrzeilige Beschreibungen unangetastet.
 */
export function shouldSubmitOnEnter(event) {
  if (
    !event ||
    event.key !== 'Enter' ||
    event.defaultPrevented ||
    event.isComposing ||
    event.repeat
  ) {
    return false
  }

  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) {
    return false
  }

  const target = event.target

  if (!target || typeof target.closest !== 'function') {
    return false
  }

  const input = target.closest('input')

  if (!input) {
    return false
  }

  if (
    input.closest(
      '.q-select, .q-checkbox, .q-toggle, .q-btn, button, ' +
      '[role="combobox"], [role="listbox"], [contenteditable="true"]'
    )
  ) {
    return false
  }

  return true
}

/**
 * Führt `callback` bei einem gültigen Enter-Event aus und verhindert, dass
 * das Event zusätzlich vom umgebenden Menü/Dialog verarbeitet wird.
 */
export function submitOnEnter(event, callback) {
  if (!shouldSubmitOnEnter(event)) {
    return false
  }

  event.preventDefault()
  event.stopPropagation()
  callback?.()
  return true
}
