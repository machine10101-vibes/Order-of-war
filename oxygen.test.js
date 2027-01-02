import test from 'node:test'
import assert from 'node:assert/strict'
import {Battle, factory, is} from './battle.js'
import {books, BIODOME, oxygen} from './catalog.js'
import {frame, clientGame} from './frames.js'
import {packet, execute} from './orders.js'
import {restore, checkpoint} from './checkpoint.js'
import {frontiers} from './maps.js'
const four=map=>new Battle(0,1,1,42,map,'nexus',{slots:[0,1,2,3],factions:[0,1,2,3],ai:[]})
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' vs '+y)

test('All four factions can rebuild oxygen from zero without losing queued units',()=>{
  for(const [f,b] of books.entries()){
    const g=new Battle(f,(f+1)%4),s=g.teams[0],bay=s.army.find(factory)
    assert.ok(b.units.every(u=>u.o>0))
    assert.equal(s.o,120)
    assert.equal(s.oi,0)
    assert.equal(s.oCap,240)
    s.o=0
    g.train(bay,b.units[0])
    const dome=g.build(0,b.structures[BIODOME],{x:14,z:128})
    assert.ok(dome.site)
    for(let i=0;i<1000&&dome.site;i++){
      assert.equal(s.oi,0)
      g.produce(0,.05)
      assert.equal(bay.queue[0].p,0)
    }
    assert.equal(s.oi,8)
    assert.equal(s.oCap,400)
    g.produce(0,.1)
    assert.ok(bay.queue[0].p>0)
    g.cancel(bay)
    near(s.o,.8)
    s.o=399
    g.produce(0,1)
    assert.equal(s.o,400)
    g.damage(dome,1,1e6)
    assert.equal(s.o,240)
    assert.equal(s.oi,0)
  }
})
test('Urgent units receive scarce oxygen first and cancellation refunds the paid amount once',()=>{
  const g=new Battle(),s=g.teams[0],a=s.army.find(factory),b=g.add(0,s.book.buildings[0],12,120)
  const unit=s.book.units[0]
  for(const u of [a,b])g.train(u,unit)
  b.funding=true
  s.o=.01
  g.produce(0,.2)
  near(s.o,0)
  assert.equal(a.queue[0].p,0)
  near(b.queue[0].p*unit.o,.01)
  assert.ok(s.oxygenLimited)
  g.cancel(b)
  g.cancel(b)
  near(s.o,.01)
})
test('All former dome sites allow construction and AI builds oxygen on every map and starting corner',()=>{
  for(const map of frontiers){
    const g=four(map.id)
    for(const p of map.clearings){
      const engineer=g.teams[0].army.find(v=>v.d.gun==='build')
      Object.assign(engineer,{x:p.x-10,z:p.z})
      assert.match(g.siteError(0,g.teams[0].book.structures[BIODOME],p),/32 m/)
      g.add(0,g.teams[0].book.buildings[19],p.x+12,p.z)
      assert.equal(g.siteError(0,g.teams[0].book.structures[BIODOME],p),'',map.name)
    }
    const a=four(map.id)
    for(const [t,s] of a.teams.entries()){
      s.ai=true
      for(let j=0;j<4;j++)a.commandAI(t,s)
      assert.ok(a.all.some(u=>u.t===t&&is(u,BIODOME)),map.name+' corner '+t)
    }
  }
})
test('Network orders preserve the Nexus ID and keep the oxygen budget private',()=>{
  const g=four(0),s=g.teams[2],p=g.homePoint(2,14,128)
  assert.equal(execute(g,2,packet('build',[0,s.book.core,p])),false)
  assert.equal(execute(g,2,packet('build',[0,s.book.structures[BIODOME],p])),true)
  const view=clientGame(JSON.parse(JSON.stringify(frame(g,2))),()=>{})
  assert.equal(view.teams[0].core.d,s.book.core)
  assert.equal(view.all.find(u=>is(u,BIODOME)).site.d,s.book.structures[BIODOME])
  assert.equal(view.teams[0].o,oxygen.start)
  for(const enemy of view.teams.slice(1))assert.equal(enemy.o,undefined)
})
test('Checkpoints restore dome production, recycling and pre-oxygen reserves',()=>{
  const g=four(8),s=g.teams[0]
  g.add(0,s.book.structures[BIODOME],25,290)
  g.refresh()
  s.o=351
  const restored=restore(checkpoint(g)).game,r=restored.teams[0]
  assert.equal(r.o,351)
  assert.equal(r.oi,8)
  assert.ok(restored.recycle(r.army.find(u=>is(u,BIODOME))))
  assert.equal(r.o,240)
  assert.equal(r.oi,0)
  delete r.o
  assert.equal(restore(checkpoint(restored)).game.teams[0].o,120)
})
