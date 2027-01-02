import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Battle, dist } from './battle.js'
import { maps } from './maps.js'
import { vision } from './flight.js'

const fresh = (f = 0, id = 0) => new Battle(f, (f + 1) % 4, 1, 42, id)
const unit = (g, i, x = 90, z = 90, t = 0) =>
  g.add(t, g.teams[t].book.units[i], x, z)
const site = (g, i, x, z, t = 0) => g.add(t, g.teams[t].book.buildings[i], x, z)
const close = (x, y) => assert.ok(Math.abs(x - y) < 0.0001, x + ' != ' + y)
test('16 unique, mirrored air corridors with usable routes from both sides', () => {
  assert.equal(new Set(maps.map((m) => m.sky.name)).size, 16)
  assert.equal(
    new Set(maps.map((m) => JSON.stringify(m.sky.lanes[0]))).size,
    16,
  )
  for (const m of maps) {
    const g = fresh(0, m.id)
    const [a, b] = m.sky.lanes
    for (const [i, p] of a.entries()) {
      const other = b.at(-1 - i)
      assert.equal(p.x + other.x, 180)
      assert.equal(p.z + other.z, 180)
      assert.ok(m.sky.contains(p) && m.sky.contains(other))
    }
    for (const side of [0, 1])
      for (const lane of [0, 1]) {
        const path = m.sky.lanes[lane],
          start = path.at(side ? -1 : 0),
          end = path.at(side ? 0 : -1)
        const v = unit(g, 21, start.x, start.z, side)
        g.fly([v], lane)
        for (let j = 0; j < 550 && v.orders.length; j++) g.act(v, 0.05)
        assert.ok(dist(v, end) < 1.1, m.name)
        g.all.pop()
      }
  }
})
test('Afterburn is atomic, affects only ready aircraft, stacks with corridors and expires', () => {
  const g = fresh(),
    s = g.teams[0],
    v = unit(g, 22, 39, 141),
    b = unit(g, 26, 100, 100)
  s.e = 90
  assert.equal(g.burn([v, b]), false)
  assert.equal(s.e, 90)
  assert.ok(g.burn([v, v, s.core]))
  assert.equal(s.e, 30)
  s.e = 100
  assert.equal(g.burn([v]), false)
  g.order([v], { x: 20, z: 125 })
  g.act(v, 0.05)
  close(Math.hypot(v.vx, v.vz), 12 * 1.35 * 1.6)
  g.clock = 6
  g.act(v, 0.05)
  close(Math.hypot(v.vx, v.vz), 12 * 1.35)
  g.clock = 30
  assert.ok(g.burn([v]))
})
test('Escort tracks a friendly leader, keeps formation on arrival and releases on death or new orders', () => {
  const g = fresh(),
    a = unit(g, 22),
    leader = unit(g, 7, 86, 84)
  assert.equal(g.escort([a], g.teams[1].army.at(-1)), false)
  assert.ok(g.escort([a], leader))
  for (let i = 0; i < 16; i++) g.act(a, 0.1)
  close(a.orders[0].x, 86)
  leader.x = 78
  g.act(a, 0.1)
  close(a.orders[0].x, 78)
  leader.hp = 0
  g.act(a, 0.1)
  assert.equal(a.orders.length, 0)
  leader.hp = 10
  g.escort([a], leader)
  g.order([a], { x: 42, z: 48 })
  assert.equal(a.orders[0].escort, undefined)
})
test('Mixed retreats split by closest compatible facility, servicing only damaged allied aircraft', () => {
  const g = fresh(),
    a = unit(g, 22, 93, 94),
    tank = unit(g, 7, 95, 97),
    deck = site(g, 3, 100, 100),
    hub = site(g, 16, 76, 76),
    enemy = unit(g, 23, 99, 100, 1)
  g.refresh()
  g.retreat([tank, a])
  assert.ok(dist(tank.orders[0], hub) < 10 && dist(a.orders[0], deck) < 11)
  for (const v of [tank, a, enemy]) v.hp -= 20
  g.act(deck, 1)
  assert.equal(a.hp, a.d.hp - 8)
  assert.equal(tank.hp, tank.d.hp - 20)
  assert.equal(enemy.hp, enemy.d.hp - 20)
  g.act(deck, 1)
  assert.equal(a.hp, a.d.hp)
})
test('Repair drone prioritizes air damage and redirects unused HP to ground units', () => {
  const g = fresh(),
    d = unit(g, 26),
    v = unit(g, 24, 91, 91),
    tank = unit(g, 7, 89, 89)
  tank.hp = 12
  v.hp -= 9
  g.refresh()
  g.act(d, 1)
  assert.equal(tank.hp, 17)
  assert.equal(v.hp, v.d.hp)
})
test('A missile crossing the edge of an interceptor field between ticks is intercepted', () => {
  const g = fresh(),
    a = unit(g, 10, 70, 90, 1),
    v = site(g, 19, 110, 90)
  site(g, 13, 90, 114.99)
  g.refresh()
  g.fire(a, v)
  const t = g.shots[0].life
  for (let i = 0; i < 9; i++) g.updateShots(t / 9)
  assert.equal(g.teams[0].intercepted, 1)
  assert.equal(v.hp, v.d.hp)
})
test('Bomb splash decays across the blast radius and ignores aircraft', () => {
  const g = fresh(),
    a = unit(g, 25),
    v = unit(g, 12, 80, 80, 1),
    near = unit(g, 12, 81, 80, 1),
    far = unit(g, 12, 85, 80, 1),
    jet = unit(g, 22, 81, 80, 1)
  g.hit({ u: a, v, x: 80, z: 80, g: 'bomb' })
  close(v.d.hp - v.hp, 126)
  close(near.d.hp - near.hp, 80.64)
  close(far.d.hp - far.hp, 40.32)
  close(jet.hp, jet.d.hp)
})
test('AI responds to visible aircraft with interceptors on even waves', () => {
  const g = fresh(),
    deck = site(g, 3, 151, 32, 1)
  unit(g, 21, 130, 35)
  g.refresh()
  g.think()
  assert.equal(deck.queue[0].d.i, 22)
})
test('All 88 structures accept exactly one faction upgrade, require funds and completion', () => {
  for (let f = 0; f < 4; f++) {
    const g = fresh(f),
      s = g.teams[0]
    for (const d of [...s.book.buildings, s.book.core]) {
      const u = g.add(0, d, 75, 80)
      u.site = {}
      s.m = 120
      s.e = 250
      assert.equal(g.link(u), false)
      u.site = null
      s.e = 249
      assert.equal(g.link(u), false)
      s.e = 250
      assert.ok(g.link(u))
      assert.equal(s.m + s.e, 0)
      s.m = 120
      s.e = 250
      assert.equal(g.link(u), false)
      assert.equal(s.m + s.e, 370)
    }
    assert.equal(g.link(unit(g, 1)), false)
  }
})
test('Bastion Last stand applies at half HP and stacks with fortification', () => {
  const g = fresh(),
    v = site(g, 19, 74, 85)
  g.link(v)
  g.fortify(v)
  g.damage(v, 1, 100)
  close(v.d.hp - v.hp, 75)
  v.hp = v.d.hp / 2
  g.damage(v, 1, 100)
  close(v.d.hp / 2 - v.hp, 60)
})
test('Vesper fields do not stack and stop when the buildings fall', () => {
  const g = fresh(1),
    a = site(g, 19, 100, 10),
    b = site(g, 19, 105, 10),
    v = unit(g, 21, 100, 11)
  g.link(a)
  g.link(b)
  g.order([v], { x: 136, z: 12 })
  g.act(v, 0.05)
  close(Math.hypot(v.vx, v.vz), v.d.speed * 1.18)
  a.hp = b.hp = 0
  g.act(v, 0.05)
  close(Math.hypot(v.vx, v.vz), v.d.speed)
})
test('Aether vision affects both spotting and strike authorization', () => {
  const g = fresh(2),
    v = site(g, 19, 90, 80),
    q = unit(g, 22, 124, 80, 1)
  g.refresh()
  assert.ok(!q.visible && g.strikeError(0, q))
  g.link(v)
  assert.equal(vision(v), v.d.vision + 14)
  assert.ok(q.visible && !g.strikeError(0, q))
})
test('Mire recovery waits six seconds after damage, then stops at full HP', () => {
  const g = fresh(3),
    v = site(g, 19, 80, 90)
  g.link(v)
  g.damage(v, 1, 8)
  g.clock = 5
  g.act(v, 1)
  close(v.d.hp - v.hp, 8)
  g.clock = 6
  g.act(v, 1)
  close(v.d.hp - v.hp, 2)
  g.act(v, 1)
  close(v.d.hp, v.hp)
})
