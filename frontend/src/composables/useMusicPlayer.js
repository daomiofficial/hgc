import { ref, watch } from 'vue'

const isPlayerVisible = ref(false)
const audioFile = ref(null)
const audioUrl = ref('')

let currentObjectUrl = ''

function togglePlayer() {
  isPlayerVisible.value = !isPlayerVisible.value
}

function openPlayer() {
  isPlayerVisible.value = true
}

function closePlayer() {
  isPlayerVisible.value = false
}

watch(audioFile, (newFile) => {
  if (currentObjectUrl) {
    URL.revokeObjectURL(currentObjectUrl)
    currentObjectUrl = ''
  }

  if (!newFile) {
    audioUrl.value = ''
    return
  }

  currentObjectUrl = URL.createObjectURL(newFile)
  audioUrl.value = currentObjectUrl
  isPlayerVisible.value = true
})

export function useMusicPlayer() {
  return {
    isPlayerVisible,
    audioFile,
    audioUrl,
    togglePlayer,
    openPlayer,
    closePlayer
  }
}
