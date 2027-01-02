// Run from a local browser to regenerate the HUD atlas after changing models.
import * as T from './assets/three.js'
import { books, BIODOME } from './catalog.js'
import { model } from './models.js'
// The Nexus is slot 55 of each faction. Biodomes have their own sprite sheet.
export const atlasEntries = books.flatMap(b=>[...b.units,...b.structures.slice(0,BIODOME)])
export function atlas() {
  const size = 160
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setSize(size, size)
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 30)
  const light = new T.DirectionalLight(0xfff0dd, 3.1)
  light.position.set(3, 8, 6)
  const rim = new T.DirectionalLight(0xbecfff, 2.5)
  rim.position.set(-2, 2, -3)
  scene.add(light, rim, new T.HemisphereLight(0xffffff, 0xd7c4ac, 1.8))
  const canvas = document.createElement('canvas')
  canvas.width = size * 11
  canvas.height = size * Math.ceil(atlasEntries.length / 11)
  const ctx = canvas.getContext('2d')
  atlasEntries
    .forEach((d, i) => {
      const o = model(d)
      const box = new T.Box3().setFromObject(o)
      o.position.sub(box.getCenter(new T.Vector3()))
      cam.position.set(5, 5, 7)
      cam.lookAt(0, 0, 0)
      const span = box.getSize(new T.Vector3())
      cam.zoom = 3.02 / Math.max(span.x, span.y, span.z)
      cam.updateProjectionMatrix()
      scene.add(o)
      renderer.render(scene, cam)
      ctx.drawImage(
        renderer.domElement,
        (i % 11) * size,
        Math.floor(i / 11) * size,
      )
      scene.remove(o)
    })
  renderer.dispose()
  return canvas.toDataURL('image/webp', 0.92)
}
