import {test} from 'node:test'
import assert from 'node:assert/strict'
import {books} from './catalog.js'
import {Battle,dist,factory} from './battle.js'
import {maps} from './maps.js'
import {holder,powered} from './crown.js'
import {checkpoint,restore} from './checkpoint.js'

const fresh=(id=0,mode='crown')=>new Battle(0,1,1,42,id,mode)
const spawn=(g,i=7,t=0,x=90,z=90)=>g.add(t,books[t].units[i],x,z)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)

test('Sixteen named Crown sites differ in profile, height and shape',()=>{
 assert.equal(new Set(maps.map(m=>m.crown.name)).size,16)
 assert.equal(new Set(maps.map(m=>[m.crown.type,m.crown.arms,m.crown.angle].join())).size,16)
 for(const m of maps){
   for(const [x,z] of [[95,90],[87,94],[90,85]])near(m.height(90,90),m.height(x,z))
   assert.equal(dist(m.relays[0],m.crown),0)
 }
})
test('Crown counts only occupied time and pauses on contest and departure',()=>{
 const g=fresh(),a=spawn(g)
 g.capture(6);g.objectives(14)
 const b=spawn(g,1,1);g.capture(.05);g.objectives(4)
 assert.equal(holder(g),null);assert.ok(g.relays[0].contested)
 a.x=b.x=100;g.capture(.05);g.objectives(18)
 assert.equal(g.teams[0].score,14)
 a.x=90;g.capture(.05);g.objectives(46)
 assert.equal(g.end,0);assert.equal(g.teams[0].score,60)
})
test('Crown can change sides, air cannot hold it and destroying the core still wins',()=>{
 const g=fresh(),a=spawn(g)
 g.capture(6);a.hp=0;spawn(g,23);g.capture(.05);assert.equal(holder(g),null)
 spawn(g,0,1);g.capture(6);assert.equal(g.relays[0].owner,null)
 g.capture(6);assert.equal(holder(g),1)
 g.damage(g.teams[1].core,0,1e6);assert.equal(g.end,0)
})
test('A player must occupy the field with a friendly ground unit on every map',()=>{
 for(const m of maps){
   const g=fresh(m.id,'nexus'),u=spawn(g),v=spawn(g,1,0,90+m.crown.radius,90)
   g.capture(6)
   assert.ok(powered(g,v,m.crown.type))
   assert.ok(!powered(g,spawn(g,21),m.crown.type))
   assert.ok(!powered(g,g.add(0,books[0].buildings[10],90,90),m.crown.type))
   v.x+=.1;assert.ok(!powered(g,v,m.crown.type))
   u.hp=0;g.capture(.05);assert.ok(!powered(g,v,m.crown.type))
   assert.equal(g.teams[0].score,0)
 }
})
test('Center control adjusts speed, repair, damage and reach as advertised',()=>{
 for(const m of maps){
   const g=fresh(m.id),a=spawn(g)
   g.capture(6)
   if(m.crown.type==='guard'){g.damage(a,1,100);near(a.d.hp-a.hp,85)}
   if(m.crown.type==='focus')near(g.reach(a),a.d.range+3)
   if(m.crown.type==='mend'){a.hp-=30;g.act(a,.5);near(a.d.hp-a.hp,26)}
   if(m.crown.type==='drive'){
     const target={x:110,z:90}
     g.order([a],target);g.act(a,.05)
     const d=a.x-90;a.x=90;g.relays[0].occupant=null
     g.act(a,.05);near(d,(a.x-90)*1.2)
   }
 }
})
test('A full Crown skirmish ends by score against an idle player on every map',()=>{
 for(const m of maps){
   const g=fresh(m.id)
   for(let i=0;i<4000&&g.end===null;i++)g.tick(.05)
   assert.equal(g.end,1,m.name)
   assert.equal(g.reason,'Crown secured')
 }
})
test('Ground escorts release brace, follow and detach on death',()=>{
 const g=fresh(),leader=spawn(g,0),a=spawn(g,7,0,65),b=spawn(g,1,0,66)
 g.brace([a,b],true)
 assert.equal(g.guard([a,b,leader,a,spawn(g,22)],leader),2)
 assert.ok(!a.braced&&a.orders[0].escort===leader)
 const x=a.orders[0].x;leader.x+=7;g.act(a,.05);near(a.orders[0].x,x+7)
 assert.equal(g.guard([leader],a),0)
 leader.hp=0;g.act(a,.05);assert.equal(a.orders.length,0)
})
test('Patrol circuit repeats all stops and supports reassignment',()=>{
 const g=fresh(),u=spawn(g,1),points=[{x:95,z:90},{x:95,z:95},{x:90,z:95}]
 assert.ok(g.circuit([u],points))
 let n=0
 for(let i=0;i<250;i++){
   const prev=u.orders[0];g.act(u,.05);if(prev!==u.orders[0])n++
 }
 assert.ok(n>=6);assert.equal(u.orders.length,3)
 g.order([u],{x:38,z:41});assert.equal(u.orders.length,1);assert.ok(!u.orders[0].loop)
})
test('Invalid routes preserve prior orders and cannot move factories',()=>{
 const g=fresh(),u=spawn(g),factory=g.all[1],p={x:70,z:90}
 g.order([u],p)
 for(const invalid of [[p],[p,null],[p,{x:NaN,z:8}],Array(7).fill(p)]){
   assert.ok(!g.circuit([u],invalid));assert.equal(u.orders[0].x,70)
 }
 assert.ok(!g.circuit([factory],[p,p]));assert.ok(!factory.rally)
})
test('Emergency repair costs resources once, caps at full and recharges after one minute',()=>{
 const g=fresh(),s=g.teams[0],u=s.core
 assert.ok(!g.patch(u));u.hp-=1300
 assert.ok(g.patch(u));near(u.hp,u.d.hp-1300+Math.ceil(u.d.hp*.22))
 assert.deepEqual([s.m,s.e],[875,1270]);assert.ok(!g.patch(u))
 g.clock=60;assert.ok(g.patch(u));near(u.hp,u.d.hp)
 u.hp=0;assert.ok(!g.patch(u))
})
test('Unfinished structures and underfunded repairs cannot be patched',()=>{
 const g=fresh(),s=g.teams[0],u=g.build(0,s.book.buildings[1],{x:33,z:159})
 assert.ok(!g.patch(u));s.core.hp--;s.m=74;assert.ok(!g.patch(s.core))
 s.m=75;s.e=179;assert.ok(!g.patch(s.core));assert.equal(s.m,75)
})
test('Checkpoint retains Crown time, guards, route steps and repair cooldown',()=>{
 const g=fresh(1),u=spawn(g),a=spawn(g,1),b=spawn(g,3)
 g.capture(6);g.objectives(19)
 g.guard([a],u);g.circuit([b],[{x:101,z:80},{x:110,z:110}])
 g.teams[0].core.hp-=100;g.patch(g.teams[0].core)
 const h=restore(checkpoint(g)).game
 assert.equal(holder(h),0);assert.equal(h.teams[0].score,19)
 assert.equal(h.all.at(-2).orders[0].escort,h.all.at(-3))
 assert.ok(h.all.at(-1).orders[1].loop)
 assert.equal(h.teams[0].core.patchUntil,60)
})
test('Capturing or losing a relay immediately updates both income meters',()=>{
 const g=fresh(),a=spawn(g)
 g.capture(6);assert.deepEqual([g.teams[0].mi,g.teams[0].ei],[32,52])
 a.hp=0;spawn(g,1,1);g.capture(6);assert.equal(g.teams[0].mi,27)
 g.capture(6);assert.equal(g.teams[1].ei,52)
})
test('Escort takes precedence over stale repair drone service',()=>{
 const g=fresh(),drone=spawn(g,26),ally=spawn(g)
 g.mobilePolicy([drone],'service',true)
 g.escort([drone],ally);g.act(drone,.05)
 assert.equal(drone.orders[0].escort,ally);assert.ok(!drone.service)
})
test('A queued movement order can release a persistent escort',()=>{
 const g=fresh(),drone=spawn(g,22),leader=spawn(g)
 g.escort([drone],leader);g.order([drone],{x:106,z:111},null,true)
 assert.equal(drone.orders.length,1);assert.equal(drone.orders[0].x,106)
})
test('Overdrive cannot spend energy when the unit cap blocks production',()=>{
 const g=fresh(),s=g.teams[0],u=s.army.find(factory)
 g.train(u,s.book.units[1])
 while(g.all.filter(v=>!v.t&&!v.d.b).length<100)spawn(g,1)
 g.refresh();assert.ok(!g.overdrive(u));assert.equal(s.e,1450)
})
test('Unfinished site salvage scales with progress',()=>{
 const g=fresh(),s=g.teams[0],u=g.build(0,s.book.buildings[1],{x:33,z:159})
 u.site.p=.25;g.damage(u,1,1000);assert.equal(g.scrap[0].m,27)
})
