import {assemble} from './assemblies.js'
import {foundry,finishPart} from './foundry.js'
import {optics} from "./optics.js"
import {rigs} from "./rigs.js"
import {greaves,livery} from './insignia.js'
import {outfit} from './outfit.js'
import {hardware} from './hardware.js'
import {groundframe} from './groundframes.js'
import {facility} from './facility.js'
import { airframe } from './airframes.js'
import { doctrines } from './architecture.js'
import * as T from './assets/three.js'
import {biodome} from './biodome.js'
import { factions, BIODOME } from './catalog.js'
// Parts are baked into vertex-colored meshes per moving joint. All copies share the buffers.

const detailed = new Map(), tactical = new Map()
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
// Tapered armor has a setback leading edge and a raked upper surface.
function wedge(){
  const g=slab()
  const a=g.attributes.position
  for(let n=0;n<a.count;n++){
    const y=a.getY(n)+.5,z=a.getZ(n)+.5
    a.setXYZ(n,a.getX(n)*(1-.28*z-.18*y),a.getY(n)*(1-.28*z),a.getZ(n)-y*.21)
  }
  g.computeVertexNormals()
  return g
}
shapes.push(wedge(),new T.SphereGeometry(.5,14,8))
// The building kit uses circular collars with open centers, narrow pipework,
// tapered bulkheads and smoothly wound ceramic fins.
const pipe=new T.CylinderGeometry(.5,.5,1,8)
const hoop=new T.TorusGeometry(.446,.054,6,32).rotateX(Math.PI/2)
const coarse=new T.TorusGeometry(.446,.054,4,16).rotateX(Math.PI/2)
const bell=new T.CylinderGeometry(.325,.5,1,18)
const bridge=new T.CylinderGeometry(.5,.32,1,16)
const sphere=new T.SphereGeometry(.5,10,6)
const round=new T.CylinderGeometry(.487,.5,1,20)
const smooth=new T.IcosahedronGeometry(.566,1)
export function model(d,close=true,biome='Desert') {
  const templates=close?detailed:tactical
  if(d.b&&d.i===BIODOME){
    const key=biome+'-'+d.f
    if(!templates.has(key))templates.set(key,biodome(d,close,biome))
    return templates.get(key).clone()
  }
  let finish=[],serial=0
  if (templates.has(d)) return templates.get(d).clone()
  const root = new T.Group()
  const { i, f } = d,
    c = factions[f].color,
    plate = d.b
      ? doctrines[f].paint
      : [0xb6a282, 0x584a52, 0xd3e6ed, 0x657453][f]
  const glow = new T.Color(c).multiplyScalar(2.7)
  let pos = [],
    norm = [],
    colors = [],
    uv = []
  const v = new T.Vector3(),
    m = new T.Matrix4(),
    n = new T.Matrix3()
  function part(type, col, x, y, z, w, h, l, rx = 0, ry = 0, rz = 0) {
    const shape=type===7?(close?hoop:coarse):type===8?bell:type===9?bridge:
      d.b&&type===1&&w<.12?pipe:d.b&&type===6&&!close?sphere:
      close&&type===1&&w>.125?round:type===4&&(!d.b||close)?smooth:shapes[type]
    const { attributes: a, index } = shape
    const kind=col===0xf6f5dd?5:col===glow?1:col===black||col===dark?2:col===steel||col===silver?3:col===0x184067||col===0x153651||col===0x12496a?4:0
    serial++
    const color = new T.Color(col)
    m.makeRotationFromEuler(new T.Euler(rx, ry, rz))
      .scale(v.set(w, h, l))
      .setPosition(x, y, z)
    n.getNormalMatrix(m)
    for (let j = 0; j < (index?.count || a.position.count); j++) {
      const k = index ? index.getX(j) : j
      v.fromBufferAttribute(a.position, k).applyMatrix4(m)
      pos.push(v.x, v.y, v.z)
      const py = v.y
      v.fromBufferAttribute(a.normal, k).applyMatrix3(n).normalize()
      norm.push(v.x, v.y, v.z)
      finishPart(a,k,type,serial+i*17+f*23,f*(d.b?21:35)+i,w,h,l,kind,uv,finish)
      // Recessed underplates are darker. Leave emissive panels untinted.
      const fade=col===glow?1:d.b?Math.min(1,.54+.27*Math.min(1.25,Math.max(0,py))+.2*v.y+.08*Math.abs(v.x)):Math.min(1,.69+.18*Math.max(0,py+(d.air?.6:0))+.15*Math.max(0,v.y))
      colors.push(color.r*fade, color.g*fade, color.b*fade)
    }
  }
  const box = (...a) => part(0, ...a),
    tube = (...a) => part(1, ...a),
    bar = (...a) => part(2, ...a),
    spike = (...a) => part(3, ...a)
  function joint(name) {
    if(!d.b)assemble(d,name,{bar,box,tube,spike,part,plate,c,glow,dark,steel,silver,black},close)
    const g = new T.BufferGeometry()
    for (const [k, a] of Object.entries({
      position: pos,
      normal: norm,
      color: colors,
    }))
      g.setAttribute(k, new T.Float32BufferAttribute(a, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    uv = []
    g.setAttribute('finish',new T.Float32BufferAttribute(finish,4))
    finish=[]
    const mesh = new T.Mesh(g,foundry(!!d.b))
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
    facility(d,{part,bar,box,spike,tube,joint,plate,c,glow,steel,black,dark,silver},close)
    if(pos.length)joint('hull')
    templates.set(d,root)
    return root.clone()
  }
  if (d.air) {

    airframe(d, {
      box,
      tube,
      spike,
      bar,
      part,
      gun,
      joint,
      plate,
      glow,
      c,
      black,
      dark,
      steel,
      silver,
    })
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
      greaves(d,a,{box,bar,tube,spike,part,plate,c,glow,dark,black,steel})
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
    groundframe(d,{box,bar,tube,part,spike,gun,pod,joint,vent,plate,glow,c,black,dark,steel,silver})
  }
  if (!d.b && !d.air && (d.line===2||i===34)) {
    if (i === 0)
      for (const a of sides) {
        bar(steel, a * 0.52, 1.49, 0.52, 0.13, 0.15, 1.46, -0.48)
        bar(c, a * 0.52, 1.85, 1.15, 0.19, 0.19, 0.42)
      }
    if (i === 1 || i === 31) {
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
  optics(d,{box,bar,tube,spike,part,plate,c,glow,black,dark,steel,silver})
  rigs(d,{box,bar,tube,spike,part,plate,c,glow,black,dark,steel,silver})
  livery(d,{box,bar,tube,spike,part,plate,glow,c,black,dark,steel,silver})
  hardware(d,{box,bar,tube,spike,part,plate,glow,c,black,dark,steel,silver})
  outfit(d,{box,bar,tube,spike,part,plate,glow,c,black,dark,steel,silver})
  if (pos.length) joint('hull')
  templates.set(d, root)
  return root.clone()
}
