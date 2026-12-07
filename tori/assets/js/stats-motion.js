const section = document.querySelector('.stats-section')
const canvas = section?.querySelector('.stats-canvas')
const context = canvas?.getContext('2d')

if (section && canvas && context) {
  const metrics = Array.from(section.querySelectorAll('.stats-metric'))
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const fullTurn = Math.PI * 2
  const interval = 7200
  const transition = 740
  const pointCount = 320

  let width = 0
  let height = 0
  let time = 0
  let changedAt = -transition
  let selectedAt = 0
  let previous = 0
  let active = 0
  let visible = false
  let lastFrame = null
  let frameId = 0

  const layouts = [
    // Parallel transfer lanes curve toward the same destination.
    (index, seconds) => {
      const lane = index % 16
      const phase = Math.floor(index / 16) / 20 + seconds * .16 + lane * .013
      const progress = phase - Math.floor(phase)
      const spread = (lane - 7.5) / 7.5
      const arc = Math.sin(progress * Math.PI)
      return [
        -0.94 + progress * 1.88,
        spread * (.035 + .53 * arc) - .27 * arc + .12 * Math.cos(progress * Math.PI),
        .65 + .35 * Math.cos(spread * Math.PI)
      ]
    },
    // Evenly spaced dots rotate as a globe.
    (index, seconds) => {
      const y = 1 - 2 * ((index + .5) / pointCount)
      const latitude = Math.sqrt(1 - y * y)
      const longitude = index * Math.PI * (3 - Math.sqrt(5)) + seconds * .37
      const x = Math.cos(longitude) * latitude
      const z = Math.sin(longitude) * latitude
      return [x * .62, y * .72 + z * .15, .52 + .48 * z]
    },
    // A continuous loop for the lifetime license.
    (index, seconds) => {
      const strand = index % 5
      const angle = Math.floor(index / 5) / 64 * fullTurn + seconds * .66
      const spread = (strand - 2) * .027
      return [
        (.83 + spread) * Math.sin(angle),
        .32 * Math.sin(angle * 2) + spread * Math.cos(angle) + .13 * Math.sin(angle),
        .6 + .4 * Math.cos(angle + .5)
      ]
    }
  ]

  function project(index, seconds, amount) {
    const target = layouts[active](index, seconds)
    const source = amount < 1 ? layouts[previous](index, seconds) : target
    return source.map((value, axis) => value + (target[axis] - value) * amount)
  }

  function draw() {
    if (!width || !height) return
    const progress = Math.min(1, (time - changedAt) / transition)
    const mix = 1 - (1 - progress) ** 3
    const xScale = width * .45
    const yScale = height * .49
    context.clearRect(0, 0, width, height)
    for (let index = 0; index < pointCount; index++) {
      const [x, y, depth] = project(index, time / 1000, mix)
      const [tailX, tailY] = project(index, time / 1000 - .32 - (index % 7) * .032, mix)
      const px = width * .5 + x * xScale
      const py = height * .54 + y * yScale
      // Skip the line when a particle wraps back to the start of a lane.
      if (Math.abs(x - tailX) < .5) {
        context.beginPath()
        context.moveTo(width * .5 + tailX * xScale, height * .54 + tailY * yScale)
        context.lineTo(px, py)
        context.strokeStyle = `rgba(255, 174, 213, ${.06 + depth * .4})`
        context.lineWidth = .7
        context.stroke()
      }
      context.beginPath()
      context.arc(px, py, .6 + depth * 1.25, 0, fullTurn)
      context.fillStyle = index % 5 === 0
        ? `rgba(255, 190, 133, ${.35 + depth * .55})`
        : `rgba(255, 224, 237, ${.2 + depth * .7})`
      context.fill()
    }
  }

  function select(index) {
    selectedAt = time
    if (index === active) return
    previous = active
    active = index
    changedAt = reducedMotion.matches ? time - transition : time
    metrics.forEach((button, i) => button.setAttribute('aria-pressed', String(i === active)))
    draw()
  }

  function tick(now) {
    frameId = 0
    if (lastFrame !== null) time += Math.min(now - lastFrame, 64)
    lastFrame = now
    if (time - selectedAt >= interval) select((active + 1) % metrics.length)
    draw()
    frameId = requestAnimationFrame(tick)
  }

  function syncPlayback() {
    if (!reducedMotion.matches && visible && !document.hidden) {
      if (!frameId) frameId = requestAnimationFrame(tick)
    } else {
      if (frameId) cancelAnimationFrame(frameId)
      frameId = 0
      lastFrame = null
    }
  }

  function resize() {
    const bounds = canvas.getBoundingClientRect()
    width = bounds.width
    height = bounds.height
    const density = Math.min(devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * density)
    canvas.height = Math.round(height * density)
    context.setTransform(density, 0, 0, density, 0, 0)
    draw()
  }

  metrics.forEach((button, index) => button.addEventListener('click', () => select(index)))
  reducedMotion.addEventListener('change', syncPlayback)
  document.addEventListener('visibilitychange', syncPlayback)
  new ResizeObserver(resize).observe(canvas)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    syncPlayback()
  }).observe(canvas)
  resize()
  syncPlayback()
}
