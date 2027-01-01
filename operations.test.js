import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Battle, factory, is, dist } from './battle.js'
import { maps } from './maps.js'
import { books } from './catalog.js'
const advance = (g, n) => {
  for (let i = 0; i < n * 20 && g.end === null; i++) g.tick(0.05)
}
test('16 unique battlefields, balanced starting income and distinct relief', () => {
  assert.equal(new Set(maps.map((m) => m.name)).size, 16)
  assert.equal(
    new Set(
      maps.map((m) => [34, 67, 91, 153].map((x) => m.height(x, 65)).join()),
    ).size,
    16,
  )
  for (const m of maps) {
    const g = new Battle(0, 1, 1, 19, m.id)
    assert.equal(g.map, m)
    assert.equal(g.teams[0].mi, g.teams[1].mi)
    for (const v of m.veins) {
      assert.ok(
        !m.relays.some((r) => dist(v, r) < 4.2),
        m.name + ' ' + JSON.stringify(v),
      )
      assert.ok(
        m.veins.every((w) => w === v || dist(w, v) > 5),
        m.name,
      )
    }
  }
})
for (const map of maps)
  test(map.name + ' • AI reaches and destroys the idle Nexus', () => {
    const g = new Battle(0, 1, 1, 42, map.id)
    advance(g, 420)
    assert.equal(g.end, 1, map.name + ' stalled at ' + g.clock)
    assert.ok(g.teams[1].trained > 0 && g.teams[1].built > 0)
  })
test('capture is contested, income is reversible, aircraft cannot hold a relay', () => {
  const g = new Battle(),
    r = g.relays[0]
  g.add(0, books[0].units[21], r.x, r.z)
  advance(g, 7)
  assert.equal(r.owner, null)
  const a = g.add(0, books[0].units[0], r.x, r.z)
  const b = g.add(1, books[1].units[0], r.x, r.z)
  advance(g, 7)
  assert.equal(r.influence, 0)
  b.x += 11
  advance(g, 7)
  assert.equal(r.owner, 0)
  assert.equal(g.teams[0].mi, 32)
  a.x -= 11
  b.x -= 11
  advance(g, 13)
  assert.equal(r.owner, 1)
  assert.equal(g.teams[0].mi, 27)
})
test('scan reveals, expires, respects cooldown and energy cost', () => {
  const g = new Battle(),
    r = g.teams[1].core
  assert.equal(r.visible, false)
  assert.ok(g.scan(0, r))
  assert.equal(g.teams[0].e, 1150)
  assert.ok(r.visible)
  advance(g, 13)
  assert.equal(r.visible, false)
  assert.ok(!g.scan(0, r))
  advance(g, 28)
  g.teams[0].e = 20
  assert.ok(!g.scan(0, r))
})
test('repeat cycles completed orders, batch respects cap and cancel removes repeat', () => {
  const g = new Battle(),
    u = g.teams[0].army.find(factory)
  u.repeat = true
  assert.equal(g.batch(u, books[0].units[1], 20), 12)
  advance(g, 4)
  assert.equal(u.queue.length, 12)
  assert.equal(g.teams[0].trained, 1)
  while (u.queue.length) g.cancel(u)
  advance(g, 4)
  assert.equal(g.teams[0].trained, 1)
})
test('attack move stops for contacts and resumes', () => {
  const g = new Battle(),
    u = g.add(0, books[0].units[16], 80, 90),
    v = g.add(1, books[1].units[0], 84, 90)
  g.refresh()
  g.order([u], { x: 110, z: 90 }, null, false, true)
  advance(g, 1)
  assert.equal(u.x, 80)
  advance(g, 6)
  assert.ok(u.x > 80 && v.hp <= 0)
})
test('drill locks to ore and rejects duplicate use', () => {
  const g = new Battle(),
    d = books[0].buildings[5],
    p = { x: 54, z: 155 }
  const u = g.build(0, d, p)
  assert.equal(u.x, 51)
  assert.equal(u.z, 157)
  assert.equal(g.build(0, d, p), undefined)
  advance(g, 7)
  assert.equal(g.teams[0].mi, 43)
})
test('AI replaces a destroyed factory', () => {
  const g = new Battle()
  g.all = g.all.filter((u) => !(u.t === 1 && factory(u)))
  g.refresh()
  g.think()
  assert.ok(g.all.some((u) => u.t && factory(u) && u.site))
})
test('unguided shells lead a moving target', () => {
  const g = new Battle(),
    a = g.add(0, books[0].units[7], 73, 90),
    b = g.add(1, books[1].units[0], 83, 90)
  g.order([b], { x: 92, z: 90 })
  g.tick(0.05)
  g.fire(a, b)
  assert.ok(g.shots.at(-1).tx > b.x)
})
