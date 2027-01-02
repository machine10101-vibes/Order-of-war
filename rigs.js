import {blueprint} from './architecture.js'

// Role-specific equipment is built once into each cached mesh. Forward is local +Z.
export function rigs(d,{box,bar,tube,spike,part,plate,c,glow,black,dark,steel,silver}){
 const {f,i}=d,k=i%7,H=Math.PI/2
 const both=[-1,1]
 function lens(x,y,z,r){
   tube(black,x,y,z,r,.15,r,H)
   tube(glow,x,y,z+.08,r*.67,.036,r*.67,H)
 }
 if(d.b){
   // Outboard service bays. Keep low profiles on walls and clear the weapon traverse.
   const {radius:r,height:h,bays}=blueprint(f,i)
   const [depth,top]=[
    [1.27,1.73],[1.44,1.44],[1.31,2.2],[1.62,1.17],[1.26,1.9],
    [.87,1.57],[1.56,.62],[1.14,2.25],[1.37,1.5],[1.51,1.12],
    [.84,.67],[1.1,.71],[.98,.81],[1.15,.98],[1.32,.72],
    [.92,1.73],[1.23,1.06],[.98,1.48],[1.13,1.26],[.66,.46],[1.4,2.31]
   ][i]
   const y=top*.82+Math.min(h,2)*.14
   for(const a of both){
     const x=a*(r+.57)
     box(black,x,.16,.02,.86,.29,depth+.14)
     box(steel,x-.29*a,.46,0,.87,.42,depth*.81)
     const count=Math.min(5,2+Math.floor(bays/2))
     if(f===0){
       box(plate,x,y/2+.19,0,.67,y,depth)
       box(dark,x,y+.21,0,.57,.13,depth*.85)
       for(let j=0;j<count;j++)bar(j===0?c:steel,x,y+.3,depth*(.34-.68*j/(count-1)),.5,.088,depth*.56/count)
       for(const b of both)bar(b<0?black:c,x+b*.131,.17+y*.5,depth*.51,.128,y*.74,.066,0,0,-.08)
     }else if(f===1){
       for(const b of both){
         const m=y*(b===a?1.13:.78)
         spike(plate,x+b*.16,.23+m/2,0,.42,m,depth,-.38,0,-a*.24)
         bar(glow,x+b*.16,.22+m*.39,depth*.27,.082,m*.61,.091,-.38,0,-a*.24)
       }
     }else if(f===2){
       tube(plate,x,.21+y*.37,0,.62,y*.76,depth*.77)
       for(let j=0;j<3;j++){
         const Y=.26+y*(.65+j*.16)
         tube(j===1?silver:steel,x,Y,0,.84-j*.09,.108,depth*.94)
         tube(glow,x,Y+.071,0,.79-j*.09,.047,depth*.89)
       }
     }else{
       for(let j=0;j<count;j++){
         const z=depth*(.36-.72*j/(count-1)),m=y*(1-.38*j/count)
         part(4,plate,x,.25+m*.43,z,.82,m,depth*.78,-.29,0,-a*.43)
         part(4,glow,x+a*.29,.23+m*.59,z+.08,.23,m*.34,.17,0,0,-a*.43)
       }
     }
   }
   return
 }
 if(d.air){
   const span=[1.45,1.75,1.62,1.96,2.11,1.48,2.15][k]
   const sweep=[.15,.62,.08,.52,.34,-.14,.17][k]+[0,.17,-.1,-.19][f]
   const z=-.08-(span-.43)*Math.tan(sweep),l=[.86,1.46,1.23,1.72,1.52,.93,1.87][k]
   for(const a of both){
     const x=a*span
     box(dark,x,.08,z,.32,.28,l*.85)
     if(f===0){
       box(plate,x,.24,z,.39,.41,l)
       box(c,x,.25,z+l*.21,.42,.435,.14)
       lens(x,.26,z+l*.5,.32)
       bar(steel,x,.59,z-.31,.14,.64,.45,-.62,0,-a*.24)
     }else if(f===1){
       spike(plate,x,.26,z+.11,.38,l*1.84,.38,1.66,a*.21)
       spike(c,x,.55,z-.47,.16,1.25,.42,-.88,0,-a*.25)
       bar(glow,x,.44,z,.078,.066,l*.67,0,a*.22)
     }else if(f===2){
       for(const b of both){
         tube(steel,x,.26,z+b*l*.32,.77,.19,.77)
         tube(black,x,.37,z+b*l*.32,.66,.07,.66)
         tube(glow,x,.43,z+b*l*.32,.49,.06,.49)
         tube(plate,x,.48,z+b*l*.32,.23,.1,.23)
       }
     }else{
       for(let j=0;j<3;j++){
         part(4,plate,x+a*.17*j,.16,z-.22*j,.56,.6,l*.87,-.23,0,-a*.24)
         spike(c,x+a*.17*j,.19,z+.39*l-.22*j,.17,l*.6,.23,H+.31)
       }
     }
   }
   return
 }
 if(d.line===2||i===34){
   // Forearm weapons. Each role has a distinct magazine and muzzle pattern.
   const [n,l,r]=[[1,.65,.19],[1,1.46,.16],[3,.76,.129],[4,.81,.11],[4,.57,.14],[1,.76,.31],[2,1.02,.214],[2,1.29,.258]][i===34?7:k]
   for(const a of both){
     const x=.84*a,z=1.11+k*.14
     box(dark,x,1.33,z,.61,.59,.53)
     for(let j=0;j<n;j++){
       const angle=j*2*Math.PI/n
       const X=x+(n===1?0:.182*Math.sin(angle)),Y=1.33+(n===1?0:.182*Math.cos(angle))
       tube(steel,X,Y,z+l*.5,r*1.3,l,r*1.3,H)
       tube(black,X,Y,z+l*.87,r*1.6,l*.21,r*1.6,H)
       lens(X,Y,z+l,r*1.33)
     }
     if(f===0){
       for(let j=0;j<3;j++)box(j===0?c:plate,x,1.64,z+j*l*.24,.67,.17,.19)
       box(plate,x+a*.32,1.33,z+.16,.13,.64,.91)
     }else if(f===1){
       for(const b of both)spike(b===1?plate:c,x+b*.29,1.4,z+l*.55,.18,l*1.54,.19,1.61,-b*.14)
     }else if(f===2){
       for(let j=0;j<2;j++)for(let b=0;b<12;b++){
         const A=b*Math.PI/6
         bar(j?glow:silver,x+.42*Math.cos(A),1.33+.42*Math.sin(A),z+l*(.31+.31*j),.066,.22,.078,0,0,A)
       }
     }else{
       for(let j=0;j<3;j++){
         part(4,plate,x,1.63,z+j*.19,.76,.36,.42,-.2)
         part(4,glow,x+a*.33,1.59,z+j*.19,.145,.18,.18)
       }
     }
   }
   return
 }
 // Role silhouettes on the roof and rear of the vehicle. Leave the muzzle clear.
 const y=d.line===0?1.46:1.64
 const z=d.line===4?-1.13:-.86
 const widths=[.36,.32,.27,.41,.33,.28,.47,.31,.27,.46,.45,.53,.61,.49,.38,.31,.28,.48,.36,.63]
 const w=widths[i>=28?i-14:i]
 for(const a of both){
   const x=a*(.51+.041*k)
   box(steel,x,y-.37,z,w,.71,.51)
   if(f===0){
     box(plate,x,y,z,w+.14,.52,.73)
     for(let j=-1;j<=1;j++)bar(j===0?c:black,x,y+.28,z+j*.18,w,.067,.115)
   }else if(f===1){
     spike(plate,x,y+.11,z,w+.11,1.32,.56,-.67,0,-a*.33)
     bar(glow,x,y+.15,z+.17,.11,.82,.096,-.67,0,-a*.33)
   }else if(f===2){
     tube(steel,x,y,z,w+.2,.48,w+.2)
     tube(glow,x,y+.272,z,w+.17,.072,w+.17)
     part(4,plate,x,y+.36,z,w,.24,w)
   }else{
     for(const b of both)part(4,b>0?plate:c,x+b*.088,y,z+b*.2,w+.15,.87,.67,-.53,0,-a*.3)
   }
   if(i===0||i===6){
     bar(steel,x,y+.41,z+.46,.15,.17,1.3,.12)
     for(const b of both)spike(i===6?0x59ffa4:c,x+b*.082,y+.29,z+1.22,.14,.59,.16,H,b*.21)
   }else if(d.gun==='missile'||d.gun==='flak'){
     box(dark,x,y+.35,z,.46,.38,.54,-.36)
     for(const b of both)lens(x+b*.109,y+.42,z+.27,.17)
   }else if(d.gun==='rail'||i===1||i===31){
     bar(black,x,y+.56,z,.067,1.02,.063,-.12)
     bar(glow,x,y+1.07,z-.061,.097,.14,.104)
   }else if(d.gun==='shield'||d.gun==='mortar'){
     tube(black,x,y+.32,z,w+.18,.24,w+.18)
     tube(glow,x,y+.454,z,w,.06,w)
   }else{
     box(black,x,y+.27,z+.07,.29,.27,.56)
     lens(x,y+.27,z+.36,.22)
   }
 }
}
