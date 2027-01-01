<!--
  WaveSurferV1: der Surfer/Saucer – das kleine Design, das am Fokuspunkt
  (vordere Slice) der Musik-Analyse-Timeline über das Terrain läuft.
  Zeichnet Trail, Jump-Ring und Board auf einem eigenen Overlay-Canvas über
  dem Haupt-Canvas. Animation, Game-Logik und States bleiben im AudioPlayer;
  der AudioPlayer ruft render() pro Frame imperativ auf.
-->
<template>
  <div class="wave-surfer-v1" aria-hidden="true">
    <canvas ref="canvasEl" class="wave-surfer-v1__canvas" />
  </div>
</template>

<script setup>
import {ref} from 'vue'

const canvasEl = ref(null)

function getContext() {
  const canvas = canvasEl.value

  if (!canvas) {
    return null
  }

  return canvas.getContext('2d')
}

function clear() {
  const canvas = canvasEl.value
  const ctx = getContext()

  if (!canvas || !ctx) {
    return
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
}

function drawSurferSprite(ctx, state, {
  height,
  colors,
  style,
  trailAmount,
  sizeScale,
  jumpHopScale,
  jumpEnvelope,
  jumpProgress,
  showJumpRing
}) {
  const glowRgb = colors.glow
  const boardRgb = colors.board
  const trailRgb = colors.trail
  const unit = Math.max(8, Math.min(18, height * 0.12)) * sizeScale

  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  // Bewegungsspur als dünne, nach hinten ausblendende Linien im Terrain.
  if (trailAmount > 0.001 && state.trail.length > 1) {
    const trail = state.trail

    for (let i = 0; i < trail.length - 1; i++) {
      const from = trail[i]
      const to = trail[i + 1]
      const ratio = (i + 1) / trail.length

      ctx.globalAlpha = ratio * 0.28 * trailAmount
      ctx.strokeStyle = `rgb(${trailRgb[0]}, ${trailRgb[1]}, ${trailRgb[2]})`
      ctx.lineWidth = Math.max(
        0.8,
        unit * (0.06 + 0.08 * ratio) * (style === 'comet' ? 1.4 : 1)
      )
      ctx.beginPath()
      ctx.moveTo(from.x, from.y)
      ctx.lineTo(to.x, to.y)
      ctx.stroke()
    }
  }

  // Expandierender Jump-Ring am Surfer (Frequenzwelle, die ausklingt).
  if (showJumpRing && jumpEnvelope > 0.01) {
    ctx.save()
    ctx.globalAlpha = Math.min(1, jumpEnvelope * 0.55)
    ctx.strokeStyle = `rgb(${boardRgb[0]}, ${boardRgb[1]}, ${boardRgb[2]})`
    ctx.lineWidth = Math.max(1, unit * 0.09)
    ctx.beginPath()
    ctx.arc(
      state.x,
      state.y,
      unit * (0.75 + jumpProgress * 3.1),
      0,
      Math.PI * 2
    )
    ctx.stroke()
    ctx.restore()
  }

  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
  ctx.translate(
    state.x,
    state.y - unit * 1.6 * jumpEnvelope * jumpHopScale
  )
  ctx.rotate(state.angle)

  const length = unit * 1.9
  const gap = unit * 0.34
  const boardCss = `rgb(${boardRgb[0]}, ${boardRgb[1]}, ${boardRgb[2]})`
  const trailCss = `rgb(${trailRgb[0]}, ${trailRgb[1]}, ${trailRgb[2]})`

  ctx.shadowColor = `rgb(${glowRgb[0]}, ${glowRgb[1]}, ${glowRgb[2]})`
  ctx.shadowBlur = 6

  const drawStroke = (offset, strokeLength, lineWidth, alpha, color) => {
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.strokeStyle = color
    ctx.lineWidth = lineWidth
    ctx.beginPath()
    ctx.moveTo(-strokeLength / 2, offset)
    ctx.lineTo(strokeLength / 2, offset)
    ctx.stroke()
    ctx.restore()
  }

  if (style === 'comet') {
    // Schweif: langer heller Strich + zwei kurze Begleitlinien.
    drawStroke(0, length * 1.35, Math.max(1.2, unit * 0.18), 0.95, boardCss)
    drawStroke(-gap, length * 0.7, Math.max(0.9, unit * 0.1), 0.5, trailCss)
    drawStroke(gap, length * 0.7, Math.max(0.9, unit * 0.1), 0.5, trailCss)
  } else if (style === 'dart') {
    // Doppel: zwei leicht konvergierende Striche + kurzer Kernstrich.
    ctx.save()
    ctx.globalAlpha = 0.95
    ctx.strokeStyle = boardCss
    ctx.lineWidth = Math.max(1, unit * 0.15)
    ctx.beginPath()
    ctx.moveTo(-length * 0.42, -gap)
    ctx.lineTo(length * 0.42, -gap * 0.24)
    ctx.moveTo(-length * 0.42, gap)
    ctx.lineTo(length * 0.42, gap * 0.24)
    ctx.stroke()
    ctx.restore()
    drawStroke(0, length * 0.8, Math.max(0.9, unit * 0.09), 0.75, 'rgba(255, 255, 255, 0.78)')
  } else {
    // Linien: drei parallele Striche entlang der Wellenflanke + heller Kern.
    drawStroke(-gap, length * 0.62, Math.max(0.9, unit * 0.11), 0.55, trailCss)
    drawStroke(0, length, Math.max(1.3, unit * 0.17), 0.95, boardCss)
    drawStroke(gap, length * 0.62, Math.max(0.9, unit * 0.11), 0.55, trailCss)
    drawStroke(0, length * 0.42, Math.max(0.8, unit * 0.08), 0.9, 'rgba(255, 255, 255, 0.85)')
  }

  ctx.restore()
}

function render({
  width,
  height,
  dpr,
  style,
  trailAmount,
  sizeScale,
  jumpHopScale,
  colors,
  sprites
}) {
  const canvas = canvasEl.value
  const ctx = getContext()

  if (!canvas || !ctx || width <= 0 || height <= 0) {
    return
  }

  const ratio = Math.max(1, Number(dpr) || 1)
  const pixelWidth = Math.max(1, Math.round(width * ratio))
  const pixelHeight = Math.max(1, Math.round(height * ratio))

  if (canvas.width !== pixelWidth) {
    canvas.width = pixelWidth
  }

  if (canvas.height !== pixelHeight) {
    canvas.height = pixelHeight
  }

  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  ctx.clearRect(0, 0, width, height)

  if (!sprites || !sprites.length) {
    return
  }

  for (const sprite of sprites) {
    drawSurferSprite(ctx, sprite.state, {
      height,
      colors,
      style,
      trailAmount,
      sizeScale,
      jumpHopScale,
      jumpEnvelope: sprite.jumpEnvelope,
      jumpProgress: sprite.jumpProgress,
      showJumpRing: sprite.showJumpRing
    })
  }
}

defineExpose({clear, render})
</script>

<style scoped>
.wave-surfer-v1 {
  position: absolute;
  inset: 0;
  z-index: 1;

  pointer-events: none;
}

.wave-surfer-v1__canvas {
  display: block;

  width: 100%;
  height: 100%;

  pointer-events: none;
}
</style>
