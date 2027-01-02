import {blueprint} from './architecture.js'

// Distinct bearing, socket and emitter profiles. Bake into the static hull buffer.
export function outfit(d,{bar,box,tube,spike,part,plate,glow,c,black,dark,steel,silver}) {
 const {i,f}=d,k=i%7,half=Math.PI/2
 const both=[-1,1]
 if(d.b){
   // Utility systems sit at the back edges of the building, outside turret arcs.
   const {height,radius,bays}=blueprint(f,i)
   const h=i===19?.45:Math.min(2.85,height*(i<5?1.17:i<10?1.04:i<15?.60:1.1))
   const span=radius+.12,z=-radius*.89
   for(const a of both){
     const x=a*span
     box(black,x,.24,z,.64,.43,.66)
     if(f===0){
       box(plate,x,h/2+.23,z,.51,h,.55)
       const n=bays+2
       for(let j=0;j<n;j++)bar(j===n-1?c:steel,x,.37+h*j/n,z,.57,.078,.61)
       box(dark,x,h+.31,z,.68,.27,.7)
       for(const b of both)bar(glow,x+b*.125,h+.458,z,.083,.025,.39)
     }else if(f===1){
       for(const b of both){
         const len=h*(b===a?1.25:.81)
         spike(b===a?plate:steel,x+b*.15,len*.5+.29,z,.32,len,.52,-.29,0,-a*.16)
         bar(b===a?glow:c,x+b*.15,len*.46+.3,z+.19,.061,len*.82,.07,-.29,0,-a*.16)
       }
     }else if(f===2){
       tube(steel,x,h*.5+.29,z,.23,h,.23)
       for(let j=0;j<3;j++){
         const y=h*(.59+.23*j)+.31,w=.64-.117*j
         tube(plate,x,y,z,w,.12,w)
         tube(glow,x,y+.074,z,w*.82,.036,w*.82)
       }
       part(4,glow,x,h+.61,z,.21,.46,.21)
     }else{
       for(let j=0;j<3;j++){
         const y=.36+h*(.18+j*.29)
         part(4,j===1?c:plate,x+a*j*.058,y,z,.65-j*.058,h*.54,.77,-.2,0,-a*.32)
         part(4,glow,x+a*(.29+.034*j),y,z+.08,.16,.2,.19)
       }
       spike(plate,x+a*.14,h+.34,z,.27,.65,.41,-.32,0,-a*.32)
     }
   }
   if(i<5||i===20){
     // Recessed transfer floor with approach lights and a faction gate frame.
     const w=.72+.06*(i%4)
     box(dark,0,.085,1.435,w*1.52,.19,.68)
     for(let n=0;n<4;n++)bar(steel,0,.193,1.23+n*.148,w*1.47,.038,.074)
     for(const a of both){
       bar(glow,a*w*.71,.222,1.46,.053,.039,.64)
       box(plate,a*.63,.67,1.03,.19,1.32,.31,0,0,-a*[0,.21,-.17,.12][f])
       bar(c,a*.63,.67,1.208,.067,1.1,.041,0,0,-a*[0,.21,-.17,.12][f])
     }
     box(black,0,1.33,1.05,1.47,.24,.31)
     for(let n=0;n<5;n++)bar((i===20||i===n)?glow:steel,(n-2)*.22,1.34,1.223,.16,.073,.05)
   }
   return
 }
 if(d.line===2||i===34){
   // Walker faceplates, respirators and directional optics.
   const h=2.96+([.02,.15,.07,.12,.2,.04,.28,.39][i===34?7:k])
   box(black,0,h-.21,.36,.65,.64,.68)
   if(f===0){
     box(plate,0,h+.08,.44,.91,.31,.84,-.18)
     box(dark,0,h-.25,.69,.61,.47,.38)
     for(let n=-2;n<3;n++)bar(steel,n*.098,h-.31,.894,.044,.23,.044)
     bar(glow,0,h-.093,.912,.62,.088,.059)
   }else if(f===1){
     for(const a of both){
       spike(plate,a*.27,h+.01,.46,.36,.94,.69,-.61,0,-a*.41)
       bar(glow,a*.21,h-.1,.786,.46,.084,.076,0,0,a*.4)
     }
     spike(steel,0,h-.28,.8,.26,.56,.33,2.62)
   }else if(f===2){
     tube(plate,0,h-.05,.59,.93,.5,.93,half)
     for(let j=0;j<3;j++)tube([steel,black,glow][j],0,h-.05,.835+j*.042,.76-j*.16,.062,.76-j*.16,half)
     bar(silver,0,h+.39,.37,.09,.57,.17,-.36)
   }else{
     part(4,plate,0,h,.42,.97,.91,.93,-.45)
     for(const a of both){
       spike(dark,a*.27,h-.29,.77,.27,.67,.26,2.8,0,-a*.2)
       for(let j=0;j<3;j++)part(4,glow,a*(.115+.11*j),h-.12+.086*j,.80-.053*j,.17,.18,.17)
     }
   }
   return
 }
 if(d.air){
   // Twin vector nozzles, compressor rings and armament-specific cooling jackets.
   for(const a of both){
     const x=a*[.34,.47,.58,.52,.62,.46,.74][k],z=-[.66,.94,.81,1.1,1.04,.67,1.19][k]
     const w=[.46,.45,.51,.48,.56,.52,.71][k]
     box(plate,x,.27,z+.25,w,.47,1.15,-.085)
     for(let j=0;j<3;j++)tube([steel,black,glow][j],x,.214,z-.32-j*.078,w*(1-j*.2),.14,w*(1-j*.2),half)
     if(f===0)for(let j=0;j<3;j++)bar(steel,x,.55,z+j*.19,w,.085,.11)
     if(f===1)spike(c,x,.64,z,.26,1.12,.39,-.68,0,-a*.35)
     if(f===2)for(const b of both)bar(glow,x+b*w*.28,.522,z+.26,.068,.05,.79,-.085)
     if(f===3)for(let j=0;j<3;j++)part(4,j===1?c:plate,x,.55,z+j*.28,w,.41,.38,-.52)
   }
   return
 }
 // Armored lower glacis, turret optics and paired projection housings.
 const light=d.line===0,siege=d.line===4,y=light?.6:.78
 const z=((light?1.9:siege?2.8:2.38)+k*.057)*.5
 for(const a of both){
   const x=a*(light?.52:.68)
   box(dark,x,y,z,.56,.47,.41,.2)
   if(f===0){
     box(plate,x,y,z+.19,.66,.56,.29,-.27)
     for(const b of both)bar(black,x+b*.17,y,z+.343,.074,.49,.055,-.27)
   }else if(f===1){
     spike(plate,x,y,z+.32,.55,1.11,.52,half-.09,a*.21)
     bar(c,x,y+.21,z+.22,.14,.08,.52)
   }else if(f===2){
     tube(silver,x,y,z+.2,.56,.37,.56,half)
     tube(black,x,y,z+.42,.46,.12,.46,half)
     tube(glow,x,y,z+.5,.27,.061,.27,half)
   }else{
     for(const b of both)spike(b===a?plate:c,x+b*.12,y,z+.31,.28,b===a?.93:.64,.34,half+.24,a*.19)
   }
   bar(black,x,y+.31,z+.074,.5,.19,.25)
   bar(glow,x,y+.31,z+.212,.38,.08,.053)
 }
}
