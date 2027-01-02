import {vision} from './flight.js'

// Two approaches to each battlefield. The opposing post rotates through 180 degrees.
const charts = [
  ['Dune eye',40,44,42,6], ['Glacial horn',56,70,34,4],
  ['Caldera rim',88,154,40,5], ['Canopy perch',42,46,38,7],
  ['Mirage lens',22,100,44,8], ['Spire lookout',74,60,36,5],
  ['Pole star',24,74,42,4], ['Cinder scope',26,80,40,6],
  ['Rookery',52,64,36,7], ['Sundial',62,74,34,8],
  ['Pearl dish',76,52,38,6], ['Clay sentry',64,66,36,5],
  ['Ice mirror',80,56,40,4], ['Forge eye',74,132,38,7],
  ['Crownleaf',52,44,42,5], ['Noon prism',58,58,36,8]
]
export function posts(id){
  const [name,x,z,range,petals]=charts[id]
  return [[x,z],[180-x,180-z]].map(([x,z],i)=>({x,z,name,i,range,petals,radius:7}))
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function initRecon(g){
  g.posts??=g.map.posts.map(p=>({...p,owner:null,claim:null,progress:0,until:0}))
  g.contacts??={}
}
export function updatePosts(g,dt){
  let changed=false
  for(const p of g.posts){
    const old=p.owner
    let mask=0
    for(const u of g.all)if(!u.d.air&&!u.d.b&&u.hp>0&&distance(p,u)<=7)mask|=1<<u.t
    const team=mask&&!(mask&(mask-1))?Math.log2(mask):null
    p.contested=!!(mask&(mask-1))
    if(p.contested||p.until<=g.clock||team!==null&&team!==p.owner)p.owner=null
    if(p.claim!==team||team===null)p.progress=0
    p.claim=team
    if(team!==null){
      p.progress=Math.min(4,p.progress+dt)
      if(p.progress>3.99999){p.owner=team;p.until=g.clock+15}
    }
    if(p.owner!==old){
      changed=true
      if(p.owner===0||old===0)g.alert(p.name+(p.owner===0?' online':' offline'),p,old===0)
    }
  }
  for(const s of g.teams)if(s.beacon&&s.beacon.until<=g.clock){delete s.beacon;changed=true}
  if(changed)g.refresh()
}
export function sensors(g,t){
  const s=g.teams[t],list=g.posts.filter(p=>p.owner===t)
  if(s.beacon?.until>g.clock)list.push(s.beacon)
  if(s.pulse?.until>g.clock)list.push({...s.pulse,range:32})
  return list
}
// Only observations are saved. Hidden enemies never update the track or its health.
export function remember(g){
  for(const u of g.all)if(u.t&&u.visible&&u.hp>0)
    g.contacts[u.id]={id:u.id,x:u.x,z:u.z,d:u.d,hp:u.hp,time:g.clock}
  const live=new Set(g.all.filter(u=>u.t&&u.visible&&u.hp>0).map(u=>u.id))
  for(const p of Object.values(g.contacts)){
    if(!live.has(p.id)&&(g.clock-p.time>=30||seesPoint(g,0,p)))delete g.contacts[p.id]
  }
}
export function tracks(g){
  const live=new Map(g.all.filter(u=>u.t&&u.visible&&u.hp>0).map(u=>[u.id,u]))
  return Object.values(g.contacts).filter(p=>g.clock-p.time<30).map(p=>({...p,unit:live.get(p.id)}))
    .sort((a,b)=>Number(!!b.unit)-Number(!!a.unit)||b.time-a.time||a.id-b.id)
}
export function deploy(g,t,u){
  const s=g.teams[t]
  if(g.end!==null||!s||!g.all.includes(u)||u.t!==t||u.hp<=0||u.d.b||u.d.air||
     s.beacon?.until>g.clock||s.probeAt>g.clock||s.e<160)return false
  s.e-=160
  s.beacon={x:u.x,z:u.z,range:[26,26,34,26][s.f],until:g.clock+45}
  s.probeAt=g.clock+30
  g.refresh()
  return true
}
export function discharge(g,t){
  const s=g.teams[t],p=s?.beacon
  if(g.end!==null||!p||p.until<=g.clock)return false
  delete s.beacon
  for(const u of g.all)if(u.t!==t&&!u.d.b&&u.hp>0&&distance(p,u)<=12)
    u.jammed=Math.max(u.jammed||0,g.clock+5)
  s.burst={x:p.x,z:p.z,until:g.clock+1}
  g.refresh()
  return true
}
export function designate(g,t,v){
  const s=g.teams[t]
  if(g.end!==null||!s||!g.all.includes(v)||v.hp<=0||v.t===t||!g.sees(t,v)||
    !(g.scanned(t,v)||s.army.some(u=>u.hp>0&&distance(u,v)<=vision(u)+v.d.r))||
    s.markAt>g.clock||s.e<200)return false
  s.e-=200
  s.markAt=g.clock+35
  v.marked=g.clock+12
  if(t)g.alert('Enemy target lock',v,true)
  return true
}
export function paintPosts(c,list){
  c.save()
  for(const p of list){
    c.beginPath()
    c.arc(p.x,p.z,4.4,0,Math.PI*2)
    c.fillStyle='#0a1d22';c.fill()
    c.lineWidth=1.5
    c.strokeStyle=p.owner===0?'#ffce63':p.owner!=null?'#ff6e57':'#57ffe1';c.stroke()
    c.beginPath();c.arc(p.x,p.z,1.7,0,Math.PI*2)
    c.fillStyle=c.strokeStyle;c.fill()
  }
  c.restore()
}
export function seesPoint(g,t,p){
  return g.scanned(t,p)||g.teams[t].army.some(u=>u.hp>0&&distance(u,p)<=vision(u))
}
