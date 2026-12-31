/**
 * Web Worker für die BLS-Namenssuche.
 *
 * Hält den schlanken Suchindex + den einmalig aufgebauten Such-Corpus
 * außerhalb des Main-Threads. Die Kommunikation läuft über Request-IDs;
 * veraltete Antworten verwirft der Aufrufer (nutritionSearchClient).
 */

import {
  searchFoods,
  warmSearchCorpus
} from './nutritionSearch.js'

let foods = null
let ready = false

self.onmessage = ({data}) => {
  if (!data || typeof data !== 'object') {
    return
  }

  const {requestId, type} = data

  try {
    if (type === 'init') {
      foods = Array.isArray(data.foods) ? data.foods : []
      // Prewarm: Corpus einmalig hier im Worker bauen (~450 ms), damit die
      // erste echte Suche nicht mehr auf den Corpus-Aufbau warten muss.
      if (data.warm === true) {
        warmSearchCorpus(foods)
      }
      ready = true
      self.postMessage({
        type: 'ready',
        requestId,
        ok: true,
        count: foods.length
      })
      return
    }

    if (type === 'search') {
      if (!ready || !Array.isArray(foods)) {
        throw new Error('Nutrition search index is not initialized')
      }

      const results = searchFoods(foods, data.query, data.options ?? {})
      self.postMessage({type: 'result', requestId, results})
      return
    }
  } catch (error) {
    self.postMessage({
      type: type === 'init' ? 'ready' : 'error',
      requestId,
      ok: false,
      error: error?.message ?? String(error)
    })
  }
}
