import test from 'node:test'
import assert from 'node:assert/strict'
import { Battle,dist } from './battle.js'
import { maps } from './maps.js'
import { checkpoint,restore } from './checkpoint.js'
import { updatePosts,deploy,discharge,designate,tracks,seesPoint } from './recon.js'
import { deployLoop } from './workshop.js'
const battle=(f=0,m=0)=>new Battle(f,(f+1)%4,1,42,m)
const add=(g,t,i,x,z)=>g.add(t,g.teams[t].book.units[i],x,z)
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-5,x+' != '+y)
test('All 32 watchposts have level floors, protected approaches and mirrored coordinates',()=>{
  assert.equal(new Set(maps.map(m=>m.posts[0].name)).size,16)
  for(const m of maps){
    const g=battle(0,m.id),[a,b]=m.posts
    assert.equal(a.x+b.x,180);assert.equal(a.z+b.z,180)
    for(const p of m.posts){
      for(const q of [...m.veins,...m.vents,...m.stations,...m.gates,...m.relays,...m.signals,...m.pads,...m.cover,...m.route.caches])
        assert.ok(dist(p,q)>=p.radius+(q.radius||2),m.name)
      near(m.height(p.x,p.z),m.height(p.x+3,p.z))
      assert.match(g.siteError(0,g.teams[0].book.buildings[10],p),/watchpost/)
      add(g,p.i,1,p.x,p.z)
    }
    updatePosts(g,4)
    for(const p of g.posts)assert.equal(p.owner,p.i)
  }
})
test('Air cannot claim. A contest instantly breaks the feed and restarts acquisition',()=>{
  const g=battle(),p=g.posts[0]
  add(g,0,21,p.x,p.z);updatePosts(g,4);assert.equal(p.owner,null)
  const u=add(g,0,0,p.x,p.z)
  updatePosts(g,3.9);assert.equal(p.owner,null)
  updatePosts(g,.1);assert.equal(p.owner,0)
  add(g,1,1,p.x,p.z);updatePosts(g,.05);assert.equal(p.owner,null)
  u.hp=0;updatePosts(g,3.99);assert.equal(p.owner,null)
  updatePosts(g,.01);assert.equal(p.owner,1)
})
test('Post grants remote strike sight for 15 seconds after departure',()=>{
 const g=battle(),p=g.posts[0],v={x:p.x+41,z:p.z}
 const u=add(g,0,0,p.x,p.z)
 updatePosts(g,4);u.x=17;u.z=150;g.refresh()
 assert.equal(g.strikeError(0,v),'')
 g.clock=15;updatePosts(g,.1);assert.match(g.strikeError(0,v),/Scout/)
})
test('Probes charge once and require an active friendly ground unit',()=>{
 const g=battle(),s=g.teams[0],e=s.e,u=add(g,0,0,85,90)
 for(const v of [s.core,add(g,0,21,88,89),add(g,1,0,87,87),{...u}])assert.equal(deploy(g,0,v),false)
 assert.ok(deploy(g,0,u));assert.equal(deploy(g,0,u),false);assert.equal(s.e,e-160)
 u.x=34;u.z=142;assert.ok(g.scanned(0,{x:111,z:90}))
 g.clock=45;updatePosts(g,.05);assert.ok(!s.beacon)
})
test('Aether extends probe range and sight updates immediately',()=>{
 for(let f=0;f<4;f++){
   const g=battle(f),u=add(g,0,0,85,66),v=add(g,1,1,116,66)
   deploy(g,0,u);u.x=5;u.z=148;g.refresh()
   assert.equal(v.visible,f===2)
 }
})
test('EMP consumes the probe, interrupts attackers for five seconds and spares structures',()=>{
 const g=battle(),u=add(g,0,1,70,70),v=add(g,1,7,75,70),
       b=g.add(1,g.teams[1].book.buildings[10],72,68),a=add(g,1,21,82.1,70)
 deploy(g,0,u);assert.ok(discharge(g,0));assert.ok(!discharge(g,0))
 assert.equal(v.jammed,5)
 for(const q of [u,b,a])assert.equal(q.jammed,undefined)
 g.act(v,.05);assert.equal(g.shots.length,0)
 g.clock=5;g.act(v,.05);assert.equal(g.shots.length,1)
 assert.equal(deploy(g,0,u),false)
 g.clock=30;assert.ok(deploy(g,0,u))
})
test('Marks require a live contact and respect the 35 second cooldown',()=>{
 const g=battle(),v=g.teams[1].core
 assert.equal(designate(g,0,v),false);g.scan(0,v)
 assert.ok(designate(g,0,v));assert.equal(g.teams[0].e,950)
 assert.ok(!designate(g,0,v))
 const h=v.hp;g.damage(v,0,50);near(h-v.hp,60)
 g.clock=12;g.damage(v,0,50);near(h-v.hp,110)
 g.clock=35;assert.ok(!designate(g,0,v))
 g.clock=40;g.scan(0,v);assert.ok(designate(g,0,v))
})
test('Memory does not follow a hidden enemy, reveal damage or allow a lock',()=>{
 const g=battle(),v=g.teams[1].core
 g.scan(0,v);g.clock=12;v.x-=8;v.hp-=500;g.refresh()
 const p=tracks(g).find(p=>p.id===v.id)
 assert.equal(p.x,148);assert.equal(p.hp,v.d.hp);assert.ok(!p.unit)
 assert.ok(!designate(g,0,v))
 g.clock=30;g.refresh();assert.equal(tracks(g).length,0)
})
test('Rescouting an empty area clears its ghost early',()=>{
 const g=battle(),v=add(g,1,0,90,90)
 g.scan(0,v);v.x=145;g.refresh()
 assert.equal(tracks(g).length,0)
})
test('Save round trip retains recon state and older checkpoints gain posts',()=>{
 const g=battle(),s=g.teams[0]
 deploy(g,0,s.army.at(-1));g.scan(0,g.teams[1].core)
 designate(g,0,g.teams[1].core)
 const copy=restore(checkpoint(g)).game
 assert.deepEqual(copy.teams[0].beacon,s.beacon)
 assert.equal(copy.teams[1].core.marked,12);assert.ok(tracks(copy).length)
 delete g.posts;delete g.contacts
 const old=restore(checkpoint(g)).game
 assert.equal(old.posts.length,2);old.tick(.05)
})
test('Escort slots start apart and duplicate aircraft are ignored',()=>{
 const g=battle(),lead=g.teams[0].army.at(-1),a=add(g,0,21,39,129),b=add(g,0,22,39,130)
 assert.ok(g.escort([a,a,b],lead))
 near(dist(lead,a.orders[0]),4);near(dist(lead,b.orders[0]),5.6)
 assert.ok(!g.escort([a],{...lead}))
})
test('First patrol waypoint controls launch even with an earlier rally',()=>{
 const g=battle(),s=g.teams[0],u=g.add(0,s.book.buildings[0],80,80)
 u.rally={x:60,z:80}
 deployLoop(g,u,[{x:100,z:80},{x:105,z:115}])
 g.train(u,s.book.units[1]);u.queue[0].p=1;g.produce(0,.05)
 assert.ok(g.all.at(-1).x>80)
})
test('Enhanced optics reveal salvage at the same boundary as the sweep order',()=>{
 const g=battle(2),w={x:95,z:46}
 const u=add(g,0,0,95,46+g.teams[0].book.units[0].vision+6)
 u.refit=true;g.refresh();assert.ok(seesPoint(g,0,w))
 u.hp=0;assert.ok(!seesPoint(g,0,w))
})
test('Nearest interceptor fires before an earlier distant battery',()=>{
 const g=battle(),d=g.teams[0].book.buildings[13]
 const far=g.add(0,d,82,80),close=g.add(0,d,71,80)
 g.refresh()
 g.shots=[{g:'missile',u:g.teams[1].core,v:g.teams[0].core,x:70,z:80,ox:70,oz:80,time:10,life:10}]
 g.updateShots(.05)
 near(far.cool,0);near(close.cool,.8)
})
test('Invalid or post-match scans never spend energy',()=>{
 const g=battle()
 assert.equal(g.scan(0,{x:NaN,z:10}),false)
 g.end=0;assert.equal(g.scan(0,{x:70,z:60}),false)
 assert.equal(g.teams[0].e,1450)
})
