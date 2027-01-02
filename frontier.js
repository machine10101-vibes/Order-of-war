import { segmentDistance } from './flight.js'
import { strata } from './geology.js'

export const colors=['#ffcd51','#ff6455','#65bdff','#be8bff']
export const corners=['SW','NE','NW','SE']
export const extent=360
export function turn({x,z},slot){
  switch(slot){
    case 1:return {x:360-x,z:360-z}
    case 2:return {x:360-z,z:x}
    case 3:return {x:z,z:360-x}
    default:return {x,z}
  }
}
export const bases=corners.map((_,i)=>turn({x:48,z:312},i))
export function positions(first,n){
  return [0,1,2,3].slice(0,n).map(i=>i^first)
}
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
const mix=(x,y,t)=>x+(y-x)*t
function noise(x,z,seed){
  const a=Math.floor(x),b=Math.floor(z),u=smooth(x-a),v=smooth(z-b)
  const hash=(x,z)=>{
    let h=Math.imul(x,374761393)+Math.imul(z,668265263)+seed
    h=Math.imul(h^(h>>>13),1274126177)
    return (h^(h>>>16))/2147483648
  }
  return mix(mix(hash(a,b),hash(a+1,b),u),mix(hash(a,b+1),hash(a+1,b+1),u),v)
}
function sample(grid,x,z){
  x=Math.max(0,Math.min(391.999,x+16))
  z=Math.max(0,Math.min(391.999,z+16))
  const a=x|0,b=z|0,i=a+b*393
  return mix(mix(grid[i],grid[i+1],x-a),mix(grid[i+393],grid[i+394],x-a),z-b)
}
function roads(segments){
  const grid=new Float32Array(393*393).fill(20)
  for(const [a,b] of segments){
    for(let z=Math.floor(Math.min(a.z,b.z))-9;z<=Math.max(a.z,b.z)+9;z++)
      for(let x=Math.floor(Math.min(a.x,b.x))-9;x<=Math.max(a.x,b.x)+9;x++){
        const i=x+16+(z+16)*393
        grid[i]=Math.min(grid[i],segmentDistance({x,z},a,b))
      }
  }
  return (x,z)=>sample(grid,x,z)
}
// Per-theatre approach bend, escarpment height, incision and basin depth.
const profiles=[
  [-17,3.5,1.3,1.2],[15,6,2.4,1.7],[9,7,1.6,2.1],[-8,3.5,1.9,1.4],
  [18,2.4,.8,2.6],[-15,8,2.2,1.1],[7,5.7,2,1.4],[14,6.4,2.2,2.4],
  [-19,5,2.8,2],[12,3.3,1.1,.9],[-9,4,1,1.6],[18,7.3,2.6,1.1],
  [-13,6.3,2.3,2.5],[5,7.8,2.7,2.4],[-6,4.6,2.1,1.8],[19,4.5,1.3,1.5]
]
function watershed(src,m){
  const [bend,rise,cut,depth]=profiles[m.id],wind=strata[m.id][5]
  const grid=new Float32Array(393*393),humidity=new Uint8Array(grid.length)
  const seed=(m.id+1)*3098713
  const c=Math.cos(wind),s=Math.sin(wind)
  for(let z=-16;z<=376;z++)for(let x=-16;x<=376;x++){
    const i=x+16+(z+16)*393
    const a=x*c+z*s,b=z*c-x*s
    const warp=noise(a*.023,b*.023,seed)*8
    const low=noise((a+warp)*.028,b*.018,seed+1)
    const fine=noise(x*.124,z*.124,seed+3)*.43+noise(x*.349,z*.349,seed+9)*.17
    const ridged=1-Math.abs(noise((a+warp)*.042,b*.028,seed+2))
    const channel=Math.abs(noise(x*.012+warp*.006,z*.016,seed+7))
    const drainage=(1-smooth(channel*6))
    const shore=smooth((.31-channel)*3.22)
    const dist=Math.hypot(Math.abs(x-180)-132,Math.abs(z-180)-132)
    const base=smooth((dist-27)/20)
    const rough=smooth((m.route.offset(x,z)-2.5)/6)
    const h=src.height(x*.5,z*.5)
    const ledge=smooth((h+low+1.1)*.27)
    let high=rise*ledge*ridged*ridged
    if(m.biome==='Badlands'||m.biome==='Volcanic')high+=.31*Math.sin((high+h)*3.4)
    if(m.biome==='Desert')high+=.38*Math.sin(.68*a+warp*.53)
    const gully=drainage*cut+shore*depth
    const y=h*1.27+low*1.55+high*.48-gully
    grid[i]=base*(mix(y*.57,y,rough)+rough*(fine+high*.52))
    humidity[i]=Math.floor(255*(.6*shore+.4*drainage)*base*rough)
  }
  // Relax steep faces into talus. Keep rocky ledges above the softer shoulders.
  for(let pass=0;pass<2;pass++){
    const delta=new Float32Array(grid.length)
    for(let i=394;i<grid.length-394;i++)for(const j of [i+1,i+393]){
      const d=grid[i]-grid[j],soil=Math.sign(d)*Math.max(0,Math.abs(d)-.75)*.16
      delta[i]-=soil;delta[j]+=soil
    }
    for(let i=0;i<grid.length;i++)grid[i]+=delta[i]
  }
  function grade(p,r,depth=0){
    const h=sample(grid,p.x,p.z)+depth
    for(let a=-r-7;a<=r+7;a++)for(let b=-r-7;b<=r+7;b++){
      const i=p.x+a+16+(p.z+b+16)*393,t=smooth((Math.hypot(a,b)-r)/7)
      grid[i]=mix(h,grid[i],t);humidity[i]*=t
    }
  }
  for(const p of [...m.stations,...m.posts,...m.gates,...m.pads,...m.signals,...m.clearings,...m.relays.slice(1)])grade(p,5)
  for(const v of m.vents)grade(v,3,-.84)
  grade(m.crown,6,m.crown.rise)
  return {grid,humidity}
}

export function expand(src){
  const {id}=src,[bend]=profiles[id]
  const orbit=(x,z,template={})=>bases.map((_,i)=>({...template,...turn({x,z},i),i,index:i}))
  const middle={x:180,z:180}
  const m={...src,size:360,starts:bases,crown:{...src.crown,...middle}}
  // Each player has the same walk to a drill, vent, supply pod and forward station.
  m.veins=[[40,298],[67,321],[89,283],[51,210],[139,216],[111,169]].flatMap(p=>orbit(...p))
  const shift=Math.round(bend*.44),cross=Math.round(7*Math.sin(id*1.89))
  // Keep the original terrain grading and seeded scatter sequence. Clearings are open ground.
  m.clearings=orbit(122+cross,203-shift)
  m.vents=orbit(27+cross,268+shift,src.vents[0])
  m.pads=orbit(91-shift,310-cross,src.pads[0])
  m.gates=orbit(35-shift,236+cross,src.gates[0])
  m.posts=orbit(126+shift,301+cross,src.posts[0])
  m.signals=orbit(79+cross,233-shift,src.signals[0])
  m.stations=orbit(125-cross,254+shift,src.stations[0])
  m.relays=[middle,...orbit(74+Math.round(bend*.6),180)]
  m.cover=orbit(97,204,src.cover[0]).map((p,i)=>({...p,angle:p.angle+[0,Math.PI,Math.PI/2,-Math.PI/2][i]}))
  const caches=orbit(110+Math.round(bend/3),278)
  const spurs=[],trails=[],lanes=[]
  for(let i=0;i<4;i++){
    const point=(x,z)=>turn({x,z},i)
    const trail=[point(63,291),point(74+bend,269),caches[i],point(104+bend,247),point(138-bend,232),point(156,204),middle]
    trails.push(trail)
    const link=[trail[1],point(60,228),m.relays[i+1],point(57,127),turn({x:110+Math.round(bend/3),z:278},[2,3,1,0][i])]
    for(const path of [trail,link,[caches[i],m.pads[i]],[trail[3],m.stations[i]]])
      for(let j=1;j<path.length;j++)spurs.push([path[j-1],path[j]])
    lanes.push([point(56,304),point(46,191+bend),point(125+bend,100),point(215,58),point(304,56)])
  }
  m.sky={name:src.sky.name,lanes,contains:p=>lanes.some(line=>line.some((v,i)=>i>0&&segmentDistance(p,line[i-1],v)<=6))}
  // Rotationally matched breakable seams. Keep deposits, objective footprints,
  // deployment areas and supply routes open for all four spawn choices.
  m.outcrops=[]
  const reserved=[...bases,...m.veins,...m.vents,...m.pads,...m.gates,...m.posts,
    ...m.signals,...m.stations,...m.relays,...m.cover,...m.clearings,...caches]
  for(let j=0;j<100&&m.outcrops.length<32;j++){
    const x=20+(j*47+id*13)%137,z=196+(j*31+id*17)%143
    const group=orbit(x,z,{r:2.6+(j%3)*.42})
    if(group.some(p=>reserved.some(v=>Math.hypot(v.x-p.x,v.z-p.z)<(bases.includes(v)?35:13))||
      m.outcrops.some(v=>Math.hypot(v.x-p.x,v.z-p.z)<23)||
      spurs.some(([a,b])=>segmentDistance(p,a,b)<9)))continue
    m.outcrops.push(...group)
  }
  let roadDistance
  m.route={...src.route,caches,points:[...trails[0],...trails[1].slice(0,-1).reverse()],spurs,
    offset:(x,z)=>(roadDistance??=roads(spurs))(x,z)}
  let data
  m.height=(x,z)=>sample((data??=watershed(src,m)).grid,x,z)
  m.moisture=(x,z)=>sample((data??=watershed(src,m)).humidity,x,z)/255
  return m
}
