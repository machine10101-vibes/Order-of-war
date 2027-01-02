import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Battle, dist, factory } from './battle.js'
import { books } from './catalog.js'
import { maps } from './maps.js'
import { blueprint } from './architecture.js'
const fresh = (id = 0) => new Battle(0, 1, 1, 42, id)
test('84 unique buildable designs, four cores, and applied faction statistics', () => {
  const all = books.flatMap((b) => [...b.buildings, b.core])
  assert.equal(all.length, 88)
  assert.equal(new Set(all.map((v) => v.name)).size, 88)
  const unique = all.map((d) => {
    const b = blueprint(d.f, d.i)
    return [b.style, b.bays, b.height, b.radius].join('/')
  })
  assert.equal(new Set(unique).size, 88)
  for (let i = 0; i < 21; i++) {
    const [b, v, a, m] = books.map((book) => book.buildings[i])
    assert.equal(b.hp, Math.round(v.hp * 1.15))
    assert.ok(Math.abs(v.time - b.time * 0.85) < 0.006)
    assert.equal(a.vision, b.vision + 8)
    assert.equal(m.m, Math.round(0.88 * b.m))
    assert.equal(m.e, Math.round(0.88 * b.e))
    assert.ok([b, v, a, m].every((d) => d.trait && d.design))
  }
})
test('Four distinct command cores with active traits', () => {
  assert.equal(books[0].core.hp, 4140)
  assert.ok(books[1].core.reload < 0.7)
  assert.equal(books[2].core.vision, 40)
  const g = new Battle(3, 1),
    u = g.teams[0].core
  g.damage(u, 1, 50)
  g.clock = 9
  g.act(u, 1)
  assert.equal(u.hp, u.d.hp - 50)
  g.clock = 10
  g.act(u, 1)
  assert.equal(u.hp, u.d.hp - 47)
})
test('Both players can complete geothermal stacks and earn the advertised bonus on all 16 maps', () => {
  assert.equal(new Set(maps.map((m) => m.vents[0].name)).size, 16)
  assert.equal(
    new Set(maps.map((m) => m.vents[0].x + ',' + m.vents[0].z)).size,
    16,
  )
  for (const m of maps) {
    const g = fresh(m.id)
    assert.equal(m.vents[0].x + m.vents[1].x, 180)
    assert.equal(m.vents[0].z + m.vents[1].z, 180)
    for (const t of [0, 1]) {
      const s = g.teams[t],
        p = m.vents[t]
      assert.ok(m.route.offset(p.x, p.z) > 8, m.name)
      assert.ok(
        [...m.relays, ...m.stations, ...m.veins, ...m.route.caches].every(
          (v) => dist(v, p) > 14,
        ),
      )
      g.add(t, s.book.buildings[19], p.x + 9, p.z)
      g.refresh()
      assert.match(g.siteError(t, s.book.buildings[6], p), /vent/)
      const u = g.build(t, s.book.buildings[7], { x: p.x, z: p.z + 6 })
      assert.ok(u, m.name)
      assert.equal(dist(u, p), 0)
      g.produce(t, 15)
      g.refresh()
      assert.equal(u.site, null)
      assert.equal(s.ei, 44 + 64 + p.output)
    }
  }
})
test('A relay or engineer alone cannot bypass the completed building requirement', () => {
  const g=fresh(),p={x:97,z:84},b=books[0].buildings
  g.relays[0].owner=0
  g.add(0,books[0].units[0],108,84)
  g.add(1,b[19],108,88)
  g.refresh()
  for(const d of b)assert.match(g.siteError(0,d,p),/32 m/)
  const anchor=g.add(0,b[19],110,84)
  for(const d of b)assert.equal(g.siteError(0,d,p),'')
  anchor.hp=0
  assert.match(g.siteError(0,b[10],p),/32 m/)
})
test('One-time fortification charges the owner and mitigates a quarter of damage', () => {
  const g = fresh(),
    s = g.teams[0],
    a = s.army.find(factory)
  assert.ok(!g.fortify(s.core))
  s.m = 0
  assert.ok(!g.fortify(a))
  s.m = 100
  s.e = 150
  assert.ok(g.fortify(a))
  assert.ok(!g.fortify(a))
  assert.equal(s.m + s.e, 0)
  g.damage(a, 1, 100)
  assert.equal(a.hp, a.d.hp - 75)
})
test('Recycling rejects active queues, cores and double refunds and scales with remaining health', () => {
  const g = fresh(),
    s = g.teams[0],
    a = s.army.find(factory)
  assert.ok(!g.recycle(s.core))
  g.train(a, s.book.units[1])
  assert.ok(!g.recycle(a))
  g.cancel(a)
  a.hp = a.d.hp / 2
  assert.ok(g.recycle(a))
  assert.ok(!g.recycle(a))
  assert.equal(s.m, 1015)
  assert.ok(!g.all.includes(a) && !s.army.includes(a))
})
test('Defense cycles among nearest, heaviest and lowest relative health', () => {
  const g = fresh(),
    a = g.add(0, books[0].buildings[14], 65, 60)
  const near = g.add(1, books[1].units[1], 70, 60),
    heavy = g.add(1, books[1].units[34], 78, 60),
    weak = g.add(1, books[1].units[16], 75, 60)
  weak.hp = 1
  g.refresh()
  for (const target of [near, heavy, weak, near]) {
    a.cool = 0
    g.act(a, 0.05)
    assert.equal(g.shots.at(-1).v.id, target.id)
    g.cyclePriority(a)
  }
})
test('Refineries protect full storage and share the energy reserve', () => {
  const g = fresh(),
    s = g.teams[0]
  for (let x of [80, 90]) g.add(0, s.book.buildings[8], x, 100)
  s.m = s.cap
  g.refresh()
  assert.equal(s.ei, 44)
  s.m = 0
  s.e = 65
  g.refresh()
  assert.equal(s.ei, 39)
  assert.equal(s.mi, 31)
  s.e = 600
  g.refresh()
  assert.equal(s.mi, 59)
})
test('Fitting a drill at 6 m snaps to ore and ordinary buildings preserve the deposit', () => {
  const g = fresh(),
    p = { x: 51, z: 157 },
    b = books[0].buildings
  assert.equal(dist(g.snap(b[5], { x: 57, z: 157 }), p), 0)
  assert.match(g.siteError(0, b[6], p), /ore/)
  assert.ok(g.build(0, b[5], p))
})
test('A repair hub distributes unused healing to additional targets', () => {
  const g = fresh(),
    s = g.teams[0],
    hub = g.add(0, s.book.buildings[16], 60, 60)
  const a = g.add(0, s.book.units[1], 61, 60),
    b = g.add(0, s.book.units[34], 65, 60)
  a.hp -= 3
  b.hp -= 30
  g.refresh()
  g.act(hub, 1)
  assert.equal(a.hp + b.hp, a.d.hp + b.d.hp - 9)
})
test('A clear rally direction controls the factory exit', () => {
  const g = fresh(),
    s = g.teams[0],
    bay = g.add(0, s.book.buildings[0], 75, 75)
  g.order([bay], { x: 110, z: 75 })
  g.train(bay, s.book.units[1])
  g.produce(0, 6)
  const v = g.all.at(-1)
  assert.ok(v.x > 75)
  assert.equal(v.z, 75)
})
