import {colors} from './frontier.js'
// Reuse the terrain batches for the rotating reflector and its segmented feed.
export function drawRecon(f,g){
  for(const p of g.posts){
    const {x,z,petals:n}=p,y=g.map.height(x,z),t=g.clock
    const tint=p.contested?0xff7951:(colors[p.owner]??0x53ffe0)
    const axle=t*.62+g.map.id+p.i*Math.PI
    f.part(f.marks,0x182738,x,y+.1,z,3.18,5,3.18)
    f.part(f.marks,0x536877,x,y+.24,z,2.65,5,2.65)
    f.part(f.marks,0x101925,x,y+.48,z,1.72,12,1.72)
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n
      const X=x+Math.cos(a)*2.25,Z=z-Math.sin(a)*2.25
      f.part(f.blocks,0x38445a,X,y+.74,Z,1.05,1.42,.9,a,.32)
      f.part(f.light,tint,X-.19*Math.cos(a),y+1.44,Z+.19*Math.sin(a),.96,.11,.68,a,.32)
      f.part(f.blocks,0x98a4ae,x+Math.cos(a)*.89,y+2.24,z-Math.sin(a)*.89,.38,3.65,.36,a,.28)
    }
    f.part(f.blocks,0x28394a,x,y+2.15,z,1,4.1,1,axle)
    f.part(f.light,tint,x,y+3.72,z,1.32,.23,1.32,axle)
    // Tilt a shallow paraboloid. The feed sits on its local optical axis.
    const ca=Math.cos(axle),sa=Math.sin(axle)
    const part=(mesh,col,u,v,w,l,h,b,angle=0)=>{
      const r=u*Math.cos(.64)-v*Math.sin(.64)
      f.part(mesh,col,x+r*ca+w*sa,y+4.58+u*Math.sin(.64)+v*Math.cos(.64),z-r*sa+w*ca,l,h,b,axle,.64+angle)
    }
    for(let j=-5;j<=5;j++){
      const u=j*.49,v=u*u*.138,b=4.95*Math.sqrt(1-(j/5.25)**2)
      const a=Math.atan(u*.276)
      part(f.blocks,0x27384d,u,v-.14,0,.64,.29,b,a)
      part(f.blocks,j%3?0xadbfc9:0x74869a,u,v+.05,0,.47,.16,b-.12,a)
      for(const k of [-1,1])part(f.light,tint,u,v+.16,k*(b*.5-.14),.39,.065,.18,a)
    }
    part(f.blocks,0x0c2137,0,1.07,0,.19,2.16,.19)
    part(f.light,tint,0,2.17,0,.48,.5,.48)
  }
  for(const [t,s] of g.teams.entries()){
    const p=s.beacon,b=s.burst
    if(b?.until>g.clock&&(!t||g.scanned(0,b))){
      const r=12*(1-(b.until-g.clock)**3)
      for(let i=0;i<52;i++){
        const a=i*Math.PI/26,X=b.x+Math.sin(a)*r,Z=b.z+Math.cos(a)*r
        f.part(f.light,i%4?0x7effff:0xffffff,X,g.map.height(X,Z)+.4,Z,1.2,.8*(b.until-g.clock),.26,a)
      }
    }
    if(!p||t)continue
    const {x,z}=p,y=g.map.height(x,z),color=[0xffbd37,0xff6346,0x69edff,0xbfff5d][s.f]
    f.part(f.marks,0x192132,x,y+.07,z,1.53,5,1.53)
    f.part(f.blocks,0x506074,x,y+1.29,z,.58,2.5,.58)
    for(let i=0;i<s.f+3;i++){
      const a=2*Math.PI*i/(3+s.f)+g.clock
      const X=x+Math.sin(a)*.99,Z=z+Math.cos(a)*.99
      f.part(f.blocks,0x192938,X,y+2.6,Z,.51,1.6,.41,a,.3)
      f.part(f.light,color,X,y+2.61,Z,.35,1.27,.44,a,.3)
    }
    f.part(f.light,color,x,y+2.9+.18*Math.sin(5*g.clock),z,.75,.75,.75,g.clock,.8)
  }
}
