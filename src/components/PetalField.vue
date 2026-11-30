<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

/* Continuous cherry-blossom petals on one fixed canvas.
 *
 * - Petals are pre-rendered to nine small sprites (three depths x three pinks),
 *   so each frame is only cheap drawImage calls.
 * - The canvas ignores pointer events and sits behind the page content.
 * - Animation pauses when the tab is hidden and is disabled entirely when the
 *   visitor prefers reduced motion. The petal count is lowered on small or
 *   low-powered devices and reduced further if frames start to drop.
 */

const canvasEl = ref(null)

/* Depth 0 is far away (small, slow, slightly soft), depth 2 is close to the
   viewer (large, faster, soft like an out-of-focus petal). `softness` is the
   sprite sharpness: 1 = crisp, smaller = softer. */
const DEPTH_LEVELS = [
  { size: [12, 19], speed: [22, 36], opacity: [0.55, 0.78], sway: [10, 28], softness: 0.55 },
  { size: [19, 30], speed: [34, 54], opacity: [0.68, 0.9], sway: [18, 44], softness: 1 },
  { size: [30, 46], speed: [50, 78], opacity: [0.6, 0.82], sway: [26, 60], softness: 0.34 },
]

/* Pale pink, soft blush and a slightly deeper cherry-blossom pink. */
const PALETTES = [
  { base: '#f2adc5', mid: '#f9cddb', tip: '#fff0f5', edge: 'rgba(226, 127, 164, 0.45)', weight: 0.4 },
  { base: '#ec97b6', mid: '#f5b9ce', tip: '#fde4ec', edge: 'rgba(222, 110, 154, 0.5)', weight: 0.4 },
  { base: '#df7aa0', mid: '#ec9bb9', tip: '#f8c8d9', edge: 'rgba(205, 90, 135, 0.5)', weight: 0.2 },
]

let context = null
let frameId = 0
let lastTime = 0
let width = 0
let height = 0
let petals = []
let sprites = []
let reducedMotionQuery = null
let slowFrames = 0
let frameSamples = 0
let thinned = false

const EDGE_MARGIN = 80
const rand = (min, max) => min + Math.random() * (max - min)

/* ---------- Sprites ---------- */

function drawPetalShape(ctx, size, palette) {
  const s = size
  const gradient = ctx.createLinearGradient(s * 0.5, s * 0.95, s * 0.5, s * 0.05)
  gradient.addColorStop(0, palette.base)
  gradient.addColorStop(0.45, palette.mid)
  gradient.addColorStop(1, palette.tip)

  ctx.beginPath()
  ctx.moveTo(s * 0.5, s * 0.94)
  ctx.bezierCurveTo(s * 0.14, s * 0.74, s * 0.04, s * 0.32, s * 0.3, s * 0.1)
  ctx.quadraticCurveTo(s * 0.4, s * 0.03, s * 0.5, s * 0.17)
  ctx.quadraticCurveTo(s * 0.6, s * 0.03, s * 0.7, s * 0.1)
  ctx.bezierCurveTo(s * 0.96, s * 0.32, s * 0.86, s * 0.74, s * 0.5, s * 0.94)
  ctx.closePath()
  ctx.fillStyle = gradient
  ctx.fill()

  ctx.lineWidth = Math.max(1, s * 0.015)
  ctx.strokeStyle = palette.edge
  ctx.stroke()

  // Soft centre vein.
  ctx.beginPath()
  ctx.moveTo(s * 0.5, s * 0.86)
  ctx.quadraticCurveTo(s * 0.5, s * 0.5, s * 0.5, s * 0.22)
  ctx.strokeStyle = palette.edge
  ctx.stroke()
}

/* Softness without ctx.filter (which older Safari lacks): draw the petal small
   and let the browser smooth it when it is scaled back up. */
function createSprite(blurFactor, palette) {
  const full = 96
  const sprite = document.createElement('canvas')
  sprite.width = full
  sprite.height = full
  const spriteContext = sprite.getContext('2d')

  if (blurFactor >= 1) {
    drawPetalShape(spriteContext, full, palette)
    return sprite
  }

  const small = document.createElement('canvas')
  const smallSize = Math.max(8, Math.round(full * blurFactor))
  small.width = smallSize
  small.height = smallSize
  drawPetalShape(small.getContext('2d'), smallSize, palette)

  spriteContext.imageSmoothingEnabled = true
  spriteContext.imageSmoothingQuality = 'high'
  spriteContext.drawImage(small, 0, 0, full, full)
  return sprite
}

/* ---------- Petals ---------- */

function petalCountFor(viewportWidth, viewportHeight) {
  // Roughly one petal per 17,000 px of screen, so phones still get a real
  // shower and large monitors do not get an excessive one.
  let count = Math.round((viewportWidth * viewportHeight) / 17000)
  count = Math.min(70, Math.max(28, count))

  const lowPower =
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
    (navigator.deviceMemory && navigator.deviceMemory <= 2)

  return lowPower ? Math.round(count * 0.8) : count
}

function pickPalette() {
  let roll = Math.random()

  for (let index = 0; index < PALETTES.length; index += 1) {
    roll -= PALETTES[index].weight
    if (roll <= 0) return index
  }

  return 0
}

/* Petals travel on a horizontal strip a little wider than the screen and wrap
   around it off-screen, so they never pop in or out of view. */
function createPetal(startAnywhere) {
  const levelIndex = Math.random() < 0.4 ? 0 : Math.random() < 0.65 ? 1 : 2
  const level = DEPTH_LEVELS[levelIndex]
  const size = rand(...level.size)

  return {
    levelIndex,
    sprite: levelIndex * PALETTES.length + pickPalette(),
    size,
    baseX: rand(-EDGE_MARGIN, width + EDGE_MARGIN),
    y: startAnywhere ? rand(-size, height + size) : -size * 1.6 - rand(0, height * 0.2),
    speed: rand(...level.speed),
    opacity: rand(...level.opacity),
    swayAmplitude: rand(...level.sway),
    swaySpeed: rand(0.35, 0.85),
    swayPhase: rand(0, Math.PI * 2),
    rotation: rand(0, Math.PI * 2),
    rotationSpeed: rand(-0.8, 0.8),
    flipSpeed: rand(0.6, 1.6),
    flipPhase: rand(0, Math.PI * 2),
  }
}

function buildPetals() {
  const count = petalCountFor(width, height) * (thinned ? 0.6 : 1)
  petals = Array.from({ length: Math.round(count) }, () => createPetal(true))
  // Far petals first so nearer ones draw on top.
  petals.sort((a, b) => a.levelIndex - b.levelIndex)
}

/* ---------- Canvas sizing ---------- */

function resizeCanvas() {
  const canvas = canvasEl.value
  if (!canvas) return

  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  const nextWidth = canvas.clientWidth
  const nextHeight = canvas.clientHeight

  // Mobile browsers resize the viewport when their toolbars move; ignore tiny
  // height changes so the petals do not restart while scrolling.
  const widthChanged = nextWidth !== width
  const heightChangedALot = Math.abs(nextHeight - height) > 140

  if (!widthChanged && !heightChangedALot && context) return

  width = nextWidth
  height = nextHeight
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  context = canvas.getContext('2d')
  context.setTransform(ratio, 0, 0, ratio, 0, 0)

  buildPetals()
}

/* ---------- Animation loop ---------- */

function render(time) {
  frameId = requestAnimationFrame(render)

  const delta = Math.min((time - lastTime) / 1000, 0.05)
  lastTime = time

  if (delta <= 0) return

  // If the device cannot keep up, thin the petals out once.
  frameSamples += 1
  if (delta > 0.04) slowFrames += 1
  if (frameSamples === 90) {
    if (!thinned && slowFrames > 30) {
      thinned = true
      buildPetals()
    }
    frameSamples = 0
    slowFrames = 0
  }

  const seconds = time / 1000
  // A slow, gusting breeze that mostly pushes petals gently to the right.
  const wind = 9 + Math.sin(seconds * 0.17) * 10 + Math.sin(seconds * 0.43) * 5
  const strip = width + EDGE_MARGIN * 2

  context.clearRect(0, 0, width, height)

  for (const petal of petals) {
    petal.y += petal.speed * delta
    petal.baseX += wind * (0.5 + petal.levelIndex * 0.35) * delta
    petal.swayPhase += petal.swaySpeed * delta
    petal.rotation += petal.rotationSpeed * delta
    petal.flipPhase += petal.flipSpeed * delta

    if (petal.y - petal.size * 1.5 > height) {
      Object.assign(petal, createPetal(false))
      continue
    }

    // Wrap sideways inside the off-screen strip.
    if (petal.baseX > width + EDGE_MARGIN) petal.baseX -= strip
    else if (petal.baseX < -EDGE_MARGIN) petal.baseX += strip

    const x = petal.baseX + Math.sin(petal.swayPhase) * petal.swayAmplitude
    const flip = 0.55 + 0.45 * Math.abs(Math.cos(petal.flipPhase))

    context.save()
    context.globalAlpha = petal.opacity
    context.translate(x, petal.y)
    context.rotate(petal.rotation + Math.sin(petal.swayPhase) * 0.35)
    context.scale(flip, 1)
    context.drawImage(sprites[petal.sprite], -petal.size / 2, -petal.size / 2, petal.size, petal.size)
    context.restore()
  }
}

function start() {
  if (frameId || !context || reducedMotionQuery?.matches || document.hidden) return

  lastTime = performance.now()
  frameId = requestAnimationFrame(render)
}

function stop() {
  if (frameId) {
    cancelAnimationFrame(frameId)
    frameId = 0
  }
}

function clear() {
  if (context) context.clearRect(0, 0, width, height)
}

function handleVisibility() {
  if (document.hidden) {
    stop()
  } else {
    start()
  }
}

function handleMotionPreference() {
  if (reducedMotionQuery.matches) {
    stop()
    clear()
  } else {
    start()
  }
}

let resizeTimer = 0
function handleResize() {
  window.clearTimeout(resizeTimer)
  resizeTimer = window.setTimeout(resizeCanvas, 150)
}

onMounted(() => {
  reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

  sprites = DEPTH_LEVELS.flatMap((level) =>
    PALETTES.map((palette) => createSprite(level.softness, palette))
  )
  resizeCanvas()

  window.addEventListener('resize', handleResize)
  document.addEventListener('visibilitychange', handleVisibility)
  reducedMotionQuery.addEventListener('change', handleMotionPreference)

  start()
})

onBeforeUnmount(() => {
  stop()
  window.clearTimeout(resizeTimer)
  window.removeEventListener('resize', handleResize)
  document.removeEventListener('visibilitychange', handleVisibility)
  reducedMotionQuery?.removeEventListener('change', handleMotionPreference)
  petals = []
  sprites = []
  context = null
})
</script>

<template>
  <canvas ref="canvasEl" class="petal-field" aria-hidden="true"></canvas>
</template>
