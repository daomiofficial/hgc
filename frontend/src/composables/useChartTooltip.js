import { ref } from 'vue'

/**
 * Hover-Tooltip für SVG-Charts.
 *
 * Die Position wird relativ zum Chart-Container berechnet, damit der
 * Tooltip unabhängig von der SVG-Skalierung am Mauszeiger bleibt.
 *
 * @param {import('vue').Ref<HTMLElement|null>} containerRef
 * @param {{ margin?: number }} options
 */
export function useChartTooltip(containerRef, options = {}) {
  const tooltip = ref(null)
  const margin = options.margin ?? 80

  function showTooltip(event, title, items) {
    tooltip.value = { title, items, x: 0, y: 0 }
    moveTooltip(event)
  }

  function moveTooltip(event) {
    if (!tooltip.value || !containerRef.value) {
      return
    }

    const rect = containerRef.value.getBoundingClientRect()

    tooltip.value.x = Math.min(
      Math.max(event.clientX - rect.left, margin),
      Math.max(margin, rect.width - margin)
    )

    tooltip.value.y = event.clientY - rect.top
  }

  function hideTooltip() {
    tooltip.value = null
  }

  return {
    tooltip,
    showTooltip,
    moveTooltip,
    hideTooltip
  }
}
