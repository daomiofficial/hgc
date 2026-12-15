import {reactive} from 'vue'

const previewState = reactive({
  open: false,
  alt: '',
  thumbSrc: '',
  fullSrc: '',
  loading: false,
  error: ''
})

let requestToken = 0

export function openLibraryImagePreview({
  alt = '',
  thumbSrc = '',
  fullSrc = '',
  loadFull = null
} = {}) {
  const token = ++requestToken

  previewState.open = true
  previewState.alt = alt
  previewState.thumbSrc = thumbSrc || ''
  previewState.fullSrc = fullSrc || ''
  previewState.error = ''
  previewState.loading = Boolean(loadFull) && !previewState.fullSrc

  if (!loadFull) {
    return
  }

  Promise.resolve()
    .then(() => loadFull())
    .then(src => {
      if (token !== requestToken) {
        return
      }

      previewState.loading = false

      if (src) {
        previewState.fullSrc = String(src)
      } else if (!previewState.fullSrc) {
        previewState.error = 'Bild konnte nicht geladen werden.'
      }
    })
    .catch(() => {
      if (token !== requestToken) {
        return
      }

      previewState.loading = false

      if (!previewState.fullSrc) {
        previewState.error = 'Bild konnte nicht geladen werden.'
      }
    })
}

export function closeLibraryImagePreview() {
  requestToken += 1
  previewState.open = false
  previewState.loading = false
  previewState.fullSrc = ''
  previewState.thumbSrc = ''
  previewState.error = ''
}

export function useLibraryImagePreview() {
  return {
    previewState,
    openLibraryImagePreview,
    closeLibraryImagePreview
  }
}
