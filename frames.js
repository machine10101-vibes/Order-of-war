import {books} from './catalog.js'
import {remember,seesPoint} from './recon.js'
import {Battle,is} from './battle.js'
import {frontiers} from './maps.js'
import {controls} from './orders.js'

// The commander receiving the frame always occupies local team zero. Do not
// serialize hidden units, other commanders' orders or their economic state.
export function frame(g,t){
  const ids=[t,...g.teams.map((_,i)=>i).filter(i=>i!==t)]
  const local=i=>i==null?null:ids.indexOf(i)
  const visible=u=>u.hp>0&&g.sees(t,u)
  const obs=p=>seesPoint(g,t,p)
  const order=o=>o&&({...o,target:o.target&&visible(o.target)?o.target.id:null,escort:o.escort?.id})
  const units=[]
  const job=j=>j&&({...j,d:j.d.i})
  for(const u of g.all){
    if(!visible(u))continue
    const {id,x,z,hp,angle,walk,cool,moved,vx,vz,rank,marked,jammed,braced,linked,fortified,refit,hurt,primedUntil,burnUntil}=u
    const data=u.t===t?{...u,orders:u.orders.map(order),rally:order(u.rally),waypoints:u.waypoints?.map(order),queue:u.queue.map(job)}:
      {id,x,z,hp,angle,walk,cool,moved,vx,vz,rank,marked,jammed,braced,linked,fortified,refit,hurt,primedUntil,burnUntil,orders:[],queue:[]}
    // Two repairers can heal one another. Never embed their live object
    // graph (including target orders) in a JSON snapshot.
    if (data.repairing) data.repairing = data.repairing.id
    delete data.sight
    units.push({...data,site:job(u.site),d:u.d.i,b:!!u.d.b,t:local(u.t),visible:true,seen:u.t!==t})
  }
  const teams=ids.map((i)=>{
    const {book,army,fields,shields,boost,core,raiders,...data}=g.teams[i]
    const {pilot,f,out,ai,score,kills,trained,built,salvaged,captured,uses,intercepted,crates,reloads}=data
    return {...(i===t?data:{pilot,f,out,ai,score,kills,trained,built,salvaged,captured,uses,intercepted,crates,reloads}),core:core.id}
  })
  const sites=list=>list.map(p=>({...p,influence:p.influence==null?undefined:Math.abs(p.influence)*(p.claim===t?1:-1),owner:local(p.owner),occupant:local(p.occupant),claim:local(p.claim),team:local(p.team)}))
  const shots=g.shots.filter(q=>visible(q.u)&&visible(q.v)).map(q=>({...q,u:q.u.id,v:q.v.id}))
  return {op:'frame',clock:g.clock,mode:g.mode,map:g.map.id,level:g.level,slots:ids.map(i=>g.slots[i]),
    teams,units,shots,relays:sites(g.relays),stations:sites(g.stations),pads:sites(g.pads),signals:sites(g.signals),
    stoneHP:g.outcrops.map(v=>Math.ceil(v.hp)),posts:sites(g.posts),caches:g.caches.map(c=>({...c,by:local(c.by)})),
    strikes:g.strikes.map(p=>({...p,t:local(p.t)})),scrap:g.scrap.filter(obs),fx:g.fx.filter(obs),
    end:g.teams[t].out&&g.end===null?-1:local(g.end),reason:g.teams[t].out?'Nexus destroyed':g.reason}
}
const catalog=(book,i,b)=>b?book.structures[i]:book.units[i]
export function clientGame(data,send){
  const g=Object.assign(Object.create(Battle.prototype),{network:true,map:frontiers[data.map],size:360,
    level:data.level,mode:data.mode,slots:data.slots,alerts:[],teams:data.teams.map(s=>({book:books[s.f]})),contacts:{},all:[],id:100000})
  applyFrame(g,data)
  return controls(g,send)
}
export function applyFrame(g,f){
  const old=new Map(g.all.map(u=>[u.id,u]))
  const next=new Map()
  const now=performance.now()
  for(const data of f.units){
    const u=old.get(data.id)??{},book=g.teams[data.t].book
    const x=u.x,z=u.z
    for(const k of Object.keys(u))if(!(k in data))delete u[k]
    if(!data.t&&data.b&&data.hp<u.hp&&!data.site)g.alert('Under fire · '+u.d.name,data,true)
    if(!data.t&&data.marked>f.clock&&!(u.marked>g.clock))g.alert('Enemy target lock',data,true)
    Object.assign(u,data,{sight:data.t?1:0,d:catalog(book,data.d,data.b)})
    if(Math.hypot(x-data.x,z-data.z)<5&&!data.b){
      u.slide={x,z,toX:data.x,toZ:data.z,now}
    }
    if(u.site)u.site.d=u.d
    for(const j of u.queue)j.d=book.units[j.d]
    next.set(u.id,u)
  }
  for(const [i,u] of old)if(!next.has(i))u.hp=0
  g.all=[...next.values()]
  // Accept both ID references and older snapshots with embedded patients.
  for(const u of g.all)if(u.repairing)u.repairing=next.get(u.repairing.id??u.repairing)
  for(const u of g.all)for(const o of [...u.orders,u.rally,...u.waypoints||[]])if(o){
    o.target=next.get(o.target);o.escort=next.get(o.escort)
  }
  for(const [i,s] of g.teams.entries()){
    const d=f.teams[i],army=g.all.filter(u=>u.t===i&&!u.site)
    const core=next.get(d.core)??{...g.map.starts[g.slots[i]],d:s.book.core,hp:d.out?0:1,t:i}
    const {book}=s
    for(const k of Object.keys(s))delete s[k]
    Object.assign(s,d,{book,army,core,boost:army.filter(u=>is(u,18)),
      fields:army.filter(u=>u.linked&&u.d.f===1),shields:army.filter(u=>is(u,17)||u.d.gun==='shield')})
  }
  if(g.relays){
    f.relays.forEach((r,i)=>{
      if(r.owner!==g.relays[i].owner&&r.owner!=null)g.alert(r.owner?'Enemy claimed relay':'Relay secured',r,!!r.owner)
    })
    for(const p of f.strikes)if(p.t&&!g.strikes.some(q=>q.x===p.x&&q.z===p.z))g.alert('Incoming strike',p,true)
  }
  for(const key of ['clock','end','reason','strikes','scrap','fx','posts','signals','stations','pads','caches','relays'])g[key]=f[key]
  g.outcrops=(f.stoneHP||[]).map((hp,i)=>({...g.map.outcrops[i],hp}))
  g.shots=f.shots.map(q=>({...q,u:next.get(q.u),v:next.get(q.v)})).filter(q=>q.u&&q.v)
  g.alerts=(g.alerts||[]).filter(a=>a.until>g.clock)
  remember(g)
}
export function interpolate(g,now){
  for(const u of g.all)if(u.slide){
    const {x,z,toX,toZ,now:start}=u.slide,t=Math.max(0,Math.min(1,(now-start)/100))
    u.x=x+t*(toX-x);u.z=z+t*(toZ-z)
  }
}
