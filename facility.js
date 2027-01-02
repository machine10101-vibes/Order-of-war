import {blueprint} from './architecture.js'

// Local +Z faces the service entrance. Tracks, rotors and turrets have separate
// draw buffers, so all detailed fittings move with their supporting machinery.
const sides=[-1,1], H=Math.PI/2, tau=Math.PI*2
export function facility(d,{part,bar,box,spike,tube,joint,plate,c,glow,steel,black,dark,silver},fine){
 const {f,i}=d, p=blueprint(f,i), {radius:r,height:h,bays}=p
 const frame=[0x61594d,0x483743,0x455d72,0x434e33][f]
 const trim=[0xce813e,0xb3342b,0x77b5d1,0x948850][f]
 const glass=0x184067, brass=0xb67742, light=0xfff1c9
 const wing=(...a)=>part(5,...a),egg=(...a)=>part(6,...a)
 const flare=(...a)=>part(9,...a),cone=(...a)=>part(8,...a)
 const circle=(col,x,y,z,D,t=.1,angle=0)=>part(7,col,x,y,z,D,t/.108,D,angle)
 const rib=(a,x,y,z,w,l,angle=0)=>bar(a,x,y,z,w,.042,l,0,angle)
 const ring=(n,R,cb,start=0)=>{
   for(let j=0;j<n;j++){
     const a=tau*j/n+start
     cb(R*Math.sin(a),R*Math.cos(a),a,j)
   }
 }
 function aerial(x,y,z,length){
   tube(steel,x,y+.13,z,.115,.26,.115)
   bar(dark,x,y+length*.5,z,.037,length,.037)
   tube(c,x,y+length*.71,z,.059,.095,.059)
   tube(glow,x,y+length,z,.052,.066,.052)
   if(fine)for(const side of sides)bar(steel,x+.07*side,y+.21,z,.022,.37,.022,0,0,-side*.37)
 }
 function rim(y,R,n,col=plate,depth=.13,thick=.12){
   ring(n,R,(x,z,a,j)=>bar(j%4===2?frame:col,x,y,z,1.87*R*Math.tan(Math.PI/n),thick,depth,0,a))
 }
 function rails(x,y,z,w,n=5,across=false){
   if(!fine)return
   for(let j=0;j<=n;j++){
     const q=w*(j/n-.5)
     bar(steel,x+(across?0:q),y+.093,z+(across?q:0),.019,.184,.019)
   }
   for(const b of [.085,.18])bar(b>.1?trim:steel,x,y+b,z,across?.018:w,.018,across?w:.018)
 }
 function lamp(x,y,z,s=.1){
   box(black,x,y,z,s*1.48,s*1.23,s*.88)
   tube(silver,x,y,z+s*.48,s,.05,s,H)
   tube(glow,x,y,z+s*.74,s*.72,.024,s*.72,H)
 }
 function fan(x,y,z,D){
   tube(steel,x,y,z,D,.105,D)
   tube(black,x,y+.061,z,D*.89,.055,D*.89)
   if(fine){
     ring(10,D*.263,(X,Z,a)=>bar(frame,x+X,y+.106,z+Z,D*.109,.034,D*.32,.1,a+.36))
     circle(steel,x,y+.101,z,D*.79,.029)
   }
   tube(trim,x,y+.122,z,D*.233,.07,D*.233)
 }
 function stack(x,y,z,D,L,hot=false){
   tube(black,x,y+L*.48,z,D,L*.96,D)
   cone(frame,x,y+L*.36,z,D*1.24,L*.73,D*1.24)
   for(const t of [.12,.56,.84,.955])tube(t===.84?trim:steel,x,y+t*L,z,D*1.12,.054,D*1.12)
   tube(black,x,y+L,z,D*.92,.062,D*.92)
   circle(hot?glow:brass,x,y+L+.034,z,D*.81,.031)
   if(fine)for(const a of sides)bar(silver,x+a*.53*D,y+L*.4,z,.043,L*.8,.056)
 }
 function louvre(x,y,z,w,n=5){
   bar(black,x,y,z,w,.067*n,.08)
   for(let j=0;j<n;j++)bar(j===0?trim:steel,x,y+(j-(n-1)*.5)*.067,z+.047,w*.91,.025,.079,.23)
 }
 function bridge(x,y,z,w,depth){
   box(dark,x,y,z,w,.375,depth)
   wing(plate,x,y+.188,z,w*1.08,.154,depth*1.12)
   bar(glass,x,y+.01,z+depth*.505,w*.925,.163,.038,-.155)
   const n=Math.max(3,Math.floor(w*7))
   for(let j=0;j<n;j++){
     const X=x+w*.89*((j+.5)/n-.5)
     bar(j%4===0?light:glow,X,y+.018,z+depth*.535,w*.57/n,j%3?.043:.079,.023)
     if(fine)bar(steel,X+w*.445/n,y+.018,z+depth*.554,.019,.148,.044,-.22)
   }
   for(const a of sides)bar(c,x+a*w*.501,y,z,.033,.076,depth*.77)
 }
 function hatch(x,y,z,w){
   box(dark,x,y,z,w,.4,.14)
   bar(black,x,y,z+.082,w*.86,.354,.038)
   for(const a of sides){
     bar(steel,x+a*w*.217,y,z+.108,w*.408,.32,.032)
     bar(trim,x+a*w*.379,y,z+.132,.027,.29,.036)
   }
   bar(0xf6f5dd,x,y+.03,z+.137,w*.65,w*.26,.017)
   rib(glow,x,y+.225,z+.044,w*.53,.11)
 }
 // Four exterior load paths. The same kit follows the role's authored bay count
 // and height instead of covering every building in the same decorative towers.
 function pier(a,X,z,Y,W){
   const x=X*a
   if(f===0){
     box(dark,x,Y*.49,z,W*.98,Y,W*1.12)
     const n=Math.min(5,Math.max(2,Math.floor(Y/.39)))
     for(let j=0;j<n;j++){
       const s=Y/n,t=(j+.5)*s
       wing(plate,x,t,z+.04,W*1.22,s*.976,W*1.32,-.07,0,-a*.11)
       bar(j===n-1?c:frame,x+a*W*.52,t,z+.05,W*.18,s*.76,W*.86)
       if(fine)for(const b of sides)bar(steel,x+b*W*.35,t,z+W*.625,.045,s*.59,.06)
     }
     box(black,x,Y+.01,z,W*1.08,.13,W*1.17)
     rib(c,x,Y+.085,z,W*.33,W)
     if(Y>1)louvre(x,Y*.69,z+W*.685,W*.68,4)
   }else if(f===1){
     box(dark,x,Y*.36,z,W*.82,Y*.79,W*1.2,-.16)
     for(const b of sides){
       const L=Y*(b===a?1.18:.86)
       wing(b===a?plate:frame,x+b*.221*W,L*.505,z,.65*W,L,W*1.33,-.265,0,-a*.145)
       bar(b===a?glow:trim,x+b*.221*W,L*.497,z+W*.558,W*.084,L*.8,.053,-.265,0,-a*.145)
     }
     spike(trim,x+a*.22*W,Y*.877,z-.155*Y,W*.34,Y*.72,W*.65,-.51,0,-a*.34)
   }else if(f===2){
     flare(frame,x,Y*.47,z,W,.944*Y,W)
     tube(glow,x,Y*.889,z,W*1.08,.082,W*1.08)
     cone(plate,x,Y*.995,z,W*1.22,Y*.187,W*1.22)
     egg(glass,x,Y*1.096,z,W*.65,.216,W*.65)
     for(const b of sides)wing(plate,x+b*W*.41,Y*.47,z+.031,W*.29,Y*.81,W*.83,0,0,-b*.125)
     circle(glow,x,Y*.62,z,W*1.34,.037)
   }else{
     cone(frame,x,Y*.39,z,W,Y*.8,W)
     for(let j=0;j<3;j++){
       const w=W*(1.29-.13*j)
       egg(j===1?0x516337:plate,x+a*.043*j,Y*(.22+.233*j),z-j*.038,w,Y*.566,w*1.17,-.31,0,-a*.27)
       egg(glow,x+a*w*.19,Y*(.235+.234*j),z+w*.52-j*.038,w*.16,Y*.095,w*.18)
     }
     spike(trim,x+a*.148,Y*.914,z-.21,W*.48,Y*.552,W*.57,-.51,0,-a*.41)
   }
 }
 const fort=i>=10&&i<=14,gate=i<5||i===20
 const span=(gate?1.22:1.025)+.28*(r-1)
 // Below-grade foundations, machined deck, power conduits and docking bollards.
 if(f===2||f===3){
   tube(black,0,-.132,0,span*2.24,.636,span*2.24)
   flare(steel,0,.193,0,span*2.36,.181,span*2.36)
   tube(frame,0,.299,0,span*2.22,.082,span*2.22)
   rim(.207,span*1.084,12+bays,plate,.155,.201)
 }else{
   box(black,0,-.125,0,span*2,.66,2.04)
   box(frame,0,.158,0,span*2.14,.215,2.11)
   box(steel,0,.285,0,span*2.12,.065,2.09)
   box(dark,0,.334,0,span*2.058,.073,2.036)
   for(const a of sides)for(let j=-1;j<2;j++)wing(j===0?frame:plate,a*span,.22,.608*j,.263,.305,.575,0,0,-a*.215)
 }
 for(const a of sides){
   const x=span*.794*a
   box(frame,x,.243,.916,.368,.381,.36)
   bar(c,x,.295,1.103,.231,.044,.026)
   if(fine){
     for(let j=0;j<4;j++)bar(j===2?trim:steel,x+(j-1.5)*.067,.455,.935,.034,.053,.212,0,.22)
     for(let j=0;j<2;j++)tube(j?steel:brass,a*(span-.123+.081*j),.407,-.127,.06,1.63,.06,H)
     for(const b of sides)bar(frame,x,.106,b*.98,.411,.161,.337)
   }
 }
 // Service level. Keep the mounting collars visible below the deck on sloping ground.
 if(f<2){
   box(frame,0,-.206,0,span*2.055,.278,2.071)
   for(const a of sides){
     for(let j=-2;j<=2;j++){
       const Z=j*.363
       bar(j%2?steel:dark,a*span*1.028,-.109,Z,.153,.348,.214,.195)
       bar(j%2?dark:frame,a*.36*j,-.109,a*1.025,.254,.337,.15,0,0,.145)
     }
     bar(trim,a*span*1.063,-.211,0,.09,.042,1.864)
   }
 }else{
   rim(-.129,span*1.094,18,frame,.178,.379)
   tube(steel,0,-.312,0,span*2.3,.068,span*2.3)
 }
 if(fine){
   // Faction utility modules run between the fore and aft piers.
   for(const a of sides){
     const X=a*(span+.014),Y=gate?roofline(i):.61
     if(f===0){
       for(let j=0;j<2;j++){
         const y=Y+j*.111
         tube(j?brass:steel,X,y,-.051,.081,.945,.081,H)
         for(let n=-1;n<=1;n++)tube(dark,X,y,n*.345-.05,.126,.062,.126,H)
       }
       for(let j=0;j<3;j++){
         const x=X*a-.178
         bar(frame,x*a,.442,.137*j-.12,.291,.216,.067)
       }
     }else if(f===1){
       for(let j=0;j<4;j++){
         const Z=j*.204-.324
         wing(j===0?trim:plate,X,Y,Z,.195,.637,.176,-.482,0,-a*.248)
         bar(j===0?glow:steel,X+a*.092,Y,Z,.047,.408,.067,-.482,0,-a*.248)
       }
     }else if(f===2){
       tube(dark,X,Y,0,.591,.228,.591,0,0,H)
       for(let j=0;j<4;j++){
         const D=.534-.114*j
         tube([plate,glow,black,glass][j],X+a*(.101+j*.039),Y,0,D,.061,D,0,0,H)
       }
     }else{
       for(let j=0;j<4;j++){
         const Z=.354-.239*j
         egg(j===1?plate:frame,X,Y,Z,.334,.791,.274,-.418,0,-a*.347)
         egg(glow,X+.171*a,Y+.108,Z-.066,.093,.194,.115,-.418,0,-a*.347)
       }
     }
     // All four power bus types terminate in inset maintenance indicators.
     for(let j=0;j<4;j++)bar(j===(i%4)?glow:steel,a*(.313+.08*j),.204,1.068,.051,.127,.061)
   }
 }
 function roofline(i){return i===2||i===20?1.226:.943}
 if(!gate)hatch(0,.295,1.058,.523)
 if(gate){
   const core=i===20
   const roof=core?1.62:[1.04,1.26,1.81,.944,1.39][i]
   const W=core?.67:[.624,.55,.706,.755,.568][i]
   // A recessed open hangar. Skid rails and the actual floor extend into the bay.
   box(black,0,.474,.27,1.636,.226,1.733)
   box(dark,0,roof*.61,-.495,1.87,roof*.89,1.16)
   bar(black,0,roof*.755,.109,W*2,roof*.68,.067)
   for(let j=0;j<6;j++)bar(j===3?c:steel,0,.567+j*(roof-.603)/6,.153,W*1.72,.032,.046)
   wing(steel,0,.338,1.227,W*2.11,.118,.83,.514)
   for(let j=0;j<9;j++)bar(j%4?frame:dark,0,.551-j*.04,1.048+j*.068,W*1.97,.051,.058,.49)
   for(const a of sides){
     box(frame,.851*a,roof*.552,.112,.634,roof*.93,1.757)
     pier(a,.947,.765,roof+.257,.454)
     pier(a,.946,-.68,Math.max(1.1,h*.93),.454)
     bar(c,a*W*.859,.388,1.312,.068,.062,.671,.52)
     rib(trim,a*W*.788,.599,.58,.058,.92)
     lamp(.658*a,roof*.838,.985,.092)
     for(let j=0;j<3;j++)bar(glow,a*.56,.598,.36+j*.22,.057,.027,.105)
     if(fine){
       rails(a*1.143,roof+.006,-.04,1.007,5,true)
       bar(steel,a*1.186,.747,-.012,.081,.521,.821)
       for(let j=-2;j<=2;j++)bar(frame,1.24*a,.764,.155*j,.095,.431,.093,.314)
     }
   }
   if(fine){
     for(const a of sides){
       const x=a*.513
       bar(dark,x,roof+.278,.574,.241,.168,.473)
       for(let k=0;k<5;k++)bar(steel,x,roof+.387,.428+k*.071,.215,.05,.031,.38)
       tube(steel,a*.589,roof*.598+.193,.789,.057,roof*.622,.057)
       for(let n=0;n<5;n++)bar(n===2?glow:steel,.482*a,.608,.217+n*.167,.073,.011,.036)
       tube(trim,.688*a,roof*.532+.245,.858,.095,roof*.677,.095)
     }
     for(const a of sides)for(let j=-1;j<=1;j++)bar(steel,a*.171+j*.071,.608,.533,.018,.033,.807)
     for(let j=-3;j<=3;j++)bar(j===0?c:steel,j*.11,.491,1.048,.051,.062,.241,.547)
   }
   box(plate,0,roof+.083,.605,1.56,.25,.481)
   bar(black,0,roof+.059,.86,1.365,.154,.049)
   bar(0xf6f5dd,0,roof+.065,.89,.362,.15,.017)
   for(const a of sides)for(let j=0;j<4;j++)bar(j%2?c:steel,a*(.298+j*.095),roof+.052,.891,.055,.113,.027,0,0,-a*.385)
   box(frame,0,roof+.12,-.233,1.753,.29,1.281)
   if(i===0){
     bridge(-.24,roof+.408,-.33,1.145,.917)
     for(const a of sides)fan(-.24+.262*a,roof+.718,-.31,.437)
     stack(.585,roof+.186,-.31,.34,.61)
     aerial(-.788,roof+.71,-.64,.507)
   }else if(i===1){
     for(const a of sides){
       stack(.488*a,roof+.178,-.49,.451,.864,true)
       for(let j=0;j<3;j++)wing(j===0?trim:plate,a*.426,roof+.326,.324-j*.182,.689,.252,.163,-.21)
     }
     louvre(0,roof+.515,-.158,.46,6)
     bridge(0,roof+.348,-.394,.545,.532)
   }else if(i===2){
     // Twin overhead traveling beams, winch drums, hoists and lifting hooks.
     for(const a of sides){
       const X=.721*a
       box(plate,X,2.323,-.256,.287,1.22,.625)
       bar(steel,X,2.9,.108,.245,.23,1.964)
       bar(c,X,3.038,.101,.134,.067,1.932)
       for(let j=0;j<5;j++)bar(black,X,2.919,.541+j*.102,.276,.163,.05,-.34)
       tube(brass,.195*a,2.627,.631,.055,.435,.055)
       bar(trim,.195*a,2.393,.627,.119,.159,.131)
     }
     box(dark,0,2.862,.623,1.781,.219,.362)
     tube(steel,0,2.84,.628,.346,.663,.346,0,0,H)
     bridge(0,2.195,-.51,1.238,.639)
   }else if(i===3){
     flare(steel,0,1.295,0,2.407,.257,2.407)
     tube(black,0,1.442,0,2.386,.066,2.386)
     circle(light,0,1.489,0,1.61,.032)
     rim(1.478,1.116,24,trim,.135,.066)
     for(const a of sides)rib(light,.272*a,1.496,0,.118,.89)
     rib(light,0,1.499,0,.613,.112)
     bridge(-.861,1.793,-.75,.834,.622)
     aerial(-.965,2.025,-.851,.529)
   }else if(i===4){
     for(const a of sides){
       for(let j=0;j<3;j++)stack(.393*a,1.581,.254-.396*j,.332,.536+j*.168,true)
       bladeBank(a)
     }
   }else{
     tower()
   }
   return
 }
 function bladeBank(a){
   for(let j=0;j<3;j++)wing(j===1?trim:plate,a*.75,1.85,-.613+j*.319,.279,.792-j*.118,.302,-.305,0,-a*.218)
 }
 function tower(){
   // Four distinct Nexus skylines above a shared command deck.
   bridge(0,2.013,-.143,1.58,1.3)
   rails(0,1.75,.804,1.354,7)
   const top=2.35
   for(const a of sides){
     fan(a*.598,2.244,.058,.328)
     aerial(.781*a,2.076,-.598,.784+(a+1)*.122)
   }
   if(f===0){
     box(dark,0,2.509,-.298,.965,.626,.896)
     bridge(0,2.84,-.304,1.253,1.094)
     for(const a of sides){
       wing(plate,.554*a,2.485,-.211,.23,.562,.746,0,0,a*.21)
       stack(.357*a,3.068,-.491,.223,.411)
     }
     tube(steel,0,3.136,-.073,.443,.137,.443)
     aerial(0,3.186,-.073,.598)
   }else if(f===1){
     for(const a of sides)for(let j=0;j<3;j++){
       const x=a*(.158+.183*j),L=1.713-j*.338
       wing(j===1?trim:plate,x,top+L*.409,-.31+.166*j,.294,L,.701,-.39,0,-a*.19)
       bar(glow,x,top+L*.405,.001+.166*j,.047,L*.79,.055,-.39,0,-a*.19)
     }
   }else if(f===2){
     cone(steel,0,2.565,-.22,.689,.681,.689)
     egg(glow,0,3.015,-.22,.537,.537,.537)
     circle(silver,0,3.015,-.22,1.596,.094,H)
     circle(c,0,3.015,-.22,1.175,.061,.691)
     circle(plate,0,3.015,-.22,1.932,.073,-.419)
     ring(7,.91,(x,z)=>egg(glass,x,3.015+.407*z,-.22+.913*z,.188,.188,.188))
   }else{
     egg(frame,0,2.618,-.222,1.267,1.411,1.265)
     ring(8,.487,(x,z,a,j)=>{
       egg(j%2?plate:0x506b32,x,2.798,z-.228,.407,1.23,.427,.212,a)
       egg(glow,x*1.17,3.032,z*1.17-.228,.171,.333,.162)
       spike(brass,x,3.4,z-.222,.211,.677,.189,-.273,a)
     })
     egg(glow,0,3.34,-.226,.471,.592,.471)
   }
 }
 // Low defensive skirts leave the entire azimuth clear. Work platforms
 // for utilities sit above the structural deck and below the machinery.
 const y=fort?.95:i===19?.688:i===6?.924:i===7?1.341:Math.min(1.325,h*.418+.416)
 const X=i===19?.915:.818
 for(const a of sides){
   pier(a,X,.528,y,.396)
   pier(a,X,-.585,y*(i===15?1.161:.908),.386)
   if(fine){
     rails(a*(X+.14),.432,-.053,.668,4,true)
     bar(steel,a*.758,.548,-.045,.211,.27,.937)
     for(let j=0;j<4;j++)bar(j%2?dark:trim,a*.868,.564,.226-j*.169,.051,.194,.098,.34)
   }
 }
 if(fort){
   const mount=1.242
   cone(frame,0,.685,0,1.803,.792,1.803)
   rim(.845,.727,12,plate,.22,.379)
   tube(black,0,1.031,0,1.414,.179,1.414)
   tube(glow,0,1.106,0,1.446,.058,1.446)
   flare(steel,0,1.196,0,1.636,.124,1.636)
   ring(10,.697,(x,z,a,j)=>bar(j%2?trim:frame,x,1.28,z,.196,.07,.111,0,a))
   joint('base')
   tube(dark,0,mount+.121,0,1.38,.264,1.38)
   box(frame,0,1.57,-.06,1.369,.475,1.02)
   for(const a of sides){
     const x=.618*a
     tube(black,x,1.638,.041,.716,.434,.716,0,0,H)
     tube(steel,x+.226*a,1.638,.041,.541,.078,.541,0,0,H)
     tube(trim,x+.27*a,1.638,.041,.391,.055,.391,0,0,H)
     tube(black,x+.303*a,1.638,.041,.257,.032,.257,0,0,H)
     tube(glow,x+.329*a,1.638,.041,.143,.039,.143,0,0,H)
     if(fine){
       for(let j=0;j<6;j++){
         const t=j*tau/6
         tube(silver,a*.879,1.638+.223*Math.cos(t),.041+.223*Math.sin(t),.051,.047,.051,0,0,H)
       }
       for(let j=0;j<3;j++)tube(j===1?trim:steel,a*(.288+j*.077),1.506,-.412,.064,.557,.064,H)
       for(let j=0;j<3;j++)bar(black,x,2.076,-.317+.118*j,.198,.073,.066)
     }
     if(f===0)wing(plate,x,1.9,-.108,.517,.352,1.144,.12,0,-a*.192)
     if(f===1)wing(plate,x,1.965,-.185,.366,.579,1.317,-.38,0,-a*.384)
     if(f===2)egg(plate,x,1.869,-.09,.524,.548,1.327)
     if(f===3)for(let j=0;j<3;j++)egg(j===1?frame:plate,x,1.965-j*.041,-.532+j*.418,.572,.518,.713,-.441)
     lamp(x,1.831,.472,.107)
     box(plate,x*.66,1.607,-.633,.475,.513,.521)
     if(fine)for(let j=0;j<4;j++)bar(steel,x*.655,1.876,-.471-j*.091,.344,.042,.044,-.14)
   }
   if(i<=12){
     const n=[2,1,4][i-10],D=[.192,.285,.129][i-10],L=[1.271,2.135,1.131][i-10]
     for(let j=0;j<n;j++){
       const x=i===12?(j%2?.22:-.22):(j-(n-1)*.5)*.346
       const Y=i===12?1.504+.291*Math.floor(j/2):1.637
       const pitch=i===12?.317:.013
       const beam=(col,offset,w,l)=>tube(col,x,Y+offset*Math.sin(pitch),.291+offset*Math.cos(pitch),w,l,w,H-pitch)
       beam(black,L*.5,D,L)
       beam(steel,L*.262,D*1.482,L*.487)
       for(let t=0;t<4;t++)beam(t===2?trim:frame,L*(.16+t*.086),D*1.654,.047)
       beam(steel,L*.841,D*1.219,.088)
       beam(frame,L*.954,D*1.591,L*.175)
       beam(brass,L*1.046,D*1.396,.043)
       beam(0x050911,L*1.066,D*1.085,.046)
       if(fine){
         beam(steel,L*1.092,D*1.296,.039)
         beam(0x040608,L*1.101,D*.936,.036)
         for(let t=0;t<3;t++)beam(t===1?c:brass,L*(.928+.037*t),D*1.623,.026)
       }
       if(i===11)for(const a of sides){
         bar(dark,a*.199,1.651,1.568,.096,.207,1.336)
         bar(c,a*.204,1.752,1.578,.046,.032,1.115)
         for(let t=0;t<5;t++)bar(steel,a*.263,1.671,1.036+t*.171,.058,.146,.081,.237)
       }
     }
     bridge(0,1.979,-.162,.739,.636)
     if(i===12)cone(plate,0,2.354,-.23,.621,.26,.621)
     if(i===12)egg(glass,0,2.502,-.23,.447,.316,.447)
   }else if(i===13){
     for(const a of sides){
       wing(plate,a*.416,1.705,.377,.773,.614,.641,-.17)
       for(const b of sides)for(const e of sides){
         const x=a*.415+b*.161,Y=1.699+.136*e
         tube(steel,x,Y,.681,.231,.241,.231,H-.219)
         tube(black,x,Y+.025,.813,.18,.063,.18,H-.219)
         spike(c,x,Y+.053,.895,.131,.218,.131,H-.219)
       }
     }
     tube(steel,0,2.174,-.161,.226,.817,.226)
     for(let j=-4;j<=4;j++){
       const x=j*.167,z=-.22+x*x*.42
       box(plate,x,2.581,z,.161,.642,.166,.253,-x*.787)
       for(let t=0;t<4;t++)bar(t===1?glow:glass,x,2.411+.118*t,z+.059+.028*t,.129,.072,.031,.256,-x*.787)
     }
   }else{
     for(const a of sides){
       box(frame,a*.394,2.022,-.015,.724,.699,1.467,-.173)
       for(let j=-1;j<=1;j++){
         const X=a*.386,Z=j*.443,Y=2.311+.171*Z
         tube(steel,X,Y,Z,.428,.338,.428,-.173)
         tube(black,X,Y+.183,Z-.028,.347,.105,.347,-.173)
         spike(trim,X,Y+.304,Z-.044,.249,.315,.249,-.173)
         wing(plate,X+a*.304,Y+.183,Z,.11,.576,.372,-.173,0,-a*.41)
       }
     }
     for(const a of sides)for(let j=0;j<3;j++){
       const X=a*(.226+.166*j)
       bar(trim,X,2.159,.763,.093,.122,.044,.173,0,.38)
     }
     louvre(0,1.989,.751,.742,5)
   }
   joint('turret')
   return
 }
 if(i===19){
   // Directional wall shows the armored face and an accessible rear catwalk.
   box(black,0,.805,0,1.94,.968,.749)
   const n=3+Math.min(5,Math.floor(bays/2))
   for(let j=0;j<n;j++){
     const x=1.795*((j+.5)/n-.5),W=1.741/n
     box(frame,x,.572,.01,W,.543,1.094)
     if(f===0)wing(plate,x,.947,.227,W,1.214,.66,-.165)
     if(f===1)wing(plate,x,1.019,.211,W,1.338,.583,-.21,0,-.21)
     if(f===2)tube(plate,x,.949,.273,W,1.252,W)
     if(f===3)spike(plate,x,1.019,.253,W,1.571,.667,-.212)
     bar(c,x,1.173,.481,W*.751,.126,.102,-.13)
     if(fine)bar(steel,x,.728,.591,W*.79,.231,.057,-.132)
   }
   rails(0,1.256,-.371,1.766,9)
   return
 }
 cone(dark,0,.574,0,1.785,.506,1.785)
 tube(steel,0,.787,0,1.524,.165,1.524)
 tube(black,0,.889,0,1.603,.086,1.603)
 rim(.655,.789,Math.min(16,6+bays),frame,.136,.276)
 if(i===5||i===15||i===18){
   for(let j=0;j<3;j++)tube([plate,frame,c][j],0,.994+j*.147,0,1.311-j*.206,.15,1.311-j*.206)
   if(i===15){
     cone(steel,0,1.713,0,.735,.891,.735)
     for(const a of sides){
       bar(plate,a*.362,1.669,0,.168,.949,.387,0,0,a*.221)
       aerial(.557*a,1.128,.217,.776)
     }
     tube(black,0,2.185,0,.924,.182,.924)
   }
   joint('base')
   if(i===15){
     // Segmented parabolic receiver, feed arm and shrouded bearing.
     tube(trim,0,2.298,0,.734,.115,.734)
     bar(frame,0,2.56,0,.191,.784,.227)
     const n=fine?15:9
     for(let j=0;j<n;j++){
       const x=(j/(n-1)-.5)*1.967,z=.396*x*x-.171
       const W=2.07/n
       wing(plate,x,2.947,z,W,.861,.133,-.39,-.646*x)
       bar(glass,x,2.955,z+.088,W*.777,.696,.059,-.39,-.646*x)
       bar(glow,x,3.001,z+.106,W*.738,.047,.037,-.39,-.646*x)
     }
     for(const a of sides)bar(steel,.226*a,2.764,.496,.057,.046,.997,.27,-a*.509)
     lamp(0,2.637,.978,.224)
   }else if(i===5){
     tube(frame,0,1.676,0,.544,.614,.544)
     const n=4+(bays%4)
     ring(n,.498,(x,z,a)=>{
       bar(steel,x,1.518,z,.173,.377,.631,.179,a)
       wing(plate,x*1.38,1.684,z*1.38,.301,.692,.381,-.259,a)
       bar(c,x*1.669,1.792,z*1.669,.151,.315,.094,-.259,a)
     })
     stack(0,1.856,0,.477,.423,true)
   }else{
     flare(steel,0,1.551,0,1.184,.471,1.184)
     circle(plate,0,1.741,0,1.911,.174)
     circle(glow,0,1.855,0,1.633,.068)
     ring(6,.637,(x,z,a)=>wing(trim,x,1.951,z,.269,.354,.672,.161,a+.581))
     fan(0,1.837,0,.932)
   }
   joint('spin')
   return
 }
 if(i===6){
   tube(frame,0,1.101,0,.534,.59,.534)
   tube(steel,0,1.484,0,.174,2.422,.174,0,0,H)
   for(const a of sides){
     const X=.768*a
     bar(steel,X,1.465,0,1.297,.125,2.049,.318)
     for(let j=0;j<6;j++)for(let k=0;k<4;k++){
       const x=(.299+k*.313)*a,z=.773-j*.307
       bar((j+k)%3?glass:0x245886,x,1.567-.329*z,z,.301,.04,.304,.318)
       if(fine)for(const b of sides)bar(0x7b9ab8,x+.082*b,1.593-.329*z,z,.009,.012,.295,.318)
     }
     for(const b of sides)bar(b===a?c:silver,X+b*.647,1.597,0,.053,.093,2.077,.318)
     bar(steel,.682*a,1.114,-.575,.127,1.339,.089,-.53)
     lamp(X,1.202,1.011,.087)
   }
   aerial(0,1.486,-.624,.825)
 }else if(i===7){
   // Flared cooling tower with an open, double-walled exhaust and transfer pipes.
   const Y=2.183+h*.285
   cone(plate,0,1.538,0,1.431,1.307,1.431)
   flare(frame,0,(Y+2.03)*.5,0,1.451,Y-2.03,1.451)
   for(const t of [1.065,1.764,2.173,Y-.154,Y]){
     const D=t<1.2||t>Y-.24?1.48:1.114
     tube(t===2.173?glow:steel,0,t,0,D,.087,D)
   }
   tube(black,0,Y+.039,0,1.347,.059,1.347)
   circle(glow,0,Y+.077,0,1.068,.051)
   fan(0,Y+.027,0,.849)
   if(fine){
     ring(16,.555,(x,z,a)=>bar(steel,x,Y+.109,z,.038,.062,.199,0,a))
     for(const a of sides){
       tube(brass,.284*a,1.287,.683,.082,1.132,.082,-.15)
       for(const t of [.918,1.139,1.589])tube(steel,a*.284,t,.683-(t-1.287)*.15,.124,.06,.124,-.15)
     }
   }
   rim(Y+.085,.709,16,plate,.111,.161)
   ring(8,.637,(x,z,a)=>bar(trim,x,1.552,z,.086,1.352,.154,-.189,a))
   for(const a of sides)stack(.629*a,.706,-.518,.315,1.384,true)
 }else if(i===8){
   for(const a of sides){
     stack(.427*a,.902,-.232,.592,1.439+.22*a,true)
     tube(steel,a*.428,1.302,.287,.344,.894,.344)
     egg(brass,a*.428,1.739,.287,.345,.276,.345)
     tube(brass,a*.428,1.792,.028,.078,.558,.078,H)
   }
   bridge(0,1.182,.694,1.217,.408)
   rails(0,.981,.948,1.319)
 }else if(i===9){
   box(frame,0,1.191,.005,1.539,.787,1.362)
   for(let j=-2;j<=2;j++){
     const x=j*.294
     wing(plate,x,1.567,0,.274,.316,1.494)
     rib(j%2?steel:trim,x,1.732,.031,.073,1.097)
   }
   tube(steel,0,1.199,.687,.722,.127,.722,H)
   tube(black,0,1.199,.768,.556,.058,.556,H)
   tube(brass,0,1.199,.819,.208,.101,.208,H)
   ring(6,.157,(x,z,a)=>bar(plate,x,1.199+z,.836,.061,.203,.071,0,0,-a))
 }else if(i===16){
   fan(0,.953,0,1.292)
   for(const a of sides){
     const x=.616*a
     box(frame,x,1.361,-.208,.326,1.214,.515)
     tube(steel,x,1.866,.049,.387,.614,.387,H)
     bar(plate,x,1.686,.515,.186,.209,.796,.522)
     tube(brass,x,1.489,.838,.167,.449,.167)
     for(const b of sides)bar(steel,x+b*.094,1.247,.838,.062,.302,.092,0,0,b*.197)
   }
   bridge(0,1.645,-.544,.994,.624)
   for(const a of [0,H])bar(0x5effaf,0,1.764,-.202,.126,.476,.036,0,0,a)
 }else if(i===17){
   cone(plate,0,1.316,0,.837,.956,.837)
   tube(trim,0,1.774,0,.628,.162,.628)
   egg(glow,0,2.129,0,.546,.691,.546)
   circle(plate,0,2.162,0,1.698,.127,H)
   circle(c,0,2.162,0,1.325,.069,H)
   for(const a of sides)wing(frame,a*.629,1.489,0,.298,1.277,.567,0,0,-a*.273)
   circle(steel,0,2.124,0,1.146,.095,.294)
   ring(8,.764,(x,z,a)=>bar(trim,x,2.162+z,0,.14,.211,.184,0,0,-a))
 }
}
