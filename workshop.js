export const refits=[
 ['Laminate armor','12% less incoming damage'],
 ['Vector thrusters','16% faster movement'],
 ['Survey optics','6 m more vision'],
 ['Living alloy','Recover 3 HP/s after 6 s without damage']
]
const mobile=(g,u)=>g.all.includes(u)&&!u.d.b&&u.hp>0
const docked=(g,u)=>mobile(g,u)&&g.teams[u.t].core.hp>0&&distance(g.teams[u.t].core,u)<=24
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function quote(g,u){
 const metal=Math.max(1,Math.floor(.4*u.d.m*u.hp/u.d.hp))
 return {metal,near:docked(g,u),cost:Math.ceil(u.d.m*.3),energy:90}
}
export function refit(g,u){
 if(g.end!==null||!docked(g,u)||u.refit)return false
 const s=g.teams[u.t],q=quote(g,u)
 if(s.m<q.cost||s.e<q.energy)return false
 s.m-=q.cost;s.e-=q.energy;u.refit=true
 g.effect('salvage',u);g.refresh()
 return true
}
export function scrapUnit(g,u){
 if(g.end!==null||!docked(g,u))return false
 const s=g.teams[u.t],q=quote(g,u)
 if(s.m+q.metal>s.cap)return false
 u.hp=0
 g.all=g.all.filter(v=>v!==u)
 s.m+=q.metal;s.salvaged+=q.metal
 g.effect('salvage',u);g.refresh()
 return true
}
const bay=(g,u)=>g.all.includes(u)&&u.hp>0&&!u.site&&u.d.b&&u.d.i<5
export function transfer(g,src,index,dst){
 if(g.end!==null||src===dst||!bay(g,src)||!bay(g,dst)||src.t!==dst.t||src.d.i!==dst.d.i||
    dst.queue.length>=12||dst.hold||!Number.isInteger(index)||!src.queue[index])return false
 const [job]=src.queue.splice(index,1)
 delete job.speed;delete job.rate
 dst.queue.push(job)
 return true
}
export function deployLoop(g,u,points){
 if(g.end!==null||!bay(g,u)||!Array.isArray(points)||
    points.length===1||points.length>6||points.some(p=>!p||![p.x,p.z].every(n=>Number.isFinite(n)&&n>=2&&n<=g.size-2)))return false
 u.deployLoop=points.map(({x,z})=>({x,z,attack:true,loop:true}))
 return true
}
export function jumpPlan(g,t,i,list){
 const s=g.teams[t],p=g.map.gates[i],exit=g.map.gates[i^1]
 const units=[...new Set(list)].filter(u=>mobile(g,u)&&u.t===t&&!u.d.air&&distance(p,u)<=8).slice(0,5)
 const cost=units.length*80,wait=Math.ceil((s.jumpReady||0)-g.clock)
 const blocked=g.all.some(u=>u.t!==t&&u.hp>0&&!u.d.b&&!u.d.air&&distance(p,u)<=8)
 let error=!units.length?'Move ground units into the ring':wait>0?'Ready in '+wait+' s':blocked?'Gate contested':s.e<cost?'Low energy':''
 const slots=[]
 if(!error)for(const u of units){
   let found=false
   for(let j=0;j<40;j++){
     const a=j*2.4,r=2+.12*j
     const pos={x:exit.x+Math.sin(a)*r,z:exit.z+Math.cos(a)*r}
     if(g.all.some(v=>!v.d.air&&v.hp>0&&distance(v,pos)<u.d.r+v.d.r+.35)||
        slots.some(v=>distance(v,pos)<u.d.r+v.u.d.r+.35))continue
     slots.push({...pos,u});found=true;break
   }
   if(!found){error='Exit blocked';break}
 }
 return {units,slots,cost,error,exit}
}
export function jump(g,t,i,list){
 if(g.end!==null||!Number.isInteger(i)||!g.map.gates[i]||!Number.isInteger(t)||!g.teams[t])return false
 const {units,slots,cost,error,exit}=jumpPlan(g,t,i,list)
 if(error)return false
 const s=g.teams[t]
 s.e-=cost;s.jumpReady=g.clock+35
 for(const {u,x,z} of slots){
   g.effect('salvage',u)
   Object.assign(u,{x,z,vx:0,vz:0,moved:-Infinity,orders:[],braced:false,salvage:false,service:false})
   g.effect('salvage',u)
 }
 g.refresh()
 g.alert('Gate transit · '+units.length,exit,t!==0)
 return units
}
