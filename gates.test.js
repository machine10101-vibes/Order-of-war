import test from 'node:test'
import assert from 'node:assert/strict'
import {Battle,dist} from './battle.js'
import {maps} from './maps.js'
import {refit,quote,scrapUnit,jumpPlan,jump,deployLoop,transfer} from './workshop.js'
import {vision} from './flight.js'
import {checkpoint,restore} from './checkpoint.js'
const game=(f=0,m=0)=>new Battle(f,(f+1)%4,1,42,m)
const unit=(g,i,x=39,z=139,t=0)=>g.add(t,g.teams[t].book.units[i],x,z)
const structure=(g,i,x=70,z=75,t=0)=>g.add(t,g.teams[t].book.buildings[i],x,z)
const near=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' differs from '+b)
const at=(g,i=0,t=0,j=16)=>unit(g,j,g.map.gates[i].x,g.map.gates[i].z,t)
test('16 mirrored gate pairs have clear approaches and protected platforms',()=>{
 assert.equal(new Set(maps.map(m=>m.gates[0].name)).size,16)
 assert.equal(new Set(maps.map(m=>JSON.stringify([m.gates[0].x,m.gates[0].z]))).size,16)
 for(const m of maps){
   const [a,b]=m.gates,g=game(0,m.id)
   assert.equal(a.x+b.x,180);assert.equal(a.z+b.z,180)
   for(const p of m.gates){
     for(const q of [...m.veins,...m.vents,...m.stations,...m.relays,...m.signals,...m.pads,...m.cover,...m.route.caches]){
       assert.ok(dist(p,q)>p.radius+(q.radius||2),m.name)
     }
     near(m.height(p.x,p.z),m.height(p.x+3,p.z))
     assert.match(g.siteError(0,g.teams[0].book.buildings[10],p),/gate/)
   }
 }
})
test('Squads jump in both directions on every map, paying once and landing apart',()=>{
 for(const m of maps)for(const i of [0,1]){
   const g=game(0,m.id),s=g.teams[i],list=Array.from({length:6},()=>at(g,i,i,34))
   const moved=jump(g,i,i,[list[0],...list])
   assert.equal(moved.length,5,m.name);assert.equal(s.e,1050)
   for(const u of moved){
     assert.ok(dist(u,m.gates[1-i])<=8)
     for(const v of moved)if(u!==v)assert.ok(dist(u,v)>u.d.r+v.d.r)
   }
   assert.ok(!jump(g,i,1-i,moved));g.clock=35
   assert.ok(jump(g,i,1-i,moved))
 }
})
test('No jumps by aircraft, enemies, distant units or buildings',()=>{
 const g=game(),foreign=at(g,0,1),air=at(g,0,0,23)
 assert.ok(!jump(g,0,0,[air,foreign,g.all[0],g.all[5]]))
 assert.ok(!jump(g,0,0,[at(g)]));assert.equal(g.teams[0].e,1450)
})
test('Insufficient power and blocked exits leave the entire squad unchanged',()=>{
 const g=game(),s=g.teams[0],u=at(g),v=at(g),p=g.map.gates[1]
 s.e=159;assert.ok(!jump(g,0,0,[u,v]));s.e=200
 for(let i=0;i<8;i++)structure(g,0,p.x+4*Math.sin(i*.79),p.z+4*Math.cos(i*.79))
 assert.equal(jumpPlan(g,0,0,[u,v]).error,'Exit blocked')
 assert.ok(!jump(g,0,0,[u,v]));assert.equal(s.e,200);near(dist(u,g.map.gates[0]),0)
})
test('A jump clears movement, automation and sampled velocity',()=>{
 const g=game(),u=at(g);g.order([u],{x:61,z:102});u.vx=6;u.service=true
 jump(g,0,0,[u]);assert.equal(u.orders.length,0);assert.equal(u.vx,0);assert.ok(!u.service)
})
test('Bastion and Aether refits give armor and sight without changing the catalog',()=>{
 const g=game(),u=unit(g,7)
 assert.ok(refit(g,u));g.damage(u,1,100);near(u.hp,u.d.hp-88)
 const a=game(2),drone=unit(a,21),other=unit(a,21)
 assert.ok(refit(a,drone));near(vision(drone),vision(other)+6)
})
test('Vesper and Mire refits improve travel and out-of-combat regeneration',()=>{
 const g=game(1),a=unit(g,7)
 g.order([a],{x:75,z:139});g.act(a,.05);const dx=a.x-39
 a.x=39;a.z=139;refit(g,a);g.act(a,.05);near(a.x-39,dx*1.16)
 const h=game(3),b=unit(h,0);refit(h,b)
 b.hp-=20;b.hurt=0;h.clock=5;h.act(b,1);near(b.hp,b.d.hp-20)
 h.clock=6;h.act(b,1);near(b.hp,b.d.hp-17)
})
test('Refits require range, resources and an unmodified live unit',()=>{
 const g=game(),s=g.teams[0],u=g.all[5]
 assert.ok(!refit(g,at(g)));assert.ok(!refit(g,s.core))
 s.m=1;assert.ok(!refit(g,u));s.m=950
 assert.ok(refit(g,u));assert.ok(!refit(g,u));near(s.m,891);near(s.e,1360)
})
test('Recycling needs storage and returns health-scaled metal once without a kill',()=>{
 const g=game(),u=g.all[5],s=g.teams[0];u.hp*=.5
 assert.equal(quote(g,u).metal,39)
 s.m=s.cap;assert.ok(!scrapUnit(g,u));s.m=0
 assert.ok(scrapUnit(g,u));assert.equal(s.m,39);assert.equal(s.count,4)
 assert.ok(!scrapUnit(g,u));assert.equal(g.teams[1].kills,0);assert.ok(!g.all.includes(u))
})
test('A partial job keeps its paid progress and adopts destination orders',()=>{
 const g=game(),a=g.all[1],b=structure(g,0),s=g.teams[0]
 g.train(a,s.book.units[2]);g.produce(0,.5)
 const job=a.queue[0],p=job.p,stock=s.m
 assert.ok(transfer(g,a,0,b));assert.equal(a.queue.length,0);near(b.queue[0].p,p);near(s.m,stock)
 g.configureBay(b,2,true);g.produce(0,10);assert.equal(g.all.at(-1).priority,2)
})
test('Transfers reject disabled, wrong, enemy, full or identical destinations',()=>{
 const g=game(),a=g.all[1],b=structure(g,0),d=g.teams[0].book.units[1]
 g.train(a,d);b.hold=true
 for(const v of [a,structure(g,1),structure(g,0,100,25,1),b])assert.ok(!transfer(g,a,0,v))
 b.hold=false;g.batch(b,d,12);assert.ok(!transfer(g,a,0,b));assert.equal(a.queue.length,1)
})
const path=[{x:35,z:90},{x:110,z:112},{x:75,z:133}]
test('New production loops independently and rally orders cancel the factory default',()=>{
 const g=game(),a=g.all[1],s=g.teams[0]
 assert.ok(deployLoop(g,a,path));g.batch(a,s.book.units[1],2);g.produce(0,8);g.produce(0,8)
 const [u,v]=g.all.slice(-2)
 assert.ok(u.orders.every(o=>o.loop&&o.attack));assert.equal(v.orders.length,3)
 u.orders[0].x=12;assert.equal(v.orders[0].x,35)
 g.order([a],{x:54,z:98});assert.equal(a.deployLoop.length,0);assert.equal(v.orders.length,3)
})
test('Invalid factory routes preserve prior orders, disabling restores rally',()=>{
 const g=game(),a=g.all[1]
 g.order([a],path[0]);deployLoop(g,a,path)
 for(const p of [[path[0]],Array(7).fill(path[0]),[path[0],{x:NaN,z:22}]])assert.ok(!deployLoop(g,a,p))
 assert.equal(a.deployLoop.length,3);deployLoop(g,a,[]);assert.equal(a.rally.x,35)
})
test('Checkpoint keeps refits, gate cooldown and the deployment circuit',()=>{
 const g=game();refit(g,g.all[5]);jump(g,0,0,[at(g)]);deployLoop(g,g.all[1],path)
 const h=restore(checkpoint(g)).game
 assert.ok(h.all[5].refit);assert.equal(h.teams[0].jumpReady,35);assert.equal(h.all[1].deployLoop.length,3)
})
test('Aether decks apply the repair bonus',()=>{
 const g=game(2),a=structure(g,3),b=unit(g,22,70,80)
 b.hp-=25;g.refresh();g.act(a,1);near(b.hp,b.d.hp-10)
})
test('Repair drone dispatch and healing both prioritize aircraft',()=>{
 const g=game(),a=unit(g,26,90,90),air=unit(g,21,120,90),tank=unit(g,7,60,90)
 air.hp-=5;tank.hp=1;g.refresh();g.mobilePolicy([a],'service',true)
 g.act(a,.05);assert.equal(a.orders[0].x,120)
})
test('Without a repair facility the nearest stationary mechanic supplies retreat',()=>{
 const g=game(),a=unit(g,7,110,90),v=unit(g,6,95,96)
 g.refresh();g.retreat([a]);assert.ok(dist(a.orders[0],v)<10)
})
test('Storage contracts as soon as a completed supply vault falls',()=>{
 const g=game(),s=g.teams[0],a=structure(g,9)
 g.refresh();s.m=s.cap;s.e=2*s.cap;g.damage(a,1,1e5)
 assert.deepEqual([s.cap,s.m,s.e],[2400,2400,4800])
})
test('Distribution considers boost expiry and the duration of the incoming job',()=>{
 const g=game(),s=g.teams[0],a=g.all[1],b=structure(g,0)
 b.surgeUntil=2;g.refresh()
 near(g.finishTime(b,10),9);g.distribute(0,s.book.units[2],1)
 assert.equal(b.queue.length,1)
})
test('Veteran Nexus AI uses transit for a raid when the gate saves travel',()=>{
 const g=game(),s=g.teams[1]
 for(let n=0;n<9;n++)unit(g,1,148,38,1)
 g.refresh();g.clock=g.nextWave;g.think();assert.ok(s.raiders?.length)
 const raid=g.all.filter(u=>s.raiders.includes(u.id)),p=g.map.gates[1]
 for(const u of raid){u.x=p.x;u.z=p.z}
 g.clock+=8;g.think();assert.ok(s.jumpReady>g.clock);assert.ok(raid.every(u=>dist(u,g.map.gates[0])<8))
})
