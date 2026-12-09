// The entry page's motion: the scope leans toward the pointer (or the tilt of a phone), the intro
// can be skipped, nothing turns in a hidden tab, and submitting plays a short exit before the form
// goes. The form works without this file; nothing here holds access back.
const root = document.documentElement
const stage = document.querySelector('.stage')
const form = document.querySelector('form.access')
const button = form?.querySelector('.go')
const status = document.querySelector('.entering')
const readout = document.querySelector('[data-readout]')
const still = matchMedia('(prefers-reduced-motion: reduce)')

// the intro plays each time the splash is shown: a load, a reload, and a return to it from the dashboard
const replay = () => {
  if (root.dataset.intro === 'off') return
  root.dataset.intro = 'seen'
  void root.offsetWidth // a style pass without the intro, so the next 'on' starts every animation from its first frame
  root.dataset.intro = 'on'
}
const settle = () => { if (root.dataset.intro === 'on') root.dataset.intro = 'seen' }
addEventListener('keydown', (e) => { if (e.key === 'Escape') settle() })
stage?.addEventListener('click', settle)

// a hidden tab pauses every animation
const visible = () => root.classList.toggle('is-paused', document.hidden)
document.addEventListener('visibilitychange', visible)
visible()

// drift and zoom: one write per frame, on the stage only, eased by CSS transitions
let leaving = false, frame = 0, tx = 0, ty = 0, tz = 1
const ZOOM = [0.6, 2.2]
const clamp = (v, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, v))
const sign = (v) => (v < 0 ? '-' : '+') + Math.abs(v).toFixed(3)
const paint = () => {
  frame = 0
  stage?.style.setProperty('--px', tx.toFixed(3))
  stage?.style.setProperty('--py', ty.toFixed(3))
  stage?.style.setProperty('--pz', tz.toFixed(3))
  if (readout) readout.textContent = `${sign(tx)} ${sign(ty)}`
}
const moving = () => !still.matches && !leaving && !document.hidden
const queue = () => { if (!frame) frame = requestAnimationFrame(paint) }
const aim = (x, y) => { if (!moving()) return; tx = clamp(x); ty = clamp(y); queue() }
const zoom = (z) => { if (!moving()) return; tz = clamp(z, ...ZOOM); queue() }
const at = (x, y) => [(x / innerWidth) * 2 - 1, (y / innerHeight) * 2 - 1]

// a mouse or a pen steers by hovering anywhere on the page
addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') aim(...at(e.clientX, e.clientY)) }, { passive: true })
document.documentElement.addEventListener('pointerleave', () => aim(0, 0))

// fingers on the scene (the stage takes touch for itself: touch-action none in entry.css):
// one finger steers, two pinch to zoom and steer by their midpoint, a double tap puts the zoom back;
// lifting the last finger lets the scope drift home
const touches = new Map()
let pinch = null, tapped = -1e9
const spread = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y) }
stage?.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch') return
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
  try { stage.setPointerCapture(e.pointerId) } catch {} // a pointer that is gone by now: nothing to hold
  if (touches.size === 2) pinch = { d: spread() || 1, z: tz }
  if (touches.size !== 1) return
  if (e.timeStamp - tapped < 320) zoom(1)
  tapped = e.timeStamp
  aim(...at(e.clientX, e.clientY))
})
stage?.addEventListener('pointermove', (e) => {
  if (!touches.has(e.pointerId)) return
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (pinch && touches.size >= 2) {
    const [a, b] = [...touches.values()]
    zoom(pinch.z * spread() / pinch.d)
    aim(...at((a.x + b.x) / 2, (a.y + b.y) / 2))
  } else aim(...at(e.clientX, e.clientY))
})
const lift = (e) => {
  if (!touches.delete(e.pointerId)) return
  if (touches.size < 2) pinch = null
  if (!touches.size) aim(0, 0)
}
stage?.addEventListener('pointerup', lift)
stage?.addEventListener('pointercancel', lift)
// a wheel, or a trackpad pinch (a wheel with ctrlKey), over the scene zooms it
stage?.addEventListener('wheel', (e) => {
  if (!moving()) return
  e.preventDefault()
  zoom(tz * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)))
}, { passive: false })

// a phone held in the hand: tilt, where the browser gives it without asking, while no finger is on the scene
addEventListener('deviceorientation', (e) => {
  if (e.gamma == null || e.beta == null || touches.size) return
  aim(e.gamma / 35, (e.beta - 40) / 35)
}, { passive: true })

// exit: the scope opens, the panel steps aside, then the form is sent
form?.addEventListener('submit', (e) => {
  e.preventDefault()
  if (leaving) return
  leaving = true
  tx = 0; ty = 0; tz = 1; paint()
  button?.setAttribute('aria-disabled', 'true')
  if (status) status.textContent = status.dataset.entering || ''
  root.dataset.intro = root.dataset.intro === 'off' ? 'off' : 'seen'
  root.classList.add('is-leaving')
  setTimeout(() => form.submit(), still.matches ? 180 : 640)
})

// back from the dashboard (page restored from the back/forward cache): ready again
addEventListener('pageshow', (e) => {
  if (!e.persisted) return
  leaving = false
  root.classList.remove('is-leaving')
  button?.removeAttribute('aria-disabled')
  if (status) status.textContent = ''
  tx = 0; ty = 0; tz = 1; paint()
  visible()
  replay()
})
