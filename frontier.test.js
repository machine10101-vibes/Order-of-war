import test from 'node:test'
import assert from 'node:assert/strict'
import {maps,frontiers} from './maps.js'
import {positions,turn} from './frontier.js'
import {Battle} from './battle.js'
import {frame,clientGame,applyFrame} from './frames.js'
import {execute,packet} from './orders.js'
import {restore,checkpoint} from './checkpoint.js'

const make=(mode='nexus',network=true,map=0,first=0,ai=[])=>new Battle(0,1,1,421,map,mode,
  {factions:[0,1,2,3],slots:positions(first,4),network,ai})
const mobile=(g,t)=>g.teams[t].army.find(u=>!u.d.b&&!u.d.air)
test('16 theatres with four separated, level bases, equal starting income and connected roads',()=>{
  assert.equal(frontiers.length,16)
  for(const m of frontiers){
    assert.equal(m.size**2,4*maps[m.id].size**2)
    assert.equal(m.relays.length,5)
    assert.equal(m.veins.length,24)
    const g=make('nexus',false,m.id,m.id%4,[1,2,3])
    for(const [i,s] of g.teams.entries()){
      const p=m.starts[g.slots[i]]
      assert.deepEqual({x:s.core.x,z:s.core.z},p)
      assert.equal(s.mi,27)
      assert.equal(s.ei,44)
      assert.equal(s.army.length,9)
      for(const v of s.army)assert.ok(Math.abs(m.height(v.x,v.z))<.01)
      for(const q of m.starts)if(p!==q)assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>260)
      assert.ok(m.route.spurs.some(([a])=>Math.hypot(a.x-p.x,a.z-p.z)<27))
      for(const group of [m.posts,m.gates,m.signals,m.pads,m.clearings,m.stations,m.vents,m.route.caches]){
        assert.equal(group.length,4)
        const {x,z}=group[i]
        assert.deepEqual({x,z},turn(group[0],i))
      }
    }
    const sites=[...m.posts,...m.gates,...m.signals,...m.pads,...m.clearings,...m.stations,...m.vents,...m.route.caches,...m.veins,...m.relays,...m.cover]
    for(const [i,p] of sites.entries())for(const q of sites.slice(0,i))
      assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>10,m.name)
    for(const p of m.clearings)assert.ok(m.route.offset(p.x,p.z)>10)
    const key=p=>[p.x,p.z].join()
    const reached=new Set([key(m.crown)])
    for(let i=0;i<m.route.spurs.length;i++)for(const [a,b] of m.route.spurs)
      if(reached.has(key(a))||reached.has(key(b)))reached.add(key(a)).add(key(b))
    for(const p of [...m.relays,...m.route.caches])assert.ok(reached.has(key(p)))
  }
})
test('elimination, three-way contest and majority control work from every corner',()=>{
  const g=make('control')
  for(const t of [1,2,3])Object.assign(mobile(g,t),{x:180,z:180})
  g.capture(6)
  assert.equal(g.relays[0].contested,true)
  assert.equal(g.relays[0].owner,null)
  g.eliminate(1);g.eliminate(2)
  assert.equal(g.end,null)
  g.capture(6)
  assert.equal(g.relays[0].owner,3)
  g.relays[1].owner=3;g.objectives(1)
  assert.equal(g.teams[3].score,0)
  g.relays[2].owner=3;g.teams[3].score=89;g.objectives(1)
  assert.equal(g.end,3)
  assert.equal(frame(g,3).end,0)
})
test('four-army skirmish restores AI ownership, surviving teams and extended coordinates',()=>{
  const g=make('nexus',false,11,3,[1,2,3])
  for(let i=0;i<220;i++)g.tick(.05)
  g.eliminate(1);g.tick(.05)
  const h=restore(checkpoint(g)).game
  assert.equal(h.map,g.map)
  assert.deepEqual(h.slots,[3,2,1,0])
  assert.equal(h.teams[1].out,true)
  assert.ok(h.teams[2].ai&&h.teams[3].ai)
  h.tick(.05);h.eliminate(2);assert.equal(h.end,null)
  h.eliminate(3);assert.equal(h.end,0)
})
test('filtered snapshots remap line of sight, guard hidden targets and enforce player ownership',()=>{
  const g=make(),u=mobile(g,3),v=mobile(g,2)
  const read=()=>JSON.parse(JSON.stringify(frame(g,3)))
  const c=clientGame(read(),()=>{})
  assert.equal(c.teams[0].f,3)
  assert.equal(c.teams[1].m,undefined)
  assert.equal(c.all.length,9)
  assert.equal(execute(g,3,packet('order',[[v],u])),false)
  assert.equal(execute(g,3,packet('order',[[u],u,v])),false)
  assert.equal(execute(g,3,packet('order',[[u],{x:361,z:340}])),false)
  assert.equal(execute(g,3,packet('scan',[0,v])),true)
  assert.equal(g.teams[0].e,1450)
  assert.equal(g.teams[3].e,1150)
  g.refresh();applyFrame(c,read())
  const seen=c.all.find(o=>o.id===v.id)
  assert.ok(seen&&c.sees(0,seen))
  assert.equal(seen.t,3)
  assert.equal(execute(g,3,packet('order',[[u],v,v])),true)
  g.teams[3].pulse=null;g.refresh()
  applyFrame(c,read())
  assert.ok(!c.all.includes(seen)&&seen.hp===0)
  assert.equal(c.all.find(o=>o.id===u.id).orders[0].target,undefined)
  g.eliminate(0);assert.equal(g.end,null)
  g.eliminate(3);assert.equal(frame(g,3).end,-1)
  g.eliminate(1);assert.equal(g.end,2)
})
