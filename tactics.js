const names=['Sable redoubt','Icebreak emplacement','Cinder rampart','Fern hold','Salt shelter','Needle redoubt','Polar breastwork','Ash bastion','Hollow rampart','Sun trench','Spiral shelter','Ochre revetment','Blue redoubt','Anvil rampart','Moss hold','Meridian revetment']
export const coverRadius=7
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function coverSites(id,relay,protectedSites){
 const base={x:32,z:148},enemy={x:148,z:32}
 const candidates=[]
 for(let r=14;r<=37;r+=3)for(let j=0;j<24;j++){
  const a=(j+id*.41)*Math.PI/12
  const p={x:Math.round(relay.x+r*Math.cos(a)),z:Math.round(relay.z+r*Math.sin(a))}
  const q={x:180-p.x,z:180-p.z}
  if([p,q].some(v=>Math.min(v.x,v.z,180-v.x,180-v.z)<12||distance(v,base)<37||distance(v,enemy)<37||protectedSites.some(s=>distance(v,s)<12))||distance(p,q)<24)continue
  candidates.push(p)
 }
 if(!candidates.length)throw Error('Missing cover on battlefield '+id)
 const p=candidates[0],q={x:180-p.x,z:180-p.z}
 return [p,q].map((v,index)=>({...v,name:names[id],index,radius:coverRadius,angle:Math.atan2(relay.x-p.x,relay.z-p.z)+index*Math.PI}))
}
export function inCover(map,u){
 return !u.d.b&&!u.d.air&&map.cover.some(p=>distance(p,u)<=p.radius)
}
export function paintCover(ctx,sites){
 ctx.save()
 for(const p of sites){
  ctx.beginPath();ctx.arc(p.x,p.z,p.radius,0,Math.PI*2)
  ctx.fillStyle='#7ce5a336';ctx.fill();ctx.strokeStyle='#94f2b6';ctx.lineWidth=1.3;ctx.stroke()
  ctx.translate(p.x,p.z);ctx.strokeRect(-1.6,-1.6,3.2,3.2);ctx.translate(-p.x,-p.z)
 }
 ctx.restore()
}
