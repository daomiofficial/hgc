/**
 * -------------------------------------------------------------------------
 * Keybind-Service
 *
 * Zentrale Registry für Tastenkürzel. Seiten/Module registrieren ihre
 * Bindings beim Mounten und räumen sie beim Unmounten auf; der Service hält
 * genau einen globalen `keydown`-Listener (Capture), prüft gemeinsame Guards
 * (Eingaben, Dialoge, Menüs) und sortiert nach Priorität.
 *
 * Bindung:
 *   registerKeybind({
 *     id, keys, label, group, scope, priority,
 *     mod, shift, alt, ignoreRepeat,
 *     allowInInput, allowInDialog, allowInMenu,
 *     enabled, handler
 *   })
 * `handler(event)` darf `false` zurückgeben, um das Event doch nicht zu
 * behandeln (z. B. Kopieren bei aktiver Textauswahl).
 * -------------------------------------------------------------------------
 */

import {ref} from 'vue'

const entries = []
let orderCounter = 0
let listenerAttached = false

// Reaktiver Zähler, damit Tooltip-Hinweise (`<KeyHint>`) auf
// Registrierung/Unmount reagieren.
export const keybindRegistryVersion = ref(0)

function normalizeKeyName(value) {
  const key = String(value ?? '').trim()

  if (!key) {
    return ''
  }

  if (key === ' ') {
    return 'Space'
  }

  const lower = key.toLowerCase()
  const named = {
    space: 'Space',
    spacebar: 'Space',
    esc: 'Escape',
    escape: 'Escape',
    enter: 'Enter',
    tab: 'Tab',
    backspace: 'Backspace',
    delete: 'Delete',
    arrowup: 'ArrowUp',
    arrowdown: 'ArrowDown',
    arrowleft: 'ArrowLeft',
    arrowright: 'ArrowRight'
  }

  if (named[lower]) {
    return named[lower]
  }

  return key.length === 1 ? lower : key
}

function eventKeyName(event) {
  if (event.key === ' ') {
    return 'Space'
  }

  if (event.code === 'Space' && !event.key) {
    return 'Space'
  }

  return normalizeKeyName(event.key)
}

const KEY_LABELS = {
  Space: 'Leertaste',
  Escape: 'Esc',
  Enter: 'Enter',
  Tab: 'Tab',
  Backspace: '⌫',
  Delete: 'Entf',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→'
}

function formatKeyLabel(key) {
  const normalized = normalizeKeyName(key)

  if (KEY_LABELS[normalized]) {
    return KEY_LABELS[normalized]
  }

  return normalized.length === 1
    ? normalized.toUpperCase()
    : normalized
}

function formatBindingKeys(entry) {
  const modifiers = []

  if (entry.mod) {
    modifiers.push('Strg')
  }

  if (entry.shift === true) {
    modifiers.push('Umschalt')
  }

  if (entry.alt) {
    modifiers.push('Alt')
  }

  return entry.keys.map(key => {
    const parts = [...modifiers, formatKeyLabel(key)]
    return parts.join('+')
  })
}

function isTextEntryTarget(target) {
  const tag = target?.tagName

  return tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    Boolean(target?.isContentEditable)
}

function hasVisibleElement(selector) {
  if (typeof document === 'undefined') {
    return false
  }

  return [...document.querySelectorAll(selector)]
    .some(element => element.getClientRects().length > 0)
}

function isEntryEnabled(entry, event) {
  if (entry.enabled === undefined) {
    return true
  }

  if (typeof entry.enabled === 'function') {
    try {
      return Boolean(entry.enabled(event))
    } catch {
      return false
    }
  }

  return Boolean(entry.enabled)
}

function eventMatchesEntry(event, entry, keyName) {
  if (!entry.keys.includes(keyName)) {
    return false
  }

  const modPressed = event.ctrlKey || event.metaKey

  if (entry.mod === true) {
    if (!modPressed || event.altKey) {
      return false
    }
  } else if (modPressed) {
    return false
  }

  if (entry.alt === true) {
    if (!event.altKey) {
      return false
    }
  } else if (event.altKey) {
    return false
  }

  if (typeof entry.shift === 'boolean' && event.shiftKey !== entry.shift) {
    return false
  }

  if (entry.ignoreRepeat && event.repeat) {
    return false
  }

  return true
}

function guardAllows(event, entry) {
  if (!entry.allowInInput && isTextEntryTarget(event.target)) {
    return false
  }

  if (!entry.allowInDialog && hasVisibleElement('.q-dialog')) {
    return false
  }

  if (!entry.allowInMenu && hasVisibleElement('.q-menu')) {
    return false
  }

  return true
}

function sortedEntries() {
  return entries.slice().sort((a, b) => {
    if (b.priority !== a.priority) {
      return b.priority - a.priority
    }

    return b.order - a.order
  })
}

function handleKeydown(event) {
  if (event.isComposing || event.keyCode === 229) {
    return
  }

  const keyName = eventKeyName(event)

  for (const entry of sortedEntries()) {
    if (!eventMatchesEntry(event, entry, keyName)) {
      continue
    }

    if (!isEntryEnabled(entry, event)) {
      continue
    }

    if (!guardAllows(event, entry)) {
      continue
    }

    let result

    try {
      result = entry.handler(event)
    } catch (error) {
      console.error(`[keybinds] Fehler in „${entry.id}“:`, error)
      result = false
    }

    if (result === false) {
      continue
    }

    event.preventDefault()
    event.stopPropagation()

    return
  }
}

function attachListener() {
  if (listenerAttached || typeof window === 'undefined') {
    return
  }

  window.addEventListener('keydown', handleKeydown, true)
  listenerAttached = true
}

function detachListener() {
  if (!listenerAttached || typeof window === 'undefined') {
    return
  }

  window.removeEventListener('keydown', handleKeydown, true)
  listenerAttached = false
}

export function registerKeybind(definition) {
  if (!definition?.id || !definition?.handler) {
    return () => {}
  }

  const keys = (Array.isArray(definition.keys) ? definition.keys : [definition.keys])
    .map(normalizeKeyName)
    .filter(Boolean)

  if (!keys.length) {
    return () => {}
  }

  const existingIndex = entries.findIndex(entry => entry.id === definition.id)

  if (existingIndex >= 0) {
    entries.splice(existingIndex, 1)
  }

  const entry = {
    ...definition,
    keys,
    label: definition.label || definition.id,
    group: definition.group || 'Allgemein',
    scope: definition.scope || 'global',
    priority: Number(definition.priority) || 0,
    order: ++orderCounter
  }

  entries.push(entry)
  keybindRegistryVersion.value++
  attachListener()

  const dispose = () => unregisterKeybind(entry.id)

  return dispose
}

export function unregisterKeybind(id) {
  const index = entries.findIndex(entry => entry.id === id)

  if (index >= 0) {
    entries.splice(index, 1)
    keybindRegistryVersion.value++
  }

  if (entries.length === 0) {
    detachListener()
  }
}

/**
 * Kurztext der Tastenkombination für Tooltip-Hinweise, z. B. „E“ oder
 * „Strg+Z“; leer, wenn die Bindung nicht registriert ist.
 */
export function getKeybindHint(id) {
  const entry = entries.find(item => item.id === id)

  if (!entry) {
    return ''
  }

  return formatBindingKeys(entry).join(' / ')
}

/**
 * Aktive Bindings für die F1-Übersicht (nur aktuell aktivierte Einträge).
 */
export function listActiveKeybinds() {
  return sortedEntries()
    .filter(entry => isEntryEnabled(entry))
    .map(entry => ({
      id: entry.id,
      label: entry.label,
      group: entry.group,
      scope: entry.scope,
      priority: entry.priority,
      keyLabels: formatBindingKeys(entry)
    }))
}
