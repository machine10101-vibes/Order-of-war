import * as T from './assets/three.js'
import { model } from './models.js'
import { height, veins, clamp, is, dist } from './battle.js'
import { factions } from './catalog.js'
const tilt = 0.768,
  side = Math.sqrt(1 - tilt * tilt),
  tau = Math.PI * 2
const $ = (id) => document.getElementById(id)
const c = $('overlay').getContext('2d'),
  map = $('map').getContext('2d')
import { dustMap } from './surfaces.js'
const gold = '#ffce56',
  blue = '#7eecff',
  red = '#ff634f'
function ring(ctx, x, y, r, color, width = 1, fill = false) {
  ctx.beginPath()
  ctx.ellipse(x, y, r, r * tilt, 0, 0, tau)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
  if (fill) {
    ctx.fillStyle = color + '22'
    ctx.fill()
  }
}
function line(a, b, color, w = 1) {
  c.beginPath()
  c.moveTo(...a)
  c.lineTo(...b)
  c.strokeStyle = color
  c.lineWidth = w
  c.stroke()
}
function glow(x, y, r, col) {
  let g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, '#fffddd')
  g.addColorStop(0.21, col)
  g.addColorStop(1, col + '00')
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}
export class View {
  constructor(pref) {
    this.pref = pref
    this.scene = new T.Scene()
    this.camera = new T.OrthographicCamera(-50, 50, 30, -30, 0.5, 600)
    const renderer = (this.renderer = new T.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    }))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFSoftShadowMap
    $('world').replaceChildren(renderer.domElement)
    this.scene.background = new T.Color(0x161719)
    const sun = (this.sun = new T.DirectionalLight(0xffebce, 2.84))
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, {
      left: -59,
      right: 59,
      top: 59,
      bottom: -59,
      near: 1,
      far: 310,
    })
    sun.shadow.normalBias = 0.045
    sun.shadow.bias = -0.00022
    this.scene.add(
      sun,
      sun.target,
      new T.HemisphereLight(0xfff7e5, 0xa39a9d, 1.59),
    )
    const tex = (this.tex = new T.TextureLoader().load('./assets/ground.webp'))
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 8
    let plane = new T.PlaneGeometry(206, 206, 156, 156)
      .rotateX(-Math.PI / 2)
      .translate(90, 0, 90)
    let attr = plane.attributes.position
    for (let i = 0; i < attr.count; i++)
      attr.setY(i, height(attr.getX(i), attr.getZ(i)))
    plane.computeVertexNormals()
    const floor = new T.Mesh(
      plane,
      new T.MeshStandardMaterial({
        map: tex,
        bumpMap: dustMap(),
        bumpScale: 0.19,
        roughness: 1,
        color: 0xd9dadb,
      }),
    )
    floor.receiveShadow = true
    this.scene.add(floor)
    let seed = 76
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const rocks = new T.InstancedMesh(
      new T.DodecahedronGeometry(),
      new T.MeshStandardMaterial({ map: tex, flatShading: true }),
      2100,
    )
    const obj = new T.Object3D()
    for (let j = 0; j < 2100; j++) {
      let x = rand() * 196 - 8,
        z = rand() * 196 - 8
      const h = height(x, z),
        s =
          (rand() ** 3 + 0.23) *
          (Math.min(x, z, 180 - x, 180 - z) < 8 ? 2.6 : h > 2.45 ? 1.22 : 0.24)
      obj.position.set(x, h - 0.28 * s, z)
      obj.rotation.set(rand(), rand() * 4, rand())
      obj.scale.set(s * 1.5, s * 0.83, s)
      obj.updateMatrix()
      rocks.setMatrixAt(j, obj.matrix)
      rocks.setColorAt(
        j,
        new T.Color(0xa7998a).multiplyScalar(rand() * 0.85 + 0.43),
      )
    }
    rocks.receiveShadow = rocks.castShadow = true
    this.scene.add(rocks)
    this.fog = document.createElement('canvas')
    this.fog.width = this.fog.height = 540
    this.models = new Map()
    this.reset()
  }
  reset() {
    for (const m of this.models.values()) this.scene.remove(m)
    this.models.clear()
    this.x = 36
    this.z = 143
    this.span = innerWidth > innerHeight ? 48 : 66
    this.resize()
  }
  resize() {
    const w = (this.w = innerWidth),
      h = (this.h = innerHeight),
      r = Math.min(
        devicePixelRatio,
        this.pref.quality,
        Math.sqrt(4800000 / (w * h)),
      )
    this.renderer.setPixelRatio(r)
    this.renderer.setSize(w, h, false)
    this.renderer.shadowMap.enabled = this.pref.quality > 1
    $('overlay').width = w * r
    $('overlay').height = h * r
    c.setTransform(r, 0, 0, r, 0, 0)
    this.moveto(this.x, this.z)
  }
  moveto(x, z) {
    this.x = clamp(x)
    this.z = clamp(z)
    const w = this.w,
      h = this.h,
      cam = this.camera,
      s = (this.s = Math.min(h / this.span, w / Math.min(46, this.span * 0.86)))
    cam.left = -w / (2 * s)
    cam.right = -cam.left
    cam.top = h / (2 * s)
    cam.bottom = -cam.top
    cam.position.set(this.x, 200 * tilt, this.z + 200 * side)
    cam.lookAt(this.x, 0, this.z)
    cam.updateProjectionMatrix()
    this.sun.position.set(this.x - 64, 96, this.z - 51)
    this.sun.target.position.set(this.x, 0, this.z)
  }
  zoom(r) {
    this.span = clamp(this.span * r, 19, 142)
    this.moveto(this.x, this.z)
  }
  project(p, y = 0) {
    return [
      this.w / 2 + (p.x - this.x) * this.s,
      this.h / 2 +
        ((p.z - this.z) * tilt - (height(p.x, p.z) + y) * side) * this.s,
    ]
  }
  point(x, y) {
    const X = this.x + (x - this.w / 2) / this.s,
      Z = this.z + (y - this.h / 2) / this.s / tilt
    let z = Z
    for (let i = 0; i < 4; i++) z = Z + (height(X, z) * side) / tilt
    return { x: X, z }
  }
  pick(game, x, y) {
    let best = 1,
      id
    for (const u of game.all) {
      if (!u.visible) continue
      const [a, b] = this.project(u, u.d.air ? 4 : u.d.r * 0.84)
      const q = Math.hypot(x - a, y - b) / Math.max(15, u.d.r * this.s * 1.33)
      if (q < best) {
        id = u
        best = q
      }
    }
    return id
  }
  render(game, selection, place, pointer, drag) {
    const { s, w, h } = this
    for (const [u, m] of this.models)
      if (u.hp <= 0 || !game.all.includes(u)) {
        this.scene.remove(m)
        this.models.delete(u)
      }
    for (const u of game.all) {
      const d = u.d
      let m = this.models.get(u)
      if (!u.visible) {
        if (m) m.visible = false
        continue
      }
      if (!m) {
        m = model(d)
        this.models.set(u, m)
        this.scene.add(m)
      }
      m.visible = true
      const y =
        height(u.x, u.z) +
        (d.air ? 4 + Math.sin(game.clock * 3 + u.id) * 0.18 : 0)
      m.position.set(u.x, y, u.z)
      m.scale.set(d.r, d.r * (u.site?.p || 1), d.r)
      m.rotation.y = d.b ? 0 : u.angle
      for (const j of m.children) {
        if (j.name === 'turret') j.rotation.y = u.angle
        if (j.name === 'spin') j.rotation.y = game.clock * 1.5
        if (j.name === 'left' || j.name === 'right') {
          let t = Math.sin(u.walk * 1.94) * (j.name === 'left' ? 1 : -1)
          j.position.z = t * 0.32
          j.position.y = Math.max(0, t) * 0.21
        }
      }
    }
    this.renderer.render(this.scene, this.camera)
    c.clearRect(0, 0, w, h)
    const fog = this.fog.getContext('2d')
    fog.setTransform(3, 0, 0, 3, 0, 0)
    fog.fillStyle = '#090e15'
    fog.fillRect(0, 0, 180, 180)
    fog.globalCompositeOperation = 'destination-out'
    for (const u of game.teams[0].army) {
      const r = u.d.vision,
        g = fog.createRadialGradient(u.x, u.z, r * 0.74, u.x, u.z, r)
      g.addColorStop(0, 'black')
      g.addColorStop(1, 'transparent')
      fog.fillStyle = g
      fog.fillRect(u.x - r, u.z - r, r * 2, r * 2)
    }
    fog.globalCompositeOperation = 'source-over'
    const left = w / 2 - this.x * s,
      top = h / 2 - this.z * s * tilt
    c.globalAlpha = 0.66
    c.drawImage(this.fog, left, top, s * 180, s * 180 * tilt)
    c.globalAlpha = 1
    c.strokeStyle = '#ffc46488'
    c.strokeRect(left, top, s * 180, s * 180 * tilt)
    for (const p of veins) {
      if (game.all.some((u) => u.visible && is(u, 5) && dist(u, p) < 3))
        continue
      const [x, y] = this.project(p)
      ring(c, x, y, s * 1.55, blue, 1, true)
      for (let i = 0; i < 7; i++)
        glow(
          x + Math.sin(i * 8) * s * 0.85,
          y + Math.cos(i * 3) * s * 0.5,
          s * 0.43,
          '#31caef',
        )
    }
    for (const p of game.scrap) {
      if (!game.teams[0].army.some((u) => dist(u, p) < u.d.vision)) continue
      const [x, y] = this.project(p)
      ring(c, x, y, s * p.r, '#272324', 2, true)
      c.fillStyle = '#3a3029'
      for (let i = 0; i < 10; i++)
        c.fillRect(
          x + Math.cos(i * 6.9) * s * 0.6,
          y + Math.sin(i * 3) * s * 0.6,
          s * 0.4,
          s * 0.29,
        )
    }
    for (const u of game.all) {
      if (!u.visible) continue
      const d = u.d,
        [x, y] = this.project(u, d.air ? 4 : 0),
        sel = selection.includes(u),
        col = u.t ? red : gold
      const r = d.r * s
      if (sel) {
        ring(c, x, y, r * 1.48, col, 2)
        if (d.range && selection.length === 1)
          ring(c, x, y, s * d.range, '#ffe5a345')
        let start = [x, y]
        for (const o of u.rally ? [u.rally] : u.orders) {
          const end = this.project(o.target?.visible ? o.target : o)
          c.setLineDash([6, 6])
          line(start, end, '#ffec92b0', 1.5)
          c.setLineDash([])
          ring(c, ...end, 5, gold, 2)
          start = end
        }
      }
      if (place && (is(u, 20) || d.gun === 'build') && !u.t)
        ring(c, x, y, s * (is(u, 20) ? 32 : 19), gold, 1, true)
      const Y = y - r * (d.b ? 1.8 : 2.2) - 5
      if (u.t || sel || this.pref.health || game.clock - u.hurt < 4 || u.site) {
        const width = clamp(r * 1.9, 21, 92)
        c.fillStyle = '#0b0c0e'
        c.fillRect(x - width / 2 - 1, Y - 1, width + 2, 6)
        c.fillStyle = u.site ? blue : u.t ? red : '#91d76c'
        c.fillRect(x - width / 2, Y, width * (u.site?.p ?? u.hp / d.hp), 4)
      }
      if ((is(u, 20) || is(u, 0)) && this.span < 77) {
        c.font = '14px Raj'
        c.textAlign = 'center'
        const labelY = y + r * 1.22 + 10
        c.fillStyle = '#101317de'
        c.fillRect(x - 50, labelY - 14, 100, 20)
        c.fillStyle = col
        c.fillText(is(u, 20) ? 'NEXUS' : 'ASSEMBLY BAY', x, labelY)
      }
      if (u.site) {
        const a = this.project(u, d.r * u.site.p * 2.4)
        ring(c, ...a, r * 1.22, blue, 1.5, true)
      }
    }
    if (place && pointer) {
      const p = this.point(...pointer),
        err = game.siteError(0, place, p)
      ring(c, ...pointer, place.r * s, err ? red : '#68ff9d', 3, true)
      if (place.range) ring(c, ...pointer, place.range * s, '#fff7')
    }
    for (const q of game.shots) {
      if (!q.u.visible && !q.v.visible) continue
      const t = 1 - q.life / q.time,
        arc = ['missile', 'mortar'].includes(q.g)
          ? Math.sin(t * Math.PI) * 6
          : 0
      const a = this.project(q.u, q.u.d.air ? 4 : q.u.d.r * 1.3)
      const b = this.project(
        q,
        arc + (q.u.d.air ? 4 : 1.3) * (1 - t) + (q.v.d.air ? 4 : 1.3) * t,
      )
      let col = factions[q.u.d.f].color
      if (q.time < 0.15) {
        line(a, b, col, 3)
        line(a, b, 'white', 1)
      } else
        line(
          [b[0] + (a[0] - b[0]) * 0.14, b[1] + (a[1] - b[1]) * 0.14],
          b,
          '#ffe6ab99',
          2,
        )
      glow(...b, s * 0.7, col)
    }
    for (const f of game.fx) {
      const [x, y] = this.project(f),
        t = 1 - f.life / f.time,
        R = s * f.r * (f.kind === 'blast' ? 3 : 0.9)
      c.globalAlpha = 1 - t
      if (f.kind === 'blast')
        for (let j = 0; j < 16; j++)
          glow(
            x + Math.cos(j * 7) * t * R,
            y + Math.sin(j * 7) * t * R - t * s,
            R * 0.35,
            '#ff691c',
          )
      glow(
        x,
        y,
        R * (0.4 + t),
        ['salvage', 'intercept'].includes(f.kind) ? blue : '#ff8a25',
      )
      c.globalAlpha = 1
    }
    if (drag?.box) {
      const { x, y, X, Y } = drag
      c.fillStyle = '#ffca4222'
      c.fillRect(x, y, X - x, Y - y)
      c.strokeStyle = gold
      c.strokeRect(x, y, X - x, Y - y)
    }
    map.setTransform(380 / 180, 0, 0, 380 / 180, 0, 0)
    if (this.tex.image) map.drawImage(this.tex.image, -13, -13, 206, 206)
    map.globalAlpha = 0.63
    map.drawImage(this.fog, 0, 0, 180, 180)
    map.globalAlpha = 1
    for (const u of [...veins, ...game.all]) {
      if (u.visible === false) continue
      const r = u.d?.b ? 2.5 : 1.6
      map.fillStyle = !u.d ? blue : u.t ? red : gold
      map.fillRect(u.x - r, u.z - r, r * 2, r * 2)
    }
    map.strokeStyle = red
    map.strokeRect(142, 26, 12, 12)
    map.strokeStyle = 'white'
    map.strokeRect(-left / s, -top / s / tilt, w / s, h / s / tilt)
  }
}
