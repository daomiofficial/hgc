/**
 * Hover-/Auswahl-Wahrheit für die Einklapp-Chevrons an einem Node.
 *
 * Wie im Skill-Node: Nur echte Maus zählt als Hover (Touch/Stift nicht),
 * zusätzlich bleibt der Block sichtbar, solange der Node im Detail-Panel
 * geöffnet ist. So „klebt“ auf Android nichts.
 *
 * @param {import('vue').Ref<boolean>|import('vue').ComputedRef<boolean>} detailSelected
 * @returns {{
 *   reveal: import('vue').ComputedRef<boolean>,
 *   branchPointerHandlers: Object
 * }}
 */
import {computed, ref} from 'vue'

export function useNodeBranchReveal(detailSelected) {
  const pointerHover = ref(false)

  const reveal = computed(() => {
    const selected = typeof detailSelected === 'object' &&
      detailSelected !== null &&
      'value' in detailSelected
      ? detailSelected.value
      : detailSelected

    return pointerHover.value || Boolean(selected)
  })

  function onPointerenter(event) {
    pointerHover.value = event?.pointerType === 'mouse'
  }

  function onPointerleave() {
    pointerHover.value = false
  }

  function onPointerdown(event) {
    if (event?.pointerType !== 'mouse') {
      pointerHover.value = false
    }
  }

  return {
    reveal,
    onPointerenter,
    onPointerleave,
    onPointerdown,
    branchPointerHandlers: {
      onPointerenter,
      onPointerleave,
      onPointerdown
    }
  }
}
