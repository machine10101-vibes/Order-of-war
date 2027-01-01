import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Battle, dist, factory } from './battle.js'
import { maps } from './maps.js'
const create = (id = 0) => new Battle(0, 1, 1, 42, id)
const spawn = (g, p, i = 1, t = 0) =>
  g.add(t, g.teams[t].book.units[i], p.x, p.z)
test('Each station pair is distinct, mirrored, level and clear of objectives', () => {
  assert.equal(new Set(maps.map((m) => m.stations[0].landmark)).size, 16)
  for (const m of maps) {
    const [a, b] = m.stations
    assert.equal(a.x + b.x, 180)
    assert.equal(a.z + b.z, 180)
    for (const p of m.stations) {
      assert.equal(m.height(p.x, p.z), m.height(p.x + 4, p.z))
      assert.ok(
        [...m.relays, ...m.route.caches].every((v) => dist(p, v) > 14),
        m.name,
      )
      assert.ok(
        m.veins.every((v) => dist(p, v) > 8),
        m.name,
      )
      assert.ok(m.route.offset(p.x, p.z) > 5, m.name)
      const g = create(m.id)
      assert.match(g.siteError(0, g.teams[0].book.buildings[5], p), /station/)
    }
  }
})
test('Ground teams can contest every station and aircraft cannot claim a bonus', () => {
  for (const m of maps) {
    const g = create(m.id)
    for (const p of g.stations) {
      const air = spawn(g, p, 22)
      g.objectives(0.1)
      assert.equal(p.owner, null)
      const a = spawn(g, p)
      g.objectives(0.1)
      assert.equal(p.owner, 0)
      assert.ok(!g.benefit(air, p.type))
      assert.ok(g.benefit(a, p.type))
      spawn(g, p, 1, 1)
      g.objectives(0.1)
      assert.ok(p.contested)
      assert.ok(!g.benefit(a, p.type))
      a.x += 15
      g.objectives(0.1)
      assert.equal(p.owner, 1)
    }
  }
})
test('Repair, Bastion and Arsenal grant the stated benefits', () => {
  for (const id of [0, 1, 2]) {
    const g = create(id),
      p = g.stations[0],
      a = spawn(g, p, 16)
    a.hp -= 12
    g.objectives(1)
    if (id === 0) assert.equal(a.hp, a.d.hp - 2)
    if (id === 1) {
      g.damage(a, 1, 50)
      assert.equal(a.hp, a.d.hp - 52)
    }
    if (id === 2) {
      g.fire(a, g.teams[1].core)
      assert.equal(a.cool, a.d.reload / 1.2)
    }
  }
})
test('Factories boost for 15 seconds, pay once and wait a minute to recharge', () => {
  const g = create(),
    s = g.teams[0],
    bay = s.army.find(factory)
  assert.ok(!g.overdrive(bay))
  g.batch(bay, s.book.units[5], 3)
  bay.hold = true
  assert.ok(!g.overdrive(bay))
  bay.hold = false
  s.e = 399
  assert.ok(!g.overdrive(bay))
  s.e = 1000
  assert.ok(g.overdrive(bay))
  assert.equal(s.e, 600)
  assert.ok(!g.overdrive(bay))
  g.produce(0, 0.1)
  assert.equal(bay.queue[0].speed, 1.5)
  g.clock = 15
  g.produce(0, 0.1)
  assert.equal(bay.queue[0].speed, 1)
  g.clock = 60
  assert.ok(g.overdrive(bay))
})
test('Hold fire and retreat suppress weapon shots while normal orders re-enable them', () => {
  const g = create(),
    a = spawn(g, { x: 75, z: 75 }),
    b = spawn(g, { x: 78, z: 76 }, 1, 1)
  g.refresh()
  a.silent = true
  g.act(a, 0.05)
  assert.equal(g.shots.length, 0)
  a.silent = false
  g.retreat([a])
  g.act(a, 0.05)
  assert.equal(g.shots.length, 0)
  assert.ok(dist(a.orders[0], g.teams[0].core) < 10)
  const repair = g.add(0, g.teams[0].book.buildings[16], 50, 110)
  g.refresh()
  g.retreat([a])
  assert.ok(dist(a.orders[0], repair) < 10)
  g.order([a], b, b)
  g.act(a, 0.05)
  assert.equal(g.shots.length, 1)
})
test('Veterancy requires two and five kills, stays local to the unit and caps at 20%', () => {
  const g = create(),
    a = spawn(g, { x: 68, z: 60 })
  for (let n = 1; n <= 6; n++) {
    const v = spawn(g, { x: 70, z: 60 }, 1, 1)
    v.hp = 1
    g.hit({ u: a, v, g: 'pulse', x: 70, z: 60 })
    assert.equal(a.rank, n < 2 ? 0 : n < 5 ? 1 : 2)
  }
  const b = spawn(g, { x: 70, z: 60 }, 34, 1)
  g.hit({ u: a, v: b, g: 'pulse', x: 70, z: 60 })
  assert.equal(b.hp, b.d.hp - a.d.dmg * 1.2)
  assert.equal(spawn(g, a).rank, 0)
})
test('Stacked engineer assistance caps at two and stops when they move away', () => {
  const g = create(),
    s = g.teams[0],
    site = g.build(0, s.book.buildings[3], { x: 32, z: 161 })
  const team = [0, 1, 2].map((i) => spawn(g, { x: 32 + i * 2, z: 153 }, 0))
  g.refresh()
  g.produce(0, 1)
  assert.equal(site.site.speed, 1.5)
  for (const v of team) v.z -= 20
  g.produce(0, 1)
  assert.equal(site.site.speed, 1)
})
test('Partial salvage preserves excess metal until capacity opens up', () => {
  const g = create(),
    s = g.teams[0],
    eng = s.army.find((u) => u.d.gun === 'build')
  const w = { x: eng.x, z: eng.z, m: 100, age: 0 }
  g.scrap.push(w)
  s.m = s.cap - 20
  g.act(eng, 0.05)
  assert.equal(w.m, 80)
  assert.equal(s.m, s.cap)
  s.m -= 85
  g.act(eng, 0.05)
  assert.equal(w.m, 0)
  assert.equal(s.salvaged, 100)
})
test('Interception picks the most imminent missile regardless of launch order', () => {
  const g = create(),
    s = g.teams[0],
    v = g.add(0, s.book.buildings[19], 85, 84)
  const a = spawn(g, { x: 92, z: 84 }, 10, 1)
  g.add(0, s.book.buildings[13], 80, 84)
  g.refresh()
  for (const time of [0.8, 0.15]) {
    g.fire(a, v)
    g.shots.at(-1).time = g.shots.at(-1).life = time
  }
  g.updateShots(0.05)
  assert.equal(g.shots.length, 1)
  assert.equal(g.shots[0].time, 0.8)
})
test('Factories copy the entire rally route and preserve existing orders on replacement', () => {
  const g = create(),
    s = g.teams[0],
    bay = s.army.find(factory)
  for (const x of [60, 80, 110]) g.order([bay], { x, z: 100 }, null, x !== 60)
  g.train(bay, s.book.units[1])
  g.produce(0, 5)
  g.order([bay], { x: 70, z: 80 })
  assert.deepEqual(
    g.all.at(-1).orders.map((v) => v.x),
    [60, 80, 110],
  )
  assert.equal(bay.waypoints.length, 0)
})
test('Apex formation stays separated at all four corners', () => {
  const g = create(),
    team = Array.from({ length: 9 }, (_, j) =>
      spawn(g, { x: 60 + 5 * j, z: 65 }, 34),
    )
  for (const x of [0, 180])
    for (const z of [0, 180]) {
      g.order(team, { x, z })
      for (const u of team)
        for (const v of team)
          if (u !== v) assert.ok(dist(u.orders[0], v.orders[0]) >= 4.7499)
    }
})
