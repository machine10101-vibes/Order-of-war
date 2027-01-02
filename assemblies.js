// Per-role measurements follow the original pivots and barrel axes. All features
// are baked into the moving part, never separate draw calls.
const pilots=[
 [2, .31,.54],[1,.19,.82],[2,.18,.47],[3,.25,.46],[2,.26,.78],[1,.29,.91],[3,.21,.65],
 [2,.32,.53],[2,.22,.93],[4,.18,.66],[3,.24,.73],[3,.32,.75],[4,.32,.88],[2,.36,.66],
 [2,.29,.49],[2,.24,.83],[3,.32,.68],[4,.24,.75],[4,.32,.89],[2,.38,.77],[4,.38,1.12],
 [1,.28,.46],[2,.21,.83],[3,.25,.58],[2,.22,.95],[4,.29,.69],[2,.23,.64],[4,.34,.86],
 [3,.21,.83],[3,.29,.66],[2,.28,1.07],[4,.19,.61],[4,.27,.91],[4,.35,1.02],[5,.37,1.27]
]
const sides=[-1,1],H=Math.PI/2
export function assemble(d,joint,{bar,box,tube,spike,part,plate,c,glow,dark,steel,silver,black},close){
 const {i,f,line,gun}=d,k=i%7,mech=line===2||i===34
 const [count,bore,reach]=pilots[i]
 const bronze=[0xad733d,0xb45237,0x668ca1,0x9c9156][f]
 const id=(x,y,z,w,rx=0)=>bar(0xf6f5dd,x,y,z,w,w*.41,.012,rx)
 const blade=(...args)=>part(5,...args)
 // A lens with a ceramic seal, a sunken light well and a tiny catchlight.
 function lens(x,y,z,r){
   tube(black,x,y,z,r*1.3,.13,r*1.3,H)
   tube(silver,x,y,z+.067,r*1.13,.048,r*1.13,H)
   tube(black,x,y,z+.094,r,.039,r,H)
   tube(glow,x,y,z+.119,r*.65,.018,r*.65,H)
   if(close)tube(0xe8ffff,x-r*.12,y+r*.1,z+.132,r*.22,.012,r*.22,H)
 }
 function fins(x,y,z,w,n,step){
   bar(black,x,y,z,w,.069,step*(n+.5))
   for(let j=0;j<n;j++)bar(j===0?bronze:steel,x,y+.048,z+(j-(n-1)/2)*step,w*.9,.029,step*.58,-.38)
 }
 function collar(x,y,z,w){
   tube(steel,x,y,z,w,.12,w,H)
   tube(black,x,y,z+.075,w*.84,.055,w*.84,H)
   tube(bronze,x,y,z+.104,w*.65,.02,w*.65,H)
   tube(0x060912,x,y,z+.119,w*.52,.019,w*.52,H)
   if(close)for(let n=0;n<6;n++){
     const t=n*Math.PI/3
     bar(silver,x+Math.cos(t)*w*.46,y+Math.sin(t)*w*.46,z,.036,.043,.103,0,0,t)
   }
 }
 // Bastion layered armor, Vesper swept edges, Aether inductors, Mire overlapping carapaces.
 function mantle(a,x,y,z,w,l){
   const n=count+1
   box(dark,x,y,z,w*.96,.22,l)
   if(f===0){
     for(let j=0;j<n;j++){
       const Z=z+l*(.5-(j+.5)/n)
       blade(j===0?0x857258:plate,x,y+.17,Z,w,.24,l*.96/n,-.24,0,-a*.13)
       bar(j===0?c:steel,x+a*w*.47,y+.115,Z,.065,.153,l*.8/n,-.24)
     }
     if(close)fins(x,y+.32,z-l*.18,w*.58,4,.055)
   }else if(f===1){
     for(const b of sides){
       blade(b===a?0x752e31:plate,x+b*w*.21,y+.13,z,w*.58,.26,l*1.28,-.28,b*.18,-a*.34)
       bar(b===a?glow:steel,x+b*w*.21,y+.269,z,.048,.042,l*.89,-.28,b*.18)
     }
     spike(c,x+a*w*.33,y+.39,z-l*.28,.13,l*.82,.35,-.78,0,-a*.29)
   }else if(f===2){
     const r=Math.min(w,l)*1.14
     for(let j=0;j<5;j++){
       const D=r*[1,.91,.82,.68,.52][j]
       tube([plate,steel,black,glow,0x12496a][j],x,y+.12+.044*j,z,D,.078,D)
     }
     for(const b of sides)bar(silver,x+a*w*.3*b,y+.24,z,.056,.1,l*.98,.13,0,b*.2)
     if(close)for(let j=0;j<8;j++){
       const t=j*Math.PI*.25
       bar(plate,x+.43*r*Math.sin(t),y+.245,z+.43*r*Math.cos(t),r*.21,.065,r*.12,0,t)
     }
   }else{
     for(let j=0;j<n;j++){
       const Z=z+l*(.5-(j+.5)/n)
       part(6,j%2?0x465733:plate,x,y+.16,Z,w,.39,l*1.46/n,-.41,0,-a*.28)
       part(4,glow,x+a*w*.36,y+.29,Z,.095,.132,.14)
     }
     spike(bronze,x+a*w*.36,y+.15,z-l*.36,.16,l,.25,-1.2,0,-a*.5)
   }
 }
 if(joint==='tracks'){
   const light=line===0,L=(light?1.9:line===4?2.8:2.38)+k*.057,W=(light?.69:line===4?.92:.87)+k*.026
   const y=light?.58:.76
   // Linked track shoes curve around the front idler. Rovers keep their three tires.
   for(const a of sides){
     const x=W*a
     const steps=close?9:5
     for(let j=0;j<steps;j++){
       const t=Math.PI*(j/(steps-1)-.5),Z=(light?.395*L:L/2-.13)+Math.cos(t)*(light?.36:.33)
       const Y=.357+.304*Math.sin(t)
       bar(j%2?dark:0x3a4144,x,Y,Z,light?.32:.53,close?.102:.184,.092,-t)
       if(close)bar(steel,x,Y+.022,Z+.038,light?.21:.36,.043,.041,-t)
     }
     box(black,x,y+.26,L*.48,.49,.23,.29)
     lens(x,y+.26,L*.48+.129,.112)
     if(close){
       for(let j=0;j<5;j++){
         const Z=L*(.39-j*.18)
         bar(dark,x+a*.39,.251,Z,.12,.29,.19,.24)
         tube(bronze,x+a*.46,.265,Z,.089,.069,.089,0,0,H)
       }
     }
     if(f===0){
       // Interlocking side skirt with exposed retaining bolts.
       const n=(light?2:line===4?4:3)+(k===6?1:0),pitch=L*.9/n
       for(let j=0;j<n;j++){
         const Z=(j-(n-1)/2)*pitch
         blade(plate,x+a*.501,.838,Z,.29,.324,pitch*.95,.13,0,-a*.416)
         bar(steel,x+a*.559,.439,Z,.066,.099,pitch*.82)
         if(close)for(const b of sides)tube(silver,x+a*.638,.839,Z+b*pitch*.26,.073,.061,.073,0,0,H)
       }
     }
     if(f===2){
       const n=(light?2:line===4?4:3)+(k===6?1:0)
       for(let j=0;j<n;j++){
         const Z=(j-(n-1)/2)*L*.9/n
         tube(dark,x+a*.602,.54,Z,.276,.09,.276,0,0,H)
         tube(steel,x+a*.657,.54,Z,.197,.05,.197,0,0,H)
         tube(0x153651,x+a*.689,.54,Z,.14,.028,.14,0,0,H)
       }
     }
     bar(steel,x*.36,y-.26,L*.44,.12,.1,.32)
   }
   return
 }
 if(joint==='left'||joint==='right'){
   const a=joint==='left'?-1:1,x=.46*a
   for(const b of sides){
     const X=x+b*.24
     tube(dark,X,.53,.23,.127,.64,.127,.33)
     tube(silver,X,.76,.297,.083,.36,.083,.33)
     tube(bronze,X,.65,.27,.145,.068,.145,.33)
     bar(black,x+b*.153,.068,.64,.245,.13,.76)
     blade(steel,x+b*.153,.151,.926,.26,.21,.36,-.31)
   }
   blade(plate,x,.92,.42,.57,.37,.39,-.41,0,-a*.12)
   bar(c,x,.944,.607,.33,.047,.05,-.41)
   if(close)for(let j=0;j<4;j++)bar(steel,x,.23+j*.09,.79-j*.027,.44,.038,.06,-.3)
   return
 }
 if(joint!=='hull')return
 if(mech){
   const top=2.96+[.02,.15,.07,.12,.2,.04,.28,.39][i===34?7:k]
   const Z=1.11+k*.14
   for(const a of sides){
     // Armored elbow, fluid return and piston under the moving cannon.
     const x=.84*a
     mantle(a,1.217*a,i===34||i===20?2.86:2.36,-.08,.58+bore*.61,.79+.57*reach)
     tube(black,a*1.18,1.61,.22,.48,.39,.48,0,0,H)
     tube(bronze,a*1.387,1.61,.22,.37,.06,.37,0,0,H)
     tube(dark,a*1.43,1.61,.22,.24,.058,.24,0,0,H)
     tube(steel,x,.997,Z*.59,.151,Z*.69,.151,H)
     tube(silver,x,1.015,Z*.79,.099,Z*.46,.099,H)
     for(const b of sides)bar(dark,x+b*.255,1.27,Z-.44,.092,.37,.78,.1)
     blade(plate,x,1.74,Z-.01,.74,.21,.85,.16,0,-a*.11)
     if(close)fins(x,1.865,Z-.08,.37,4,.075)
     const h=top-.15
     blade(dark,a*.394,h,.59,.219,.41,.46,-.39,0,a*.17)
     tube(steel,a*.467,h,.58,.236,.18,.236,0,0,H)
     if(f===0||f===1)lens(a*.29,h+.049,.875,.106)
     if(close){
       // Articulated armored feed, barrel shrouds and hose couplings.
       for(let j=0;j<7;j++){
         const t=j/6
         bar(j%2?steel:bronze,a*1.226,1.38+.147*Math.sin(t*Math.PI),.25+t*(Z-.13),.139,.184,.089,-.07)
       }
       for(const b of sides){
         bar(dark,x+b*.261,1.76,Z+.19,.056,.103,.53,.13)
         tube(silver,x+b*.262,1.741,Z+.456,.063,.056,.063,H)
       }
       for(let j=0;j<4;j++)bar(j%2?bronze:steel,a*(.47+j*.08),2.22-.056*j,.55,.064,.149,.29,.41,0,a*.37)
     }
     if(a===1){
       box(dark,x,1.71,Z+.557,.513,.204,.29)
       id(x,1.71,Z+.711,.408)
     }
     if(close)for(let j=0;j<3;j++){
       tube(j===1?bronze:dark,a*(.21+j*.066),1.23,.33,.065,.53,.065,-.22)
       tube(steel,a*(.21+j*.066),1.15,.34,.082,.086,.082,-.22)
     }
   }
   if(f===0)blade(plate,0,top+.117,.66,.91,.162,.85,-.15)
   if(f===1)blade(0x832933,0,top+.15,.45,.34,.32,.89,-.48)
   if(f===2)lens(0,top-.05,.93,.32)
   if(f===3)for(const a of sides)spike(bronze,.31*a,top-.42,.82,.16,.56,.23,2.6,0,a*.18)
   return
 }
 if(d.air){
   const nose=[.95,1.79,1.31,1.68,1.29,1.04,1.53][k]
   const span=[1.45,1.75,1.62,1.96,2.11,1.48,2.15][k]
   const sweep=[.15,.62,.08,.52,.34,-.14,.17][k]+[0,.17,-.1,-.19][f]
   blade(plate,0,.035,nose*.73,.61,.28,nose*.91,.19)
   part(6,0x153651,0,.416,nose*.34,.53,.314,.94,.23)
   for(const a of sides){
     const x=a*.62
     const Z=-.08-(span*.72-.31)*Math.tan(sweep)
     blade(dark,x,.08,.49,.526,.431,.59)
     tube(steel,x,.079,.79,.414,.121,.414,H)
     tube(black,x,.079,.86,.37,.047,.37,H)
     if(close)for(let j=0;j<11;j++){
       const t=j*Math.PI*2/11
       bar(steel,x+Math.cos(t)*.106,.079+.106*Math.sin(t),.893,.146,.024,.046,0,0,t+.42)
     }
     tube(bronze,x,.079,.908,.139,.078,.139,H)
     spike(silver,x,.079,1.004,.091,.149,.091,H)
     mantle(a,span*.702*a,.151,Z,.41+bore*.33,.52+reach*.38)
     blade(plate,x,.55,-.96,.105,.61+reach*.32,.71,-.58,0,-a*[.25,.71,.41,.9][f])
     bar(c,x+.18*a,.74,-1.107,.049,.269,.42,-.58,0,-a*.53)
     bar(silver,a*.218,.462,nose*.36,.033,.039,.81,.21)
     if(close)fins(x,.337,-.2,.29,5,.084)
   }
   id(0,.209,nose*.835,.29,-1.4)
   return
 }
 const light=line===0,y=light?1.21:1.39,L=(light?1.9:line===4?2.8:2.38)+k*.057
 const launch=gun==='missile'||gun==='intercept'
 for(const a of sides){
   const x=a*(light?.768:.907)+a*k*.024
   mantle(a,x,y-.067,-.007,.47+bore*.69,.57+reach*.46)
   blade(plate,x,y-.21,.545,.558,.38,.53,-.29,0,-a*.192)
   lens(x,y-.19,.829,.159)
   if(close){
     const X=a*(light?.38:.514)
     tube(dark,X,y+.37,-L*.36,.074,.55,.074,-.159)
     tube(steel,X,y+.81,-L*.36-.069,.028,.66+.13*reach,.028,-.159)
     bar(c,X,y+1.136,-L*.36-.128,.045,.074,.046)
     fins(x,y-.26,-L*.35,.32,5,.085)
   }
   if(launch){
     const n=line===4?3:2
     for(let j=0;j<n;j++)for(const b of sides){
       const X=a*.46+b*.135,Y=y+.24+.16*j
       tube(bronze,X,Y,.456,.167,.079,.167,H-.23)
       tube(black,X,Y,.494,.13,.065,.13,H-.23)
       spike(c,X,Y+.014,.56,.086,.14,.086,H-.23)
     }
   }
 }
 // Sloped glacis with the serial plate secured to an actual cross member.
 blade(plate,0,y-.539,L*.485,.924,.39,.473,-.32)
 box(dark,0,y-.555,L*.485+.218,.463,.198,.12,-.19)
 id(0,y-.555,L*.485+.283,.36,-.19)
 for(const a of sides){
   tube(steel,a*.316,y-.578,L*.485+.207,.106,.12,.106,H)
   if(close){
     for(let n=0;n<4;n++)bar(steel,a*.357,y-.37,L*.37+.056*n,.113,.058,.031,-.34)
   }
 }
 if(gun==='mortar'){
   for(let j=0;j<4;j++)tube([dark,steel,bronze,black][j],0,y+.66+j*.111,.36+j*.158,.54,.089,.54,H-.61)
   tube(0x070813,0,y+1.25,1.213,.423,.02,.423,H-.61)
 }else if(gun==='repair'||gun==='build'){
   for(const a of sides)for(const b of sides){
     bar(steel,a*.45+b*.163,y+.43,1.13,.079,.083,.45,0,-b*.23)
     bar(bronze,a*.45+b*.114,y+.43,1.39,.071,.096,.193,0,-b*.49)
   }
 }else if(!launch){
   const shield=gun==='shield',r=gun==='rail'||shield?.15:gun==='flak'?.11:.22
   const length=shield?.78:(line===4?1.74:1.08)+k*.11
   const z=(shield?.27:.71)+length
   for(const X of !shield&&(gun==='flak'||k>=5)?[-.3,.3]:[0]){
     for(let j=0;j<count;j++)tube(j%2?dark:bronze,X,y+.08,z-length*(.23+.082*j),r*1.4,.069,r*1.4,H)
     collar(X,y+.08,z+length*.09,r*1.47)
     if(gun==='rail')for(const b of sides)bar(c,X+b*.107,y+.12,z-.47,.044,.052,.79)
   }
 }
}
