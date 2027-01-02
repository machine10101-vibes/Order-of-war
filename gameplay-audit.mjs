// Extended deterministic match checks. Run separately from the quick unit tests.
// node gameplay-audit.mjs [map-id ...]
import assert from 'node:assert/strict'
import {Battle} from './battle.js'
import {frame, clientGame, applyFrame} from './frames.js'
import {checkpoint, restore} from './checkpoint.js'
import {frontiers} from './maps.js'

const modes=['nexus','control','crown']
function simulate(id,mode,duel){
  const factions=duel?[0,1]:[0,1,2,3]
  const level=duel?1:(id+modes.indexOf(mode))%3
  const g=new Battle(0,1,level,7+id,id,mode,{
    slots:[...factions],factions,ai:duel?[1]:[0,1,2,3]
  })
  const clients=[]
  for(let i=0;i<(duel?9600:2400)&&g.end===null;i++){
    g.tick(.05)
    if(i%60)continue
    for(const [t,s] of g.teams.entries()){
      for(const v of [s.m,s.e,s.o,s.score])assert(Number.isFinite(v)&&v>=0)
      if(s.out)continue
      const data=JSON.parse(JSON.stringify(frame(g,t)))
      if(clients[t])applyFrame(clients[t],data)
      else clients[t]=clientGame(data,()=>{})
      assert.equal(clients[t].teams[0].core.id,s.core.id)
      assert.ok(clients[t].teams[0].core.hp>0)
    }
    for(const u of g.all){
      assert.ok(u.hp>0&&u.hp<=u.d.hp+.001)
      assert.ok(Math.min(u.x,u.z,g.size-u.x,g.size-u.z)>=0)
    }
    if(g.end===null&&i===1200)assert.equal(restore(checkpoint(g)).game.clock,g.clock)
  }
  if(duel){
    assert.equal(g.end,1,'Veteran must beat an idle defender within eight minutes')
    if(mode==='nexus')assert.ok(g.teams[0].out)
    else assert.equal(g.teams[1].score,mode==='control'?90:60)
  }
  return g.clock.toFixed(1)
}

const maps=process.argv.length>2?process.argv.slice(2).map(Number):frontiers.map(m=>m.id)
for(const id of maps){
  assert.ok(frontiers[id],'Unknown battlefield')
  for(const mode of modes){
    const label=frontiers[id].name+' / '+mode
    try{
      const sample=simulate(id,mode,false)
      const duel=simulate(id,mode,true)
      console.log(label+' · four armies '+sample+' s · veteran won at '+duel+' s')
    }catch(error){
      throw new Error(label,{cause:error})
    }
  }
}
