// Ground combat hulls share a local forward axis, with separate running gear and recoil meshes.
export function groundframe(d,{box,bar,tube,part,spike,gun,pod,joint,vent,plate,glow,c,black,dark,steel,silver}){
 const i=d.i,k=i%7,f=d.f,light=d.line===0,siege=d.line===4
 const length=(light?1.9:siege?2.8:2.38)+k*.057
 const width=(light?.69:siege?.92:.87)+k*.026
 const y=light?.58:.76
 const wheels=light?3:siege?6:5
 const half=Math.PI/2
 for(const a of [-1,1]){
  const x=a*width
  if(light){
   for(let j=0;j<wheels;j++){
    const z=(j/(wheels-1)-.5)*length*.79
    tube(black,x,.32,z,.65,.26,.65,0,0,half)
    tube(steel,x+a*.16,.32,z,.39,.12,.39,0,0,half)
    tube(c,x+a*.23,.32,z,.14,.05,.14,0,0,half)
    for(let n=0;n<8;n++){
      const th=n*Math.PI/4
      bar(dark,x,.32+.31*Math.cos(th),z+.31*Math.sin(th),.31,.09,.12,th)
    }
   }
   bar(steel,a*.53,.48,0,.19,.13,length*.86)
  }else{
   box(black,x,.36,0,.48,.67,length)
   for(let j=0;j<wheels;j++){
     const z=(j/(wheels-1)-.5)*(length-.42)
     tube(steel,x+a*.239,.33,z,.52,.11,.52,0,0,half)
     tube(dark,x+a*.31,.33,z,.23,.08,.23,0,0,half)
   }
   for(let j=0;j<13;j++){
    const z=(j/12-.5)*length*.94
    bar(steel,x,.69,z,.49,.075,.086)
    bar(dark,x+a*.23,.45,z,.08,.29,.09)
   }
  }
  box(plate,x,y+.14,0,.42,.25,length*.95)
  bar(c,x,y+.28,length*.3,.28,.042,.43)
  // Four distinct running gear / armor doctrines.
  if(f===0){
   for(let j=0;j<3;j++)box(plate,x+a*.13,y+.12,(j-1)*length*.31,.28,.37,length*.29,0,0,-a*.17)
   bar(dark,x+a*.29,y+.2,0,.08,.11,length*.8)
  }else if(f===1){
   for(let j=0;j<2;j++)spike(plate,x+a*.15,y+.3,(j-.5)*length*.56,.29,1.12,.37,-.9,0,-a*.55)
   bar(glow,x,y+.31,-.41,.074,.034,length*.53)
  }else if(f===2){
   for(let j=0;j<2;j++){
    tube(steel,x,y+.3,(j-.5)*length*.64,.46,.25,.46)
    tube(black,x,y+.45,(j-.5)*length*.64,.37,.063,.37)
    tube(glow,x,y+.49,(j-.5)*length*.64,.25,.035,.25)
   }
  }else{
   for(let j=0;j<4;j++){
    const z=(j-1.5)*length*.23
    part(4,plate,x+a*.12,y+.25,z,.52,.53,.69,0,0,a*.35)
    spike(dark,x+a*.31,y+.05,z,.21,.78,.28,-.4,0,-a*.94)
   }
  }
 }
 box(dark,0,y,0,width*1.65,.49,length*.88)
 box(plate,0,y+.23,length*.29,width*1.48,.39,length*.42,-.22)
 for(const a of [-1,1]){
  bar(glow,a*width*.48,y+.25,length*.49,.19,.12,.058)
  vent(a*width*.52,y+.45,-length*.32,.32)
 }
 // Mount the side screens on the moving chassis, independent of the turret.
 for(const a of [-1,1]){
   const n=(light?2:siege?4:3)+(k===6?1:0)
   const x=a*(width+.37),pitch=length*.9/n
   for(let j=0;j<n;j++){
     const z=(j-(n-1)/2)*pitch
     if(f===0){
       box(plate,x,.61,z,.27,.69,pitch*.96,0,0,-a*.17)
       bar(dark,x+a*.15,.63,z,.051,.41,pitch*.76)
       bar(j===0?glow:c,x+a*.18,.63,z,.05,.12,pitch*.68)
     }else if(f===1){
       box(steel,x,.57,z,.19,.47,pitch*.91,.29)
       spike(plate,x+a*.096,.74,z,.29,.94,.57,-.68,0,-a*.4)
       bar(c,x+a*.22,.66,z,.074,.42,.16,-.68)
     }else if(f===2){
       tube(plate,x,.54,z,.62,.22,.62,0,0,half)
       tube(black,x+a*.13,.54,z,.53,.11,.53,0,0,half)
       tube(glow,x+a*.20,.54,z,.34,.06,.34,0,0,half)
     }else{
       part(4,plate,x,.59,z,.62,.87,pitch*1.15,-.28,0,-a*.25)
       part(4,c,x+a*.29,.61,z,.16,.48,pitch*.56,-.32)
     }
   }
 }
 joint('tracks')
 const turret=y+.63
 box(black,0,turret-.15,-.11,width*1.1,.23,.84)
 box(plate,0,turret,-.14,width*1.35,.44,length*.43)
 box(dark,0,turret+.24,length*.06,width*.6,.14,.36,-.12)
 bar(glow,0,turret+.3,length*.19,width*.46,.049,.05)
 for(const a of [-1,1]){
  box(plate,a*width*.59,turret+.04,-.25,.26,.35,.75,0,0,-a*.21)
  bar(steel,a*width*.5,turret+.27,-.5,.18,.04,.28)
 }
 if(d.gun==='build'||d.gun==='repair'){
  box(dark,0,turret+.35,-.21,.66,.25,.52)
  for(const a of [-1,1]){
   bar(steel,a*.45,turret+.3,.47,.15,.18,1.15,-.2)
   box(plate,a*.45,turret+.46,.94,.29,.31,.39)
   tube(0x81ffbb,a*.45,turret+.48,1.13,.19,.08,.19,half)
  }
  for(const a of [0,half])bar(0x69ffb5,0,turret+.52,-.21,.13,.035,.48,0,a)
 }else if(d.gun==='missile'||d.gun==='intercept'){
  for(const a of [-1,1]){
   const x=a*.46
   box(plate,x,turret+.32,-.13,.58,.62,.9,-.28)
   for(let j=0;j<(siege?3:2);j++)for(const b of [-1,1]){
    tube(black,x+b*.135,turret+.24+.16*j,.33,.19,.15,.19,half-.23)
    spike(c,x+b*.135,turret+.24+.16*j,.43,.14,.22,.14,half-.23)
   }
  }
  if(d.gun==='intercept'){
   tube(steel,0,turret+.7,-.43,.18,.67,.18)
   box(plate,0,turret+1.05,-.43,1.05,.36,.16,-.18)
   bar(glow,0,turret+1.07,-.33,.84,.12,.036)
  }
 }else if(d.gun==='mortar'){
  box(dark,0,turret+.27,-.21,.78,.54,.76)
  tube(steel,0,turret+.71,.42,.48,1.78,.48,half-.61)
  tube(black,0,turret+1.18,1.11,.57,.22,.57,half-.61)
  tube(c,0,turret+1.13,1.07,.5,.095,.5,half-.61)
 }else if(d.gun==='shield'){
  for(const a of [-1,1]){
   tube(steel,a*.43,turret+.34,-.24,.55,.41,.55)
   tube(glow,a*.43,turret+.59,-.24,.41,.09,.41)
  }
  gun(0,turret+.08,.27,.78,.15)
 }else{
  const dual=d.gun==='flak'||k>=5
  for(const a of dual?[-.3,.3]:[0]){
   box(steel,a,turret+.08,.5,.31,.31,.54)
   gun(a,turret+.08,.71,(siege?1.74:1.08)+k*.11,d.gun==='rail'?.15:d.gun==='flak'?.11:.22)
  }
 }
 if(k===1&&light){
  tube(steel,0,turret+.35,-.61,.14,.59,.14)
  tube(plate,0,turret+.7,-.61,.85,.16,.85)
  tube(glow,0,turret+.82,-.61,.54,.05,.54)
 }
}
