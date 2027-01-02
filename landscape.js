import * as T from './assets/three.js'
import { pigment } from './maps.js'
import {groundMaterial} from './sediment.js'
import {crag,canopy,scatter,stoneFinish} from './outcrops.js'
// Reuse the terrain buffers across rematches. No GPU allocation for a map change.
export class Landscape {
  constructor(scene, tex) {
    const floor = new T.PlaneGeometry(206, 206, 412, 412)
      .rotateX(-Math.PI / 2)
      .translate(90, 0, 90)
    floor.setAttribute(
      'color',
      new T.BufferAttribute(
        new Float32Array(floor.attributes.position.count * 3),
        3,
      ),
    )
    floor.setAttribute(
      'road',
      new T.BufferAttribute(
        new Float32Array(floor.attributes.position.count),
        1,
      ),
    )
    const mat = groundMaterial(tex)
    this.floor = new T.Mesh(floor, mat)
    this.floor.receiveShadow = true
    scene.add(this.floor)
    const instances = (geometry, n, emission = 0) => {
      const mesh = new T.InstancedMesh(
        geometry,
        new T.MeshStandardMaterial({
          vertexColors: !!geometry.attributes.color,
          side: geometry.attributes.color ? T.DoubleSide : T.FrontSide,
          flatShading: true,
          roughness: 0.7,
          emissive: emission,
        }),
        n,
      )
      mesh.receiveShadow = mesh.castShadow = true
      scene.add(mesh)
      return mesh
    }
    this.rocks = instances(crag(), 1700)
    this.scree = instances(new T.IcosahedronGeometry(1), 4200)
    this.scree.castShadow = false
    stoneFinish(this.rocks,mat.bumpMap)
    stoneFinish(this.scree,mat.bumpMap)
    this.ridges = instances(crag(true), 2200)
    stoneFinish(this.ridges,mat.bumpMap)
    this.trees = instances(canopy(true), 1600)
    this.tufts = instances(canopy(false), 3200)
    this.ore = instances(
      new T.CylinderGeometry(0.22, 0.48, 1, 5),
      160,
      0x006887,
    )
    this.pylons = instances(new T.CylinderGeometry(0.84, 1, 1, 8), 30)
    this.pad = instances(new T.CylinderGeometry(1, 1, 1, 24), 3)
  }
  set(m) {
    this.floor.material.userData.setClimate(m)
    const geom = this.floor.geometry,
      { position, color } = geom.attributes
    const col = new T.Color()
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        z = position.getZ(i)
      geom.attributes.road.setX(i, Math.min(6, m.route.offset(x, z)))
      const [r, g, b] = pigment(m, x, z)
      col.setRGB(r / 255, g / 255, b / 255, T.SRGBColorSpace)
      color.setXYZ(i, col.r, col.g, col.b)
      position.setY(i, m.height(x, z))
    }
    geom.attributes.road.needsUpdate = true
    color.needsUpdate = position.needsUpdate = true
    geom.computeVertexNormals()
    geom.computeBoundingSphere()
    let seed = 76 + m.id * 487
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const obj = new T.Object3D()
    const put = (mesh, x, y, z, w, h, l, paint, angle = 0, lean = 0) => {
      obj.position.set(x, y, z)
      obj.rotation.set(0, angle, lean)
      obj.scale.set(w, h, l)
      obj.updateMatrix()
      mesh.setMatrixAt(mesh.count, obj.matrix)
      mesh.setColorAt(mesh.count++, paint)
    }
    const layers = [this.rocks, this.scree, this.ridges, this.trees, this.tufts, this.ore, this.pylons, this.pad]
    for (const layer of layers) layer.count = 0
    scatter(m, this, put, rand)
    for (const v of m.veins)
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          r = 0.38 * Math.sqrt(i),
          h = i === 0 ? 2.2 : 0.72 + rand() * 0.97
        put(
          this.ore,
          v.x + r * Math.cos(a),
          m.height(v.x, v.z) + h * 0.36,
          v.z + r * Math.sin(a),
          0.76,
          h,
          0.72,
          col.set(i % 2 ? 0x3acadc : 0xa1faff),
          a,
          0.24 + rand() * 0.35,
        )
      }
    for (const { x, z } of m.relays) {
      const y = m.height(x, z)
      put(this.pad, x, y - 0.1, z, 2.2, 0.46, 2.2, col.set(0x263038))
      for (let j = 0; j < 4; j++) {
        const a = (j * Math.PI) / 2,
          X = x + Math.cos(a) * 1.58,
          Z = z + Math.sin(a) * 1.58
        put(this.pylons, X, y + 0.71, Z, 0.39, 1.38, 0.39, col.set(0xacb0b4))
        put(this.pylons, X, y + 1.47, Z, 0.34, 0.18, 0.34, col.set(0x83ffff))
      }
      put(this.pylons, x, y + 1.9, z, 0.32, 3.8, 0.32, col.set(0x38414c))
      put(this.pylons, x, y + 3.8, z, 0.45, 0.6, 0.45, col.set(0xe7f4ff))
    }
    for (const layer of layers) {
      layer.instanceMatrix.needsUpdate = true
      if (layer.instanceColor) layer.instanceColor.needsUpdate = true
      layer.computeBoundingSphere()
    }
  }
}
