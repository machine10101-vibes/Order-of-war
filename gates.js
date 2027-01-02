// Each gate pair is mirrored around the center and clear of resources and start zones.
const links=[
 ['Sunbridge',32,96,0x84f6ff,6], ['Winter arch',34,52,0x82c5ff,8],
 ['Ash tunnel',16,94,0xff9963,5], ['Orchid pass',22,56,0x8affc4,7],
 ['Mercury loop',34,74,0xce9cff,9], ['Spine breach',38,58,0xff7986,6],
 ['Aurora pass',19,97,0x86ffe3,8], ['Molten seam',18,58,0xffbb55,7],
 ['Wildwood arch',32,92,0xc1fa6a,5], ['Sunspot',62,48,0xffbf75,8],
 ['Glacier loop',14,56,0x96dfff,6], ['Amber pass',22,42,0xfeb86f,9],
 ['Blue rift',44,74,0x58f4ff,7], ['Ember span',56,54,0xff857a,9],
 ['Lichen bridge',14,84,0x9bff89,6], ['Horizon arch',26,46,0xf8dc8e,8]
]
export function gateways(id){
 const [name,x,z,color,n]=links[id]
 return [[x,z],[180-x,180-z]].map(([x,z],i)=>({name,x,z,i,color,n,radius:8}))
}
export function paintGates(ctx,gates){
 ctx.save()
 for(const p of gates){
  ctx.fillStyle='#0a1c32';ctx.strokeStyle='#aad4ff';ctx.lineWidth=1.5
  ctx.beginPath();ctx.arc(p.x,p.z,5.5,0,Math.PI*2);ctx.fill();ctx.stroke()
  ctx.font='bold 8px sans-serif';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText('ABCD'[p.i],p.x,p.z+2.9)
 }
 ctx.restore()
}
// Rotating induction ring, ceramic housings and running perimeter lights.
export function drawGates(f,g){
 for(const p of g.map.gates){
  const {x,z,color,n}=p,y=g.map.height(x,z),t=g.clock
  const step=2*Math.PI/n
  const active=(g.teams[0].jumpReady||0)<=t
  const tint=active?color:0x52778a
  f.part(f.marks,0x122134,x,y+.11,z,5.25,6,5.25)
  f.part(f.marks,0x61748a,x,y+.24,z,4.7,3,4.7)
  f.part(f.marks,0x0c1724,x,y+.33,z,4.25,3,4.25)
  for(let j=0;j<n;j++){
   const a=j*step+g.map.id*.26+p.i*Math.PI
   const X=x+Math.sin(a)*4.65,Z=z+Math.cos(a)*4.65
   f.part(f.blocks,0x394d61,X,y+.57,Z,1.26,.98,1.28,a)
   f.part(f.blocks,0x94a5b5,X,y+1.43,Z,.73,1.53,.9,a,.21)
   f.part(f.light,tint,X-.17*Math.cos(a),y+2.16,Z+.17*Math.sin(a),.79,.17,.95,a,.21)
   const rot=a+t*.32
   f.part(f.light,tint,x+Math.sin(rot)*3.72,y+.43,z+Math.cos(rot)*3.72,14/n,.05,.17,rot)
  }
  for(let j=0;j<32;j++){
   const a=j*Math.PI/16+t*(p.i?-1:1)*.31,r=3.15
   const X=x+Math.cos(a)*r,Y=y+3.68+Math.sin(a)*r
   f.part(f.blocks,j%4===0?0xa0adbb:0x38485c,X,Y,z,.48,.6,.68,0,a)
   for(const k of [-1,1])f.part(f.light,j%4===0?0xf4fbff:tint,X,Y,z+k*.36,.17,.57,.08,0,a)
  }
  for(let j=0;j<14;j++){
   const a=2.4*j+t*.74,r=2.64*Math.sqrt((j+.5)/14)
   f.part(f.light,tint,x+Math.cos(a)*r,y+3.68+Math.sin(a)*r,z+.29*Math.sin(t+j),.12,.29,.12,0,a)
  }
 }
}
