import {computed, ref, watch} from 'vue'
import {useMusicPlayer} from '@/composables/useMusicPlayer'
import {formatTimestamp} from '@/utils/timeUtils'

/*
 * Gemeinsame Seek-Logik für Player-Leiste und Music-Page.
 *
 * Während des Ziehens darf `timeupdate` den Slider-Daumen nicht
 * zurücksetzen – deshalb ein lokaler Wert plus Drag-Flag.
 */
export function useMusicSeek(playerApi = null) {
  const source = playerApi ?? useMusicPlayer()
  const {
    currentTime,
    duration,
    seek
  } = source

  const time = ref(0)
  let dragging = false

  watch(currentTime, value => {
    if (!dragging) {
      time.value = value
    }
  }, {immediate: true})

  function onPan(phase) {
    if (phase === 'start') {
      dragging = true
    } else if (phase === 'end') {
      dragging = false
    }
  }

  function onChange() {
    dragging = false
    seek(time.value)
  }

  const elapsed = computed(() => formatTimestamp(currentTime.value))
  const total = computed(() => formatTimestamp(duration.value))

  return {
    time,
    duration,
    onPan,
    onChange,
    elapsed,
    total
  }
}
