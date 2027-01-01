import * as T from './assets/three.js'
import { model } from './models.js'
import { factions } from './catalog.js'

// One renderer for the entire catalogue. The meshes share the combat asset cache.
let rig
function createRig() {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(2, devicePixelRatio))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-3, 3, 2.4, -2.4, 0.1, 40)
  const key = new T.DirectionalLight(0xfff2dd, 3.1),
    rim = new T.DirectionalLight(0xafdcff, 2.6)
  key.position.set(-4, 8, 6)
  rim.position.set(2, 4, -5)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.bias = -0.0006
  scene.add(key, rim, new T.HemisphereLight(0xf3faff, 0x908580, 1.65))
  const base = new T.Mesh(
    new T.CylinderGeometry(2.35, 2.4, 0.16, 64),
    new T.MeshStandardMaterial({ color: 0x33414c, roughness: 0.85 }),
  )
  base.position.y = -0.09
  base.receiveShadow = true
  scene.add(base)
  const ring = new T.Mesh(
    new T.TorusGeometry(2.22, 0.018, 6, 80),
    new T.MeshBasicMaterial(),
  )
  ring.rotation.x = Math.PI / 2
  scene.add(ring)
  return { renderer, scene, camera, ring }
}
export function inspect(host, d) {
  const { renderer, scene, camera, ring } = (rig ??= createRig())
  if (rig.subject) scene.remove(rig.subject)
  const subject = (rig.subject = model(d))
  scene.add(subject)
  ring.material.color.set(factions[d.f].color)
  const bounds = new T.Box3().setFromObject(subject),
    y = d.air ? 0.23 : bounds.max.y * 0.46
  if (d.air) subject.position.y = 0.64
  const canvas = renderer.domElement
  canvas.setAttribute('aria-label', d.name + ' model. Drag to rotate.')
  host.replaceChildren(canvas)
  let spin = !matchMedia('(prefers-reduced-motion: reduce)').matches,
    angle = 0.61,
    pitch = 0.54,
    zoom = 1,
    drag,
    last = 0
  const spinButton = document.getElementById('spinModel')
  const controls = () =>
    (spinButton.textContent = spin ? 'Pause rotation' : 'Rotate')
  function draw() {
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    const size =
      Math.max(
        d.air ? 2.55 : 2.19,
        bounds.max.y * 0.68,
        ((d.air ? 2.93 : 2.55) * h) / w,
      ) / zoom
    Object.assign(camera, {
      left: (-size * w) / h,
      right: (size * w) / h,
      top: size,
      bottom: -size,
    })
    camera.position.set(
      9 * Math.sin(angle) * Math.cos(pitch),
      y + 9 * Math.sin(pitch),
      9 * Math.cos(angle) * Math.cos(pitch),
    )
    camera.lookAt(0, y, 0)
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
  }
  const live = () =>
    host.isConnected && host.closest('dialog').open && rig.subject === subject
  function tick(t) {
    if (!live()) {
      observer.disconnect()
      return
    }
    if (spin && t - last > 32) {
      angle += Math.min(70, t - last) * 0.00032
      last = t
      draw()
    }
    requestAnimationFrame(tick)
  }
  canvas.onpointerdown = (e) => {
    spin = false
    controls()
    canvas.setPointerCapture(e.pointerId)
    drag = e
  }
  canvas.onpointermove = (e) => {
    if (!drag) return
    angle -= (e.clientX - drag.clientX) * 0.012
    pitch = T.MathUtils.clamp(
      pitch + (e.clientY - drag.clientY) * 0.009,
      0.1,
      1.42,
    )
    drag = e
    draw()
  }
  canvas.onlostpointercapture = () => (drag = null)
  spinButton.onclick = () => {
    spin = !spin
    controls()
  }
  for (const b of document.querySelectorAll('[data-zoom]'))
    b.onclick = () => {
      zoom = T.MathUtils.clamp(zoom + Number(b.dataset.zoom), 0.65, 1.8)
      draw()
    }
  const observer = new ResizeObserver(() => {
    if (live()) draw()
    else observer.disconnect()
  })
  observer.observe(host)
  controls()
  draw()
  requestAnimationFrame(tick)
}
