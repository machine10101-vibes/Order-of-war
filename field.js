import * as T from './assets/three.js'
import { dist } from './battle.js'

// Reuse instance buffers for roadside markers, supply pods and salvage.
export class Field {
  constructor(scene) {
    const layer = (shape, n, bright = false) => {
      const mat = bright
        ? new T.MeshBasicMaterial()
        : new T.MeshStandardMaterial({
            roughness: 0.68,
            metalness: 0.28,
            flatShading: true,
          })
      const mesh = new T.InstancedMesh(shape, mat, n)
      mesh.count = 0
      mesh.castShadow = mesh.receiveShadow = !bright
      mesh.frustumCulled = false
      scene.add(mesh)
      return mesh
    }
    this.blocks = layer(new T.BoxGeometry(), 2048)
    this.light = layer(new T.BoxGeometry(), 512, true)
    this.debris = layer(new T.DodecahedronGeometry(), 1800)
    this.marks = layer(new T.CylinderGeometry(0.84, 1, 0.04, 17), 240)
    this.o = new T.Object3D()
    this.col = new T.Color()
  }
  part(mesh, col, x, y, z, w, h, d, a = 0, b = 0) {
    if (mesh.count >= mesh.instanceMatrix.count) return
    const o = this.o
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.set(0, a, b)
    o.updateMatrix()
    mesh.setMatrixAt(mesh.count, o.matrix)
    mesh.setColorAt(mesh.count++, this.col.set(col))
  }
  set(m) {
    const { points } = m.route
    this.blocks.count = this.light.count = 0
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        len = dist(a, b),
        dx = (b.x - a.x) / len,
        dz = (b.z - a.z) / len
      for (let j = 3; j < len; j += 6) {
        const cx = a.x + dx * j,
          cz = a.z + dz * j
        for (const side of [-1, 1]) {
          const x = cx + dz * 3.6 * side,
            z = cz - dx * 3.6 * side,
            h = m.height(x, z)
          const theta = Math.atan2(dx, dz)
          this.part(
            this.blocks,
            0x35363c,
            x,
            h + 0.05,
            z,
            0.33,
            0.64,
            1.43,
            theta,
          )
          this.part(
            this.light,
            0xffcb6c,
            x,
            h + 0.39,
            z,
            0.18,
            0.058,
            0.78,
            theta,
          )
        }
      }
    }
    this.fixed = [this.blocks.count, this.light.count]
  }
  update(game) {
    const { blocks, light, debris, marks } = this
    if (!this.fixed || this.map !== game.map) {
      this.map = game.map
      this.set(this.map)
    }
    ;[blocks.count, light.count] = this.fixed
    marks.count = debris.count = 0
    for (const c of game.caches) {
      if (c.taken) continue
      const { x, z } = c,
        y = this.map.height(x, z)
      this.part(blocks, 0x172226, x, y + 0.27, z, 3.72, 1.02, 2.91)
      this.part(blocks, 0x426659, x, y + 1.17, z, 3.28, 1.33, 2.58)
      for (const a of [-1, 1]) {
        this.part(blocks, 0x252c30, x + a * 1.12, y + 1.24, z, 0.47, 1.62, 2.83)
        this.part(light, 0x69ffa4, x + a * 1.12, y + 2.08, z, 0.22, 0.045, 1.93)
        this.part(light, 0x69ffa4, x, y + 1.26, z + a * 1.31, 1.51, 0.18, 0.07)
      }
      this.part(light, 0xaeffd7, x, y + 1.91, z, 0.31, 0.05, 1.4)
      this.part(light, 0xaeffd7, x, y + 1.92, z, 1.4, 0.05, 0.31)
    }
    for (const w of game.scrap) {
      if (
        !game.scanned(0, w) &&
        !game.teams[0].army.some((u) => dist(u, w) < u.d.vision)
      )
        continue
      const { x, z, r } = w,
        y = this.map.height(x, z)
      this.part(marks, 0x332925, x, y + 0.06, z, r * 1.52, 1, r * 1.4)
      this.part(
        blocks,
        0x2e3236,
        x,
        y + r * 0.32,
        z,
        r * 1.63,
        r * 0.62,
        r * 1.21,
        x,
        0.24,
      )
      for (let j = 0; j < 9; j++) {
        const a = j * 2.4 + x,
          R = r * (0.48 + j * 0.1),
          X = x + R * Math.cos(a),
          Z = z + R * Math.sin(a),
          H = this.map.height(X, Z)
        this.part(
          debris,
          j % 2 ? 0x4b4847 : 0x272827,
          X,
          H + 0.14 * r,
          Z,
          r * 0.43,
          r * 0.32,
          r * 0.25,
          a,
          a,
        )
        if (j < 4)
          this.part(
            blocks,
            0x69625b,
            X,
            H + 0.49 * r,
            Z,
            r * 0.68,
            r * 0.16,
            r * 0.55,
            a,
            a * 0.7,
          )
        if (w.age < 14 && j % 3 === 0)
          this.part(
            light,
            0xff8237,
            X,
            H + 0.43 * r,
            Z,
            r * 0.16,
            r * 0.09,
            r * 0.11,
            a,
          )
      }
    }
    for (const mesh of [blocks, light, debris, marks]) {
      if (mesh.count) {
        mesh.instanceMatrix.needsUpdate = true
        mesh.instanceColor.needsUpdate = true
      }
    }
  }
}
