/**
 * -------------------------------------------------------------------------
 * Merge Service (V0.5)
 *
 * Beschreibung:
 * Dreier-Vergleich (Three-Way-Merge) für den Sync: Basis (Stand beim
 * letzten Sync), lokaler Stand und Serverstand werden Stück für Stück
 * zusammengeführt, statt bei jeder Doppel-Änderung zu verweigern.
 *
 * Regeln (alle 21.10.2026 mit dem Nutzer abgestimmt):
 * - Nur eine Seite geändert → diese Seite gewinnt.
 * - Beide Seiten gleich geblieben → egal, bleibt.
 * - Zählerfelder (count) → Delta-Arithmetik: gemergt = lokal + server
 *   − Basis. Beide Seiten zählen, kein Klick geht verloren (Runter-
 *   Zähler sind negative Deltas). Ergebnis ≤ 0 → Eintrag wird entfernt
 *   (deckt sich mit decreaseCount, das an der 0 löscht).
 * - Löschen gewinnt: Eintrag in der Basis, auf einer Seite weg → bleibt
 *   weg, auch wenn die andere Seite ihn geändert hat. Bewusst ohne
 *   Tombstones – die Basis zeigt die Löschung.
 * - Andere Feldkonflikte → neuerer `updatedAt`-Stempel (V0.3) gewinnt;
 *   ohne Stempel entscheiden die Speicher-Zeitpunkte beider Seiten
 *   (rootStamps, V0.5.1) – ganz ohne Stempel gewinnt lokal.
 * - Arrays ohne `id` (Container wie das `data: [ {...} ]` eines
 *   RLG-Moduls) werden POSITIONSWEISE gemergt (V0.5++, gefixt
 *   22.10.2026). Vorher wurden solche Einträge stumpf lokal
 *   übernommen – dadurch gingen alle Server-Änderungen INNERHALB
 *   eines Moduls (Quests, Dailies, Notizen, Titel) beim Merge
 *   verloren (Befund aus dem Zwei-Geräte-Test: Statistics syncte,
 *   RLG nicht).
 * - Ausnahme: fachliche Mengen-/Reihenfolgefelder (`hiddenSkillTrees`,
 *   `skillTreeOrder`) sind Strings ohne `id`. Sie werden als Set bzw.
 *   sortierte ID-Liste gemergt – sonst würden gleichzeitige
 *   Verstecken-/Einblenden-Änderungen Einträge verlieren oder
 *   wiederbeleben.
 * - Reihenfolge: lokale Ordnung als Gerüst, Server-Neuheiten werden
 *   angehängt (Drag-Reorder ist bewusst ungestempelt – Kosmetik).
 *
 * Der Merge läuft nur, wenn evaluateSync "merge" meldet (beide Seiten
 * geändert UND Basis vorhanden) – die schnellen Pfade erledigen den
 * Rest von selbst. Lokal == Server (Inhalt) wird in mergeAndPush
 * als "adopt" behandelt, ohne hochzuladen.
 *
 * Ergebnis: {data, report}. Der Report füllt den Merge-Bericht in der
 * UI – bewusst Zählwerte statt Eintragsprotokoll (pro-Eintrags-Log
 * wäre bei hunderten Änderungen unlesbar, Thema evtl. V0.6).
 *
 * Wird verwendet von:
 * - syncService.mergeAndPush() und evaluateSync()
 * -------------------------------------------------------------------------
 */

// Zähler-Felder, die arithmetisch zusammengeführt werden. Pilot-
// Wissen der Statistik (trackVideo / increaseCount / decreaseCount);
// V0.6 generalisiert, wenn weitere Stores dazukommen.
const COUNTER_FIELDS = new Set(['count'])

// Felder, die fachlich Mengen bzw. sortierte ID-Listen sind. Sie
// enthalten Strings ohne `id` und dürfen deshalb NICHT positionsweise
// gemergt werden (sonst gehen bei gleichzeitigen Änderungen Einträge
// verloren oder werden wiederbelebt).
const SET_FIELDS = new Set(['hiddenSkillTrees'])
const ORDER_FIELDS = new Set(['skillTreeOrder'])

// Leere Arrays in diesen Feldern sind gültige Daten und dürfen nicht
// als "leerer Tag" entfernt werden (sonst fehlen z.B. `nodes`/`edges`
// eines bewusst leeren Trees).
const KEEP_EMPTY_ARRAY_FIELDS = new Set([
  'nodes',
  'edges',
  'hiddenSkillTrees',
  'skillTreeOrder',
  'questlines',
  'blocks',
  'actions',
  'texts',
  'links'
])


// region HELPERS

function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value))
}

function isNumber(value) {
  return typeof value === 'number' && Number.isFinite(value)
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/**
 * Zählt ENTRIES in einem Wert – nur Arrays (Tagsammlungen) zählen,
 * Feldwerte in Einträgen nicht. So bleibt der Report in „N Einträgen"
 * und wird nicht durch Feld-Hinzufügungen verwässert.
 */
function countEntries(value) {
  return Array.isArray(value) ? value.length : 0
}

function indexById(entries) {
  const map = {}

  for (const entry of entries ?? []) {
    if (entry && entry.id !== undefined && entry.id !== null) {
      map[entry.id] = entry
    }
  }

  return map
}

function entryStamps(local, server) {
  return {
    local: Number(local?.updatedAt) || 0,
    server: Number(server?.updatedAt) || 0
  }
}

function createReport() {
  return {
    fromServer: 0,  // Einträge, die vom Server übernommen wurden
    localNew: 0,    // Einträge, die es nur lokal gibt (neu/geändert)
    combined: 0,    // Einträge, die beide Seiten geändert haben
    counters: 0,    // davon arithmetisch zusammengezählte Zähler
    deleted: 0,     // Einträge, die durch Löschung (einer Seite) weg sind
    lwwFields: 0    // Felder, die nach neuem Stempel entschieden wurden
  }
}

/**
 * Strukturierte Inhaltsprüfung – rekursiv und reihenfolgeunabhängig
 * (JSON.stringify reicht nicht: Schlüsselreihenfolge wäre ein
 * Fehlalarm).
 */
export function deepEqual(a, b) {
  if (a === b) {
    return true
  }

  if (a === null || b === null || a === undefined || b === undefined) {
    return a === b
  }

  if (typeof a !== 'object') {
    return false
  }

  const aIsArray = Array.isArray(a)
  const bIsArray = Array.isArray(b)

  if (aIsArray !== bIsArray) {
    return false
  }

  if (aIsArray) {
    if (a.length !== b.length) {
      return false
    }

    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i])) {
        return false
      }
    }

    return true
  }

  const aKeys = Object.keys(a)
  const bKeys = Object.keys(b)

  if (aKeys.length !== bKeys.length) {
    return false
  }

  for (const key of aKeys) {
    if (!Object.prototype.hasOwnProperty.call(b, key)) {
      return false
    }

    if (!deepEqual(a[key], b[key])) {
      return false
    }
  }

  return true
}

// endregion HELPERS


// region MERGE-KERN

/**
 * Vereinigt den Eintrag mit Zähler-Logik. Liefert null, wenn der
 * Zähler-Teilsumme ≤ 0 ergibt (Eintrag stirbt wie bei decreaseCount).
 */
function finishEntry(merged, report) {
  if (
    isPlainObject(merged) &&
    isNumber(merged.count) &&
    merged.count <= 0
  ) {
    report.deleted++
    return null
  }

  return merged
}

/**
 * Merge-Ebene Eintrag (Array-Kind mit id):
 * zählt den Report und leitet die Feld-Zusammenführung ein.
 *
 * @param {Object} args
 * @param {*} args.base Basis-Eintrag
 * @param {*} args.local Lokaler Eintrag
 * @param {*} args.server Server-Eintrag
 * @param {Object} args.report Report-Objekt
 * @param {{local: number, server: number}|null} [args.fallbackStamps]
 *   Ersatz-Stempel, falls der Eintrag KEIN eigenes `updatedAt` trägt
 *   (RLG-Module/Quests haben keine) – sonst würde jeder Feld-Konflikt
 *   immer lokal entschieden.
 */
function mergeEntry({base, local, server, report, fallbackStamps = null}) {
  const own = entryStamps(local, server)

  // Nur wenn der Eintrag eigene Stempel hat, gewinnen diese; sonst
  // gelten die durchgereichten (Root-)Stempel.
  const stamps = (own.local || own.server)
    ? own
    : fallbackStamps

  // Beide Seiten identisch: bleibt, es sei denn, die Basis weicht ab –
  // dann könnten beide Seiten identisch gezählt haben (3→4 + 3→4 = 5).
  if (deepEqual(local, server)) {
    if (base === null || deepEqual(local, base)) {
      return clone(local)
    }

    report.combined++
    return finishEntry(
      mergeNode(base, local, server, report, stamps, null),
      report
    )
  }

  if (base !== null) {
    if (deepEqual(local, base)) {
      report.fromServer++
      return clone(server)
    }

    if (deepEqual(server, base)) {
      return clone(local)
    }
  }

  report.combined++
  return finishEntry(
    mergeNode(base, local, server, report, stamps, null),
    report
  )
}

/**
 * Merge einer String-Menge (z. B. `hiddenSkillTrees`).
 *
 * Regeln wie beim restlichen Merge:
 * - auf beiden Seiten vorhanden → bleibt
 * - nur auf einer Seite NEU (nicht in der Basis) → wird übernommen
 * - in der Basis vorhanden und auf einer Seite entfernt → Löschen gewinnt
 *
 * Reihenfolge: lokale Reihenfolge, danach serverseitige Neuheiten.
 */
function mergeSetArray(base, local, server, report) {
  const baseSet = new Set(Array.isArray(base) ? base : [])
  const serverSet = new Set(server)
  const result = []
  const seen = new Set()

  for (const value of local) {
    if (seen.has(value)) {
      continue
    }

    if (serverSet.has(value)) {
      result.push(value)
      seen.add(value)
      continue
    }

    if (baseSet.has(value)) {
      // Server hat den Eintrag entfernt → Löschen gewinnt.
      report.deleted++
      continue
    }

    report.localNew++
    result.push(value)
    seen.add(value)
  }

  for (const value of server) {
    if (seen.has(value)) {
      continue
    }

    if (baseSet.has(value)) {
      // Lokal entfernt → Löschen gewinnt.
      report.deleted++
      continue
    }

    report.fromServer++
    result.push(value)
    seen.add(value)
  }

  return result
}

/**
 * Merge einer sortierten ID-Liste (z. B. `skillTreeOrder`).
 *
 * Gemeinsame IDs bleiben in lokaler Reihenfolge; serverseitig neue IDs
 * werden hinten angehängt. In der Basis vorhandene IDs, die eine Seite
 * entfernt hat, fliegen raus (Löschen gewinnt).
 */
function mergeOrderedArray(base, local, server, report) {
  const baseSet = new Set(Array.isArray(base) ? base : [])
  const localSet = new Set(local)
  const serverSet = new Set(server)
  const result = []
  const seen = new Set()

  for (const value of local) {
    if (seen.has(value)) {
      continue
    }

    if (baseSet.has(value) && !serverSet.has(value)) {
      report.deleted++
      continue
    }

    if (!baseSet.has(value) && !serverSet.has(value)) {
      report.localNew++
    }

    result.push(value)
    seen.add(value)
  }

  for (const value of server) {
    if (seen.has(value)) {
      continue
    }

    if (baseSet.has(value) && !localSet.has(value)) {
      report.deleted++
      continue
    }

    report.fromServer++
    result.push(value)
    seen.add(value)
  }

  return result
}

/**
 * Merge-Ebene Array (Eintragsliste): lokale Ordnung als Gerüst,
 * Server-Neuheiten angehängt, Löschen gewinnt.
 *
 * Zwei Sorten von Einträgen:
 * - MIT `id`  → Identität über die id (Module, Quests/Dailies/Items …)
 * - OHNE `id` → Container-Array ohne eigene Identität (z.B. das
 *   `data: [ {...} ]`-Feld eines RLG-Moduls). Solche Einträge werden
 *   POSITIONSWEISE gegen Basis/Server gemergt – sonst würde der
 *   Inhalt (title/quests/note/…) bei jeder Änderung stumpf lokal
 *   übernommen und Server-Änderungen gingen verloren.
 */
function mergeArrays(base, local, server, report, stamps) {
  const baseArr = Array.isArray(base) ? base : []
  const serverArr = Array.isArray(server) ? server : []

  const baseById = indexById(baseArr)
  const serverById = indexById(serverArr)
  const result = []
  const seen = new Set()

  for (const [index, entry] of local.entries()) {
    if (!entry || entry.id === undefined || entry.id === null) {
      // Ohne id: positionsweise mergen (Container wie data[0]).
      const baseEntry = baseArr[index] ?? null
      const serverEntry = serverArr[index] ?? null

      if (serverEntry === null) {
        // Kein Gegenstück auf dem Server → lokal behalten.
        result.push(clone(entry))
        continue
      }

      const mergedEntry = mergeEntry({
        base: baseEntry,
        local: entry,
        server: serverEntry,
        report,
        fallbackStamps: stamps
      })

      if (mergedEntry !== null) {
        result.push(mergedEntry)
      }

      continue
    }

    seen.add(entry.id)

    const baseEntry = baseById[entry.id] ?? null
    const serverEntry = serverById[entry.id] ?? null

    if (serverEntry === null) {
      if (baseEntry !== null) {
        // Server hat gelöscht → Löschen gewinnt
        report.deleted++
        continue
      }

      report.localNew++
      result.push(clone(entry))
      continue
    }

    const mergedEntry = mergeEntry({
      base: baseEntry,
      local: entry,
      server: serverEntry,
      report,
      fallbackStamps: stamps
    })

    if (mergedEntry !== null) {
      result.push(mergedEntry)
    }
  }

  for (const [index, entry] of serverArr.entries()) {
    if (!entry || entry.id === undefined || entry.id === null) {
      // Ohne id: schon positionsweise oben abgedeckt (nur anhängen,
      // wenn lokal an dieser Position nichts stand).
      if (index < local.length) {
        continue
      }

      result.push(clone(entry))
      continue
    }

    if (seen.has(entry.id)) {
      continue
    }

    if (baseById[entry.id] !== undefined) {
      // Lokal gelöscht → Löschen gewinnt
      report.deleted++
      continue
    }

    report.fromServer++
    result.push(clone(entry))
  }

  return result
}

/**
 * Merge-Ebene Objekt (Root = Tage, Eintrag = Felder). Fehlende Keys
 * einer Seite zählen nur, wenn dahinter Eintrags-Arrays stecken
 * (z.B. ein ganzer Tag) – Feld-Hinzufügungen bleiben stumm.
 *
 * WICHTIG für `stamps`: die Blatt-LWW (letzter Zweig in mergeNode)
 * nutzt `stamps.local`/`stamps.server`. Hier auf ROOT-Ebene sind
 * das die Speicher-Zeitpunkte beider Seiten (rootStamps) – sie
 * gelten für die Felder, deren Eintrag keinen eigenen `updatedAt`
 * hat (flache Stores wie RLG-Einstellungen).
 */
/**
 * Merge einer Grabstein-Map (`{ [id]: { deletedAt, deviceId } }`):
 * Vereinigung der IDs; bei gleicher ID gewinnt der neuere `deletedAt`
 * (Gleichstand: gleiche Einträge bleiben, sonst lokal).
 */
function mergeTombstoneMaps(base, local, server, report) {
  const baseMap = isPlainObject(base) ? base : {}
  const result = {}
  const ids = new Set([
    ...Object.keys(local),
    ...Object.keys(server)
  ])

  for (const id of ids) {
    const localEntry = local[id]
    const serverEntry = server[id]

    if (localEntry && serverEntry) {
      const localAt = Number(localEntry.deletedAt) || 0
      const serverAt = Number(serverEntry.deletedAt) || 0

      if (deepEqual(localEntry, serverEntry)) {
        result[id] = clone(localEntry)
        continue
      }

      result[id] = clone(localAt >= serverAt ? localEntry : serverEntry)
      report.combined++
      continue
    }

    if (localEntry) {
      result[id] = clone(localEntry)

      if (!baseMap[id]) {
        report.localNew++
      }

      continue
    }

    result[id] = clone(serverEntry)

    if (!baseMap[id]) {
      report.fromServer++
    }
  }

  return result
}

function mergeObjects(base, local, server, report, stamps) {
  const result = {}

  const keys = new Set([
    ...Object.keys(local),
    ...Object.keys(server),
    ...(base !== null ? Object.keys(base) : [])
  ])

  for (const key of keys) {
    const inLocal = Object.prototype.hasOwnProperty.call(local, key)
    const inServer = Object.prototype.hasOwnProperty.call(server, key)
    const inBase = base !== null &&
      Object.prototype.hasOwnProperty.call(base, key)

    const localValue = inLocal ? local[key] : undefined
    const serverValue = inServer ? server[key] : undefined
    const baseValue = inBase ? base[key] : undefined

    if (inLocal && inServer) {
      if (
        key === 'tombstones' &&
        isPlainObject(localValue) &&
        isPlainObject(serverValue)
      ) {
        result[key] = mergeTombstoneMaps(
          inBase ? baseValue : {},
          localValue,
          serverValue,
          report
        )
        continue
      }

      const merged = mergeNode(
        inBase ? baseValue : null,
        localValue,
        serverValue,
        report,
        stamps,
        key
      )

      // Leere Tage werden im Store nicht geführt (deleteEntry);
      // `nodes`/`edges` und die Settings-Listen sind aber gültige
      // leere Arrays.
      if (
        Array.isArray(merged) &&
        merged.length === 0 &&
        !KEEP_EMPTY_ARRAY_FIELDS.has(key)
      ) {
        continue
      }

      result[key] = merged
      continue
    }

    if (inLocal) {
      if (inBase) {
        // Server hat gelöscht → Löschen gewinnt
        report.deleted += countEntries(baseValue)
        continue
      }

      report.localNew += countEntries(localValue)
      result[key] = clone(localValue)
      continue
    }

    // nur Server
    if (inBase) {
      // Lokal gelöscht → Löschen gewinnt
      report.deleted += countEntries(baseValue)
      continue
    }

    report.fromServer += countEntries(serverValue)
    result[key] = clone(serverValue)
  }

  return result
}

/**
 * Generischer Kern: schnelle Pfade, dann Typ-Dispatch, dann Blatt.
 *
 * @param {Object|Array|null} base Basisstand (null = keine Basis)
 * @param {*} local lokaler Stand
 * @param {*} server Serverstand
 * @param {Object} report Report-Objekt (wird gezählt)
 * @param {{local: number, server: number}|null} stamps V0.3-Stempel
 *   des tragenden Eintrags – entscheiden Blatt-Konflikte
 * @param {string|null} key Feldname (für Zähler-Erkennung)
 */
function mergeNode(base, local, server, report, stamps, key) {
  const b = base === undefined ? null : base

  if (deepEqual(local, server)) {
    // Inhalt beiderseits identisch – nur wenn die Basis abweicht,
    // lohnt der Durchlauf (Zähler: beide geklickt → trotzdem summieren)
    if (b === null || deepEqual(local, b)) {
      return clone(local)
    }
  } else if (b !== null) {
    if (deepEqual(local, b)) {
      report.fromServer += countEntries(server)
      return clone(server)
    }

    if (deepEqual(server, b)) {
      report.localNew += countEntries(local)
      return clone(local)
    }
  }

  if (Array.isArray(local) && Array.isArray(server)) {
    // Mengen-/Reihenfolgefelder dürfen nicht positionsweise gemergt
    // werden (Strings ohne id).
    if (SET_FIELDS.has(key)) {
      return mergeSetArray(b, local, server, report)
    }

    if (ORDER_FIELDS.has(key)) {
      return mergeOrderedArray(b, local, server, report)
    }

    return mergeArrays(b, local, server, report, stamps)
  }

  if (isPlainObject(local) && isPlainObject(server)) {
    return mergeObjects(b, local, server, report, stamps)
  }

  // Blatt
  if (
    key !== null &&
    COUNTER_FIELDS.has(key) &&
    isNumber(local) &&
    isNumber(server) &&
    b !== null &&
    isNumber(b)
  ) {
    if (local === b) {
      return server
    }

    if (server === b) {
      return local
    }

    report.counters++
    return local + server - b
  }

  if (deepEqual(local, server)) {
    return clone(local)
  }

  // Echter Feldkonflikt → neuerer Stempel gewinnt (ohne: lokal)
  report.lwwFields++
  const localWins = (stamps?.local ?? 0) >= (stamps?.server ?? 0)
  return clone(localWins ? local : server)
}

// endregion MERGE-KERN


// region ÖFFENTLICHE API

/**
 * Führt den Dreier-Merge aus.
 *
 * @param {Object|null} base Stand beim letzten Sync (lastSyncedData)
 * @param {Object|null} local lokaler Store-Stand
 * @param {Object|null} server Server-Daten (migriert)
 * @param {{local: number, server: number}|null} [rootStamps]
 *   Ersatz-Stempel für Blatt-Konflikte auf Root-Ebene – nötig für
 *   Stores ohne V0.3-Einzelstempel (z.B. RLG: es gibt keine
 *   `updatedAt` in den Einträgen). Fehlt er, gewinnt wie bisher
 *   lokal.
 * @returns {{data: Object, report: Object}}
 */
export function mergeStoreData(base, local, server, rootStamps = null) {
  const report = createReport()

  const data = mergeNode(
    base ?? null,
    local ?? {},
    server ?? {},
    report,
    rootStamps,
    null
  )

  return {data: data ?? {}, report}
}

// endregion ÖFFENTLICHE API
