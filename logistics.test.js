import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Battle,dist,factory} from './battle.js'
import {books} from './catalog.js'
import {maps} from './maps.js'
import {checkpoint,restore} from './checkpoint.js'
import {reloadPads} from './depots.js'
const make=(map=0)=>new Battle(0,2,1,423,map)
const tick=(g,count)=>{for(let i=0;i<count;i++)g.tick(.05)}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
const prime=(g,n)=>{for(let i=0;i<n;i++){g.clock+=.05;reloadPads(g,.05)}}

test('All 32 rearming platforms are level, mirrored and clear of other sites',()=>{
 const names=new Set(),locations=new Set()
 for(const m of maps){
  const [a,b]=m.pads
  names.add(a.name)
  near(a.x+b.x,180);near(a.z+b.z,180)
  const g=make(m.id)
  for(const p of m.pads){
   locations.add(p.x+','+p.z)
   assert.equal(m.height(p.x,p.z),m.height(p.x+2,p.z-2))
   for(const v of [...m.veins,...m.stations,...m.relays,...m.vents,...m.cover,...m.route.caches,...m.signals])
    assert.ok(dist(p,v)>16,m.name)
   assert.match(g.siteError(0,books[0].buildings[0],p),/rearm/)
  }
 }
 assert.equal(names.size,16)
 assert.equal(locations.size,32)
})
test('Only armed ground units receive the fire bonus, which follows them off the pad and expires',()=>{
 const g=make(),p=g.pads[0]
 const [tank,air,worker]=[7,23,0].map(i=>g.add(0,books[0].units[i],p.x,p.z))
 prime(g,59);assert.ok(!tank.primedUntil)
 prime(g,1);assert.ok(tank.primedUntil&&!air.primedUntil&&!worker.primedUntil)
 tank.x+=12;const v=g.teams[1].core
 g.fire(tank,v);near(tank.cool,tank.d.reload/1.25)
 prime(g,401);g.fire(tank,v);near(tank.cool,tank.d.reload)
 assert.equal(g.teams[0].reloads,1)
})
test('A contest, leaving or changing pads resets the loading timer',()=>{
 const g=make(),[p,q]=g.pads
 const u=g.add(1,books[2].units[16],p.x,p.z)
 prime(g,45)
 const foe=g.add(0,books[0].units[0],p.x,p.z)
 prime(g,1);assert.ok(p.contested)
 foe.hp=0;prime(g,22);assert.ok(!u.primedUntil)
 u.x+=8;prime(g,1);u.x=p.x;prime(g,45);assert.ok(!u.primedUntil)
 u.x=q.x;u.z=q.z;prime(g,30);assert.ok(!u.primedUntil)
 prime(g,30);assert.ok(u.primedUntil)
})
test('Checkpoint round trip preserves shots, reciprocal target orders, squads and catalog identities',()=>{
 const g=make(11),u=g.all[6],v=g.all[15]
 g.order([u],v,v);g.order([v],u,u);g.fire(u,v)
 const data=restore(checkpoint(g,[[u],[],[]],[u],{x:11,z:12,span:49})),h=data.game
 assert.equal(h.map,maps[11]);assert.equal(h.teams[0].book,books[0])
 assert.equal(data.groups[0][0],h.all[6]);assert.equal(data.selection[0],h.all[6])
 assert.equal(h.shots[0].u.orders[0].target,h.shots[0].v)
 assert.equal(h.shots[0].v.orders[0].target,h.shots[0].u)
 assert.equal(data.camera.span,49)
})
test('Restored simulation stays deterministic after new AI orders and production',()=>{
 const g=make(4)
 tick(g,1800)
 const h=restore(checkpoint(g)).game
 tick(g,600);tick(h,600)
 assert.ok(checkpoint(h)===checkpoint(g))
})
test('Reject invalid, incompatible and completed saves',()=>{
 assert.throws(()=>restore('{}'));assert.throws(()=>restore('broken'))
 const g=make();g.end=0;assert.throws(()=>checkpoint(g))
})
test('Production reserve limits urgent and regular orders but allows a manual scan',()=>{
 const g=make(),s=g.teams[0],bay=s.army.find(factory)
 g.train(bay,s.book.units[1]);s.e=800
 assert.ok(!g.setReserve(0,999));g.setReserve(0,800)
 s.ei=0;g.produce(0,1);assert.equal(bay.queue[0].p,0)
 bay.funding=true;g.produce(0,1);assert.equal(bay.queue[0].p,0)
 s.e=803;g.produce(0,1);near(s.e,800)
 assert.ok(g.scan(0,bay));near(s.e,500)
 g.setReserve(0,0);g.produce(0,.05);assert.ok(s.e<503)
})
test('Newly deployed units inherit only their factory settings, including repeats',()=>{
 const g=make(),s=g.teams[0],bay=s.army.find(factory),d=s.book.units[1]
 assert.ok(!g.configureBay(s.core,1,true))
 assert.ok(g.configureBay(bay,2,true));bay.repeat=true
 g.train(bay,d);g.produce(0,10)
 const one=g.all.at(-1);assert.ok(one.fallback);assert.equal(one.priority,2)
 g.configureBay(bay,1,false);g.produce(0,10)
 assert.equal(g.all.at(-1).priority,1);assert.equal(g.all.at(-1).fallback,false)
 assert.equal(one.priority,2)
})
test('Reinforcements split work and skip full, disabled, dead and unfinished bays',()=>{
 const g=make(),s=g.teams[0],a=s.army.find(factory),d=s.book.units[2]
 const [b,c,e,f]=[40,60,80,100].map(x=>g.add(0,a.d,x,70))
 c.hold=true;e.hp=0;f.site={d:f.d,p:0}
 assert.equal(g.distribute(0,d,5),5);assert.deepEqual([a,b,c,e,f].map(u=>u.queue.length),[3,2,0,0,0])
 assert.equal(g.distribute(0,d,45),19)
 assert.equal(g.distribute(0,d,1),0)
 assert.equal(g.distribute(0,books[1].units[1],5),0)
})
test('A partially collected cache retains both resources until collected',()=>{
 const g=make(),s=g.teams[0],c=g.caches[0],u=s.army.at(-1)
 u.x=c.x;u.z=c.z;s.m=s.cap-10;s.e=s.cap*2-20;g.objectives(.05)
 assert.deepEqual([c.m,c.e,c.taken],[170,300,false])
 g.objectives(.05);assert.equal(s.crates,0)
 s.m=0;s.e=0;g.objectives(.05);g.objectives(.05)
 assert.deepEqual([s.m,s.e,s.crates,c.taken],[170,300,1,true])
})
test('Airfield triage heals the worst percentage first and shares the rest',()=>{
 const g=make(),a=g.add(0,books[0].buildings[3],65,65)
 const [x,y]=[1,5].map(dx=>g.add(0,books[0].units[22],65+dx,65))
 x.hp-=1;y.hp-=8;g.refresh();g.act(a,.5)
 assert.equal(a.repairing,y);near(y.hp,y.d.hp-2);near(x.hp,x.d.hp-1)
 g.act(a,.21);near(x.hp,x.d.hp-.48)
})
test('A destroyed production booster immediately loses its effect',()=>{
 const g=make(),s=g.teams[0],bay=s.army.find(factory)
 const b=g.add(0,s.book.buildings[18],bay.x+10,bay.z)
 g.refresh();g.train(bay,s.book.units[1]);g.produce(0,.05);near(bay.queue[0].speed,1.35)
 b.hp=0;g.produce(0,.05);near(bay.queue[0].speed,1)
})
test('Mixed patrol preserves the factory rally point and ignores dead units',()=>{
 const g=make(),a=g.all[1],b=g.all[6],c=g.all[7]
 g.order([a],{x:66,z:78});c.hp=0
 g.patrol([a,b,c],{x:89,z:89})
 assert.equal(a.rally.x,66);assert.ok(b.orders[0].loop);assert.equal(c.orders.length,0)
})
test('Cancelling an enemy foundation releases pursuing attackers',()=>{
 const g=make(),b=g.build(0,books[0].buildings[1],{x:33,z:159}),u=g.all[16]
 g.order([u],b,b);g.cancel(b);g.act(u,.05);assert.equal(u.orders.length,0)
})
test('Every service road connects to the main route and carries the movement bonus',()=>{
 for(const m of maps)for(const [a,b] of m.route.spurs){
   assert.ok(m.route.points.some(v=>dist(v,a)===0))
   for(let j=0;j<=20;j++)assert.ok(m.route.offset(a.x+(b.x-a.x)*j/20,a.z+(b.z-a.z)*j/20)<1,m.name)
 }
})
test('Nexus AI stages available escorts for a reload and leaves the uplink garrison in place',()=>{
 const g=make(),s=g.teams[1],tower=g.signals[1]
 g.clock=65
 const guard=g.add(1,s.book.units[2],tower.x,tower.z)
 for(let k=0;k<3;k++)g.add(1,s.book.units[2],145+k*4,35)
 g.refresh();g.think()
 assert.equal(s.army.filter(u=>u.orders.some(o=>dist(o,g.pads[1])<7)).length,2)
 assert.equal(guard.orders.length,0)
})
