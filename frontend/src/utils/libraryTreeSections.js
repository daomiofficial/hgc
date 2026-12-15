/**
 * Einheitliches Sections-Modell für die Bibliotheks-Trees.
 *
 * Jede Section ist ein Tab mit eigener Wurzel-Node-Liste:
 * - `all`   = kombinierte Ansicht (Lokal + Online als Kinder)
 * - `local` = nur lokale Quellen/Ordner
 * - `online`= nur Online-Quellen/Kategorien/Playlists
 *
 * Fehlt eine Seite (z. B. Sources hat aktuell nur Online), wird nur die
 * vorhandene Section erzeugt; der Tree blendet die Tabs dann automatisch aus.
 */

export function treeContainsNode(nodes, id) {
  if (!Array.isArray(nodes) || !id) {
    return false
  }

  for (const node of nodes) {
    if (node?.id === id) {
      return true
    }

    if (node?.children?.length && treeContainsNode(node.children, id)) {
      return true
    }
  }

  return false
}

export function createLibraryTreeSections({
  localRoot = null,
  onlineRoot = null,
  allCount = null,
  labels = {},
  hints = {}
} = {}) {
  const hasLocal = Boolean(localRoot)
  const hasOnline = Boolean(onlineRoot)
  const sections = []

  if (hasLocal && hasOnline) {
    const localNode = {...localRoot, id: localRoot.id || 'local'}
    const onlineNode = {...onlineRoot, id: onlineRoot.id || 'online'}
    const count = Number.isFinite(allCount)
      ? allCount
      : (Number(localRoot.count) || 0) + (Number(onlineRoot.count) || 0)

    sections.push({
      id: 'all',
      label: labels.all || 'Alle',
      kind: 'combined',
      hint: hints.all || '',
      nodes: [{
        id: 'all',
        label: labels.allRoot || labels.all || 'Alle',
        count,
        children: [localNode, onlineNode]
      }]
    })
  }

  if (hasLocal) {
    sections.push({
      id: 'local',
      label: labels.local || 'Lokal',
      kind: 'local',
      hint: hints.local || '',
      nodes: [{...localRoot, id: localRoot.id || 'local'}]
    })
  }

  if (hasOnline) {
    sections.push({
      id: 'online',
      label: labels.online || 'Online',
      kind: 'online',
      hint: hints.online || '',
      nodes: [{...onlineRoot, id: onlineRoot.id || 'online'}]
    })
  }

  return sections
}
