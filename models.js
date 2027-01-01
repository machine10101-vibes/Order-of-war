import { architecture, doctrines } from './architecture.js'
import * as T from './assets/three.js'
import { factions } from './catalog.js'
// Parts are baked into vertex-colored meshes per moving joint. All copies share the buffers.
import { armorMap } from './surfaces.js'
const templates = new Map()
const surface = armorMap()
const alloy = new T.MeshStandardMaterial({
  map: surface,
  bumpMap: surface,
  bumpScale: 0.055,
  vertexColors: true,
  roughness: 0.48,
  metalness: 0.19,
  flatShading: true,
})
const dark = 0x272b32,
  black = 0x101319,
  steel = 0x737985,
  silver = 0xb2b5b7
function slab() {
  const shape = new T.Shape()
  for (const [x, y] of [
    [-0.38, -0.5],
    [0.38, -0.5],
    [0.5, -0.38],
    [0.5, 0.38],
    [0.38, 0.5],
    [-0.38, 0.5],
    [-0.5, 0.38],
    [-0.5, -0.38],
  ])
    shape.lineTo(x, y)
  return new T.ExtrudeGeometry(shape, {
    depth: 0.88,
    bevelSegments: 1,
    bevelThickness: 0.06,
    bevelSize: 0.04,
  })
    .translate(0, 0, -0.44)
    .rotateX(Math.PI / 2)
}
const shapes = [
  slab(),
  new T.CylinderGeometry(0.46, 0.51, 1, 12),
  new T.BoxGeometry(),
  new T.CylinderGeometry(0.17, 0.55, 1, 6),
  new T.IcosahedronGeometry(0.6, 0),
]
export function model(d) {
  if (templates.has(d)) return templates.get(d).clone()
  const root = new T.Group()
  const { i, f } = d,
    c = factions[f].color,
    plate = d.b
      ? doctrines[f].paint
      : [0xc1b59d, 0x48444a, 0xdde8ea, 0x53604a][f]
  const glow = new T.Color(c).multiplyScalar(2.7)
  let pos = [],
    norm = [],
    colors = [],
    uv = []
  const v = new T.Vector3(),
    m = new T.Matrix4(),
    n = new T.Matrix3()
  function part(type, col, x, y, z, w, h, l, rx = 0, ry = 0, rz = 0) {
    const { attributes: a, index } = shapes[type]
    const color = new T.Color(col)
    m.makeRotationFromEuler(new T.Euler(rx, ry, rz))
      .scale(v.set(w, h, l))
      .setPosition(x, y, z)
    n.getNormalMatrix(m)
    for (let j = 0; j < (index?.count || a.position.count); j++) {
      const k = index ? index.getX(j) : j
      v.fromBufferAttribute(a.position, k).applyMatrix4(m)
      pos.push(v.x, v.y, v.z)
      const { x: px, y: py, z: pz } = v
      v.fromBufferAttribute(a.normal, k).applyMatrix3(n).normalize()
      norm.push(v.x, v.y, v.z)
      const axis = Math.abs(v.y) > 0.65 ? 1 : Math.abs(v.x) > 0.65 ? 0 : 2
      uv.push(
        0.86 * (axis === 0 ? pz : px) + 0.45,
        0.86 * (axis === 1 ? pz : py) + 0.13,
      )
      colors.push(color.r, color.g, color.b)
    }
  }
  const box = (...a) => part(0, ...a),
    tube = (...a) => part(1, ...a),
    bar = (...a) => part(2, ...a),
    spike = (...a) => part(3, ...a)
  function joint(name) {
    const g = new T.BufferGeometry()
    for (const [k, a] of Object.entries({
      position: pos,
      normal: norm,
      color: colors,
    }))
      g.setAttribute(k, new T.Float32BufferAttribute(a, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    uv = []
    const mesh = new T.Mesh(g, alloy)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.name = name
    root.add(mesh)
    pos = []
    norm = []
    colors = []
  }
  function vent(x, y, z, w = 0.48) {
    bar(black, x, y, z, w, 0.05, 0.51)
    for (let j = -2; j <= 2; j++)
      bar(steel, x, y + 0.04, z + j * 0.09, w * 0.9, 0.035, 0.036)
  }
  function gun(x, y, z, length, w) {
    tube(black, x, y, z + length * 0.5, w, length, w, Math.PI / 2)
    tube(
      steel,
      x,
      y,
      z + length * 0.3,
      w * 1.35,
      length * 0.47,
      w * 1.35,
      Math.PI / 2,
    )
    box(dark, x, y, z + length, w * 1.55, w * 1.45, length * 0.18)
    bar(c, x, y + w * 0.75, z + length, w * 0.86, 0.03, length * 0.08)
  }
  function pod(x, y, z) {
    box(dark, x, y, z, 0.53, 0.57, 0.79)
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        tube(
          black,
          x + a * 0.115,
          y + b * 0.12,
          z + 0.4,
          0.17,
          0.08,
          0.17,
          Math.PI / 2,
        )
    bar(c, x, y + 0.3, z, 0.43, 0.03, 0.2)
  }
  const sides = [-1, 1],
    k = i % 7
  if (d.b) {
    architecture(d, {
      bar,
      box,
      tube,
      spike,
      part,
      glow,
      c,
      plate,
      dark,
      black,
      steel,
      silver,
    })
    // Bury the lower skirt into sloped terrain. Raised footings and rail lights stay visible.
    box(black, 0, -0.24, 0, 2.02, 0.48, 2.02)
    const core = i === 20,
      fort = i >= 10 && i <= 14
    box(black, 0, 0.03, 0, 2.08, 0.34, 2.08)
    box(steel, 0, 0.21, 0, 1.98, 0.14, 1.98)
    box(dark, 0, 0.36, 0, 1.86, 0.23, 1.86)
    for (const a of sides)
      for (const b of sides) {
        box(plate, a * 0.83, 0.37, b * 0.83, 0.37, 0.55, 0.37)
        bar(c, a * 0.83, 0.65, b * 0.83, 0.16, 0.022, 0.29)
        bar(glow, a * 0.83, 0.51, b * 1.02, 0.2, 0.04, 0.03)
      }
    if (core || i < 5) {
      const h = core ? 1.12 : 0.62
      box(black, 0, 0.51, 0, 1.58, 0.32, 1.65)
      for (const a of sides) {
        box(plate, a * 0.67, 0.54 + h * 0.4, 0, 0.49, h, 1.65)
        box(dark, a * 0.67, 0.62 + h * 0.73, -0.38, 0.54, 0.45, 0.75)
        vent(a * 0.67, 0.86 + h * 0.73, -0.38, 0.38)
        box(c, a * 0.67, 0.55 + h * 0.9, 0.39, 0.49, 0.065, 0.26)
        for (let j = 0; j < 4; j++)
          bar(steel, a * 0.67, 0.51 + j * 0.1, 0.87, 0.36, 0.045, 0.045)
        for (let j = 0; j < 2; j++) {
          const x = a * (0.57 + j * 0.19),
            l = (core ? 0.9 : 0.4) + j * 0.26
          tube(black, x, 1 + h * 0.7 + l * 0.5, -0.62, 0.046, l, 0.046)
          tube(glow, x, 1 + h * 0.7 + l, -0.62, 0.06, 0.05, 0.06)
        }
      }
      for (const a of sides) {
        box(dark, a * 0.99, 0.45, 0, 0.23, 0.47, 1.61)
        for (let j = -2; j <= 2; j++) {
          box(
            plate,
            a * 1.02,
            0.65,
            j * 0.29,
            0.21,
            0.24,
            0.22,
            0,
            0,
            -a * 0.28,
          )
          bar(j % 2 ? glow : steel, a * 1.02, 0.78, j * 0.29, 0.11, 0.025, 0.13)
        }
        tube(black, a * 0.94, 0.89, -0.65, 0.28, 1.29, 0.28)
        for (let j = 0; j < 4; j++)
          tube(
            j === 3 ? c : steel,
            a * 0.94,
            1.1 + j * 0.15,
            -0.65,
            0.31,
            0.08,
            0.31,
          )
        bar(black, a * 0.72, 0.28, 1.05, 0.55, 0.19, 0.11)
        for (let j = 0; j < 5; j++)
          bar(
            j % 2 ? glow : c,
            a * (0.51 + j * 0.105),
            0.29,
            1.115,
            0.06,
            0.15,
            0.02,
            0,
            0,
            0.43,
          )
      }
      if (core) {
        if (f === 0)
          for (const a of sides) box(plate, 0, 1.68, a * 0.9, 1.18, 0.43, 0.4)
        if (f === 1)
          for (const a of sides)
            spike(
              plate,
              a * 0.48,
              2.18,
              -0.3,
              0.32,
              2.3,
              0.63,
              -0.41,
              0,
              -a * 0.2,
            )
        if (f === 2)
          for (let j = 0; j < 10; j++) {
            const a = (j * Math.PI) / 5
            box(
              silver,
              0.67 * Math.sin(a),
              2.84,
              0.67 * Math.cos(a),
              0.37,
              0.14,
              0.29,
              0,
              a,
            )
            bar(
              glow,
              0.69 * Math.sin(a),
              2.94,
              0.69 * Math.cos(a),
              0.27,
              0.08,
              0.19,
              0,
              a,
            )
          }
        if (f === 3)
          for (let j = 0; j < 6; j++) {
            const a = (j * Math.PI) / 3
            part(
              4,
              plate,
              0.5 * Math.sin(a),
              2.18,
              0.5 * Math.cos(a),
              0.63,
              1.26,
              0.63,
              0,
              a,
              0.28,
            )
            part(
              4,
              glow,
              0.5 * Math.sin(a),
              2.78,
              0.5 * Math.cos(a),
              0.24,
              0.29,
              0.24,
            )
          }

        for (const a of sides) {
          box(dark, a * 0.78, 1.36, 0.58, 0.46, 0.94, 0.56)
          box(plate, a * 0.78, 1.85, 0.58, 0.51, 0.12, 0.61)
          tube(black, a * 0.78, 1.96, 0.58, 0.43, 0.12, 0.43)
          for (let j = 0; j < 5; j++)
            bar(steel, a * 0.78, 2.04, 0.58, 0.36, 0.04, 0.032, 0, j * 0.63)
          tube(c, a * 0.78, 2.07, 0.58, 0.12, 0.08, 0.12)
          for (let j = 0; j < 5; j++)
            bar(
              j === 2 ? glow : steel,
              a * 0.78,
              1.13 + j * 0.14,
              0.878,
              0.34,
              0.053,
              0.04,
            )
        }
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4
          box(
            dark,
            0.43 * Math.sin(a),
            2.21,
            0.43 * Math.cos(a),
            0.23,
            0.24,
            0.13,
            0,
            a,
          )
          bar(
            glow,
            0.43 * Math.sin(a),
            2.35,
            0.43 * Math.cos(a),
            0.12,
            0.03,
            0.08,
            0,
            a,
          )
        }
        tube(black, 0, 2.24, 0, 0.36, 0.16, 0.36)
        tube(glow, 0, 2.35, 0, 0.28, 0.08, 0.28)
        tube(dark, 0, 1.07, 0, 1.37, 1.16, 1.37)
        for (let j = 0; j < 3; j++) {
          tube(
            glow,
            0,
            1.52 + j * 0.21,
            0,
            1.1 - j * 0.12,
            0.07,
            1.1 - j * 0.12,
          )
          tube(
            plate,
            0,
            1.61 + j * 0.21,
            0,
            1.21 - j * 0.12,
            0.16,
            1.21 - j * 0.12,
          )
        }
        for (let j = 0; j < 12; j++) {
          const a = (j * Math.PI) / 6
          const x = Math.sin(a),
            z = Math.cos(a)
          box(
            j % 3 === 0 ? c : steel,
            x * 0.68,
            1.09,
            z * 0.68,
            0.14,
            0.81,
            0.1,
            0,
            a,
          )
          bar(glow, x * 0.75, 1.16, z * 0.75, 0.045, 0.38, 0.04, 0, a)
          box(steel, x * 0.47, 2.1, z * 0.47, 0.19, 0.08, 0.21, 0, a)
        }
        tube(black, 0, 2.12, 0, 0.61, 0.1, 0.61)
        tube(glow, 0, 2.19, 0, 0.36, 0.08, 0.36)
        for (let j = 0; j < 5; j++)
          bar(steel, 0, 0.63 - j * 0.09, 0.64 + j * 0.11, 0.83, 0.12, 0.16)
      } else {
        box(plate, 0, 0.95, -0.31, 1.2, 0.57, 0.91)
        bar(black, 0, 0.75, 0.18, 0.86, 0.56, 0.07)
        bar(glow, 0, 0.94, 0.23, 0.66, 0.046, 0.04)
        for (const a of sides) bar(c, a * 0.34, 0.69, 0.59, 0.055, 0.03, 0.78)
        for (let j = 0; j <= i; j++)
          bar(c, (j - i * 0.5) * 0.16, 1.25, -0.3, 0.082, 0.045, 0.52, 0, 0.24)
        for (const a of sides) {
          for (let j = 0; j < 4; j++)
            bar(
              j % 2 ? black : c,
              a * 0.68,
              1.16,
              0.72 - j * 0.065,
              0.34,
              0.053,
              0.042,
              0,
              0.14,
            )
          bar(glow, a * 0.41, 0.75, 0.249, 0.04, 0.39, 0.03)
        }
        if (i === 1)
          for (const a of sides) {
            tube(steel, a * 0.52, 1.5, -0.48, 0.36, 0.82, 0.36)
            tube(black, a * 0.52, 1.93, -0.48, 0.29, 0.06, 0.29)
            tube(c, a * 0.52, 1.77, -0.48, 0.38, 0.08, 0.38)
            box(plate, a * 0.53, 1.39, 0.36, 0.4, 0.36, 0.89)
          }
        if (i === 2) {
          for (const a of sides) {
            box(dark, a * 0.74, 1.58, 0, 0.36, 2, 0.51)
            bar(c, a * 0.74, 1.85, 0.27, 0.12, 1.21, 0.06)
            bar(steel, a * 0.74, 2.45, -0.23, 0.27, 0.22, 1.02)
          }
          box(plate, 0, 2.44, -0.52, 1.8, 0.39, 0.41)
          bar(black, 0, 2.17, -0.52, 0.13, 0.64, 0.09)
        }
        if (i === 3) {
          tube(black, 0, 1.4, 0, 2, 0.26, 2)
          tube(steel, 0, 1.55, 0, 1.83, 0.05, 1.83)
          tube(dark, 0, 1.59, 0, 1.59, 0.05, 1.59)
          for (const a of sides) bar(c, a * 0.29, 1.63, 0, 0.12, 0.03, 0.95)
          bar(c, 0, 1.63, 0, 0.58, 0.03, 0.15)
        }
        if (i === 4) {
          box(black, 0, 1.48, -0.18, 1.14, 0.66, 1.3)
          for (const a of sides)
            for (let j = 0; j < 3; j++) {
              const z = (j - 1) * 0.42 - 0.15
              tube(steel, a * 0.33, 1.9, z, 0.45, 0.5, 0.45)
              tube(black, a * 0.33, 2.17, z, 0.36, 0.09, 0.36)
              tube(c, a * 0.33, 2.23, z, 0.17, 0.05, 0.17)
            }
        }
        if (i === 4) for (const a of sides) pod(a * 0.33, 1.4, -0.39)
      }
    } else if (fort) {
      tube(dark, 0, 0.75, 0, 1.48, 0.65, 1.48)
      tube(c, 0, 1.08, 0, 1.36, 0.11, 1.36)
      tube(black, 0, 1.17, 0, 1.44, 0.12, 1.44)
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6
        box(
          j % 3 === 0 ? c : steel,
          0.72 * Math.sin(a),
          0.87,
          0.72 * Math.cos(a),
          0.27,
          0.44,
          0.19,
          0,
          a,
        )
      }
      joint('base')
      for (const a of sides) {
        box(dark, a * 0.6, 1.53, -0.08, 0.31, 0.59, 1.14, 0, 0, a * 0.14)
        box(plate, a * 0.62, 1.67, -0.04, 0.24, 0.44, 0.92, 0, 0, a * 0.14)
        for (let j = 0; j < 3; j++)
          bar(
            j === 1 ? c : black,
            a * 0.62,
            1.9,
            0.21 - j * 0.23,
            0.215,
            0.035,
            0.14,
          )
        tube(steel, a * 0.74, 1.53, 0.17, 0.36, 0.15, 0.36, 0, 0, Math.PI / 2)
        tube(glow, a * 0.82, 1.53, 0.17, 0.2, 0.035, 0.2, 0, 0, Math.PI / 2)
        box(black, a * 0.42, 1.67, -0.63, 0.27, 0.41, 0.36)
        bar(c, a * 0.42, 1.88, -0.63, 0.21, 0.05, 0.3)
      }
      box(black, 0, 1.91, 0.31, 0.58, 0.19, 0.27)
      bar(glow, 0, 1.96, 0.45, 0.4, 0.08, 0.035)
      for (let j = -1; j <= 1; j++)
        bar(steel, j * 0.19, 2.02, 0.31, 0.035, 0.05, 0.26)
      box(plate, 0, 1.51, 0, 1.22, 0.6, 1.1)
      vent(0, 1.84, -0.17)
      if (i === 14) {
        // Vertical launch cells with separate blast caps.
        for (const a of sides) {
          box(black, a * 0.43, 1.98, -0.06, 0.8, 0.79, 1.51, -0.22)
          for (let j = 0; j < 3; j++) {
            const z = (j - 1) * 0.47
            tube(steel, a * 0.43, 2.35 + 0.2 * z, z, 0.44, 0.32, 0.44, -0.22)
            tube(black, a * 0.43, 2.53 + 0.2 * z, z, 0.33, 0.08, 0.33, -0.22)
            spike(c, a * 0.43, 2.66 + 0.2 * z, z, 0.26, 0.29, 0.26, -0.22)
          }
        }
      } else if (i === 13) {
        for (const a of sides) pod(a * 0.59, 1.84, 0)
        tube(black, 0, 2.24, 0, 0.24, 0.97, 0.24)
        for (let j = -3; j <= 3; j++) {
          const x = j * 0.21
          box(
            plate,
            x,
            2.64,
            -0.09 + x * x * 0.46,
            0.174,
            0.63,
            0.12,
            0.26,
            -x * 0.8,
          )
          bar(
            glow,
            x,
            2.67,
            0.018 + x * x * 0.46,
            0.15,
            0.09,
            0.06,
            0.26,
            -x * 0.8,
          )
        }
      } else
        for (let j = 0; j < [2, 1, 4][i - 10]; j++)
          gun(
            (j - ([2, 1, 4][i - 10] - 1) * 0.5) * 0.26,
            1.52,
            0.38,
            i === 11 ? 2 : 1.03,
            i === 11 ? 0.29 : 0.16,
          )
      joint('turret')
    } else if (i === 6) {
      tube(steel, 0, 0.84, 0, 0.58, 0.76, 0.58)
      tube(c, 0, 1.14, 0, 0.64, 0.12, 0.64)
      box(plate, 0, 1.32, 0, 0.29, 0.39, 1.95)
      for (let j = -3; j <= 3; j++)
        bar(j % 2 ? dark : glow, 0, 1.53, j * 0.24, 0.19, 0.03, 0.15)
      for (const a of sides) {
        bar(steel, a * 0.73, 1.13, 0, 1.18, 0.13, 0.19, 0, 0, a * 0.15)
        bar(black, a * 0.92, 1.41, 0, 1.45, 0.15, 2.09, 0.29)
        for (let j = 0; j < 6; j++)
          for (let k = 0; k < 4; k++) {
            const z = 0.8 - j * 0.33
            bar(
              [0x1b4273, 0x225399, 0x306aab][(j + k) % 3],
              a * (0.41 + k * 0.34),
              1.51 - z * 0.3,
              z,
              0.325,
              0.045,
              0.318,
              0.29,
            )
            bar(
              0x80add2,
              a * (0.41 + k * 0.34),
              1.54 - z * 0.3,
              z,
              0.014,
              0.012,
              0.308,
              0.29,
            )
          }
        for (const edge of [0.21, 1.62])
          bar(silver, edge * a, 1.5, 0, 0.055, 0.08, 2.11, 0.29)
        bar(glow, 1.61 * a, 1.55, 0, 0.025, 0.035, 1.35, 0.29)
        for (const j of sides)
          bar(
            steel,
            a * 0.92,
            1.48 + j * 0.29,
            -j * 0.99,
            1.47,
            0.09,
            0.045,
            0.29,
          )
      }
    } else if (i === 19) {
      box(plate, 0, 0.96, 0, 1.97, 1.21, 1.97)
      bar(c, 0, 1.59, 0, 1.75, 0.05, 0.41)
    } else if (i === 15 || i === 5 || i === 18) {
      for (let j = 0; j < 4; j++)
        tube(
          j === 2 ? c : plate,
          0,
          0.64 + j * 0.32,
          0,
          1.44 - j * 0.21,
          0.29,
          1.44 - j * 0.21,
        )
      joint('base')
      if (i === 15) {
        bar(dark, 0, 2.26, 0, 0.16, 1.6, 0.15)
        box(plate, 0, 2.93, 0, 2.12, 0.72, 0.27, 0.41)
        bar(glow, 0, 2.98, 0.17, 1.86, 0.11, 0.07)
      } else
        for (let j = 0; j < 3; j++)
          bar(
            dark,
            0,
            1.91,
            0,
            i === 5 ? 1.4 : 1.93,
            0.22,
            0.17,
            0,
            (j * Math.PI) / 3,
          )
      joint('spin')
    } else {
      const h = i === 7 ? 2.16 : 1.15
      for (let j = 0; j < (i === 9 ? 4 : 3); j++) {
        const a = (j * Math.PI * 2) / (i === 9 ? 4 : 3) + 0.77,
          x = Math.cos(a) * 0.59,
          z = Math.sin(a) * 0.59
        tube(dark, x, 0.56 + h * 0.46, z, 0.77, h, 0.77)
        for (let b = 0; b < 4; b++)
          tube(b % 2 ? plate : c, x, 0.53 + h * 0.29 * b, z, 0.81, 0.14, 0.81)
        tube(black, x, 0.54 + h, z, 0.49, 0.1, 0.49)
        tube(i === 16 ? 0x68ffad : glow, x, 0.6 + h, z, 0.33, 0.09, 0.33)
      }
      if (i === 16)
        for (let j = 0; j < 2; j++)
          bar(0x54ff9b, 0, 2.09, 0, 0.32, 0.11, 1.52, 0, (j * Math.PI) / 2)
      if (i === 9)
        for (let j = -2; j <= 2; j++)
          box(j === 0 ? c : plate, j * 0.34, 1.85, 0, 0.3, 0.2, 1.62)
      if (i === 17 || i === 8)
        spike(plate, 0, 1.5, 0, 0.84, i === 17 ? 2.6 : 1.7, 0.84)
    }
  } else if (d.air) {
    // Twin intakes, swept strakes, tail stabilizers and recessed engine nozzles.
    for (const a of sides) {
      box(dark, a * 0.72, 0.03, -0.12, 1.57, 0.19, 0.76, 0, a * 0.51)
      box(plate, a * 0.85, 0.12, -0.22, 1.49, 0.087, 0.48, 0, a * 0.51)
      bar(c, a * 0.92, 0.18, -0.33, 1.28, 0.035, 0.09, 0, a * 0.51)
      box(dark, a * 0.52, 0.27, -0.87, 0.094, 0.67, 0.67, -0.57, 0, -a * 0.41)
      bar(c, a * 0.62, 0.57, -1.02, 0.09, 0.086, 0.42, -0.57, 0, -a * 0.41)
      box(steel, a * 0.54, -0.06, 0.26, 0.48, 0.42, 0.42)
      bar(black, a * 0.54, -0.02, 0.49, 0.36, 0.26, 0.048)
      for (let j = 0; j < 4; j++)
        bar(steel, a * 0.54, 0.06 - j * 0.06, 0.52, 0.32, 0.018, 0.055)
      for (let j = 0; j < 4; j++)
        tube(
          j % 2 ? steel : dark,
          a * 0.62,
          0.05,
          -1 - j * 0.09,
          0.49 - j * 0.027,
          0.085,
          0.49 - j * 0.027,
          Math.PI / 2,
        )
      tube(glow, a * 0.62, 0.05, -1.35, 0.29, 0.09, 0.29, Math.PI / 2)
      tube(0x99f6ff, a * 0.62, 0.05, -1.42, 0.165, 0.2, 0.165, Math.PI / 2)
      if (k > 1) box(plate, a * 0.93, -0.2, 0.25, 0.24, 0.3, 0.8, -0.08)
    }
    box(black, 0, 0.14, 0.88, 0.41, 0.24, 0.85, 0.22)
    box(0x47718a, 0, 0.36, 0.47, 0.36, 0.15, 0.52, 0.2)
    bar(glow, 0, 0.41, 0.66, 0.26, 0.04, 0.11)
    box(plate, 0, 0, 0, 0.72, 0.5, 2.12)
    box(black, 0, 0.27, 0.41, 0.47, 0.26, 0.76)
    for (const a of sides) {
      box(plate, a * 0.76, 0, -0.12, 1.36, 0.15, 0.56 + k * 0.11, 0, a * 0.48)
      tube(dark, a * 0.62, 0.05, -0.47, 0.44, 1.45, 0.44, Math.PI / 2)
      tube(glow, a * 0.62, 0.05, -1.21, 0.32, 0.08, 0.32, Math.PI / 2)
      bar(c, a * 1.18, 0.18, -0.41, 0.17, 0.38, 0.72, 0, a * 0.45, a * -0.51)
      if (k > 1) gun(a * 0.51, -0.19, 0.11, 0.85, 0.14)
    }
  } else if (d.line === 2 || i === 34) {
    for (const a of sides) {
      box(dark, a * 0.46, 0.33, 0.08, 0.39, 0.58, 0.41, -0.22)
      box(plate, a * 0.46, 0.57, 0.24, 0.49, 0.52, 0.34, -0.22)
      box(black, a * 0.46, 0.15, 0.18, 0.55, 0.31, 0.91)
      tube(steel, a * 0.46, 0.77, 0, 0.43, 0.47, 0.43, 0, 0, 1.57)
      box(steel, a * 0.46, 1.03, 0, 0.32, 0.65, 0.33, 0.28)
      for (const b of sides) {
        bar(steel, a * 0.46 + b * 0.13, 0.47, 0.47, 0.048, 0.48, 0.07, -0.18)
        box(dark, a * 0.46 + b * 0.13, 0.19, 0.63, 0.19, 0.24, 0.32, -0.36)
      }
      tube(c, a * 0.46, 0.78, 0, 0.27, 0.54, 0.27, 0, 0, 1.57)
      tube(black, a * 0.71, 0.76, 0, 0.38, 0.16, 0.38, 0, 0, Math.PI / 2)
      tube(glow, a * 0.805, 0.76, 0, 0.23, 0.05, 0.23, 0, 0, Math.PI / 2)
      for (let n = 0; n < 3; n++)
        bar(
          n === 1 ? c : dark,
          a * 0.46,
          0.43 + n * 0.105,
          0.46,
          0.4,
          0.06,
          0.08,
          -0.32,
        )
      bar(steel, a * 0.48, 0.88, -0.21, 0.13, 0.81, 0.13, 0.24)
      joint(a < 0 ? 'left' : 'right')
    }
    tube(black, 0, 1.33, 0, 0.83, 0.61, 0.83)
    box(plate, 0, 1.79, 0, 1.21, 0.83, 0.93)
    box(dark, 0, 2.23, 0.23, 0.67, 0.51, 0.61)
    // Recessed optical canopy, helmet brow, shoulder cooling packs and rear reactors.
    box(black, 0, 2.37, 0.21, 0.86, 0.45, 0.87, -0.24)
    box(plate, 0, 2.63, 0.02, 0.82, 0.22, 0.77, -0.24)
    box(0x104161, 0, 2.49, 0.52, 0.6, 0.22, 0.5, -0.54)
    bar(0x78eaff, 0, 2.56, 0.67, 0.49, 0.075, 0.28, -0.54)
    bar(glow, 0, 2.36, 0.7, 0.56, 0.09, 0.05)
    for (const a of sides) {
      box(steel, a * 0.4, 2.41, 0.36, 0.13, 0.32, 0.74, -0.34, 0, a * 0.18)
      box(dark, a * 0.49, 2.29, -0.53, 0.53, 0.98, 0.57, -0.2)
      tube(black, a * 0.5, 2.86, -0.65, 0.46, 0.39, 0.46)
      tube(c, a * 0.5, 3.065, -0.65, 0.39, 0.06, 0.39)
      tube(black, a * 0.5, 3.11, -0.65, 0.28, 0.07, 0.28)
      for (let n = 0; n < 3; n++)
        box(
          n === 1 ? c : plate,
          a * (1.15 + 0.08 * n),
          2.27 - n * 0.17,
          -0.15,
          0.27,
          0.18,
          1.01,
          0,
          0,
          -a * 0.28,
        )
      bar(silver, a * 1.02, 1.73, 0.58, 0.09, 0.72, 0.11, 0.09)
      box(black, a * 0.84, 1.32, 1.03 + k * 0.14, 0.45, 0.42, 0.39)
      for (let n = 0; n < 3; n++)
        bar(
          n === 1 ? glow : steel,
          a * 0.84,
          1.55,
          0.9 + k * 0.14 + n * 0.13,
          0.39,
          0.055,
          0.06,
        )
      if (i === 34 || i === 20) {
        box(plate, a * 1.18, 2.7, -0.09, 0.51, 0.67, 1.41, -0.19)
        for (let j = 0; j < 4; j++)
          bar(
            j === 0 ? c : dark,
            a * 1.18,
            3.02 + j * 0.048,
            0.31 - j * 0.24,
            0.43,
            0.11,
            0.14,
            -0.2,
          )
      }
    }
    for (const a of sides) {
      // Articulated gun cradle, sensor vanes and segmented shoulder guards.
      tube(dark, a * 0.82, 1.42, 0.28, 0.47, 0.81, 0.47, Math.PI / 2)
      for (let j = 0; j < 3; j++) {
        tube(
          steel,
          a * 0.83,
          1.38,
          0.27 + 0.15 * j,
          0.49,
          0.071,
          0.49,
          Math.PI / 2,
        )
        box(
          j === 0 ? c : plate,
          a * (0.29 + 0.065 * j),
          1.51 + 0.18 * j,
          0.51,
          0.42,
          0.18,
          0.21,
          0,
          0,
          a * 0.3,
        )
      }
      bar(black, a * 0.27, 2.53, 0.08, 0.052, 0.6, 0.045, 0, 0, -a * 0.22)
      bar(glow, a * 0.33, 2.84, 0.08, 0.045, 0.08, 0.045)
      box(dark, a * 0.95, 2.13, -0.23, 0.55, 0.5, 0.79, -0.26)
      for (let j = 0; j < 4; j++)
        tube(
          black,
          a * (0.76 + 0.17 * (j % 2)),
          2.16 + 0.16 * Math.floor(j / 2),
          0.23,
          0.13,
          0.12,
          0.13,
          Math.PI / 2,
        )
      for (let j = 0; j < 3; j++)
        box(
          j === 1 ? c : plate,
          a * 1.16,
          1.84 + j * 0.2,
          0,
          0.16,
          0.24,
          0.75,
          0,
          0,
          a * 0.39,
        )
      box(dark, a * 0.81, 1.49, 0.09, 0.43, 1.18, 0.48)
      box(
        plate,
        a * 0.86,
        2,
        0,
        0.61,
        0.68,
        0.94,
        0,
        0,
        a * (f === 1 ? -0.5 : 0.1),
      )
      bar(c, a * 0.88, 2.36, 0.02, 0.21, 0.04, 0.77)
      vent(a * 0.86, 2.39, -0.15, 0.32)
      if (k >= 3 || f === 1) pod(a * 0.75, 2.55, -0.25)
      gun(a * 0.84, 1.24, 0.23, 0.76 + k * 0.14, 0.3)
      if (f === 3 || f === 2)
        spike(plate, a * 1.2, 1.8, -0.4, 0.36, 1.65, 0.56, -0.48, 0, -a * 0.38)
    }
  } else {
    // Track shoes, bolt heads and segmented fenders.
    if (d.line !== 0)
      for (const a of sides) {
        for (let j = 0; j < 10; j++) {
          const z = j * 0.213 - 0.96
          bar(j % 2 ? dark : steel, a * 0.985, 0.32, z, 0.073, 0.51, 0.146)
          bar(steel, a * 0.75, 0.52, z, 0.52, 0.11, 0.057)
        }
        for (let j = 0; j < 4; j++) {
          box(
            j === 2 ? c : plate,
            a * 1.02,
            0.64,
            j * 0.51 - 0.77,
            0.15,
            0.43,
            0.46,
            0,
            0,
            -a * 0.16,
          )
          tube(
            black,
            a * 1.1,
            0.66,
            j * 0.51 - 0.77,
            0.12,
            0.048,
            0.12,
            0,
            0,
            1.57,
          )
        }
        box(dark, a * 0.79, 1, -0.68, 0.49, 0.3, 0.64)
        vent(a * 0.79, 1.17, -0.68, 0.37)
        bar(glow, a * 0.79, 0.74, 1.17, 0.28, 0.054, 0.065)
      }
    const siege = d.line === 4
    for (const a of sides) {
      box(black, a * 0.75, 0.38, 0, 0.43, 0.6, 2.18)
      for (let j = -2; j <= 2; j++)
        tube(steel, a * 0.91, 0.36, j * 0.39, 0.34, 0.16, 0.34, 0, 0, 1.57)
      box(plate, a * 0.75, 0.72, 0, 0.51, 0.21, 2.23)
      bar(c, a * 0.75, 0.85, 0.58, 0.41, 0.05, 0.22)
      vent(a * 0.75, 0.86, -0.59, 0.38)
    }
    box(dark, 0, 0.68, 0, 1.39, 0.69, 1.96)
    box(plate, 0, 0.92, 0.52, 1.19, 0.31, 0.93, -0.2)
    if (d.line === 1 || siege) {
      joint('tracks')
      tube(black, 0, 1.04, 0, 1.53, 0.3, 1.53)
      for (const a of sides) {
        box(
          plate,
          a * 0.56,
          1.3,
          0.03,
          0.39,
          0.44,
          1.25,
          0,
          a * 0.11,
          -a * 0.15,
        )
        bar(c, a * 0.55, 1.54, 0.15, 0.15, 0.034, 0.75, 0, a * 0.11)
        for (let j = 0; j < 3; j++)
          bar(black, a * 0.6, 1.34, 0.7 - j * 0.24, 0.25, 0.13, 0.094)
      }
      tube(dark, -0.21, 1.57, -0.23, 0.58, 0.25, 0.58)
      tube(steel, -0.21, 1.72, -0.23, 0.43, 0.078, 0.43)
      box(black, 0.24, 1.68, 0.16, 0.29, 0.32, 0.44)
      bar(glow, 0.24, 1.73, 0.4, 0.22, 0.067, 0.028)
      bar(steel, -0.56, 1.86, -0.54, 0.036, 1.05, 0.036)
      tube(glow, -0.56, 2.4, -0.54, 0.06, 0.1, 0.06)
    }
    box(dark, 0, 1.19, 0, 1.16, 0.51, 1.2)
    box(c, 0, 1.45, 0, 0.74, 0.05, 0.65)
    if (i === 0 || d.gun === 'repair')
      for (const a of sides)
        bar(0x70ffb6, 0, 1.52, 0, 0.57, 0.05, 0.15, 0, a * 0.785)
    else if (d.gun === 'missile' || d.gun === 'intercept')
      for (const a of sides) pod(a * 0.39, 1.48, 0)
    else
      for (let j = 0; j < (k % 3) + 1; j++)
        gun(
          (j - (k % 3) * 0.5) * 0.32,
          1.23,
          0.5,
          siege ? 2.34 : 1 + k * 0.12,
          0.19,
        )
  }
  if (!d.b) {
    if (i === 0)
      for (const a of sides) {
        bar(steel, a * 0.52, 1.49, 0.52, 0.13, 0.15, 1.46, -0.48)
        bar(c, a * 0.52, 1.85, 1.15, 0.19, 0.19, 0.42)
      }
    if (i === 1 || i === 21 || i === 31) {
      const h = d.air ? 0.48 : 1.92
      tube(black, 0, h, 0, 0.14, 1.24, 0.14)
      tube(plate, 0, h + 0.59, 0, 1.29, 0.24, 1.29)
      tube(c, 0, h + 0.74, 0, 0.8, 0.09, 0.8)
    }
    if (d.gun === 'flak')
      for (const a of sides) {
        const h = d.air ? 0.27 : 1.7
        for (let j = 0; j < 2; j++)
          tube(steel, a * (0.6 + j * 0.24), h, 0.64, 0.15, 1.67, 0.15, -0.84)
      }
    if (d.gun === 'shield' || i === 12)
      for (const a of sides) {
        box(plate, a * 0.96, 1, 0, 0.39, 0.87, 2.2)
        bar(c, a * 0.96, 1.46, 0, 0.22, 0.03, 1.63)
      }
    if (d.gun === 'mortar') {
      tube(black, 0, 2, 0.18, 0.54, 2.42, 0.54, 0.69)
      tube(plate, 0, 2.35, 0.47, 0.63, 0.73, 0.63, 0.69)
      tube(c, 0, 2.76, 0.8, 0.57, 0.13, 0.57, 0.69)
    }
    if (i === 34 || i === 20 || i === 19)
      for (const a of sides) {
        box(plate, a * 1.07, 1.58, 0.49, 0.59, 1.35, 0.54, 0, 0, a * 0.22)
        bar(glow, a * 1.07, 1.67, 0.81, 0.23, 0.72, 0.065, 0, 0, a * 0.22)
        if (i === 34)
          tube(steel, a * 0.65, 2.81, -0.39, 0.32, 1.58, 0.32, -0.31)
      }
    if (d.air)
      for (const a of sides) {
        if (k >= 3)
          box(plate, a * 1.31, 0.08, -0.36, 0.69, 0.28, 1.35, 0, a * 0.44)
        if (k === 4 || k === 6) pod(a * 0.97, 0, 0.27)
        if (k === 5) bar(0x55ff91, 0, 0.56, 0.06, 0.18, 0.08, 0.73, 0, a * 0.79)
      }
    if (f === 1 && d.line !== 2)
      for (const a of sides)
        spike(
          plate,
          a * 0.76,
          d.air ? 0.46 : 1.21,
          -0.81,
          0.29,
          1.51,
          0.54,
          -0.72,
          0,
          -a * 0.21,
        )
    if (f === 2 && !d.air)
      for (const a of sides) tube(c, a * 0.76, 1.03, -0.79, 0.44, 0.27, 0.44)
    if (f === 3 && !d.air && d.line !== 2)
      for (const a of sides)
        for (let j = 0; j < 3; j++)
          spike(
            plate,
            a * 1.02,
            0.65,
            j * 0.61 - 0.6,
            0.48,
            1.13,
            0.45,
            -0.39,
            0,
            -a * 0.86,
          )
  }
  if (pos.length) joint('hull')
  templates.set(d, root)
  return root.clone()
}
