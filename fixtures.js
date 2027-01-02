import {blueprint} from './architecture.js'
// Per-structure telemetry nodes and faction-specific conduit housings.
// Keep the core role mesh + existing authored blueprint; add equipment to the perimeter.
export function fixtures(d,{box,bar,tube,spike,part,plate,glow,c,black,dark,steel,silver}){
 const {radius:r,height:h}=blueprint(d.f,d.i)
 const f=d.f
 const y=Math.min(.84,h*.42),scale=d.i===19?.68:1
 for(const a of [-1,1]){
  const x=a*(r+.08),z=-.57
  if(f===0){
   box(black,x,y,z,.42,.56*scale,.49)
   box(steel,x,y+.26*scale,z,.31,.13,.44)
   for(let j=0;j<3;j++)bar(c,x,y-.09+j*.11,z-.26,.29,.045,.03)
  }else if(f===1){
   spike(plate,x,y+.21,z,.38,.98*scale,.51,-.3,0,-a*.27)
   bar(glow,x+a*.05,y+.12,z-.22,.092,.47*scale,.041,-.15,0,a*.21)
  }else if(f===2){
   tube(black,x,y,z,.43,.4*scale,.43)
   tube(silver,x,y+.22*scale,z,.46,.13,.46)
   tube(glow,x,y+.3*scale,z,.31,.046,.31)
  }else{
   part(4,plate,x,y,z,.48,.73*scale,.5)
   for(let j=0;j<3;j++)part(4,glow,x+a*.18,y+j*.13-.13,z-.16,.14,.16,.15)
  }
 }
 // Compact role readout: four light positions encode each role within the faction silhouette.
 for(let j=0;j<5;j++){
  const active=(d.i+1)&(1<<j)
  bar(active?glow:dark,(j-2)*.135,.29,-r*.95,.1,.068,.05)
 }
}
