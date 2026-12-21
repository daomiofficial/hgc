/**
 * Kleine Helfer für das Springen zu aktiven Player-Einträgen in Bibliotheken.
 */

export function cssEscape(value) {
  const input = String(value ?? '')

  return typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
    ? CSS.escape(input)
    : input.replace(/["\\]/g, '\\$&')
}

function findScrollContainer(element) {
  let node = element?.parentElement ?? null

  while (node && node !== document.body) {
    const style = window.getComputedStyle(node)
    const overflowY = style.overflowY

    if (
      /(auto|scroll|overlay)/.test(overflowY) &&
      node.scrollHeight > node.clientHeight + 1
    ) {
      return node
    }

    node = node.parentElement
  }

  return null
}

export function scrollLibraryRowIntoView(element, {block = 'center'} = {}) {
  if (!element || typeof element.scrollIntoView !== 'function') {
    return false
  }

  const reduceMotion = typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const behavior = reduceMotion ? 'auto' : 'smooth'
  const scroller = findScrollContainer(element)

  // Nur die Liste selbst scrollen, nicht die ganze Seite/das Viewport.
  if (scroller) {
    const rowRect = element.getBoundingClientRect()
    const containerRect = scroller.getBoundingClientRect()
    const rowTop = rowRect.top - containerRect.top + scroller.scrollTop
    const rowBottom = rowTop + rowRect.height
    const viewTop = scroller.scrollTop
    const viewBottom = viewTop + scroller.clientHeight

    let targetTop

    if (block === 'center') {
      targetTop = rowTop - (scroller.clientHeight - rowRect.height) / 2
    } else if (block === 'start') {
      targetTop = rowTop
    } else if (block === 'end') {
      targetTop = rowBottom - scroller.clientHeight
    } else if (rowTop < viewTop) {
      targetTop = rowTop
    } else if (rowBottom > viewBottom) {
      targetTop = rowBottom - scroller.clientHeight
    } else {
      return true
    }

    const maxTop = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
    const nextTop = Math.max(0, Math.min(maxTop, targetTop))

    scroller.scrollTo({top: nextTop, behavior})
    return true
  }

  element.scrollIntoView({
    block,
    inline: 'nearest',
    behavior
  })

  return true
}

function isScrollableY(node) {
  if (!node || typeof window === 'undefined') {
    return false
  }

  return /(auto|scroll|overlay)/.test(window.getComputedStyle(node).overflowY)
}

/**
 * Listenanfang zeigen (Auto-Jump aus): scrollt den nächsten scrollbaren
 * Container der Liste auf 0; ohne eigenen Container (z. B. Sources im
 * Seitenfluss) wird die erste Zeile in den sichtbaren Bereich geholt.
 */
export function scrollLibraryListToTop(element) {
  const target = element?.$el ?? element

  if (!target) {
    return false
  }

  let scroller = isScrollableY(target) ? target : null
  let node = target.parentElement ?? null

  while (!scroller && node && node !== document.body) {
    if (isScrollableY(node)) {
      scroller = node
      break
    }

    node = node.parentElement
  }

  if (scroller) {
    if (typeof scroller.scrollTo === 'function') {
      scroller.scrollTo({top: 0, behavior: 'auto'})
    } else {
      scroller.scrollTop = 0
    }

    return true
  }

  const anchor = target.querySelector?.('.q-item') ?? target

  if (typeof anchor.scrollIntoView === 'function') {
    anchor.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
      behavior: 'auto'
    })
    return true
  }

  return false
}
