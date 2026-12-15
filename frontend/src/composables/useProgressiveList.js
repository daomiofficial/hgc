/**
 * Progressives Listen-Rendering für große Bibliotheken.
 *
 * Es werden nur die ersten `chunkSize` Einträge gemountet. Sobald der
 * Sentinel am Listenende in die Nähe des Viewports scrollt, wird der nächste
 * Block angehängt. Dadurch entstehen nur für sichtbare/nahe Zeilen DOM-Knoten,
 * Bilder und Cover-Anfragen.
 */
import {computed, nextTick, onBeforeUnmount, ref, watch} from 'vue'

export function useProgressiveList(source, {
  chunkSize = 40,
  root = null,
  rootMargin = '500px 0px'
} = {}) {
  const visibleCount = ref(Math.max(1, chunkSize))
  const sentinelRef = ref(null)

  const items = computed(() => {
    const value = source?.value
    return Array.isArray(value) ? value : []
  })

  const visibleItems = computed(() =>
    items.value.slice(0, visibleCount.value)
  )

  const hasMore = computed(() =>
    visibleCount.value < items.value.length
  )

  let observer = null

  function disconnect() {
    observer?.disconnect()
    observer = null
  }

  async function observeSentinel() {
    disconnect()

    if (typeof IntersectionObserver === 'undefined' || !hasMore.value) {
      return
    }

    await nextTick()

    const element = sentinelRef.value

    if (!element || !hasMore.value) {
      return
    }

    observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) {
        return
      }

      loadMore()
    }, {
      root: root?.value ?? null,
      rootMargin,
      threshold: 0
    })

    observer.observe(element)
  }

  function loadMore() {
    if (!hasMore.value) {
      return
    }

    visibleCount.value = Math.min(
      items.value.length,
      visibleCount.value + chunkSize
    )
  }

  function ensureIndex(index) {
    const target = Number(index)

    if (!Number.isFinite(target) || target < visibleCount.value) {
      return
    }

    visibleCount.value = Math.min(
      items.value.length,
      Math.max(visibleCount.value + chunkSize, target + 1)
    )
  }

  function ensureItem(predicate) {
    const index = items.value.findIndex(predicate)

    if (index >= 0) {
      ensureIndex(index)
    }

    return index
  }

  watch(
    source,
    (next, previous) => {
      if (next !== previous) {
        visibleCount.value = Math.max(1, chunkSize)
      }
    },
    {flush: 'sync'}
  )

  watch(
    [visibleCount, hasMore, sentinelRef],
    () => {
      observeSentinel()
    },
    {flush: 'post'}
  )

  if (typeof window !== 'undefined') {
    watch(
      () => root?.value,
      () => {
        observeSentinel()
      }
    )
  }

  onBeforeUnmount(disconnect)

  return {
    visibleItems,
    visibleCount,
    hasMore,
    sentinelRef,
    loadMore,
    ensureIndex,
    ensureItem
  }
}
