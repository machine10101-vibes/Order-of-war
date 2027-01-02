import {blueprint} from './architecture.js'
// Separate mast profiles for each chassis. Heights are measured from the hull origin.
const mounts=[
 [1.17,.54,.31],[1.29,.29,.46],[1.22,.47,.22],[1.37,.42,.36],[1.17,.52,.27],[1.28,.26,.39],[1.06,.58,.32],
 [1.33,.47,.32],[1.44,.52,.43],[1.39,.68,.23],[1.54,.59,.41],[1.52,.64,.5],[1.42,.58,.28],[1.6,.44,.48],
 [2.43,.84,.38],[2.46,.78,.65],[2.48,.94,.5],[2.51,.85,.54],[2.54,.82,.69],[2.58,.96,.62],[3.07,1.12,.49],
 [.39,.47,.4],[.38,.51,.25],[.45,.48,.28],[.37,.32,.49],[.39,.62,.32],[.34,.4,.42],[.38,.66,.38],
 [1.3,.64,.32],[1.51,.76,.48],[1.35,.74,.31],[1.51,.63,.49],[1.52,.68,.41],[1.56,.71,.35],[3.08,1.13,.68]
]
export function optics(d,{bar,box,part,spike,tube,dark,black,steel,plate,silver,c,glow}){
  const {f,i}=d
  const info=d.b?blueprint(f,i):null
  const [y,x,h]=info?
    [Math.max(.41,info.height*.67),info.radius+.51,.22+.064*info.bays+.013*i]:mounts[i]
  const mech=!d.b&&(d.line===2||i===34)
  const z=d.b?-.48:mech?.18:d.air?-.53:-.37
  const w=d.b?.64:mech?.54:d.air?.29:.41
  for(const a of [-1,1]){
    const X=a*x
    const top=y+h
    const root=info?.25:mech?y-.35:d.air?0:.62
    bar(black,X,(root+top)/2,z,w*.5,top-root,w*.7)
    bar(steel,X+a*w*.26,(root+top)/2,z,w*.08,top-root,w*.34)
    if(!d.b&&f===0){
      // Hooded binocular optics, gimbal and a pair of service strips.
      tube(steel,X,top-w*.38,z,.82*w,w*.47,.82*w)
      part(5,plate,X,top,z,1.3*w,w*.86,w*1.34,-.19)
      box(black,X,top-.09*w,z+.548*w,w*1.13,.61*w,.51*w)
      part(5,dark,X,top+w*.414,z+.013*w,1.38*w,w*.225,w*1.44,-.13)
      for(const b of [-1,1]){
        const B=X+b*w*.237
        for(let j=0;j<4;j++){
          const r=[.448,.371,.298,.195][j]*w
          tube([steel,black,c,glow][j],B,top-.08*w,z+w*(.813+j*.044),r,w*.092,r,Math.PI/2)
        }
        bar(c,X+b*w*.318,top+w*.543,z+.04*w,w*.129,w*.053,w*.91,-.13)
      }
      for(let j=0;j<4;j++)bar(steel,X+a*w*.59,top,z+w*(j*.181-.41),w*.121,w*.54,w*.088,-.31)
    }else if(f===0){
      // Reinforced shutter, vented brow, two recessed optical channels.
      box(plate,X,top,z,w*1.19,w*.94,w*1.27)
      bar(black,X,top,z+w*.66,w,.48*w,.17*w)
      for(const k of [-1,1]){
        bar(glow,X+k*w*.22,top,z+w*.76,.29*w,.27*w,.055*w)
        bar(steel,X,top+w*.49,z+k*.18*w,.75*w,.08*w,.13*w)
      }
      bar(c,X+a*w*.59,top,z,.09*w,.79*w,.39*w)
    }else if(f===1){
      if(!d.b){
        part(5,0x8b3934,X,top,z,w*.94,w*.56,w*1.32,-.47,0,-a*.41)
        tube(steel,X,top,z+w*.52,w*.546,.292*w,w*.546,Math.PI/2)
        tube(black,X,top,z+w*.685,w*.423,.112*w,w*.423,Math.PI/2)
        tube(glow,X,top,z+w*.75,w*.253,.096*w,w*.253,Math.PI/2)
      }
      for(const k of [-1,1]){
        const l=w*(k===1?2.75:1.81)
        spike(plate,X+k*a*w*.22,top,z,l*.17,l,l*.24,-.53,0,-.38*a)
        bar(k===1?glow:c,X+k*a*w*.22,top,z+.19*w,w*.11,l*.7,.14*w,-.53,0,-.38*a)
      }
    }else if(f===2){
      if(!d.b) {
        for(let j=0;j<3;j++)tube([steel,black,plate][j],X,top,z+w*(.193-j*.159),w*(1.33+.13*j),.134*w,w*(1.33+.13*j),Math.PI/2)
        part(6,0x153651,X,top,z+.449*w,.329*w,.329*w,.193*w)
      }
      // A suspended receiver inside a segmented waveguide.
      for(let j=0;j<12;j++){
        const angle=j*Math.PI/6
        bar(j%3?glow:silver,X+w*.64*Math.cos(angle),top+w*.64*Math.sin(angle),z,.15*w,.36*w,.42*w,0,0,angle)
      }
      tube(black,X,top,z,w*.69,w*.62,w*.69,Math.PI/2)
      tube(glow,X,top,z+w*.35,w*.43,.09*w,w*.43,Math.PI/2)
    }else{
      for(let j=0;j<3;j++){
        const r=(1.05-j*.22)*w
        if(!d.b)for(const b of [-1,1])spike(b===a?steel:dark,X+b*.35*w,top+w*j*.38,z-.13*w*j,w*.14,w*.96,w*.25,-.71,0,-b*.44)
        part(4,plate,X+a*w*.18*j,top+j*w*.41,z-.22*j*w,r,1.51*r,r,-.42,0,-a*.33)
        part(4,glow,X+a*w*.18*j,top+j*w*.41,z-.22*j*w+r*.49,r*.49,r*.53,r*.29,-.32)
      }
    }
  }
}
