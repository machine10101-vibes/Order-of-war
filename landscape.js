import * as T from './assets/three.js'
import { pigment } from './maps.js'
import { dustMap } from './surfaces.js'
// Reuse the terrain buffers across rematches. No GPU allocation for a map change.
export class Landscape {
  constructor(scene, tex) {
    const floor = new T.PlaneGeometry(206, 206, 184, 184)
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
    const mat = new T.MeshStandardMaterial({
      vertexColors: true,
      map: tex,
      bumpMap: dustMap(),
      bumpScale: 0.27,
      roughness: 1,
    })
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'attribute float road; varying float offsetRoad;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n offsetRoad=road;',
        )
      shader.fragmentShader =
        'varying float offsetRoad;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
     vec3 stone=texture2D(map,vMapUv).rgb;
     vec3 grain=texture2D(map,fract(vMapUv*5.0)*.58+.21).rgb;
     float lum=dot(stone,vec3(.25,.59,.16));
     diffuseColor.rgb*= (.26+2.15*lum)*(.72+grain.g);
     float road=1.-smoothstep(2.95,3.65,offsetRoad);
     float tread=1.-smoothstep(.12,.55,abs(offsetRoad-1.66));
     float rim=1.-smoothstep(.035,.12,abs(offsetRoad-2.92));
     vec3 lane=vec3(.105,.11,.121)*(.7+grain.r+lum*.44)*(1.-.43*tread);
     lane+=vec3(.46,.32,.13)*rim;
     diffuseColor.rgb=mix(diffuseColor.rgb,lane,road*.94);
   `,
        )
    }
    this.floor = new T.Mesh(floor, mat)
    this.floor.receiveShadow = true
    scene.add(this.floor)
    const instances = (geometry, n, emission = 0) => {
      const mesh = new T.InstancedMesh(
        geometry,
        new T.MeshStandardMaterial({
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
    this.rocks = instances(new T.DodecahedronGeometry(), 1400)
    this.ridges = instances(new T.CylinderGeometry(0.12, 0.78, 1, 6), 1150)
    this.ore = instances(
      new T.CylinderGeometry(0.22, 0.48, 1, 5),
      160,
      0x006887,
    )
    this.pylons = instances(new T.CylinderGeometry(0.84, 1, 1, 8), 30)
    this.pad = instances(new T.CylinderGeometry(1, 1, 1, 24), 3)
  }
  set(m) {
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
    const layers = [this.rocks, this.ridges, this.ore, this.pylons, this.pad]
    for (const layer of layers) layer.count = 0
    const pine = m.biome === 'Forest',
      ice = m.biome === 'Tundra',
      volcanic = m.biome === 'Volcanic'
    for (let i = 0; i < 1400; i++) {
      const x = rand() * 196 - 8,
        z = rand() * 196 - 8,
        y = m.height(x, z)
      if (
        m.route.offset(x, z) < 4 ||
        m.vents.some((p) => Math.hypot(x - p.x, z - p.z) < 6) ||
        m.stations.some((p) => Math.hypot(x - p.x, z - p.z) < 7)
      )
        continue
      const edge = Math.min(x, z, 180 - x, 180 - z) < 8
      const scale = (rand() ** 3 + 0.2) * (edge ? 2.8 : y > 2.6 ? 1.3 : 0.27)
      col.set(m.palette[0]).lerp(new T.Color(m.palette[1]), rand() * 0.6)
      put(
        this.rocks,
        x,
        y - 0.24 * scale,
        z,
        scale * 1.46,
        scale * 0.88,
        scale,
        col,
        rand() * 6,
        rand() * 0.4,
      )
      if ((!edge && y < 1.6) || this.ridges.count >= 1146) continue
      const h = (0.54 + rand()) * (edge ? 4 : 1.85)
      if (pine) {
        for (let j = 0; j < 3; j++)
          put(
            this.ridges,
            x,
            y + h * (0.35 + 0.21 * j),
            z,
            h * (0.42 - j * 0.08),
            h * 0.69,
            h * (0.42 - j * 0.08),
            col.set([0x17392e, 0x245139, 0x42704c][j]),
            j,
          )
      } else if (ice || volcanic) {
        put(
          this.ridges,
          x,
          y + 0.25 * h,
          z,
          h * 0.42,
          h,
          h * 0.52,
          col.set(ice ? 0xc0edff : 0x382c37),
          rand() * 6,
          rand() - 0.5,
        )
      }
    }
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
