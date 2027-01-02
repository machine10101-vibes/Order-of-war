import test from 'node:test'
import assert from 'node:assert/strict'
import {Battle,dist} from './battle.js'
import {frontiers} from './maps.js'
import {execute,packet} from './orders.js'
import {frame,clientGame,applyFrame} from './frames.js'
import {checkpoint,restore} from './checkpoint.js'
const play=id=>new Battle(0,1,1,42,id,'nexus',{slots:[0,1,2,3],factions:[0,1,2,3],ai:[]})

test('Grid preview and authoritative placement agree in every corner of every theatre',()=>{
  for(const map of frontiers)for(const t of [0,1,2,3]){
    const g=play(map.id),s=g.teams[t],d=s.book.buildings[6]
    const p=g.homePoint(t,33.3,159.3)
    const client=clientGame(frame(g,t),()=>{})
    const preview=client.snap(d,p)
    assert.equal(preview.x%2+preview.z%2,0)
    assert.equal(client.siteError(0,d,p),'')
    assert.ok(execute(g,t,packet('build',[0,d,p])))
    const site=g.all.at(-1)
    assert.equal(dist(site,preview),0)
    assert.equal(site.t,t)
    assert.match(g.siteError(t,d,p),/obstructed/)
    assert.ok(!execute(g,t,packet('build',[0,d,{x:10,z:168}])))
  }
})
test('Only a completed friendly foundation extends the 32 m network',()=>{
  const g=play(0),d=g.teams[0].book.buildings[19]
  const site=g.build(0,d,{x:18,z:322})
  assert.ok(site)
  const p={x:18,z:352}
  assert.equal(g.anchor(0,p),null)
  site.site=null
  assert.equal(g.anchor(0,p),site)
  assert.equal(g.anchor(0,{x:18,z:354}),site)
  assert.equal(g.anchor(0,{x:18,z:356}),null)
  assert.equal(g.anchor(1,p),null)
  site.hp=0
  assert.equal(g.anchor(0,p),null)
})
test('Seams block sites, survive saves and break once into salvage for both clients',()=>{
  for(const map of frontiers){
    const g=play(map.id),s=g.teams[0],d=s.book.buildings[19],v=g.outcrops[0]
    assert.equal(g.outcrops.length,32)
    for(const p of g.outcrops)assert.ok(g.map.route.offset(p.x,p.z)>8)
    assert.match(g.siteError(0,d,v),/engineer/)
    const other=clientGame(frame(g,1),()=>{})
    g.fracture(v,1,60)
    const saved=restore(checkpoint(g)).game
    assert.equal(saved.outcrops[0].hp,60)
    g.fracture(v,1,60)
    g.fracture(v,1,60)
    applyFrame(other,frame(g,1))
    assert.equal(other.outcrops[0].hp,0)
    assert.equal(g.scrap.length,1)
    assert.equal(g.scrap[0].m,60)
    g.add(0,d,v.x+12,v.z)
    assert.equal(g.siteError(0,d,v),'')
    assert.equal(map.outcrops[0].hp,undefined)
  }
})
test('Engineer breaks nearby rock and collects metal, leaving other seams intact',()=>{
  const g=play(4),s=g.teams[0],v=g.outcrops[0]
  const u=g.add(0,s.book.units[0],v.x+6,v.z)
  g.refresh()
  const m=s.m
  for(let i=0;i<51;i++)g.act(u,.1)
  assert.equal(v.hp,0)
  assert.equal(s.m,m+60)
  assert.equal(g.outcrops[1].hp,120)
})
