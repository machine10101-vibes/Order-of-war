import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Battle,dist,factory} from './battle.js'
import {maps} from './maps.js'
import {books} from './catalog.js'
import {vision} from './flight.js'
import {updateSignals,protocols} from './signals.js'
import {createHash} from 'node:crypto'

const fresh=(f=0,m=0)=>new Battle(f,(f+1)%4,1,42,m)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' vs '+b)
const unit=(g,i,x=83,z=83,t=0)=>g.add(t,g.teams[t].book.units[i],x,z)
const building=(g,i,x=83,z=83,t=0)=>g.add(t,g.teams[t].book.buildings[i],x,z)

test('All 228 assets have distinct names, faction traits and finite, different geometry',async()=>{
  // Geometry is independent of texture pixels. Supply a minimal canvas for the shared material.
  const ctx={createImageData:()=>({data:new Uint8Array(512*512*4)}),putImageData(){},strokeRect(){},fillRect(){}}
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  try {
    const {model}=await import('./models.js')
    const names=new Set(),hashes=new Set()
    for(const b of books)for(const d of [...b.units,...b.buildings,b.core]){
      assert.ok(d.trait)
      const hash=createHash('sha256')
      for(const m of model(d).children){
        const v=m.geometry.attributes.position.array
        assert.ok(v.length&&v.every(Number.isFinite),d.name)
        hash.update(new Uint8Array(v.buffer,v.byteOffset,v.byteLength))
      }
      names.add(d.name)
      hashes.add(hash.digest('hex'))
    }
    assert.equal(names.size,228)
    assert.equal(hashes.size,228)
  }finally{delete globalThis.document}
})
test('All 32 signal arrays are balanced, level and separated from other objectives',()=>{
 const unique=new Set()
 for(const m of maps){
   const [a,b]=m.signals
   unique.add(a.x+','+a.z)
   near(a.x+b.x,180);near(a.z+b.z,180)
   const g=fresh(0,m.id)
   for(const p of m.signals){
     for(const v of [...m.veins,...m.relays,...m.vents,...m.stations,...m.cover,...m.route.caches])assert.ok(dist(v,p)>=18,m.name)
     near(m.height(p.x,p.z),m.height(p.x+2,p.z+1))
     assert.match(g.siteError(0,books[0].buildings[2],p),/uplink/)
   }
 }
 assert.equal(unique.size,16)
})
test('Both teams can link, break and contest towers. Aircraft cannot claim',()=>{
 for(const m of maps){
   const g=fresh(0,m.id),p=g.signals[0]
   unit(g,22,p.x,p.z);updateSignals(g,5);assert.equal(p.owner,null)
   const v=unit(g,1,p.x,p.z)
   updateSignals(g,3);assert.equal(p.owner,null)
   updateSignals(g,1);assert.equal(p.owner,0)
   const rival=unit(g,7,p.x,p.z,1)
   updateSignals(g,.1);assert.equal(p.owner,null);assert.ok(p.contested)
   v.hp=0;updateSignals(g,4);assert.equal(p.owner,1)
   rival.hp=0;updateSignals(g,.1);assert.equal(p.owner,null)
 }
})
test('Command cannot double-spend. Both uplinks accelerate recharge after expiration',()=>{
 const g=fresh(),s=g.teams[0]
 assert.ok(g.activate(0));assert.ok(!g.activate(0))
 for(const p of g.signals)unit(g,7,p.x,p.z)
 updateSignals(g,4);assert.equal(s.charge,0)
 g.clock=s.until
 updateSignals(g,1);near(s.charge,4)
 updateSignals(g,40);near(s.charge,100)
 assert.ok(g.activate(0));assert.equal(s.uses,2)
})
test('Bastion command shields aircraft, ground and buildings and expires',()=>{
 const g=fresh(),v=unit(g,27),a=building(g,19),b=unit(g,10)
 g.activate(0)
 for(const x of [a,b,v]){
   g.damage(x,1,50)
   near(x.d.hp-x.hp,37.5)
 }
 g.clock=protocols[0].duration
 g.damage(a,1,50);near(a.d.hp-a.hp,87.5)
})
test('Vesper commands increase both weapon and ground movement rates',()=>{
 const g=fresh(1),u=unit(g,11),v=unit(g,11,90,83,1)
 const speed=()=>{g.order([u],{x:83,z:122});g.act(u,.05);const dz=u.z-83;u.z=83;return dz}
 const initial=speed()
 g.activate(0)
 near(speed(),initial*1.22)
 for(const a of [u,building(g,10)]){g.fire(a,v);near(a.cool,a.d.reload/1.35)}
})
test('Aether expands sensors, interceptors and firing range temporarily',()=>{
 const g=fresh(2),a=unit(g,7),b=building(g,13),c=unit(g,0)
 assert.ok(g.activate(0));near(g.reach(a),a.d.range+4);near(g.reach(b),b.d.range+4);near(g.reach(c),0);near(vision(a),a.d.vision+16)
 g.clock=19.99;g.tick(.05);near(vision(a),a.d.vision);near(g.reach(a),a.d.range)
})
test('Mire command regenerates at a capped rate and accelerates funded construction',()=>{
 const g=fresh(3),s=g.teams[0],a=s.army.find(factory),b=g.build(0,books[3].buildings[6],{x:33,z:159})
 g.train(a,s.book.units[1]);a.hp-=100;g.activate(0);g.act(a,1);near(a.hp,a.d.hp-100+a.d.hp*.01)
 g.produce(0,.1);near(a.queue[0].speed,1.2*1.4);near(b.site.speed,1.4)
 a.hp=a.d.hp-1;g.act(a,1);near(a.hp,a.d.hp)
})
test('Mobile fire preference selects a heavy enemy or a weak one while honoring attacks',()=>{
 const g=fresh(),a=unit(g,7,80,88),weak=unit(g,1,81,88,1),tank=unit(g,11,84,88,1)
 weak.hp=12;g.refresh()
 for(const [mode,expected] of [[1,tank],[2,weak],[0,weak]]){
   g.mobilePolicy([a],'focus',mode);a.cool=0;g.act(a,.05);assert.equal(g.shots.at(-1).v,expected)
 }
 g.order([a],tank,tank);a.cool=0;g.act(a,.05);assert.equal(g.shots.at(-1).v,tank)
})
test('Auto-retreat releases brace, honors manual orders and rearms after repairs',()=>{
 const g=fresh(),a=unit(g,7);g.brace([a],true);g.mobilePolicy([a],'fallback',true)
 a.hp=a.d.hp*.29;g.act(a,.05);assert.ok(a.orders[0].retreat&&!a.braced)
 g.order([a],{x:56,z:67});g.act(a,.05);assert.ok(!a.orders[0].retreat)
 a.hp=a.d.hp*.7;g.act(a,.05);assert.ok(!a.withdrawing)
 a.hp=a.d.hp*.25;g.act(a,.05);assert.ok(a.orders[0].retreat)
})
test('Field repair units dispatch to wounded allies and release on move',()=>{
 const g=fresh(),a=unit(g,6),ally=unit(g,7,105,83)
 ally.hp=20;g.refresh();g.mobilePolicy([a],'service',true)
 for(let i=0;i<95;i++){g.clock+=.05;g.act(a,.05)}
 assert.ok(ally.hp>20);g.order([a],{x:65,z:90});assert.ok(!a.service)
})
test('Cancelled sites cannot refund twice. A destroyed factory cannot refund work',()=>{
 const g=fresh(),s=g.teams[0],a=g.build(0,s.book.buildings[1],{x:33,z:159}),b=s.army.find(factory)
 g.train(b,s.book.units[1]);g.produce(0,.5);g.cancel(a)
 const before=[s.m,s.e];g.cancel(a);b.hp=0;g.cancel(b);assert.deepEqual([s.m,s.e],before)
})
test('Destroyed builders and structures stop authorizing or obstructing placement immediately',()=>{
 const g=fresh(),s=g.teams[0],p={x:32,z:161},d=s.book.buildings[0]
 const v=building(g,19,p.x,p.z);assert.match(g.siteError(0,d,p),/obstructed/);v.hp=0
 assert.equal(g.siteError(0,d,p),'')
 s.core.hp=0
 assert.equal(g.siteError(0,d,p),'') // other completed buildings still provide reach
 for(const u of s.army)if(u.d.b)u.hp=0
 assert.match(g.siteError(0,d,p),/32 m/)
})
test('Salvage sweep sees scanned wrecks and handles the final storage slot',()=>{
 const g=fresh(),u=unit(g,0,80,90),s=g.teams[0],wreck={x:130,z:90,m:50,r:1,age:0}
 g.scrap=[wreck];g.refresh();s.m=s.cap-1;g.salvage([u]);g.act(u,.05);assert.equal(u.orders.length,0)
 g.scan(0,wreck);g.act(u,.05);assert.equal(u.orders[0].x,130)
})
test('A 100-apex column fits into the battlefield corners without overlapping destinations',()=>{
 const g=fresh(),list=Array.from({length:100},()=>unit(g,34,50,50));g.setFormation(0,'Column')
 for(const p of [{x:50,z:0},{x:180,z:180},{x:0,z:0}]){
   g.order(list,p)
   for(const a of list)for(const b of list)if(a!==b)assert.ok(dist(a.orders[0],b.orders[0])>=4.749)
 }
})
