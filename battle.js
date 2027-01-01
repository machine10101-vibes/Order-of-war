import { maps } from './maps.js'
import { books } from './catalog.js'
export const size = 180,
  clamp = (x, a = 0, b = size) => Math.min(b, Math.max(a, x))
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const ready = (u) => u.hp > 0 && !u.site
export const factory = (u) => u.d.b && u.d.i < 5
export const is = (u, i) => u.d.b && u.d.i === i
const point = (x, z) => ({ x: clamp(x, 2, 178), z: clamp(z, 2, 178) })
function nearest(list, u, range, valid) {
  let best = null
  for (const v of list) {
    if (Math.abs(u.x - v.x) > range || Math.abs(u.z - v.z) > range || !valid(v))
      continue
    let d = dist(u, v)
    if (d <= range) {
      range = d
      best = v
    }
  }
  return best
}
function canHit(a, b, height) {
  const g = a.d.gun
  if (g === 'flak') return b.d.air
  if (b.d.air) return ['pulse', 'missile', 'rail', 'plasma'].includes(g)
  if (a.d.air || ['missile', 'mortar'].includes(g)) return true
  const y = height(a.x, a.z) + 2,
    h = height(b.x, b.z) + 1.5
  for (let t = 0.15; t < 1; t += 0.14)
    if (height(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) > y + (h - y) * t)
      return false
  return true
}
export class Battle {
  constructor(
    f = 0,
    rival = 1,
    level = 1,
    seed = Math.ceil(Math.random() * 2147483646),
    mapId = 0,
  ) {
    this.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    this.map = maps[mapId] ?? maps[0]
    this.relays = this.map.relays.map((p) => ({
      ...p,
      owner: null,
      influence: 0,
    }))
    this.level = level
    this.clock = 0
    this.id = 0
    this.all = []
    this.shots = []
    this.fx = []
    this.scrap = []
    this.end = null
    this.nextWave = [135, 85, 52][level]
    this.brain = 4
    this.wave = 0
    this.aiStep = 0
    this.teams = [f, rival].map((f) => ({
      f,
      book: books[f],
      m: 950,
      e: 1450,
      mi: 12,
      ei: 26,
      cap: 2400,
      kills: 0,
      trained: 0,
      built: 0,
      salvaged: 0,
      captured: 0,
      intercepted: 0,
      scanAt: 0,
      pulse: null,
    }))
    this.teams.forEach((s, t) => {
      const spawn = (d, x, z) =>
        this.add(t, d, t ? 180 - x : x, t ? 180 - z : z)
      const { core, buildings: b, units: u } = s.book
      s.core = spawn(core, 32, 148)
      spawn(b[0], 44, 146)
      spawn(b[6], 23, 153)
      spawn(b[5], 24, 134)
      spawn(u[0], 32, 139)
      spawn(u[16], 39, 135)
      spawn(u[16], 43, 137)
      spawn(u[7], 47, 139)
      spawn(u[1], 50, 133)
    })
    this.refresh()
  }
  add(t, d, x, z) {
    let u = {
      id: ++this.id,
      t,
      d,
      x,
      z,
      hp: d.hp,
      orders: [],
      queue: [],
      cool: 0,
      angle: t ? -Math.PI / 4 : Math.PI * 0.75,
      walk: 0,
      visible: t === 0,
    }
    this.all.push(u)
    return u
  }
  refresh() {
    for (let t = 0; t < 2; t++) {
      const s = this.teams[t]
      s.army = this.all.filter((u) => u.t === t && ready(u))
      s.count = s.army.filter((u) => !u.d.b).length
      s.shields = s.army.filter((u) => is(u, 17) || u.d.gun === 'shield')
      s.boost = s.army.filter((u) => is(u, 18))
      s.cap = 2400 + 2000 * s.army.filter((u) => is(u, 9)).length
      s.owned = this.relays.filter((v) => v.owner === t).length
      s.mi = 11 + 5 * s.owned
      s.ei = 25 + 8 * s.owned
      for (const u of s.army) {
        if (is(u, 5))
          s.mi += this.map.veins.some((v) => dist(u, v) < 3) ? 16 : 7
        if (is(u, 6)) s.ei += 19
        if (is(u, 7)) s.ei += 64
        if (is(u, 8) && s.e > 60) {
          s.ei -= 20
          s.mi += 16
        }
      }
    }
    for (const u of this.all)
      u.seen =
        this.scanned(1 - u.t, u) ||
        this.teams[1 - u.t].army.some((v) => dist(v, u) <= v.d.vision + u.d.r)
    for (const u of this.all) u.visible = !u.t || u.seen
  }
  scanned(t, p) {
    const a = this.teams[t].pulse
    return !!a && a.until > this.clock && dist(a, p) <= 32
  }
  scan(t, p) {
    const s = this.teams[t]
    if (s.e < 300 || s.scanAt > this.clock) return false
    s.e -= 300
    s.scanAt = this.clock + 40
    s.pulse = { ...point(p.x, p.z), until: this.clock + 12 }
    this.refresh()
    return true
  }
  capture(dt) {
    for (const r of this.relays) {
      let friendly = false,
        hostile = false
      for (const u of this.all) {
        if (u.d.b || u.d.air || u.hp <= 0 || dist(r, u) > 8) continue
        if (u.t === 0) friendly = true
        else hostile = true
      }
      if (friendly === hostile) continue
      const t = friendly ? 0 : 1
      const next = clamp(r.influence + ((friendly ? 1 : -1) * dt) / 6, -1, 1)
      if (
        r.owner !== null &&
        r.owner !== t &&
        (friendly ? next >= -1e-6 : next <= 1e-6)
      )
        r.owner = null
      if (Math.abs(next) > 0.9999 && r.owner !== t) {
        r.owner = t
        this.teams[t].captured++
      }
      r.influence = next
    }
  }
  snap(d, p) {
    if (d.i !== 5) return p
    return nearest(this.map.veins, p, 5, () => true) || p
  }
  siteError(t, d, p) {
    if (p) p = this.snap(d, p)
    if (!p || Math.min(p.x, p.z, size - p.x, size - p.z) < d.r + 1)
      return 'Outside the battlefield'
    if (this.relays.some((v) => dist(v, p) < d.r + 2))
      return 'Keep the relay clear'
    if (this.all.some((u) => !u.d.air && dist(u, p) < u.d.r + d.r + 0.6))
      return 'Site obstructed'
    if (
      !this.teams[t].army.some(
        (u) =>
          (is(u, 20) || u.d.gun === 'build') &&
          dist(u, p) <= (is(u, 20) ? 32 : 19),
      )
    )
      return 'Move an engineer closer'
    return ''
  }
  build(t, d, p) {
    if (!d.b || d.f !== this.teams[t].f || d.i >= 20 || this.siteError(t, d, p))
      return
    p = this.snap(d, p)
    const u = this.add(t, d, p.x, p.z)
    u.hp = d.hp * 0.1
    u.site = { d, p: 0 }
    return u
  }
  train(u, d) {
    if (
      !ready(u) ||
      !factory(u) ||
      u.d.i !== d.line ||
      u.d.f !== d.f ||
      u.queue.length >= 12
    )
      return false
    u.queue.push({ d, p: 0 })
    return true
  }
  batch(u, d, n = 1) {
    let added = 0
    while (added < n && this.train(u, d)) added++
    return added
  }
  cancel(u, i = 0) {
    const job = u.site || u.queue[i]
    if (!job) return
    const s = this.teams[u.t]
    s.m = Math.min(s.cap, s.m + job.p * job.d.m)
    s.e = Math.min(s.cap * 2, s.e + job.p * job.d.e)
    if (u.site) this.all = this.all.filter((v) => v !== u)
    else u.queue.splice(i, 1)
  }
  produce(t, dt) {
    const s = this.teams[t],
      jobs = []
    let m = 0,
      e = 0
    for (const u of this.all) {
      if (u.t !== t || (!u.site && (!u.queue.length || s.count >= 100)))
        continue
      const job = u.site || u.queue[0],
        d = job.d
      const boost = !u.site
        ? (s.f === 3 ? 1.2 : 1) *
          (s.boost.some((v) => dist(u, v) < 22) ? 1.35 : 1)
        : 1
      const amount = Math.min(1 - job.p, (dt * boost) / d.time)
      m += d.m * amount
      e += d.e * amount
      job.speed = boost
      jobs.push({ u, job, amount })
    }
    s.m += s.mi * dt
    s.e += s.ei * dt
    const rate = clamp(Math.min(s.m / (m || 0.001), s.e / (e || 0.001)), 0, 1)
    s.m = clamp(s.m - m * rate, 0, s.cap)
    s.e = clamp(s.e - e * rate, 0, s.cap * 2)
    s.rate = rate
    s.dm = s.mi - m / dt
    s.de = s.ei - e / dt
    for (const { u, job, amount } of jobs) {
      job.p += rate * amount
      if (u.site) u.hp += u.d.hp * 0.9 * amount * rate
      if (job.p < 0.999999) continue
      if (u.site) {
        u.site = null
        s.built++
        continue
      }
      if (s.count >= 100) continue
      for (let i = 0; i < 36; i++) {
        let a = i * 2.4 + (t ? 0 : Math.PI),
          r = u.d.r + job.d.r + 1 + Math.floor(i / 10) * 2
        const p = point(u.x + Math.sin(a) * r, u.z + Math.cos(a) * r)
        if (
          this.all.some(
            (v) => !!v.d.air === !!job.d.air && dist(v, p) < v.d.r + job.d.r,
          )
        )
          continue
        const v = this.add(t, job.d, p.x, p.z)
        if (u.rally) v.orders.push(u.rally)
        u.queue.shift()
        if (u.repeat) this.train(u, job.d)
        s.trained++
        s.count++
        break
      }
    }
  }
  order(list, p, target = null, append = false, attack = false) {
    let n = list.filter((v) => !v.d.b).length,
      w = Math.ceil(Math.sqrt(n)),
      i = 0
    for (const u of list) {
      if (factory(u)) {
        u.rally = { ...point(p.x, p.z), target }
        continue
      }
      if (u.d.b) continue
      const pos = point(
        p.x + ((i % w) - (w - 1) / 2) * 3.4,
        p.z + (Math.floor(i / w) - (Math.ceil(n / w) - 1) / 2) * 3.4,
      )
      if (!append) u.orders = []
      u.orders.push({ ...pos, target, attack })
      i++
    }
  }
  think() {
    const s = this.teams[1],
      core = this.teams[0].core
    const plan = [
      [10, 139, 46],
      [2, 158, 31],
      [6, 160, 39],
      [1, 142, 21],
      [5, 129, 23],
      [3, 148, 11],
      [7, 166, 24],
      [4, 123, 34],
      [13, 145, 43],
      [16, 150, 36],
      [14, 127, 47],
      [12, 132, 41],
      [17, 140, 34],
      [18, 147, 24],
    ]
    // Replace destroyed infrastructure before expanding. Try neighboring foundations if occupied.
    if (s.m > 180) {
      const backlog = [
        [0, 136, 34],
        [5, 156, 46],
        [6, 157, 27],
        ...plan.slice(0, this.aiStep),
      ]
      const missing = backlog.find(
        ([i, x, z]) =>
          !this.all.some(
            (u) => u.t === 1 && is(u, i) && dist(u, { x, z }) < 11,
          ),
      )
      const slot = missing || plan[this.aiStep]
      if (slot) {
        const [i, x, z] = slot
        for (let j = 0; j < 13; j++) {
          const radius = j ? 6 + Math.floor(j / 6) * 2 : 0
          if (
            this.build(1, s.book.buildings[i], {
              x: x + radius * Math.cos(j * 2.4),
              z: z + radius * Math.sin(j * 2.4),
            })
          )
            break
        }
        if (!missing) this.aiStep++
      }
    }
    const air = this.teams[0].army.some((u) => u.d.air && u.seen)
    for (const u of s.army.filter(factory)) {
      if (u.queue.length || s.count >= [12, 38, 65][this.level] || s.m < 75)
        continue
      const choices = [
        [2, 3, 4, 5],
        [0, 1, 3, 4, 5],
        [1, 2, 4, 5, 6],
        [2, 3, 4],
        [0, 1, 2, 4, 5, 6],
      ][u.d.i]
      const k =
        air && [1, 2].includes(u.d.i) && this.wave % 2 === 0
          ? u.d.i + 1
          : choices[Math.floor(this.random() * choices.length)]
      this.train(u, s.book.units[7 * u.d.i + k])
    }
    const breach = nearest(this.teams[0].army, s.core, 42, (v) => v.seen)
    const army = s.army.filter((u) => !u.d.b && u.d.dmg)
    if (breach)
      this.order(
        army.filter((u) => dist(u, s.core) < 48),
        breach,
        breach,
      )
    else if (this.clock >= this.nextWave) {
      this.wave++
      this.nextWave = this.clock + [87, 52, 33][this.level]
      const force = army.slice(0, Math.max(1, army.length - 2))
      const flank = this.relays[this.wave % 3]
      const scout = force.find((v) => !v.d.air && v.d.speed > 5)
      if (scout && force.length > 4) {
        force.splice(force.indexOf(scout), 1)
        this.order([scout], flank)
      }
      this.order(force, flank)
      this.order(force, core, core, true)
    }
  }
  fire(u, v) {
    const g = u.d.gun
    const time = ['rail', 'pulse', 'shield'].includes(g)
      ? 0.095
      : dist(u, v) / (g === 'mortar' ? 24 : 42) + 0.06
    // Predict the impact point for unguided rounds against moving targets.
    const lead =
      ['shell', 'flak', 'mortar', 'bomb'].includes(g) &&
      v.moved > this.clock - 0.11
        ? time
        : 0
    this.shots.push({
      u,
      v,
      g,
      ox: u.x,
      oz: u.z,
      x: u.x,
      z: u.z,
      tx: clamp(v.x + (v.vx || 0) * lead),
      tz: clamp(v.z + (v.vz || 0) * lead),
      life: time,
      time,
    })
    u.cool = u.d.reload
    u.angle = Math.atan2(v.x - u.x, v.z - u.z)
    this.effect('shot', u, 0.15)
  }
  effect(kind, p, time = 0.6) {
    if (p.visible === false) return
    this.fx.push({ kind, x: p.x, z: p.z, life: time, time, r: p.d?.r || 1 })
  }
  hit(q) {
    const area = {
      mortar: 6,
      bomb: 6,
      missile: 4,
      flak: 4,
      plasma: 3,
      shell: 2.5,
    }[q.g]
    for (const v of area ? this.all : [q.v]) {
      if (
        v.t === q.u.t ||
        v.hp <= 0 ||
        (v !== q.v && (!area || dist(v, q) > area || !!v.d.air !== !!q.v.d.air))
      )
        continue
      if (
        !['missile', 'pulse', 'rail', 'shield'].includes(q.g) &&
        dist(v, q) > (area || 1) + v.d.r
      )
        continue
      const guard = this.teams[v.t].shields.some(
        (a) => ready(a) && dist(a, v) < (a.d.b ? 15 : 9),
      )
      v.hp -= q.u.d.dmg * (v === q.v ? 1 : 0.48) * (guard ? 0.7 : 1)
      v.hurt = this.clock
      if (v.hp <= 0) {
        this.effect('blast', v, 1.1)
        this.teams[q.u.t].kills++
        if (is(v, 20)) this.end = 1 - v.t
        else
          this.scrap.push({
            x: v.x,
            z: v.z,
            m: Math.round(v.d.m * 0.28),
            r: v.d.r,
            age: 0,
          })
      } else this.effect('hit', v, 0.3)
    }
  }
  updateShots(dt) {
    for (const q of this.shots) {
      q.life -= dt
      if (['missile', 'rail', 'pulse', 'shield'].includes(q.g)) {
        q.tx = q.v.x
        q.tz = q.v.z
      }
      const t = 1 - Math.max(q.life, 0) / q.time
      q.x = q.ox + (q.tx - q.ox) * t
      q.z = q.oz + (q.tz - q.oz) * t
      if (q.g === 'missile') {
        const a = this.teams[1 - q.u.t].army.find(
          (a) =>
            ready(a) &&
            a.d.gun === 'intercept' &&
            a.cool <= 0 &&
            dist(q, a) < a.d.range,
        )
        if (a) {
          this.teams[a.t].intercepted++
          a.cool = 0.8
          q.life = 0
          this.effect('intercept', q)
          continue
        }
      }
      if (q.life <= 0) this.hit(q)
    }
    this.shots = this.shots.filter((q) => q.life > 0)
  }
  act(u, dt) {
    const d = u.d,
      s = this.teams[u.t]
    u.cool -= dt
    if (is(u, 16) || ['repair', 'build'].includes(d.gun)) {
      const a = nearest(
        s.army,
        u,
        is(u, 16) ? 17 : 12,
        (v) => v.hp < v.d.hp && ready(v) && u !== v,
      )
      if (a)
        a.hp = Math.min(
          a.d.hp,
          a.hp + (s.f === 2 ? 1.25 : 1) * (is(u, 16) ? 24 : 14) * dt,
        )
      if (d.gun === 'build')
        for (const w of this.scrap)
          if (w.m && dist(w, u) < 9) {
            s.salvaged += w.m
            s.m += w.m
            w.m = 0
            this.effect('salvage', w)
          }
    }
    let o = u.orders[0],
      p = o?.target
    if (p && p.hp <= 0) {
      u.orders.shift()
      o = u.orders[0]
      p = o?.target
    }
    if (d.dmg) {
      const valid = (v) =>
        v.t !== u.t && v.hp > 0 && v.seen && canHit(u, v, this.map.height)
      let v = p && valid(p) && dist(u, p) <= d.range + p.d.r ? p : null
      if (!v)
        v = nearest(
          this.all,
          u,
          d.range + 4.5,
          (a) => valid(a) && dist(u, a) <= d.range + a.d.r,
        )
      if (v) {
        if (u.cool <= 0) this.fire(u, v)
        if (!o || p || o.attack || u.t === 1) return
      }
    }
    if (!o || !d.speed) return
    const dest = p && p.seen ? p : o
    if (dist(u, dest) < (p && dest === p ? p.d.r + u.d.r + 0.3 : 1.1)) {
      u.orders.shift()
      return
    }
    const x = u.x,
      z = u.z
    move(u, dest, this.all, dt, this.map.height)
    u.vx = (u.x - x) / dt
    u.vz = (u.z - z) / dt
    u.moved = this.clock
  }
  tick(dt) {
    if (this.end !== null) return
    this.clock += dt
    this.capture(dt)
    this.sense = (this.sense || 0) - dt
    if (this.sense <= 0) {
      this.refresh()
      this.sense = 0.18
    }
    this.produce(0, dt)
    this.produce(1, dt)
    if (this.clock >= this.brain) {
      this.brain = this.clock + [18, 8, 4][this.level]
      this.think()
    }
    for (const u of this.all) if (ready(u)) this.act(u, dt)
    this.updateShots(dt)
    this.all = this.all.filter((v) => v.hp > 0)
    this.fx = this.fx.filter((f) => (f.life -= dt) > 0)
    this.scrap = this.scrap.filter((w) => w.m && (w.age += dt) < 120)
  }
}
// Sweep alternative headings around foundations, then separate moving hulls.
function move(u, p, list, dt, height) {
  let a = Math.atan2(p.x - u.x, p.z - u.z)
  const air = u.d.air
  const grade = air
    ? 0
    : height(u.x + Math.sin(a), u.z + Math.cos(a)) - height(u.x, u.z)
  const speed = u.d.speed * dt * clamp(1 - grade * 0.72, 0.5, 1.12)
  const near = air
    ? []
    : list.filter((v) => v.d.b && dist(u, v) < v.d.r + u.d.r + speed + 1)
  for (let i = 0; i <= 16; i++) {
    const b = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.28
    const next = point(u.x + Math.sin(b) * speed, u.z + Math.cos(b) * speed)
    if (
      near.some(
        (v) => dist(next, v) < v.d.r + u.d.r && dist(next, v) < dist(u, v),
      )
    )
      continue
    let x = next.x,
      z = next.z
    for (const v of list) {
      if (
        v === u ||
        v.d.b ||
        !!air !== !!v.d.air ||
        Math.abs(v.x - x) > 5 ||
        Math.abs(v.z - z) > 5
      )
        continue
      const r = Math.hypot(v.x - x, v.z - z) || 0.01,
        k = Math.max(0, (v.d.r + u.d.r) * 0.94 - r) / r
      x += (x - v.x) * k * 0.55
      z += (z - v.z) * k * 0.55
    }
    u.x = clamp(x, 1, 179)
    u.z = clamp(z, 1, 179)
    u.angle = b
    u.walk += speed
    break
  }
}
