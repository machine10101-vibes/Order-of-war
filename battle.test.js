import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Battle, factory } from './battle.js'
import { books, BIODOME } from './catalog.js'
function run(game, seconds) {
  for (let i = 0; i < Math.ceil(seconds * 20) && game.end === null; i++)
    game.tick(0.05)
}
test('four complete faction catalogs can be fabricated by their own factories and Nexus', () => {
  assert.equal(books.length, 4)
  for (const [f, book] of books.entries()) {
    assert.equal(new Set(book.units.map((d) => d.name)).size, 35)
    assert.equal(new Set(book.buildings.map((d) => d.name)).size, 21)
    for (const d of book.buildings) {
      const g = new Battle(f, (f + 1) % 4)
      const site = g.build(0, d, { x: 33, z: 159 })
      assert.ok(site)
      run(g, d.time + 0.4)
      assert.equal(site.site, null)
      assert.ok(Math.abs(site.hp - d.hp) < 0.01)
    }
    for (const d of book.units) {
      const g = new Battle(f, (f + 1) % 4)
      const producer = g.add(0, book.buildings[d.line], 33, 159)
      const before = g.all.filter((u) => u.d === d).length
      assert.ok(g.train(producer, d))
      run(g, d.time + 0.5)
      assert.equal(g.all.filter((u) => u.d === d).length, before + 1, d.name)
    }
  }
})
test('construction needs space and a builder, then drains resources over time', () => {
  const g = new Battle(),
    s = g.teams[0],
    d = s.book.buildings[3]
  assert.equal(g.build(0, d, { x: 32, z: 148 }), undefined)
  assert.equal(g.build(0, d, { x: 90, z: 90 }), undefined)
  const a = g.build(0, d, { x: 32, z: 161 })
  s.m = 0
  s.e = 0
  run(g, 1)
  assert.ok(s.rate < 1 && a.site.p > 0)
  g.cancel(a)
  assert.ok(!g.all.includes(a))
  assert.ok(Math.abs(s.m - 27) < 0.001)
})
test('factory cancellation refunds the partial cost', () => {
  const g = new Battle(),
    s = g.teams[0],
    bay = s.army.find(factory)
  assert.equal(g.train(bay, s.book.units[8]), false)
  g.train(bay, s.book.units[1])
  run(g, 1)
  g.cancel(bay)
  assert.equal(bay.queue.length, 0)
  assert.ok(Math.abs(s.m - 977) < 0.001)
})
test('a missile guard destroys rockets before impact', () => {
  for (const guard of [false, true]) {
    const g = new Battle()
    const target = g.add(0, books[0].buildings[19], 85, 84)
    const launcher = g.add(1, books[1].units[10], 100, 84)
    if (guard) g.add(0, books[0].buildings[13], 80, 84)
    g.fire(launcher, target)
    run(g, 0.8)
    assert.equal(target.hp === target.d.hp, guard)
  }
})
test('moving engineers salvage wreckage automatically', () => {
  const g = new Battle()
  g.scrap.push({ x: 39, z: 139, m: 100, r: 1, age: 0 })
  run(g, 0.1)
  assert.equal(g.scrap.length, 0)
  assert.ok(g.teams[0].m >= 1050)
})
test('hostile AI builds forces, attacks, and wins an undefended game', () => {
  const g = new Battle(0, 1, 1, 42)
  run(g, 360)
  assert.ok(g.wave > 0)
  assert.equal(g.end, 1)
  assert.ok(g.teams[1].kills > 0)
})
test('player can build siege works, queue an assault, and defeat a live AI', () => {
  const g = new Battle(2, 0, 0, 19),
    s = g.teams[0]
  const works = g.build(0, s.book.buildings[4], { x: 45, z: 126 })
  const forge = g.build(0, s.book.buildings[2], { x: 29, z: 125 })
  g.build(0, s.book.buildings[7], { x: 19, z: 145 })
  g.build(0, s.book.buildings[5], { x: 51, z: 157 })
  g.build(0, s.book.buildings[8], { x: 39, z: 155 })
  g.build(0, s.book.buildings[8], { x: 39, z: 161 })
  g.build(0, s.book.buildings[7], { x: 24, z: 162 })
  assert.ok(g.build(0, s.book.structures[BIODOME], { x: 14, z: 128 }))
  run(g, 65)
  for (let j = 0; j < 7; j++) {
    g.train(works, s.book.units[32])
    g.train(forge, s.book.units[16])
  }
  run(g, 86)
  const force = g.all.filter((v) => !v.t && !v.d.b && v.d.dmg)
  g.order(force, g.teams[1].core, g.teams[1].core)
  run(g, 180)
  assert.equal(force.length, 18)
  assert.equal(g.end, 0)
})
