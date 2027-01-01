import * as T from './assets/three.js'
// A shared tile of scored metal with panel seams, fasteners and abrasion.
export function armorMap() {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 512
  const ctx = tile.getContext('2d')
  const paint = ctx.createImageData(512, 512)
  let seed = 287,
    random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < paint.data.length; i += 4) {
    const n = 218 + random() * 37
    paint.data.set([n, n, n, 255], i)
  }
  ctx.putImageData(paint, 0, 0)
  for (const [x, y, w, h] of [
    [0, 0, 320, 254],
    [320, 0, 192, 254],
    [0, 254, 160, 258],
    [160, 254, 352, 258],
  ]) {
    ctx.strokeStyle = '#171719'
    ctx.lineWidth = 5
    ctx.strokeRect(x, y, w, h)
    ctx.strokeStyle = '#fffd'
    ctx.lineWidth = 3
    ctx.strokeRect(x + 5, y + 5, w - 10, h - 10)
    for (const a of [x + 17, x + w - 17])
      for (const b of [y + 17, y + h - 17]) {
        ctx.fillStyle = '#494849'
        ctx.fillRect(a - 4, b - 4, 9, 9)
        ctx.fillStyle = 'white'
        ctx.fillRect(a - 3, b - 3, 7, 3)
      }
  }
  for (let i = 0; i < 3400; i++) {
    ctx.fillStyle = random() < 0.7 ? '#3835384f' : '#ffffff8c'
    ctx.fillRect(
      random() * 512,
      random() * 512,
      random() ** 4 * 30 + 1,
      1 + random() ** 4 * 5,
    )
  }
  for (let j = 0; j < 5; j++) {
    ctx.fillStyle = '#333333'
    ctx.fillRect(226 + j * 11, 27, 5, 22)
  }
  const tex = new T.CanvasTexture(tile)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  return tex
}
export function dustMap() {
  const length = 256,
    arr = new Uint8Array(length * length * 4)
  for (let i = 0; i < arr.length; i += 4) {
    const v = 125 + Math.random() * 129
    arr.set([v, v, v, 255], i)
  }
  const tex = new T.DataTexture(arr, length, length)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(24, 24)
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}
