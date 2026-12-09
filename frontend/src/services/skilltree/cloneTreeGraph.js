/**
 * Hilfsfunktionen für Tree-Kopien (Community-Download, Vorlagen).
 * Nodes/Edges werden tief geklont und alle IDs auf den neuen Tree gemappt.
 */

export function cloneJson(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value))
}

export function remapIds(ids, idMap) {
  return [...new Set(
    (ids ?? []).map(id => idMap.get(id)).filter(Boolean)
  )]
}

/**
 * @param {{nodes?: Array, edges?: Array}} graph
 * @param {string} newTreeId
 * @returns {{nodes: Array, edges: Array, idMap: Map<string, string>}}
 */
export function remapGraphIds(graph, newTreeId) {
  const idMap = new Map()

  const nodes = (graph?.nodes ?? []).map((node, index) => {
    const oldId = String(node?.id ?? `node-${index}`)
    const id = `${newTreeId}-n${index + 1}`

    idMap.set(oldId, id)

    return {
      ...cloneJson(node),
      id,
      data: {
        ...cloneJson(node?.data ?? {}),
        id
      }
    }
  })

  const edges = (graph?.edges ?? [])
    .map((edge, index) => {
      const source = idMap.get(edge?.source)
      const target = idMap.get(edge?.target)

      if (!source || !target) {
        return null
      }

      return {
        ...cloneJson(edge),
        id: `${newTreeId}-e${index + 1}`,
        source,
        target
      }
    })
    .filter(Boolean)

  return {nodes, edges, idMap}
}
