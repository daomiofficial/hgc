/**
 * -------------------------------------------------------------------------
 * Questlines Store
 *
 * Beschreibung:
 * Verwaltet die Session-Questlines des Nutzers (Demo).
 *
 * Ein Questline-Objekt:
 * {
 *   id, title, trigger, active, lastRunAt,
 *   narratorMode: 'default' | 'narrator',
 *   narratorImageUrl,
 *   narratorName,
 *   nextSound, backgroundMusic,
 *   blocks: [{id, type: 'text', text, imageUrl, createdAt, updatedAt}],
 *   createdAt, updatedAt
 * }
 *
 * `text` ist Rich-Text-HTML (q-editor / RichTextView). Altbestand aus
 * reinem Text wird beim Rendern über utils/richText.js normalisiert –
 * es findet kein Storage-Key-Wechsel statt.
 *
 * Jeder Eintrag und jeder Block trägt `updatedAt`, damit der Dreier-Merge
 * (V0.5) Feldkonflikte pro Eintrag entscheiden kann. Löschen gewinnt wie
 * bei den anderen Listen-Stores.
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {ref} from 'vue'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {
  DEFAULT_QUESTLINE_TRIGGER,
  QUESTLINE_TRIGGERS
} from '@/data/questlines/questlineTriggers'
import {
  normalizeNarratorImageUrl,
  normalizeQuestlineNarratorMode
} from '@/data/questlines/questlineNarratorModes'
import {
  QUESTLINE_BACKGROUND_MUSIC_OPTIONS,
  normalizeQuestlineSoundUrl
} from '@/data/questlines/questlineSounds'
import {
  QUESTLINE_SEED_CONTENT_VERSION,
  QUESTLINE_SEEDS,
  QUESTLINE_SEED_VERSION,
  WORKOUT_QUESTLINE_PLACEHOLDER_BLOCK_ID,
  WORKOUT_QUESTLINE_SEED_ID
} from '@/data/questlines/seedQuestlines'
import {
  DEFAULT_QUESTLINE_RESPONSE_TRIGGER,
  LEGACY_RESPONSE_TRIGGER_TARGETS,
  normalizeQuestlineResponseTrigger
} from '@/data/questlines/questlineResponseTriggers'

// Interne Datenform des Stores (nicht der Envelope-SchemaVersion).
const STORE_SCHEMA = 1

function normalizeTimestamp(value, fallback) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  const parsed = Date.parse(value)

  return Number.isFinite(parsed) ? parsed : fallback
}

function normalizeTrigger(value) {
  return QUESTLINE_TRIGGERS.some(trigger => trigger.value === value)
    ? value
    : DEFAULT_QUESTLINE_TRIGGER
}

function normalizeResponse(response) {
  const rawTrigger = response?.trigger
  const rawTargetValue = String(response?.target ?? '').trim()

  // Ganz alte Daten: `open-skilltree` war früher ein fester Verweis auf die
  // Skilltree-Übersicht (ohne Ziel). Seit 21.11.2026 ist der Wert ein echter
  // Trigger mit Tree-ID als Ziel; Daten ohne Ziel bleiben die Übersicht.
  const isLegacySkillTree =
    rawTrigger === 'open-skilltree' && rawTargetValue === ''

  const trigger = isLegacySkillTree
    ? 'open-route'
    : normalizeQuestlineResponseTrigger(rawTrigger)
  const legacyTarget = LEGACY_RESPONSE_TRIGGER_TARGETS[rawTrigger] ?? ''
  const rawTarget = isLegacySkillTree
    ? '/skill-tree'
    : String(response?.target ?? legacyTarget).trim()

  let target = ''

  if (trigger === 'open-route' && rawTarget.startsWith('/')) {
    target = rawTarget
  } else if (trigger === 'open-url' && /^https?:\/\//i.test(rawTarget)) {
    target = rawTarget
  } else if (trigger === 'open-skilltree') {
    target = rawTarget
  }

  return {
    id: response?.id || crypto.randomUUID(),
    title: String(response?.title || '').trim(),
    trigger,
    target,
    // Nur für `open-route`: Narrator nach dem Öffnen schließen (Default).
    closeNarrator: response?.closeNarrator !== false
  }
}

function normalizeBlock(block) {
  const now = Date.now()

  return {
    id: block.id || crypto.randomUUID(),
    // Vorerst gibt es nur Text-Blöcke – weitere Typen können folgen.
    type: 'text',
    text: String(block.text || ''),
    // Optionales Bild nur für diesen Schritt; leer = Questline-Bild.
    imageUrl: normalizeNarratorImageUrl(block.imageUrl),
    // Antwortmöglichkeiten unter dem Text (Titel + Trigger).
    responses: Array.isArray(block.responses)
      ? block.responses.map(normalizeResponse)
      : [],
    createdAt: normalizeTimestamp(block.createdAt, now),
    updatedAt: normalizeTimestamp(block.updatedAt, now)
  }
}

function normalizeQuestline(questline) {
  const now = Date.now()

  // Altbestand: Früher gab es nur `introSound` (+ Loop). Der Song (Moments)
  // wird zur Background Music, der kurze Button-Sound zum Next Dialog Sound.
  const legacyIntroSound = normalizeQuestlineSoundUrl(questline.introSound)
  const legacyBackgroundMusic = QUESTLINE_BACKGROUND_MUSIC_OPTIONS.some(
    option => option.value !== '' && option.value === legacyIntroSound
  )
    ? legacyIntroSound
    : ''

  return {
    id: questline.id || crypto.randomUUID(),
    title: String(questline.title || '').trim(),
    trigger: normalizeTrigger(questline.trigger),
    // Aktiv = die Trigger-Logik darf diese Questline starten.
    active: questline.active === true,
    // Laufzeit-Metadatum: wann die Questline zuletzt gestartet wurde.
    // Wird bewusst NICHT in `updatedAt` gespiegelt (kein Edit-Konflikt).
    lastRunAt: Number.isFinite(questline.lastRunAt)
      ? questline.lastRunAt
      : null,
    // Standard = reine Textblase; `narrator` blendet zusätzlich ein
    // Charakterbild rechts ein (URL wird nur dann verwendet).
    narratorMode: normalizeQuestlineNarratorMode(questline.narratorMode),
    narratorImageUrl: normalizeNarratorImageUrl(questline.narratorImageUrl),
    // Optionaler Anzeigename des Sprechers; leer = kein Name in der Blase.
    narratorName: String(questline.narratorName || '').trim(),
    // Kurzer Sound beim Wechsel zum nächsten Text (leer = aus).
    nextSound: questline.nextSound !== undefined
      ? normalizeQuestlineSoundUrl(questline.nextSound)
      : (legacyIntroSound && !legacyBackgroundMusic ? legacyIntroSound : ''),
    // Song, der während der Questline im Hintergrund looped (leer = aus).
    backgroundMusic: questline.backgroundMusic !== undefined
      ? normalizeQuestlineSoundUrl(questline.backgroundMusic)
      : legacyBackgroundMusic,
    blocks: Array.isArray(questline.blocks)
      ? questline.blocks.map(normalizeBlock)
      : [],
    createdAt: normalizeTimestamp(questline.createdAt, now),
    updatedAt: normalizeTimestamp(questline.updatedAt, now)
  }
}

/**
 * Erzeugt einen neuen, leeren Text-Block. Exportiert, damit die UI neue
 * Blöcke mit derselben Form anlegen kann wie der Store.
 */
export function createTextBlock(text = '') {
  const now = Date.now()

  return {
    id: crypto.randomUUID(),
    type: 'text',
    text: String(text || ''),
    imageUrl: '',
    responses: [],
    createdAt: now,
    updatedAt: now
  }
}

/**
 * Erzeugt eine neue Antwortmöglichkeit mit Default-Trigger.
 */
export function createResponse() {
  return {
    id: crypto.randomUUID(),
    title: '',
    trigger: DEFAULT_QUESTLINE_RESPONSE_TRIGGER,
    target: '',
    closeNarrator: true
  }
}

/**
 * Content-Version 2: Der Workout-Seed bestand bisher nur aus einem
 * Platzhalter-Block. Er wird einmalig durch die echten Einstiegs-Blöcke
 * ersetzt – aber nur, solange der Nutzer ihn nicht angefasst hat.
 */
function upgradeWorkoutSeedContent(questlines) {
  const workout = questlines.find(
    questline => questline.id === WORKOUT_QUESTLINE_SEED_ID
  )
  const seed = QUESTLINE_SEEDS.find(
    questlineSeed => questlineSeed.id === WORKOUT_QUESTLINE_SEED_ID
  )

  if (!workout || !seed) {
    return false
  }

  const index = workout.blocks.findIndex(
    block =>
      block.id === WORKOUT_QUESTLINE_PLACEHOLDER_BLOCK_ID &&
      block.responses.length === 0 &&
      block.text.includes('Platzhalter')
  )

  if (index === -1) {
    return false
  }

  workout.blocks.splice(
    index,
    1,
    ...seed.blocks.map(normalizeBlock)
  )

  return true
}

export const useStoreQuestlines = defineStore(
  'storeQuestlines',
  () => {

    // region STATE

    const questlines = ref([])

    // endregion STATE


    // region FUNCTIONS

    async function loadStore() {
      const stored = await storageService.load(STORAGE_KEYS.questlines)

      const storedQuestlines = Array.isArray(stored?.questlines)
        ? stored.questlines.map(normalizeQuestline)
        : []

      const storedSeedVersion = Number(stored?.seedVersion) || 0
      let changed = !stored

      if (storedSeedVersion < QUESTLINE_SEED_VERSION) {
        for (const seed of QUESTLINE_SEEDS) {
          const addedIn = Number(seed.seedAddedIn) || 1

          if (
            addedIn > storedSeedVersion &&
            !storedQuestlines.some(questline => questline.id === seed.id)
          ) {
            storedQuestlines.push(normalizeQuestline(seed))
          }
        }

        // Auch wenn kein neuer Seed nötig war: Version einmalig setzen,
        // damit ein später gelöschter Seed nicht erneut auftaucht.
        changed = true
      }

      const storedContentVersion = Number(stored?.seedContentVersion) || 0

      if (storedContentVersion < QUESTLINE_SEED_CONTENT_VERSION) {
        // Bestehende, noch leere Seed-Questlines bekommen einmalig ihren
        // Platzhalter-Inhalt. Nutzer-Inhalte werden nie überschrieben.
        for (const seed of QUESTLINE_SEEDS) {
          const existing = storedQuestlines.find(
            questline => questline.id === seed.id
          )

          if (
            existing &&
            existing.blocks.length === 0 &&
            Array.isArray(seed.blocks) &&
            seed.blocks.length > 0
          ) {
            existing.blocks = seed.blocks.map(normalizeBlock)
          }
        }

        // v2: unveränderten Workout-Platzhalter durch den echten Einstieg
        // ersetzen (nur wenn weder Text noch Antworten angepasst wurden).
        upgradeWorkoutSeedContent(storedQuestlines)

        changed = true
      }

      questlines.value = storedQuestlines

      if (changed) {
        await saveStore()
      }
    }

    async function saveStore() {
      await storageService.save(STORAGE_KEYS.questlines, {
        schema: STORE_SCHEMA,
        seedVersion: QUESTLINE_SEED_VERSION,
        seedContentVersion: QUESTLINE_SEED_CONTENT_VERSION,
        questlines: questlines.value
      })
    }

    function resetStore() {
      questlines.value = []

      saveStore()
    }

    // endregion FUNCTIONS


    // region QUESTLINES

    function getQuestline(id) {
      return questlines.value.find(questline => questline.id === id) ?? null
    }

    function addQuestline(questline) {
      const newQuestline = normalizeQuestline({
        ...questline,
        id: crypto.randomUUID()
      })

      questlines.value.push(newQuestline)

      saveStore()

      return newQuestline
    }

    /**
     * Übernimmt Titel, Trigger und Blöcke. `createdAt` bleibt erhalten,
     * `updatedAt` wird neu gesetzt. Blocks behalten ihren eigenen Stempel;
     * die UI aktualisiert ihn beim Bearbeiten des Textes.
     */
    function updateQuestline(updatedQuestline) {
      const index = questlines.value.findIndex(
        questline => questline.id === updatedQuestline.id
      )

      if (index === -1) {
        return
      }

      questlines.value[index] = normalizeQuestline({
        ...questlines.value[index],
        ...updatedQuestline,
        updatedAt: Date.now()
      })

      saveStore()
    }

    function deleteQuestline(id) {
      questlines.value = questlines.value.filter(
        questline => questline.id !== id
      )

      saveStore()
    }

    /**
     * Übernimmt die per Drag-and-drop gewählte Reihenfolge. Die Reihenfolge
     * ist reiner UI-Zustand (kein Feld) und wird als Array-Ordnung
     * gespeichert; `updatedAt` bleibt unangetastet, damit ein reines
     * Umsortieren keinen Edit-Konflikt im Dreier-Merge erzeugt.
     */
    function reorderQuestlines(orderedIds) {
      const byId = new Map(
        questlines.value.map(questline => [questline.id, questline])
      )
      const reordered = orderedIds
        .map(id => byId.get(id))
        .filter(Boolean)

      // Sicherheitsnetz: nur übernehmen, wenn keine Questline verloren geht.
      if (reordered.length !== questlines.value.length) {
        return
      }

      questlines.value = reordered

      saveStore()
    }

    /**
     * Schaltet die Trigger-Bereitschaft einer Questline um. `updatedAt`
     * wandert mit, damit der Dreier-Merge die Änderung korrekt einordnet.
     */
    function setQuestlineActive(id, active) {
      const questline = getQuestline(id)

      if (!questline || questline.active === Boolean(active)) {
        return
      }

      questline.active = Boolean(active)
      questline.updatedAt = Date.now()

      saveStore()
    }

    /**
     * Merkt den letzten Start (Anzeige/Statistik, Gating für
     * `session-start`). Bewusst ohne `updatedAt`-Bump: reine Laufzeit-Info,
     * kein inhaltlicher Edit.
     */
    function markQuestlineRun(id) {
      const questline = getQuestline(id)

      if (!questline) {
        return
      }

      questline.lastRunAt = Date.now()

      saveStore()
    }

    // endregion QUESTLINES


    // region INITIALIZATION

    loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      questlines,

      loadStore,
      saveStore,
      resetStore,

      getQuestline,
      addQuestline,
      updateQuestline,
      deleteQuestline,
      reorderQuestlines,
      setQuestlineActive,
      markQuestlineRun
    }

    // endregion PUBLIC API
  }
)
