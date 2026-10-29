<template>
  <div ref="refDiv"/>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue'

// region VARIABLES

// objects
const refDiv = ref(null)
const animationTime = 30 // in seconds
const numberOfStars = 100

let starsInterval = null
let isPaused = false

// endregion

function pauseStars() {
  if (isPaused) return
  isPaused = true
  if (starsInterval) {
    clearInterval(starsInterval)
    starsInterval = null
  }
  if (refDiv.value) {
    refDiv.value.style.animationPlayState = 'paused'
  }
  const stars = refDiv.value?.querySelectorAll('.stars')
  stars?.forEach((star) => {
    star.style.animationPlayState = 'paused'
  })
  document.documentElement.classList.add('is-stars-paused')
}

function resumeStars() {
  if (!isPaused) return
  isPaused = false
  if (!starsInterval && refDiv.value) {
    starsInterval = setInterval(regenerateStars, (animationTime * 1100))
  }
  if (refDiv.value) {
    refDiv.value.style.animationPlayState = 'running'
  }
  const stars = refDiv.value?.querySelectorAll('.stars')
  stars?.forEach((star) => {
    star.style.animationPlayState = 'running'
  })
  document.documentElement.classList.remove('is-stars-paused')
}

function updateStarsVisibility() {
  const hidden = document.hidden || document.visibilityState === 'hidden'
  if (hidden) {
    pauseStars()
    return
  }

  // Wenn Tab wieder sichtbar, aber Fenster nicht fokussiert (anderes Fenster über Browser) - trotzdem nicht aktiv
  if (document.hasFocus && !document.hasFocus()) {
    pauseStars()
    return
  }

  resumeStars()
}

function handleFocus() {
  updateStarsVisibility()
}

function handleBlur() {
  pauseStars()
}

// region LIFECYCLE HOOKS
/**
     * Start stars background on component call
     */
function isClickPaused() {
  return document.documentElement.classList.contains('is-stars-click-paused')
}

function regenerateStars() {
  // Während einer Pause (Tab weg, Fenster ohne Fokus oder Klick-Toggle)
  // keine neuen Positionen erzeugen – sonst springt das Muster.
  if (isPaused || isClickPaused()) {
    return
  }

  Stars(numberOfStars)
}

onMounted(() => {
  // generate background stars (new pattern every round)

  Stars(numberOfStars)
  starsInterval = setInterval(regenerateStars, (animationTime * 1100))

  document.addEventListener('visibilitychange', updateStarsVisibility)
  window.addEventListener('focus', handleFocus)
  window.addEventListener('blur', handleBlur)
  updateStarsVisibility()
})

onUnmounted(() => {
  document.removeEventListener('visibilitychange', updateStarsVisibility)
  window.removeEventListener('focus', handleFocus)
  window.removeEventListener('blur', handleBlur)
  if (starsInterval) {
    clearInterval(starsInterval)
    starsInterval = null
  }
  document.documentElement.classList.remove('is-stars-paused')
  if (refDiv.value) {
    refDiv.value.style.animationPlayState = 'running'
  }
  const stars = refDiv.value?.querySelectorAll('.stars')
  stars?.forEach((star) => {
    star.style.animationPlayState = 'running'
  })
})

// endregion

// region FUNCTIONS

/**
     * Generates stars that blink and fall down slowly in the background (loops)
     * @param numberOfStars Number of stars to generate (usually loads too long on 150+)
     * @constructor
     */
function Stars (numberOfStars) {
  // random pos between 0-X% width and height
  const bigRange = 150
  // random size between 0-X px
  const smallRange = 5
  // random twinkle time between 0-X seconds
  const twinkleRange = 10

  function randomFrom (range) {
    return (Math.round((Math.random() * range) * 100) / 100)
  }

  let text = ''
  let i
  for (i = 0; i < numberOfStars; i++) {
    if (refDiv.value !== null) {
      let starTwinkleTimespan = 0
      while (starTwinkleTimespan < 2 || starTwinkleTimespan > 10) {
        starTwinkleTimespan = (Math.round((Math.random() * twinkleRange) * 100) / 100)
      }

      const top = randomFrom(bigRange) // random pos on 100% height
      const right = randomFrom(bigRange) // random pos on 100% width
      const width = randomFrom(smallRange) // size of stars

      text += '<style></style>'
      text += "<div class='stars' style='top:" + (top - 25) + '%; right: ' + right + '%; width:' + width + 'px; height:' + width + 'px;'
      text += 'animation: blinker ' + starTwinkleTimespan + 's linear infinite,'
      text += ' slider ' + animationTime + 's linear;'
      text += 'filter: opacity(0%);'
      text += "box-shadow: 0px 0px 1vw rgba(255, 255, 255, 1);'>"
      text += '</div>'
      refDiv.value.innerHTML = text
      refDiv.value.style.display = 'block'
    }
  }
}

// endregion
</script>

<style lang="scss">
.stars {
  position: fixed;
  background: #f1f1f1;
  z-index: 0;
  border-radius: 100%;
  overflow: hidden;
  pointer-events: none;
}
// setting: Über dem Inhalt
.background-stars--overlay .stars {
  z-index: 1;
}

// Pausiere Stern-Animationen während VueFlow-Pan/Zoom, um Compositing zu entlasten
.is-vueflow-interacting .stars {
  animation-play-state: paused !important;
}

// Pausiere Stern-Animationen wenn Tab/Fenster nicht aktiv ist
.is-stars-paused .stars {
  animation-play-state: paused !important;
}

// Per Klick auf den VueFlow-Hintergrund pausiert (Toggle)
.is-stars-click-paused .stars {
  animation-play-state: paused !important;
}

@keyframes blinker {
  50% {
    opacity: 0.25;
  }
}

@keyframes slider {
  0% {
    transform: translateY(-200px);
    filter: opacity(0%);
  }

  10% {
    transform: translateY(-160px);
    filter: opacity(100%);
  }

  90% {
    transform: translateY(160px);
    filter: opacity(100%);
  }

  100% {
    transform: translateY(200px);
    filter: opacity(0%);
  }
}
</style>
