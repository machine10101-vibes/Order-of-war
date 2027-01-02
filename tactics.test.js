import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Battle,dist} from './battle.js'
import {maps} from './maps.js'
import {inCover} from './tactics.js'
const fresh=(id=0)=>new Battle(0,1,1,42,id)
const unit=(g,i,x=90,z=90,t=0)=>g.add(t,g.teams[t].book.units[i],x,z)
const site=(g,i,x=90,z=90,t=0)=>g.add(t,g.teams[t].book.buildings[i],x,z)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)
test('Every battlefield has named, mirrored and accessible cover sites clear of existing objectives',()=>{
 const names=new Set(),positions=new Set()
 for(const m of maps){
  const [p,q]=m.cover;names.add(p.name);positions.add(p.x+','+p.z)
  assert.equal(p.x+q.x,180);assert.equal(p.z+q.z,180)
  for(const v of [p,q])for(const a of [...m.veins,...m.relays,...m.stations,...m.vents,...m.route.caches])assert.ok(dist(v,a)>=12,m.name)
  const g=fresh(m.id),u=unit(g,7,p.x,p.z)
  assert.ok(inCover(m,u));g.damage(u,1,100);near(u.d.hp-u.hp,85)
 }
 assert.equal(names.size,16);assert.equal(positions.size,16)
})
test('Cover excludes buildings and aircraft, and stacks with grounded combat brace',()=>{
 const g=fresh(),p=g.map.cover[0],a=unit(g,7,p.x,p.z),b=unit(g,22,p.x,p.z),c=site(g,19,p.x,p.z)
 g.brace([a,b,c],true)
 assert.ok(a.braced&&!b.braced&&!c.braced);g.damage(a,1,100);g.damage(b,1,100);g.damage(c,1,100)
 near(a.d.hp-a.hp,68);near(b.d.hp-b.hp,100);near(c.d.hp-c.hp,100)
 g.order([a],{x:100,z:100});assert.equal(a.braced,false)
})
test('Braced units cancel orders but still fire, and patrol releases brace',()=>{
 const g=fresh(),a=unit(g,7),b=unit(g,7,95,90,1)
 g.refresh();g.order([a],{x:70,z:90});g.brace([a],true)
 assert.equal(a.orders.length,0);g.act(a,.05);assert.equal(g.shots.length,1)
 g.patrol([a],{x:50,z:70});assert.ok(!a.braced&&a.orders[0].loop)
})
test('Line and column formations differ, preserve spacing and remain on map',()=>{
 const g=fresh(),a=Array.from({length:8},(_,i)=>unit(g,7,70+i,130))
 for(const form of ['Line','Column','Grid']){
  assert.ok(g.setFormation(0,form));g.order(a,{x:70,z:90})
  const rows=new Set(a.map(u=>+u.orders[0].z.toFixed(5)))
  const xs=new Set(a.map(u=>+u.orders[0].x.toFixed(5)))
  if(form==='Line')assert.equal(rows.size,1)
  if(form==='Column')assert.equal(xs.size,2)
  for(const v of a)for(const w of a)if(v!==w)assert.ok(dist(v.orders[0],w.orders[0])>=3.39)
 }
 assert.equal(g.setFormation(0,'invalid'),false)
})
test('Funding prioritizes urgent construction and passes surplus to ordinary projects',()=>{
 const g=fresh(),s=g.teams[0],a=site(g,0),b=site(g,0,78,81)
 g.train(a,s.book.units[1]);g.train(b,s.book.units[1]);g.setFunding(b,true)
 s.mi=s.ei=0;s.m=8;s.e=13;g.produce(0,1)
 assert.ok(b.queue[0].p>a.queue[0].p);near(a.queue[0].p,0)
 s.m=s.e=100;g.produce(0,.1)
 near(a.queue[0].rate,1);near(b.queue[0].rate,1)
 assert.ok(s.m>=0&&s.e>=0)
})
test('Salvage sweep picks nearby visible wrecks and releases on regular movement',()=>{
 const g=fresh(),u=unit(g,0,90,90),p={x:105,z:90,m:50,age:0,r:1}
 g.scrap=[p];g.refresh();g.salvage([u])
 for(let i=0;i<150&&p.m;i++){g.clock+=.05;g.act(u,.05)}
 assert.equal(p.m,0);assert.equal(g.teams[0].salvaged,50)
 g.order([u],{x:91,z:96});assert.equal(u.salvage,false)
})
test('Destroyed active jobs no longer drain resources or spawn units',()=>{
 const g=fresh(),s=g.teams[0],a=site(g,0)
 g.train(a,s.book.units[1]);a.queue[0].p=.99;a.hp=0
 s.mi=s.ei=0;const [m,e,n]=[s.m,s.e,g.all.length]
 g.produce(0,1);assert.equal(s.m,m);assert.equal(s.e,e);assert.equal(g.all.length,n)
})
test('Ground units stop at a close destination instead of overshooting',()=>{
 const g=fresh(),u=unit(g,1,90,90);g.order([u],{x:92,z:90})
 g.act(u,.5);assert.ok(dist(u,{x:92,z:90})<.00001)
 g.act(u,.05);assert.equal(u.orders.length,0);assert.equal(u.vx,0)
})
test('Dead foundations do not obstruct ground units',()=>{
 const g=fresh(),u=unit(g,1,80,90),b=site(g,19,83,90);b.hp=0
 g.order([u],{x:90,z:90});g.act(u,.5)
 near(u.z,90);assert.ok(u.x>83)
})
test('A moving visible target updates last-known pursuit coordinates',()=>{
 const g=fresh(),a=unit(g,7,90,90),b=unit(g,7,110,90,1)
 g.order([a],b,b);b.x=115;b.z=95;b.seen=true;g.act(a,.05)
 near(a.orders[0].x,115);near(a.orders[0].z,95)
 b.x=125;b.seen=false;g.act(a,.05);near(a.orders[0].x,115)
})
