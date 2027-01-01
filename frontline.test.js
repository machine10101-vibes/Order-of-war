import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Battle, dist, factory } from './battle.js'
import { books } from './catalog.js'
import { maps } from './maps.js'
const game = (mode = 'nexus', id = 0) => new Battle(0, 1, 1, 42, id, mode)
const add = (g, x, z, i = 0, t = 0) => g.add(t, books[t].units[i], x, z)
test('All 16 roads have distinct paths, mirrored caches and the ground speed bonus', () => {
  assert.equal(
    new Set(maps.map((m) => JSON.stringify(m.route.points))).size,
    16,
  )
  for (const m of maps) {
    const g = game('nexus', m.id)
    const [a, b] = g.caches
    assert.equal(a.x + b.x, 180)
    assert.equal(a.z + b.z, 180)
    for (const p of m.route.points) assert.ok(m.route.offset(p.x, p.z) < 0.01)
    const u = add(g, a.x, a.z)
    g.map = { ...m, height: () => 0 }
    g.order([u], { x: a.x + 10, z: a.z })
    g.act(u, 0.1)
    assert.ok(Math.abs(u.x - a.x - u.d.speed * 0.128) < 1e-6)
  }
})
test('Aircraft cannot claim supplies and ground teams must resolve a contest first', () => {
  const g = game(),
    a = g.caches[0],
    s = g.teams[0]
  add(g, a.x, a.z, 21, 1)
  g.refresh()
  g.objectives(0.1)
  assert.equal(a.taken, false)
  add(g, a.x, a.z)
  const v = add(g, a.x + 2, a.z, 1, 1)
  g.refresh()
  g.objectives(0.1)
  assert.equal(a.taken, false)
  v.x += 5
  g.objectives(0.1)
  g.objectives(0.1)
  assert.deepEqual([s.m, s.e, s.crates, a.by], [1130, 1770, 1, 0])
})
test('Orbital targeting costs energy, requires vision, warns and only hits enemy ground in range', () => {
  const g = game(),
    p = { x: 90, z: 90 },
    s = g.teams[0]
  const enemy = add(g, 90, 90, 34, 1),
    air = add(g, 90, 90, 22, 1),
    far = add(g, 101, 90, 1, 1)
  assert.equal(g.strike(0, p), false)
  assert.ok(g.scan(0, p))
  assert.ok(g.strike(0, p))
  const friend = add(g, 90, 90)
  assert.equal(s.e, 350)
  s.e = 1800
  g.clock = 2.99
  g.objectives(0.01)
  assert.equal(enemy.hp, enemy.d.hp)
  g.clock = 3
  g.objectives(0.01)
  assert.equal(enemy.hp, enemy.d.hp - 310)
  for (const u of [air, far, friend]) assert.equal(u.hp, u.d.hp)
  assert.equal(g.strike(0, p), false)
  assert.equal(g.strikes.length, 0)
  g.clock = 65
  g.refresh()
  assert.ok(g.strike(0, p))
})
test('Patrol visits the far endpoint, returns and repeats until replaced', () => {
  const g = game(),
    u = add(g, 66, 80)
  g.patrol([u], { x: 79, z: 80 })
  const visits = []
  for (let i = 0; i < 400; i++) {
    const o = u.orders[0]
    g.act(u, 0.05)
    if (u.orders[0] !== o) visits.push(o.x)
  }
  assert.deepEqual(visits.slice(0, 3), [79, 66, 79])
  g.order([u], { x: 60, z: 80 })
  assert.equal(u.orders.length, 1)
  assert.ok(!u.orders[0].loop)
})
test('Control counts cumulative majority time, Nexus mode ignores it', () => {
  for (const mode of ['control', 'nexus']) {
    const g = game(mode)
    const [a, b] = g.relays
    a.owner = b.owner = 0
    g.objectives(47)
    b.owner = 1
    g.objectives(100)
    assert.equal(g.end, null)
    b.owner = 0
    g.objectives(43)
    assert.equal(g.end, mode === 'control' ? 0 : null)
  }
})
test('Factories preserve work and stop draining both resources when held', () => {
  const g = game(),
    s = g.teams[0],
    u = s.army.find(factory)
  for (const i of [1, 4]) g.train(u, s.book.units[i])
  g.produce(0, 0.5)
  const [one, two] = u.queue,
    p = one.p
  assert.ok(p > 0)
  assert.ok(g.prioritize(u, 1))
  u.hold = true
  const { m, e } = s
  g.produce(0, 1)
  assert.deepEqual([s.m, s.e, one.p, two.p], [m + s.mi, e + s.ei, p, 0])
  u.hold = false
  g.produce(0, 0.5)
  assert.ok(two.p > 0)
  assert.equal(one.p, p)
})
test('Mobile repair targets the lowest percentage of health', () => {
  const g = game(),
    u = add(g, 60, 60, 6),
    a = add(g, 63, 60),
    b = add(g, 69, 60, 34)
  a.hp *= 0.8
  b.hp *= 0.2
  g.refresh()
  g.act(u, 1)
  assert.equal(u.repairing, b)
  assert.equal(b.hp, b.d.hp * 0.2 + 14)
})
test('Heavy formation rotates across the travel axis and keeps hulls apart', () => {
  const g = game(),
    a = add(g, 60, 60, 34),
    b = add(g, 60, 66, 34)
  g.order([a, b], { x: 90, z: 60 })
  const p = a.orders[0],
    q = b.orders[0]
  assert.equal(p.x, q.x)
  assert.ok(dist(p, q) > a.d.r + b.d.r)
})
test('Focus fire passes a nearby decoy while attacking it', () => {
  const g = game(),
    u = add(g, 70, 70, 1),
    target = add(g, 121, 70, 1, 1)
  add(g, 70, 76, 1, 1)
  g.refresh()
  u.cool = 0
  g.order([u], target, target)
  g.act(u, 0.1)
  assert.ok(u.x > 70)
  assert.ok(u.cool > 0)
  assert.equal(u.orders[0].target, target)
})
test('AI redirects its first wave toward a captured relay', () => {
  const g = game()
  g.relays[2].owner = 0
  g.clock = g.nextWave
  g.think()
  assert.ok(
    g.teams[1].army.some(
      (u) => u.orders[0] && dist(u.orders[0], g.relays[2]) < 5,
    ),
  )
})
test('Control AI reaches a majority on each map against an idle player', () => {
  for (const m of maps) {
    const g = game('control', m.id)
    for (let i = 0; i < 4000 && g.end === null; i++) g.tick(0.05)
    assert.equal(g.teams[1].score, 90, m.name)
    assert.equal(g.end, 1)
  }
})
