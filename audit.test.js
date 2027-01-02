import test from 'node:test'
import assert from 'node:assert/strict'
import {Battle, factory, is} from './battle.js'
import {BIODOME} from './catalog.js'
import {frame, clientGame, applyFrame, interpolate} from './frames.js'
import {execute, extra, packet} from './orders.js'

const match = (mode='nexus') => new Battle(0,1,1,51,0,mode,
  {slots:[0,1,2,3],factions:[0,1,2,3],network:true,ai:[]})
const snapshot = (g,t) => JSON.parse(JSON.stringify(frame(g,t)))

test('Mutual repairs survive JSON transport and resolve to the correct local units',()=>{
  const g=match(), team=g.teams[2], a=team.army.find(u=>u.d.gun==='build')
  const b=g.add(2,a.d,a.x+4,a.z)
  a.hp-=40
  b.hp-=40
  g.refresh()
  g.tick(.05)
  assert.equal(a.repairing,b)
  assert.equal(b.repairing,a)
  assert.equal(snapshot(g,2).units.find(v=>v.id===a.id).repairing,b.id)
  const client=clientGame(snapshot(g,2),()=>{})
  const local=client.all.find(v=>v.id===a.id)
  assert.equal(local.repairing.id,b.id)
  assert.equal(local.repairing.repairing,local)
  g.damage(b,1,1e6)
  applyFrame(client,snapshot(g,2))
  assert.ok(!local.repairing)
})

test('Nearest and priority targeting use the full biodome radius, with no extra reach',()=>{
  for(const priority of [0,1,2]){
    const g=match(), s=g.teams[0], u=s.army.find(v=>v.d.i===1&&!v.d.b)
    const d=g.teams[1].book.structures[BIODOME]
    const dome=g.add(1,d,u.x+g.reach(u)+d.r+.05,u.z)
    u.priority=priority
    g.refresh()
    g.act(u,.05)
    assert.equal(g.shots.length,0)
    dome.x-=.1
    g.act(u,.05)
    assert.equal(g.shots[0]?.v,dome)
  }
})

test('Eliminated commanders cannot land a second simultaneous orbital strike',()=>{
  const g=match(), [a,b,c]=g.teams
  b.core.hp=c.core.hp=1
  assert.ok(g.scan(0,b.core)&&g.scan(1,c.core))
  assert.ok(g.strike(0,b.core)&&g.strike(1,c.core))
  g.clock=3
  g.objectives(.05)
  assert.ok(b.out)
  assert.equal(c.core.hp,1)
  g.end=0
  assert.equal(g.strike(2,c.core),false)
  assert.equal(c.e,1450)
})

test('A non-host seat can issue every action once per click through the network client',()=>{
  const g=match(), t=3, s=g.teams[t], {units,buildings,structures}=s.book
  const bay=s.army.find(factory), engineer=s.army.find(u=>u.d.gun==='build')
  const fighters=s.army.filter(u=>!u.d.b&&u.d.dmg)
  const [tank,leader]=fighters
  const air=g.add(t,units[23],s.core.x,s.core.z)
  const spare=g.add(t,buildings[0],s.core.x+20,s.core.z)
  const ring=g.map.gates[3], runner=g.add(t,units[1],ring.x,ring.z)
  const foe=g.add(0,g.teams[0].book.units[1],leader.x+2,leader.z)
  s.e=4800
  bay.hp-=80
  g.refresh()
  const sent=[]
  const client=clientGame(snapshot(g,t),msg=>sent.push(msg))
  const local=u=>client.all.find(v=>v.id===u.id)
  const helpers=new Set(['hold','repeat','stop','silent','deployLoop','transfer','jump',
    'refit','scrapUnit','deploy','discharge','designate'])
  const tested=new Set()
  function issue(name,...args){
    if(helpers.has(name))extra(client,name,...args)
    else client[name](...args)
    assert.equal(sent.length,1,name)
    const msg=JSON.parse(JSON.stringify(sent.pop()))
    assert.equal(msg.name,name)
    assert.equal(execute(g,t,msg),true,name)
    tested.add(name)
    applyFrame(client,snapshot(g,t))
    assert.equal(client.teams[0].m,s.m,name)
    assert.equal(client.teams[0].e,s.e,name)
  }
  const a=local(bay), u=local(tank), wing=[local(air)], squad=[u], p={x:230,z:70}
  const route=[p,{x:230,z:84}]
  issue('setReserve',0,300)
  issue('configureBay',a,2,true)
  issue('batch',a,units[2],2)
  issue('prioritize',a,1)
  issue('setFunding',a,true)
  issue('overdrive',a)
  issue('transfer',a,0,local(spare))
  issue('repeat',a,true)
  issue('hold',a,true)
  issue('cancel',a,0)
  issue('distribute',0,units[1],3)
  assert.equal(spare.queue.length,4)
  assert.ok(bay.hold&&bay.repeat&&bay.funding)
  issue('deployLoop',a,route)
  assert.equal(bay.deployLoop.length,2)
  issue('patch',a)
  issue('fortify',a)
  issue('link',a)
  issue('cyclePriority',local(s.core))
  issue('build',0,structures[BIODOME],g.homePoint(t,14,128))
  assert.ok(is(g.all.at(-1),BIODOME))
  issue('recycle',local(s.army.find(v=>is(v,6))))
  issue('activate',0)
  issue('setFormation',0,'Line')
  issue('mobilePolicy',squad,'focus',2)
  issue('brace',squad,true)
  issue('silent',squad,true)
  issue('order',squad,p,local(foe),false,true)
  assert.equal(tank.orders[0].target,foe)
  issue('patrol',squad,p)
  issue('circuit',squad,route)
  issue('guard',squad,local(leader))
  issue('retreat',squad)
  issue('stop',squad)
  assert.equal(tank.orders.length,0)
  issue('salvage',[local(engineer)])
  issue('fly',wing,3)
  issue('burn',wing)
  issue('escort',wing,local(leader))
  assert.equal(air.orders[0].escort,leader)
  issue('jump',0,3,[local(runner)])
  issue('refit',u)
  issue('deploy',0,u)
  issue('designate',0,local(foe))
  issue('discharge',0)
  issue('scan',0,p)
  issue('strike',0,p)
  issue('scrapUnit',u)
  assert.ok(!g.all.includes(tank))
  assert.equal(g.teams[0].e,1450)
  assert.equal(tested.size,41)
  leader.x+=1
  applyFrame(client,snapshot(g,t))
  const moving=local(leader)
  interpolate(client,moving.slide.now+50)
  assert.equal(moving.x,leader.x-.5)
  interpolate(client,moving.slide.now+150)
  assert.equal(moving.x,leader.x)
})

test('Expired reconnect tickets return the player to the lobby instead of a frozen match',async t=>{
  const original=new Map()
  const replace=(key,value)=>{
    original.set(key,Object.getOwnPropertyDescriptor(globalThis,key))
    Object.defineProperty(globalThis,key,{configurable:true,value})
  }
  t.after(()=>{
    for(const [key,descriptor] of original){
      if(descriptor)Object.defineProperty(globalThis,key,descriptor)
      else delete globalThis[key]
    }
  })
  const sockets=[],storage=new Map()
  replace('location',{hostname:'localhost',host:'localhost:8133',protocol:'http:'})
  replace('document',{getElementById:()=>null})
  replace('sessionStorage',{
    getItem:key=>storage.get(key)??null,
    setItem:(key,value)=>storage.set(key,value),
    removeItem:key=>storage.delete(key)
  })
  replace('WebSocket',class {
    constructor(){sockets.push(this)}
    readyState=1
    send(text){this.last=JSON.parse(text)}
    receive(data){this.onmessage({data:JSON.stringify(data)})}
    close(){this.readyState=3}
  })
  const {connect,session}=await import('./rooms.js')
  const errors=[]
  const leave=connect({onError:text=>errors.push(text),notice:()=>{},onStart:()=>{}})
  t.after(leave)
  const first=sockets[0]
  first.onopen()
  first.receive({op:'ticket',code:'1234ABCD',token:'sample'})
  first.receive(snapshot(match(),0))
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(session().code,'1234ABCD')
  t.mock.timers.enable({apis:["setTimeout"]})
  first.onclose()
  t.mock.timers.tick(701)
  const second=sockets[1]
  second.onopen()
  assert.equal(second.last.op,'resume')
  second.receive({op:'issue',text:'Your seat has expired.'})
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(errors,['Your seat has expired.'])
  assert.equal(session(),null)
  assert.equal(second.readyState,3)
})

test('Live fire binds both endpoints, warns once, and drops rounds outside vision',()=>{
  const g=match(), t=1, target=g.teams[t].army.find(v=>v.d.dmg&&!v.d.b)
  const attacker=g.add(2,g.teams[2].book.units[10],target.x+4,target.z)
  g.refresh()
  const c=clientGame(snapshot(g,t),()=>{})
  g.fire(attacker,target)
  assert.ok(g.strike(2,target))
  for(let i=0;i<2;i++)applyFrame(c,snapshot(g,t))
  assert.equal(c.alerts.filter(a=>a.label==='Incoming strike').length,1)
  assert.equal(c.shots[0].v,c.all.find(u=>u.id===target.id))
  assert.equal(c.shots[0].u,c.all.find(u=>u.id===attacker.id))
  attacker.x=180
  g.refresh()
  applyFrame(c,snapshot(g,t))
  assert.equal(c.shots.length,0)
})

test('Factory accelerators, shields and flight lanes apply to their intended targets',()=>{
  const g=match(), s=g.teams[0], bay=s.army.find(factory)
  const [a,b]=s.army.filter(u=>u.d.dmg&&!u.d.b)
  const air=g.add(0,s.book.units[23],a.x,a.z)
  g.add(0,s.book.buildings[18],bay.x+10,bay.z)
  g.add(0,s.book.buildings[17],a.x+5,a.z)
  g.refresh()
  assert.equal(g.finishTime(bay,13.5),10)
  const before=a.hp
  g.damage(a,1,100)
  assert.equal(a.hp,before-70)
  g.order([b],a)
  assert.ok(g.escort([air],b))
  assert.ok(g.map.sky.lanes.every(path=>path.every(p=>g.map.sky.contains(p))))
})

test('Veteran AI spends surplus on refits and launches both Crown and Nexus waves',()=>{
  for(const mode of ['crown','nexus']){
    const g=match(mode), s=g.teams[1]
    s.ai=true
    s.m=2400
    s.e=4800
    g.clock=s.nextWave
    g.think()
    assert.equal(s.wave,1)
    assert.ok(s.army.some(u=>u.refit))
    assert.ok(s.army.some(u=>u.orders.length))
  }
})

test('Server permits a 32-step route and rejects overflow without changing it',()=>{
  const g=match(), u=g.teams[1].army.find(u=>!u.d.b)
  const send=()=>execute(g,1,packet('order',[[u],{x:202,z:42},null,true,false]))
  for(let i=0;i<32;i++)assert.ok(send())
  assert.equal(send(),false)
  assert.equal(u.orders.length,32)
})

test('The HUD atlas preserves 56 slots per faction, including the Nexus in the last row',async()=>{
  const {atlasEntries}=await import('./atlas.js')
  assert.equal(atlasEntries.length,224)
  assert.equal(Math.ceil(atlasEntries.length/11),21)
  for(const [i,d] of atlasEntries.entries()){
    assert.equal(d.f*56+(d.b?35:0)+d.i,i)
    if(i%56===55)assert.equal(d.role,'Command core')
  }
})
