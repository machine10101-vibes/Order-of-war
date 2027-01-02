import {blueprint} from './architecture.js'

// The line insignia is part of the mesh. Keep it visible from the tactical camera.
export function livery(d,{box,bar,tube,part,spike,plate,c,glow,black,dark,steel,silver}){
 const {f,i}=d,k=i%7,pi=Math.PI
 const both=[-1,1]
 if(d.b){
   // Cast foundations with separate bearing beds, cooling ducts or roots.
   const {radius,bays}=blueprint(f,i)
   const r=radius+.31
   const n=[4,6,12,8][f]
   const angle=[pi/4,0,pi/12,pi/8][f]
   tube(black,0,.046,0,2.22*r,.15,2.22*r)
   for(let j=0;j<n;j++){
     const a=angle+j*2*pi/n
     const x=r*Math.sin(a),z=r*Math.cos(a)
     if((i<5||i===20)&&z>0&&Math.abs(x)<.69)continue
     if(f===0){
       box(steel,x,.21,z,.76,.42,.98,0,a)
       box(plate,x,.43,z,.65,.32,.84,.33,a)
       bar(black,x,.57,z,.51,.044,.54,.33,a)
       for(let j=-1;j<=1;j++)bar(j===0?glow:c,x+j*.14*Math.cos(a),.61,z-j*.14*Math.sin(a),.067,.055,.44,.33,a)
     }else if(f===1){
       box(dark,x,.18,z,.63,.34,.96,0,a)
       spike(plate,x,.49,z,.45,.97+.056*bays,.79,.81,a,-.29)
       bar(glow,x+.26*Math.sin(a),.335,z+.26*Math.cos(a),.13,.06,.51,0,a)
     }else if(f===2){
       const w=r*.495
       bar(dark,x,.16,z,w,.3,.51,0,a)
       bar(j%3===0?glow:silver,x,.337,z,w*.89,.063,.35,0,a)
       if(j%3===0)tube(plate,x,.42,z,.3,.19,.3)
     }else{
       part(4,dark,x,.21,z,.82,.61,1.1,0,a)
       part(4,plate,x,.39,z,.6,.62,.94,.39,a)
       part(4,glow,x+.29*Math.sin(a),.49,z+.29*Math.cos(a),.27,.22,.39,.58,a)
     }
   }
   return
 }
 if(d.air){
   // The nose bears a different sensor and canard profile for each aircraft role.
   const z=[.95,1.79,1.31,1.68,1.29,1.04,1.53][k]
   const span=[.77,.67,1.14,.96,.89,.91,1.18][k]
   for(const a of both){
     const x=a*span*.65
     if(f===0){
       box(plate,x,.19,z*.60,span*.96,.24,.53,0,a*.28)
       bar(c,x,.325,z*.60,.16,.034,.49,0,a*.28)
       box(dark,x,.135,z*.60+.31,.31,.22,.14)
       bar(glow,x,.16,z*.60+.388,.19,.064,.022)
     }else if(f===1){
       spike(plate,x,.21,z*.6,.33,span*1.47,.29,1.48,a*1.02)
       bar(c,x,.28,z*.69,span*.87,.079,.13,0,-a*.54)
       spike(c,a*.28,.17,z*.87,.16,z*.58,.17,1.53,-a*.15)
     }else if(f===2){
       tube(steel,x,.18,z*.56,.59,.17,.59)
       tube(black,x,.276,z*.56,.49,.06,.49)
       tube(glow,x,.32,z*.56,.34,.07,.34)
       for(let j=0;j<2;j++)bar(silver,x+a*.061*j,.16,z*.86+j*.13,.085,.115,z*.66,0,-a*.18)
     }else{
       for(let j=0;j<3;j++){
         const w=a*(.26+j*.18)
         part(4,j===1?c:plate,w,.19,z*.61-.12*j,.34,.36,.92,0,a*.21)
         spike(steel,w,.13,z*.92-j*.18,.17,.82-j*.11,.15,1.71,-a*.29)
       }
     }
   }
   return
 }
 if(d.line===2||i===34){
   // Chest equipment fits between the arm pivots.
   const h=1.9,scale=i===34?1.12:.86+.032*k
   box(black,0,h,.48,1.17*scale,.79,.29)
   if(f===0){
     box(plate,0,h,.64,1.19*scale,.71,.27,-.13)
     for(const a of both)for(let j=0;j<2;j++)
       bar(j?dark:c,a*.25*scale,h+.085-.21*j,.80,.57*scale,.124,.06,-.13,0,a*.44)
     box(steel,0,h-.33,.59,.62,.24,.36)
   }else if(f===1){
     for(const a of both){
       spike(plate,a*.35,h,.57,.46,1.15,.42,-.16,0,-a*.48)
       bar(glow,a*.19,h,.78,.116,.78,.068,-.14,0,-a*.48)
     }
     spike(c,0,h,.72,.2,.61,.26,.33)
   }else if(f===2){
     for(let j=0;j<4;j++)tube([silver,black,glow,0x19649b][j],0,h,.61+j*.058,scale*(.92-j*.165),.08,scale*(.92-j*.165),pi/2)
     part(4,glow,0,h,.86,.19,.34,.19)
   }else{
     for(const a of both)for(let j=0;j<3;j++){
       part(4,plate,a*(.38-j*.056),h+.22-j*.23,.62,.67,.28,.46,0,0,a*.51)
       part(4,glow,a*.13,h+.15-j*.19,.826,.16,.12,.16)
     }
   }
 }
}

export function greaves(d,a,{box,bar,tube,spike,part,plate,c,glow,dark,black,steel}){
 const x=.46*a
 if(d.f===0){
   box(plate,x,.56,.57,.61,.75,.29,-.32)
   bar(dark,x,.59,.71,.48,.27,.064,-.32)
   bar(c,x,.59,.749,.35,.09,.03,-.32)
   for(const j of [-1,1])box(steel,x+j*.16,.16,.786,.245,.23,.48,-.24)
 }else if(d.f===1){
   spike(plate,x+a*.16,.63,.42,.45,.98,.43,.27,0,-a*.29)
   spike(c,x,.21,.84,.23,.63,.18,1.66)
 }else if(d.f===2){
   tube(plate,x,.59,.52,.55,.22,.55,1.57)
   tube(glow,x,.59,.65,.38,.071,.38,1.57)
   bar(c,x,.24,.78,.39,.081,.15)
 }else{
   for(const j of [-1,0,1])spike(j?plate:c,x+.18*j,.21,.83,.24,.77,.19,1.66,j*.22)
   part(4,plate,x,.6,.49,.6,.75,.46)
 }
}
